import json
import requests
import secrets
import hashlib
import hmac
import uuid
import re
import razorpay
from urllib.parse import urlencode


from django.db import models
from django.conf import settings
from django.http import JsonResponse, HttpResponseRedirect
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import check_password, make_password
from django.core.mail import send_mail
from django.core import signing
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes
from django.utils.http import (
    urlsafe_base64_encode,
    urlsafe_base64_decode,
)
from django.contrib.auth import authenticate

from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.permissions import IsAuthenticated
from .permissions import IsJobTrackAdmin
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser

from google_auth_oauthlib.flow import Flow
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build


from google import genai
from pypdf import PdfReader
from docx import Document
from django.utils import timezone
from datetime import timedelta,datetime
from pathlib import Path

from .models import (
    Application,
    Note,
    JobListing,
    GoogleCredential,
    PrepPacket,
    CalendarEvent,
    UserProfile,
    Touchpoint,
    PendingRegistration,
    Notification,
    SavedJob,
    JobPreference,
    Subscription,
    Payment,
    Resume,
    ATSAnalysis,
    JobMatchAnalysis,
    CareerGoal,
    CareerCopilotPlan,
    PlatformSettings,
)

from .serializers import (
    ApplicationSerializer,
    NoteSerializer,
    JobListingSerializer,
    JobPreferenceSerializer,
    ResumeSerializer,
    ATSAnalysisSerializer,
    JobMatchAnalysisSerializer,
    CareerGoalSerializer,
    CareerCopilotPlanSerializer,
)

from .tasks import sync_gmail_for_user


User = get_user_model()

client = genai.Client(api_key=settings.GEMINI_API_KEY)

# ============================================================
# RAZORPAY CLIENT
# ============================================================

razorpay_client = razorpay.Client(
    auth=(
        settings.RAZORPAY_KEY_ID,
        settings.RAZORPAY_KEY_SECRET,
    )
)


# ============================================================
# SUBSCRIPTION PLAN CONFIGURATION
# ============================================================

SUBSCRIPTION_PLANS = {
    "free": {
        "name": "Free",
        "amount": 0,
        "duration_days": 0,
        "duration_months": 0,
    },
    "premium_3": {
        "name": "Premium 3 Months",
        "amount": 19900,
        "duration_days": 90,
        "duration_months": 3,
    },
    "premium_6": {
        "name": "Premium 6 Months",
        "amount": 39900,
        "duration_days": 180,
        "duration_months": 6,
    },
}


# ============================================================
# PLATFORM SETTINGS HELPERS
# ============================================================

def get_platform_settings():
    """Return the single JobTrack platform settings record."""
    return PlatformSettings.get_settings()


def create_platform_notification(
    *,
    user,
    title,
    message,
    notification_type,
    related_application=None,
):
    """Create a notification when its platform category is enabled."""
    platform_settings = get_platform_settings()

    setting_by_type = {
        "email": "email_notifications",
        "application": "application_notifications",
        "interview": "interview_notifications",
        "system": "system_notifications",
    }

    setting_name = setting_by_type.get(notification_type)
    if setting_name and not getattr(platform_settings, setting_name, True):
        return None

    return Notification.objects.create(
        user=user,
        title=title,
        message=message,
        notification_type=notification_type,
        related_application=related_application,
    )




class PlatformAccessPermission(IsAuthenticated):
    """Allow authenticated admins during maintenance, block normal users."""

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False

        platform_settings = get_platform_settings()

        if platform_settings.maintenance_mode:
            return bool(
                request.user.is_staff
                or request.user.is_superuser
            )

        return True


def generate_jobtrack_tokens(user):
    """Generate access and refresh tokens using the platform session timeout."""
    refresh = RefreshToken.for_user(user)

    timeout_hours = get_platform_settings().session_timeout_hours
    try:
        timeout_hours = float(timeout_hours)
    except (TypeError, ValueError):
        timeout_hours = 8

    if timeout_hours <= 0:
        timeout_hours = 8

    lifetime = timedelta(hours=timeout_hours)
    refresh.set_exp(lifetime=lifetime)
    access = refresh.access_token
    access.set_exp(lifetime=lifetime)

    return str(access), str(refresh)


# ============================================================
# RESUMES
# ============================================================

class ResumeViewSet(viewsets.ModelViewSet):

    serializer_class = ResumeSerializer
    permission_classes = [PlatformAccessPermission]

    def get_queryset(self):
        return Resume.objects.filter(
            user=self.request.user
        ).order_by("-updated_at")

    def perform_create(self, serializer):
        serializer.save(
            user=self.request.user
        )

    def perform_update(self, serializer):
        serializer.save(
            user=self.request.user
        )



# ============================================================
# RESUME IMPORT / PARSING
# ============================================================

def _extract_resume_text(uploaded_file):
    """Extract text from a PDF or DOCX upload without storing the file."""

    filename = (uploaded_file.name or "").lower()
    extension = filename.rsplit(".", 1)[-1] if "." in filename else ""

    if extension == "pdf":
        reader = PdfReader(uploaded_file)
        pages = []
        for page in reader.pages:
            page_text = page.extract_text() or ""
            if page_text.strip():
                pages.append(page_text.strip())
        return "\n\n".join(pages).strip()

    if extension == "docx":
        document = Document(uploaded_file)
        blocks = []
        for paragraph in document.paragraphs:
            value = paragraph.text.strip()
            if value:
                blocks.append(value)
        for table in document.tables:
            for row in table.rows:
                cells = [cell.text.strip() for cell in row.cells]
                row_text = " | ".join(cell for cell in cells if cell)
                if row_text:
                    blocks.append(row_text)
        return "\n".join(blocks).strip()

    raise ValueError("Unsupported file type. Please upload a PDF or DOCX file.")


def _resume_id():
    return str(uuid.uuid4())


def _normalize_imported_resume(data):
    """Force Gemini's response into the exact ResumeBuilder data shape."""

    if not isinstance(data, dict):
        raise ValueError("The AI returned an invalid resume object.")

    personal_raw = data.get("personal") or {}

    personal = {
        "fullName": str(personal_raw.get("fullName", "")).strip(),
        "jobTitle": str(personal_raw.get("jobTitle", "")).strip(),
        "email": str(personal_raw.get("email", "")).strip(),
        "phone": str(personal_raw.get("phone", "")).strip(),
        "location": str(personal_raw.get("location", "")).strip(),
        "linkedin": str(personal_raw.get("linkedin", "")).strip(),
        "portfolio": str(personal_raw.get("portfolio", "")).strip(),
        "github": str(personal_raw.get("github", "")).strip(),
    }

    def clean_list(items, fields):
        result = []
        if not isinstance(items, list):
            return result
        for item in items[:30]:
            if not isinstance(item, dict):
                continue
            cleaned = {"id": _resume_id()}
            for field in fields:
                cleaned[field] = str(item.get(field, "") or "").strip()
            if any(value for key, value in cleaned.items() if key != "id"):
                result.append(cleaned)
        return result

    education = clean_list(
        data.get("education", []),
        ["degree", "institution", "location", "startDate", "endDate", "description"],
    )
    experience = clean_list(
        data.get("experience", []),
        ["jobTitle", "company", "location", "startDate", "endDate", "description"],
    )
    for item, raw in zip(experience, data.get("experience", []) if isinstance(data.get("experience", []), list) else []):
        item["current"] = bool(raw.get("current", False)) if isinstance(raw, dict) else False

    projects = clean_list(
        data.get("projects", []),
        ["name", "technologies", "link", "description"],
    )

    result = {
        "resumeTitle": str(data.get("resumeTitle", "Imported Resume") or "Imported Resume").strip()[:255],
        "personal": personal,
        "summary": str(data.get("summary", "") or "").strip(),
        "education": education,
        "experience": experience,
        "projects": projects,
        "skills": str(data.get("skills", "") or "").strip(),
        "certifications": str(data.get("certifications", "") or "").strip(),
        "achievements": str(data.get("achievements", "") or "").strip(),
    }

    return result


@api_view(["POST"])
@permission_classes([PlatformAccessPermission])
@parser_classes([MultiPartParser, FormParser])
def import_resume(request):
    """
    Import an existing PDF or DOCX resume and convert it into the
    structured JSON used by ResumeBuilder.jsx.

    The uploaded file is processed in memory and is not saved as a file.
    The parsed resume is NOT saved to the database until the user reviews
    it and clicks Save Draft in the Resume Builder.
    """

    uploaded_file = request.FILES.get("file")

    if not uploaded_file:
        return Response(
            {"detail": "Please choose a PDF or DOCX resume file."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if uploaded_file.size > 10 * 1024 * 1024:
        return Response(
            {"detail": "Resume file must be 10 MB or smaller."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    filename = (uploaded_file.name or "").lower()
    if not filename.endswith((".pdf", ".docx")):
        return Response(
            {"detail": "Only PDF and DOCX resumes are supported."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        raw_text = _extract_resume_text(uploaded_file)
    except Exception as exc:
        print("RESUME TEXT EXTRACTION ERROR:", repr(exc))
        return Response(
            {"detail": "We could not read this file. Please try another PDF or DOCX."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(raw_text) < 80:
        return Response(
            {
                "detail": (
                    "Very little text could be extracted from this file. "
                    "If it is a scanned/image-only PDF, please upload a text-based PDF or DOCX."
                )
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    raw_text = raw_text[:40000]

    prompt = f"""
You are an expert resume parser.

Convert the uploaded resume text into the exact structured JSON schema below.
Extract facts only from the source text. Never invent, infer, improve, or add
information that is not explicitly supported by the source.

SOURCE RESUME TEXT:
{raw_text}

Return ONLY valid JSON with exactly this structure:
{{
  "resumeTitle": "A useful short title based on the resume, or Imported Resume",
  "personal": {{
    "fullName": "",
    "jobTitle": "",
    "email": "",
    "phone": "",
    "location": "",
    "linkedin": "",
    "portfolio": "",
    "github": ""
  }},
  "summary": "",
  "experience": [
    {{
      "jobTitle": "",
      "company": "",
      "location": "",
      "startDate": "",
      "endDate": "",
      "current": false,
      "description": ""
    }}
  ],
  "education": [
    {{
      "degree": "",
      "institution": "",
      "location": "",
      "startDate": "",
      "endDate": "",
      "description": ""
    }}
  ],
  "projects": [
    {{
      "name": "",
      "technologies": "",
      "link": "",
      "description": ""
    }}
  ],
  "skills": "",
  "certifications": "",
  "achievements": ""
}}

Rules:
- Preserve names, dates, employers, titles, technologies, URLs, degrees,
  certifications, achievements, and wording as faithfully as possible.
- Do not create metrics that are not in the source.
- Do not assume a skill merely because a job title suggests it.
- Keep multiple skills as a comma-separated string.
- Keep certifications and achievements as readable multiline text.
- Keep each experience/project description concise but faithful to the source.
- If a field is missing, return an empty string.
- If a section is missing, return an empty array or empty string.
- Return ONLY JSON. No Markdown fences and no text outside the JSON object.
"""

    try:
        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt,
        )
        parsed = json.loads(_clean_gemini_json(response.text))
        resume_data = _normalize_imported_resume(parsed)
    except json.JSONDecodeError as exc:
        print("RESUME IMPORT JSON ERROR:", repr(exc))
        return Response(
            {"detail": "The AI could not structure this resume. Please try again."},
            status=status.HTTP_502_BAD_GATEWAY,
        )
    except Exception as exc:
        print("RESUME IMPORT AI ERROR:", repr(exc))
        return Response(
            {"detail": "Resume import is temporarily unavailable. Check your AI API configuration and try again."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    # Resume Builder imports remain review-first: the builder receives the
    # parsed JSON and the user explicitly clicks Save Draft.
    #
    # ATS imports are different: the user is importing an already-finished
    # resume specifically so it becomes available in the Choose a resume list.
    # The frontend opts into persistence with save_to_library=true.
    save_to_library = str(
        request.data.get("save_to_library", "")
    ).strip().lower() in {"1", "true", "yes", "on"}

    saved_resume = None

    if save_to_library:
        title = (
            str(resume_data.get("resumeTitle", "")).strip()
            or Path(uploaded_file.name or "Imported Resume").stem
            or "Imported Resume"
        )

        saved_resume = Resume.objects.create(
            user=request.user,
            title=title[:255],
            data=resume_data,
        )

    return Response(
        {
            "filename": uploaded_file.name,
            "data": resume_data,
            "resume": (
                ResumeSerializer(saved_resume).data
                if saved_resume
                else None
            ),
            "saved_to_library": bool(saved_resume),
            "message": (
                "Resume imported and saved to your JobTrack library."
                if saved_resume
                else "Resume imported successfully. Review the fields before saving."
            ),
        },
        status=status.HTTP_201_CREATED if saved_resume else status.HTTP_200_OK,
    )


# ============================================================
# AI JOB MATCH
# ============================================================

@api_view(["POST"])
@permission_classes([PlatformAccessPermission])
def ai_job_match(request):
    """
    Analyze a job against one of the authenticated user's saved resumes.

    The overall score is deliberately calculated by the backend from the
    component scores returned by Gemini, using transparent fixed weights:
    skills 35%, experience 25%, projects 20%, education 10%, keywords 10%.
    """

    resume_id = request.data.get("resume_id")
    job_title = str(request.data.get("job_title", "")).strip()
    company = str(request.data.get("company", "")).strip()
    job_description = str(request.data.get("job_description", "")).strip()
    job_url = str(request.data.get("job_url", "")).strip()
    location = str(request.data.get("location", "")).strip()
    application_id = request.data.get("application_id")

    if not resume_id:
        return Response(
            {"detail": "resume_id is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(job_description) < 80:
        return Response(
            {"detail": "This job does not contain enough description text to analyze."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(job_description) > 30000:
        return Response(
            {"detail": "The Job Description is too long. Please keep it under 30,000 characters."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    resume = get_object_or_404(
        Resume,
        id=resume_id,
        user=request.user,
    )

    application = None
    if application_id:
        application = get_object_or_404(
            Application,
            id=application_id,
            user=request.user,
        )

    resume_json = json.dumps(
        resume.data or {},
        ensure_ascii=False,
        separators=(",", ":"),
    )[:30000]

    prompt = f"""
You are JobTrack AI, an evidence-based career matching engine.

Compare the candidate's resume with the target job.

Do not invent candidate facts. Do not assume a skill just because it is
common for the role. Use only evidence present in the resume.

Return ONLY valid JSON with exactly this structure:
{{
  "skills_score": 0,
  "experience_score": 0,
  "projects_score": 0,
  "education_score": 0,
  "keyword_score": 0,
  "matched_skills": ["Python"],
  "missing_skills": ["Kubernetes"],
  "important_requirements": [
    {{"requirement": "Django", "matched": true, "evidence": "Resume evidence"}}
  ],
  "strengths": ["..."],
  "concerns": ["..."],
  "recommendation_reason": "Evidence-based explanation of whether the candidate should apply."
}}

Scoring guidance:
- skills_score: how strongly the candidate's demonstrated skills match the job.
- experience_score: relevance of demonstrated professional/internship experience.
- projects_score: relevance of demonstrated projects.
- education_score: fit of education requirements.
- keyword_score: meaningful overlap of important job terminology.
- Every score must be an integer from 0 to 100.
- Missing skills means important requirements not clearly supported by the resume.
- matched_skills must be supported by the resume.
- Keep matched_skills and missing_skills concise.
- Keep important_requirements to at most 12 items.
- Keep strengths and concerns to at most 8 items each.
- Never manufacture years of experience, metrics, employers, certifications, technologies, or responsibilities.

RESUME JSON:
{resume_json}

JOB TITLE:
{job_title}

COMPANY:
{company}

JOB DESCRIPTION:
{job_description}
"""

    try:
        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt,
        )
        analysis = json.loads(_clean_gemini_json(response.text))
    except json.JSONDecodeError as exc:
        return Response(
            {"detail": "Gemini returned invalid Job Match JSON.", "details": str(exc)},
            status=status.HTTP_502_BAD_GATEWAY,
        )
    except Exception as exc:
        print("AI JOB MATCH ERROR:", repr(exc))
        return Response(
            {"detail": "AI Job Match is temporarily unavailable. Check the Gemini API configuration."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    def safe_score(key):
        try:
            return max(0, min(100, int(analysis.get(key, 0))))
        except (TypeError, ValueError):
            return 0

    skills_score = safe_score("skills_score")
    experience_score = safe_score("experience_score")
    projects_score = safe_score("projects_score")
    education_score = safe_score("education_score")
    keyword_score = safe_score("keyword_score")

    overall_score = round(
        skills_score * 0.35
        + experience_score * 0.25
        + projects_score * 0.20
        + education_score * 0.10
        + keyword_score * 0.10
    )

    if overall_score >= 80:
        recommendation = "strongly_apply"
    elif overall_score >= 65:
        recommendation = "apply"
    elif overall_score >= 50:
        recommendation = "consider"
    else:
        recommendation = "low_match"

    score_explanation = (
        "Overall score = Skills 35% + Experience 25% + Projects 20% + "
        "Education 10% + Keyword relevance 10%. "
        f"Using your component scores ({skills_score}, {experience_score}, "
        f"{projects_score}, {education_score}, {keyword_score}) produces "
        f"{overall_score}%."
    )

    matched_skills = analysis.get("matched_skills", [])
    missing_skills = analysis.get("missing_skills", [])
    important_requirements = analysis.get("important_requirements", [])
    strengths = analysis.get("strengths", [])
    concerns = analysis.get("concerns", [])

    if not isinstance(matched_skills, list):
        matched_skills = []
    if not isinstance(missing_skills, list):
        missing_skills = []
    if not isinstance(important_requirements, list):
        important_requirements = []
    if not isinstance(strengths, list):
        strengths = []
    if not isinstance(concerns, list):
        concerns = []

    record = JobMatchAnalysis.objects.create(
        user=request.user,
        resume=resume,
        application=application,
        job_title=job_title,
        company=company,
        job_description=job_description,
        job_url=job_url,
        location=location,
        overall_score=overall_score,
        skills_score=skills_score,
        experience_score=experience_score,
        projects_score=projects_score,
        education_score=education_score,
        keyword_score=keyword_score,
        matched_skills=matched_skills[:20],
        missing_skills=missing_skills[:20],
        important_requirements=important_requirements[:12],
        strengths=strengths[:8],
        concerns=concerns[:8],
        recommendation=recommendation,
        recommendation_reason=str(
            analysis.get("recommendation_reason", "")
        )[:5000],
        score_explanation=score_explanation,
    )

    return Response(
        JobMatchAnalysisSerializer(record).data,
        status=status.HTTP_200_OK,
    )


# ============================================================
# AI CAREER COPILOT
# ============================================================

@api_view(["GET", "POST", "DELETE"])
@permission_classes([PlatformAccessPermission])
def career_copilot(request):
    """
    GET: return the current career goal and latest generated plan.
    POST: save a target role/time horizon and generate a fresh plan.
    DELETE: permanently clear the authenticated user's Career Copilot plan and goal.
    """

    if request.method == "GET":
        goal = CareerGoal.objects.filter(user=request.user).first()
        latest_plan = (
            CareerCopilotPlan.objects
            .filter(user=request.user)
            .select_related("goal")
            .first()
        )

        return Response({
            "goal": CareerGoalSerializer(goal).data if goal else None,
            "plan": (
                CareerCopilotPlanSerializer(latest_plan).data
                if latest_plan else None
            ),
        })

    if request.method == "DELETE":
        # Delete plans first, then the goal. This keeps the operation explicit
        # and avoids leaving orphaned Career Copilot data behind.
        deleted_plans, _ = CareerCopilotPlan.objects.filter(
            user=request.user
        ).delete()

        deleted_goal, _ = CareerGoal.objects.filter(
            user=request.user
        ).delete()

        return Response(
            {
                "detail": "Career Copilot plan cleared successfully.",
                "deleted_plans": deleted_plans,
                "deleted_goal": deleted_goal,
            },
            status=status.HTTP_200_OK,
        )

    target_role = str(request.data.get("target_role", "")).strip()
    days = request.data.get("days", 90)

    if not target_role:
        return Response(
            {"detail": "target_role is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        days = max(7, min(365, int(days)))
    except (TypeError, ValueError):
        days = 90

    target_date = timezone.localdate() + timedelta(days=days)

    goal, _ = CareerGoal.objects.update_or_create(
        user=request.user,
        defaults={
            "target_role": target_role,
            "target_date": target_date,
        },
    )

    resume = (
        Resume.objects
        .filter(user=request.user)
        .order_by("-updated_at")
        .first()
    )

    if not resume:
        return Response(
            {"detail": "Create or import a resume before generating your Career Copilot plan."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    recent_matches = list(
        JobMatchAnalysis.objects
        .filter(user=request.user)
        .order_by("-created_at")[:20]
    )

    applications = list(
        Application.objects
        .filter(user=request.user)
        .order_by("-created_at")[:20]
        .values("company", "role_title", "status")
    )

    preferences = (
        JobPreference.objects
        .filter(user=request.user)
        .first()
    )

    resume_json = json.dumps(
        resume.data or {},
        ensure_ascii=False,
        separators=(",", ":"),
    )[:25000]

    match_summary = [
        {
            "job_title": item.job_title,
            "company": item.company,
            "score": item.overall_score,
            "matched_skills": item.matched_skills,
            "missing_skills": item.missing_skills,
        }
        for item in recent_matches
    ]

    # ------------------------------------------------------------
    # CAREER INSIGHTS SIGNALS
    # Feed the deterministic Job Match analytics into Copilot so the
    # generated plan is guided by the candidate's actual patterns.
    # ------------------------------------------------------------
    insight_analyses = list(
        JobMatchAnalysis.objects
        .filter(user=request.user)
        .order_by("-created_at")
    )

    def _insight_average(values):
        return round(sum(values) / len(values)) if values else 0

    insight_scores = [int(item.overall_score or 0) for item in insight_analyses]

    career_insights_summary = {
        "total_analyses": len(insight_analyses),
        "average_score": _insight_average(insight_scores),
        "best_score": max(insight_scores) if insight_scores else 0,
        "score_distribution": {
            "strong": sum(score >= 80 for score in insight_scores),
            "good": sum(65 <= score < 80 for score in insight_scores),
            "consider": sum(50 <= score < 65 for score in insight_scores),
            "low": sum(score < 50 for score in insight_scores),
        },
        "component_averages": {
            "skills": _insight_average([int(item.skills_score or 0) for item in insight_analyses]),
            "experience": _insight_average([int(item.experience_score or 0) for item in insight_analyses]),
            "projects": _insight_average([int(item.projects_score or 0) for item in insight_analyses]),
            "education": _insight_average([int(item.education_score or 0) for item in insight_analyses]),
            "keywords": _insight_average([int(item.keyword_score or 0) for item in insight_analyses]),
        },
    }

    role_groups = {}
    matched_counts = {}
    missing_counts = {}

    def _add_skill_count(target, value):
        if not isinstance(value, str):
            return
        cleaned = re.sub(r"\s+", " ", value).strip()
        if not cleaned:
            return
        normalized = cleaned.lower()
        if normalized in target:
            target[normalized]["count"] += 1
        else:
            target[normalized] = {"skill": cleaned, "count": 1}

    for item in insight_analyses:
        role = str(item.job_title or "").strip()
        if role:
            normalized_role = re.sub(r"\s+", " ", role).strip().lower()
            group = role_groups.setdefault(
                normalized_role,
                {"role": role, "scores": [], "companies": set()},
            )
            group["scores"].append(int(item.overall_score or 0))
            if item.company:
                group["companies"].add(item.company.strip())

        for skill in item.matched_skills or []:
            _add_skill_count(matched_counts, skill)
        for skill in item.missing_skills or []:
            _add_skill_count(missing_counts, skill)

    best_fit_roles_for_copilot = []
    for group in role_groups.values():
        role_scores = group["scores"]
        best_fit_roles_for_copilot.append({
            "role": group["role"],
            "average_score": _insight_average(role_scores),
            "best_score": max(role_scores),
            "analyses": len(role_scores),
            "companies": sorted(group["companies"])[:5],
        })

    best_fit_roles_for_copilot.sort(
        key=lambda item: (item["average_score"], item["best_score"], item["analyses"]),
        reverse=True,
    )

    career_insights_summary["best_fit_roles"] = best_fit_roles_for_copilot[:6]
    career_insights_summary["strongest_skills"] = sorted(
        matched_counts.values(),
        key=lambda item: item["count"],
        reverse=True,
    )[:10]
    career_insights_summary["recurring_skill_gaps"] = sorted(
        missing_counts.values(),
        key=lambda item: item["count"],
        reverse=True,
    )[:10]

    if career_insights_summary["total_analyses"]:
        top_role = (career_insights_summary["best_fit_roles"] or [{}])[0].get("role")
        top_gap = (career_insights_summary["recurring_skill_gaps"] or [{}])[0].get("skill")
        average_score = career_insights_summary["average_score"]
        if top_role and top_gap:
            career_insights_summary["recommendation"] = (
                f"Your strongest observed role pattern is {top_role}, while {top_gap} "
                f"is a recurring gap. Prioritize that gap while targeting roles in this family. "
                f"Your current average AI Job Match is {average_score}%."
            )
        elif top_role:
            career_insights_summary["recommendation"] = (
                f"Your strongest observed role pattern is {top_role}. "
                f"Your current average AI Job Match is {average_score}%."
            )
        else:
            career_insights_summary["recommendation"] = (
                f"Your current average AI Job Match is {average_score}%. "
                "Use the component scores and recurring gaps to prioritize your preparation."
            )
    else:
        career_insights_summary["recommendation"] = (
            "No AI Job Match history is available yet. Focus the plan on the resume, "
            "saved interests, and target role until more jobs are analyzed."
        )

    prompt = f"""
You are JobTrack Career Copilot.

Create a realistic, personalized career strategy for a candidate who wants
to become a "{target_role}" within {days} days.

Use the candidate's resume, application activity, job-match history, saved
job interests, and the deterministic Career Insights below. Do not invent
candidate facts. Treat Career Insights as evidence calculated from saved
Job Match results, not as facts beyond those results.

Return ONLY valid JSON:
{{
  "readiness_score": 0,
  "summary": "Short personalized assessment.",
  "skill_gaps": [
    {{"skill": "Docker", "why": "Why it matters", "priority": "high"}}
  ],
  "recommended_roles": [
    {{"role": "Django Backend Developer", "reason": "Why this role fits"}}
  ],
  "weekly_plan": [
    {{"week": 1, "focus": "Foundation", "actions": ["...", "..."]}}
  ],
  "interview_plan": ["..."],
  "follow_up_recommendations": ["..."]
}}

Rules:
- readiness_score is 0-100.
- Skill gaps must be based on evidence from the resume and job-match history.
- Do not claim the candidate has a skill unless the resume supports it.
- Recommend roles that logically fit the current profile.
- Keep the plan actionable and realistic for {days} days.
- weekly_plan should cover the whole period at a high level, not just one week.
- Generate one roadmap object for each week needed to cover the selected period,
  using ceil(days / 7) weeks, capped at 12 weeks.
- For 90 days, generate exactly 12 roadmap weeks so the full 90-day plan is represented.
- Keep skill_gaps <= 8, recommended_roles <= 6, interview_plan <= 8,
  follow_up_recommendations <= 8.

TARGET ROLE:
{target_role}

TARGET DATE:
{target_date.isoformat()}

RESUME:
{resume_json}

SAVED INTERESTS:
{json.dumps(preferences.interests if preferences else [], ensure_ascii=False)}

RECENT APPLICATIONS:
{json.dumps(applications, ensure_ascii=False)}

RECENT JOB MATCHES:
{json.dumps(match_summary, ensure_ascii=False)}

CAREER INSIGHTS (CALCULATED FROM UP TO 100 SAVED JOB MATCHES):
{json.dumps(career_insights_summary, ensure_ascii=False)}

CAREER INSIGHTS USAGE RULES:
- Use recurring_skill_gaps to prioritize skill_gaps when they are relevant to the target role.
- Use best_fit_roles to recommend roles that are supported by actual Job Match history.
- Use strongest_skills to recognize demonstrated strengths, but do not claim proficiency beyond resume evidence.
- Use component_averages to explain readiness and choose realistic learning priorities.
- If the target role conflicts with the strongest historical role patterns, explain the gap and create a bridge plan rather than silently changing the target role.
- Do not copy the Career Insights recommendation blindly; turn it into actionable steps for the target role.
"""

    try:
        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt,
        )
        plan_data = json.loads(_clean_gemini_json(response.text))
    except json.JSONDecodeError as exc:
        return Response(
            {"detail": "Gemini returned invalid Career Copilot JSON.", "details": str(exc)},
            status=status.HTTP_502_BAD_GATEWAY,
        )
    except Exception as exc:
        print("CAREER COPILOT ERROR:", repr(exc))
        return Response(
            {"detail": "Career Copilot is temporarily unavailable. Check the Gemini API configuration."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    try:
        readiness_score = max(
            0,
            min(100, int(plan_data.get("readiness_score", 0))),
        )
    except (TypeError, ValueError):
        readiness_score = 0

    plan = CareerCopilotPlan.objects.create(
        user=request.user,
        goal=goal,
        readiness_score=readiness_score,
        summary=str(plan_data.get("summary", ""))[:10000],
        skill_gaps=plan_data.get("skill_gaps", [])[:8] if isinstance(plan_data.get("skill_gaps", []), list) else [],
        recommended_roles=plan_data.get("recommended_roles", [])[:6] if isinstance(plan_data.get("recommended_roles", []), list) else [],
        weekly_plan=plan_data.get("weekly_plan", [])[:12] if isinstance(plan_data.get("weekly_plan", []), list) else [],
        interview_plan=plan_data.get("interview_plan", [])[:8] if isinstance(plan_data.get("interview_plan", []), list) else [],
        follow_up_recommendations=plan_data.get("follow_up_recommendations", [])[:8] if isinstance(plan_data.get("follow_up_recommendations", []), list) else [],
    )

    return Response(
        {
            "goal": CareerGoalSerializer(goal).data,
            "plan": CareerCopilotPlanSerializer(plan).data,
        },
        status=status.HTTP_200_OK,
    )


# ============================================================
# AI CAREER INSIGHTS
# ============================================================

@api_view(["GET", "DELETE"])
@permission_classes([PlatformAccessPermission])
def ai_career_insights(request):
    """
    Build deterministic career insights from the authenticated user's
    Job Match history.

    No Gemini call is used here. These insights are calculated directly from
    saved JobMatchAnalysis records so the numbers remain transparent,
    repeatable, fast, and inexpensive.
    """

    if request.method == "DELETE":
        analysis_id = (
            request.data.get("analysis_id")
            or request.query_params.get("analysis_id")
        )

        if not analysis_id:
            return Response(
                {"detail": "analysis_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        analysis = get_object_or_404(
            JobMatchAnalysis,
            id=analysis_id,
            user=request.user,
        )
        analysis.delete()

        return Response(
            {"detail": "Job analysis deleted successfully."},
            status=status.HTTP_200_OK,
        )

    analyses = list(
        JobMatchAnalysis.objects
        .filter(user=request.user)
        .order_by("-created_at")[:100]
    )

    if not analyses:
        return Response({
            "total_analyses": 0,
            "average_score": 0,
            "best_score": 0,
            "score_distribution": {
                "strong": 0,
                "good": 0,
                "consider": 0,
                "low": 0,
            },
            "component_averages": {
                "skills": 0,
                "experience": 0,
                "projects": 0,
                "education": 0,
                "keywords": 0,
            },
            "best_fit_roles": [],
            "strongest_skills": [],
            "recurring_skill_gaps": [],
            "recent_matches": [],
            "recommendation": (
                "Analyze a few jobs with JobTrack AI to discover your strongest "
                "target roles and recurring skill gaps."
            ),
        })

    def average(values):
        return round(sum(values) / len(values)) if values else 0

    scores = [int(item.overall_score or 0) for item in analyses]

    component_averages = {
        "skills": average([int(item.skills_score or 0) for item in analyses]),
        "experience": average([int(item.experience_score or 0) for item in analyses]),
        "projects": average([int(item.projects_score or 0) for item in analyses]),
        "education": average([int(item.education_score or 0) for item in analyses]),
        "keywords": average([int(item.keyword_score or 0) for item in analyses]),
    }

    score_distribution = {
        "strong": sum(score >= 80 for score in scores),
        "good": sum(65 <= score < 80 for score in scores),
        "consider": sum(50 <= score < 65 for score in scores),
        "low": sum(score < 50 for score in scores),
    }

    # ------------------------------------------------------------
    # BEST-FIT ROLES
    # ------------------------------------------------------------
    role_groups = {}
    for item in analyses:
        role = str(item.job_title or "").strip()
        if not role:
            continue

        normalized = re.sub(r"\s+", " ", role).strip().lower()
        group = role_groups.setdefault(
            normalized,
            {
                "role": role,
                "scores": [],
                "companies": set(),
            },
        )
        group["scores"].append(int(item.overall_score or 0))
        if item.company:
            group["companies"].add(item.company.strip())

    best_fit_roles = []
    for group in role_groups.values():
        role_scores = group["scores"]
        best_fit_roles.append({
            "role": group["role"],
            "average_score": average(role_scores),
            "best_score": max(role_scores),
            "analyses": len(role_scores),
            "companies": sorted(group["companies"])[:5],
        })

    best_fit_roles.sort(
        key=lambda item: (item["average_score"], item["best_score"], item["analyses"]),
        reverse=True,
    )
    best_fit_roles = best_fit_roles[:6]

    # ------------------------------------------------------------
    # SKILL FREQUENCIES
    # ------------------------------------------------------------
    matched_counts = {}
    missing_counts = {}

    def add_frequency(target, value):
        if not isinstance(value, str):
            return
        cleaned = re.sub(r"\s+", " ", value).strip()
        if not cleaned:
            return
        normalized = cleaned.lower()
        existing = target.get(normalized)
        if existing:
            existing["count"] += 1
        else:
            target[normalized] = {"skill": cleaned, "count": 1}

    for item in analyses:
        for skill in item.matched_skills or []:
            add_frequency(matched_counts, skill)
        for skill in item.missing_skills or []:
            add_frequency(missing_counts, skill)

    strongest_skills = sorted(
        matched_counts.values(),
        key=lambda item: item["count"],
        reverse=True,
    )[:10]

    recurring_skill_gaps = sorted(
        missing_counts.values(),
        key=lambda item: item["count"],
        reverse=True,
    )[:10]

    # ------------------------------------------------------------
    # RECENT MATCHES
    # ------------------------------------------------------------
    recent_matches = [
        {
            "id": item.id,
            "job_title": item.job_title,
            "company": item.company,
            "location": item.location,
            "score": item.overall_score,
            "skills_score": item.skills_score,
            "experience_score": item.experience_score,
            "projects_score": item.projects_score,
            "education_score": item.education_score,
            "keyword_score": item.keyword_score,
            "matched_skills": item.matched_skills or [],
            "missing_skills": item.missing_skills or [],
            "important_requirements": item.important_requirements or [],
            "strengths": item.strengths or [],
            "concerns": item.concerns or [],
            "recommendation": item.recommendation,
            "recommendation_reason": item.recommendation_reason,
            "score_explanation": item.score_explanation,
            "job_url": item.job_url,
            "created_at": item.created_at,
        }
        for item in analyses
    ]

    # ------------------------------------------------------------
    # DETERMINISTIC RECOMMENDATION
    # ------------------------------------------------------------
    average_score = average(scores)
    top_role = best_fit_roles[0] if best_fit_roles else None
    top_gap = recurring_skill_gaps[0] if recurring_skill_gaps else None

    if top_role:
        recommendation = (
            f"Your strongest analyzed target is {top_role['role']} with an "
            f"average match of {top_role['average_score']}%."
        )
    else:
        recommendation = (
            "Continue analyzing jobs to identify the roles where your profile "
            "has the strongest fit."
        )

    if top_gap and top_gap["count"] >= 2:
        recommendation += (
            f" {top_gap['skill']} is your most recurring skill gap, appearing "
            f"in {top_gap['count']} analyzed job matches."
        )

    if average_score >= 80:
        recommendation += " Your current analyzed-job fit is strong; prioritize targeted applications."
    elif average_score >= 65:
        recommendation += " Your fit is promising; close the recurring gaps while applying selectively."
    elif average_score >= 50:
        recommendation += " Your fit is mixed; focus on the highest-frequency gaps before broadening applications."
    else:
        recommendation += " Your analyzed fit is currently low; strengthen core requirements before broad applications."

    return Response({
        "total_analyses": len(analyses),
        "average_score": average_score,
        "best_score": max(scores),
        "score_distribution": score_distribution,
        "component_averages": component_averages,
        "best_fit_roles": best_fit_roles,
        "strongest_skills": strongest_skills,
        "recurring_skill_gaps": recurring_skill_gaps,
        "recent_matches": recent_matches,
        "recommendation": recommendation,
    })


# ============================================================
# AI ATS ANALYSIS
# ============================================================

def _clean_gemini_json(text):
    """Remove common Markdown wrappers before parsing Gemini JSON."""

    text = (text or "").strip()

    if text.startswith("```json"):
        text = text[7:]
    elif text.startswith("```"):
        text = text[3:]

    if text.endswith("```"):
        text = text[:-3]

    return text.strip()


@api_view(["POST"])
@permission_classes([PlatformAccessPermission])
def ai_ats_analysis(request):
    """
    Analyze a saved resume against a job description with Gemini.

    The resume is always loaded from the authenticated user's database
    record. The client only supplies the resume id and job description.
    """

    resume_id = request.data.get("resume_id")
    job_description = str(request.data.get("job_description", "")).strip()

    if not resume_id:
        return Response(
            {"detail": "resume_id is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(job_description) < 80:
        return Response(
            {"detail": "Please provide a complete Job Description (at least 80 characters)."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(job_description) > 30000:
        return Response(
            {"detail": "The Job Description is too long. Please keep it under 30,000 characters."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    resume = get_object_or_404(
        Resume,
        id=resume_id,
        user=request.user,
    )

    resume_data = resume.data or {}

    # Keep the prompt focused and prevent accidental oversized payloads.
    resume_json = json.dumps(
        resume_data,
        ensure_ascii=False,
        separators=(",", ":"),
    )[:30000]

    prompt = f"""
You are an expert ATS resume analyst and career coach.

Analyze the candidate's resume against the target Job Description.
Be strict, factual, and useful. Never invent candidate experience, skills,
certifications, education, employers, job titles, or achievements.

RESUME JSON:
{resume_json}

JOB DESCRIPTION:
{job_description}

Return ONLY valid JSON with exactly this structure:
{{
  "score": 0,
  "summary": "Short explanation of the overall match.",
  "keyword_score": 0,
  "experience_score": 0,
  "skills_score": 0,
  "education_score": 0,
  "matched_keywords": ["keyword"],
  "missing_keywords": ["keyword"],
  "important_requirements": [
    {{"requirement": "...", "matched": true, "evidence": "..."}}
  ],
  "strengths": ["..."],
  "improvements": ["..."],
  "bullet_suggestions": [
    {{
      "section": "experience|project|summary",
      "current": "Only quote or closely reference an existing candidate statement.",
      "suggestion": "Improved wording without adding facts not present in the resume.",
      "reason": "Why this improves relevance."
    }}
  ]
}}

Rules:
- All scores are integers from 0 to 100.
- The overall score must reflect the actual match, not optimism.
- matched_keywords must appear in both the resume and Job Description.
- missing_keywords must be important terms from the Job Description that are not clearly supported by the resume.
- Do not recommend adding a missing skill as if the candidate has it. Say to add it only if the candidate genuinely has that skill.
- important_requirements should focus on concrete skills, years of experience, education, tools, responsibilities, certifications, and domain requirements.
- bullet_suggestions may improve wording, but must not invent metrics, employers, projects, technologies, or responsibilities.
- Keep arrays concise: maximum 20 matched keywords, 20 missing keywords, 12 requirements, 8 strengths, 10 improvements, and 6 bullet suggestions.
- Return ONLY JSON. No Markdown fences and no text outside the JSON object.
"""

    try:
        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt,
        )

        text = _clean_gemini_json(response.text)
        analysis = json.loads(text)

    except json.JSONDecodeError as exc:
        print("AI ATS JSON ERROR:", repr(exc))
        return Response(
            {"detail": "The AI returned an invalid analysis. Please try again."},
            status=status.HTTP_502_BAD_GATEWAY,
        )
    except Exception as exc:
        print("AI ATS ERROR:", repr(exc))
        return Response(
            {"detail": "AI ATS analysis is temporarily unavailable. Check your AI API configuration and try again."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    # Normalize the response so the frontend receives predictable types.
    def score(name):
        try:
            return max(0, min(100, int(analysis.get(name, 0))))
        except (TypeError, ValueError):
            return 0

    result = {
        "score": score("score"),
        "summary": str(analysis.get("summary", "")).strip(),
        "keyword_score": score("keyword_score"),
        "experience_score": score("experience_score"),
        "skills_score": score("skills_score"),
        "education_score": score("education_score"),
        "matched_keywords": analysis.get("matched_keywords", [])[:20],
        "missing_keywords": analysis.get("missing_keywords", [])[:20],
        "important_requirements": analysis.get("important_requirements", [])[:12],
        "strengths": analysis.get("strengths", [])[:8],
        "improvements": analysis.get("improvements", [])[:10],
        "bullet_suggestions": analysis.get("bullet_suggestions", [])[:6],
        "resume_id": resume.id,
        "resume_title": resume.title,
        "analyzed_at": timezone.now().isoformat(),
    }

    application = None
    application_id = request.data.get("application_id")
    if application_id:
        application = get_object_or_404(
            Application,
            id=application_id,
            user=request.user,
        )
        application.selected_resume = resume
        application.save(update_fields=["selected_resume"])

    ats_record = ATSAnalysis.objects.create(
        user=request.user,
        resume=resume,
        application=application,
        job_description=job_description,
        score=result["score"],
        keyword_score=result["keyword_score"],
        experience_score=result["experience_score"],
        skills_score=result["skills_score"],
        education_score=result["education_score"],
        summary=result["summary"],
        matched_keywords=result["matched_keywords"],
        missing_keywords=result["missing_keywords"],
        important_requirements=result["important_requirements"],
        strengths=result["strengths"],
        improvements=result["improvements"],
        bullet_suggestions=result["bullet_suggestions"],
    )

    result["analysis_id"] = ats_record.id
    result["application_id"] = application.id if application else None
    return Response(result, status=status.HTTP_200_OK)


# ============================================================
# AI RESUME TAILORING
# ============================================================

@api_view(["POST"])
@permission_classes([PlatformAccessPermission])
def ai_tailor_resume(request):
    """
    Tailor a saved resume for a specific Job Description with Gemini.

    The AI is instructed to preserve the candidate's facts and return the
    same structured resume shape used by ResumeBuilder.jsx. The endpoint
    does not overwrite the original resume; the frontend can save the
    returned version as a new resume after the user reviews it.
    """

    resume_id = request.data.get("resume_id")
    job_description = str(request.data.get("job_description", "")).strip()

    if not resume_id:
        return Response(
            {"detail": "resume_id is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(job_description) < 80:
        return Response(
            {"detail": "Please provide a complete Job Description (at least 80 characters)."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(job_description) > 30000:
        return Response(
            {"detail": "The Job Description is too long. Please keep it under 30,000 characters."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    resume = get_object_or_404(
        Resume,
        id=resume_id,
        user=request.user,
    )

    resume_json = json.dumps(
        resume.data or {},
        ensure_ascii=False,
        separators=(",", ":"),
    )[:30000]

    prompt = f"""
You are an expert resume writer specializing in ATS optimization.

Tailor the candidate's existing resume for the target Job Description.
The candidate must remain truthful. You may improve wording, ordering,
clarity, keyword alignment, and emphasis, but you MUST NOT invent or imply
facts that are not supported by the original resume.

ORIGINAL RESUME JSON:
{resume_json}

TARGET JOB DESCRIPTION:
{job_description}

Return ONLY valid JSON using this exact resume structure:
{{
  "resumeTitle": "...",
  "personal": {{
    "fullName": "...",
    "jobTitle": "...",
    "email": "...",
    "phone": "...",
    "location": "...",
    "linkedin": "...",
    "portfolio": "...",
    "github": "..."
  }},
  "summary": "...",
  "experience": [],
  "education": [],
  "projects": [],
  "skills": "...",
  "certifications": "...",
  "achievements": "..."
}}

Rules:
- Preserve every real employer, job title, degree, institution, project, certification,
  achievement, date, link, and contact detail from the original unless there is a clear
  formatting reason to keep it unchanged.
- Never invent metrics, percentages, technologies, responsibilities, employers, clients,
  awards, certifications, education, years of experience, or job titles.
- Do not add a missing skill merely because it appears in the Job Description.
- You may reorder existing skills so the most relevant supported skills appear first.
- You may rewrite the professional summary using only facts already present in the resume.
- You may rewrite experience/project descriptions to make existing facts clearer and more
  relevant to the target role. Do not fabricate achievements.
- Keep all array item fields compatible with the original resume. If a field is not present,
  use an empty string rather than inventing content.
- Keep the resume concise and ATS-friendly.
- Do not remove useful existing content just to make the resume shorter.
- Return ONLY JSON. No Markdown fences and no explanation outside the JSON object.
"""

    try:
        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt,
        )
        text = _clean_gemini_json(response.text)
        tailored = json.loads(text)
    except json.JSONDecodeError as exc:
        print("AI TAILOR JSON ERROR:", repr(exc))
        return Response(
            {"detail": "The AI returned an invalid tailored resume. Please try again."},
            status=status.HTTP_502_BAD_GATEWAY,
        )
    except Exception as exc:
        print("AI TAILOR ERROR:", repr(exc))
        return Response(
            {"detail": "AI resume tailoring is temporarily unavailable. Check your AI API configuration and try again."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    original = resume.data or {}

    # Keep the shape predictable and protect immutable/contact fields from
    # accidental AI changes. The user can still edit everything in ResumeBuilder.
    personal_original = original.get("personal") or {}
    personal_tailored = tailored.get("personal") or {}
    safe_personal = {
        key: personal_original.get(key, personal_tailored.get(key, ""))
        for key in [
            "fullName", "jobTitle", "email", "phone", "location",
            "linkedin", "portfolio", "github",
        ]
    }

    def safe_string(value, fallback=""):
        return str(value).strip() if value is not None else fallback

    def safe_list(value):
        return value if isinstance(value, list) else []

    tailored_data = {
        "resumeTitle": safe_string(
            tailored.get("resumeTitle"),
            f"{resume.title} - Tailored",
        ),
        "personal": safe_personal,
        "summary": safe_string(tailored.get("summary"), original.get("summary", "")),
        "experience": safe_list(tailored.get("experience")),
        "education": safe_list(tailored.get("education")),
        "projects": safe_list(tailored.get("projects")),
        "skills": safe_string(tailored.get("skills"), original.get("skills", "")),
        "certifications": safe_string(
            tailored.get("certifications"),
            original.get("certifications", ""),
        ),
        "achievements": safe_string(
            tailored.get("achievements"),
            original.get("achievements", ""),
        ),
    }

    return Response(
        {
            "resume_id": resume.id,
            "source_resume_title": resume.title,
            "tailored_resume": tailored_data,
            "job_description_length": len(job_description),
            "tailored_at": timezone.now().isoformat(),
        },
        status=status.HTTP_200_OK,
    )


# ============================================================
# ATS ANALYSIS HISTORY
# ============================================================

class ATSAnalysisViewSet(viewsets.ReadOnlyModelViewSet):

    serializer_class = ATSAnalysisSerializer
    permission_classes = [PlatformAccessPermission]

    def get_queryset(self):
        queryset = ATSAnalysis.objects.filter(
            user=self.request.user
        ).select_related("resume", "application").order_by("-created_at")

        resume_id = self.request.query_params.get("resume")
        application_id = self.request.query_params.get("application")

        if resume_id:
            queryset = queryset.filter(resume_id=resume_id)
        if application_id:
            queryset = queryset.filter(application_id=application_id)

        return queryset


# ============================================================
# APPLICATIONS
# ============================================================

class ApplicationViewSet(viewsets.ModelViewSet):

    serializer_class = ApplicationSerializer
    permission_classes = [PlatformAccessPermission]

    def get_queryset(self):
        """
        Only show ACTIVE applications.

        Rejected applications remain in the database so that
        dashboard statistics can calculate exact rejection counts,
        but they do not appear in the active Tracker.
        """

        return (
            Application.objects
            .filter(user=self.request.user)
            .exclude(status="rejected")
            .order_by("-created_at")
        )

    def perform_create(self, serializer):
        """
        Attach application to logged-in user.
        """

        serializer.save(
            user=self.request.user
        )

    def perform_update(self, serializer):
        """
        If status becomes rejected, keep the record in the
        database but hide it from the active tracker.

        This allows the dashboard to maintain exact rejection
        statistics.
        """

        instance = self.get_object()

        new_status = self.request.data.get(
            "status",
            instance.status
        )

        serializer.save(
            status=new_status
        )

    def destroy(self, request, *args, **kwargs):

        instance = self.get_object()

        self.perform_destroy(instance)

        return Response(
            {
                "detail": "Application deleted successfully."
            },
            status=204
        )


# ============================================================
# NOTES
# ============================================================

class NoteViewSet(viewsets.ModelViewSet):

    serializer_class = NoteSerializer
    permission_classes = [PlatformAccessPermission]

    def get_queryset(self):

        return (
            Note.objects
            .filter(
                application__user=self.request.user
            )
            .order_by("-created_at")
        )

    def perform_create(self, serializer):

        application_id = self.request.data.get(
            "application"
        )

        application = Application.objects.get(
            id=application_id,
            user=self.request.user
        )

        serializer.save(
            application=application
        )


# ============================================================
# JOB LISTINGS
# ============================================================

class JobListingViewSet(viewsets.ReadOnlyModelViewSet):

    queryset = JobListing.objects.all().order_by(
        "-cached_at"
    )

    serializer_class = JobListingSerializer
    permission_classes = [
        permissions.IsAuthenticated
    ]


# ============================================================
# SAVED JOBS
# ============================================================

@api_view(["GET"])
@permission_classes([PlatformAccessPermission])
def saved_jobs(request):
    """
    Return all jobs saved by the logged-in user.
    """

    saved = (
        SavedJob.objects
        .filter(user=request.user)
        .select_related("job")
        .order_by("-saved_at")
    )

    data = []

    for item in saved:
        job = item.job

        data.append({
            "id": item.id,
            "job_id": job.id,
            "adzuna_ref": job.adzuna_ref,
            "title": job.title,
            "company": job.company,
            "location": job.location,
            "saved_at": item.saved_at,
            "saved": True,
        })

    return Response({
        "saved_jobs": data,
        "count": len(data),
    })


@api_view(["POST"])
@permission_classes([PlatformAccessPermission])
def save_job(request, job_id):
    """
    Save an existing cached JobListing for the logged-in user.
    """

    job = get_object_or_404(
        JobListing,
        id=job_id
    )

    saved_job, created = SavedJob.objects.get_or_create(
        user=request.user,
        job=job,
    )

    return Response({
        "success": True,
        "saved": True,
        "created": created,
        "saved_job_id": saved_job.id,
        "job_id": job.id,
    }, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


@api_view(["DELETE"])
@permission_classes([PlatformAccessPermission])
def unsave_job(request, job_id):
    """
    Remove a saved job belonging to the logged-in user.
    """

    deleted, _ = SavedJob.objects.filter(
        user=request.user,
        job_id=job_id,
    ).delete()

    if not deleted:
        return Response({
            "success": False,
            "saved": False,
            "message": "Job was not saved."
        }, status=status.HTTP_404_NOT_FOUND)

    return Response({
        "success": True,
        "saved": False,
        "job_id": job_id,
    })


@api_view(["GET"])
@permission_classes([PlatformAccessPermission])
def job_saved_status(request, job_id):
    """
    Check whether the logged-in user saved a specific job.
    """

    exists = SavedJob.objects.filter(
        user=request.user,
        job_id=job_id,
    ).exists()

    return Response({
        "job_id": job_id,
        "saved": exists,
    })


# ============================================================
# DASHBOARD STATISTICS
# ============================================================

@api_view(["GET"])
@permission_classes([PlatformAccessPermission])
def dashboard_stats(request):

    """
    Exact dashboard statistics.

    Rejected applications are included in the statistics,
    but excluded from the active application list.
    """

    user = request.user

    applications = Application.objects.filter(
        user=user
    )

    total = applications.count()

    interested = applications.filter(
        status="interested"
    ).count()

    applied = applications.filter(
        status="applied"
    ).count()

    interviews = applications.filter(
        status="interview_scheduled"
    ).count()

    offers = applications.filter(
        status="offer"
    ).count()

    rejected = applications.filter(
        status="rejected"
    ).count()

    active = applications.exclude(
        status="rejected"
    ).count()

    # Applications which received a meaningful response.
    responded = applications.filter(
        status__in=[
            "interview_scheduled",
            "offer",
            "rejected",
        ]
    ).count()

    response_rate = 0

    if total > 0:
        response_rate = round(
            (responded / total) * 100
        )

    return Response({

        # Overall numbers
        "total": total,
        "applications": active,
        "active": active,

        # Exact pipeline numbers
        "interested": interested,
        "applied": applied,
        "interviews": interviews,
        "offers": offers,
        "rejected": rejected,

        # Response statistics
        "responded": responded,
        "response_rate": response_rate,
    })


# ============================================================
# APPLICATION SUMMARY
# ============================================================

@api_view(["GET"])
@permission_classes([PlatformAccessPermission])
def application_summary(request):

    applications = Application.objects.filter(
        user=request.user
    )

    return Response({

        "total": applications.count(),

        "active": applications.exclude(
            status="rejected"
        ).count(),

        "interested": applications.filter(
            status="interested"
        ).count(),

        "applied": applications.filter(
            status="applied"
        ).count(),

        "interviews": applications.filter(
            status="interview_scheduled"
        ).count(),

        "offers": applications.filter(
            status="offer"
        ).count(),

        "rejected": applications.filter(
            status="rejected"
        ).count(),
    })


# ============================================================
# GMAIL TOUCHPOINTS
# ============================================================

@api_view(["GET"])
@permission_classes([PlatformAccessPermission])
def gmail_touchpoints(request):

    if not get_platform_settings().enable_gmail_integration:
        return Response(
            {"detail": "Gmail integration is currently disabled by the administrator."},
            status=status.HTTP_403_FORBIDDEN,
        )

    applications = (
        Application.objects
        .filter(
            user=request.user
        )
        .exclude(
            status="rejected"
        )
        .prefetch_related(
            "touchpoints"
        )
        .order_by(
            "-created_at"
        )
    )

    data = []

    for application in applications:

        touchpoints = (
            application.touchpoints
            .all()
            .order_by("-received_at")
        )

        data.append({

            "application_id": application.id,

            "company": application.company,

            "role_title": application.role_title,

            "status": application.status,

            "emails": [

                {
                    "id": touchpoint.id,

                    "subject": touchpoint.email_subject,

                    "status": touchpoint.classified_status,

                    "received_at": touchpoint.received_at,
                }

                for touchpoint in touchpoints
            ],
        })

    return Response(data)


# ============================================================
# GMAIL HISTORY
# ============================================================

class GmailHistoryView(APIView):

    permission_classes = [
        PlatformAccessPermission
    ]

    def get(self, request):

        if not get_platform_settings().enable_gmail_integration:
            return Response(
                {"detail": "Gmail integration is currently disabled by the administrator."},
                status=status.HTTP_403_FORBIDDEN,
            )

        # ----------------------------------------------------
        # CHECK GMAIL CONNECTION
        # ----------------------------------------------------

        connected = GoogleCredential.objects.filter(
            user=request.user
        ).exists()

        if not connected:
            return Response({
                "connected": False,
                "email": "",
                "emails": [],
                "totalProcessed": 0,
                "total_processed": 0,
            })

        # ----------------------------------------------------
        # GET GMAIL TOUCHPOINT HISTORY
        #
        # IMPORTANT:
        # Do NOT exclude rejected applications here.
        # Gmail history is historical email activity, so a
        # rejection email should remain visible even after the
        # related application is marked as rejected.
        # ----------------------------------------------------

        touchpoints = (
            Touchpoint.objects
            .filter(
                application__user=request.user
            )
            .select_related(
                "application"
            )
            .order_by(
                "-received_at"
            )[:100]
        )

        emails = []

        for touchpoint in touchpoints:

            application = touchpoint.application

            emails.append({

                "id": touchpoint.id,

                "application_id": application.id,

                "company": application.company,

                "role_title": application.role_title,

                "subject": touchpoint.email_subject,

                "classification": touchpoint.classified_status,

                # Application status is more useful here than
                # repeating the email classification.
                "status": application.status,

                "received_at": touchpoint.received_at,
            })

        return Response({

            "connected": connected,

            "email": (
                request.user.email
                if connected
                else ""
            ),

            "emails": emails,

            "totalProcessed": len(emails),

            "total_processed": len(emails),
        })


# ============================================================
# GOOGLE OAUTH
# ============================================================

SCOPES = [
    "openid",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/userinfo.profile",
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/calendar.events",
]


REDIRECT_URI = getattr(
    settings,
    "GOOGLE_CONNECT_REDIRECT_URI",
    "http://localhost:8000/api/auth/google/callback/",
)


def build_flow(code_verifier=None):
    client_config = {
        "web": {
            "client_id": settings.GOOGLE_CLIENT_ID,
            "client_secret": settings.GOOGLE_CLIENT_SECRET,
            "auth_uri": "https://accounts.google.com/o/oauth2/auth",
            "token_uri": "https://oauth2.googleapis.com/token",
            "redirect_uris": [REDIRECT_URI],
        }
    }

    flow = Flow.from_client_config(
        client_config,
        scopes=SCOPES,
        redirect_uri=REDIRECT_URI,
        autogenerate_code_verifier=(code_verifier is None),
    )

    if code_verifier:
        flow.code_verifier = code_verifier

    return flow


# ============================================================
# GOOGLE CONNECT
# ============================================================

@api_view(["GET"])
@permission_classes([PlatformAccessPermission])
def google_connect(request):
    if not get_platform_settings().enable_gmail_integration:
        return Response(
            {"detail": "Gmail integration is currently disabled by the administrator."},
            status=status.HTTP_403_FORBIDDEN,
        )

    flow = build_flow()

    auth_url, google_state = flow.authorization_url(
        access_type="offline",
        include_granted_scopes="true",
        prompt="consent",
    )

    # Do not depend on the Django session for the OAuth callback.
    # Put the authenticated user ID and PKCE verifier into a
    # Django-signed state value instead.
    oauth_state = signing.dumps(
        {
            "user_id": request.user.id,
            "code_verifier": flow.code_verifier,
        },
        salt="google-oauth",
    )

    # Replace Google's generated state with our signed state.
    auth_url = auth_url.replace(
        f"state={google_state}",
        f"state={oauth_state}",
        1,
    )

    return JsonResponse({
        "auth_url": auth_url,
    })


# ============================================================
# GOOGLE CALLBACK
# ============================================================

@api_view(["GET"])
@permission_classes([])
def google_callback(request):
    state = request.GET.get("state")

    if not state:
        return JsonResponse(
            {
                "error": "Missing Google OAuth state.",
            },
            status=400,
        )

    # Verify the signed state and expire it after 10 minutes.
    try:
        state_data = signing.loads(
            state,
            salt="google-oauth",
            max_age=600,
        )
    except signing.SignatureExpired:
        return JsonResponse(
            {
                "error": (
                    "Google authentication session expired. "
                    "Please try again."
                ),
            },
            status=400,
        )
    except signing.BadSignature:
        return JsonResponse(
            {
                "error": "Invalid Google authentication state.",
            },
            status=400,
        )

    user_id = state_data.get("user_id")
    code_verifier = state_data.get("code_verifier")

    if not user_id:
        return JsonResponse(
            {
                "error": "Invalid Google authentication user.",
            },
            status=400,
        )

    if not code_verifier:
        return JsonResponse(
            {
                "error": "Missing Google OAuth verifier.",
            },
            status=400,
        )

    try:
        user = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return JsonResponse(
            {
                "error": "User not found.",
            },
            status=404,
        )

    flow = build_flow(
        code_verifier=code_verifier,
    )

    try:
        flow.fetch_token(
            authorization_response=request.build_absolute_uri(),
        )
    except Exception as e:
        print("GOOGLE TOKEN ERROR:", repr(e))

        return JsonResponse(
            {
                "error": "Failed to authenticate with Google.",
                "details": str(e),
            },
            status=400,
        )

    credentials = flow.credentials

    if not credentials.token:
        return JsonResponse(
            {
                "error": "Google did not return an access token.",
            },
            status=400,
        )

    # Keep the existing refresh token if Google does not send a new
    # one during a later reconnect.
    existing = GoogleCredential.objects.filter(
        user=user
    ).first()

    refresh_token = (
        credentials.refresh_token
        or (
            existing.refresh_token
            if existing
            else ""
        )
    )

    GoogleCredential.objects.update_or_create(
        user=user,
        defaults={
            "oauth_token": credentials.token,
            "refresh_token": refresh_token,
        },
    )

    return HttpResponseRedirect(
        f"{settings.FRONTEND_URL}/?gmail_connected=1"
    )


# ============================================================
# GOOGLE DISCONNECT
# ============================================================

@api_view(["POST"])
@permission_classes([PlatformAccessPermission])
def google_disconnect(request):
    """Revoke Google OAuth and remove the local credential."""
    if not get_platform_settings().enable_gmail_integration:
        return Response(
            {"detail": "Gmail integration is currently disabled by the administrator."},
            status=status.HTTP_403_FORBIDDEN,
        )
    try:
        credential = GoogleCredential.objects.get(user=request.user)
    except GoogleCredential.DoesNotExist:
        return Response(
            {
                "success": True,
                "connected": False,
                "message": "Google account is already disconnected.",
            },
            status=status.HTTP_200_OK,
        )

    token_to_revoke = credential.refresh_token or credential.oauth_token

    if token_to_revoke:
        try:
            response = requests.post(
                "https://oauth2.googleapis.com/revoke",
                params={"token": token_to_revoke},
                timeout=15,
            )
            if response.status_code not in (200, 204):
                print(
                    "GOOGLE REVOKE STATUS:",
                    response.status_code,
                    response.text,
                )
        except requests.RequestException as e:
            print("GOOGLE TOKEN REVOKE ERROR:", repr(e))

    credential.delete()

    # Clear synced Gmail touchpoints for this user so disconnected emails do not linger
    Touchpoint.objects.filter(
        application__user=request.user,
        gmail_message_id__isnull=False,
    ).exclude(gmail_message_id="").delete()

    return Response(
        {
            "success": True,
            "connected": False,
            "message": "Google account disconnected successfully.",
        },
        status=status.HTTP_200_OK,
    )


# ============================================================
# JOB SEARCH - ADZUNA
# ============================================================

@api_view(["GET"])
@permission_classes([PlatformAccessPermission])
def job_search(request):

    query = request.GET.get(
        "q",
        "developer"
    )

    location = request.GET.get(
        "location",
        ""
    )

    url = (
        "https://api.adzuna.com/"
        "v1/api/jobs/in/search/1"
    )

    params = {

        "app_id":
            settings.ADZUNA_APP_ID,

        "app_key":
            settings.ADZUNA_APP_KEY,

        "results_per_page":
            15,

        "what":
            query,

        "where":
            location,

        "content-type":
            "application/json",
    }

    try:

        response = requests.get(
            url,
            params=params,
            timeout=15
        )

    except requests.RequestException as e:

        return JsonResponse(
            {
                "error":
                    f"Could not fetch jobs: {str(e)}"
            },
            status=502
        )

    if response.status_code != 200:

        return JsonResponse(
            {
                "error":
                    "Could not fetch jobs"
            },
            status=502
        )

    data = response.json()

    results = []

    for job in data.get(
        "results",
        []
    ):

        results.append({

            "adzuna_ref":
                job.get("id"),

            "title":
                job.get("title"),

            "company":
                job.get(
                    "company",
                    {}
                ).get(
                    "display_name",
                    "Unknown"
                ),

            "location":
                job.get(
                    "location",
                    {}
                ).get(
                    "display_name",
                    ""
                ),

            "url":
                job.get(
                    "redirect_url"
                ),
        })

    return JsonResponse({

        "results": results
    })


# ============================================================
# JOB PREFERENCES / USER INTERESTS
# ============================================================

@api_view(["GET", "POST", "PUT"])
@permission_classes([PlatformAccessPermission])
def job_preferences(request):

    preference, created = JobPreference.objects.get_or_create(
        user=request.user
    )

    if request.method == "GET":
        serializer = JobPreferenceSerializer(preference)
        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )

    serializer = JobPreferenceSerializer(
        preference,
        data=request.data,
        partial=True,
    )

    if not serializer.is_valid():
        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST,
        )

    serializer.save()

    # Saving interests from the onboarding popup means the user has
    # completed interest setup. Keep this state in Django so the
    # recommendation endpoint can work even on a new browser/device.
    if request.data.get("interests") is not None:
        preference.refresh_from_db()
        preference.onboarding_completed = True
        preference.save(update_fields=["onboarding_completed"])

    return Response(
        JobPreferenceSerializer(preference).data,
        status=status.HTTP_200_OK,
    )


# ============================================================
# RECOMMENDED JOBS
# ============================================================

@api_view(["GET"])
@permission_classes([PlatformAccessPermission])
def recommended_jobs(request):
    """
    Return personalized jobs using saved interests/locations.

    Optional filters:
      posted=24h | 48h
      experience=freshers | experienced

    Recent filters are applied at the Adzuna request level and verified
    against the listing's `created` timestamp. Experience filters are
    applied locally because Adzuna does not provide a consistent
    fresher/experienced filter.
    """
    preference = (
        JobPreference.objects.filter(user=request.user).first()
    )

    if not preference:
        return Response({
            "results": [], "count": 0, "total_available": 0,
            "page": 1, "page_size": 30, "has_next": False,
            "onboarding_required": True, "interests": [], "locations": [],
            "location": "", "work_type": "", "posted": "", "experience": "",
        })

    interests = [
        str(item).strip()
        for item in (preference.interests or [])
        if str(item).strip()
    ][:5]

    raw_location = str(getattr(preference, "location", "") or "").strip()
    locations = [
        item.strip() for item in raw_location.split("||") if item.strip()
    ][:3]

    work_type = str(getattr(preference, "work_type", "") or "").strip()

    posted_filter = str(
        request.GET.get("posted", "")
        or request.GET.get("posted_within", "")
    ).strip().lower()
    if posted_filter not in {"24h", "48h"}:
        posted_filter = ""

    experience_filter = str(
        request.GET.get("experience", "")
    ).strip().lower()
    if experience_filter in {"fresher", "entry", "entry-level", "entry_level"}:
        experience_filter = "freshers"
    elif experience_filter in {"experience", "exp"}:
        experience_filter = "experienced"
    elif experience_filter not in {"freshers", "experienced"}:
        experience_filter = ""

    if interests and not preference.onboarding_completed:
        preference.onboarding_completed = True
        preference.save(update_fields=["onboarding_completed"])

    if not interests or not locations:
        return Response({
            "results": [], "count": 0, "total_available": 0,
            "page": 1, "page_size": 30, "has_next": False,
            "onboarding_required": True,
            "interests": interests, "locations": locations,
            "location": " || ".join(locations), "work_type": work_type,
            "posted": posted_filter, "experience": experience_filter,
        })

    try:
        page = max(1, int(request.GET.get("page", "1")))
    except (TypeError, ValueError):
        page = 1

    page_size = 30

    interest_queries = {
        "Python": "Python developer",
        "Django": "Django developer",
        "React": "React developer",
        "JavaScript": "JavaScript developer",
        "Frontend": "Frontend developer",
        "Backend": "Backend developer",
        "Full Stack": "Full Stack developer",
        "Data Analyst": "Data Analyst",
        "Data Science": "Data Scientist",
        "Cyber Security": "Cyber Security",
        "Cloud / AWS": "AWS Cloud developer",
        "DevOps": "DevOps engineer",
        "AI / Machine Learning": "AI Machine Learning engineer",
        "UI / UX": "UI UX designer",
    }

    def query_for_interest(interest):
        return interest_queries.get(interest, f"{interest} jobs")

    # ------------------------------------------------------------
    # EXPERIENCE CLASSIFICATION
    # ------------------------------------------------------------
    fresher_patterns = [
        r"\bfresher(?:s)?\b",
        r"\bfresh graduate\b",
        r"\brecent graduate\b",
        r"\bentry[\s-]?level\b",
        r"\bjunior\b",
        r"\btrainee\b",
        r"\bintern(?:ship)?\b",
        r"\bno experience\b",
        r"\b0\s*(?:-|to)?\s*1\s*(?:years?|yrs?)\b",
        r"\b0\s*(?:-|to)\s*2\s*(?:years?|yrs?)\b",
        r"\b1\s*(?:-|to)\s*2\s*(?:years?|yrs?)\b",
    ]

    experienced_patterns = [
        r"\bsenior\b",
        r"\blead\b",
        r"\bprincipal\b",
        r"\barchitect\b",
        r"\bmanager\b",
        r"\bexperienced\b",
        r"\bmid[\s-]?level\b",
        r"\b[2-9]\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience\b",
        r"\b1[0-9]\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience\b",
    ]

    def experience_matches(job):
        if not experience_filter:
            return True

        title = str(job.get("title") or "")
        description = str(job.get("description") or "")
        title_lower = title.lower()
        text_lower = f"{title} {description}".lower()

        if experience_filter == "freshers":
            # Strong seniority in the title must override a generic
            # "graduate" mention somewhere in the description.
            if any(re.search(pattern, title_lower)
                   for pattern in experienced_patterns[:7]):
                return False
            return any(
                re.search(pattern, text_lower)
                for pattern in fresher_patterns
            )

        return any(
            re.search(pattern, text_lower)
            for pattern in experienced_patterns
        )

    def parse_created(value):
        if not value:
            return None
        try:
            raw = str(value).strip()
            if raw.endswith("Z"):
                raw = raw[:-1] + "+00:00"
            parsed = datetime.fromisoformat(raw)
            if timezone.is_naive(parsed):
                parsed = timezone.make_aware(
                    parsed, timezone.get_current_timezone()
                )
            return parsed
        except (TypeError, ValueError, OverflowError):
            return None

    # ------------------------------------------------------------
    # ADZUNA FETCH
    # ------------------------------------------------------------
    def fetch_jobs(pair, source_page):
        interest, location = pair
        params = {
            "app_id": settings.ADZUNA_APP_ID,
            "app_key": settings.ADZUNA_APP_KEY,
            "results_per_page": 30,
            "what": query_for_interest(interest),
            "where": location,
            "content-type": "application/json",
        }

        if posted_filter == "24h":
            params["max_days_old"] = 1
            params["sort_by"] = "date"
        elif posted_filter == "48h":
            params["max_days_old"] = 2
            params["sort_by"] = "date"

        try:
            response = requests.get(
                "https://api.adzuna.com/v1/api/jobs/in/search/"
                f"{source_page}",
                params=params,
                timeout=15,
            )
        except requests.RequestException as exc:
            return {
                "ok": False, "error": str(exc), "jobs": [],
                "source": pair, "source_page": source_page,
            }

        if response.status_code != 200:
            return {
                "ok": False,
                "error": f"Adzuna HTTP {response.status_code}",
                "jobs": [], "source": pair, "source_page": source_page,
            }

        try:
            data = response.json()
        except ValueError:
            return {
                "ok": False, "error": "Adzuna returned invalid JSON.",
                "jobs": [], "source": pair, "source_page": source_page,
            }

        return {
            "ok": True, "error": "", "jobs": data.get("results", []),
            "source": pair, "source_page": source_page,
            "source_count": int(data.get("count") or 0),
        }

    pairs = [
        (interest, location)
        for interest in interests
        for location in locations
    ]

    # A filtered request must start from source page 1. Otherwise page 2
    # could be requested before local filtering and produce an empty result.
    source_pages = [1] if (posted_filter or experience_filter) else [page]

    fetch_tasks = [
        (pair, source_page)
        for pair in pairs
        for source_page in source_pages
    ]

    from concurrent.futures import ThreadPoolExecutor, as_completed

    fetched = []
    max_workers = min(10, max(1, len(fetch_tasks)))

    with ThreadPoolExecutor(max_workers=max_workers) as executor:
        futures = [
            executor.submit(fetch_jobs, pair, source_page)
            for pair, source_page in fetch_tasks
        ]
        for future in as_completed(futures):
            fetched.append(future.result())

    merged = {}
    had_success = False
    first_error = None
    total_source_count = 0

    interest_terms = {
        interest: [
            token.lower()
            for token in re.findall(r"[a-zA-Z0-9]+", interest)
            if len(token) > 1
        ]
        for interest in interests
    }

    now = timezone.now()
    recent_cutoff = None
    if posted_filter == "24h":
        recent_cutoff = now - timedelta(hours=24)
    elif posted_filter == "48h":
        recent_cutoff = now - timedelta(hours=48)

    for result in fetched:
        if result.get("ok"):
            had_success = True
            total_source_count += result.get("source_count", 0)
        elif first_error is None:
            first_error = result.get("error")

        source_interest, source_location = result["source"]

        for job in result.get("jobs", []):
            created_value = job.get("created")

            # If Adzuna provides a timestamp, enforce the exact window.
            # If no timestamp is provided, retain the listing rather than
            # guessing its age.
            if recent_cutoff is not None:
                created_at = parse_created(created_value)
                if created_at is not None and created_at < recent_cutoff:
                    continue

            if not experience_matches(job):
                continue

            job_id = job.get("id")
            redirect_url = job.get("redirect_url", "")
            company_data = job.get("company") or {}
            location_data = job.get("location") or {}
            category_data = job.get("category") or {}

            title = str(job.get("title") or "")
            description = str(job.get("description") or "")
            title_lower = title.lower()
            description_lower = description.lower()

            unique_key = (
                str(job_id)
                if job_id
                else (
                    f"{redirect_url}|{title}|"
                    f"{company_data.get('display_name', '')}|"
                    f"{location_data.get('display_name', '')}"
                )
            )

            score = 0
            for term in interest_terms.get(source_interest, []):
                if term in title_lower:
                    score += 12
                elif term in description_lower:
                    score += 2

            result_location = str(
                location_data.get("display_name", "") or ""
            ).lower()
            requested_location = source_location.lower()

            if requested_location and (
                requested_location in result_location
                or result_location in requested_location
            ):
                score += 8

            if source_interest.lower() in title_lower:
                score += 10

            created_at = parse_created(created_value)
            if recent_cutoff is not None and created_at is not None:
                score += 6

            candidate = {
                "adzuna_ref": job_id,
                "title": title,
                "company": company_data.get("display_name", "Unknown"),
                "location": location_data.get("display_name", ""),
                "description": description,
                "url": redirect_url,
                "created": created_value,
                "salary_min": job.get("salary_min"),
                "salary_max": job.get("salary_max"),
                "contract_type": job.get("contract_type"),
                "category": category_data.get("label", ""),
                "matched_interest": source_interest,
                "matched_location": source_location,
                "_score": score,
            }

            existing = merged.get(unique_key)
            if existing is None or score > existing["_score"]:
                merged[unique_key] = candidate

    ranked = sorted(
        merged.values(),
        key=lambda item: (
            -item["_score"],
            item.get("created") or "",
            item.get("title") or "",
        ),
    )

    for job in ranked:
        job.pop("_score", None)

    start_index = (page - 1) * page_size
    end_index = start_index + page_size
    page_results = ranked[start_index:end_index]

    if posted_filter or experience_filter:
        has_next = len(ranked) > end_index
    else:
        source_has_more = any(
            result.get("source_count", 0) > page * 30
            for result in fetched
            if result.get("ok")
        )
        has_next = len(ranked) > end_index or source_has_more

    if not had_success and first_error:
        return Response(
            {
                "error": "Could not fetch recommended jobs.",
                "details": first_error,
                "results": [],
                "count": 0,
                "total_available": 0,
                "page": page,
                "page_size": page_size,
                "has_next": False,
                "interests": interests,
                "locations": locations,
                "location": " || ".join(locations),
                "work_type": work_type,
                "posted": posted_filter,
                "experience": experience_filter,
                "onboarding_required": False,
            },
            status=status.HTTP_502_BAD_GATEWAY,
        )

    return Response({
        "results": page_results,
        "count": len(page_results),
        "total_available": len(ranked),
        "page": page,
        "page_size": page_size,
        "has_next": has_next,
        "interests": interests,
        "locations": locations,
        "location": " || ".join(locations),
        "work_type": work_type,
        "posted": posted_filter,
        "experience": experience_filter,
        "onboarding_required": False,
    })


# INTERVIEW PREP - GEMINI
# ============================================================

@api_view(["POST"])
@permission_classes([PlatformAccessPermission])
def interview_prep(request):

    application_id = request.data.get("application_id")

    # --------------------------------------------------------
    # FIND APPLICATION
    # --------------------------------------------------------

    try:

        application = Application.objects.get(
            id=application_id,
            user=request.user
        )

    except Application.DoesNotExist:

        return JsonResponse(
            {
                "error": "Application not found"
            },
            status=404
        )

    # --------------------------------------------------------
    # GEMINI PROMPT
    # --------------------------------------------------------

    prompt = f"""
You are an expert technical interview preparation assistant.

Create an interview preparation packet for this job application.

Company:
{application.company}

Role:
{application.role_title}

Generate:

1. A short 3-4 sentence company overview.
2. Exactly 6 likely interview questions.
3. A strong interview-ready answer for every question.

The questions should be relevant to the company and role.

Avoid repeating the same question or the same concept unnecessarily.

Each answer should:
- Directly answer the question.
- Be technically accurate.
- Be suitable for an interview.
- Be concise but informative.
- Use examples when useful.
- Avoid unnecessary filler.

Return ONLY valid JSON.

The JSON structure MUST be exactly:

{{
    "company_info": "Company overview",
    "questions": [
        {{
            "question": "Question 1",
            "answer": "Answer 1"
        }},
        {{
            "question": "Question 2",
            "answer": "Answer 2"
        }},
        {{
            "question": "Question 3",
            "answer": "Answer 3"
        }},
        {{
            "question": "Question 4",
            "answer": "Answer 4"
        }},
        {{
            "question": "Question 5",
            "answer": "Answer 5"
        }},
        {{
            "question": "Question 6",
            "answer": "Answer 6"
        }}
    ]
}}

IMPORTANT:
- Return ONLY JSON.
- Do not use Markdown code fences.
- Do not add explanations outside JSON.
- Do not use trailing commas.
- Escape quotation marks inside strings.
- Keep all JSON strings valid.
"""

    # --------------------------------------------------------
    # CALL GEMINI
    # --------------------------------------------------------

    try:

        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt,
        )

        text = response.text.strip()

        # Remove Markdown code fences if Gemini adds them
        if text.startswith("```json"):
            text = text[7:]

        elif text.startswith("```"):
            text = text[3:]

        if text.endswith("```"):
            text = text[:-3]

        text = text.strip()

        # ----------------------------------------------------
        # PARSE JSON
        # ----------------------------------------------------

        data = json.loads(text)

    except json.JSONDecodeError as e:

        print(
            "INTERVIEW PREP JSON ERROR:",
            repr(e)
        )

        print(
            "GEMINI RESPONSE:",
            repr(text)
        )

        return JsonResponse(
            {
                "error": "Gemini returned invalid JSON.",
                "details": str(e)
            },
            status=502
        )

    except Exception as e:

        print(
            "INTERVIEW PREP ERROR:",
            repr(e)
        )

        return JsonResponse(
            {
                "error": str(e)
            },
            status=502
        )

    # --------------------------------------------------------
    # VALIDATE RESPONSE
    # --------------------------------------------------------

    company_info = data.get(
        "company_info",
        ""
    )

    questions = data.get(
        "questions",
        []
    )

    if not isinstance(questions, list):

        return JsonResponse(
            {
                "error":
                    "Gemini returned an invalid questions format."
            },
            status=502
        )

    # Keep only valid question objects
    valid_questions = []

    for item in questions:

        if not isinstance(item, dict):
            continue

        question = str(
            item.get("question", "")
        ).strip()

        answer = str(
            item.get("answer", "")
        ).strip()

        if not question or not answer:
            continue

        valid_questions.append(
            {
                "question": question,
                "answer": answer
            }
        )

    # --------------------------------------------------------
    # REQUIRE QUESTIONS
    # --------------------------------------------------------

    if not valid_questions:

        return JsonResponse(
            {
                "error":
                    "Gemini did not generate valid interview questions."
            },
            status=502
        )

    # --------------------------------------------------------
    # SAVE PREP PACKET
    # --------------------------------------------------------

    packet, _ = (
        PrepPacket.objects.update_or_create(

            application=application,

            defaults={

                "company_info":
                    company_info,

                "generated_questions":
                    valid_questions,

                "ai_generated":
                    True,
            },
        )
    )

    # --------------------------------------------------------
    # RETURN TO FRONTEND
    # --------------------------------------------------------

    return JsonResponse(
        {
            "company_info":
                packet.company_info,

            "questions":
                packet.generated_questions,
        }
    )

# ============================================================
# GOOGLE CALENDAR - SCHEDULE INTERVIEW
# ============================================================

@api_view(["POST"])
@permission_classes([PlatformAccessPermission])
def schedule_interview(request):

    application_id = request.data.get("application_id")
    start_time = request.data.get("start_time")
    duration_minutes = request.data.get(
        "duration_minutes",
        60
    )
    notes = request.data.get("notes", "")

    if not application_id:
        return JsonResponse(
            {
                "error": "Application ID is required."
            },
            status=400
        )

    if not start_time:
        return JsonResponse(
            {
                "error": "Interview start time is required."
            },
            status=400
        )

    try:
        duration_minutes = int(
            duration_minutes
        )
    except (TypeError, ValueError):
        duration_minutes = 60

    if duration_minutes <= 0:
        duration_minutes = 60

    # --------------------------------------------------------
    # APPLICATION
    # --------------------------------------------------------

    try:
        application = Application.objects.get(
            id=application_id,
            user=request.user
        )

    except Application.DoesNotExist:
        return JsonResponse(
            {
                "error": "Application not found."
            },
            status=404
        )

    # --------------------------------------------------------
    # GOOGLE CREDENTIALS
    # --------------------------------------------------------

    try:
        cred_record = GoogleCredential.objects.get(
            user=request.user
        )

    except GoogleCredential.DoesNotExist:
        return JsonResponse(
            {
                "error":
                    "Connect Gmail/Google Calendar first."
            },
            status=400
        )

    # --------------------------------------------------------
    # GOOGLE CREDENTIALS OBJECT
    # --------------------------------------------------------

    credentials = Credentials(
        token=cred_record.oauth_token,
        refresh_token=cred_record.refresh_token,
        token_uri=
            "https://oauth2.googleapis.com/token",
        client_id=
            settings.GOOGLE_CLIENT_ID,
        client_secret=
            settings.GOOGLE_CLIENT_SECRET,
    )

    # --------------------------------------------------------
    # GOOGLE CALENDAR
    # --------------------------------------------------------

    try:

        service = build(
            "calendar",
            "v3",
            credentials=credentials
        )

        # ----------------------------------------------------
        # PARSE START TIME
        # ----------------------------------------------------

        start_datetime = datetime.fromisoformat(
            start_time.replace("Z", "+00:00")
        )

        # ----------------------------------------------------
        # CALCULATE END TIME
        # ----------------------------------------------------

        end_datetime = (
            start_datetime +
            timedelta(
                minutes=duration_minutes
            )
        )

        # ----------------------------------------------------
        # EVENT BODY
        # ----------------------------------------------------

        event_body = {

            "summary":
                f"Interview: "
                f"{application.role_title} "
                f"@ {application.company}",

            "description":
                notes,

            "start": {
                "dateTime":
                    start_datetime.isoformat(),

                "timeZone":
                    "Asia/Kolkata",
            },

            "end": {
                "dateTime":
                    end_datetime.isoformat(),

                "timeZone":
                    "Asia/Kolkata",
            },

        }

        # ----------------------------------------------------
        # CREATE EVENT
        # ----------------------------------------------------

        created_event = (
            service.events()
            .insert(
                calendarId="primary",
                body=event_body
            )
            .execute()
        )

    except Exception as e:

        print(
            "CALENDAR SCHEDULE ERROR:",
            repr(e)
        )

        return JsonResponse(
            {
                "error":
                    str(e)
            },
            status=502
        )

    # --------------------------------------------------------
    # SAVE EVENT IN JOBTRACK DATABASE
    # --------------------------------------------------------

    calendar_event = CalendarEvent.objects.create(
        application=application,
        google_event_id=created_event.get("id", ""),
        scheduled_at=start_datetime,
        duration_minutes=duration_minutes,
        title=event_body["summary"],
        description=notes or "",
        location=event_body.get("location", ""),
    )

    # --------------------------------------------------------
    # UPDATE APPLICATION STATUS
    # --------------------------------------------------------

    application.status = (
        "interview_scheduled"
    )

    application.save(
        update_fields=["status"]
    )

    # --------------------------------------------------------
    # CREATE NOTIFICATION
    # --------------------------------------------------------

    scheduled_label = start_datetime.strftime(
        "%d %b %Y at %I:%M %p"
    )

    create_platform_notification(
        user=request.user,
        title="Interview scheduled",
        message=(
            f"Your interview for {application.role_title} "
            f"at {application.company} is scheduled for "
            f"{scheduled_label}."
        ),
        notification_type="interview",
        related_application=application,
    )

    # --------------------------------------------------------
    # RESPONSE
    # --------------------------------------------------------

    return JsonResponse({

        "success": True,

        "event_id":
            created_event.get("id"),

        "calendar_event_id":
            calendar_event.id,

        "scheduled_at":
            start_datetime.isoformat(),

        "duration_minutes":
            duration_minutes,

        "google_calendar_url":
            created_event.get(
                "htmlLink"
            ),
    })
# ============================================================
# Login
# =============================================================
 
@api_view(["POST"])
@permission_classes([])
def login(request):

    identifier = request.data.get(
        "username",
        ""
    ).strip()

    password = request.data.get(
        "password",
        ""
    )

    if not identifier or not password:
        return JsonResponse(
            {
                "detail": "Username/email and password are required."
            },
            status=400
        )
# ============================================================

    # --------------------------------------------------
    # Find user by username OR email
    # --------------------------------------------------

    user = User.objects.filter(
        username__iexact=identifier
    ).first()

    if not user:
        user = User.objects.filter(
            email__iexact=identifier
        ).first()

    # --------------------------------------------------
    # User doesn't exist
    # --------------------------------------------------

    if not user:
        return JsonResponse(
            {
                "detail": "Invalid username/email or password."
            },
            status=401
        )

    # --------------------------------------------------
    # Check password
    # --------------------------------------------------

    authenticated_user = authenticate(
        username=user.username,
        password=password
    )

    if authenticated_user is None:
        return JsonResponse(
            {
                "detail": "Invalid username/email or password."
            },
            status=401
        )

    # --------------------------------------------------
    # Check account is active
    # --------------------------------------------------

    if not user.is_active:
        return JsonResponse(
            {
                "detail": "Please verify your email before logging in."
            },
            status=403
        )

    # --------------------------------------------------
    # Generate JWT
    # --------------------------------------------------

    access, refresh_token = generate_jobtrack_tokens(user)

    return JsonResponse({
        "access": access,
        "refresh": refresh_token,
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "is_staff": user.is_staff,
            "is_superuser": user.is_superuser,
        }
    })

# ============================================================

# GET CALENDAR EVENTS
# ============================================================

@api_view(["GET"])
@permission_classes([PlatformAccessPermission])
def calendar_events(request):

    events = (
        CalendarEvent.objects
        .filter(
            application__user=request.user
        )
        .select_related(
            "application"
        )
        .order_by(
            "scheduled_at"
        )
    )

    data = []

    for event in events:

        data.append({

            "id":
                event.id,

            "google_event_id":
                event.google_event_id,

            "application_id":
                event.application.id,

            "company":
                event.application.company,

            "role_title":
                event.application.role_title,

            "scheduled_at":
                event.scheduled_at,

            "duration_minutes":
                event.duration_minutes,

            "title":
                event.title,

            "description":
                event.description,

            "location":
                event.location,

            "status":
                event.application.status,

        })

    return JsonResponse({
        "events": data
    })

# ============================================================
# UPDATE CALENDAR EVENT
# ============================================================

@api_view(["PATCH"])
@permission_classes([PlatformAccessPermission])
def update_calendar_event(request, event_id):
    """
    Update a Google Calendar event and its local JobTrack record.
    """

    calendar_event = get_object_or_404(
        CalendarEvent.objects.select_related("application"),
        id=event_id,
        application__user=request.user,
    )

    application = calendar_event.application

    start_time = request.data.get("start_time")
    duration_minutes = request.data.get(
        "duration_minutes",
        calendar_event.duration_minutes,
    )
    notes = request.data.get(
        "notes",
        calendar_event.description,
    )
    title = request.data.get(
        "title",
        calendar_event.title or (
            f"Interview: {application.role_title} "
            f"@ {application.company}"
        ),
    )
    location = request.data.get(
        "location",
        calendar_event.location,
    )

    try:
        duration_minutes = int(duration_minutes)
    except (TypeError, ValueError):
        return Response({
            "error": "duration_minutes must be a valid integer."
        }, status=status.HTTP_400_BAD_REQUEST)

    if duration_minutes <= 0:
        return Response({
            "error": "duration_minutes must be greater than zero."
        }, status=status.HTTP_400_BAD_REQUEST)

    if not start_time:
        start_datetime = calendar_event.scheduled_at
    else:
        try:
            start_datetime = datetime.fromisoformat(
                str(start_time).replace("Z", "+00:00")
            )
        except ValueError:
            return Response({
                "error": "Invalid start_time."
            }, status=status.HTTP_400_BAD_REQUEST)

    end_datetime = (
        start_datetime +
        timedelta(minutes=duration_minutes)
    )

    try:
        cred_record = GoogleCredential.objects.get(
            user=request.user
        )
    except GoogleCredential.DoesNotExist:
        return Response({
            "error": "Connect Google Calendar first."
        }, status=status.HTTP_400_BAD_REQUEST)

    credentials = Credentials(
        token=cred_record.oauth_token,
        refresh_token=cred_record.refresh_token,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=settings.GOOGLE_CLIENT_ID,
        client_secret=settings.GOOGLE_CLIENT_SECRET,
    )

    event_body = {
        "summary": title,
        "description": notes or "",
        "location": location or "",
        "start": {
            "dateTime": start_datetime.isoformat(),
            "timeZone": "Asia/Kolkata",
        },
        "end": {
            "dateTime": end_datetime.isoformat(),
            "timeZone": "Asia/Kolkata",
        },
    }

    try:
        service = build(
            "calendar",
            "v3",
            credentials=credentials,
        )

        updated_google_event = (
            service.events()
            .update(
                calendarId="primary",
                eventId=calendar_event.google_event_id,
                body=event_body,
            )
            .execute()
        )

    except Exception as e:
        print("CALENDAR UPDATE ERROR:", repr(e))

        return Response({
            "error": str(e)
        }, status=status.HTTP_502_BAD_GATEWAY)

    calendar_event.scheduled_at = start_datetime
    calendar_event.duration_minutes = duration_minutes
    calendar_event.title = title or ""
    calendar_event.description = notes or ""
    calendar_event.location = location or ""
    calendar_event.save()

    create_platform_notification(
        user=request.user,
        title="Interview updated",
        message=(
            f"Your interview for {application.role_title} "
            f"at {application.company} has been updated."
        ),
        notification_type="interview",
        related_application=application,
    )

    return Response({
        "success": True,
        "event_id": updated_google_event.get(
            "id",
            calendar_event.google_event_id,
        ),
        "calendar_event_id": calendar_event.id,
        "scheduled_at": start_datetime.isoformat(),
        "duration_minutes": duration_minutes,
        "google_calendar_url": updated_google_event.get(
            "htmlLink"
        ),
    })


# ============================================================
# DELETE CALENDAR EVENT
# ============================================================

@api_view(["DELETE"])
@permission_classes([PlatformAccessPermission])
def delete_calendar_event(request, event_id):
    """
    Delete the Google Calendar event and local JobTrack record.
    """

    calendar_event = get_object_or_404(
        CalendarEvent.objects.select_related("application"),
        id=event_id,
        application__user=request.user,
    )

    application = calendar_event.application

    try:
        cred_record = GoogleCredential.objects.get(
            user=request.user
        )
    except GoogleCredential.DoesNotExist:
        return Response({
            "error": "Connect Google Calendar first."
        }, status=status.HTTP_400_BAD_REQUEST)

    credentials = Credentials(
        token=cred_record.oauth_token,
        refresh_token=cred_record.refresh_token,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=settings.GOOGLE_CLIENT_ID,
        client_secret=settings.GOOGLE_CLIENT_SECRET,
    )

    try:
        service = build(
            "calendar",
            "v3",
            credentials=credentials,
        )

        service.events().delete(
            calendarId="primary",
            eventId=calendar_event.google_event_id,
        ).execute()

    except Exception as e:
        # Google may return 404 when the event was already deleted.
        # The local record can still be safely removed.
        error_text = str(e)

        if "404" not in error_text:
            print("CALENDAR DELETE ERROR:", repr(e))

            return Response({
                "error": error_text
            }, status=status.HTTP_502_BAD_GATEWAY)

    calendar_event.delete()

    remaining_events = CalendarEvent.objects.filter(
        application=application
    ).exists()

    if not remaining_events:
        update_application_status(
            application,
            "applied"
        )

    create_platform_notification(
        user=request.user,
        title="Interview cancelled",
        message=(
            f"The interview for {application.role_title} "
            f"at {application.company} has been removed "
            f"from your calendar."
        ),
        notification_type="interview",
        related_application=application,
    )

    return Response({
        "success": True,
        "event_id": event_id,
        "message": "Calendar event deleted successfully.",
    })


# ============================================================
# APPLICATION RESPONSE TRACKING
# ============================================================

@api_view(["GET"])
@permission_classes([PlatformAccessPermission])
def application_responses(request, application_id):
    """
    Return response/touchpoint history for one application.
    """

    application = get_object_or_404(
        Application,
        id=application_id,
        user=request.user,
    )

    touchpoints = (
        Touchpoint.objects
        .filter(application=application)
        .order_by("-received_at")
    )

    data = [
        {
            "id": item.id,
            "application_id": application.id,
            "email_subject": item.email_subject,
            "classified_status": item.classified_status,
            "received_at": item.received_at,
            "gmail_message_id": item.gmail_message_id,
            "created_at": getattr(
                item,
                "created_at",
                None,
            ),
        }
        for item in touchpoints
    ]

    return Response({
        "application_id": application.id,
        "responses": data,
        "count": len(data),
    })


@api_view(["POST"])
@permission_classes([PlatformAccessPermission])
def create_application_response(request, application_id):
    """
    Manually create a response/touchpoint.
    """

    application = get_object_or_404(
        Application,
        id=application_id,
        user=request.user,
    )

    subject = str(
        request.data.get(
            "email_subject",
            ""
        )
    ).strip()

    classified_status = str(
        request.data.get(
            "classified_status",
            "received"
        )
    ).strip()

    received_at_value = request.data.get(
        "received_at"
    )

    if not subject:
        return Response({
            "error": "email_subject is required."
        }, status=status.HTTP_400_BAD_REQUEST)

    if received_at_value:
        try:
            received_at = datetime.fromisoformat(
                str(received_at_value).replace(
                    "Z",
                    "+00:00"
                )
            )
        except ValueError:
            return Response({
                "error": "Invalid received_at."
            }, status=status.HTTP_400_BAD_REQUEST)
    else:
        received_at = timezone.now()

    gmail_message_id = request.data.get(
        "gmail_message_id"
    ) or None

    if gmail_message_id and Touchpoint.objects.filter(
        gmail_message_id=gmail_message_id
    ).exists():
        return Response({
            "error": "A response with this Gmail message ID already exists."
        }, status=status.HTTP_409_CONFLICT)

    touchpoint = Touchpoint.objects.create(
        application=application,
        email_subject=subject,
        classified_status=classified_status,
        received_at=received_at,
        gmail_message_id=gmail_message_id,
    )

    status_mapping = {
        "interview": "interview_scheduled",
        "offer": "offer",
        "rejected": "rejected",
    }

    new_application_status = status_mapping.get(
        classified_status
    )

    if new_application_status:
        update_application_status(
            application,
            new_application_status
        )

    create_platform_notification(
        user=request.user,
        title="Application response received",
        message=(
            f"New response for {application.role_title} "
            f"at {application.company}: {subject}"
        ),
        notification_type="email",
        related_application=application,
    )

    return Response({
        "success": True,
        "id": touchpoint.id,
        "application_id": application.id,
        "email_subject": touchpoint.email_subject,
        "classified_status": touchpoint.classified_status,
        "received_at": touchpoint.received_at,
    }, status=status.HTTP_201_CREATED)


@api_view(["PATCH"])
@permission_classes([PlatformAccessPermission])
def update_application_response(request, response_id):
    """
    Update a response/touchpoint owned by the logged-in user.
    """

    touchpoint = get_object_or_404(
        Touchpoint.objects.select_related(
            "application"
        ),
        id=response_id,
        application__user=request.user,
    )

    if "email_subject" in request.data:
        subject = str(
            request.data.get("email_subject", "")
        ).strip()

        if not subject:
            return Response({
                "error": "email_subject cannot be empty."
            }, status=status.HTTP_400_BAD_REQUEST)

        touchpoint.email_subject = subject

    if "classified_status" in request.data:
        touchpoint.classified_status = str(
            request.data.get(
                "classified_status"
            )
        ).strip()

    if "received_at" in request.data:
        try:
            touchpoint.received_at = datetime.fromisoformat(
                str(
                    request.data.get("received_at")
                ).replace(
                    "Z",
                    "+00:00"
                )
            )
        except ValueError:
            return Response({
                "error": "Invalid received_at."
            }, status=status.HTTP_400_BAD_REQUEST)

    touchpoint.save()

    return Response({
        "success": True,
        "id": touchpoint.id,
        "email_subject": touchpoint.email_subject,
        "classified_status": touchpoint.classified_status,
        "received_at": touchpoint.received_at,
    })


@api_view(["DELETE"])
@permission_classes([PlatformAccessPermission])
def delete_application_response(request, response_id):
    """
    Delete a response/touchpoint owned by the logged-in user.
    """

    touchpoint = get_object_or_404(
        Touchpoint.objects.select_related(
            "application"
        ),
        id=response_id,
        application__user=request.user,
    )

    touchpoint.delete()

    return Response({
        "success": True,
        "message": "Response deleted successfully.",
    })


# ============================================================
# NOTIFICATIONS
# ============================================================

@api_view(["GET"])
@permission_classes([PlatformAccessPermission])
def notifications(request):

    items = (
        Notification.objects
        .filter(user=request.user)
        .select_related("related_application")
        .order_by("-created_at")
    )

    data = []

    for notification in items:

        application = notification.related_application

        data.append({
            "id": notification.id,
            "title": notification.title,
            "message": notification.message,
            "type": notification.notification_type,
            "is_read": notification.is_read,
            "created_at": notification.created_at,
            "application_id": (
                application.id
                if application
                else None
            ),
            "company": (
                application.company
                if application
                else None
            ),
            "role_title": (
                application.role_title
                if application
                else None
            ),
        })

    unread_count = (
        Notification.objects
        .filter(
            user=request.user,
            is_read=False
        )
        .count()
    )

    return JsonResponse({
        "notifications": data,
        "unread_count": unread_count,
    })


# ============================================================
# MARK ONE NOTIFICATION AS READ
# ============================================================

@api_view(["PATCH"])
@permission_classes([PlatformAccessPermission])
def mark_notification_read(
    request,
    notification_id
):

    notification = get_object_or_404(
        Notification,
        id=notification_id,
        user=request.user
    )

    notification.is_read = True

    notification.save(
        update_fields=["is_read"]
    )

    return JsonResponse({
        "success": True,
        "message": "Notification marked as read.",
        "notification_id": notification.id,
    })


# ============================================================
# MARK ALL NOTIFICATIONS AS READ
# ============================================================

@api_view(["PATCH"])
@permission_classes([PlatformAccessPermission])
def mark_all_notifications_read(request):

    updated = (
        Notification.objects
        .filter(
            user=request.user,
            is_read=False
        )
        .update(is_read=True)
    )

    return JsonResponse({
        "success": True,
        "updated": updated,
    })


# ============================================================
# DELETE NOTIFICATION
# ============================================================

@api_view(["DELETE"])
@permission_classes([PlatformAccessPermission])
def delete_notification(
    request,
    notification_id
):

    notification = get_object_or_404(
        Notification,
        id=notification_id,
        user=request.user
    )

    notification.delete()

    return JsonResponse({
        "success": True,
        "message": "Notification deleted.",
    })


# ============================================================
# PROFILE
# ============================================================

@api_view(["GET", "PATCH"])
@permission_classes([PlatformAccessPermission])
def profile(request):

    user = request.user

    user_profile, _ = (
        UserProfile.objects.get_or_create(
            user=user
        )
    )

    if request.method == "GET":

        return JsonResponse({

            "first_name":
                user.first_name,

            "last_name":
                user.last_name,

            "email":
                user.email,

            "phone_number":
                user_profile.phone_number,

            "profile_photo":
                user_profile.profile_photo,
        })

    user.first_name = request.data.get(
        "first_name",
        user.first_name
    )

    user.last_name = request.data.get(
        "last_name",
        user.last_name
    )

    user.email = request.data.get(
        "email",
        user.email
    )

    user.save()

    user_profile.phone_number = (
        request.data.get(
            "phone_number",
            user_profile.phone_number
        )
    )

    # Profile photos are stored against the authenticated user's
    # UserProfile record. An empty string intentionally removes the photo.
    if "profile_photo" in request.data:
        profile_photo = request.data.get("profile_photo") or ""

        if not isinstance(profile_photo, str):
            return JsonResponse(
                {
                    "detail": "profile_photo must be a string."
                },
                status=400,
            )

        # Protect the database from accidentally oversized payloads.
        if len(profile_photo) > 3_000_000:
            return JsonResponse(
                {
                    "detail": "Profile photo is too large. Please choose a smaller image."
                },
                status=400,
            )

        user_profile.profile_photo = profile_photo

    user_profile.save()

    return JsonResponse({

        "first_name":
            user.first_name,

        "last_name":
            user.last_name,

        "email":
            user.email,

        "phone_number":
            user_profile.phone_number,

        "profile_photo":
            user_profile.profile_photo,
    })


# ============================================================
# CHANGE PASSWORD
# ============================================================

@api_view(["POST"])
@permission_classes([PlatformAccessPermission])
def change_password(request):

    user = request.user

    current_password = request.data.get(
        "current_password",
        ""
    )

    new_password = request.data.get(
        "new_password",
        ""
    )

    if not check_password(
        current_password,
        user.password
    ):

        return JsonResponse(
            {
                "error":
                    "Current password is incorrect"
            },
            status=400
        )

    if len(new_password) < 8:

        return JsonResponse(
            {
                "error":
                    "New password must be at least 8 characters"
            },
            status=400
        )

    user.set_password(
        new_password
    )

    user.save()

    return JsonResponse({
        "success": True
    })


# ============================================================
# PASSWORD RESET REQUEST
# ============================================================

@api_view(["POST"])
@permission_classes([])
def password_reset_request(request):

    email = request.data.get(
        "email",
        ""
    ).strip()

    user = User.objects.filter(
        email=email
    ).first()

    if user:

        uid = urlsafe_base64_encode(
            force_bytes(user.pk)
        )

        token = (
            default_token_generator
            .make_token(user)
        )

        reset_link = (
            f"{settings.FRONTEND_URL}"
            f"/reset-password/"
            f"{uid}/{token}"
        )

        send_mail(

            subject=
                "Reset your JobTrack password",

            message=
                f"Click here to reset "
                f"your password:\n\n"
                f"{reset_link}",

            from_email=
                settings.DEFAULT_FROM_EMAIL,

            recipient_list=[
                email
            ],
        )

    return JsonResponse({
        "success": True
    })


# ============================================================
# PASSWORD RESET CONFIRM
# ============================================================

@api_view(["POST"])
@permission_classes([])
def password_reset_confirm(request):

    uid = request.data.get(
        "uid",
        ""
    )

    token = request.data.get(
        "token",
        ""
    )

    new_password = request.data.get(
        "new_password",
        ""
    )

    try:

        user_id = (
            urlsafe_base64_decode(uid)
            .decode()
        )

        user = User.objects.get(
            pk=user_id
        )

    except (
        User.DoesNotExist,
        ValueError,
        TypeError,
        OverflowError
    ):

        return JsonResponse(
            {
                "error":
                    "Invalid reset link"
            },
            status=400
        )

    if not default_token_generator.check_token(
        user,
        token
    ):

        return JsonResponse(
            {
                "error":
                    "Invalid or expired reset link"
            },
            status=400
        )

    if len(new_password) < 8:

        return JsonResponse(
            {
                "error":
                    "Password must be at least 8 characters"
            },
            status=400
        )

    user.set_password(
        new_password
    )

    user.save()

    return JsonResponse({
        "success": True
    })


# ============================================================
# REGISTRATION
# ============================================================

@api_view(["POST"])
@permission_classes([])
def register(request):

    platform_settings = get_platform_settings()

    if not platform_settings.allow_new_registrations:
        return JsonResponse(
            {"error": "New registrations are currently disabled."},
            status=403,
        )

    first_name = request.data.get(
        "first_name",
        ""
    ).strip()

    last_name = request.data.get(
        "last_name",
        ""
    ).strip()

    email = request.data.get(
        "email",
        ""
    ).strip().lower()

    password = request.data.get(
        "password",
        ""
    )

    # ========================================================
    # REQUIRED FIELDS
    # ========================================================

    if not first_name or not last_name or not email or not password:
        return JsonResponse(
            {
                "error":
                    "First name, last name, email, and password are required."
            },
            status=400
        )

    # ========================================================
    # GMAIL ONLY
    # ========================================================

    if not email.endswith("@gmail.com"):
        return JsonResponse(
            {
                "error":
                    "Please use a valid Gmail adress."
            },
            status=400
        )

    # ========================================================
    # PASSWORD
    # ========================================================

    if len(password) < 8:
        return JsonResponse(
            {
                "error":
                    "Password must be at least 8 characters."
            },
            status=400
        )

    # ========================================================
    # EMAIL ALREADY REGISTERED
    # ========================================================

    if User.objects.filter(
        email__iexact=email
    ).exists():

        return JsonResponse(
            {
                "error":
                    "An account with this email already exists."
            },
            status=400
        )

    # ========================================================
    # GENERATE USERNAME
    # ========================================================

    base_username = (
        f"{first_name}{last_name}"
    ).lower().replace(" ", "")

    username = base_username
    counter = 1

    while User.objects.filter(
        username=username
    ).exists():

        username = f"{base_username}{counter}"
        counter += 1

    # ========================================================
    # HASH PASSWORD
    # ========================================================

    password_hash = make_password(password)


    # ========================================================
    # CHECK EXISTING ACCOUNT
    # ========================================================

    if User.objects.filter(
        email__iexact=email
    ).exists():

        return JsonResponse(
            {
                "error": "An account with this email already exists."
            },
            status=400
        )
    # ========================================================
    # CREATE / UPDATE PENDING REGISTRATION
    # ========================================================

    pending = PendingRegistration.objects.filter(
        email__iexact=email
    ).first()

    if pending:

        pending.first_name = first_name
        pending.last_name = last_name
        pending.password_hash = password_hash
        pending.expires_at = (
            timezone.now() + timedelta(hours=24)
        )

        # Generate a new verification token
        import uuid
        pending.verification_token = uuid.uuid4()

        pending.save()

    else:

        pending = PendingRegistration.objects.create(
            email=email,
            first_name=first_name,
            last_name=last_name,
            password_hash=password_hash,
            expires_at=(
                timezone.now() + timedelta(hours=24)
            ),
        )

    # ========================================================
    # VERIFICATION LINK
    # ========================================================

    verification_url = (
        f"{settings.FRONTEND_URL}"
        f"/verify-email?token="
        f"{pending.verification_token}"
    )

    # ========================================================
    # SEND EMAIL
    # ========================================================

    try:

        send_mail(
            subject="Verify your JobTrack account",

            message=(
                f"Hi {first_name},\n\n"
                f"Thank you for registering with JobTrack.\n\n"
                f"Please verify your email address by clicking "
                f"the link below:\n\n"
                f"{verification_url}\n\n"
                f"This verification link will expire in 24 hours.\n\n"
                f"If you did not create this account, "
                f"you can safely ignore this email."
            ),

            from_email=settings.DEFAULT_FROM_EMAIL,

            recipient_list=[email],

            fail_silently=False,
        )

    except Exception as e:

        print(
            "REGISTRATION EMAIL ERROR:",
            repr(e)
        )

        # Remove pending registration if email failed
        pending.delete()

        return JsonResponse(
            {
                "error":
                    "We could not send the verification email. "
                    "Please try again."
            },
            status=502
        )

    # ========================================================
    # SUCCESS
    # ========================================================

    return JsonResponse(
        {
            "success": True,
            "message":
                "Verification email sent. "
                "Please check your Gmail inbox."
        },
        status=200
    )


#====================================================
#email verification
#===================================================
@api_view(["GET"])
@permission_classes([])
def verify_email(request):

    token = request.GET.get(
        "token",
        ""
    ).strip()

    if not token:
        return JsonResponse(
            {
                "error": "Verification token is required."
            },
            status=400
        )

    try:
        pending = PendingRegistration.objects.get(
            verification_token=token
        )
    except PendingRegistration.DoesNotExist:
        return JsonResponse(
            {
                "error": "Invalid or expired verification link."
            },
            status=400
        )

    # Check expiration
    if pending.expires_at < timezone.now():

        pending.delete()

        return JsonResponse(
            {
                "error": "This verification link has expired."
            },
            status=400
        )

    # Check again whether email was registered
    if User.objects.filter(
        email__iexact=pending.email
    ).exists():

        pending.delete()

        return JsonResponse(
            {
                "error":
                    "An account with this email already exists."
            },
            status=400
        )

    # Generate unique username
    base_username = (
        f"{pending.first_name}{pending.last_name}"
    ).lower().replace(" ", "")

    username = base_username
    counter = 1

    while User.objects.filter(
        username=username
    ).exists():

        username = f"{base_username}{counter}"
        counter += 1

    # Create actual user according to platform settings.
    platform_settings = get_platform_settings()

    user = User.objects.create(
        username=username,
        email=pending.email,
        first_name=pending.first_name,
        last_name=pending.last_name,
        password=pending.password_hash,
        is_active=platform_settings.activate_new_accounts,
    )

    default_plan = platform_settings.default_subscription_plan
    if default_plan not in SUBSCRIPTION_PLANS:
        default_plan = "free"

    Subscription.objects.get_or_create(
        user=user,
        defaults={
            "plan": default_plan,
            "status": "active",
        },
    )

    # Remove pending registration
    pending.delete()

    if user.is_active:
        message = (
            "Email verified successfully. "
            "Your account has been created."
        )
    else:
        message = (
            "Email verified successfully. "
            "Your account has been created and is awaiting activation."
        )

    return JsonResponse(
        {
            "success": True,
            "message": message,
            "username": user.username,
            "is_active": user.is_active,
        },
        status=200
    )
# ============================================================
# MANUAL GMAIL SYNC
# ============================================================

@api_view(["POST"])
@permission_classes([PlatformAccessPermission])
def gmail_sync_now(request):
    """Start Gmail synchronization in Celery without using the result backend."""
    if not get_platform_settings().enable_gmail_integration:
        return JsonResponse(
            {"error": "Gmail integration is currently disabled by the administrator."},
            status=403,
        )
    try:
        result = sync_gmail_for_user.apply_async(
            args=[request.user.id],
            ignore_result=True,
        )

        return JsonResponse(
            {
                "success": True,
                "message": "Gmail sync started successfully.",
                "task_id": result.id,
            },
            status=202,
        )

    except Exception as e:
        print("GMAIL CELERY QUEUE ERROR:", repr(e))
        return JsonResponse(
            {
                "success": False,
                "error": (
                    "Could not start Gmail synchronization. "
                    "Make sure Redis and the Celery worker are running."
                ),
                "details": str(e),
            },
            status=503,
        )


# ============================================================
# STATUS UPDATE HELPER
# ============================================================

def update_application_status(
    application,
    new_status
):

    """
    Central status update helper.

    Rejected applications remain stored as rejected so
    dashboard rejection statistics remain exact.

    They are automatically hidden from:
        - Tracker
        - Gmail history
        - Active application lists
    """

    application.status = new_status

    application.save(
        update_fields=["status"]
    )

    return application

# ============================================================
# GOOGLE LOGIN
# ============================================================

GOOGLE_LOGIN_SCOPES = [
    "openid",
    "email",
    "profile",
]


@api_view(["GET"])
@permission_classes([])
def google_login(request):

    state = secrets.token_urlsafe(32)

    request.session["google_login_state"] = state

    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": settings.GOOGLE_LOGIN_REDIRECT_URI,
        "response_type": "code",
        "scope": " ".join(GOOGLE_LOGIN_SCOPES),
        "state": state,
        "access_type": "online",
        "prompt": "select_account",
    }

    google_url = (
        "https://accounts.google.com/o/oauth2/v2/auth?"
        + urlencode(params)
    )

    return HttpResponseRedirect(google_url)

@api_view(["GET"])
@permission_classes([])
def google_login_callback(request):

    # --------------------------------------------------------
    # Check Google returned an error
    # --------------------------------------------------------

    if request.GET.get("error"):

        return HttpResponseRedirect(
            f"{settings.FRONTEND_URL}/login?oauth_error="
            f"{request.GET.get('error')}"
        )

    # --------------------------------------------------------
    # Validate state
    # --------------------------------------------------------

    state = request.GET.get("state")
    saved_state = request.session.pop(
        "google_login_state",
        None
    )

    if not state or state != saved_state:

        return JsonResponse(
            {
                "error": "Invalid Google OAuth state."
            },
            status=400
        )

    # --------------------------------------------------------
    # Authorization code
    # --------------------------------------------------------

    code = request.GET.get("code")

    if not code:

        return JsonResponse(
            {
                "error": "Google authorization code missing."
            },
            status=400
        )

    # --------------------------------------------------------
    # Exchange code for Google tokens
    # --------------------------------------------------------

    try:

        token_response = requests.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id":
                    settings.GOOGLE_CLIENT_ID,
                "client_secret":
                    settings.GOOGLE_CLIENT_SECRET,
                "redirect_uri":
                    settings.GOOGLE_LOGIN_REDIRECT_URI,
                "grant_type":
                    "authorization_code",
            },
            timeout=15,
        )

    except requests.RequestException as e:

        return JsonResponse(
            {
                "error":
                    f"Google token request failed: {str(e)}"
            },
            status=502
        )

    if token_response.status_code != 200:

        return JsonResponse(
            {
                "error":
                    "Could not exchange Google authorization code.",
                "google_response":
                    token_response.text,
            },
            status=502
        )

    token_data = token_response.json()

    access_token = token_data.get(
        "access_token"
    )

    if not access_token:

        return JsonResponse(
            {
                "error":
                    "Google did not return an access token."
            },
            status=502
        )

    # --------------------------------------------------------
    # Get Google user information
    # --------------------------------------------------------

    try:

        user_response = requests.get(
            "https://openidconnect.googleapis.com/v1/userinfo",
            headers={
                "Authorization":
                    f"Bearer {access_token}"
            },
            timeout=15,
        )

    except requests.RequestException as e:

        return JsonResponse(
            {
                "error":
                    f"Google userinfo request failed: {str(e)}"
            },
            status=502
        )

    if user_response.status_code != 200:

        return JsonResponse(
            {
                "error":
                    "Could not retrieve Google account information."
            },
            status=502
        )

    google_user = user_response.json()

    email = (
        google_user.get("email") or ""
    ).strip().lower()

    first_name = (
        google_user.get("given_name") or ""
    ).strip()

    last_name = (
        google_user.get("family_name") or ""
    ).strip()

    if not email:

        return JsonResponse(
            {
                "error":
                    "Google account did not provide an email."
            },
            status=400
        )

    # --------------------------------------------------------
    # Find existing account
    # --------------------------------------------------------

    user = User.objects.filter(
        email__iexact=email
    ).first()

    # --------------------------------------------------------
    # Create account automatically if needed
    # --------------------------------------------------------

    if not user:

        base_username = (
            email.split("@")[0]
            .lower()
        )

        username = base_username
        counter = 1

        while User.objects.filter(
            username=username
        ).exists():

            username = (
                f"{base_username}{counter}"
            )

            counter += 1

        user = User.objects.create_user(
            username=username,
            email=email,
            first_name=first_name,
            last_name=last_name,
        )

    # Make sure OAuth users are active
    user.is_active = True
    user.save(
        update_fields=["is_active"]
    )

    # --------------------------------------------------------
    # Generate JobTrack JWT
    # --------------------------------------------------------

    access, refresh_token = generate_jobtrack_tokens(user)

    # --------------------------------------------------------
    # Send tokens to React
    # --------------------------------------------------------

    frontend_url = settings.FRONTEND_URL.rstrip("/")

    redirect_url = (
        f"{frontend_url}/oauth/callback"
        f"#access={access}"
        f"&refresh={refresh_token}"
    )

    return HttpResponseRedirect(
        redirect_url
    )

# ============================================================
# GITHUB LOGIN
# ============================================================

@api_view(["GET"])
@permission_classes([])
def github_login(request):

    github_url = (
        "https://github.com/login/oauth/authorize"
        "?client_id="
        + settings.GITHUB_CLIENT_ID
        + "&redirect_uri="
        + settings.GITHUB_LOGIN_REDIRECT_URI
        + "&scope=user:email"
    )

    return HttpResponseRedirect(github_url)

@api_view(["GET"])
@permission_classes([])
def github_login_callback(request):

    # --------------------------------------------------------
    # Check GitHub returned an error
    # --------------------------------------------------------

    if request.GET.get("error"):

        return HttpResponseRedirect(
            f"{settings.FRONTEND_URL}/login"
            f"?oauth_error={request.GET.get('error')}"
        )

    # --------------------------------------------------------
    # Get authorization code
    # --------------------------------------------------------

    code = request.GET.get("code")

    if not code:

        return JsonResponse(
            {
                "error":
                    "GitHub authorization code missing."
            },
            status=400
        )

    # --------------------------------------------------------
    # Exchange code for GitHub access token
    # --------------------------------------------------------

    try:

        token_response = requests.post(
            "https://github.com/login/oauth/access_token",

            data={
                "client_id":
                    settings.GITHUB_CLIENT_ID,

                "client_secret":
                    settings.GITHUB_CLIENT_SECRET,

                "code": code,

                "redirect_uri":
                    settings.GITHUB_LOGIN_REDIRECT_URI,
            },

            headers={
                "Accept": "application/json"
            },

            timeout=15,
        )

    except requests.RequestException as e:

        return JsonResponse(
            {
                "error":
                    f"GitHub token request failed: {str(e)}"
            },
            status=502
        )

    if token_response.status_code != 200:

        return JsonResponse(
            {
                "error":
                    "Could not exchange GitHub authorization code."
            },
            status=502
        )

    token_data = token_response.json()

    github_access_token = token_data.get(
        "access_token"
    )

    if not github_access_token:

        return JsonResponse(
            {
                "error":
                    "GitHub did not return an access token."
            },
            status=502
        )

    # --------------------------------------------------------
    # Get GitHub profile
    # --------------------------------------------------------

    try:

        profile_response = requests.get(
            "https://api.github.com/user",

            headers={
                "Authorization":
                    f"Bearer {github_access_token}",

                "Accept":
                    "application/vnd.github+json",
            },

            timeout=15,
        )

    except requests.RequestException as e:

        return JsonResponse(
            {
                "error":
                    f"GitHub profile request failed: {str(e)}"
            },
            status=502
        )

    if profile_response.status_code != 200:

        return JsonResponse(
            {
                "error":
                    "Could not retrieve GitHub profile."
            },
            status=502
        )

    github_user = profile_response.json()

    # --------------------------------------------------------
    # Get GitHub email
    # --------------------------------------------------------

    email = (
        github_user.get("email") or ""
    ).strip().lower()

    # GitHub can keep email private, so retrieve
    # the user's email list when necessary.

    if not email:

        try:

            email_response = requests.get(
                "https://api.github.com/user/emails",

                headers={
                    "Authorization":
                        f"Bearer {github_access_token}",

                    "Accept":
                        "application/vnd.github+json",
                },

                timeout=15,
            )

        except requests.RequestException as e:

            return JsonResponse(
                {
                    "error":
                        f"GitHub email request failed: {str(e)}"
                },
                status=502
            )

        if email_response.status_code != 200:

            return JsonResponse(
                {
                    "error":
                        "Could not retrieve GitHub email."
                },
                status=502
            )

        emails = email_response.json()

        # Prefer the primary verified email.

        verified_email = next(
            (
                item
                for item in emails
                if item.get("primary")
                and item.get("verified")
            ),
            None
        )

        if not verified_email:

            verified_email = next(
                (
                    item
                    for item in emails
                    if item.get("verified")
                ),
                None
            )

        if not verified_email:

            return JsonResponse(
                {
                    "error":
                        "No verified email was found on your GitHub account."
                },
                status=400
            )

        email = (
            verified_email.get("email") or ""
        ).strip().lower()

    # --------------------------------------------------------
    # Get name
    # --------------------------------------------------------

    name = (
        github_user.get("name") or ""
    ).strip()

    login_name = (
        github_user.get("login") or ""
    ).strip()

    first_name = ""
    last_name = ""

    if name:

        parts = name.split()

        first_name = parts[0]

        if len(parts) > 1:
            last_name = " ".join(parts[1:])

    # --------------------------------------------------------
    # Find existing account by email
    # --------------------------------------------------------

    user = User.objects.filter(
        email__iexact=email
    ).first()

    # --------------------------------------------------------
    # Create account if it doesn't exist
    # --------------------------------------------------------

    if not user:

        base_username = (
            login_name
            or email.split("@")[0]
        ).lower()

        username = base_username

        counter = 1

        while User.objects.filter(
            username=username
        ).exists():

            username = (
                f"{base_username}{counter}"
            )

            counter += 1

        user = User.objects.create_user(
            username=username,
            email=email,
            first_name=first_name,
            last_name=last_name,
        )

    # --------------------------------------------------------
    # Activate OAuth user
    # --------------------------------------------------------

    if not user.is_active:

        user.is_active = True

        user.save(
            update_fields=["is_active"]
        )

    # --------------------------------------------------------
    # Generate JobTrack JWT
    # --------------------------------------------------------

    access, refresh_token = generate_jobtrack_tokens(user)

    # --------------------------------------------------------
    # Redirect back to React
    # --------------------------------------------------------

    frontend_url = (
        settings.FRONTEND_URL.rstrip("/")
    )

    redirect_url = (
        f"{frontend_url}/oauth/callback"
        f"#access={access}"
        f"&refresh={refresh_token}"
    )

    return HttpResponseRedirect(
        redirect_url
    )

# ============================================================
# ORIGINAL GMAIL EMAIL FOR APPLICATION
# ============================================================

class GmailApplicationEmailView(APIView):
    """
    Return the original Gmail message associated with an application.

    Endpoint:
        GET /api/applications/<application_id>/email/
    """

    permission_classes = [
        PlatformAccessPermission
    ]

    def get(self, request, application_id):

        if not get_platform_settings().enable_gmail_integration:
            return Response(
                {"detail": "Gmail integration is currently disabled by the administrator."},
                status=status.HTTP_403_FORBIDDEN,
            )

        # ----------------------------------------------------
        # IMPORTS
        # ----------------------------------------------------

        import base64
        import html
        import re

        # ----------------------------------------------------
        # 1. FIND APPLICATION
        # ----------------------------------------------------

        try:

            application = Application.objects.get(
                pk=application_id,
                user=request.user
            )

        except Application.DoesNotExist:

            return Response(
                {
                    "detail": "Application not found."
                },
                status=status.HTTP_404_NOT_FOUND
            )

        # ----------------------------------------------------
        # 2. FIND GMAIL TOUCHPOINT
        # ----------------------------------------------------

        touchpoint = (
            Touchpoint.objects
            .filter(
                application=application,
                gmail_message_id__isnull=False
            )
            .exclude(
                gmail_message_id=""
            )
            .order_by(
                "-received_at"
            )
            .first()
        )

        if not touchpoint:

            return Response(
                {
                    "detail": (
                        "No Gmail message is associated "
                        "with this application."
                    )
                },
                status=status.HTTP_404_NOT_FOUND
            )

        # ----------------------------------------------------
        # 3. GET GOOGLE CREDENTIAL
        # ----------------------------------------------------

        try:

            credential = GoogleCredential.objects.get(
                user=request.user
            )

        except GoogleCredential.DoesNotExist:

            return Response(
                {
                    "detail": (
                        "Gmail is not connected "
                        "for this account."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # ----------------------------------------------------
        # 4. CREATE GOOGLE CREDENTIALS
        # ----------------------------------------------------

        credentials = Credentials(
            token=credential.oauth_token,
            refresh_token=credential.refresh_token,
            token_uri=(
                "https://oauth2.googleapis.com/token"
            ),
            client_id=settings.GOOGLE_CLIENT_ID,
            client_secret=settings.GOOGLE_CLIENT_SECRET,
        )

        # ----------------------------------------------------
        # 5. CREATE GMAIL SERVICE
        # ----------------------------------------------------

        try:

            service = build(
                "gmail",
                "v1",
                credentials=credentials
            )

        except Exception as e:

            return Response(
                {
                    "detail": (
                        "Could not connect to Gmail."
                    ),
                    "error": str(e)
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        # ----------------------------------------------------
        # 6. FETCH ORIGINAL GMAIL MESSAGE
        # ----------------------------------------------------

        try:

            message = (
                service
                .users()
                .messages()
                .get(
                    userId="me",
                    id=touchpoint.gmail_message_id,
                    format="full"
                )
                .execute()
            )

        except Exception as e:

            return Response(
                {
                    "detail": (
                        "Could not load the original "
                        "Gmail message."
                    ),
                    "error": str(e)
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        # ----------------------------------------------------
        # 7. GET PAYLOAD
        # ----------------------------------------------------

        payload = message.get(
            "payload",
            {}
        )

        headers = payload.get(
            "headers",
            []
        )

        # ----------------------------------------------------
        # 8. HELPER TO READ GMAIL HEADERS
        # ----------------------------------------------------

        def get_header(name):

            for header in headers:

                if (
                    header.get("name", "").lower()
                    == name.lower()
                ):

                    return header.get(
                        "value",
                        ""
                    )

            return ""

        # ----------------------------------------------------
        # 9. DECODE GMAIL BODY
        # ----------------------------------------------------

        def decode_body(data):

            if not data:
                return ""

            try:

                padding = "=" * (
                    -len(data) % 4
                )

                decoded = (
                    base64
                    .urlsafe_b64decode(
                        (
                            data + padding
                        ).encode("utf-8")
                    )
                )

                return decoded.decode(
                    "utf-8",
                    errors="replace"
                )

            except Exception:

                return ""

        # ----------------------------------------------------
        # 10. CLEAN HTML EMAIL
        # ----------------------------------------------------

        def clean_html_email(text):

            if not text:
                return ""

            # -----------------------------------------------
            # Decode HTML entities.
            #
            # Some Gmail messages can contain things like:
            #
            # &nbsp;
            # &amp;nbsp;
            # &amp;amp;
            #
            # Decode repeatedly so these become normal text.
            # -----------------------------------------------

            previous = None

            while text != previous:

                previous = text

                text = html.unescape(
                    text
                )

            # -----------------------------------------------
            # Remove scripts
            # -----------------------------------------------

            text = re.sub(
                r"<script\b[^>]*>.*?</script>",
                " ",
                text,
                flags=(
                    re.IGNORECASE |
                    re.DOTALL
                )
            )

            # -----------------------------------------------
            # Remove styles
            # -----------------------------------------------

            text = re.sub(
                r"<style\b[^>]*>.*?</style>",
                " ",
                text,
                flags=(
                    re.IGNORECASE |
                    re.DOTALL
                )
            )

            # -----------------------------------------------
            # Convert common HTML line breaks
            # -----------------------------------------------

            text = re.sub(
                r"<br\s*/?>",
                "\n",
                text,
                flags=re.IGNORECASE
            )

            text = re.sub(
                r"</p\s*>",
                "\n\n",
                text,
                flags=re.IGNORECASE
            )

            text = re.sub(
                r"</div\s*>",
                "\n",
                text,
                flags=re.IGNORECASE
            )

            text = re.sub(
                r"</tr\s*>",
                "\n",
                text,
                flags=re.IGNORECASE
            )

            # -----------------------------------------------
            # Remove remaining HTML tags
            # -----------------------------------------------

            text = re.sub(
                r"<[^>]+>",
                " ",
                text
            )

            # -----------------------------------------------
            # Replace non-breaking spaces
            # -----------------------------------------------

            text = (
                text
                .replace("\u00a0", " ")
                .replace("&nbsp;", " ")
            )

            # -----------------------------------------------
            # Normalize whitespace
            # -----------------------------------------------

            text = re.sub(
                r"[ \t]+",
                " ",
                text
            )

            text = re.sub(
                r"\n[ \t]+",
                "\n",
                text
            )

            text = re.sub(
                r"\n{3,}",
                "\n\n",
                text
            )

            # -----------------------------------------------
            # Clean each line
            # -----------------------------------------------

            lines = []

            for line in text.splitlines():

                line = line.strip()

                if line:

                    lines.append(
                        line
                    )

            text = "\n".join(
                lines
            )

            return text.strip()

        # ----------------------------------------------------
        # 11. CLEAN PLAIN TEXT EMAIL
        # ----------------------------------------------------

        def clean_plain_text(text):

            if not text:
                return ""

            # Decode entities in case the plain-text body
            # itself contains escaped HTML entities.
            previous = None

            while text != previous:

                previous = text

                text = html.unescape(
                    text
                )

            # Replace non-breaking spaces.
            text = (
                text
                .replace("\u00a0", " ")
                .replace("&nbsp;", " ")
            )

            # Normalize spaces without destroying paragraphs.
            text = re.sub(
                r"[ \t]+",
                " ",
                text
            )

            text = re.sub(
                r"\n[ \t]+",
                "\n",
                text
            )

            text = re.sub(
                r"\n{3,}",
                "\n\n",
                text
            )

            # Clean empty lines.
            lines = []

            for line in text.splitlines():

                line = line.strip()

                if line:

                    lines.append(
                        line
                    )

            return "\n".join(
                lines
            ).strip()

        # ----------------------------------------------------
        # 12. EXTRACT EMAIL BODY
        # ----------------------------------------------------
        #
        # IMPORTANT:
        #
        # Gmail commonly sends:
        #
        # multipart/alternative
        #     ├── text/plain
        #     └── text/html
        #
        # We MUST NOT return both versions.
        #
        # Priority:
        #
        # 1. text/plain
        # 2. text/html
        #
        # This prevents duplicate email content.
        # ----------------------------------------------------

        def extract_email_body(part):

            if not part:
                return ""

            plain_parts = []
            html_parts = []

            # ------------------------------------------------
            # Check current part
            # ------------------------------------------------

            mime_type = (
                part.get(
                    "mimeType",
                    ""
                )
                or ""
            ).lower()

            body_data = (
                part.get(
                    "body",
                    {}
                )
                or {}
            ).get(
                "data"
            )

            if body_data:

                decoded = decode_body(
                    body_data
                )

                if decoded:

                    if mime_type == "text/plain":

                        cleaned = (
                            clean_plain_text(
                                decoded
                            )
                        )

                        if cleaned:

                            plain_parts.append(
                                cleaned
                            )

                    elif mime_type == "text/html":

                        cleaned = (
                            clean_html_email(
                                decoded
                            )
                        )

                        if cleaned:

                            html_parts.append(
                                cleaned
                            )

            # ------------------------------------------------
            # Check child MIME parts
            # ------------------------------------------------

            children = (
                part.get(
                    "parts",
                    []
                )
                or []
            )

            for child in children:

                child_plain = []
                child_html = []

                child_mime = (
                    child.get(
                        "mimeType",
                        ""
                    )
                    or ""
                ).lower()

                child_data = (
                    child.get(
                        "body",
                        {}
                    )
                    or {}
                ).get(
                    "data"
                )

                # --------------------------------------------
                # Direct child body
                # --------------------------------------------

                if child_data:

                    decoded_child = (
                        decode_body(
                            child_data
                        )
                    )

                    if decoded_child:

                        if child_mime == "text/plain":

                            cleaned = (
                                clean_plain_text(
                                    decoded_child
                                )
                            )

                            if cleaned:

                                child_plain.append(
                                    cleaned
                                )

                        elif child_mime == "text/html":

                            cleaned = (
                                clean_html_email(
                                    decoded_child
                                )
                            )

                            if cleaned:

                                child_html.append(
                                    cleaned
                                )

                # --------------------------------------------
                # Nested MIME part
                # --------------------------------------------

                nested_body = (
                    extract_email_body(
                        child
                    )
                )

                # --------------------------------------------
                # If nested body exists, determine whether
                # this child is HTML or plain text.
                # --------------------------------------------

                if nested_body:

                    if child_mime == "text/plain":

                        child_plain.append(
                            nested_body
                        )

                    elif child_mime == "text/html":

                        child_html.append(
                            nested_body
                        )

                plain_parts.extend(
                    child_plain
                )

                html_parts.extend(
                    child_html
                )

            # ------------------------------------------------
            # REMOVE DUPLICATES
            # ------------------------------------------------

            def unique_parts(parts):

                result = []
                seen = set()

                for item in parts:

                    normalized = re.sub(
                        r"\s+",
                        " ",
                        item
                    ).strip().lower()

                    if not normalized:
                        continue

                    if normalized in seen:
                        continue

                    seen.add(
                        normalized
                    )

                    result.append(
                        item.strip()
                    )

                return result

            plain_parts = unique_parts(
                plain_parts
            )

            html_parts = unique_parts(
                html_parts
            )

            # ------------------------------------------------
            # IMPORTANT:
            #
            # Return ONLY ONE representation.
            #
            # Do NOT combine plain + HTML.
            # ------------------------------------------------

            if plain_parts:

                return "\n\n".join(
                    plain_parts
                ).strip()

            if html_parts:

                return "\n\n".join(
                    html_parts
                ).strip()

            return ""

        # ----------------------------------------------------
        # 13. EXTRACT ORIGINAL EMAIL
        # ----------------------------------------------------

        body = extract_email_body(
            payload
        )

        # ----------------------------------------------------
        # 14. GMAIL SNIPPET FALLBACK
        # ----------------------------------------------------

        if not body:

            body = message.get(
                "snippet",
                ""
            )

            body = clean_plain_text(
                body
            )

        # ----------------------------------------------------
        # 15. FINAL RESPONSE
        # ----------------------------------------------------

        return Response(
            {
                "application_id": application.id,

                "company": application.company,

                "role_title": application.role_title,

                "gmail_message_id": (
                    touchpoint.gmail_message_id
                ),

                "subject": get_header(
                    "Subject"
                ),

                "from": get_header(
                    "From"
                ),

                "to": get_header(
                    "To"
                ),

                "date": get_header(
                    "Date"
                ),

                "body": body,

                "received_at": (
                    touchpoint.received_at
                ),

                "source": "gmail",
            },
            status=status.HTTP_200_OK
        )

# ============================================================
# SUBSCRIPTION STATUS
# ============================================================

@api_view(["GET"])
@permission_classes([PlatformAccessPermission])
def subscription_status(request):

    subscription, _ = Subscription.objects.get_or_create(
        user=request.user,
        defaults={
            "plan": "free",
            "status": "active",
        }
    )

    now = timezone.now()

    # --------------------------------------------------------
    # EXPIRE PREMIUM IF PERIOD HAS PASSED
    # --------------------------------------------------------

    if (
        subscription.plan != "free"
        and subscription.status == "active"
        and subscription.current_period_end
        and subscription.current_period_end < now
    ):
        subscription.plan = "free"
        subscription.status = "expired"
        subscription.current_period_start = None
        subscription.current_period_end = None
        subscription.save()

    is_premium = (
        subscription.plan in ["premium_3", "premium_6"]
        and subscription.status == "active"
        and (
            subscription.current_period_end is None
            or subscription.current_period_end > now
        )
    )

    plan_info = SUBSCRIPTION_PLANS.get(subscription.plan)

    return Response({
        "plan": subscription.plan,
        "plan_name": plan_info["name"] if plan_info else subscription.plan,
        "status": subscription.status,
        "is_premium": is_premium,
        "current_period_start": subscription.current_period_start,
        "current_period_end": subscription.current_period_end,
    })


# ============================================================
# CREATE RAZORPAY ORDER
# ============================================================

@api_view(["POST"])
@permission_classes([PlatformAccessPermission])
def create_payment_order(request):

    requested_plan = request.data.get(
        "plan",
        request.data.get("plan_id", "premium_3")
    )

    requested_plan = str(requested_plan).strip().lower()

    if requested_plan not in SUBSCRIPTION_PLANS or requested_plan == "free":
        return JsonResponse(
            {
                "error": "Invalid subscription plan.",
                "available_plans": ["premium_3", "premium_6"],
            },
            status=400
        )

    plan = SUBSCRIPTION_PLANS[requested_plan]
    amount = plan["amount"]
    currency = "INR"

    try:
        razorpay_order = razorpay_client.order.create({
            "amount": amount,
            "currency": currency,
            "payment_capture": 1,
        })
    except Exception as e:
        print("RAZORPAY ORDER ERROR:", repr(e))
        return JsonResponse(
            {
                "error": "Unable to create Razorpay payment order.",
                "details": str(e),
            },
            status=502
        )

    subscription, _ = Subscription.objects.get_or_create(
        user=request.user,
        defaults={
            "plan": "free",
            "status": "active",
        }
    )

    payment = Payment.objects.create(
        user=request.user,
        subscription=subscription,
        razorpay_order_id=razorpay_order["id"],
        amount=amount,
        currency=currency,
        status="created",
    )

    return JsonResponse({
        "success": True,
        "key": settings.RAZORPAY_KEY_ID,
        "key_id": settings.RAZORPAY_KEY_ID,
        "order_id": razorpay_order["id"],
        "amount": amount,
        "currency": currency,
        "payment_id": payment.id,
        "plan": requested_plan,
        "plan_name": plan["name"],
        "duration_months": plan["duration_months"],
        "duration_days": plan["duration_days"],
        "name": request.user.get_full_name() or request.user.username,
        "email": request.user.email,
    })


# ============================================================
# VERIFY RAZORPAY PAYMENT
# ============================================================

@api_view(["POST"])
@permission_classes([PlatformAccessPermission])
def verify_payment(request):

    razorpay_order_id = request.data.get("razorpay_order_id")
    razorpay_payment_id = request.data.get("razorpay_payment_id")
    razorpay_signature = request.data.get("razorpay_signature")

    if not all([razorpay_order_id, razorpay_payment_id, razorpay_signature]):
        return JsonResponse(
            {"error": "Payment verification data is incomplete."},
            status=400
        )

    try:
        payment = Payment.objects.get(
            razorpay_order_id=razorpay_order_id,
            user=request.user,
        )
    except Payment.DoesNotExist:
        return JsonResponse(
            {"error": "Payment record not found."},
            status=404
        )

    if payment.status == "paid":
        subscription = payment.subscription
        return JsonResponse({
            "success": True,
            "message": "Payment was already verified.",
            "plan": subscription.plan if subscription else "free",
            "status": subscription.status if subscription else "active",
        })

    generated_signature = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode(),
        f"{razorpay_order_id}|{razorpay_payment_id}".encode(),
        hashlib.sha256
    ).hexdigest()

    if not hmac.compare_digest(generated_signature, razorpay_signature):
        payment.status = "failed"
        payment.save(update_fields=["status"])
        return JsonResponse(
            {"error": "Invalid payment signature."},
            status=400
        )

    payment.razorpay_payment_id = razorpay_payment_id
    payment.razorpay_signature = razorpay_signature
    payment.status = "paid"
    payment.save(update_fields=["razorpay_payment_id", "razorpay_signature", "status"])

    subscription = payment.subscription

    if subscription is None:
        subscription, _ = Subscription.objects.get_or_create(
            user=request.user,
            defaults={"plan": "free", "status": "active"}
        )
        payment.subscription = subscription
        payment.save(update_fields=["subscription"])

    if payment.amount == 19900:
        purchased_plan = "premium_3"
    elif payment.amount == 39900:
        purchased_plan = "premium_6"
    else:
        return JsonResponse(
            {"error": "Unknown subscription payment amount."},
            status=400
        )

    plan = SUBSCRIPTION_PLANS[purchased_plan]
    now = timezone.now()

    current_end = subscription.current_period_end

    if (
        current_end
        and current_end > now
        and subscription.status == "active"
    ):
        period_start = subscription.current_period_start or now
        period_end = current_end + timedelta(days=plan["duration_days"])
    else:
        period_start = now
        period_end = now + timedelta(days=plan["duration_days"])

    subscription.plan = purchased_plan
    subscription.status = "active"
    subscription.current_period_start = period_start
    subscription.current_period_end = period_end
    subscription.save()

    return JsonResponse({
        "success": True,
        "message": "Premium subscription activated successfully.",
        "plan": subscription.plan,
        "plan_name": plan["name"],
        "status": subscription.status,
        "current_period_start": subscription.current_period_start,
        "current_period_end": subscription.current_period_end,
    })


# ============================================================
# CANCEL SUBSCRIPTION
# ============================================================
#
# This is a one-time-payment system, not a Razorpay recurring
# subscription, so "cancel" here means: stop Premium access and
# return the account to Free. It does not refund a completed
# Razorpay payment.
# ============================================================

@api_view(["POST"])
@permission_classes([PlatformAccessPermission])
def cancel_subscription(request):

    try:
        subscription = Subscription.objects.get(user=request.user)
    except Subscription.DoesNotExist:
        return JsonResponse(
            {"error": "Subscription not found."},
            status=404
        )

    if subscription.plan == "free":
        return JsonResponse(
            {"error": "You are already on the Free plan."},
            status=400
        )

    if subscription.status != "active":
        return JsonResponse(
            {"error": "There is no active Premium subscription to cancel."},
            status=400
        )

    subscription.plan = "free"
    subscription.status = "cancelled"
    subscription.current_period_start = None
    subscription.current_period_end = None
    subscription.save()

    return JsonResponse({
        "success": True,
        "message": "Your Premium subscription has been cancelled.",
        "plan": "free",
        "status": "cancelled",
    })


# ============================================================
# PAYMENT HISTORY
# ============================================================

@api_view(["GET"])
@permission_classes([PlatformAccessPermission])
def payment_history(request):

    payments = (
        Payment.objects
        .filter(user=request.user)
        .order_by("-created_at")
    )

    data = []

    for payment in payments:
        data.append({
            "id": payment.id,
            "order_id": payment.razorpay_order_id,
            "payment_id": payment.razorpay_payment_id,
            "amount": payment.amount,
            "amount_rupees": payment.amount / 100,
            "currency": payment.currency,
            "status": payment.status,
            "created_at": payment.created_at,
        })

    return Response(data)



#======================================================================================
#Admin
#=======================================================================================


# ============================================================
# ADMIN - AI ANALYTICS
# ============================================================

@api_view(["GET"])
@permission_classes([IsJobTrackAdmin])
def admin_ai_analytics(request):
    """
    Admin AI analytics.

    Without user_id:
      - returns platform overview plus an AI-user directory.

    With user_id:
      - returns the selected user's complete AI activity:
        Job Match history, Career Insights-style aggregates, Career Goals,
        Career Copilot plans, skill gaps and strengths.
    """

    def safe_number(value):
        if value is None:
            return 0
        try:
            return round(float(value), 1)
        except (TypeError, ValueError):
            return 0

    def display_name(user):
        return (
            user.get_full_name()
            or getattr(user, "username", "")
            or getattr(user, "email", "")
            or f"User #{user.id}"
        )

    def parse_list(value):
        if isinstance(value, list):
            return value
        if isinstance(value, str):
            try:
                parsed = json.loads(value)
                if isinstance(parsed, list):
                    return parsed
            except (TypeError, ValueError, json.JSONDecodeError):
                pass
            return [value] if value.strip() else []
        return []

    def clean_skill_values(raw):
        result = []
        for value in parse_list(raw):
            if isinstance(value, dict):
                value = (
                    value.get("skill")
                    or value.get("name")
                    or value.get("title")
                    or ""
                )
            if isinstance(value, str):
                cleaned = " ".join(value.split()).strip()
                if cleaned:
                    result.append(cleaned)
        return result

    def iso(value):
        return value.isoformat() if value else None

    selected_user_id = request.query_params.get("user_id")

    # ============================================================
    # SELECTED USER DETAIL
    # ============================================================

    if selected_user_id:
        try:
            selected_user = User.objects.get(pk=int(selected_user_id))
        except (User.DoesNotExist, TypeError, ValueError):
            return Response(
                {"detail": "User not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        matches = list(
            JobMatchAnalysis.objects
            .filter(user=selected_user)
            .order_by("-created_at")[:100]
        )

        plans = list(
            CareerCopilotPlan.objects
            .filter(user=selected_user)
            .select_related("goal")
            .order_by("-created_at")[:20]
        )

        goals = list(
            CareerGoal.objects
            .filter(user=selected_user)
            .order_by("-updated_at", "-created_at")[:10]
        )

        match_aggregate = JobMatchAnalysis.objects.filter(
            user=selected_user
        ).aggregate(
            average_score=models.Avg("overall_score"),
            best_score=models.Max("overall_score"),
            average_skills=models.Avg("skills_score"),
            average_experience=models.Avg("experience_score"),
            average_projects=models.Avg("projects_score"),
            average_education=models.Avg("education_score"),
            average_keywords=models.Avg("keyword_score"),
        )

        copilot_aggregate = CareerCopilotPlan.objects.filter(
            user=selected_user
        ).aggregate(
            average_readiness=models.Avg("readiness_score"),
            best_readiness=models.Max("readiness_score"),
        )

        distribution = {
            "strong": sum(1 for row in matches if (row.overall_score or 0) >= 80),
            "good": sum(
                1 for row in matches
                if 65 <= (row.overall_score or 0) < 80
            ),
            "consider": sum(
                1 for row in matches
                if 50 <= (row.overall_score or 0) < 65
            ),
            "low": sum(1 for row in matches if (row.overall_score or 0) < 50),
        }

        matched_counts = {}
        missing_counts = {}

        for match_record in matches:
            for skill in clean_skill_values(match_record.matched_skills):
                key = skill.casefold()
                if key not in matched_counts:
                    matched_counts[key] = {"skill": skill, "count": 0}
                matched_counts[key]["count"] += 1

            for skill in clean_skill_values(match_record.missing_skills):
                key = skill.casefold()
                if key not in missing_counts:
                    missing_counts[key] = {"skill": skill, "count": 0}
                missing_counts[key]["count"] += 1

        strongest_skills = sorted(
            matched_counts.values(),
            key=lambda item: (-item["count"], item["skill"].lower()),
        )[:15]

        recurring_gaps = sorted(
            missing_counts.values(),
            key=lambda item: (-item["count"], item["skill"].lower()),
        )[:15]

        recent_matches = [
            {
                "id": record.id,
                "job_title": record.job_title or "Untitled job",
                "company": record.company or "Unknown company",
                "location": record.location or "",
                "job_url": record.job_url or "",
                "score": safe_number(record.overall_score),
                "skills_score": safe_number(record.skills_score),
                "experience_score": safe_number(record.experience_score),
                "projects_score": safe_number(record.projects_score),
                "education_score": safe_number(record.education_score),
                "keyword_score": safe_number(record.keyword_score),
                "matched_skills": clean_skill_values(record.matched_skills),
                "missing_skills": clean_skill_values(record.missing_skills),
                "important_requirements": clean_skill_values(
                    record.important_requirements
                ),
                "strengths": clean_skill_values(record.strengths),
                "concerns": clean_skill_values(record.concerns),
                "recommendation": record.recommendation or "",
                "recommendation_reason": record.recommendation_reason or "",
                "score_explanation": record.score_explanation or "",
                "created_at": iso(record.created_at),
            }
            for record in matches
        ]

        serialized_plans = [
            {
                "id": plan.id,
                "goal_id": plan.goal_id,
                "target_role": (
                    getattr(plan.goal, "target_role", None)
                    or "Career goal"
                ),
                "readiness_score": safe_number(plan.readiness_score),
                "summary": plan.summary or "",
                "skill_gaps": plan.skill_gaps or [],
                "recommended_roles": plan.recommended_roles or [],
                "weekly_plan": plan.weekly_plan or [],
                "interview_plan": plan.interview_plan or [],
                "follow_up_recommendations": (
                    plan.follow_up_recommendations or []
                ),
                "created_at": iso(plan.created_at),
            }
            for plan in plans
        ]

        serialized_goals = [
            {
                "id": goal.id,
                "target_role": goal.target_role or "",
                "target_date": iso(goal.target_date),
                "created_at": iso(goal.created_at),
                "updated_at": iso(goal.updated_at),
            }
            for goal in goals
        ]

        last_ai_activity = None
        activity_dates = [
            record.created_at for record in matches if record.created_at
        ] + [
            plan.created_at for plan in plans if plan.created_at
        ]
        if activity_dates:
            last_ai_activity = max(activity_dates)

        return Response({
            "user": {
                "id": selected_user.id,
                "name": display_name(selected_user),
                "username": getattr(selected_user, "username", ""),
                "email": getattr(selected_user, "email", ""),
                "is_active": selected_user.is_active,
                "is_staff": selected_user.is_staff,
                "joined_at": iso(selected_user.date_joined),
                "last_login": iso(selected_user.last_login),
            },
            "overview": {
                "job_matches": len(matches),
                "total_job_matches": JobMatchAnalysis.objects.filter(
                    user=selected_user
                ).count(),
                "career_copilot_plans": CareerCopilotPlan.objects.filter(
                    user=selected_user
                ).count(),
                "career_goals": CareerGoal.objects.filter(
                    user=selected_user
                ).count(),
                "average_match": safe_number(
                    match_aggregate["average_score"]
                ),
                "best_match": safe_number(match_aggregate["best_score"]),
                "average_readiness": safe_number(
                    copilot_aggregate["average_readiness"]
                ),
                "best_readiness": safe_number(
                    copilot_aggregate["best_readiness"]
                ),
                "last_ai_activity": iso(last_ai_activity),
            },
            "match_insights": {
                "distribution": distribution,
                "component_averages": {
                    "skills": safe_number(match_aggregate["average_skills"]),
                    "experience": safe_number(
                        match_aggregate["average_experience"]
                    ),
                    "projects": safe_number(
                        match_aggregate["average_projects"]
                    ),
                    "education": safe_number(
                        match_aggregate["average_education"]
                    ),
                    "keywords": safe_number(
                        match_aggregate["average_keywords"]
                    ),
                },
                "strongest_skills": strongest_skills,
                "recurring_skill_gaps": recurring_gaps,
            },
            "career_goals": serialized_goals,
            "copilot_plans": serialized_plans,
            "recent_matches": recent_matches,
        })

    # ============================================================
    # PLATFORM OVERVIEW + USER DIRECTORY
    # ============================================================

    total_matches = JobMatchAnalysis.objects.count()
    total_copilot_plans = CareerCopilotPlan.objects.count()

    match_user_ids = set(
        JobMatchAnalysis.objects.values_list("user_id", flat=True).distinct()
    )
    copilot_user_ids = set(
        CareerCopilotPlan.objects.values_list("user_id", flat=True).distinct()
    )
    ai_user_ids = match_user_ids | copilot_user_ids

    match_aggregate = JobMatchAnalysis.objects.aggregate(
        average_score=models.Avg("overall_score"),
        best_score=models.Max("overall_score"),
    )

    copilot_aggregate = CareerCopilotPlan.objects.aggregate(
        average_readiness=models.Avg("readiness_score"),
        best_readiness=models.Max("readiness_score"),
    )

    distribution = {
        "strong": JobMatchAnalysis.objects.filter(overall_score__gte=80).count(),
        "good": JobMatchAnalysis.objects.filter(
            overall_score__gte=65, overall_score__lt=80
        ).count(),
        "consider": JobMatchAnalysis.objects.filter(
            overall_score__gte=50, overall_score__lt=65
        ).count(),
        "low": JobMatchAnalysis.objects.filter(overall_score__lt=50).count(),
    }

    component_aggregate = JobMatchAnalysis.objects.aggregate(
        skills=models.Avg("skills_score"),
        experience=models.Avg("experience_score"),
        projects=models.Avg("projects_score"),
        education=models.Avg("education_score"),
        keywords=models.Avg("keyword_score"),
    )

    role_rows = (
        JobMatchAnalysis.objects
        .exclude(job_title__isnull=True)
        .exclude(job_title__exact="")
        .values("job_title")
        .annotate(
            analyses=models.Count("id"),
            average_score=models.Avg("overall_score"),
            best_score=models.Max("overall_score"),
        )
        .order_by("-analyses", "-average_score")[:12]
    )

    top_roles = [
        {
            "role": row["job_title"],
            "analyses": row["analyses"],
            "average_score": safe_number(row["average_score"]),
            "best_score": safe_number(row["best_score"]),
        }
        for row in role_rows
    ]

    gap_counts = {}
    for row in JobMatchAnalysis.objects.order_by("-created_at").values(
        "missing_skills"
    )[:500]:
        for skill in clean_skill_values(row.get("missing_skills")):
            key = skill.casefold()
            if key not in gap_counts:
                gap_counts[key] = {"skill": skill, "count": 0}
            gap_counts[key]["count"] += 1

    skill_counts = {}
    for row in JobMatchAnalysis.objects.order_by("-created_at").values(
        "matched_skills"
    )[:500]:
        for skill in clean_skill_values(row.get("matched_skills")):
            key = skill.casefold()
            if key not in skill_counts:
                skill_counts[key] = {"skill": skill, "count": 0}
            skill_counts[key]["count"] += 1

    top_skill_gaps = sorted(
        gap_counts.values(),
        key=lambda item: (-item["count"], item["skill"].lower()),
    )[:10]

    top_strong_skills = sorted(
        skill_counts.values(),
        key=lambda item: (-item["count"], item["skill"].lower()),
    )[:10]

    goal_roles = (
        CareerGoal.objects
        .exclude(target_role__isnull=True)
        .exclude(target_role__exact="")
        .values("target_role")
        .annotate(users=models.Count("user", distinct=True))
        .order_by("-users", "target_role")[:8]
    )

    top_target_roles = [
        {"role": row["target_role"], "users": row["users"]}
        for row in goal_roles
    ]

    recent_matches = (
        JobMatchAnalysis.objects
        .select_related("user")
        .order_by("-created_at")[:8]
    )

    recent_activity = [
        {
            "type": "job_match",
            "user": display_name(record.user),
            "user_id": record.user_id,
            "job_title": record.job_title or "Untitled job",
            "score": safe_number(record.overall_score),
            "created_at": iso(record.created_at),
        }
        for record in recent_matches
    ]

    recent_plans = (
        CareerCopilotPlan.objects
        .select_related("user", "goal")
        .order_by("-created_at")[:8]
    )

    recent_activity.extend([
        {
            "type": "career_copilot",
            "user": display_name(record.user),
            "user_id": record.user_id,
            "job_title": (
                getattr(record.goal, "target_role", None)
                or "Career plan"
            ),
            "score": safe_number(record.readiness_score),
            "created_at": iso(record.created_at),
        }
        for record in recent_plans
    ])

    recent_activity.sort(
        key=lambda item: item["created_at"] or "",
        reverse=True,
    )

    # Build a directory of ALL users, including users who have not used AI yet.
    # This is intentionally user-centric because the Admin page lets an admin
    # select a user and inspect their complete AI history.
    users = []

    for platform_user in User.objects.order_by("username", "id"):
        user_matches = JobMatchAnalysis.objects.filter(user=platform_user)
        user_plans = CareerCopilotPlan.objects.filter(user=platform_user)
        latest_match = user_matches.order_by("-created_at").first()
        latest_plan = user_plans.order_by("-created_at").first()

        latest_dates = [
            value for value in [
                latest_match.created_at if latest_match else None,
                latest_plan.created_at if latest_plan else None,
            ]
            if value
        ]

        latest_activity = max(latest_dates) if latest_dates else None

        user_match_avg = user_matches.aggregate(
            value=models.Avg("overall_score")
        )["value"]

        user_readiness_avg = user_plans.aggregate(
            value=models.Avg("readiness_score")
        )["value"]

        latest_goal = (
            CareerGoal.objects
            .filter(user=platform_user)
            .order_by("-updated_at", "-created_at")
            .first()
        )

        users.append({
            "id": platform_user.id,
            "name": display_name(platform_user),
            "username": getattr(platform_user, "username", ""),
            "email": getattr(platform_user, "email", ""),
            "is_active": platform_user.is_active,
            "is_staff": platform_user.is_staff,
            "job_matches": user_matches.count(),
            "copilot_plans": user_plans.count(),
            "average_match": safe_number(user_match_avg),
            "average_readiness": safe_number(user_readiness_avg),
            "target_role": (
                latest_goal.target_role if latest_goal else ""
            ),
            "last_ai_activity": iso(latest_activity),
        })

    return Response({
        "overview": {
            "total_users": User.objects.count(),
            "ai_users": len(ai_user_ids),
            "job_matches": total_matches,
            "career_copilot_plans": total_copilot_plans,
            "career_insights_users": len(match_user_ids),
            "copilot_users": len(copilot_user_ids),
        },
        "match_performance": {
            "average_score": safe_number(match_aggregate["average_score"]),
            "best_score": safe_number(match_aggregate["best_score"]),
            "distribution": distribution,
            "component_averages": {
                "skills": safe_number(component_aggregate["skills"]),
                "experience": safe_number(component_aggregate["experience"]),
                "projects": safe_number(component_aggregate["projects"]),
                "education": safe_number(component_aggregate["education"]),
                "keywords": safe_number(component_aggregate["keywords"]),
            },
        },
        "copilot_performance": {
            "average_readiness": safe_number(
                copilot_aggregate["average_readiness"]
            ),
            "best_readiness": safe_number(
                copilot_aggregate["best_readiness"]
            ),
        },
        "top_roles": top_roles,
        "top_target_roles": top_target_roles,
        "top_skill_gaps": top_skill_gaps,
        "top_strong_skills": top_strong_skills,
        "recent_activity": recent_activity[:12],
        "users": users,
    })


# ============================================================
# ADMIN DASHBOARD
# ============================================================

@api_view(["GET"])
@permission_classes([IsJobTrackAdmin])
def admin_dashboard(request):
    """
    Platform-wide statistics for JobTrack administrators.
    """

    total_users = User.objects.count()

    active_users = User.objects.filter(
        is_active=True
    ).count()

    inactive_users = User.objects.filter(
        is_active=False
    ).count()

    total_applications = Application.objects.count()

    total_interviews = Application.objects.filter(
        status="interview_scheduled"
    ).count()

    total_offers = Application.objects.filter(
        status="offer"
    ).count()

    total_rejected = Application.objects.filter(
        status="rejected"
    ).count()

    total_interested = Application.objects.filter(
        status="interested"
    ).count()

    total_applied = Application.objects.filter(
        status="applied"
    ).count()

    total_gmail_connections = GoogleCredential.objects.count()

    return Response({
        "users": {
            "total": total_users,
            "active": active_users,
            "inactive": inactive_users,
        },

        "applications": {
            "total": total_applications,
            "interested": total_interested,
            "applied": total_applied,
            "interview_scheduled": total_interviews,
            "offers": total_offers,
            "rejected": total_rejected,
        },

        "gmail": {
            "connected_accounts": total_gmail_connections,
        },
    })



# ============================================================
# ADMIN - APPLICATIONS
# ============================================================

@api_view(["GET"])
@permission_classes([IsJobTrackAdmin])
def admin_applications(request):
    """
    Return all applications across the JobTrack platform.

    Only JobTrack admins/staff can access this endpoint.
    """

    applications = (
        Application.objects
        .select_related("user", "selected_resume")
        .order_by("-created_at")
    )

    application_data = []

    for application in applications:

        application_data.append({
            "id": application.id,

            "user": {
                "id": application.user.id,
                "username": application.user.username,
                "email": application.user.email,
                "first_name": application.user.first_name,
                "last_name": application.user.last_name,
            },

            "company": application.company,
            "role_title": application.role_title,
            "status": application.status,
            "status_display": application.get_status_display(),

            "source": application.source,

            "resume_url": application.resume_url,

            "selected_resume": (
                {
                    "id": application.selected_resume.id,
                    "name": str(application.selected_resume),
                }
                if application.selected_resume
                else None
            ),

            "created_at": application.created_at,
        })

    return Response({
        "count": len(application_data),
        "applications": application_data,
    })



# ============================================================
# ADMIN - USER MANAGEMENT
# ============================================================

@api_view(["GET"])
@permission_classes([IsJobTrackAdmin])
def admin_users(request):
    """
    Return all JobTrack users for administrators.
    """

    users = User.objects.all().order_by("-date_joined")

    data = []

    for user in users:
        data.append({
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "is_active": user.is_active,
            "is_staff": user.is_staff,
            "is_superuser": user.is_superuser,
            "date_joined": user.date_joined,

            "application_count": Application.objects.filter(
                user=user
            ).count(),

            "gmail_connected": GoogleCredential.objects.filter(
                user=user
            ).exists(),
        })

    return Response({
        "count": len(data),
        "users": data,
    })

@api_view(["GET"])
@permission_classes([IsJobTrackAdmin])
def admin_user_detail(request, user_id):
    """
    Return complete information about one JobTrack user
    for administrators.
    """

    try:
        user = User.objects.get(id=user_id)

    except User.DoesNotExist:
        return Response(
            {
                "detail": "User not found."
            },
            status=404
        )

    # ========================================================
    # APPLICATIONS
    # ========================================================

    applications = Application.objects.filter(
        user=user
    ).order_by("-created_at")

    application_data = []

    for application in applications:
        application_data.append({
            "id": application.id,
            "company": application.company,
            "role_title": application.role_title,
            "status": application.status,
            "source": application.source,
            "resume_url": application.resume_url,
            "selected_resume": (
                application.selected_resume.id
                if application.selected_resume
                else None
            ),
            "created_at": application.created_at,
        })

    # Application statistics

    application_stats = {
        "total": applications.count(),

        "interested": applications.filter(
            status="interested"
        ).count(),

        "applied": applications.filter(
            status="applied"
        ).count(),

        "interview_scheduled": applications.filter(
            status="interview_scheduled"
        ).count(),

        "offers": applications.filter(
            status="offer"
        ).count(),

        "rejected": applications.filter(
            status="rejected"
        ).count(),
    }

    # ========================================================
    # GMAIL
    # ========================================================

    gmail_connected = GoogleCredential.objects.filter(
        user=user
    ).exists()

    # ========================================================
    # SUBSCRIPTION
    # ========================================================

    subscription = None

    try:
        user_subscription = user.subscription

        subscription = {
            "id": user_subscription.id,
            "plan": user_subscription.plan,
            "status": user_subscription.status,
            "current_period_start": (
                user_subscription.current_period_start
            ),
            "current_period_end": (
                user_subscription.current_period_end
            ),
            "razorpay_customer_id": (
                user_subscription.razorpay_customer_id
            ),
            "razorpay_subscription_id": (
                user_subscription.razorpay_subscription_id
            ),
            "created_at": user_subscription.created_at,
            "updated_at": user_subscription.updated_at,
        }

    except Subscription.DoesNotExist:
        subscription = None

    # ========================================================
    # PAYMENTS
    # ========================================================

    payments = Payment.objects.filter(
        user=user
    ).order_by("-created_at")

    payment_data = []

    for payment in payments:
        payment_data.append({
            "id": payment.id,
            "razorpay_order_id": payment.razorpay_order_id,
            "razorpay_payment_id": payment.razorpay_payment_id,
            "amount": payment.amount,
            "currency": payment.currency,
            "status": payment.status,
            "subscription_id": (
                payment.subscription.id
                if payment.subscription
                else None
            ),
            "created_at": payment.created_at,
            "updated_at": payment.updated_at,
        })

    # ========================================================
    # FINAL RESPONSE
    # ========================================================

    return Response({

        # ----------------------------------------------------
        # USER PROFILE
        # ----------------------------------------------------

        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "first_name": user.first_name,
            "last_name": user.last_name,

            "is_active": user.is_active,
            "is_staff": user.is_staff,
            "is_superuser": user.is_superuser,

            "date_joined": user.date_joined,
            "last_login": user.last_login,
        },

        # ----------------------------------------------------
        # GMAIL
        # ----------------------------------------------------

        "gmail": {
            "connected": gmail_connected,
        },

        # ----------------------------------------------------
        # SUBSCRIPTION
        # ----------------------------------------------------

        "subscription": subscription,

        # ----------------------------------------------------
        # APPLICATIONS
        # ----------------------------------------------------

        "applications": {
            "stats": application_stats,
            "items": application_data,
        },

        # ----------------------------------------------------
        # PAYMENTS
        # ----------------------------------------------------

        "payments": {
            "count": payments.count(),
            "items": payment_data,
        },
    })

# ============================================================
# ADMIN - USER STATUS MANAGEMENT
# ============================================================

@api_view(["PATCH"])
@permission_classes([IsJobTrackAdmin])
def admin_update_user_status(request, user_id):
    """
    Activate or deactivate a JobTrack user.

    Expected body:
    {
        "is_active": true
    }
    """

    user = get_object_or_404(
        User,
        id=user_id
    )

    # --------------------------------------------------
    # Validate request
    # --------------------------------------------------

    if "is_active" not in request.data:
        return Response(
            {
                "detail": "is_active is required."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    is_active = request.data.get("is_active")

    if not isinstance(is_active, bool):
        return Response(
            {
                "detail": "is_active must be true or false."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    # --------------------------------------------------
    # Protect superusers
    # --------------------------------------------------

    if user.is_superuser:
        return Response(
            {
                "detail": "Superuser accounts cannot be deactivated here."
            },
            status=status.HTTP_403_FORBIDDEN
        )

    # --------------------------------------------------
    # Update status
    # --------------------------------------------------

    user.is_active = is_active
    user.save(update_fields=["is_active"])

    return Response(
        {
            "detail": (
                "User activated successfully."
                if is_active
                else "User deactivated successfully."
            ),
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "is_active": user.is_active,
            }
        },
        status=status.HTTP_200_OK
    )

# ============================================================
# ADMIN - USER ROLE MANAGEMENT
# ============================================================

@api_view(["PATCH"])
@permission_classes([IsJobTrackAdmin])
def admin_update_user_role(request, user_id):
    """
    Promote or demote a user as a JobTrack administrator.

    Expected body:
    {
        "is_staff": true
    }
    """

    user = get_object_or_404(
        User,
        id=user_id
    )

    # --------------------------------------------------
    # Validate request
    # --------------------------------------------------

    if "is_staff" not in request.data:
        return Response(
            {
                "detail": "is_staff is required."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    is_staff = request.data.get("is_staff")

    if not isinstance(is_staff, bool):
        return Response(
            {
                "detail": "is_staff must be true or false."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    # --------------------------------------------------
    # Protect superuser accounts
    # --------------------------------------------------

    if user.is_superuser:
        return Response(
            {
                "detail": "Superuser roles cannot be changed here."
            },
            status=status.HTTP_403_FORBIDDEN
        )

    # --------------------------------------------------
    # Prevent admin from changing their own role
    # --------------------------------------------------

    if user.id == request.user.id:
        return Response(
            {
                "detail": "You cannot change your own admin role."
            },
            status=status.HTTP_403_FORBIDDEN
        )

    # --------------------------------------------------
    # Update staff/admin role
    # --------------------------------------------------

    user.is_staff = is_staff

    user.save(
        update_fields=["is_staff"]
    )

    return Response(
        {
            "detail": (
                "User promoted to admin successfully."
                if is_staff
                else "User removed from admin role successfully."
            ),
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "is_staff": user.is_staff,
                "is_superuser": user.is_superuser,
            }
        },
        status=status.HTTP_200_OK
    )

    # ============================================================
# ADMIN - SUBSCRIPTION MANAGEMENT
# ============================================================

@api_view(["GET"])
@permission_classes([IsJobTrackAdmin])
def admin_subscriptions(request):
    """
    Return subscription and payment information
    for JobTrack administrators.
    """

    subscriptions = (
        Subscription.objects
        .select_related("user")
        .prefetch_related("payments")
        .order_by("-created_at")
    )

    data = []

    for subscription in subscriptions:

        payments = list(
            subscription.payments.all()
        )

        latest_payment = (
            max(
                payments,
                key=lambda payment: payment.created_at
            )
            if payments
            else None
        )

        data.append({
            "id": subscription.id,

            "user": {
                "id": subscription.user.id,
                "username": subscription.user.username,
                "email": subscription.user.email,
            },

            "plan": subscription.plan,
            "status": subscription.status,

            "current_period_start": (
                subscription.current_period_start
            ),

            "current_period_end": (
                subscription.current_period_end
            ),

            "payment_count": len(payments),

            "latest_payment": (
                {
                    "id": latest_payment.id,
                    "amount": latest_payment.amount,
                    "currency": latest_payment.currency,
                    "status": latest_payment.status,
                    "created_at": latest_payment.created_at,
                }
                if latest_payment
                else None
            ),

            "created_at": subscription.created_at,
            "updated_at": subscription.updated_at,
        })

    return Response({
        "count": len(data),
        "subscriptions": data,
    })

# ============================================================
# ADMIN - PAYMENT MANAGEMENT
# ============================================================

@api_view(["GET"])
@permission_classes([IsJobTrackAdmin])
def admin_payments(request):
    """
    Return payment history for JobTrack administrators.
    """

    payments = (
        Payment.objects
        .select_related(
            "user",
            "subscription"
        )
        .order_by("-created_at")
    )

    data = []

    for payment in payments:

        data.append({
            "id": payment.id,

            "user": {
                "id": payment.user.id,
                "username": payment.user.username,
                "email": payment.user.email,
            },

            "subscription_id": (
                payment.subscription.id
                if payment.subscription
                else None
            ),

            "amount": payment.amount,

            "currency": payment.currency,

            "status": payment.status,

            "razorpay_order_id": (
                payment.razorpay_order_id
            ),

            "razorpay_payment_id": (
                payment.razorpay_payment_id
                if payment.razorpay_payment_id
                else None
            ),

            "created_at": payment.created_at,

            "updated_at": payment.updated_at,
        })

    return Response({
        "count": len(data),
        "payments": data,
    })

    # ============================================================
# ADMIN - SUBSCRIPTION STATISTICS
# ============================================================

@api_view(["GET"])
@permission_classes([IsJobTrackAdmin])
def admin_subscription_stats(request):
    """
    Return subscription and payment statistics
    for JobTrack administrators.
    """

    total_subscriptions = Subscription.objects.count()

    active_subscriptions = Subscription.objects.filter(
        status="active"
    ).count()

    expired_subscriptions = Subscription.objects.filter(
        status="expired"
    ).count()

    cancelled_subscriptions = Subscription.objects.filter(
        status="cancelled"
    ).count()

    free_subscriptions = Subscription.objects.filter(
        plan="free"
    ).count()

    premium_3_subscriptions = Subscription.objects.filter(
        plan="premium_3"
    ).count()

    premium_6_subscriptions = Subscription.objects.filter(
        plan="premium_6"
    ).count()

    total_payments = Payment.objects.count()

    paid_payments = Payment.objects.filter(
        status="paid"
    ).count()

    failed_payments = Payment.objects.filter(
        status="failed"
    ).count()

    created_payments = Payment.objects.filter(
        status="created"
    ).count()

    paid_revenue = (
        Payment.objects
        .filter(status="paid")
        .aggregate(total=models.Sum("amount"))
        ["total"]
        or 0
    )

    return Response({
        "subscriptions": {
            "total": total_subscriptions,
            "active": active_subscriptions,
            "expired": expired_subscriptions,
            "cancelled": cancelled_subscriptions,
        },

        "plans": {
            "free": free_subscriptions,
            "premium_3": premium_3_subscriptions,
            "premium_6": premium_6_subscriptions,
        },

        "payments": {
            "total": total_payments,
            "paid": paid_payments,
            "failed": failed_payments,
            "created": created_payments,
        },

        "revenue": {
            "paid_total": paid_revenue,
            "currency": "INR",
        },
    })

# ============================================================
# ADMIN SETTINGS
# ============================================================

@api_view(["GET", "PUT"])
@permission_classes([IsJobTrackAdmin])
def admin_settings(request):

    settings = PlatformSettings.get_settings()

    # ========================================================
    # GET
    # ========================================================

    if request.method == "GET":

        return Response({
            "general": {
                "platform_name": settings.platform_name,
                "platform_description": settings.platform_description,
                "support_email": settings.support_email,
            },

            "user_management": {
                "allow_new_registrations": settings.allow_new_registrations,
                "activate_new_accounts": settings.activate_new_accounts,
            },

            "subscriptions": {
                "default_subscription_plan": settings.default_subscription_plan,
            },

            "gmail": {
                "enable_gmail_integration": settings.enable_gmail_integration,
            },

            "notifications": {
                "email_notifications": settings.email_notifications,
                "application_notifications": settings.application_notifications,
                "interview_notifications": settings.interview_notifications,
                "system_notifications": settings.system_notifications,
            },

            "security": {
                "session_timeout_hours": settings.session_timeout_hours,
                "maintenance_mode": settings.maintenance_mode,
            },

            "system": {
                "created_at": settings.created_at,
                "updated_at": settings.updated_at,
            },
        })

    # ========================================================
    # PUT
    # ========================================================

    data = request.data

    if not isinstance(data, dict):
        return Response(
            {"detail": "Request body must be a JSON object."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    general = data.get("general", {})
    user_management = data.get("user_management", {})
    subscriptions = data.get("subscriptions", {})
    gmail = data.get("gmail", {})
    notifications = data.get("notifications", {})
    security = data.get("security", {})

    # --------------------------------------------------------
    # GENERAL
    # --------------------------------------------------------

    if "platform_name" in general:
        settings.platform_name = general["platform_name"]

    if "platform_description" in general:
        settings.platform_description = general["platform_description"]

    if "support_email" in general:
        settings.support_email = general["support_email"]

    # --------------------------------------------------------
    # USER MANAGEMENT
    # --------------------------------------------------------

    if "allow_new_registrations" in user_management:
        value = user_management["allow_new_registrations"]
        if not isinstance(value, bool):
            return Response({"detail": "allow_new_registrations must be true or false."}, status=status.HTTP_400_BAD_REQUEST)
        settings.allow_new_registrations = value

    if "activate_new_accounts" in user_management:
        value = user_management["activate_new_accounts"]
        if not isinstance(value, bool):
            return Response({"detail": "activate_new_accounts must be true or false."}, status=status.HTTP_400_BAD_REQUEST)
        settings.activate_new_accounts = value

    # --------------------------------------------------------
    # SUBSCRIPTIONS
    # --------------------------------------------------------

    if "default_subscription_plan" in subscriptions:
        value = str(subscriptions["default_subscription_plan"]).strip().lower()
        if value not in SUBSCRIPTION_PLANS:
            return Response(
                {
                    "detail": "Invalid default subscription plan.",
                    "available_plans": list(SUBSCRIPTION_PLANS.keys()),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        settings.default_subscription_plan = value

    # --------------------------------------------------------
    # GMAIL
    # --------------------------------------------------------

    if "enable_gmail_integration" in gmail:
        value = gmail["enable_gmail_integration"]
        if not isinstance(value, bool):
            return Response({"detail": "enable_gmail_integration must be true or false."}, status=status.HTTP_400_BAD_REQUEST)
        settings.enable_gmail_integration = value

    # --------------------------------------------------------
    # NOTIFICATIONS
    # --------------------------------------------------------

    if "email_notifications" in notifications:
        value = notifications["email_notifications"]
        if not isinstance(value, bool):
            return Response({"detail": "email_notifications must be true or false."}, status=status.HTTP_400_BAD_REQUEST)
        settings.email_notifications = value

    if "application_notifications" in notifications:
        value = notifications["application_notifications"]
        if not isinstance(value, bool):
            return Response({"detail": "application_notifications must be true or false."}, status=status.HTTP_400_BAD_REQUEST)
        settings.application_notifications = value

    if "interview_notifications" in notifications:
        value = notifications["interview_notifications"]
        if not isinstance(value, bool):
            return Response({"detail": "interview_notifications must be true or false."}, status=status.HTTP_400_BAD_REQUEST)
        settings.interview_notifications = value

    if "system_notifications" in notifications:
        value = notifications["system_notifications"]
        if not isinstance(value, bool):
            return Response({"detail": "system_notifications must be true or false."}, status=status.HTTP_400_BAD_REQUEST)
        settings.system_notifications = value

    # --------------------------------------------------------
    # SECURITY
    # --------------------------------------------------------

    if "session_timeout_hours" in security:
        value = security["session_timeout_hours"]
        try:
            value = float(value)
        except (TypeError, ValueError):
            return Response({"detail": "session_timeout_hours must be a positive number."}, status=status.HTTP_400_BAD_REQUEST)
        if value <= 0:
            return Response({"detail": "session_timeout_hours must be greater than zero."}, status=status.HTTP_400_BAD_REQUEST)
        settings.session_timeout_hours = value

    if "maintenance_mode" in security:
        value = security["maintenance_mode"]
        if not isinstance(value, bool):
            return Response({"detail": "maintenance_mode must be true or false."}, status=status.HTTP_400_BAD_REQUEST)
        settings.maintenance_mode = value

    settings.save()

    return Response({
        "message": "Settings updated successfully."
    })