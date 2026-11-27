import os

# ============================================================
# LOCAL OAUTH DEVELOPMENT
# ============================================================

os.environ.setdefault(
    "OAUTHLIB_INSECURE_TRANSPORT",
    "1"
)

from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv


# ============================================================
# BASE DIRECTORY
# ============================================================

BASE_DIR = Path(__file__).resolve().parent.parent


# ============================================================
# ENVIRONMENT
# ============================================================

load_dotenv(BASE_DIR / ".env")


# ============================================================
# SECURITY
# ============================================================

SECRET_KEY = os.getenv(
    "DJANGO_SECRET_KEY",
    "dev-only-change-me-change-this-in-production"
)

DEBUG = os.getenv(
    "DEBUG",
    "True"
).lower() == "true"

ALLOWED_HOSTS = [
    "localhost",
    "127.0.0.1",
]


# ============================================================
# APPLICATIONS
# ============================================================

INSTALLED_APPS = [

    # --------------------------------------------------------
    # Django
    # --------------------------------------------------------

    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    # --------------------------------------------------------
    # REST API
    # --------------------------------------------------------

    "rest_framework",
    "rest_framework_simplejwt",

    # --------------------------------------------------------
    # CORS
    # --------------------------------------------------------

    "corsheaders",

    # --------------------------------------------------------
    # Celery
    # --------------------------------------------------------

    "django_celery_beat",
    "django_celery_results",

    # --------------------------------------------------------
    # Project
    # --------------------------------------------------------

    "tracker",
]


# ============================================================
# MIDDLEWARE
# ============================================================

MIDDLEWARE = [

    "corsheaders.middleware.CorsMiddleware",

    "django.middleware.security.SecurityMiddleware",

    "django.contrib.sessions.middleware.SessionMiddleware",

    "django.middleware.common.CommonMiddleware",

    "django.middleware.csrf.CsrfViewMiddleware",

    "django.contrib.auth.middleware.AuthenticationMiddleware",

    "django.contrib.messages.middleware.MessageMiddleware",

    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]


# ============================================================
# URL / WSGI
# ============================================================

ROOT_URLCONF = "config.urls"

WSGI_APPLICATION = "config.wsgi.application"


# ============================================================
# TEMPLATES
# ============================================================

TEMPLATES = [

    {
        "BACKEND":
            "django.template.backends.django.DjangoTemplates",

        "DIRS": [],

        "APP_DIRS": True,

        "OPTIONS": {

            "context_processors": [

                "django.template.context_processors.debug",

                "django.template.context_processors.request",

                "django.contrib.auth.context_processors.auth",

                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]


# ============================================================
# DATABASE
# ============================================================

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.mysql",
        "NAME": os.getenv("DB_NAME"),
        "USER": os.getenv("DB_USER"),
        "PASSWORD": os.getenv("DB_PASSWORD"),
        "HOST": os.getenv("DB_HOST", "127.0.0.1"),
        "PORT": os.getenv("DB_PORT", "3306"),
        "OPTIONS": {
            "charset": "utf8mb4",
        },
    }
}

# ============================================================
# SESSION
# ============================================================

SESSION_ENGINE = (
    "django.contrib.sessions.backends.db"
)

SESSION_COOKIE_NAME = "jobtrack_session"

SESSION_COOKIE_HTTPONLY = True

SESSION_COOKIE_SAMESITE = "Lax"

SESSION_COOKIE_SECURE = False

SESSION_COOKIE_AGE = 60 * 60 * 24

SESSION_EXPIRE_AT_BROWSER_CLOSE = False


# ============================================================
# CSRF
# ============================================================

CSRF_COOKIE_SAMESITE = "Lax"

CSRF_COOKIE_SECURE = False

CSRF_TRUSTED_ORIGINS = [

    "http://localhost:5173",

    "http://127.0.0.1:5173",

]


# ============================================================
# REST FRAMEWORK
# ============================================================

REST_FRAMEWORK = {

    "DEFAULT_AUTHENTICATION_CLASSES": (

        "rest_framework_simplejwt.authentication.JWTAuthentication",

    ),

    "DEFAULT_PERMISSION_CLASSES": (

        "rest_framework.permissions.IsAuthenticated",

    ),
}


# ============================================================
# JWT
# ============================================================

SIMPLE_JWT = {

    "ACCESS_TOKEN_LIFETIME":
        timedelta(hours=8),

    "REFRESH_TOKEN_LIFETIME":
        timedelta(days=7),

    "ROTATE_REFRESH_TOKENS":
        True,

    "BLACKLIST_AFTER_ROTATION":
        False,
}


# ============================================================
# CORS
# ============================================================

CORS_ALLOWED_ORIGINS = [

    "http://localhost:5173",

    "http://127.0.0.1:5173",

]

CORS_ALLOW_CREDENTIALS = True


# ============================================================
# FRONTEND
# ============================================================

FRONTEND_URL = os.getenv(

    "FRONTEND_URL",

    "http://localhost:5173"

)


# ============================================================
# GOOGLE OAUTH
# ============================================================

GOOGLE_CLIENT_ID = os.getenv(
    "GOOGLE_CLIENT_ID"
)

GOOGLE_CLIENT_SECRET = os.getenv(
    "GOOGLE_CLIENT_SECRET"
)


# ============================================================
# GOOGLE LOGIN
# ============================================================

GOOGLE_LOGIN_REDIRECT_URI = os.getenv(

    "GOOGLE_LOGIN_REDIRECT_URI",

    "http://localhost:8000/api/auth/google/login/callback/"

)


# ============================================================
# GOOGLE CONNECT
# Gmail + Google Calendar
# ============================================================

GOOGLE_CONNECT_REDIRECT_URI = os.getenv(

    "GOOGLE_CONNECT_REDIRECT_URI",

    "http://localhost:8000/api/auth/google/callback/"

)


# ============================================================
# GITHUB OAUTH
# ============================================================

GITHUB_CLIENT_ID = os.getenv(
    "GITHUB_CLIENT_ID"
)

GITHUB_CLIENT_SECRET = os.getenv(
    "GITHUB_CLIENT_SECRET"
)

GITHUB_LOGIN_REDIRECT_URI = os.getenv(

    "GITHUB_LOGIN_REDIRECT_URI",

    "http://localhost:8000/api/auth/github/login/callback/"

)


# ============================================================
# ADZUNA
# ============================================================

ADZUNA_APP_ID = os.getenv(
    "ADZUNA_APP_ID"
)

ADZUNA_APP_KEY = os.getenv(
    "ADZUNA_APP_KEY"
)


# ============================================================
# AI / LLM
# ============================================================

LLM_API_KEY = os.getenv(
    "LLM_API_KEY"
)

GEMINI_API_KEY = os.getenv(
    "GEMINI_API_KEY",
    os.getenv("LLM_API_KEY")
)


# ============================================================
# RAZORPAY
# ============================================================

RAZORPAY_KEY_ID = os.getenv(
    "RAZORPAY_KEY_ID"
)

RAZORPAY_KEY_SECRET = os.getenv(
    "RAZORPAY_KEY_SECRET"
)


# ============================================================
# CELERY
# LOCAL DEVELOPMENT
# ============================================================

# IMPORTANT:
#
# We are NOT using Redis for local development.
#
# Celery tasks will execute immediately in the Django process.
# Therefore:
#
#     task.delay(...)
#
# will NOT try to connect to:
#
#     redis://localhost:6379/0
#
# This fixes your current:
#
#     Error 10061 connecting to localhost:6379
#
# ============================================================

CELERY_TASK_ALWAYS_EAGER = True

CELERY_TASK_EAGER_PROPAGATES = True

CELERY_TASK_STORE_EAGER_RESULT = True


# ============================================================
# CELERY RESULT BACKEND
# ============================================================

# Use Django database instead of Redis.

CELERY_RESULT_BACKEND = "django-db"


# ============================================================
# CELERY BROKER
# ============================================================

# Keep this configured for future production use,
# but it will NOT be required when CELERY_TASK_ALWAYS_EAGER=True.

CELERY_BROKER_URL = os.getenv(

    "REDIS_URL",

    "redis://localhost:6379/0"

)


# ============================================================
# CELERY SERIALIZATION
# ============================================================

CELERY_ACCEPT_CONTENT = [
    "json",
]

CELERY_TASK_SERIALIZER = "json"

CELERY_RESULT_SERIALIZER = "json"


# ============================================================
# CELERY TIMEZONE
# ============================================================

CELERY_TIMEZONE = "Asia/Kolkata"

CELERY_ENABLE_UTC = True


# ============================================================
# EMAIL
# ============================================================

EMAIL_BACKEND = (

    "django.core.mail.backends.smtp.EmailBackend"

)

EMAIL_HOST = os.getenv(

    "EMAIL_HOST",

    "smtp.gmail.com"

)

EMAIL_PORT = int(

    os.getenv(

        "EMAIL_PORT",

        "587"

    )

)

EMAIL_USE_TLS = (

    os.getenv(

        "EMAIL_USE_TLS",

        "True"

    ).lower() == "true"

)

EMAIL_HOST_USER = os.getenv(

    "EMAIL_HOST_USER"

)

EMAIL_HOST_PASSWORD = os.getenv(

    "EMAIL_HOST_PASSWORD"

)

DEFAULT_FROM_EMAIL = os.getenv(

    "DEFAULT_FROM_EMAIL",

    EMAIL_HOST_USER

)


# ============================================================
# STATIC
# ============================================================

STATIC_URL = "static/"


# ============================================================
# MEDIA
# ============================================================

MEDIA_URL = "/media/"

MEDIA_ROOT = BASE_DIR / "media"


# ============================================================
# DEFAULT PRIMARY KEY
# ============================================================

DEFAULT_AUTO_FIELD = (

    "django.db.models.BigAutoField"

)


# ============================================================
# CELERY BEAT
# LOCAL DEVELOPMENT
# ============================================================

# IMPORTANT:
#
# Do NOT run the 15-minute Gmail Celery Beat locally.
#
# Beat requires a broker such as Redis.
#
# Manual Gmail Sync will work without Beat.
#
# ============================================================

CELERY_BEAT_SCHEDULE = {}