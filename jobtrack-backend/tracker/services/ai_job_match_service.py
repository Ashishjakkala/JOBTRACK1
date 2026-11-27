import json
import time


from django.conf import settings
from google import genai

from ..models import JobMatchAnalysis, Resume


# ============================================================
# GEMINI CLIENT
# ============================================================

client = genai.Client(api_key=settings.GEMINI_API_KEY)


# ============================================================
# HELPERS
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


def _safe_score(analysis, key):
    """Return a bounded integer score from 0 to 100."""

    try:
        return max(0, min(100, int(analysis.get(key, 0))))
    except (TypeError, ValueError):
        return 0


def _safe_list(value):
    """Return a list when Gemini gives the expected list type."""

    return value if isinstance(value, list) else []


# ============================================================
# AI JOB MATCH SERVICE
# ============================================================

def analyze_job_match(
    *,
    user,
    resume_id,
    job_title,
    company,
    job_description,
    job_url="",
    location="",
    application=None,
):
    """
    Analyze a job against one of the authenticated user's saved resumes.

    This is the reusable AI Job Match engine for JobTrack.

    It is intentionally independent of HTTP request/response handling so it
    can be used by:
        - the existing AI Job Match API
        - the AI Job Agent
        - future Celery/background jobs

    Returns:
        JobMatchAnalysis instance
    """

    job_title = str(job_title or "").strip()
    company = str(company or "").strip()
    job_description = str(job_description or "").strip()
    job_url = str(job_url or "").strip()
    location = str(location or "").strip()

    # ------------------------------------------------------------
    # VALIDATE JOB DESCRIPTION
    # ------------------------------------------------------------

    if len(job_description) < 80:
        raise ValueError(
            "This job does not contain enough description text to analyze."
        )

    if len(job_description) > 30000:
        raise ValueError(
            "The Job Description is too long. Please keep it under 30,000 characters."
        )

    # ------------------------------------------------------------
    # LOAD USER RESUME
    # ------------------------------------------------------------

    resume = (
        Resume.objects
        .filter(
            id=resume_id,
            user=user,
        )
        .first()
    )

    if resume is None:
        raise ValueError("The selected resume was not found.")

    # ------------------------------------------------------------
    # PREPARE RESUME DATA
    # ------------------------------------------------------------

    resume_json = json.dumps(
        resume.data or {},
        ensure_ascii=False,
        separators=(",", ":"),
    )[:30000]

    # ------------------------------------------------------------
    # GEMINI PROMPT
    # ------------------------------------------------------------

    prompt = f"""
You are JobTrack AI, an evidence-based career matching engine.

Compare the candidate's resume with the target job.

Do not invent candidate facts. Do not assume a skill just because it is
common for the role. Use only evidence present in the resume.

Return ONLY valid JSON with exactly this structure:
{{
  "role_match_score": 0,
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
- role_match_score: how closely the actual JOB TITLE and RESPONSIBILITIES match the candidate's demonstrated career profile. Treat closely related titles such as Software Engineer, Backend Engineer, Python Developer, Django Developer, and Full Stack Developer as the same role family when the responsibilities genuinely match. This is a HARD relevance signal.
- Before scoring, identify the candidate's dominant demonstrated role family from the resume and the job's actual role family from its title and responsibilities.
- For a software-engineering candidate, titles such as Software Engineer, Backend Engineer, Backend Developer, Python Developer, Django Developer, Full Stack Developer, and SDE are closely related when the responsibilities overlap.
- If the job title explicitly names technologies that are clearly demonstrated in the resume AND the responsibilities are software/backend/full-stack responsibilities, treat that as strong positive evidence for role_match_score.
- Do not confuse seniority with role mismatch. A Senior/Lead title can still be the same role family; account for the experience gap in experience_score.
- CALIBRATION: If the candidate and job clearly belong to the same software-engineering role family and the job responsibilities are substantially aligned, role_match_score should normally be 80-100. Do not give a low role score merely because the title wording differs.
- CALIBRATION: If the job is a closely related role family with substantial responsibility overlap, role_match_score should normally be 65-85.
- CALIBRATION: If the job is a materially different career track, role_match_score should normally be 0-35 even when technologies overlap.
- A strong title match plus matching core responsibilities is stronger evidence than generic keyword overlap.
- skills_score: how strongly the candidate's demonstrated skills match the important job requirements, giving higher weight to core/required skills than optional skills.
- experience_score: relevance of demonstrated professional/internship experience to this exact role, including realistic seniority and years-of-experience requirements.
- projects_score: relevance of demonstrated projects to this exact role and its core responsibilities.
- education_score: fit of explicit education requirements only; do not invent or over-penalize when education is not required.
- keyword_score: meaningful overlap of important job terminology, but NEVER reward generic keyword overlap by itself.
- Every score must be an integer from 0 to 100.
- A skill appearing in the job description is NOT evidence that the candidate has that skill.
- A shared technology alone is NOT enough to establish role relevance.
- If the job is for a materially different career track from the resume, role_match_score MUST be below 50 and the other scores should reflect the mismatch.
- Examples of materially different roles include software developer vs sales, software developer vs HR, backend developer vs data scientist, QA/testing vs backend development, or developer vs non-technical operations roles unless the resume clearly demonstrates that target career.
- Do not infer a target role merely from one technology. Judge the candidate's overall demonstrated career profile and the actual responsibilities described in the job.
- Do not give a high score simply because the job title contains Python, Django, React, Backend, or another technology.
- A 75+ overall score means the candidate is genuinely competitive for the role, not merely technically adjacent.
- Calibration for role_match_score: 90-100 = same role family with highly aligned responsibilities; 75-89 = clearly related role family with strong responsibility overlap; 60-74 = related/adjacent role with meaningful overlap; 40-59 = weak or uncertain role relationship; below 40 = materially different career track.
- Calibration for component scores: do not default to conservative low values. Give scores based on the actual evidence. A candidate who demonstrates most core responsibilities and skills should receive appropriately high component scores even when some optional requirements are missing.
- Calibration: 90-100 = exceptional fit; 80-89 = strong fit; 75-79 = good/credible fit; 60-74 = partial fit; below 60 = weak fit.
- If the candidate is missing multiple core required skills or lacks relevant experience for the actual responsibilities, the overall score should normally remain below 75 even when the title and some technologies match.
- matched_skills must be supported by the resume.
- Keep matched_skills and missing_skills concise.
- Keep important_requirements to at most 12 items.
- Keep strengths and concerns to at most 8 items each.
- Never manufacture years of experience, metrics, employers, certifications, technologies, or responsibilities.
- If role_match_score is below 50, explicitly explain the role mismatch in concerns and recommendation_reason.

ROLE-MATCH RULE:
First determine the job's role family from the title AND responsibilities, then compare it with the candidate's demonstrated career profile.
Do not use a single shared technology as proof of role relevance.
Related software-engineering titles may be treated as the same role family when the responsibilities match.
For example, a resume showing Python/Django backend development should be considered relevant to a Python Backend Engineer role, but should not receive a high role score for an AWS Data Engineer, QA Engineer, Sales Engineer, or HR role merely because Python or AWS appears in the job description.

RESUME JSON:
{resume_json}

JOB TITLE:
{job_title}

COMPANY:
{company}

JOB DESCRIPTION:
{job_description}
"""

    # ------------------------------------------------------------
    # CALL GEMINI
    # ------------------------------------------------------------

    # ------------------------------------------------------------
    # CALL GEMINI WITH SAFE RETRIES
    #
    # Gemini can temporarily return 429/5xx responses during periods of
    # throttling or high demand. The Agent should not mark a perfectly
    # valid job as permanently failed after one transient response.
    #
    # We retry only errors that look transient. Authentication/configuration
    # errors are raised immediately so a real setup problem is not hidden.
    # ------------------------------------------------------------

    max_attempts = 3
    retry_delays = (2, 5)

    def _is_quota_exhausted_error(exc):
        """Return True for hard project/day quota exhaustion.

        A hard RPD/free-tier quota cannot succeed by retrying immediately,
        so the Agent should fail fast instead of waiting through retry delays.
        """
        text = str(exc).lower()
        quota_markers = (
            "generate_requests_per_day",
            "generaterequestsperdayperprojectpermodelfreetier",
            "free_tier_requests",
            "exceeded your current quota",
            "quota exceeded",
        )
        return any(marker in text for marker in quota_markers)

    def _is_transient_error(exc):
        text = str(exc).lower()
        transient_markers = (
            "429",
            "resource_exhausted",
            "rate limit",
            "too many requests",
            "503",
            "502",
            "504",
            "500",
            "unavailable",
            "overloaded",
            "deadline exceeded",
            "temporarily unavailable",
            "internal error",
            "service unavailable",
        )
        return any(marker in text for marker in transient_markers)

    analysis = None

    for attempt in range(1, max_attempts + 1):
        try:
            response = client.models.generate_content(
                model="gemini-3.6-flash",
                contents=prompt,
            )

            response_text = getattr(response, "text", None) or ""
            if not response_text.strip():
                raise RuntimeError("Gemini returned an empty response.")

            try:
                analysis = json.loads(
                    _clean_gemini_json(response_text)
                )
            except json.JSONDecodeError as exc:
                # A malformed model response can be transient. Give Gemini
                # another chance before reporting the analysis as failed.
                print(
                    f"AI JOB MATCH JSON ERROR (attempt {attempt}/{max_attempts}):",
                    repr(exc),
                )
                if attempt < max_attempts:
                    time.sleep(retry_delays[attempt - 1])
                    continue
                raise RuntimeError(
                    "Gemini returned invalid Job Match JSON after 3 attempts."
                ) from exc

            if not isinstance(analysis, dict):
                raise RuntimeError("Gemini returned an invalid Job Match object.")

            break

        except Exception as exc:
            print(
                f"AI JOB MATCH ERROR (attempt {attempt}/{max_attempts}):",
                repr(exc),
            )

            # A daily/project quota exhaustion is not transient. Retrying
            # it only wastes time and cannot increase the remaining quota.
            if _is_quota_exhausted_error(exc):
                raise RuntimeError(
                    "Gemini project quota is exhausted. The Agent will stop "
                    "AI analysis for this run. Retry after the quota resets "
                    "or when the project usage tier is increased."
                ) from exc

            if attempt < max_attempts and _is_transient_error(exc):
                time.sleep(retry_delays[attempt - 1])
                continue

            if _is_transient_error(exc):
                raise RuntimeError(
                    "AI Job Match is temporarily unavailable after 3 attempts. "
                    "Gemini may be rate-limited or experiencing high demand."
                ) from exc

            raise RuntimeError(
                "AI Job Match is temporarily unavailable. "
                "Check the Gemini API configuration."
            ) from exc

    if analysis is None:
        raise RuntimeError("AI Job Match did not return an analysis.")

    # ------------------------------------------------------------
    # NORMALIZE COMPONENT SCORES
    # ------------------------------------------------------------

    role_match_score = _safe_score(analysis, "role_match_score")
    skills_score = _safe_score(analysis, "skills_score")
    experience_score = _safe_score(analysis, "experience_score")
    projects_score = _safe_score(analysis, "projects_score")
    education_score = _safe_score(analysis, "education_score")
    keyword_score = _safe_score(analysis, "keyword_score")

    # ------------------------------------------------------------
    # CALCULATE OVERALL SCORE
    #
    # The backend deliberately calculates this instead of trusting an
    # overall score supplied by Gemini.
    # ------------------------------------------------------------

    # Role relevance is included as a first-class signal so that a job
    # matching a technology but belonging to a different career track
    # cannot receive an artificially high score.
    # The final score is deliberately weighted to the actual job function and
    # demonstrated skills. These weights sum to exactly 100.
    base_score = round(
        role_match_score * 0.25
        + skills_score * 0.30
        + experience_score * 0.20
        + projects_score * 0.15
        + education_score * 0.05
        + keyword_score * 0.05
    )

    # A genuinely different career track must never become a recommendation
    # just because a few technologies overlap. However, seniority differences
    # are NOT role mismatches: experience_score handles those.
    if role_match_score < 35:
        overall_score = min(base_score, 39)
    elif role_match_score < 50:
        overall_score = min(base_score, 59)
    else:
        overall_score = base_score

    # ------------------------------------------------------------
    # DETERMINE RECOMMENDATION
    # ------------------------------------------------------------

    if overall_score >= 80:
        recommendation = "strongly_apply"
    elif overall_score >= 65:
        recommendation = "apply"
    elif overall_score >= 50:
        recommendation = "consider"
    else:
        recommendation = "low_match"

    # ------------------------------------------------------------
    # TRANSPARENT SCORE EXPLANATION
    # ------------------------------------------------------------

    score_explanation = (
        "Overall score = Role relevance 25% + Skills 30% + Experience 20% + "
        "Projects 15% + Education 5% + Keyword relevance 5%, with a role-family "
        "role-relevance gate. "
        f"Role relevance = {role_match_score}%. Using component scores "
        f"({skills_score}, {experience_score}, "
        f"{projects_score}, {education_score}, {keyword_score}) produces "
        f"{overall_score}%."
    )

    # ------------------------------------------------------------
    # NORMALIZE AI ARRAYS
    # ------------------------------------------------------------

    matched_skills = _safe_list(
        analysis.get("matched_skills", [])
    )
    missing_skills = _safe_list(
        analysis.get("missing_skills", [])
    )
    important_requirements = _safe_list(
        analysis.get("important_requirements", [])
    )
    strengths = _safe_list(
        analysis.get("strengths", [])
    )
    concerns = _safe_list(
        analysis.get("concerns", [])
    )

    # ------------------------------------------------------------
    # SAVE ANALYSIS
    # ------------------------------------------------------------

    record = JobMatchAnalysis.objects.create(
        user=user,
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
        recommendation_reason=(
            str(analysis.get("recommendation_reason", ""))
            + (
                f" Role relevance score: {role_match_score}%."
                if role_match_score < 50
                else ""
            )
        )[:5000],
        score_explanation=score_explanation,
    )

    return record
