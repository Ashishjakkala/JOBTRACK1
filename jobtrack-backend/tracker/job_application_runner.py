"""
JobTrack AI application executor.

This module is intentionally conservative:
- It only runs when Auto-Apply is enabled.
- It uses a persistent Playwright browser profile so the user can log in to
  an employer/ATS site once and reuse that authenticated session.
- It never marks an application as applied unless a submission signal is
  detected after the submit action.
- CAPTCHA/OTP and unsupported forms are left in ready_to_apply instead of
  being falsely reported as applied.
"""

import os
import re
from pathlib import Path
from tempfile import NamedTemporaryFile

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from .models import AgentApplication, Application


CAPTCHA_RE = re.compile(r"captcha|recaptcha|hcaptcha|i'm not a robot|verify you are human", re.I)
OTP_RE = re.compile(r"one[- ]time password|\botp\b|verification code|security code", re.I)
SUCCESS_RE = re.compile(
    r"application (submitted|received|complete)|thank you for applying|thanks for applying|"
    r"successfully applied|application sent|we received your application|application complete",
    re.I,
)

FIELD_PATTERNS = {
    "first_name": ["first name", "firstname", "given name"],
    "last_name": ["last name", "lastname", "surname", "family name"],
    "email": ["email", "e-mail"],
    "phone": ["phone", "mobile", "telephone"],
    "city": ["city", "town"],
    "address": ["address", "street address", "address line 1"],
    "linkedin": ["linkedin", "linkedin url", "linkedin profile"],
    "portfolio": ["portfolio", "website", "personal website", "github"],
}


def _browser_profile_dir():
    configured = os.getenv("JOBTRACK_PLAYWRIGHT_PROFILE_DIR", "").strip()
    if configured:
        path = Path(configured)
    else:
        path = Path(getattr(settings, "BASE_DIR", Path.cwd())) / ".jobtrack_playwright"
    path.mkdir(parents=True, exist_ok=True)
    return path


def _headless():
    return os.getenv("JOBTRACK_AUTOMATION_HEADLESS", "false").lower() in {
        "1", "true", "yes", "on"
    }


def _user_value(user, key):
    if key == "first_name":
        return (user.first_name or "").strip()
    if key == "last_name":
        return (user.last_name or "").strip()
    if key == "email":
        return (user.email or "").strip()
    if key == "phone":
        try:
            return (user.profile.phone_number or "").strip()
        except Exception:
            return ""
    return ""


def _resume_values(resume):
    data = resume.data if resume and isinstance(resume.data, dict) else {}
    values = {}

    # Resume Builder data can vary between versions, so accept common shapes.
    for section_name, section in data.items():
        if not isinstance(section, dict):
            continue
        for key, value in section.items():
            if isinstance(value, (str, int, float)) and str(value).strip():
                values[str(key).lower()] = str(value).strip()

    return values


def _candidate_resume_path(resume):
    """
    Resolve the file for the EXACT selected Resume.

    Imported resumes are currently stored as structured JSON rather than as a
    permanent PDF/DOCX file. When no local file is configured, create a
    temporary PDF from that selected resume's saved content so the browser
    still uploads the same resume data that was used for AI matching.
    """
    env_path = os.getenv("JOBTRACK_RESUME_FILE", "").strip()
    if env_path and Path(env_path).is_file():
        return env_path, False

    if resume:
        data = resume.data if isinstance(resume.data, dict) else {}
        for key in ("file_path", "resume_file", "file", "path"):
            value = data.get(key)
            if isinstance(value, str) and Path(value).is_file():
                return value, False

    if not resume:
        return None, False

    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import mm
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, ListFlowable, ListItem
        from xml.sax.saxutils import escape

        data = resume.data if isinstance(resume.data, dict) else {}
        temp = NamedTemporaryFile(
            prefix="jobtrack_selected_resume_",
            suffix=".pdf",
            delete=False,
        )
        temp.close()

        doc = SimpleDocTemplate(
            temp.name,
            pagesize=A4,
            rightMargin=16 * mm,
            leftMargin=16 * mm,
            topMargin=14 * mm,
            bottomMargin=14 * mm,
        )
        styles = getSampleStyleSheet()
        title_style = styles["Title"]
        heading_style = styles["Heading2"]
        body_style = styles["BodyText"]
        small_style = ParagraphStyle(
            "ResumeSmall", parent=body_style, fontSize=9, leading=12
        )
        story = []

        personal = data.get("personal") if isinstance(data.get("personal"), dict) else {}
        full_name = personal.get("fullName") or resume.title or "Resume"
        story.append(Paragraph(escape(str(full_name)), title_style))
        contact = " | ".join(
            str(personal.get(key)).strip()
            for key in ("email", "phone", "location", "linkedin", "github", "portfolio")
            if personal.get(key)
        )
        if contact:
            story.append(Paragraph(escape(contact), small_style))
        story.append(Spacer(1, 8))

        def add_text_section(title, value):
            if isinstance(value, str) and value.strip():
                story.append(Paragraph(escape(title), heading_style))
                story.append(Paragraph(escape(value.strip()), body_style))
                story.append(Spacer(1, 5))

        add_text_section("Summary", data.get("summary", ""))

        def add_items_section(title, items, fields):
            if not isinstance(items, list) or not items:
                return
            story.append(Paragraph(escape(title), heading_style))
            for item in items:
                if not isinstance(item, dict):
                    continue
                lines = []
                for field in fields:
                    value = item.get(field)
                    if value:
                        lines.append(str(value).strip())
                if lines:
                    story.append(Paragraph(escape(" — ".join(lines)), body_style))
                    story.append(Spacer(1, 3))
            story.append(Spacer(1, 4))

        add_items_section(
            "Experience", data.get("experience", []),
            ["jobTitle", "company", "location", "startDate", "endDate", "description"],
        )
        add_items_section(
            "Projects", data.get("projects", []),
            ["name", "technologies", "description", "link"],
        )
        add_items_section(
            "Education", data.get("education", []),
            ["degree", "institution", "location", "startDate", "endDate", "description"],
        )
        add_text_section("Skills", data.get("skills", ""))
        add_text_section("Certifications", data.get("certifications", ""))
        add_text_section("Achievements", data.get("achievements", ""))

        doc.build(story)
        return temp.name, True
    except Exception:
        return None, False


def _fill_common_fields(page, user, resume):
    """Fill common applicant fields by label/name/placeholder heuristics."""
    values = _resume_values(resume)
    user_values = {
        key: _user_value(user, key)
        for key in ("first_name", "last_name", "email", "phone")
    }
    values = {**values, **{k: v for k, v in user_values.items() if v}}

    filled = 0

    for field_key, patterns in FIELD_PATTERNS.items():
        value = values.get(field_key, "")
        if not value:
            # Resume builder sometimes stores alternate names.
            aliases = {
                "first_name": ["firstname", "first"],
                "last_name": ["lastname", "last", "surname"],
                "phone": ["phone_number", "mobile_number"],
                "linkedin": ["linkedin_url"],
                "portfolio": ["portfolio_url", "website_url"],
            }
            for alias in aliases.get(field_key, []):
                if values.get(alias):
                    value = values[alias]
                    break
        if not value:
            continue

        pattern = "[" + ",".join(repr(x) for x in patterns) + "]"
        # Use JS/Playwright locator filters instead of assuming a specific ATS DOM.
        locator = page.locator("input, textarea")
        count = await_count(locator)
        for index in range(count):
            element = locator.nth(index)
            try:
                meta = " ".join(
                    [
                        await_attr(element, "name"),
                        await_attr(element, "id"),
                        await_attr(element, "placeholder"),
                        await_attr(element, "aria-label"),
                    ]
                ).lower()
                if any(token in meta for token in patterns):
                    current = await_attr(element, "value")
                    if not current:
                        element.fill(value)
                        filled += 1
                        break
            except Exception:
                continue

    return filled


def await_count(locator):
    try:
        return locator.count()
    except Exception:
        return 0


def await_attr(element, name):
    try:
        return element.get_attribute(name) or ""
    except Exception:
        return ""


def _detect_blocker(page):
    try:
        text = page.locator("body").inner_text(timeout=3000)
    except Exception:
        text = ""
    if CAPTCHA_RE.search(text):
        return "CAPTCHA or human verification is required."
    if OTP_RE.search(text):
        return "OTP/security verification is required."
    return ""


def _submission_detected(page, before_url):
    try:
        after_url = page.url
        if after_url != before_url and re.search(r"thank|success|complete|confirmation|submitted", after_url, re.I):
            return True
    except Exception:
        pass

    try:
        text = page.locator("body").inner_text(timeout=5000)
        return bool(SUCCESS_RE.search(text))
    except Exception:
        return False


def execute_agent_application(agent_application_id):
    """
    Execute one qualifying AgentApplication.

    Returns a dict suitable for an API response or Celery task result.
    """
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        return {
            "success": False,
            "status": "ready_to_apply",
            "message": "Playwright is not installed. Install it before enabling browser auto-apply.",
        }

    record = (
        AgentApplication.objects
        .select_related("agent", "job", "application", "match_analysis")
        .get(id=agent_application_id)
    )

    if not record.agent.auto_apply_enabled:
        return {"success": False, "status": record.status, "message": "Auto-Apply is disabled."}

    if record.status not in {"recommended", "ready_to_apply", "preparing"}:
        return {"success": False, "status": record.status, "message": "This job is not eligible for execution."}

    if not record.application_url:
        record.status = "ready_to_apply"
        record.skip_reason = "No application URL is available for this job."
        record.save(update_fields=["status", "skip_reason", "updated_at"])
        return {"success": False, "status": record.status, "message": record.skip_reason}

    # IMPORTANT: the resume used for browser application must be the same
    # resume that produced the AI match. Never silently replace it with the
    # user's latest resume.
    resume = record.selected_resume or record.agent.selected_resume
    if resume is None or resume.user_id != record.agent.user_id:
        record.status = "ready_to_apply"
        record.skip_reason = (
            "The selected resume used for this AI match is no longer available. "
            "Select a valid resume and rerun the Agent."
        )
        record.save(update_fields=["status", "skip_reason", "updated_at"])
        return {"success": False, "status": record.status, "message": record.skip_reason}

    user = record.agent.user
    record.status = "preparing"
    record.skip_reason = ""
    record.save(update_fields=["status", "skip_reason", "updated_at"])

    try:
        with sync_playwright() as playwright:
            context = playwright.chromium.launch_persistent_context(
                str(_browser_profile_dir()),
                headless=_headless(),
                viewport={"width": 1440, "height": 1000},
            )
            page = context.pages[0] if context.pages else context.new_page()
            page.goto(record.application_url, wait_until="domcontentloaded", timeout=60000)
            page.wait_for_timeout(2000)

            blocker = _detect_blocker(page)
            if blocker:
                record.status = "ready_to_apply"
                record.skip_reason = blocker
                record.save(update_fields=["status", "skip_reason", "updated_at"])
                context.close()
                return {"success": False, "status": record.status, "message": blocker}

            _fill_common_fields(page, user, resume)

            resume_path, temporary_resume = _candidate_resume_path(resume)
            if resume_path:
                try:
                    inputs = page.locator('input[type="file"]')
                    if inputs.count() > 0:
                        inputs.first.set_input_files(resume_path)
                    if temporary_resume:
                        try:
                            Path(resume_path).unlink(missing_ok=True)
                        except Exception:
                            pass
                except Exception:
                    if temporary_resume and resume_path:
                        try:
                            Path(resume_path).unlink(missing_ok=True)
                        except Exception:
                            pass

            elif not resume_path:
                record.status = "ready_to_apply"
                record.skip_reason = (
                    "JobTrack could not create or locate a file for the selected resume. "
                    "The application was not submitted."
                )
                record.save(update_fields=["status", "skip_reason", "updated_at"])
                context.close()
                return {"success": False, "status": record.status, "message": record.skip_reason}

            blocker = _detect_blocker(page)
            if blocker:
                record.status = "ready_to_apply"
                record.skip_reason = blocker
                record.save(update_fields=["status", "skip_reason", "updated_at"])
                context.close()
                return {"success": False, "status": record.status, "message": blocker}

            before_url = page.url
            submit = page.get_by_role("button", name=re.compile(r"submit|apply|send application|finish", re.I))
            if submit.count() == 0:
                submit = page.locator('input[type="submit"], button[type="submit"]')

            if submit.count() == 0:
                record.status = "ready_to_apply"
                record.skip_reason = "Could not identify a safe application submit button on this form."
                record.save(update_fields=["status", "skip_reason", "updated_at"])
                context.close()
                return {"success": False, "status": record.status, "message": record.skip_reason}

            submit.first.click()
            page.wait_for_timeout(3000)

            blocker = _detect_blocker(page)
            if blocker:
                record.status = "ready_to_apply"
                record.skip_reason = blocker
                record.save(update_fields=["status", "skip_reason", "updated_at"])
                context.close()
                return {"success": False, "status": record.status, "message": blocker}

            if not _submission_detected(page, before_url):
                record.status = "ready_to_apply"
                record.skip_reason = "The form was submitted, but JobTrack could not verify a successful application confirmation."
                record.save(update_fields=["status", "skip_reason", "updated_at"])
                context.close()
                return {"success": False, "status": record.status, "message": record.skip_reason}

            with transaction.atomic():
                application = Application.objects.create(
                    user=user,
                    company=record.company,
                    role_title=record.role_title,
                    status="applied",
                    source="JobTrack AI Auto-Apply",
                    resume_url="",
                    selected_resume=resume,
                )
                record.application = application
                record.status = "applied"
                record.match_score = record.match_score or 0
                record.skip_reason = "Application submitted and confirmation detected."
                record.save(update_fields=["application", "status", "match_score", "skip_reason", "updated_at"])

            context.close()
            return {
                "success": True,
                "status": "applied",
                "application_id": application.id,
                "message": "Application submitted and confirmed.",
            }

    except Exception as exc:
        record.status = "failed"
        record.skip_reason = f"Application executor error: {str(exc)[:1000]}"
        record.save(update_fields=["status", "skip_reason", "updated_at"])
        return {"success": False, "status": "failed", "message": record.skip_reason}
