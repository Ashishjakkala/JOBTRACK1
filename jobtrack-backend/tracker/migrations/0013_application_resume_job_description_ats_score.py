from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("tracker", "0012_resume")]
    operations = [
        migrations.AddField(model_name="application", name="job_description", field=models.TextField(blank=True)),
        migrations.AddField(model_name="application", name="ats_score", field=models.PositiveIntegerField(blank=True, null=True)),
        migrations.AddField(model_name="application", name="resume", field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="applications_using_resume", to="tracker.resume")),
    ]
