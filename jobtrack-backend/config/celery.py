import os

from celery import Celery


# ============================================================
# DJANGO SETTINGS
# ============================================================

os.environ.setdefault(
    "DJANGO_SETTINGS_MODULE",
    "config.settings",
)


# ============================================================
# CELERY APP
# ============================================================

app = Celery(
    "config",
)


# ============================================================
# LOAD DJANGO CELERY SETTINGS
# ============================================================

app.config_from_object(
    "django.conf:settings",
    namespace="CELERY",
)


# ============================================================
# DISCOVER DJANGO TASKS
# ============================================================

app.autodiscover_tasks(
    [
        "tracker",
    ]
)