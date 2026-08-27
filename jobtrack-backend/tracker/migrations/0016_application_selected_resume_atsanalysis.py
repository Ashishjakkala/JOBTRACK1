from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("tracker", "0015_alter_resume_options_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="application",
            name="selected_resume",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="applications_using_resume",
                to="tracker.resume",
            ),
        ),
        migrations.CreateModel(
            name="ATSAnalysis",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("job_description", models.TextField()),
                ("score", models.PositiveIntegerField(default=0)),
                ("keyword_score", models.PositiveIntegerField(default=0)),
                ("experience_score", models.PositiveIntegerField(default=0)),
                ("skills_score", models.PositiveIntegerField(default=0)),
                ("education_score", models.PositiveIntegerField(default=0)),
                ("summary", models.TextField(blank=True, default="")),
                ("matched_keywords", models.JSONField(blank=True, default=list)),
                ("missing_keywords", models.JSONField(blank=True, default=list)),
                ("important_requirements", models.JSONField(blank=True, default=list)),
                ("strengths", models.JSONField(blank=True, default=list)),
                ("improvements", models.JSONField(blank=True, default=list)),
                ("bullet_suggestions", models.JSONField(blank=True, default=list)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("application", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="ats_analyses", to="tracker.application")),
                ("resume", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="ats_analyses", to="tracker.resume")),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="ats_analyses", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["-created_at"]},
        ),
    ]
