import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone


# ============================================================
# GOOGLE CREDENTIALS
# ============================================================

class GoogleCredential(models.Model):

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE
    )

    oauth_token = models.TextField()

    refresh_token = models.TextField()

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"Google Credential - {self.user.username}"


# ============================================================
# USER PROFILE
# ============================================================

class UserProfile(models.Model):

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="profile"
    )

    phone_number = models.CharField(
        max_length=20,
        blank=True
    )

    # Stores the compressed profile image as a data URL.
    # The image is owned by this UserProfile, so it is account-specific
    # instead of being shared through a browser-wide localStorage key.
    profile_photo = models.TextField(
        blank=True,
        default=""
    )

    def __str__(self):
        return f"Profile - {self.user.username}"


# ============================================================
# APPLICATION
# ============================================================

class Application(models.Model):

    STATUS_CHOICES = [
        ("interested", "Interested"),
        ("applied", "Applied"),
        ("interview_scheduled", "Interview Scheduled"),
        ("offer", "Offer"),
        ("rejected", "Rejected"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="applications"
    )

    company = models.CharField(
        max_length=255
    )

    role_title = models.CharField(
        max_length=255
    )

    status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default="interested"
    )

    source = models.CharField(
        max_length=100,
        blank=True
    )

    resume_url = models.URLField(
        max_length=500,
        blank=True
    )

    selected_resume = models.ForeignKey(
        "Resume",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="applications_using_resume",
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"{self.company} - {self.role_title}"


# ============================================================
# REJECTION HISTORY
# ============================================================

class RejectionHistory(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="rejection_history"
    )

    company = models.CharField(
        max_length=255
    )

    role_title = models.CharField(
        max_length=255,
        blank=True
    )

    source = models.CharField(
        max_length=100,
        blank=True
    )

    rejection_reason = models.CharField(
        max_length=500,
        blank=True
    )

    rejected_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return (
            f"Rejected - {self.company} - "
            f"{self.role_title}"
        )


# ============================================================
# TOUCHPOINT / RESPONSE TRACKING
# ============================================================

class Touchpoint(models.Model):

    STATUS_CHOICES = [
        ("received", "Received"),
        ("interview", "Interview"),
        ("assessment", "Assessment"),
        ("offer", "Offer"),
        ("rejected", "Rejected"),
        ("follow_up", "Follow Up"),
        ("other", "Other"),
    ]

    application = models.ForeignKey(
        Application,
        on_delete=models.CASCADE,
        related_name="touchpoints"
    )

    email_subject = models.CharField(
        max_length=500
    )

    classified_status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default="received"
    )

    received_at = models.DateTimeField()

    gmail_message_id = models.CharField(
        max_length=255,
        unique=True,
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(
        default=timezone.now
    )

    def __str__(self):
        return self.email_subject


# ============================================================
# PREP PACKET
# ============================================================

class PrepPacket(models.Model):

    application = models.OneToOneField(
        Application,
        on_delete=models.CASCADE,
        related_name="prep_packet"
    )

    company_info = models.TextField(
        blank=True
    )

    generated_questions = models.JSONField(
        default=list
    )

    ai_generated = models.BooleanField(
        default=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )


# ============================================================
# NOTE
# ============================================================

class Note(models.Model):

    application = models.ForeignKey(
        Application,
        on_delete=models.CASCADE,
        related_name="notes"
    )

    content = models.TextField()

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"Note - {self.application.company}"


# ============================================================
# CALENDAR EVENT
# ============================================================

class CalendarEvent(models.Model):

    application = models.ForeignKey(
        Application,
        on_delete=models.CASCADE,
        related_name="calendar_events"
    )

    google_event_id = models.CharField(
        max_length=255,
        unique=True
    )

    scheduled_at = models.DateTimeField()

    duration_minutes = models.PositiveIntegerField(
        default=60
    )

    title = models.CharField(
        max_length=255,
        blank=True
    )

    description = models.TextField(
        blank=True
    )

    location = models.CharField(
        max_length=500,
        blank=True
    )

    created_at = models.DateTimeField(
        default=timezone.now
    )

    updated_at = models.DateTimeField(
        default=timezone.now
    )

    def save(self, *args, **kwargs):

        self.updated_at = timezone.now()

        if not self.created_at:
            self.created_at = timezone.now()

        super().save(*args, **kwargs)

    def __str__(self):
        return (
            f"{self.application.company} - "
            f"{self.scheduled_at}"
        )


# ============================================================
# NOTIFICATION
# ============================================================

class Notification(models.Model):

    TYPE_CHOICES = [
        ("interview", "Interview"),
        ("application", "Application"),
        ("job", "Job"),
        ("email", "Email"),
        ("ai", "AI"),
        ("system", "System"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications"
    )

    title = models.CharField(
        max_length=255
    )

    message = models.TextField()

    notification_type = models.CharField(
        max_length=30,
        choices=TYPE_CHOICES,
        default="system"
    )

    is_read = models.BooleanField(
        default=False
    )

    related_application = models.ForeignKey(
        Application,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="notifications"
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return (
            f"{self.user.username} - "
            f"{self.title}"
        )


# ============================================================
# JOB LISTING
# ============================================================

class JobListing(models.Model):

    adzuna_ref = models.CharField(
        max_length=255,
        unique=True
    )

    title = models.CharField(
        max_length=255
    )

    company = models.CharField(
        max_length=255
    )

    location = models.CharField(
        max_length=255,
        blank=True
    )

    cached_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return (
            f"{self.company} - "
            f"{self.title}"
        )


# ============================================================
# JOB PREFERENCES / USER INTERESTS
# ============================================================

class JobPreference(models.Model):

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="job_preferences",
    )

    interests = models.JSONField(
        default=list,
        blank=True,
    )

    location = models.CharField(
        max_length=150,
        blank=True,
        default="",
    )

    work_type = models.CharField(
        max_length=50,
        blank=True,
        default="",
    )

    onboarding_completed = models.BooleanField(
        default=False,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    def __str__(self):
        return (
            f"Job Preferences - "
            f"{self.user.username}"
        )


# ============================================================
# SAVED JOB
# ============================================================

class SavedJob(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="saved_jobs"
    )

    job = models.ForeignKey(
        JobListing,
        on_delete=models.CASCADE,
        related_name="saved_by"
    )

    saved_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:

        constraints = [
            models.UniqueConstraint(
                fields=["user", "job"],
                name="unique_saved_job"
            )
        ]

        ordering = ["-saved_at"]

    def __str__(self):
        return (
            f"{self.user.username} - "
            f"{self.job.company} - "
            f"{self.job.title}"
        )


# ============================================================
# ATS ANALYSIS HISTORY
# ============================================================

class ATSAnalysis(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="ats_analyses",
    )

    resume = models.ForeignKey(
        "Resume",
        on_delete=models.CASCADE,
        related_name="ats_analyses",
    )

    application = models.ForeignKey(
        Application,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="ats_analyses",
    )

    job_description = models.TextField()
    score = models.PositiveIntegerField(default=0)
    keyword_score = models.PositiveIntegerField(default=0)
    experience_score = models.PositiveIntegerField(default=0)
    skills_score = models.PositiveIntegerField(default=0)
    education_score = models.PositiveIntegerField(default=0)
    summary = models.TextField(blank=True, default="")
    matched_keywords = models.JSONField(default=list, blank=True)
    missing_keywords = models.JSONField(default=list, blank=True)
    important_requirements = models.JSONField(default=list, blank=True)
    strengths = models.JSONField(default=list, blank=True)
    improvements = models.JSONField(default=list, blank=True)
    bullet_suggestions = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.username} - {self.resume.title} - {self.score}%"


# ============================================================
# EMAIL VERIFICATION
# ============================================================

class PendingRegistration(models.Model):

    email = models.EmailField(
        unique=True
    )

    first_name = models.CharField(
        max_length=150
    )

    last_name = models.CharField(
        max_length=150
    )

    password_hash = models.CharField(
        max_length=255
    )

    verification_token = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    expires_at = models.DateTimeField()

    def __str__(self):
        return self.email


# ============================================================
# SUBSCRIPTION
# ============================================================

class Subscription(models.Model):

    PLAN_CHOICES = [
        ("free", "Free"),
        ("premium_3", "Premium - 3 Months"),
        ("premium_6", "Premium - 6 Months"),
    ]

    STATUS_CHOICES = [
        ("active", "Active"),
        ("expired", "Expired"),
        ("cancelled", "Cancelled"),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="subscription"
    )

    plan = models.CharField(
        max_length=30,
        choices=PLAN_CHOICES,
        default="free"
    )

    status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default="active"
    )

    current_period_start = models.DateTimeField(
        null=True,
        blank=True
    )

    current_period_end = models.DateTimeField(
        null=True,
        blank=True
    )

    razorpay_customer_id = models.CharField(
        max_length=255,
        blank=True
    )

    razorpay_subscription_id = models.CharField(
        max_length=255,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):
        return (
            f"{self.user.username} - "
            f"{self.plan}"
        )


# ============================================================
# PAYMENT
# ============================================================

class Payment(models.Model):

    STATUS_CHOICES = [
        ("created", "Created"),
        ("paid", "Paid"),
        ("failed", "Failed"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="payments"
    )

    subscription = models.ForeignKey(
        Subscription,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="payments"
    )

    razorpay_order_id = models.CharField(
        max_length=255,
        unique=True
    )

    razorpay_payment_id = models.CharField(
        max_length=255,
        blank=True
    )

    razorpay_signature = models.CharField(
        max_length=500,
        blank=True
    )

    amount = models.PositiveIntegerField()

    currency = models.CharField(
        max_length=10,
        default="INR"
    )

    status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default="created"
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):
        return (
            f"{self.user.username} - "
            f"{self.amount} - "
            f"{self.status}"
        )
# Resume Model


# ============================================================
# RESUME
# ============================================================

class Resume(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="resumes"
    )

    title = models.CharField(
        max_length=255,
        default="My Resume"
    )

    # Stores all Resume Builder sections as JSON.
    data = models.JSONField(
        default=dict
    )

    # Original imported file name, if the resume came from
    # a PDF or DOCX upload.
    original_file_name = models.CharField(
        max_length=255,
        blank=True,
        default=""
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"{self.user.username} - {self.title}"


# ============================================================
# AI JOB MATCH ANALYSIS
# ============================================================

class JobMatchAnalysis(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="job_match_analyses",
    )

    resume = models.ForeignKey(
        "Resume",
        on_delete=models.CASCADE,
        related_name="job_match_analyses",
    )

    application = models.ForeignKey(
        Application,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="job_match_analyses",
    )

    job_title = models.CharField(
        max_length=255,
        blank=True,
        default="",
    )

    company = models.CharField(
        max_length=255,
        blank=True,
        default="",
    )

    job_description = models.TextField()

    job_url = models.URLField(
        max_length=1000,
        blank=True,
        default="",
    )

    location = models.CharField(
        max_length=255,
        blank=True,
        default="",
    )

    overall_score = models.PositiveIntegerField(default=0)
    skills_score = models.PositiveIntegerField(default=0)
    experience_score = models.PositiveIntegerField(default=0)
    projects_score = models.PositiveIntegerField(default=0)
    education_score = models.PositiveIntegerField(default=0)
    keyword_score = models.PositiveIntegerField(default=0)

    matched_skills = models.JSONField(default=list, blank=True)
    missing_skills = models.JSONField(default=list, blank=True)
    important_requirements = models.JSONField(default=list, blank=True)
    strengths = models.JSONField(default=list, blank=True)
    concerns = models.JSONField(default=list, blank=True)

    recommendation = models.CharField(
        max_length=40,
        blank=True,
        default="",
    )

    recommendation_reason = models.TextField(
        blank=True,
        default="",
    )

    score_explanation = models.TextField(
        blank=True,
        default="",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return (
            f"{self.user.username} - "
            f"{self.job_title} - "
            f"{self.overall_score}%"
        )


# ============================================================
# AI CAREER GOAL
# ============================================================

class CareerGoal(models.Model):

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="career_goal",
    )

    target_role = models.CharField(
        max_length=255,
    )

    target_date = models.DateField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username} - {self.target_role}"


# ============================================================
# AI CAREER COPILOT PLAN
# ============================================================

class CareerCopilotPlan(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="career_copilot_plans",
    )

    goal = models.ForeignKey(
        CareerGoal,
        on_delete=models.CASCADE,
        related_name="plans",
    )

    readiness_score = models.PositiveIntegerField(default=0)

    summary = models.TextField(blank=True, default="")

    skill_gaps = models.JSONField(default=list, blank=True)
    recommended_roles = models.JSONField(default=list, blank=True)
    weekly_plan = models.JSONField(default=list, blank=True)
    interview_plan = models.JSONField(default=list, blank=True)
    follow_up_recommendations = models.JSONField(default=list, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return (
            f"{self.user.username} - "
            f"{self.goal.target_role} - "
            f"{self.readiness_score}%"
        )


# ============================================================
# PLATFORM SETTINGS
# ============================================================

class PlatformSettings(models.Model):

    # --------------------------------------------------------
    # GENERAL
    # --------------------------------------------------------

    platform_name = models.CharField(
        max_length=100,
        default="JobTrack"
    )

    platform_description = models.TextField(
        default="Career Assistant and Job Application Management Platform"
    )

    support_email = models.EmailField(
        default="support@jobtrack.com"
    )

    # --------------------------------------------------------
    # USER MANAGEMENT
    # --------------------------------------------------------

    allow_new_registrations = models.BooleanField(
        default=True
    )

    activate_new_accounts = models.BooleanField(
        default=True
    )

    # --------------------------------------------------------
    # SUBSCRIPTIONS
    # --------------------------------------------------------

    default_subscription_plan = models.CharField(
        max_length=30,
        choices=[
            ("free", "Free"),
            ("premium_3", "Premium - 3 Months"),
            ("premium_6", "Premium - 6 Months"),
        ],
        default="free"
    )

    # --------------------------------------------------------
    # GMAIL
    # --------------------------------------------------------

    enable_gmail_integration = models.BooleanField(
        default=True
    )

    # --------------------------------------------------------
    # NOTIFICATIONS
    # --------------------------------------------------------

    email_notifications = models.BooleanField(
        default=True
    )

    application_notifications = models.BooleanField(
        default=True
    )

    interview_notifications = models.BooleanField(
        default=True
    )

    system_notifications = models.BooleanField(
        default=True
    )

    # --------------------------------------------------------
    # SECURITY
    # --------------------------------------------------------

    session_timeout_hours = models.PositiveIntegerField(
        default=8
    )

    maintenance_mode = models.BooleanField(
        default=False
    )

    # --------------------------------------------------------
    # TIMESTAMPS
    # --------------------------------------------------------

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):
        return "JobTrack Platform Settings"

    @classmethod
    def get_settings(cls):
        settings, created = cls.objects.get_or_create(
            id=1
        )
        return settings