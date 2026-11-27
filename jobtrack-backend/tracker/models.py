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



    # --------------------------------------------------------

    # JOB DETAILS

    # --------------------------------------------------------

    # These fields cache the information returned by Adzuna.

    # The AI Job Agent needs the full description so it can

    # later send the job to the existing AI Job Match system.



    description = models.TextField(

        blank=True,

        default=""

    )



    application_url = models.URLField(

        max_length=1000,

        blank=True,

        default=""

    )



    salary_min = models.DecimalField(

        max_digits=12,

        decimal_places=2,

        null=True,

        blank=True

    )



    salary_max = models.DecimalField(

        max_digits=12,

        decimal_places=2,

        null=True,

        blank=True

    )



    contract_type = models.CharField(

        max_length=100,

        blank=True,

        default=""

    )



    category = models.CharField(

        max_length=255,

        blank=True,

        default=""

    )



    # Posting date supplied by the job source.

    # NULL is allowed because some sources may not provide it.

    created_on_source = models.DateTimeField(

        null=True,

        blank=True

    )



    # Refresh the cached job whenever the record is updated.

    cached_at = models.DateTimeField(

        auto_now=True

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



    score = models.PositiveIntegerField(

        default=0

    )



    keyword_score = models.PositiveIntegerField(

        default=0

    )



    experience_score = models.PositiveIntegerField(

        default=0

    )



    skills_score = models.PositiveIntegerField(

        default=0

    )



    education_score = models.PositiveIntegerField(

        default=0

    )



    summary = models.TextField(

        blank=True,

        default=""

    )



    matched_keywords = models.JSONField(

        default=list,

        blank=True

    )



    missing_keywords = models.JSONField(

        default=list,

        blank=True

    )



    important_requirements = models.JSONField(

        default=list,

        blank=True

    )



    strengths = models.JSONField(

        default=list,

        blank=True

    )



    improvements = models.JSONField(

        default=list,

        blank=True

    )



    bullet_suggestions = models.JSONField(

        default=list,

        blank=True

    )



    created_at = models.DateTimeField(

        auto_now_add=True

    )



    class Meta:

        ordering = ["-created_at"]



    def __str__(self):

        return (

            f"{self.user.username} - "

            f"{self.resume.title} - "

            f"{self.score}%"

        )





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



    overall_score = models.PositiveIntegerField(

        default=0

    )



    skills_score = models.PositiveIntegerField(

        default=0

    )



    experience_score = models.PositiveIntegerField(

        default=0

    )



    projects_score = models.PositiveIntegerField(

        default=0

    )



    education_score = models.PositiveIntegerField(

        default=0

    )



    keyword_score = models.PositiveIntegerField(

        default=0

    )



    matched_skills = models.JSONField(

        default=list,

        blank=True

    )



    missing_skills = models.JSONField(

        default=list,

        blank=True

    )



    important_requirements = models.JSONField(

        default=list,

        blank=True

    )



    strengths = models.JSONField(

        default=list,

        blank=True

    )



    concerns = models.JSONField(

        default=list,

        blank=True

    )



    recommendation = models.CharField(

        max_length=40,

        blank=True,

        default=""

    )



    recommendation_reason = models.TextField(

        blank=True,

        default=""

    )



    score_explanation = models.TextField(

        blank=True,

        default=""

    )



    created_at = models.DateTimeField(

        auto_now_add=True

    )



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



    created_at = models.DateTimeField(

        auto_now_add=True

    )



    updated_at = models.DateTimeField(

        auto_now=True

    )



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



    readiness_score = models.PositiveIntegerField(

        default=0

    )



    summary = models.TextField(

        blank=True,

        default=""

    )



    skill_gaps = models.JSONField(

        default=list,

        blank=True

    )



    recommended_roles = models.JSONField(

        default=list,

        blank=True

    )



    weekly_plan = models.JSONField(

        default=list,

        blank=True

    )



    interview_plan = models.JSONField(

        default=list,

        blank=True

    )



    follow_up_recommendations = models.JSONField(

        default=list,

        blank=True

    )



    created_at = models.DateTimeField(

        auto_now_add=True

    )



    class Meta:

        ordering = ["-created_at"]



    def __str__(self):

        return (

            f"{self.user.username} - "

            f"{self.goal.target_role} - "

            f"{self.readiness_score}%"

        )





# ============================================================

# AI JOB AGENT

# ============================================================



class Agent(models.Model):



    # --------------------------------------------------------

    # AGENT STATUS

    # --------------------------------------------------------



    user = models.OneToOneField(

        settings.AUTH_USER_MODEL,

        on_delete=models.CASCADE,

        related_name="job_agent",

    )



    # Resume explicitly selected by the user for AI matching and Auto-Apply.

    # If empty for an existing account, the Agent service will safely choose

    # the user's most recently updated resume once and persist that choice.

    selected_resume = models.ForeignKey(

        "Resume",

        on_delete=models.SET_NULL,

        null=True,

        blank=True,

        related_name="agents_using_resume",

    )



    enabled = models.BooleanField(

        default=False

    )



    # IMPORTANT:

    # False means the agent can find/analyze/recommend jobs,

    # but it cannot submit applications automatically.

    auto_apply_enabled = models.BooleanField(

        default=False

    )



    # --------------------------------------------------------

    # MATCHING RULES

    # --------------------------------------------------------



    minimum_match_score = models.PositiveIntegerField(

        default=75

    )



    daily_application_limit = models.PositiveIntegerField(

        default=5

    )



    # Roles the agent should search for.

    # Example:

    # ["Python Developer", "Django Developer", "Backend Developer"]

    target_roles = models.JSONField(

        default=list,

        blank=True

    )



    # Locations the agent should search.

    # Example:

    # ["Hyderabad", "Bangalore", "Remote"]

    locations = models.JSONField(

        default=list,

        blank=True

    )



    work_type = models.CharField(

        max_length=50,

        blank=True,

        default=""

    )



    # --------------------------------------------------------

    # AGENT BEHAVIOUR

    # --------------------------------------------------------



    # Prevents the agent from repeatedly considering the same

    # job after it has already processed it.

    avoid_duplicates = models.BooleanField(

        default=True

    )



    # Whether the agent should consider jobs already applied to

    # by the user.

    skip_existing_applications = models.BooleanField(

        default=True

    )



    # Whether the agent should consider jobs that the user

    # has explicitly rejected.

    skip_rejected_jobs = models.BooleanField(

        default=True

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

        return (

            f"Job Agent - "

            f"{self.user.username}"

        )





# ============================================================

# AI JOB AGENT RUN

# ============================================================



class AgentRun(models.Model):



    STATUS_CHOICES = [

        ("running", "Running"),

        ("completed", "Completed"),

        ("failed", "Failed"),

        ("cancelled", "Cancelled"),

    ]



    agent = models.ForeignKey(

        Agent,

        on_delete=models.CASCADE,

        related_name="runs"

    )



    # --------------------------------------------------------

    # EXECUTION STATUS

    # --------------------------------------------------------



    status = models.CharField(

        max_length=20,

        choices=STATUS_CHOICES,

        default="running"

    )



    started_at = models.DateTimeField(

        auto_now_add=True

    )



    completed_at = models.DateTimeField(

        null=True,

        blank=True

    )



    # --------------------------------------------------------

    # RUN STATISTICS

    # --------------------------------------------------------



    jobs_found = models.PositiveIntegerField(

        default=0

    )



    jobs_analyzed = models.PositiveIntegerField(

        default=0

    )



    jobs_matched = models.PositiveIntegerField(

        default=0

    )



    applications_created = models.PositiveIntegerField(

        default=0

    )



    # --------------------------------------------------------

    # ERROR / EXECUTION INFORMATION

    # --------------------------------------------------------



    error_message = models.TextField(

        blank=True,

        default=""

    )



    execution_summary = models.JSONField(

        default=dict,

        blank=True

    )



    def __str__(self):

        return (

            f"{self.agent.user.username} - "

            f"Agent Run #{self.id} - "

            f"{self.status}"

        )





# ============================================================

# AI JOB AGENT APPLICATION

# ============================================================



class AgentApplication(models.Model):



    STATUS_CHOICES = [

        ("discovered", "Discovered"),

        ("analyzing", "Analyzing"),

        ("recommended", "Recommended"),

        ("approved", "Approved"),

        ("preparing", "Preparing"),

        ("ready_to_apply", "Ready to Apply"),

        ("applied", "Applied"),

        ("skipped", "Skipped"),

        ("rejected", "Rejected"),

        ("failed", "Failed"),

    ]



    # --------------------------------------------------------

    # OWNERSHIP / AGENT RUN

    # --------------------------------------------------------



    agent = models.ForeignKey(

        Agent,

        on_delete=models.CASCADE,

        related_name="agent_applications"

    )



    run = models.ForeignKey(

        AgentRun,

        on_delete=models.SET_NULL,

        null=True,

        blank=True,

        related_name="agent_applications"

    )



    # --------------------------------------------------------

    # JOB

    # --------------------------------------------------------



    job = models.ForeignKey(

        JobListing,

        on_delete=models.CASCADE,

        related_name="agent_applications"

    )



    # --------------------------------------------------------

    # APPLICATION

    # --------------------------------------------------------

    # This remains NULL until an actual JobTrack Application

    # record is created.



    application = models.ForeignKey(

        Application,

        on_delete=models.SET_NULL,

        null=True,

        blank=True,

        related_name="agent_records"

    )



    # Resume used for this specific Agent decision. This is an audit snapshot

    # so changing the Agent's current resume later does not rewrite history.

    selected_resume = models.ForeignKey(

        "Resume",

        on_delete=models.SET_NULL,

        null=True,

        blank=True,

        related_name="agent_application_records",

    )



    # --------------------------------------------------------

    # AI MATCH INFORMATION

    # --------------------------------------------------------



    match_analysis = models.ForeignKey(

        JobMatchAnalysis,

        on_delete=models.SET_NULL,

        null=True,

        blank=True,

        related_name="agent_applications"

    )



    match_score = models.PositiveIntegerField(

        default=0

    )



    recommendation = models.CharField(

        max_length=40,

        blank=True,

        default=""

    )



    recommendation_reason = models.TextField(

        blank=True,

        default=""

    )



    # --------------------------------------------------------

    # JOB SNAPSHOT

    # --------------------------------------------------------

    # Keeps useful information even if the JobListing changes

    # later.



    company = models.CharField(

        max_length=255

    )



    role_title = models.CharField(

        max_length=255

    )



    application_url = models.URLField(

        max_length=1000,

        blank=True,

        default=""

    )



    location = models.CharField(

        max_length=255,

        blank=True,

        default=""

    )



    # --------------------------------------------------------

    # AGENT DECISION

    # --------------------------------------------------------



    status = models.CharField(

        max_length=30,

        choices=STATUS_CHOICES,

        default="discovered"

    )



    skip_reason = models.TextField(

        blank=True,

        default=""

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



    # --------------------------------------------------------

    # DATABASE RULES

    # --------------------------------------------------------



    class Meta:

        ordering = ["-created_at"]



        constraints = [

            models.UniqueConstraint(

                fields=["agent", "job"],

                name="unique_agent_job"

            )

        ]



    def __str__(self):

        return (

            f"{self.agent.user.username} - "

            f"{self.role_title} - "

            f"{self.match_score}%"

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

    # Controls whether normal users are allowed to use Auto-Apply.
    # This is a platform-level switch controlled only by administrators.
    auto_apply_enabled = models.BooleanField(
        default=True
    )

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
