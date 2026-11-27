from rest_framework import serializers

from .models import (
    Agent,
    AgentRun,
    AgentApplication,
)


# ============================================================
# AGENT
# ============================================================

class AgentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Agent

        fields = [
            "id",
            "enabled",
            "auto_apply_enabled",
            "minimum_match_score",
            "daily_application_limit",
            "target_roles",
            "locations",
            "work_type",
            "avoid_duplicates",
            "skip_existing_applications",
            "skip_rejected_jobs",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate_minimum_match_score(self, value):

        if value < 0 or value > 100:
            raise serializers.ValidationError(
                "Minimum match score must be between 0 and 100."
            )

        return value

    def validate_daily_application_limit(self, value):

        if value < 1:
            raise serializers.ValidationError(
                "Daily application limit must be at least 1."
            )

        if value > 100:
            raise serializers.ValidationError(
                "Daily application limit cannot exceed 100."
            )

        return value

    def validate_target_roles(self, value):

        if value is None:
            return []

        if not isinstance(value, list):
            raise serializers.ValidationError(
                "Target roles must be a list."
            )

        cleaned = []

        for role in value:

            role = str(role).strip()

            if role:
                cleaned.append(role[:255])

        return cleaned[:10]

    def validate_locations(self, value):

        if value is None:
            return []

        if not isinstance(value, list):
            raise serializers.ValidationError(
                "Locations must be a list."
            )

        cleaned = []

        for location in value:

            location = str(location).strip()

            if location:
                cleaned.append(location[:150])

        return cleaned[:10]

    def validate_work_type(self, value):

        if value is None:
            return ""

        return str(value).strip()[:50]


# ============================================================
# AGENT RUN
# ============================================================

class AgentRunSerializer(serializers.ModelSerializer):

    class Meta:
        model = AgentRun

        fields = [
            "id",
            "status",
            "started_at",
            "completed_at",
            "jobs_found",
            "jobs_analyzed",
            "jobs_matched",
            "applications_created",
            "error_message",
            "execution_summary",
        ]

        read_only_fields = fields


# ============================================================
# AGENT APPLICATION
# ============================================================

class AgentApplicationSerializer(serializers.ModelSerializer):

    job_title = serializers.CharField(
        source="role_title",
        read_only=True
    )

    job_company = serializers.CharField(
        source="company",
        read_only=True
    )

    job_url = serializers.CharField(
        source="application_url",
        read_only=True
    )

    class Meta:
        model = AgentApplication

        fields = [
            "id",
            "run",
            "job",
            "application",
            "match_analysis",
            "match_score",
            "recommendation",
            "recommendation_reason",
            "company",
            "role_title",
            "job_title",
            "job_company",
            "application_url",
            "job_url",
            "location",
            "status",
            "skip_reason",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields