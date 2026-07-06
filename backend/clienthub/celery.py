"""
Celery configuration for ClientHub.
Incluye schedule de Celery Beat para tareas periódicas.
"""
import os
from celery import Celery
from celery.schedules import crontab

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "clienthub.settings")

app = Celery("clienthub")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()

# ==============================================================================
# Celery Beat - Tareas programadas
# ==============================================================================
app.conf.beat_schedule = {
    # (17) Semáforo de Riesgo - Diario a las 07:00
    "update-all-risk-statuses": {
        "task": "core.update_all_risk_statuses",
        "schedule": crontab(hour=7, minute=0),
    },
    # (11) Notificaciones de Hitos Retrasados - Diario a las 08:00
    "check-milestones-delayed": {
        "task": "core.check_milestones_delayed",
        "schedule": crontab(hour=8, minute=0),
    },
    # (14) Expiración de Activos - Diario a las 09:00
    "check-expiring-assets": {
        "task": "core.check_expiring_assets",
        "schedule": crontab(hour=9, minute=0),
    },
    # (15) Alerta de Inactividad - Cada lunes a las 08:30
    "check-inactive-clients": {
        "task": "core.check_inactive_clients",
        "schedule": crontab(hour=8, minute=30, day_of_week=1),
    },
    # Verificación de horas imputadas - Cada viernes a las 15:00
    "check-weekly-hours": {
        "task": "core.check_weekly_hours",
        "schedule": crontab(hour=15, minute=0, day_of_week=5),
    },

    # ── JOBS: Catalog synchronization (every 6 hours) ──────────────────────────
    # FX rates: every 6 hours at 00:00, 06:00, 12:00, 18:00 UTC
    "sync-fx-rates-0000": {
        "task": "core.sync_fx_rates",
        "schedule": crontab(hour=0, minute=0),
        "kwargs": {"backfill_days": 3},
    },
    "sync-fx-rates-0600": {
        "task": "core.sync_fx_rates",
        "schedule": crontab(hour=6, minute=0),
        "kwargs": {"backfill_days": 3},
    },
    "sync-fx-rates-1200": {
        "task": "core.sync_fx_rates",
        "schedule": crontab(hour=12, minute=0),
        "kwargs": {"backfill_days": 3},
    },
    "sync-fx-rates-1800": {
        "task": "core.sync_fx_rates",
        "schedule": crontab(hour=18, minute=0),
        "kwargs": {"backfill_days": 3},
    },
    # Static catalogs: every 6 hours (idempotent — only adds/updates entries)
    "seed-static-catalogs-0000": {
        "task": "core.seed_static_catalogs",
        "schedule": crontab(hour=0, minute=0),
    },
    "seed-static-catalogs-0600": {
        "task": "core.seed_static_catalogs",
        "schedule": crontab(hour=6, minute=0),
    },
    "seed-static-catalogs-1200": {
        "task": "core.seed_static_catalogs",
        "schedule": crontab(hour=12, minute=0),
    },
    "seed-static-catalogs-1800": {
        "task": "core.seed_static_catalogs",
        "schedule": crontab(hour=18, minute=0),
    },
    # HS codes: every 6 hours at 00:00, 06:00, 12:00, 18:00 UTC
    "sync-hs-codes-0000": {
        "task": "core.sync_hs_codes",
        "schedule": crontab(hour=0, minute=0),
    },
    "sync-hs-codes-0600": {
        "task": "core.sync_hs_codes",
        "schedule": crontab(hour=6, minute=0),
    },
    "sync-hs-codes-1200": {
        "task": "core.sync_hs_codes",
        "schedule": crontab(hour=12, minute=0),
    },
    "sync-hs-codes-1800": {
        "task": "core.sync_hs_codes",
        "schedule": crontab(hour=18, minute=0),
    },
}
