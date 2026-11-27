from datetime import datetime, time, timedelta

import requests

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from decimal import Decimal, InvalidOperation

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import (
    Agent,
    AgentRun,
    AgentApplication,
    Application,
    JobListing,
    JobPreference,
    RejectionHistory,
    Resume,
    PlatformSettings,
)

from .agent_serializers import (
    AgentSerializer,
    AgentRunSerializer,
    AgentApplicationSerializer,
)

from .services.ai_job_match_service import analyze_job_match


# ============================================================
# HELPERS
# ============================================================

def get_or_create_agent(user):
    agent, _ = Agent.objects.get_or_create(user=user)
    return agent


def clean_list(value):
    if not isinstance(value, list):
        return []

    result = []
    for item in value:
        item = str(item).strip()
        if item:
            result.append(item)

    return result


def clean_locations(value):
    """
    JobTrack may have locations stored as one string such as:
        Hyderabad, India || Chennai, India

    Adzuna should receive each location separately, so split the
    saved value on the explicit '||' separator only.
    """
    if isinstance(value, list):
        raw_items = value
    else:
        raw_items = [value] if value else []

    result = []

    for item in raw_items:
        item = str(item or "").strip()

        if not item:
            continue

        parts = item.split("||")

        for part in parts:
            part = part.strip()
            if part and part not in result:
                result.append(part)

    return result


def normalize(value):
    return " ".join(str(value or "").lower().split())


def job_key(title, company, location):
    return (
        normalize(title),
        normalize(company),
        normalize(location),
    )


def already_applied(user, company, title):
    company_normalized = normalize(company)
    title_normalized = normalize(title)

    applications = Application.objects.filter(user=user).only(
        "company",
        "role_title",
    )

    for application in applications:
        if (
            normalize(application.company) == company_normalized
            and normalize(application.role_title) == title_normalized
        ):
            return True

    return False


def previously_rejected(user, company, title):
    company_normalized = normalize(company)
    title_normalized = normalize(title)

    history = RejectionHistory.objects.filter(user=user).only(
        "company",
        "role_title",
    )

    for item in history:
        if (
            normalize(item.company) == company_normalized
            and (
                not title_normalized
                or normalize(item.role_title) == title_normalized
            )
        ):
            return True

    return False


def parse_source_datetime(value):
    """Convert Adzuna's ISO datetime string into a Django datetime."""
    if not value:
        return None

    try:
        parsed = parse_datetime(str(value))
    except (TypeError, ValueError):
        return None

    if parsed is None:
        return None

    if timezone.is_naive(parsed):
        parsed = timezone.make_aware(parsed, timezone.utc)

    return parsed


def parse_decimal(value):
    """Safely convert an Adzuna salary value to Decimal."""
    if value in (None, ""):
        return None

    try:
        return Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        return None


def matches_target_role(job, target_roles):
    """
    Strictly keep jobs whose TITLE matches at least one saved interest.

    Adzuna can return broad results when a skill such as Python appears only
    inside a description. Auto-Apply must not treat that as a role match.
    """
    title = normalize(job.get("title"))
    if not title:
        return False

    title_tokens = set(title.replace("/", " ").replace("-", " ").split())

    for role in target_roles:
        role_text = normalize(role)
        if not role_text:
            continue

        if role_text in title:
            return True

        role_tokens = [
            token for token in role_text.replace("/", " ").replace("-", " ").split()
            if len(token) > 2
        ]

        # Single-word interests such as Python, Django, React, Backend.
        if len(role_tokens) == 1 and role_tokens[0] in title_tokens:
            return True

        # Multi-word role must have every meaningful role word in the title.
        if role_tokens and all(token in title_tokens for token in role_tokens):
            return True

    return False


def matches_work_type(job, work_type):
    """
    Apply a light local work-type filter.

    Important: Adzuna does not always provide contract_type. We should
    not throw away a valid job merely because that field is empty.
    """
    if not work_type:
        return True

    wanted = normalize(work_type)
    contract_type = normalize(job.get("contract_type"))
    description = normalize(job.get("description"))
    combined = f"{contract_type} {description}"

    if wanted in {"remote", "work from home"}:
        return "remote" in combined or "work from home" in combined

    # For these types, an empty Adzuna contract_type is not enough
    # evidence to reject the job. Keep it and let the user/AI decide.
    if wanted in {"full-time", "full time"}:
        if not contract_type:
            return True
        return (
            contract_type in {"full-time", "full time", "permanent"}
            or "full-time" in combined
            or "full time" in combined
        )

    if wanted in {"part-time", "part time"}:
        if not contract_type:
            return True
        return (
            contract_type in {"part-time", "part time"}
            or "part-time" in combined
            or "part time" in combined
        )

    if wanted == "contract":
        if not contract_type:
            return True
        return "contract" in combined or "contractor" in combined

    if wanted in {"internship", "intern"}:
        if not contract_type:
            return True
        return "intern" in combined or "internship" in combined

    return True


# ============================================================
# RESUME-AWARE DISCOVERY HELPERS
# ============================================================

RESUME_DISCOVERY_TERMS = {
    "python", "django", "flask", "fastapi", "react", "javascript",
    "typescript", "node", "nodejs", "nextjs", "java", "spring",
    "sql", "postgresql", "mysql", "mongodb", "redis", "aws", "azure",
    "gcp", "docker", "kubernetes", "rest", "api", "drf", "html", "css",
    "git", "github", "celery", "graphql", "microservices", "postgres",
}


def flatten_resume_data(value):
    if isinstance(value, dict):
        return " ".join(flatten_resume_data(v) for v in value.values())
    if isinstance(value, list):
        return " ".join(flatten_resume_data(v) for v in value)
    if value is None:
        return ""
    return str(value)


def extract_resume_discovery_terms(resume, limit=4):
    if not resume:
        return []
    blob = normalize(flatten_resume_data(resume.data or {}))
    found = [term for term in RESUME_DISCOVERY_TERMS if term in blob]
    priority = [
        "python", "django", "fastapi", "flask", "react", "javascript",
        "typescript", "nodejs", "java", "spring", "sql", "postgresql",
        "aws", "docker", "kubernetes", "redis", "celery", "microservices",
    ]
    found.sort(key=lambda x: (priority.index(x) if x in priority else 999, x))
    return found[:limit]


def build_resume_aware_queries(target_roles, resume, max_queries=12):
    """Create several broad-but-relevant Adzuna searches for the active resume."""
    roles = clean_list(target_roles)
    terms = extract_resume_discovery_terms(resume, limit=4)
    queries = []
    seen = set()

    for role in roles:
        role = str(role).strip()
        if not role:
            continue
        candidates = [role] + [f"{role} {term}" for term in terms]
        for query in candidates:
            query = " ".join(query.split())
            key = query.lower()
            if query and key not in seen:
                seen.add(key)
                queries.append(query)
            if len(queries) >= max_queries:
                return queries
    return queries


# ============================================================
# ADZUNA DISCOVERY
# ============================================================

def fetch_adzuna_jobs(
    query,
    target_roles,
    location,
    work_type="",
    results_per_page=20,
):
    """Search Adzuna and return both jobs and diagnostic information."""

    url = "https://api.adzuna.com/v1/api/jobs/in/search/1"

    params = {
        "app_id": settings.ADZUNA_APP_ID,
        "app_key": settings.ADZUNA_APP_KEY,
        "results_per_page": results_per_page,
        "what": query,
        "where": location,
        "content-type": "application/json",
    }

    diagnostic = {
        "query": query,
        "target_roles": target_roles,
        "location": location,
        "status": "unknown",
        "http_status": None,
        "jobs_returned": 0,
        "jobs_after_role_filter": 0,
        "jobs_after_work_type_filter": 0,
        "error": None,
    }

    if not getattr(settings, "ADZUNA_APP_ID", None):
        diagnostic["status"] = "error"
        diagnostic["error"] = "ADZUNA_APP_ID is not configured."
        return {"success": False, "jobs": [], "diagnostic": diagnostic}

    if not getattr(settings, "ADZUNA_APP_KEY", None):
        diagnostic["status"] = "error"
        diagnostic["error"] = "ADZUNA_APP_KEY is not configured."
        return {"success": False, "jobs": [], "diagnostic": diagnostic}

    try:
        response = requests.get(
            url,
            params=params,
            timeout=20,
        )
    except requests.RequestException as exc:
        diagnostic["status"] = "error"
        diagnostic["error"] = str(exc)
        return {"success": False, "jobs": [], "diagnostic": diagnostic}

    diagnostic["http_status"] = response.status_code

    if response.status_code != 200:
        diagnostic["status"] = "error"

        try:
            error_payload = response.json()
            diagnostic["error"] = str(error_payload)[:1000]
        except ValueError:
            diagnostic["error"] = response.text[:1000]

        return {"success": False, "jobs": [], "diagnostic": diagnostic}

    try:
        data = response.json()
    except ValueError:
        diagnostic["status"] = "error"
        diagnostic["error"] = "Adzuna returned invalid JSON."
        return {"success": False, "jobs": [], "diagnostic": diagnostic}

    raw_results = data.get("results", [])
    diagnostic["jobs_returned"] = len(raw_results)

    jobs = []

    for job in raw_results:
        company_data = job.get("company") or {}
        location_data = job.get("location") or {}
        category_data = job.get("category") or {}

        normalized_job = {
            "adzuna_ref": job.get("id"),
            "title": job.get("title") or "",
            "company": company_data.get("display_name", "Unknown"),
            "location": location_data.get("display_name", ""),
            "description": job.get("description") or "",
            "url": job.get("redirect_url") or "",
            "created": job.get("created"),
            "salary_min": job.get("salary_min"),
            "salary_max": job.get("salary_max"),
            "contract_type": job.get("contract_type") or "",
            "category": category_data.get("label", "") or "",
        }

        if not normalized_job["adzuna_ref"]:
            continue

        if not normalized_job["title"]:
            continue

        if not matches_target_role(normalized_job, target_roles):
            continue

        diagnostic["jobs_after_role_filter"] += 1

        if not matches_work_type(normalized_job, work_type):
            continue

        jobs.append(normalized_job)

    diagnostic["jobs_after_work_type_filter"] = len(jobs)
    diagnostic["status"] = "success"

    return {
        "success": True,
        "jobs": jobs,
        "diagnostic": diagnostic,
    }


# ============================================================
# GET /api/agent/
# ============================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def agent_detail(request):
    agent = get_or_create_agent(request.user)
    preference = JobPreference.objects.filter(user=request.user).first()

    if agent.selected_resume_id is None:
        latest_resume = (
            Resume.objects
            .filter(user=request.user)
            .order_by("-updated_at", "-created_at")
            .first()
        )
        if latest_resume:
            agent.selected_resume = latest_resume
            agent.save(update_fields=["selected_resume", "updated_at"])

    recent_run = (
        AgentRun.objects
        .filter(agent=agent)
        .order_by("-started_at")
        .first()
    )

    recent_applications = (
        AgentApplication.objects
        .filter(agent=agent)
        .select_related("job")
        .order_by("-created_at")[:10]
    )

    agent_data = AgentSerializer(agent).data
    agent_data["selected_resume"] = (
        {
            "id": agent.selected_resume.id,
            "title": agent.selected_resume.title,
            "updated_at": agent.selected_resume.updated_at,
        }
        if agent.selected_resume
        else None
    )
    # The user's saved interests are the source of truth for Auto-Apply
    # discovery, so expose the same list to the popup instead of showing a
    # stale legacy Agent target_roles override.
    agent_data["target_roles"] = clean_list(preference.interests) if preference else []
    agent_data["platform_auto_apply_enabled"] = (
        PlatformSettings.get_settings().auto_apply_enabled
    )

    return Response({
        "agent": agent_data,
        "latest_run": (
            AgentRunSerializer(recent_run).data
            if recent_run
            else None
        ),
        "recent_applications": AgentApplicationSerializer(
            recent_applications,
            many=True,
        ).data,
    })


# ============================================================
# PATCH /api/agent/update/
# ============================================================

@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def update_agent(request):
    agent = get_or_create_agent(request.user)

    # selected_resume_id is intentionally handled here rather than through
    # AgentSerializer so the server can enforce ownership of the Resume.
    selected_resume_id = request.data.get("selected_resume_id", None)
    serializer_data = request.data.copy()
    serializer_data.pop("selected_resume_id", None)

    platform_settings = PlatformSettings.get_settings()
    requested_auto_apply = serializer_data.get("auto_apply_enabled", None)
    if requested_auto_apply is True and not platform_settings.auto_apply_enabled:
        return Response(
            {
                "detail": "Auto-Apply is disabled by the JobTrack administrator.",
                "platform_auto_apply_enabled": False,
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    if selected_resume_id is not None:
        try:
            selected_resume = Resume.objects.get(
                id=selected_resume_id,
                user=request.user,
            )
        except (Resume.DoesNotExist, TypeError, ValueError):
            return Response(
                {"detail": "Selected resume was not found for this user."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if agent.selected_resume_id != selected_resume.id:
            # A pending recommendation was evaluated against the old resume.
            # Do not let Auto-Apply submit that stale recommendation with a
            # different resume. The user must run the Agent again.
            # A resume change makes every non-submitted AI decision stale.
            # Keep successfully submitted applications as historical records,
            # but force every other AgentApplication back through discovery +
            # AI matching using the newly selected resume.
            AgentApplication.objects.filter(
                agent=agent,
            ).exclude(
                status="applied",
            ).update(
                status="discovered",
                skip_reason=(
                    "Resume changed. This job must be re-evaluated "
                    "with the newly selected resume."
                ),
                match_analysis=None,
                match_score=0,
                recommendation="",
                selected_resume=selected_resume,
            )

            agent.selected_resume = selected_resume
            agent.save(update_fields=["selected_resume", "updated_at"])

    serializer = AgentSerializer(
        agent,
        data=serializer_data,
        partial=True,
    )
    serializer.is_valid(raise_exception=True)
    serializer.save()

    agent.refresh_from_db()
    agent_data = serializer.data
    agent_data["selected_resume"] = (
        {
            "id": agent.selected_resume.id,
            "title": agent.selected_resume.title,
            "updated_at": agent.selected_resume.updated_at,
        }
        if agent.selected_resume
        else None
    )

    agent_data["platform_auto_apply_enabled"] = (
        PlatformSettings.get_settings().auto_apply_enabled
    )

    return Response({
        "detail": "AI Job Agent settings updated successfully.",
        "agent": agent_data,
    })


# ============================================================
# GET /api/agent/resumes/
# ============================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def agent_resumes(request):
    """Return resumes available for the authenticated user's AI Agent."""
    agent = get_or_create_agent(request.user)

    # Backward compatibility: older Agents did not have a selected resume.
    if agent.selected_resume_id is None:
        latest_resume = (
            Resume.objects
            .filter(user=request.user)
            .order_by("-updated_at", "-created_at")
            .first()
        )
        if latest_resume:
            agent.selected_resume = latest_resume
            agent.save(update_fields=["selected_resume", "updated_at"])

    resumes = (
        Resume.objects
        .filter(user=request.user)
        .order_by("-updated_at", "-created_at")
    )

    return Response({
        "selected_resume_id": agent.selected_resume_id,
        "resumes": [
            {
                "id": resume.id,
                "title": resume.title,
                "original_file_name": resume.original_file_name,
                "created_at": resume.created_at,
                "updated_at": resume.updated_at,
                "selected": resume.id == agent.selected_resume_id,
            }
            for resume in resumes
        ],
    })


# POST /api/agent/run/
# ============================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def run_agent(request):
    user = request.user
    agent = get_or_create_agent(user)

    if not agent.enabled:
        return Response(
            {
                "detail": "AI Job Agent is currently disabled.",
                "agent_enabled": False,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    preference = (
        JobPreference.objects
        .filter(user=user)
        .first()
    )

    if not preference:
        return Response(
            {
                "detail": "Please configure your job preferences first.",
                "onboarding_required": True,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Repair old preference rows when interests already exist.
    if preference.interests and not preference.onboarding_completed:
        preference.onboarding_completed = True
        preference.save(update_fields=["onboarding_completed"])

    if not preference.onboarding_completed:
        return Response(
            {
                "detail": "Please complete job preferences first.",
                "onboarding_required": True,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # --------------------------------------------------------
    # TARGET ROLES
    # --------------------------------------------------------
    # Auto-Apply uses the user's saved JobTrack interests as the primary
    # source of truth. The Agent can still retain legacy target_roles data,
    # but recommendations should not silently drift away from what the user
    # selected in Job Preferences.
    target_roles = clean_list(preference.interests)

    if not target_roles:
        target_roles = clean_list(agent.target_roles)

    if not target_roles:
        return Response(
            {
                "detail": "No target roles are configured for the AI Job Agent.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    target_roles = target_roles[:5]

    # --------------------------------------------------------
    # LOCATIONS
    # --------------------------------------------------------
    # Saved Job Preferences are the single source of truth.
    locations = clean_locations(preference.location)
    if not locations:
        locations = clean_locations(agent.locations)

    # An empty location is valid for Adzuna, but only use it if the
    # user genuinely has no location preference.
    if not locations:
        locations = [""]

    locations = locations[:3]

    work_type = str(
        preference.work_type
        or agent.work_type
        or ""
    ).strip()

    # Keep the Agent record synchronized so the popup displays exactly what
    # the user's saved Job Preferences are using for this run.
    sync_fields = []
    if agent.target_roles != target_roles:
        agent.target_roles = target_roles
        sync_fields.append("target_roles")
    if agent.locations != locations:
        agent.locations = locations
        sync_fields.append("locations")
    if agent.work_type != work_type:
        agent.work_type = work_type
        sync_fields.append("work_type")
    if sync_fields:
        sync_fields.append("updated_at")
        agent.save(update_fields=sync_fields)

    # --------------------------------------------------------
    # ACTIVE RESUME — RESOLVED BEFORE DISCOVERY
    # --------------------------------------------------------
    # This resume drives discovery, AI matching, and Auto-Apply for this run.
    resume = agent.selected_resume
    if resume is not None and resume.user_id != user.id:
        resume = None
        agent.selected_resume = None
        agent.save(update_fields=["selected_resume", "updated_at"])

    if resume is None:
        resume = (
            Resume.objects
            .filter(user=user)
            .order_by("-updated_at", "-created_at")
            .first()
        )
        if resume is not None:
            agent.selected_resume = resume
            agent.save(update_fields=["selected_resume", "updated_at"])

    if resume is None:
        return Response(
            {"detail": "Please select or upload a resume before running JobTrack AI."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    resume_terms = extract_resume_discovery_terms(resume, limit=4)
    discovery_queries = build_resume_aware_queries(
        target_roles, resume, max_queries=12
    )

    # --------------------------------------------------------
    # CREATE RUN
    # --------------------------------------------------------
    agent_run = AgentRun.objects.create(
        agent=agent,
        status="running",
    )

    try:
        all_jobs = []
        search_diagnostics = []

        # ----------------------------------------------------
        # DISCOVERY
        # ----------------------------------------------------
        for query in discovery_queries:
            for location in locations:
                result = fetch_adzuna_jobs(
                    query=query,
                    target_roles=target_roles,
                    location=location,
                    work_type=work_type,
                    results_per_page=20,
                )

                search_diagnostics.append(result["diagnostic"])

                if not result["success"]:
                    continue

                for job in result["jobs"]:
                    job["_agent_query"] = query
                    all_jobs.append(job)

        # ----------------------------------------------------
        # COUNTS
        # ----------------------------------------------------
        jobs_found = len(all_jobs)

        # ----------------------------------------------------
        # DEDUPLICATE
        # ----------------------------------------------------
        unique_jobs = {}

        for job in all_jobs:
            key = job.get("adzuna_ref")

            if not key:
                key = job_key(
                    job.get("title"),
                    job.get("company"),
                    job.get("location"),
                )

            if key not in unique_jobs:
                unique_jobs[key] = job

        unique_jobs_list = list(unique_jobs.values())

        # ----------------------------------------------------
        # PROCESS JOBS
        # ----------------------------------------------------
        created_records = []

        with transaction.atomic():
            for job in unique_jobs_list:
                adzuna_ref = str(job.get("adzuna_ref") or "").strip()
                title = str(job.get("title") or "").strip()
                company = str(job.get("company") or "Unknown").strip()
                location = str(job.get("location") or "").strip()
                application_url = str(job.get("url") or "").strip()
                description = str(job.get("description") or "").strip()
                contract_type = str(job.get("contract_type") or "").strip()
                category = str(job.get("category") or "").strip()
                created_on_source = parse_source_datetime(job.get("created"))
                salary_min = parse_decimal(job.get("salary_min"))
                salary_max = parse_decimal(job.get("salary_max"))

                if not adzuna_ref or not title:
                    continue

                job_listing, _ = JobListing.objects.get_or_create(
                    adzuna_ref=adzuna_ref,
                    defaults={
                        "title": title[:255],
                        "company": company[:255],
                        "location": location[:255],
                        "description": description,
                        "application_url": application_url[:1000],
                        "salary_min": salary_min,
                        "salary_max": salary_max,
                        "contract_type": contract_type[:100],
                        "category": category[:255],
                        "created_on_source": created_on_source,
                    },
                )

                # Refresh the complete cached job from Adzuna.
                # The description and application URL are especially important
                # because the AI Match step uses the job description.
                job_listing.title = title[:255]
                job_listing.company = company[:255]
                job_listing.location = location[:255]
                job_listing.description = description
                job_listing.application_url = application_url[:1000]
                job_listing.salary_min = salary_min
                job_listing.salary_max = salary_max
                job_listing.contract_type = contract_type[:100]
                job_listing.category = category[:255]
                job_listing.created_on_source = created_on_source
                job_listing.save()

                existing_agent_application = (
                    AgentApplication.objects
                    .filter(
                        agent=agent,
                        job=job_listing,
                    )
                    .first()
                )

                # --------------------------------------------------------
                # EXISTING AGENT JOB
                # --------------------------------------------------------
                # AgentApplication is intentionally unique per Agent + Job.
                # Therefore a job found again must REUSE its existing record
                # and attach it to the CURRENT run instead of creating a
                # second record.
                #
                # This is different from the user's Application duplicate
                # protection: seeing a job again does not mean the user has
                # already applied to it.
                if existing_agent_application:
                    previous_reason = (
                        existing_agent_application.skip_reason or ""
                    ).lower()

                    # Never reopen a job that is already successfully applied.
                    # Keep it visible as part of the current discovery run.
                    if existing_agent_application.status == "applied":
                        existing_agent_application.run = agent_run
                        existing_agent_application.application_url = application_url[:1000]
                        existing_agent_application.location = location[:255]
                        existing_agent_application.save(
                            update_fields=[
                                "run",
                                "application_url",
                                "location",
                                "updated_at",
                            ]
                        )
                        created_records.append(existing_agent_application)
                        continue

                    # Jobs blocked by an existing user application or a
                    # previous rejection should remain skipped.
                    if (
                        previous_reason.startswith(
                            "user already has an application"
                        )
                        or previous_reason.startswith(
                            "user previously rejected"
                        )
                    ):
                        existing_agent_application.run = agent_run
                        existing_agent_application.application_url = application_url[:1000]
                        existing_agent_application.location = location[:255]
                        existing_agent_application.save(
                            update_fields=[
                                "run",
                                "application_url",
                                "location",
                                "updated_at",
                            ]
                        )
                        created_records.append(existing_agent_application)
                        continue

                    # Existing records are the mechanism that lets AI analysis
                    # continue in batches. A completed decision for the SAME
                    # selected resume must be preserved; otherwise every run
                    # would spend the same Gemini requests on the same jobs.
                    same_resume = (
                        existing_agent_application.selected_resume_id
                        == resume.id
                    ) if resume is not None else (
                        existing_agent_application.selected_resume_id is None
                    )

                    completed_statuses = {
                        "recommended",
                        "skipped",
                        "applied",
                        "approved",
                        "preparing",
                        "ready_to_apply",
                    }

                    existing_agent_application.run = agent_run
                    existing_agent_application.application_url = application_url[:1000]
                    existing_agent_application.location = location[:255]

                    if (
                        same_resume
                        and existing_agent_application.status in completed_statuses
                        and existing_agent_application.match_analysis is not None
                    ):
                        # Preserve a real previous AI result. It is already
                        # analyzed for this exact resume.
                        pass
                    else:
                        # New resume, failed analysis, or an unfinished record:
                        # make it eligible for the next AI batch.
                        existing_agent_application.status = "discovered"
                        existing_agent_application.skip_reason = (
                            "Queued for AI analysis with the selected resume."
                        )
                        existing_agent_application.match_analysis = None
                        existing_agent_application.match_score = 0
                        existing_agent_application.recommendation = ""
                        existing_agent_application.selected_resume = agent.selected_resume

                    existing_agent_application.save(
                        update_fields=[
                            "run",
                            "status",
                            "skip_reason",
                            "match_analysis",
                            "match_score",
                            "recommendation",
                            "application_url",
                            "location",
                            "selected_resume",
                            "updated_at",
                        ]
                    )
                    created_records.append(existing_agent_application)
                    continue

                # --------------------------------------------
                # EXISTING USER APPLICATION
                # --------------------------------------------
                if (
                    agent.skip_existing_applications
                    and already_applied(user, company, title)
                ):
                    if not existing_agent_application:
                        record = AgentApplication.objects.create(
                            agent=agent,
                            run=agent_run,
                            job=job_listing,
                            company=company[:255],
                            role_title=title[:255],
                            application_url=application_url[:1000],
                            location=location[:255],
                            selected_resume=resume if "resume" in locals() else agent.selected_resume,
                            status="skipped",
                            skip_reason=(
                                "User already has an application "
                                "for this company and role."
                            ),
                        )
                        created_records.append(record)

                    continue

                # --------------------------------------------
                # PREVIOUSLY REJECTED
                # --------------------------------------------
                if (
                    agent.skip_rejected_jobs
                    and previously_rejected(user, company, title)
                ):
                    if not existing_agent_application:
                        record = AgentApplication.objects.create(
                            agent=agent,
                            run=agent_run,
                            job=job_listing,
                            company=company[:255],
                            role_title=title[:255],
                            application_url=application_url[:1000],
                            location=location[:255],
                            selected_resume=agent.selected_resume,
                            status="skipped",
                            skip_reason=(
                                "User previously rejected this job."
                            ),
                        )
                        created_records.append(record)

                    continue

                # --------------------------------------------
                # CREATE DISCOVERY RECORD
                # --------------------------------------------
                record = AgentApplication.objects.create(
                    agent=agent,
                    run=agent_run,
                    job=job_listing,
                    company=company[:255],
                    role_title=title[:255],
                    application_url=application_url[:1000],
                    location=location[:255],
                    selected_resume=agent.selected_resume,
                    status="discovered",
                )

                created_records.append(record)

        created_count = len(created_records)
        successful_searches = sum(
            1
            for item in search_diagnostics
            if item.get("status") == "success"
        )
        failed_searches = sum(
            1
            for item in search_diagnostics
            if item.get("status") == "error"
        )

        # ----------------------------------------------------
        # AI JOB MATCHING CANDIDATE SELECTION
        # ----------------------------------------------------
        # Discovery and actual application limits are intentionally separate.
        # We may discover many jobs, but we should not spend a Gemini request
        # on every discovered job. First rank the locally filtered candidates
        # and send only the strongest candidates to the AI Match service.
        #
        # This is NOT the daily application limit. Auto-Apply still enforces
        # the real submission limit later.
        # ----------------------------------------------------
        try:
            ai_analysis_limit = int(
                getattr(settings, "AGENT_AI_ANALYSIS_LIMIT", 3) or 3
            )
        except (TypeError, ValueError):
            ai_analysis_limit = 3

        ai_analysis_limit = max(1, min(ai_analysis_limit, 50))

        # ----------------------------------------------------
        # RESUME-AWARE LOCAL RANKING
        # ----------------------------------------------------
        # We deliberately do a cheap local pre-match before Gemini. This is
        # important on the Gemini Free tier: Gemini should see only the jobs
        # that already look relevant to BOTH the user's saved interests and
        # the selected resume.
        # ----------------------------------------------------
        ranking_resume = agent.selected_resume
        if ranking_resume is not None and ranking_resume.user_id != user.id:
            ranking_resume = None

        if ranking_resume is None:
            ranking_resume = (
                Resume.objects
                .filter(user=user)
                .order_by("-updated_at", "-created_at")
                .first()
            )

        def resume_text(value):
            # Resume.data is JSON and its exact shape can evolve. Flatten it
            # safely without depending on one particular Resume Builder schema.
            if isinstance(value, dict):
                return " ".join(resume_text(v) for v in value.values())
            if isinstance(value, list):
                return " ".join(resume_text(v) for v in value)
            if value is None:
                return ""
            return str(value)

        resume_blob = normalize(
            resume_text(ranking_resume.data if ranking_resume else "")
        )

        # Common technology/role terms get stronger weight than generic words.
        # This prevents a broad interest such as "Backend" from pushing Java
        # jobs above Python/Django/React jobs when those technologies are in
        # the selected resume.
        tech_terms = {
            "python", "django", "flask", "fastapi", "react", "javascript",
            "typescript", "node", "nodejs", "nextjs", "java", "spring",
            "sql", "postgresql", "mysql", "mongodb", "redis", "aws",
            "azure", "gcp", "docker", "kubernetes", "rest", "api",
            "html", "css", "git", "github", "drf", "django rest framework",
        }

        resume_tech = {term for term in tech_terms if term in resume_blob}

        def tokens(text):
            return {
                token for token in normalize(text)
                .replace("/", " ")
                .replace("-", " ")
                .replace(".", " ")
                .split()
                if len(token) > 2
            }

        def local_candidate_score(record):
            title = normalize(record.role_title)
            description = normalize(record.job.description if record.job else "")
            title_tokens = tokens(title)
            job_text = f"{title} {description}"
            score = 0

            # 1) Saved target-role relevance. Exact phrases are strongest.
            role_hits = 0
            for role in target_roles:
                role_text = normalize(role)
                if not role_text:
                    continue
                role_tokens = tokens(role_text)
                if role_text in title:
                    score += 120
                    role_hits += 1
                    continue
                if role_tokens and role_tokens.issubset(title_tokens):
                    score += 70
                    role_hits += 1
                elif len(role_tokens) == 1 and next(iter(role_tokens)) in title_tokens:
                    score += 45
                    role_hits += 1

            # 2) Resume technology compatibility. Title matches are worth
            # substantially more than description-only matches.
            for tech in resume_tech:
                tech_norm = normalize(tech)
                if tech_norm in title:
                    score += 24
                elif tech_norm in job_text:
                    score += 6

            # 3) Penalize obvious stack mismatch. If the resume is clearly
            # Python/Django/React oriented, a Java-only backend title should
            # not win merely because it contains the broad word "backend".
            primary_stack = resume_tech.intersection({
                "python", "django", "flask", "fastapi", "react", "javascript",
                "typescript", "node", "nodejs",
            })
            java_title = "java" in title_tokens or "spring" in title_tokens
            if java_title and primary_stack and not (
                {"java", "spring"}.intersection(resume_tech)
            ):
                score -= 65

            # 4) Prefer combinations that describe the candidate's actual role
            # family. Broad interests such as Backend should not overpower a
            # concrete Python/Django/React title.
            role_family_groups = [
                {"backend", "python", "django", "flask", "fastapi"},
                {"frontend", "react", "javascript", "typescript", "nextjs"},
                {"full", "stack", "python", "django", "react"},
            ]
            title_lower = title
            for group in role_family_groups:
                present = {token for token in group if token in title_tokens}
                resume_present = {token for token in group if token in resume_tech}
                if len(present) >= 2 and len(resume_present) >= 2:
                    score += 30
                    break

            # 5) Description overlap is useful only as a secondary signal.
            # Gemini remains the final Resume <-> Job compatibility decision.
            for role in target_roles:
                for token in tokens(role):
                    if token in description:
                        score += 2

            # 6) Penalize obvious unrelated role families even when a broad
            # interest such as Backend appears in the title.
            unrelated_title_terms = {
                "qa", "tester", "testing", "support", "sales", "marketing",
                "recruiter", "recruitment", "hr", "human", "finance",
                "accountant", "analyst", "data", "devops",
            }
            technical_resume = bool(primary_stack)
            if technical_resume and title_tokens.intersection(unrelated_title_terms):
                # Do not reject here; simply push these candidates below clear
                # software-engineering matches for the limited AI budget.
                score -= 45

            # 7) If a job has no meaningful overlap with either the saved roles
            # or the selected resume, keep it below stronger candidates.
            if role_hits == 0:
                score -= 30

            return score

        # A retryable AI failure is eligible for a later batch. This prevents
        # an "AI error" record from becoming permanently stuck. We only treat
        # failures created by the AI analysis path as retryable; completed
        # results are never re-analyzed for the same resume.
        eligible_records = [
            record
            for record in created_records
            if (
                record.status == "discovered"
                or (
                    record.status == "failed"
                    and str(record.skip_reason or "").startswith(
                        "AI analysis failed and can be retried:"
                    )
                    and record.selected_resume_id == (
                        ranking_resume.id if ranking_resume else None
                    )
                )
            )
        ]
        eligible_records.sort(
            key=local_candidate_score,
            reverse=True,
        )

        # The analysis limit is the number of successful AI analyses we try to
        # complete in one run, not simply the first N database records. If a
        # candidate has a bad description or Gemini returns a retryable error,
        # we continue to the next candidate so the batch can still be filled.
        # Gemini quota exhaustion is different: stop immediately and leave the
        # remaining candidates pending for a future run.
        ai_candidate_records = eligible_records
        attempted_record_ids = set()
        deferred_records = []

        for record in eligible_records:
            if record.status == "discovered":
                record.skip_reason = (
                    f"Queued for AI analysis. This run fills up to "
                    f"{ai_analysis_limit} completed AI analyses; remaining "
                    "candidates stay pending for future runs."
                )
                record.save(update_fields=["skip_reason", "updated_at"])

        # ----------------------------------------------------
        # AI JOB MATCHING
        # ----------------------------------------------------
        # The daily application limit does NOT restrict discovery or AI
        # analysis. It is enforced only by Auto-Apply execution.
        # The Agent uses the resume explicitly selected by the user.
        # ----------------------------------------------------
        jobs_analyzed = 0
        jobs_matched = 0
        analysis_errors = []

        # ----------------------------------------------------
        # SELECTED RESUME
        # ----------------------------------------------------
        # Use the resume explicitly chosen for the Agent. For existing users
        # created before selected_resume existed, choose the latest resume
        # once and persist it so future runs are deterministic.
        resume = agent.selected_resume

        if resume is None:
            resume = ranking_resume
            if resume is not None:
                agent.selected_resume = resume
                agent.save(update_fields=["selected_resume", "updated_at"])

        if resume is not None and resume.user_id != user.id:
            resume = None
            agent.selected_resume = None
            agent.save(update_fields=["selected_resume", "updated_at"])

        if resume is None:
            resume = (
                Resume.objects
                .filter(user=user)
                .order_by("-updated_at", "-created_at")
                .first()
            )
            if resume is not None:
                agent.selected_resume = resume
                agent.save(update_fields=["selected_resume", "updated_at"])

        if resume is None:
            analysis_errors.append(
                "No resume is available for AI Job Match analysis."
            )

            for record in created_records:
                if record.status == "discovered":
                    record.status = "failed"
                    record.skip_reason = (
                        "AI matching could not start because the user has no resume."
                    )
                    record.save(update_fields=["status", "skip_reason", "updated_at"])
        else:
            completed_ai_in_batch = 0

            for record in ai_candidate_records:
                if completed_ai_in_batch >= ai_analysis_limit:
                    deferred_records.append(record)
                    continue

                if record.id in attempted_record_ids:
                    continue

                if record.status not in {"discovered", "failed"}:
                    continue

                attempted_record_ids.add(record.id)

                description = str(
                    record.job.description if record.job else ""
                ).strip()

                # A missing/very short Adzuna description is not an AI failure.
                # Mark it as a deterministic data-quality skip and continue to
                # the next candidate in the batch.
                if len(description) < 80:
                    record.status = "skipped"
                    record.selected_resume = resume
                    record.match_analysis = None
                    record.match_score = 0
                    record.recommendation = ""
                    record.skip_reason = (
                        "Insufficient job description for reliable AI analysis."
                    )
                    record.save(
                        update_fields=[
                            "status",
                            "selected_resume",
                            "match_analysis",
                            "match_score",
                            "recommendation",
                            "skip_reason",
                            "updated_at",
                        ]
                    )
                    continue

                record.status = "analyzing"
                record.selected_resume = resume
                record.save(update_fields=["status", "selected_resume", "updated_at"])

                try:
                    analysis = analyze_job_match(
                        user=user,
                        resume_id=resume.id,
                        job_title=record.role_title,
                        company=record.company,
                        job_description=description,
                        job_url=record.application_url,
                        location=record.location,
                    )

                    record.match_analysis = analysis
                    record.match_score = analysis.overall_score
                    record.recommendation = analysis.recommendation
                    jobs_analyzed += 1
                    completed_ai_in_batch += 1

                    if analysis.overall_score >= agent.minimum_match_score:
                        record.status = "recommended"
                        jobs_matched += 1
                        record.skip_reason = ""
                    else:
                        record.status = "skipped"
                        record.skip_reason = (
                            f"AI Match score {analysis.overall_score}% is below "
                            f"the agent minimum of {agent.minimum_match_score}%."
                        )

                    record.save(
                        update_fields=[
                            "status",
                            "selected_resume",
                            "match_analysis",
                            "match_score",
                            "recommendation",
                            "skip_reason",
                            "updated_at",
                        ]
                    )

                except Exception as exc:
                    error_text = str(exc)[:1000]
                    analysis_errors.append({
                        "agent_application_id": record.id,
                        "job_title": record.role_title,
                        "error": error_text,
                    })

                    quota_text = error_text.lower()
                    quota_exhausted = any(
                        marker in quota_text
                        for marker in (
                            "resource_exhausted",
                            "generate_requests_per_day",
                            "free_tier",
                            "quota exceeded",
                            "exceeded your current quota",
                        )
                    )

                    if quota_exhausted:
                        # Quota is a temporary execution constraint, not a job
                        # decision. Keep this candidate pending so a future run
                        # can analyze it. Do the same for the remaining batch.
                        record.status = "discovered"
                        record.skip_reason = (
                            "AI pending: Gemini project quota is exhausted. "
                            "This candidate will be retried on a future run."
                        )[:5000]
                        record.match_analysis = None
                        record.match_score = 0
                        record.recommendation = ""
                        record.save(
                            update_fields=[
                                "status",
                                "selected_resume",
                                "match_analysis",
                                "match_score",
                                "recommendation",
                                "skip_reason",
                                "updated_at",
                            ]
                        )

                        remaining_records = [
                            candidate
                            for candidate in ai_candidate_records
                            if candidate.id != record.id
                            and candidate.id not in attempted_record_ids
                            and candidate.status in {"discovered", "failed"}
                        ]
                        for remaining in remaining_records:
                            remaining.status = "discovered"
                            remaining.skip_reason = (
                                "AI pending: Gemini project quota is exhausted. "
                                "This candidate will be retried on a future run."
                            )
                            remaining.save(
                                update_fields=["status", "skip_reason", "updated_at"]
                            )
                        break

                    # Non-quota failures are real AI errors, but they remain
                    # retryable on a later Agent run. Do not convert them into
                    # a 0% match or a rejection.
                    record.status = "failed"
                    record.skip_reason = (
                        f"AI analysis failed and can be retried: {error_text}"
                    )[:5000]
                    record.match_analysis = None
                    record.match_score = 0
                    record.recommendation = ""
                    record.save(
                        update_fields=[
                            "status",
                            "selected_resume",
                            "match_analysis",
                            "match_score",
                            "recommendation",
                            "skip_reason",
                            "updated_at",
                        ]
                    )
                    # Do not consume the whole batch because one job failed.
                    # The next eligible candidate gets an AI attempt.
                    continue

            # Candidates left after the batch has been filled remain pending.
            # They are deliberately not marked skipped because no AI decision
            # has been made for them yet.
            for record in deferred_records:
                if record.status in {"discovered", "failed"}:
                    record.status = "discovered"
                    record.skip_reason = (
                        f"AI pending: deferred after {ai_analysis_limit} "
                        "completed AI analyses in this run. It will be retried "
                        "on a future run."
                    )
                    record.save(
                        update_fields=["status", "skip_reason", "updated_at"]
                    )

        # ----------------------------------------------------
        # SAVE RUN STATISTICS
        # ----------------------------------------------------
        agent_run.jobs_found = jobs_found
        agent_run.jobs_analyzed = jobs_analyzed
        agent_run.jobs_matched = jobs_matched
        agent_run.applications_created = created_count
        agent_run.status = "completed"
        agent_run.completed_at = timezone.now()

        agent_run.execution_summary = {
            "target_roles": target_roles,
            "locations": locations,
            "work_type": work_type,
            "resume_id": resume.id if resume else None,
            "resume_title": resume.title if resume else None,
            "resume_discovery_terms": resume_terms,
            "discovery_queries": discovery_queries,
            "minimum_match_score": agent.minimum_match_score,
            "search_count": len(search_diagnostics),
            "successful_searches": successful_searches,
            "failed_searches": failed_searches,
            "unique_jobs": len(unique_jobs_list),
            "agent_records_created": created_count,
            "jobs_analyzed": jobs_analyzed,
            "jobs_matched": jobs_matched,
            "ai_analysis_limit": ai_analysis_limit,
            "ai_candidates_selected": len(attempted_record_ids),
            "ai_batch_completed": completed_ai_in_batch if resume else 0,
            "ai_candidates_deferred": len(deferred_records),
            "ai_batch_size": ai_analysis_limit,
            "analysis_errors": analysis_errors,
            "batch_behavior": (
                "Completed AI results are preserved for the selected resume. "
                "Unanalyzed candidates remain pending for future runs."
            ),
            "daily_limit": agent.daily_application_limit,
            "auto_apply_enabled": agent.auto_apply_enabled,
            "searches": search_diagnostics,
        }

        agent_run.save()

        # ----------------------------------------------------
        # RETURN RESULTS
        # ----------------------------------------------------
        result_records = (
            AgentApplication.objects
            .filter(run=agent_run)
            .select_related("job")
            .order_by("-created_at")
        )

        agent_data = AgentSerializer(agent).data
        agent_data["selected_resume"] = (
            {
                "id": agent.selected_resume.id,
                "title": agent.selected_resume.title,
                "updated_at": agent.selected_resume.updated_at,
            }
            if agent.selected_resume
            else None
        )
        agent_data["target_roles"] = target_roles

        return Response(
            {
                "detail": "AI Job Agent completed the discovery run.",
                "agent": agent_data,
                "run": AgentRunSerializer(agent_run).data,
                "jobs": AgentApplicationSerializer(
                    result_records,
                    many=True,
                ).data,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as exc:
        agent_run.status = "failed"
        agent_run.completed_at = timezone.now()
        agent_run.error_message = str(exc)[:5000]
        agent_run.save(
            update_fields=[
                "status",
                "completed_at",
                "error_message",
            ]
        )

        return Response(
            {
                "detail": "The AI Job Agent could not complete this run.",
                "error": str(exc),
                "run_id": agent_run.id,
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# ============================================================
# GET /api/agent/runs/
# ============================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def agent_runs(request):
    agent = get_or_create_agent(request.user)

    runs = (
        AgentRun.objects
        .filter(agent=agent)
        .order_by("-started_at")[:20]
    )

    return Response({
        "count": runs.count(),
        "runs": AgentRunSerializer(runs, many=True).data,
    })


# ============================================================
# GET /api/agent/applications/
# ============================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def agent_applications(request):
    agent = get_or_create_agent(request.user)

    show_all = str(request.query_params.get("all", "")).lower() in {
        "1",
        "true",
        "yes",
    }

    latest_run = (
        AgentRun.objects
        .filter(agent=agent)
        .order_by("-started_at")
        .first()
    )

    records_query = AgentApplication.objects.filter(agent=agent)

    if latest_run and not show_all:
        # The popup's application queue represents the CURRENT Agent run,
        # not every historical AgentApplication ever created.
        records_query = records_query.filter(run=latest_run)

    records = (
        records_query
        .select_related(
            "job",
            "application",
            "match_analysis",
            "selected_resume",
        )
        .order_by("-created_at")
    )

    return Response({
        "count": records.count(),
        "latest_run_id": latest_run.id if latest_run else None,
        "showing": "all_history" if show_all else "latest_run",
        "applications": AgentApplicationSerializer(
            records,
            many=True,
        ).data,
    })


# ============================================================
# POST /api/agent/applications/<id>/execute/
# ============================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def execute_agent_application(request, application_id):
    """Execute one qualifying AgentApplication with the browser executor."""
    from .job_application_runner import execute_agent_application as execute_one

    record = (
        AgentApplication.objects
        .filter(id=application_id, agent__user=request.user)
        .first()
    )

    if record is None:
        return Response(
            {"detail": "Agent application not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    platform_settings = PlatformSettings.get_settings()
    if not platform_settings.auto_apply_enabled:
        return Response(
            {
                "detail": "Auto-Apply is disabled by the JobTrack administrator.",
                "platform_auto_apply_enabled": False,
                "status": record.status,
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    if not record.agent.auto_apply_enabled:
        return Response(
            {"detail": "Auto-Apply is disabled.", "status": record.status},
            status=status.HTTP_400_BAD_REQUEST,
        )

    result = execute_one(record.id)
    refreshed = AgentApplication.objects.get(id=record.id)

    return Response(
        {
            "detail": result.get("message", "Application execution completed."),
            "result": result,
            "application": AgentApplicationSerializer(refreshed).data,
        },
        status=status.HTTP_200_OK if result.get("success") else status.HTTP_409_CONFLICT,
    )


# ============================================================
# POST /api/agent/auto-apply/
# ============================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def auto_apply_agent(request):
    """Execute qualifying jobs up to the configured daily limit."""
    from .job_application_runner import execute_agent_application as execute_one

    agent = get_or_create_agent(request.user)
    platform_settings = PlatformSettings.get_settings()

    if not platform_settings.auto_apply_enabled:
        return Response(
            {
                "detail": "Auto-Apply is disabled by the JobTrack administrator.",
                "platform_auto_apply_enabled": False,
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    if not agent.enabled:
        return Response(
            {"detail": "AI Job Agent is disabled."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not agent.auto_apply_enabled:
        return Response(
            {"detail": "Auto-Apply is disabled."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    today = timezone.localdate()
    start_of_day = timezone.make_aware(datetime.combine(today, time.min))
    end_of_day = timezone.make_aware(
        datetime.combine(today + timedelta(days=1), time.min)
    )

    # Daily limit counts REAL submissions made today, not when the
    # AgentApplication record happened to be discovered.
    applied_today = Application.objects.filter(
        user=request.user,
        status="applied",
        source="JobTrack AI Auto-Apply",
        created_at__gte=start_of_day,
        created_at__lt=end_of_day,
    ).count()

    remaining = max(0, agent.daily_application_limit - applied_today)

    candidates = (
        AgentApplication.objects
        .filter(
            agent=agent,
            status__in=["recommended", "ready_to_apply"],
            match_score__gte=agent.minimum_match_score,
            application__isnull=True,
        )
        .order_by("-match_score", "created_at")
    ) if remaining else AgentApplication.objects.none()

    results = []
    applied_in_this_call = 0

    # Do not slice to `remaining` before execution. A CAPTCHA, OTP, missing
    # URL, or unsupported form does NOT consume the daily application limit.
    for record in candidates.iterator():
        if applied_in_this_call >= remaining:
            break

        result = execute_one(record.id)
        results.append({"agent_application_id": record.id, **result})
        if result.get("status") == "applied":
            applied_in_this_call += 1

    applied_after = Application.objects.filter(
        user=request.user,
        status="applied",
        source="JobTrack AI Auto-Apply",
        created_at__gte=start_of_day,
        created_at__lt=end_of_day,
    ).count()

    return Response({
        "detail": "Auto-Apply execution cycle completed.",
        "applied_today": applied_after,
        "daily_limit": agent.daily_application_limit,
        "remaining": max(0, agent.daily_application_limit - applied_after),
        "results": results,
    })
