from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import (
    Application,
    CalendarEvent,
    GoogleCredential,
    JobListing,
    JobPreference,
    Note,
    Notification,
    PendingRegistration,
    PrepPacket,
    RejectionHistory,
    Resume,
    ATSAnalysis,
    JobMatchAnalysis,
    CareerGoal,
    CareerCopilotPlan,
    SavedJob,
    Touchpoint,
    UserProfile,
)


# ============================================================
# USER
# ============================================================

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):

    class Meta:
        model = User

        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
        ]

        read_only_fields = [
            "id",
        ]


# ============================================================
# USER PROFILE
# ============================================================

class UserProfileSerializer(serializers.ModelSerializer):

    user = UserSerializer(read_only=True)

    class Meta:
        model = UserProfile

        fields = [
            "id",
            "user",
            "phone_number",
        ]

        read_only_fields = [
            "id",
            "user",
        ]


# ============================================================
# APPLICATION
# ============================================================

class ApplicationSerializer(serializers.ModelSerializer):

    def validate_selected_resume(self, value):
        if value is not None and value.user_id != self.context["request"].user.id:
            raise serializers.ValidationError("You can only select one of your own resumes.")
        return value

    class Meta:
        model = Application

        fields = [
            "id",
            "company",
            "role_title",
            "status",
            "source",
            "resume_url",
            "selected_resume",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
        ]


# ============================================================
# NOTE
# ============================================================

class NoteSerializer(serializers.ModelSerializer):

    application_company = serializers.CharField(
        source="application.company",
        read_only=True
    )

    class Meta:
        model = Note

        fields = [
            "id",
            "application",
            "application_company",
            "content",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
        ]


# ============================================================
# REJECTION HISTORY
# ============================================================

class RejectionHistorySerializer(serializers.ModelSerializer):

    class Meta:
        model = RejectionHistory

        fields = [
            "id",
            "company",
            "role_title",
            "source",
            "rejection_reason",
            "rejected_at",
        ]

        read_only_fields = [
            "id",
            "rejected_at",
        ]


# ============================================================
# TOUCHPOINT
# ============================================================

class TouchpointSerializer(serializers.ModelSerializer):

    class Meta:
        model = Touchpoint

        fields = [
            "id",
            "application",
            "email_subject",
            "classified_status",
            "received_at",
            "gmail_message_id",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
        ]


# ============================================================
# PREP PACKET
# ============================================================

class PrepPacketSerializer(serializers.ModelSerializer):

    class Meta:
        model = PrepPacket

        fields = [
            "id",
            "application",
            "company_info",
            "generated_questions",
            "ai_generated",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
        ]


# ============================================================
# CALENDAR EVENT
# ============================================================

class CalendarEventSerializer(serializers.ModelSerializer):

    company = serializers.CharField(
        source="application.company",
        read_only=True
    )

    role_title = serializers.CharField(
        source="application.role_title",
        read_only=True
    )

    class Meta:
        model = CalendarEvent

        fields = [
            "id",
            "application",
            "company",
            "role_title",
            "google_event_id",
            "scheduled_at",
            "duration_minutes",
            "title",
            "description",
            "location",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]


# ============================================================
# NOTIFICATION
# ============================================================

class NotificationSerializer(serializers.ModelSerializer):

    related_application_data = ApplicationSerializer(
        source="related_application",
        read_only=True
    )

    class Meta:
        model = Notification

        fields = [
            "id",
            "title",
            "message",
            "notification_type",
            "is_read",
            "related_application",
            "related_application_data",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
        ]


# ============================================================
# JOB LISTING
# ============================================================

class JobListingSerializer(serializers.ModelSerializer):

    class Meta:
        model = JobListing

        fields = [
            "id",
            "adzuna_ref",
            "title",
            "company",
            "location",
            "cached_at",
        ]

        read_only_fields = [
            "id",
            "cached_at",
        ]


# ============================================================
# JOB PREFERENCES
# ============================================================

class JobPreferenceSerializer(serializers.ModelSerializer):

    class Meta:
        model = JobPreference

        fields = [
            "id",
            "interests",
            "location",
            "work_type",
            "onboarding_completed",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]


# ============================================================
# SAVED JOB
# ============================================================

class SavedJobSerializer(serializers.ModelSerializer):

    job = JobListingSerializer(
        read_only=True
    )

    job_id = serializers.PrimaryKeyRelatedField(
        source="job",
        queryset=JobListing.objects.all(),
        write_only=True
    )

    class Meta:
        model = SavedJob

        fields = [
            "id",
            "job",
            "job_id",
            "saved_at",
        ]

        read_only_fields = [
            "id",
            "saved_at",
        ]


# ============================================================
# GOOGLE CREDENTIAL
# ============================================================

class GoogleCredentialSerializer(serializers.ModelSerializer):

    class Meta:
        model = GoogleCredential

        fields = [
            "id",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
        ]


# ============================================================
# PENDING REGISTRATION
# ============================================================

class PendingRegistrationSerializer(serializers.ModelSerializer):

    class Meta:
        model = PendingRegistration

        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "verification_token",
            "created_at",
            "expires_at",
        ]

        read_only_fields = [
            "id",
            "verification_token",
            "created_at",
        ]


# ============================================================
# ATS ANALYSIS HISTORY
# ============================================================

class ATSAnalysisSerializer(serializers.ModelSerializer):

    class Meta:
        model = ATSAnalysis
        fields = [
            "id",
            "resume",
            "application",
            "job_description",
            "score",
            "keyword_score",
            "experience_score",
            "skills_score",
            "education_score",
            "summary",
            "matched_keywords",
            "missing_keywords",
            "important_requirements",
            "strengths",
            "improvements",
            "bullet_suggestions",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "created_at",
        ]



# ============================================================
# AI JOB MATCH
# ============================================================

class JobMatchAnalysisSerializer(serializers.ModelSerializer):

    class Meta:
        model = JobMatchAnalysis
        fields = [
            "id",
            "resume",
            "application",
            "job_title",
            "company",
            "job_description",
            "job_url",
            "location",
            "overall_score",
            "skills_score",
            "experience_score",
            "projects_score",
            "education_score",
            "keyword_score",
            "matched_skills",
            "missing_skills",
            "important_requirements",
            "strengths",
            "concerns",
            "recommendation",
            "recommendation_reason",
            "score_explanation",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


# ============================================================
# AI CAREER COPILOT
# ============================================================

class CareerGoalSerializer(serializers.ModelSerializer):

    class Meta:
        model = CareerGoal
        fields = [
            "id",
            "target_role",
            "target_date",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class CareerCopilotPlanSerializer(serializers.ModelSerializer):

    goal = CareerGoalSerializer(read_only=True)

    class Meta:
        model = CareerCopilotPlan
        fields = [
            "id",
            "goal",
            "readiness_score",
            "summary",
            "skill_gaps",
            "recommended_roles",
            "weekly_plan",
            "interview_plan",
            "follow_up_recommendations",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


# ============================================================
# AI RESUME BUILDER
# ============================================================

class ResumeSerializer(serializers.ModelSerializer):

    class Meta:
        model = Resume

        fields = [
            "id",
            "title",
            "data",
            "original_file_name",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]


# ============================================================
# RESUME IMPORT
# ============================================================

class ResumeImportSerializer(serializers.Serializer):

    file = serializers.FileField()

    def validate_file(self, value):

        allowed_extensions = [
            ".pdf",
            ".docx",
        ]

        filename = value.name.lower()

        if not any(
            filename.endswith(extension)
            for extension in allowed_extensions
        ):
            raise serializers.ValidationError(
                "Only PDF and DOCX files are supported."
            )

        max_file_size = 10 * 1024 * 1024

        if value.size > max_file_size:
            raise serializers.ValidationError(
                "File size must not exceed 10 MB."
            )

        return value
