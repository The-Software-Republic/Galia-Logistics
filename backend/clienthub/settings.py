"""
Django settings for Galia Logistics.
Stack: Django 5.x, PostgreSQL 15, Redis 7, Celery, MinIO, WeasyPrint
"""
import os
from pathlib import Path
from datetime import timedelta

BASE_DIR = Path(__file__).resolve().parent.parent

# --- Security ---
SECRET_KEY = os.environ.get("SECRET_KEY", "insecure-dev-key")
DEBUG = os.environ.get("DEBUG", "0") == "1"
ALLOWED_HOSTS = os.environ.get("ALLOWED_HOSTS", "localhost,127.0.0.1,mac-juan.ts.thebatch.one").split(",")
DEMO_MODE = os.environ.get("DEMO_MODE", "false").lower() == "true"

# --- Application Definition ---
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Third party
    "rest_framework",
    # "drf_spectacular",  # TODO: Fix schema generation error - enable in next session
    "corsheaders",
    "django_filters",
    "django_celery_beat",
    "storages",
    "social_django",  # OAuth2 / Social Auth
    # Local
    "core",
]

MIDDLEWARE = [
    "core.middleware.RateLimitMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "core.middleware.AuditUserMiddleware",
    "core.i18n_middleware.I18nMiddleware",  # EPIC-11: Language detection
    "core.i18n_middleware.RTLMiddleware",   # EPIC-11: RTL support
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "core.middleware.SecurityHeadersMiddleware",
]

ROOT_URLCONF = "clienthub.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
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

WSGI_APPLICATION = "clienthub.wsgi.application"

# --- Database (PostgreSQL 15) ---
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": os.environ.get("DATABASE_NAME", "galia_db"),
        "USER": os.environ.get("DATABASE_USER", "galia_user"),
        "PASSWORD": os.environ.get("DATABASE_PASSWORD", "galia_pass"),
        "HOST": os.environ.get("DATABASE_HOST", "postgres-ha.infra-postgres.svc.cluster.local"),
        "PORT": int(os.environ.get("DATABASE_PORT", 5432)),
        "CONN_MAX_AGE": 600,
        "OPTIONS": {
            "connect_timeout": 10,
        }
    }
}

# --- Cache (Redis) ---
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.redis.RedisCache",
        "LOCATION": os.environ.get("REDIS_URL", "redis://localhost:6379/0"),
    }
}

# --- Auth ---
AUTH_USER_MODEL = "core.User"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# --- Internationalization ---
LANGUAGE_CODE = "es-es"
TIME_ZONE = "Europe/Madrid"
USE_I18N = True
USE_TZ = True

# --- Static & Media ---
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

# --- MinIO / S3 Storage (Django 5.x STORAGES dict) ---
AWS_ACCESS_KEY_ID = os.environ.get("MINIO_ROOT_USER", "minioadmin")
AWS_SECRET_ACCESS_KEY = os.environ.get("MINIO_ROOT_PASSWORD", "minioadmin")
AWS_STORAGE_BUCKET_NAME = os.environ.get("MINIO_BUCKET", "clienthub-media")
AWS_S3_ENDPOINT_URL = os.environ.get("MINIO_ENDPOINT", "http://localhost:9000")
AWS_S3_CUSTOM_DOMAIN = os.environ.get("MINIO_PUBLIC_ENDPOINT", "localhost:9000") + "/" + AWS_STORAGE_BUCKET_NAME
AWS_S3_URL_PROTOCOL = "http:"
AWS_S3_USE_SSL = os.environ.get("MINIO_USE_SSL", "false").lower() == "true"
AWS_S3_FILE_OVERWRITE = False
AWS_DEFAULT_ACL = None
AWS_QUERYSTRING_AUTH = False

STORAGES = {
    "default": {
        "BACKEND": "storages.backends.s3boto3.S3Boto3Storage",
    },
    "staticfiles": {
        "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage",
    },
}

# --- Django REST Framework ---
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
    ),
    "DEFAULT_FILTER_BACKENDS": (
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ),
    "DEFAULT_PAGINATION_CLASS": "clienthub.pagination.StandardPagination",
    "PAGE_SIZE": 10000,  # Removed artificial cap - show all available data
    # "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",  # disabled: drf_spectacular not in INSTALLED_APPS (see TODO above)
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Galia Logistics API",
    "DESCRIPTION": "ERP for freight forwarding operations",
    "VERSION": "1.0.0",
    "SERVERS": [
        {"url": "http://localhost:8085", "description": "Local Development"},
        {"url": "https://api.galia-logistics.com", "description": "Production"},
    ],
    "CONTACT": {
        "name": "Galia Logistics Support",
        "email": "support@galia-logistics.com",
    },
    "LICENSE": {"name": "Proprietary"},
}

# --- Simple JWT ---
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(hours=2),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "SIGNING_KEY": os.environ.get("JWT_SECRET_KEY", SECRET_KEY),
    "AUTH_HEADER_TYPES": ("Bearer",),
}

# --- Celery ---
CELERY_BROKER_URL = os.environ.get("CELERY_BROKER_URL", "redis://localhost:6379/0")
CELERY_RESULT_BACKEND = os.environ.get("CELERY_RESULT_BACKEND", "redis://localhost:6379/1")
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TASK_SERIALIZER = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_TIMEZONE = TIME_ZONE
CELERY_BEAT_SCHEDULER = "django_celery_beat.schedulers:DatabaseScheduler"

# --- Email (Facturación) ---
EMAIL_BACKEND = os.environ.get("EMAIL_BACKEND", "django.core.mail.backends.console.EmailBackend")
EMAIL_HOST = os.environ.get("EMAIL_HOST", "")
EMAIL_PORT = int(os.environ.get("EMAIL_PORT", "587"))
EMAIL_HOST_USER = os.environ.get("EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = os.environ.get("EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = os.environ.get("EMAIL_USE_TLS", "True") == "True"
DEFAULT_FROM_EMAIL = os.environ.get("DEFAULT_FROM_EMAIL", "facturacion@galialogistics.com")

# --- CORS (Development) ---
CORS_ALLOW_ALL_ORIGINS = DEBUG
CORS_ALLOWED_ORIGINS = [] if DEBUG else [
    "http://localhost:5173",
]

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# --- Security Hardening ---
# Protección contra sesiones HTTP en producción
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "DENY"

if not DEBUG:
    # SSL: desactivado hasta tener certificado válido (Let's Encrypt)
    # Activar cuando se configure HTTPS con cert válido:
    # SECURE_SSL_REDIRECT = True
    # SECURE_HSTS_SECONDS = 31536000
    # SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    # SECURE_HSTS_PRELOAD = True
    # SESSION_COOKIE_SECURE = True
    # CSRF_COOKIE_SECURE = True
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

# Limitar tamaño de upload (50MB)
DATA_UPLOAD_MAX_MEMORY_SIZE = 52428800
FILE_UPLOAD_MAX_MEMORY_SIZE = 52428800

# --- Logging ---
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "verbose": {
            "format": "[{asctime}] {levelname} {name} {message}",
            "style": "{",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "verbose",
        },
    },
    "loggers": {
        "core": {
            "handlers": ["console"],
            "level": "INFO",
            "propagate": False,
        },
        "django.security": {
            "handlers": ["console"],
            "level": "WARNING",
            "propagate": False,
        },
    },
}

# --- Keycloak (OIDC) ---
KEYCLOAK_ISSUER_URL = os.environ.get("OIDC_ISSUER_URL", "").rstrip("/")
KEYCLOAK_CLIENT_ID = os.environ.get("OIDC_CLIENT_ID", "")
KEYCLOAK_CLIENT_SECRET = os.environ.get("OIDC_CLIENT_SECRET", "")
KEYCLOAK_TOKEN_URL = os.environ.get(
    "KEYCLOAK_TOKEN_URL",
    f"{KEYCLOAK_ISSUER_URL}/protocol/openid-connect/token" if KEYCLOAK_ISSUER_URL else "",
)

# OAuth2 / Social Auth with Keycloak
AUTHENTICATION_BACKENDS = (
    "django.contrib.auth.backends.ModelBackend",
    "social_core.backends.keycloak.KeycloakOAuth2",
)

SOCIAL_AUTH_KEYCLOAK_KEY = os.environ.get("KEYCLOAK_CLIENT_ID", "galia-logistics")
SOCIAL_AUTH_KEYCLOAK_SECRET = os.environ.get("KEYCLOAK_CLIENT_SECRET", "OXdVadGCYBxqn5dOTm3dxP72dUeqds1m")
SOCIAL_AUTH_KEYCLOAK_PUBLIC_KEY = None
SOCIAL_AUTH_KEYCLOAK_ALGORITHM = "RS256"
SOCIAL_AUTH_KEYCLOAK_AUTHORIZATION_URL = "https://auth.thesoftwarerepublic.com/realms/tsr/protocol/openid-connect/auth"
SOCIAL_AUTH_KEYCLOAK_ACCESS_TOKEN_URL = "https://auth.thesoftwarerepublic.com/realms/tsr/protocol/openid-connect/token"
SOCIAL_AUTH_KEYCLOAK_USERINFO_URL = "https://auth.thesoftwarerepublic.com/realms/tsr/protocol/openid-connect/userinfo"

SOCIAL_AUTH_PIPELINE = (
    "social_core.pipeline.auth.auth_allowed",
    "social_core.pipeline.auth.social_uid_from_userdata",
    "social_core.pipeline.user.get_username",
    "social_core.pipeline.auth.social_user_details",
    "social_core.pipeline.user.create_user",
    "social_core.pipeline.social_auth.associate_user",
    "social_core.pipeline.social_auth.load_extra_data",
    "social_core.pipeline.user.user_details",
    "core.oauth_pipeline.sync_keycloak_roles_to_django",
)

SOCIAL_AUTH_URL_NAMESPACE = "social"
SOCIAL_AUTH_RAISE_EXCEPTIONS = False
