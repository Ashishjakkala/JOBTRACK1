import base64

import html

import re
import time

from datetime import datetime, timezone as dt_timezone

from email.utils import parseaddr

from celery import shared_task

from django.conf import settings

from google.oauth2.credentials import Credentials

from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

from .models import (

    GoogleCredential,

    Application,

    Touchpoint,

    RejectionHistory,

)

# ============================================================

# EMAIL CLASSIFICATION RULES

# ============================================================

#

# Important:

# Do NOT classify a mail only because it contains words such as

# "offer", "unfortunately", or "assessment". Promotional/news

# emails can contain those words too.

#

# Classification uses employment context + stronger phrases.

# ============================================================

REJECTION_PHRASES = [

    "not moving forward",

    "regret to inform",

    "not selected",

    "rejection",

    "we will not be moving forward",

    "decided not to proceed",

    "application was unsuccessful",

    "application is unsuccessful",

    "not successful",

    "we have decided to move forward with other candidates",

    "we decided to move forward with other candidates",

    "move forward with other candidates",

    "position has been filled",

    "position is no longer available",

    "we are not moving forward",

    "will not be moving forward with your application",

    "your application was not selected",

    "your application has not been selected",

    "unable to move forward with your application",

    "we're moving forward with other candidates",

    "we are moving forward with other candidates",

    "we've decided to move forward with other candidates",

]

OFFER_PHRASES = [

    "offer of employment",

    "pleased to offer you",

    "pleased to offer you the position",

    "job offer",

    "extend an offer to you",

    "extend an offer",

    "offer letter",

    "employment offer",

    "formal offer",

    "letter of offer",

    "congratulations on your offer",

    "we are delighted to offer you",

    "we're delighted to offer you",

    "we are pleased to offer you",

    "we're pleased to offer you",

]

INTERVIEW_PHRASES = [

    "interview invitation",

    "schedule an interview",

    "scheduled interview",

    "interview confirmation",

    "interview has been scheduled",

    "technical interview",

    "final interview",

    "phone interview",

    "video interview",

    "virtual interview",

    "onsite interview",

    "on-site interview",

    "next round",

    "next stage",

    "move to the next round",

    "moving to the next round",

    "move forward to the next round",

    "technical round",

    "screening call",

    "recruiter call",

    "interview call",

    "coding interview",

    "invite you to interview",

    "invite you for an interview",

    "invited to interview",

    "interview slot",

    "interview time",

    "interview date",

    "schedule your interview",

    "book your interview",

]

ASSESSMENT_PHRASES = [

    "online assessment",

    "coding assessment",

    "technical assessment",

    "assessment invitation",

    "assessment link",

    "take-home assignment",

    "take home assignment",

    "coding test",

    "technical test",

    "online test",

    "coding challenge",

    "technical challenge",

    "hackerrank assessment",

    "assessment platform",

    "complete the assessment",

    "take the assessment",

    "submit the assessment",

]

APPLICATION_PHRASES = [

    "application received",

    "thank you for applying",

    "thanks for applying",

    "thank you for your application",

    "thanks for your application",

    "we have received your application",

    "your application has been received",

    "application confirmation",

    "successfully applied",

    "your application to",

    "application submitted",

    "we received your application",

    "we've received your application",

    "we have successfully received your application",

    "application has been submitted",

    "application was submitted",

    "thank you for your interest in",

]

EMPLOYMENT_CONTEXT = [

    "application",

    "applied",

    "applying",

    "candidate",

    "candidacy",

    "interview",

    "recruiter",

    "recruitment",

    "hiring",

    "hiring process",

    "job",

    "jobs",

    "position",

    "role",

    "employment",

    "career",

    "assessment",

    "technical round",

    "screening",

    "company",

    "vacancy",

    "vacancies",

    "talent acquisition",

    "talent team",

    "human resources",

    "hr team",

]

# Phrases that strongly indicate an action is expected from the

# candidate. These are used only when employment context is present.

ACTION_REQUIRED_PHRASES = [

    "action required",

    "action needed",

    "please complete",

    "please submit",

    "please confirm",

    "please schedule",

    "please select a time",

    "please choose a time",

    "complete your application",

    "complete the application",

    "finish your application",

    "finish the application",

    "complete the assessment",

    "take the assessment",

    "submit your assessment",

    "submit the assignment",

    "click the link to complete",

    "click here to complete",

    "respond by",

    "reply by",

    "deadline",

]

# These phrases are useful for distinguishing a genuine hiring

# communication from newsletters, marketing emails, or generic offers.

STRONG_APPLICATION_CONTEXT = [

    "application",

    "candidate",

    "position",

    "role",

    "interview",

    "assessment",

    "recruiter",

    "hiring",

    "job",

    "employment",

    "careers",

    "talent acquisition",

]

def _normalize_text(value):

    """

    Normalize email text before classification.

    Gmail snippets/bodies can contain HTML entities and markup.

    Repeated entity decoding handles values such as &amp;nbsp;.

    """

    if not value:

        return ""

    value = str(value)

    previous = None

    while value != previous:

        previous = value

        value = html.unescape(value)

    value = re.sub(

        r"<script\b[^>]*>.*?</script>",

        " ",

        value,

        flags=re.IGNORECASE | re.DOTALL,

    )

    value = re.sub(

        r"<style\b[^>]*>.*?</style>",

        " ",

        value,

        flags=re.IGNORECASE | re.DOTALL,

    )

    value = re.sub(

        r"<[^>]+>",

        " ",

        value,

    )

    value = value.replace("\u00a0", " ")

    value = re.sub(

        r"\s+",

        " ",

        value,

    )

    return value.strip().lower()

def _contains_any(text, phrases):

    return any(

        phrase in text

        for phrase in phrases

    )

def _has_employment_context(text):

    return _contains_any(

        text,

        EMPLOYMENT_CONTEXT,

    )

def _has_strong_application_context(text):

    return _contains_any(

        text,

        STRONG_APPLICATION_CONTEXT,

    )

def detect_email_action(subject, snippet, body=""):

    """

    Detect whether the email asks the candidate to do something.

    Returns:

        "action_required" when a clear candidate action is present.

        None otherwise.

    This does NOT change the database status because the existing

    Touchpoint model stores only classified_status.

    """

    full_text = " ".join(

        part

        for part in (

            _normalize_text(subject),

            _normalize_text(snippet),

            _normalize_text(body),

        )

        if part

    )

    if not full_text:

        return None

    if (

        _has_employment_context(full_text)

        and _contains_any(

            full_text,

            ACTION_REQUIRED_PHRASES,

        )

    ):

        return "action_required"

    return None

def classify_email(subject, snippet, body=""):

    """

    Classify an email into the existing tracker statuses.

    Returns:

        rejected

        offer

        interview_scheduled

        applied

        None

    The classifier is intentionally conservative:

    generic words such as "offer", "unfortunately", "assessment",

    or "interview" are not sufficient on their own.

    """

    normalized_subject = _normalize_text(

        subject

    )

    normalized_snippet = _normalize_text(

        snippet

    )

    normalized_body = _normalize_text(

        body

    )

    subject_text = normalized_subject

    full_text = " ".join(

        part

        for part in (

            normalized_subject,

            normalized_snippet,

            normalized_body,

        )

        if part

    )

    if not full_text:

        return None

    employment_context = _has_employment_context(

        full_text

    )

    strong_application_context = (

        _has_strong_application_context(

            full_text

        )

    )

    # ========================================================

    # 1. REJECTION

    # ========================================================

    #

    # Rejection must win over weaker positive wording.

    # Example:

    # "Thank you for applying. Unfortunately, we are not moving

    # forward with your application."

    # ========================================================

    if (

        _contains_any(

            full_text,

            REJECTION_PHRASES,

        )

        and employment_context

    ):

        return "rejected"

    # "Unfortunately" by itself is NOT a rejection.

    if (

        "unfortunately" in full_text

        and strong_application_context

        and _contains_any(

            full_text,

            [

                "application",

                "candidate",

                "candidacy",

                "position",

                "role",

                "interview",

                "hiring",

                "job",

            ],

        )

    ):

        return "rejected"

    # ========================================================

    # 2. OFFER

    # ========================================================

    if _contains_any(

        full_text,

        OFFER_PHRASES,

    ):

        return "offer"

    if (

        employment_context

        and _contains_any(

            full_text,

            [

                "offer you the",

                "offer you a position",

                "offer you this position",

                "offer you the position",

                "employment opportunity",

            ],

        )

        and _contains_any(

            full_text,

            [

                "position",

                "role",

                "job",

                "employment",

                "candidate",

            ],

        )

    ):

        return "offer"

    # ========================================================

    # 3. INTERVIEW

    # ========================================================

    if (

        _contains_any(

            full_text,

            INTERVIEW_PHRASES,

        )

        and employment_context

    ):

        return "interview_scheduled"

    # ========================================================

    # 4. ASSESSMENT

    # ========================================================

    #

    # Your existing model has no separate "assessment" status.

    # Therefore assessments continue to use interview_scheduled,

    # which is the closest existing workflow state.

    # ========================================================

    if (

        _contains_any(

            full_text,

            ASSESSMENT_PHRASES,

        )

        and employment_context

    ):

        return "interview_scheduled"

    if (

        "assessment" in full_text

        and employment_context

        and _contains_any(

            full_text,

            [

                "complete the assessment",

                "take the assessment",

                "assessment link",

                "assessment invitation",

                "technical assessment",

                "online assessment",

                "coding assessment",

                "submit the assessment",

            ],

        )

    ):

        return "interview_scheduled"

    # ========================================================

    # 5. APPLICATION RECEIVED

    # ========================================================

    if _contains_any(

        full_text,

        APPLICATION_PHRASES,

    ):

        return "applied"

    if (

        "application" in subject_text

        and _contains_any(

            full_text,

            [

                "received",

                "submitted",

                "successfully",

                "thank you",

                "thanks",

                "confirmation",

                "completed",

            ],

        )

    ):

        return "applied"

    return None

# ============================================================

# EXTRACT COMPANY FROM EMAIL

# ============================================================

def extract_company_from_sender(sender_header):

    """

    Extract a sensible company name from a From header.

    Examples:

        jobs\@amazon.jobs      -> Amazon

        recruiter\@acme.com    -> Acme

        no-reply\@propeers.in  -> Propeers

    Display names are used only when they look like company

    names; otherwise the domain is used.

    """

    display_name, sender_email = parseaddr(sender_header or "")

    sender_email = sender_email.strip().lower()

    if "@" not in sender_email:

        cleaned_display = re.sub(

            r"\b(no[- ]?reply|noreply|jobs?|careers?|recruiting|recruitment)\b",

            "",

            display_name or "",

            flags=re.IGNORECASE,

        ).strip(" -|,")

        return cleaned_display or "Unknown"

    domain = sender_email.split("@", 1)[1].split(":", 1)[0].strip(".")

    # Remove common mail subdomains first.

    domain = re.sub(

        r"^(mail|email|emails|careers|career|jobs|job|recruiting|recruitment|hr|talent)**\\.**",

        "",

        domain,

        flags=re.IGNORECASE,

    )

    parts = [part for part in domain.split(".") if part]

    if len(parts) < 2:

        return parts[0].capitalize() if parts else "Unknown"

    # Common two-part country-code suffixes.

    two_part_suffixes = {

        "co.in",

        "co.uk",

        "co.jp",

        "co.nz",

        "co.au",

        "com.au",

        "com.sg",

        "com.my",

        "com.br",

        "co.za",

    }

    last_two = ".".join(parts[-2:])

    if last_two in two_part_suffixes and len(parts) >= 3:

        company = parts[-3]

    else:

        company = parts[-2]

    company = re.sub(r"[-_]+", " ", company).strip()

    if not company:

        return "Unknown"

    return company.capitalize()

# ============================================================

# EXTRACT ROLE / POSITION FROM EMAIL

# ============================================================

UNKNOWN_ROLE_VALUES = {

    "",

    "unknown",

    "unknown role",

    "n/a",

    "na",

    "not specified",

    "unspecified",

}

def _clean_extracted_role(value):

    """

    Clean a role extracted from an email subject/body.

    The extractor is intentionally conservative. If a sentence is too

    broad to represent a job title, it returns an empty string instead

    of inventing a role.

    """

    if not value:

        return ""

    value = html.unescape(str(value))

    value = re.sub(r"<[^>]+>", " ", value)

    value = re.sub(r"\s+", " ", value).strip(" \t\r\n-:|,.;")

    value = re.sub(

        r"^(the\s+)?(?:position|role|job)\s+(?:of\s+)?",

        "",

        value,

        flags=re.IGNORECASE,

    )

    value = re.split(

        r"\s+(?:at|with|from)\s+(?:the\s+)?(?:company\s+)?"

        r"[A-Z][A-Za-z0-9&.'_-]\*(?:\s+[A-Z][A-Za-z0-9&.'_-]\*){0,4}"

        r"\s\*$",

        value,

        maxsplit=1,

        flags=re.IGNORECASE,

    )[0].strip(" -:|,.;")

    value = re.split(

        r"\s+(?:and|but|because|which|that|where|we|you|your)\s+",

        value,

        maxsplit=1,

        flags=re.IGNORECASE,

    )[0].strip(" -:|,.;")

    if len(value) > 150:

        return ""

    if len(value.split()) > 14:

        return ""

    lower_value = value.lower()

    rejected_role_phrases = (

        "thank you for applying",

        "thank you for your application",

        "your application",

        "application received",

        "application confirmation",

        "requesting regarding",

        "special offer",

        "exclusive offer",

        "limited time offer",

        "offer expires",

        "save ",

        "discount",

    )

    if any(phrase in lower_value for phrase in rejected_role_phrases):

        return ""

    return value

def _prepare_role_text(value):

    """

    Prepare text for role extraction while preserving capitalization.

    """

    if not value:

        return ""

    value = html.unescape(str(value))

    value = re.sub(

        r"<script\b[^>]*>.*?</script>",

        " ",

        value,

        flags=re.IGNORECASE | re.DOTALL,

    )

    value = re.sub(

        r"<style\b[^>]*>.*?</style>",

        " ",

        value,

        flags=re.IGNORECASE | re.DOTALL,

    )

    value = re.sub(r"<[^>]+>", " ", value)

    value = re.sub(r"\s+", " ", value)

    return value.strip()

def extract_role_from_email(subject, snippet="", body=""):

    """

    Extract the job title / internship / role from an email.

    The subject is checked first because it normally contains the

    shortest and most useful job-title signal. The body is used as

    a fallback when the subject is generic.

    Returns:

        A cleaned role title, or "" when no reliable role can be found.

    """

    subject_text = _prepare_role_text(subject)

    snippet_text = _prepare_role_text(snippet)

    body_text = _prepare_role_text(body)

    texts = [

        ("subject", subject_text),

        ("body", " ".join(

            part for part in (snippet_text, body_text) if part

        )),

    ]

    patterns = [

        r"thank\s+you\s+for\s+applying\s+(?:to|for)\s+(?:the\s+)?(.+?)(?=\s+(?:at|with|from)\s+|$)",

        r"thanks?\s+for\s+applying\s+(?:to|for)\s+(?:the\s+)?(.+?)(?=\s+(?:at|with|from)\s+|$)",

        r"your\s+application\s+(?:for|to)\s+(?:the\s+)?(.+?)(?=\s+(?:at|with|from)\s+|$)",

        r"application\s+(?:for|to)\s+(?:the\s+)?(.+?)(?=\s+(?:at|with|from)\s+|$)",

        r"(?:received|reviewed)\s+your\s+application\s+(?:for|to)\s+(?:the\s+)?(.+?)(?=\s+(?:at|with|from)\s+|$)",

        r"(?:interview|assessment)\s+(?:for|for the role of|for the position of|regarding)\s+(.+?)(?=\s+(?:at|with|from)\s+|$)",

        r"(?:interview(?:\s+invitation)?|assessment)\s*[:\-]\s*(?:the\s+)?(.+)$",

        r"(?:job\s+)?offer\s+(?:for|for the role of|for the position of)\s+(.+?)(?=\s+(?:at|with|from)\s+|$)",

        r"(?:position|role|job)\s*[:\-]\s*(.+)$",

        r"application(?:\s+received)?\s*[:\-]\s*(.+)$",

        r"(.+?)\s+(?:position|role)\b(?:\s+(?:at|with|from)\s+.*)?$",

    ]

    for _, text in texts:

        if not text:

            continue

        for pattern in patterns:

            match = re.search(

                pattern,

                text,

                flags=re.IGNORECASE,

            )

            if not match:

                continue

            candidate = _clean_extracted_role(

                match.group(1)

            )

            if candidate:

                return candidate

    combined = " ".join(

        part for part in (subject_text, snippet_text, body_text)

        if part

    )

    fallback_patterns = [

        r"(?:position|role)\s+of\s+(.+?)(?=\s+(?:at|with|from)\s+|[.,;]|$)",

        r"(?:position|role)\s*[:\-]\s*(.+?)(?=[.,;]|$)",

        r"(?:applied|applying)\s+(?:for|to)\s+(?:the\s+)?(.+?)(?=\s+(?:at|with|from)\s+|[.,;]|$)",

        r"(?:selected|shortlisted)\s+for\s+(?:the\s+)?(.+?)(?=\s+(?:at|with|from)\s+|[.,;]|$)",

    ]

    for pattern in fallback_patterns:

        match = re.search(

            pattern,

            combined,

            flags=re.IGNORECASE,

        )

        if match:

            candidate = _clean_extracted_role(

                match.group(1)

            )

            if candidate:

                return candidate

    return ""

# ============================================================

# GET EMAIL HEADER

# ============================================================

def get_header(headers, name):

    for header in headers:

        if header.get("name", "").lower() == name.lower():

            return header.get("value", "")

    return ""

# ============================================================

# EXTRACT TEXT FROM GMAIL PAYLOAD

# ============================================================

def _decode_gmail_body(data):

    """

    Decode Gmail's URL-safe base64 body format.

    """

    if not data:

        return ""

    try:

        padding = "=" * (-len(data) % 4)

        decoded = base64.urlsafe_b64decode(

            (data + padding).encode("utf-8")

        )

        return decoded.decode(

            "utf-8",

            errors="replace",

        )

    except Exception:

        return ""

def extract_text_from_payload(payload):

    """

    Recursively extract text/plain and text/html content from

    Gmail's multipart payload.

    This is important because Gmail's snippet alone is often too

    short to identify an interview, assessment, rejection, etc.

    """

    if not payload:

        return ""

    collected = []

    mime_type = payload.get("mimeType", "")

    body = payload.get("body", {}) or {}

    if body.get("data"):

        decoded = _decode_gmail_body(

            body.get("data")

        )

        if decoded:

            if mime_type == "text/plain":

                collected.append(decoded)

            elif mime_type == "text/html":

                # Keep HTML too; _normalize_text will strip tags.

                collected.append(decoded)

    for part in payload.get("parts", []) or []:

        child_text = extract_text_from_payload(part)

        if child_text:

            collected.append(child_text)

    return "\n".join(collected)

# ============================================================

# STATUS PRIORITY

# ============================================================

#

# Higher number = further in hiring process.

# ============================================================

STATUS_PRIORITY = {

    "interested": 1,

    "applied": 2,

    "interview_scheduled": 3,

    "offer": 4,

}

# ============================================================

# GMAIL SEARCH

# ============================================================

GMAIL_SEARCH_QUERY = (

    "{"

    "subject:application "

    "subject:interview "

    "subject:assessment "

    "subject:offer "

    "subject:rejected "

    "subject:unfortunately "

    "subject:candidate "

    "subject:hiring "

    "subject:recruiter "

    "\"thank you for applying\" "

    "\"thanks for applying\" "

    "\"thank you for your application\" "

    "\"we have received your application\" "

    "\"application received\" "

    "\"your application\" "

    "\"next round\" "

    "\"next stage\" "

    "\"moving forward\" "

    "\"not moving forward\" "

    "\"job offer\" "

    "\"offer letter\" "

    "\"offer of employment\" "

    "\"interview invitation\" "

    "\"schedule an interview\" "

    "\"technical interview\" "

    "\"screening call\" "

    "\"coding assessment\" "

    "\"online assessment\" "

    "\"position has been filled\" "

    "\"not selected\""

    "}"

)

# ============================================================

# GET RELEVANT GMAIL MESSAGES

# ============================================================

# ============================================================
# GMAIL API QUOTA / RATE-LIMIT PROTECTION
# ============================================================

GMAIL_RETRY_DELAYS = (2, 5)
GMAIL_MAX_RETRIES = 2

class GmailQuotaExceeded(Exception):
    """Gmail quota/rate limiting prevents safe continuation."""

def _gmail_error_reason(error):
    if not isinstance(error, HttpError):
        return ""
    try:
        for detail in (error.error_details or []):
            if isinstance(detail, dict) and detail.get("reason"):
                return str(detail["reason"])
    except Exception:
        pass
    return ""

def _is_gmail_quota_error(error):
    if not isinstance(error, HttpError):
        return False
    status = getattr(error.resp, "status", None)
    reason = _gmail_error_reason(error).lower()
    return (
        status == 429
        or (
            status == 403
            and reason in {
                "ratelimitexceeded",
                "quotaexceeded",
                "userratelimitexceeded",
            }
        )
    )

def _is_gmail_transient_error(error):
    if not isinstance(error, HttpError):
        return False
    return getattr(error.resp, "status", None) in (500, 502, 503, 504)

def _is_failed_precondition(error):
    if not isinstance(error, HttpError):
        return False
    return (
        getattr(error.resp, "status", None) == 400
        and _gmail_error_reason(error).lower() == "failedprecondition"
    )

def execute_gmail_request(request, label):
    """
    Execute one Gmail API request safely.

    Quota/rate-limit errors get only two short retries. If the limit
    remains, the current sync stops cleanly instead of hammering Gmail
    once for every remaining message.
    """
    for attempt in range(GMAIL_MAX_RETRIES + 1):
        try:
            return request.execute()

        except HttpError as error:
            status = getattr(error.resp, "status", None)
            reason = _gmail_error_reason(error)

            if _is_gmail_quota_error(error):
                if attempt >= GMAIL_MAX_RETRIES:
                    raise GmailQuotaExceeded(
                        f"{label}: Gmail quota/rate limit still exceeded "
                        f"(HTTP {status}, reason={reason})"
                    )

                delay = GMAIL_RETRY_DELAYS[attempt]
                print(
                    f"[GMAIL QUOTA/RATE LIMIT] {label} | "
                    f"HTTP {status} | reason={reason} | "
                    f"retry {attempt + 1}/{GMAIL_MAX_RETRIES} "
                    f"after {delay}s"
                )
                time.sleep(delay)
                continue

            if _is_failed_precondition(error):
                if attempt == 0:
                    print(
                        f"[GMAIL PRECONDITION RETRY] {label} | "
                        "retrying once after 1s"
                    )
                    time.sleep(1)
                    continue
                print(
                    f"[GMAIL PRECONDITION SKIPPED] {label} | "
                    "message is no longer available"
                )
                return None

            if _is_gmail_transient_error(error):
                if attempt >= GMAIL_MAX_RETRIES:
                    print(
                        f"[GMAIL TRANSIENT ERROR] {label} | "
                        f"HTTP {status} | retries exhausted"
                    )
                    return None

                delay = GMAIL_RETRY_DELAYS[attempt]
                print(
                    f"[GMAIL TRANSIENT RETRY] {label} | "
                    f"HTTP {status} | retry "
                    f"{attempt + 1}/{GMAIL_MAX_RETRIES} "
                    f"after {delay}s"
                )
                time.sleep(delay)
                continue

            print(
                f"[GMAIL NON-RETRYABLE ERROR] {label} | "
                f"HTTP {status} | reason={reason} | {error}"
            )
            return None

        except Exception as error:
            if attempt >= GMAIL_MAX_RETRIES:
                print(
                    f"[GMAIL GENERAL ERROR] {label} | "
                    f"retries exhausted | {error}"
                )
                return None

            delay = GMAIL_RETRY_DELAYS[attempt]
            print(
                f"[GMAIL GENERAL RETRY] {label} | "
                f"retry {attempt + 1}/{GMAIL_MAX_RETRIES} "
                f"after {delay}s | {error}"
            )
            time.sleep(delay)

    return None

def get_gmail_messages(service, query, max_pages=3):

    """

    Fetch multiple Gmail result pages.

    Gmail's API allows up to 100 messages per list request.

    We fetch up to max_pages so a sync is not artificially

    limited to the first 50 messages.

    """

    messages = []

    page_token = None

    for _ in range(max_pages):

        request_kwargs = {

            "userId": "me",

            "q": query,

            "maxResults": 100,

        }

        if page_token:

            request_kwargs["pageToken"] = page_token

        try:
            response = execute_gmail_request(
                service.users().messages().list(**request_kwargs),
                label=f"message list page={_ + 1}",
            )
        except GmailQuotaExceeded as error:
            print(f"[GMAIL SEARCH STOPPED - QUOTA] {error}")
            break

        if response is None:
            print(f"[GMAIL LIST SKIPPED] page={_ + 1}")
            break

        messages.extend(

            response.get("messages", []) or []

        )

        page_token = response.get(

            "nextPageToken"

        )

        if not page_token:

            break

    return messages

# ============================================================

# GMAIL SYNC FOR ONE USER

# ============================================================

@shared_task

def sync_gmail_for_user(user_id):

    try:

        credential = GoogleCredential.objects.get(

            user_id=user_id

        )

    except GoogleCredential.DoesNotExist:

        return (

            f"No Gmail connection for user {user_id}"

        )

    # ========================================================

    # GOOGLE CREDENTIALS

    # ========================================================

    credentials = Credentials(

        token=credential.oauth_token,

        refresh_token=credential.refresh_token,

        token_uri="https://oauth2.googleapis.com/token",

        client_id=settings.GOOGLE_CLIENT_ID,

        client_secret=settings.GOOGLE_CLIENT_SECRET,

    )

    # ========================================================

    # GMAIL SERVICE

    # ========================================================

    service = build(

        "gmail",

        "v1",

        credentials=credentials

    )

    # ========================================================

    # SEARCH RELEVANT EMAILS

    # ========================================================

    try:

        messages = get_gmail_messages(

            service,

            GMAIL_SEARCH_QUERY,

            max_pages=3,

        )

    except Exception as e:

        print(

            f"[GMAIL SEARCH FAILED] {e}"

        )

        return (

            f"Gmail search failed for user {user_id}: {e}"

        )

    # ========================================================

    # COUNTERS

    # ========================================================

    created_count = 0

    skipped_count = 0

    rejected_count = 0

    fetched_count = len(messages)

    fetch_failed_count = 0

    classification_skipped_count = 0
    quota_stop_count = 0

    # ========================================================

    # DEBUG START

    # ========================================================

    print(

        "\n========== GMAIL SYNC DEBUG =========="

    )

    print(

        f"User ID: {user_id}"

    )

    print(

        f"Gmail messages returned: {fetched_count}"

    )

    # ========================================================

    # PROCESS EMAILS

    # ========================================================

    for message_meta in messages:

        message_id = message_meta["id"]

        # ----------------------------------------------------

        # CHECK IF EMAIL WAS ALREADY PROCESSED

        #

        # IMPORTANT:

        # We do NOT immediately continue here.

        #

        # An old Gmail message may already have a Touchpoint but

        # its Application may still contain "Unknown Role".

        # We need to read that old email again so we can backfill

        # the real role.

        # ----------------------------------------------------

        existing_touchpoint = (

            Touchpoint.objects

            .filter(

                gmail_message_id=message_id

            )

            .select_related("application")

            .first()

        )

        already_processed = (

            existing_touchpoint is not None

        )

        if already_processed:
            existing_application = (
                existing_touchpoint.application
                if existing_touchpoint
                else None
            )

            existing_role = (
                (existing_application.role_title or "").strip().lower()
                if existing_application
                else ""
            )

            # MAJOR QUOTA FIX:
            # Already processed emails with a known role require no
            # second Gmail messages.get() call.
            if existing_application and existing_role not in UNKNOWN_ROLE_VALUES:
                skipped_count += 1
                print(
                    f"[ALREADY PROCESSED - SKIPPED API FETCH] "
                    f"message={message_id} | "
                    f"{existing_application.company} | "
                    f"{existing_application.role_title}"
                )
                continue

            skipped_count += 1
            print(
                f"[ALREADY PROCESSED - ROLE BACKFILL NEEDED] "
                f"message={message_id}"
            )

        # ----------------------------------------------------
        # GET FULL MESSAGE
        # ----------------------------------------------------

        try:

            full_message = execute_gmail_request(
                service.users().messages().get(
                    userId="me",
                    id=message_id,
                    format="full",
                ),
                label=f"fetch message={message_id}",
            )

            if full_message is None:
                fetch_failed_count += 1
                print(f"[FETCH SKIPPED] message={message_id}")
                continue

        except GmailQuotaExceeded as e:
            quota_stop_count += 1
            print(f"[GMAIL SYNC STOPPED - QUOTA] {e}")
            print(
                "[GMAIL SYNC] Stopping before more API calls. "
                "Already processed messages remain saved."
            )
            break

        except Exception as e:

            fetch_failed_count += 1

            print(

                f"[FETCH FAILED] "

                f"message={message_id} "

                f"error={e}"

            )

            continue

        payload = full_message.get(

            "payload",

            {}

        )

        headers = payload.get(

            "headers",

            []

        )

        subject = get_header(

            headers,

            "Subject"

        )

        sender = get_header(

            headers,

            "From"

        )

        snippet = full_message.get(

            "snippet",

            ""

        )

        # Extract the actual email body in addition to Gmail's

        # short snippet. This is the main classification fix.

        body = extract_text_from_payload(

            payload

        )

        # ----------------------------------------------------

        # DEBUG EMAIL

        # ----------------------------------------------------

        print(

            "\n----------------------------------------"

        )

        print(

            f"Message ID: {message_id}"

        )

        print(

            f"Subject: {subject}"

        )

        print(

            f"From: {sender}"

        )

        print(

            f"Snippet: {snippet[:500]}"

        )

        # ----------------------------------------------------

        # CLASSIFY

        # ----------------------------------------------------

        classified_status = classify_email(

            subject,

            snippet,

            body,

        )

        detected_action = detect_email_action(

            subject,

            snippet,

            body,

        )

        print(

            f"[ACTION] "

            f"{detected_action or 'none'}"

        )

        if not classified_status:

            classification_skipped_count += 1

            print(

                "[CLASSIFICATION SKIPPED]"

            )

            continue

        print(

            f"[CLASSIFIED] "

            f"status={classified_status}"

        )

        # ----------------------------------------------------

        # COMPANY

        # ----------------------------------------------------

        company = extract_company_from_sender(

            sender

        )

        role_title = extract_role_from_email(

            subject,

            snippet,

            body,

        )

        print(

            f"[COMPANY] {company}"

        )

        print(

            f"[ROLE] {role_title or 'Unknown Role'}"

        )

        # ====================================================

        # BACKFILL EXISTING APPLICATION ROLE

        #

        # This runs even when the Gmail message was already

        # processed previously.

        #

        # We only change an application whose role is currently

        # unknown. A real role is never overwritten.

        # ====================================================

        if already_processed:

            existing_application = (

                existing_touchpoint.application

            )

            if existing_application:

                existing_role = (

                    (existing_application.role_title or "")

                    .strip()

                    .lower()

                )

                if (

                    role_title

                    and existing_role in UNKNOWN_ROLE_VALUES

                ):

                    existing_application.role_title = (

                        role_title

                    )

                    existing_application.save(

                        update_fields=["role_title"]

                    )

                    print(

                        f"[ROLE BACKFILLED] "

                        f"{company}: {role_title}"

                    )

                else:

                    print(

                        f"[ROLE BACKFILL SKIPPED] "

                        f"{company}: "

                        f"{existing_application.role_title}"

                    )

            # The message was already processed, so we must not

            # create another Touchpoint or another Application.

            continue

        # ----------------------------------------------------

        # RECEIVED DATE

        # ----------------------------------------------------

        internal_date_ms = int(

            full_message.get(

                "internalDate",

                "0"

            )

        )

        received_at = datetime.fromtimestamp(

            internal_date_ms / 1000,

            tz=dt_timezone.utc

        )

        # ====================================================

        # REJECTION

        # ====================================================

        if classified_status == "rejected":

            # Find the active application.

            application = (

                Application.objects

                .filter(

                    user_id=user_id,

                    company__iexact=company

                )

                .exclude(

                    status="rejected"

                )

                .order_by("-created_at")

                .first()

            )

            # ------------------------------------------------

            # If application exists:

            # keep the application, mark it rejected,

            # preserve rejection history, and keep the

            # Gmail Touchpoint.

            # ------------------------------------------------

            if application:

                # If the application was created earlier with an

                # unknown role, use the role extracted from this

                # rejection email before saving rejection history.

                current_role = (

                    (application.role_title or "")

                    .strip()

                    .lower()

                )

                if (

                    role_title

                    and current_role in UNKNOWN_ROLE_VALUES

                ):

                    application.role_title = role_title

                    application.save(

                        update_fields=["role_title"]

                    )

                    print(

                        f"[ROLE UPDATED BEFORE REJECTION] "

                        f"{company}: {role_title}"

                    )

                # Avoid creating the same rejection history

                # repeatedly on every Gmail sync.

                duplicate_rejection = (

                    RejectionHistory.objects

                    .filter(

                        user_id=user_id,

                        company=application.company,

                        rejection_reason=subject,

                    )

                    .exists()

                )

                if not duplicate_rejection:

                    RejectionHistory.objects.create(

                        user_id=user_id,

                        company=application.company,

                        role_title=application.role_title,

                        source=application.source,

                        rejection_reason=subject,

                    )

                # IMPORTANT:

                # Do NOT delete the application.

                #

                # Application remains in the database with

                # status="rejected", so:

                # - dashboard rejection statistics remain accurate

                # - historical application data is preserved

                # - existing Touchpoints are preserved

                # - Gmail history can display the rejection email

                application.status = "rejected"

                application.save(

                    update_fields=["status"]

                )

                rejected_count += 1

                print(

                    f"[REJECTED] "

                    f"Marked application rejected: {company}"

                )

                # Keep the rejection email as a Touchpoint.

                #

                # This is intentionally handled below by the common

                # Touchpoint creation block.

            else:

                # No active application exists.

                #

                # Preserve rejection history. There is no Application

                # to attach a Touchpoint to, so no Touchpoint can be

                # created in this branch.

                duplicate_rejection = (

                    RejectionHistory.objects

                    .filter(

                        user_id=user_id,

                        company=company,

                        rejection_reason=subject,

                    )

                    .exists()

                )

                if not duplicate_rejection:

                    RejectionHistory.objects.create(

                        user_id=user_id,

                        company=company,

                        role_title=role_title or "Unknown Role",

                        source="gmail",

                        rejection_reason=subject,

                    )

                    rejected_count += 1

                else:

                    skipped_count += 1

                print(

                    f"[REJECTED] "

                    f"No active application found: {company}"

                )

                # There is no Application to attach the Touchpoint to.

                continue

        # ====================================================

        # FIND EXISTING APPLICATION

        # ====================================================

        application = (

            Application.objects

            .filter(

                user_id=user_id,

                company__iexact=company

            )

            .order_by("-created_at")

            .first()

        )

        # ====================================================

        # CREATE APPLICATION

        # ====================================================

        if not application:

            application = Application.objects.create(

                user_id=user_id,

                company=company,

                role_title=role_title or "Unknown Role",

                status=classified_status,

                source="gmail",

            )

            print(

                f"[APPLICATION CREATED] "

                f"{company} - {classified_status}"

            )

        # ====================================================

        # UPDATE APPLICATION ROLE

        # ====================================================

        else:

            current_role = (

                (application.role_title or "")

                .strip()

                .lower()

            )

            if (

                role_title

                and current_role in UNKNOWN_ROLE_VALUES

            ):

                application.role_title = role_title

                application.save(

                    update_fields=["role_title"]

                )

                print(

                    f"[ROLE UPDATED] "

                    f"{company}: {role_title}"

                )

        # ====================================================

        # UPDATE APPLICATION STATUS

        # ====================================================

        if application:

            current_status = application.status

            current_priority = STATUS_PRIORITY.get(

                current_status,

                1

            )

            new_priority = STATUS_PRIORITY.get(

                classified_status,

                1

            )

            # ------------------------------------------------

            # Only move forward.

            #

            # Applied -> Interview = YES

            # Interview -> Offer = YES

            # Offer -> Applied = NO

            # Interview -> Applied = NO

            # ------------------------------------------------

            if new_priority > current_priority:

                application.status = (

                    classified_status

                )

                application.save(

                    update_fields=["status"]

                )

                print(

                    f"[STATUS UPDATED] "

                    f"{company}: "

                    f"{current_status} -> "

                    f"{classified_status}"

                )

        # ====================================================

        # SAVE TOUCHPOINT

        # ====================================================

        # Defensive duplicate protection.

        # The early existing-message branch above normally guarantees

        # this is new, but the database constraint remains the final

        # protection against duplicate Gmail message IDs.

        touchpoint, created = (

            Touchpoint.objects.get_or_create(

                gmail_message_id=message_id,

                defaults={

                    "application": application,

                    "email_subject": subject,

                    "classified_status": classified_status,

                    "received_at": received_at,

                },

            )

        )

        if created:

            created_count += 1

            print(

                f"[TOUCHPOINT CREATED] "

                f"{company} - {subject}"

            )

        else:

            skipped_count += 1

            print(

                f"[TOUCHPOINT ALREADY EXISTS] "

                f"message={message_id}"

            )

        print(

            f"[TOUCHPOINT CREATED] "

            f"{company} - {subject}"

        )

    # ========================================================

    # DEBUG RESULT

    # ========================================================

    print(

        "\n========== GMAIL SYNC RESULT =========="

    )

    print(

        f"Gmail messages returned: "

        f"{fetched_count}"

    )

    print(

        f"Already processed: "

        f"{skipped_count}"

    )

    print(

        f"Fetch failed: "

        f"{fetch_failed_count}"

    )

    print(

        f"Classification skipped: "

        f"{classification_skipped_count}"

    )

    print(

        f"New touchpoints: "

        f"{created_count}"

    )

    print(

        f"Rejected applications: "

        f"{rejected_count}"

    )

    print(

        "=======================================\n"

    )

    # ========================================================

    # RESULT

    # ========================================================

    return (

        f"Synced user {user_id}: "

        f"{created_count} new touchpoints, "

        f"{skipped_count} already processed, "

        f"{rejected_count} rejection records handled"

    )

# ============================================================

# SYNC ALL USERS

# ============================================================

@shared_task

def sync_all_users_gmail():

    user_ids = (

        GoogleCredential.objects

        .values_list(

            "user_id",

            flat=True

        )

    )

    count = 0

    for user_id in user_ids:

        sync_gmail_for_user.delay(

            user_id

        )

        count += 1

    return (

        f"Queued Gmail sync for {count} users"

    )

# ============================================================

# REPAIR EXISTING GMAIL APPLICATIONS

# ============================================================

@shared_task

def repair_existing_gmail_applications(user_id):

    print(

        "\n"

        "=============================================="

    )

    print(

        "       GMAIL APPLICATION REPAIR STARTED"

    )

    print(

        "=============================================="

    )

    print(

        f"User ID: {user_id}"

    )

    # ========================================================

    # FIND USER'S TOUCHPOINTS

    # ========================================================

    touchpoints = (

        Touchpoint.objects

        .filter(

            application__user_id=user_id

        )

        .select_related(

            "application"

        )

        .order_by(

            "received_at"

        )

    )

    checked_count = 0

    repaired_count = 0

    skipped_count = 0

    # ========================================================

    # PROCESS EXISTING TOUCHPOINTS

    # ========================================================

    for touchpoint in touchpoints:

        checked_count += 1

        application = touchpoint.application

        if not application:

            skipped_count += 1

            continue

        current_role = (

            (application.role_title or "")

            .strip()

        )

        current_role_lower = current_role.lower()

        # ====================================================

        # ONLY REPAIR UNKNOWN ROLES

        # ====================================================

        if current_role_lower not in UNKNOWN_ROLE_VALUES:

            skipped_count += 1

            print(

                f"[REPAIR SKIPPED] "

                f"{application.company} | "

                f"{current_role}"

            )

            continue

        # ====================================================

        # WE ONLY HAVE THE EMAIL SUBJECT IN TOUCHPOINT

        #

        # The Gmail message itself is fetched again using the

        # stored Gmail message ID.

        # ====================================================

        message_id = touchpoint.gmail_message_id

        if not message_id:

            skipped_count += 1

            print(

                f"[REPAIR SKIPPED] "

                f"{application.company} | "

                f"No Gmail message ID"

            )

            continue

        # ====================================================

        # GOOGLE CREDENTIALS

        # ====================================================

        try:

            credential = GoogleCredential.objects.get(

                user_id=user_id

            )

        except GoogleCredential.DoesNotExist:

            print(

                f"[REPAIR FAILED] "

                f"No Google credential for user {user_id}"

            )

            return (

                f"Repair failed for user {user_id}: "

                f"No Gmail connection"

            )

        # ====================================================

        # GOOGLE CREDENTIALS OBJECT

        # ====================================================

        credentials = Credentials(

            token=credential.oauth_token,

            refresh_token=credential.refresh_token,

            token_uri=(

                "https://oauth2.googleapis.com/token"

            ),

            client_id=settings.GOOGLE_CLIENT_ID,

            client_secret=settings.GOOGLE_CLIENT_SECRET,

        )

        # ====================================================

        # GMAIL SERVICE

        # ====================================================

        try:

            service = build(

                "gmail",

                "v1",

                credentials=credentials,

            )

        except Exception as e:

            print(

                f"[REPAIR FAILED] "

                f"Could not build Gmail service: {e}"

            )

            return (

                f"Repair failed for user {user_id}: "

                f"{e}"

            )

        # ====================================================

        # FETCH ORIGINAL GMAIL MESSAGE

        # ====================================================

        try:

            full_message = execute_gmail_request(
                service.users().messages().get(
                    userId="me",
                    id=message_id,
                    format="full",
                ),
                label=f"repair fetch message={message_id}",
            )

            if full_message is None:
                skipped_count += 1
                print(
                    f"[REPAIR FETCH SKIPPED] "
                    f"{application.company} | {message_id}"
                )
                continue

        except GmailQuotaExceeded as e:
            print(f"[REPAIR STOPPED - QUOTA] {e}")
            break

        except Exception as e:

            skipped_count += 1

            print(

                f"[REPAIR FETCH FAILED] "

                f"{application.company} | "

                f"{message_id} | "

                f"{e}"

            )

            continue

        # ====================================================

        # EXTRACT EMAIL DATA

        # ====================================================

        payload = (

            full_message.get(

                "payload",

                {}

            )

        )

        headers = (

            payload.get(

                "headers",

                []

            )

        )

        subject = get_header(

            headers,

            "Subject",

        )

        snippet = (

            full_message.get(

                "snippet",

                ""

            )

        )

        body = extract_text_from_payload(

            payload

        )

        # ====================================================

        # EXTRACT ROLE

        # ====================================================

        role_title = extract_role_from_email(

            subject,

            snippet,

            body,

        )

        print(

            f"[REPAIR REVIEW] "

            f"{application.company} | "

            f"{current_role} | "

            f"{subject}"

        )

        # ====================================================

        # NO ROLE FOUND

        # ====================================================

        if not role_title:

            skipped_count += 1

            print(

                f"[ROLE NOT FOUND] "

                f"{application.company}: "

                f"{subject}"

            )

            continue

        # ====================================================

        # PROTECT AGAINST BAD EXTRACTION

        # ====================================================

        role_lower = (

            role_title

            .strip()

            .lower()

        )

        if role_lower in UNKNOWN_ROLE_VALUES:

            skipped_count += 1

            print(

                f"[ROLE NOT FOUND] "

                f"{application.company}: "

                f"{role_title}"

            )

            continue

        # ====================================================

        # UPDATE APPLICATION

        # ====================================================

        application.role_title = (

            role_title.strip()

        )

        application.save(

            update_fields=[

                "role_title"

            ]

        )

        repaired_count += 1

        print(

            f"[ROLE REPAIRED] "

            f"{application.company}: "

            f"{role_title}"

        )

    # ========================================================

    # RESULT

    # ========================================================

    print(

        "\n"

        "=============================================="

    )

    print(

        "       GMAIL APPLICATION REPAIR RESULT"

    )

    print(

        "=============================================="

    )

    print(

        f"Touchpoints checked: {checked_count}"

    )

    print(

        f"Applications repaired: {repaired_count}"

    )

    print(

        f"Needs review / skipped: {skipped_count}"

    )

    print(

        "=============================================="

    )

    return (

        f"Checked {checked_count} Gmail touchpoints, "

        f"repaired {repaired_count} application roles"

    )
