"""
Management command: jobs_init

Runs the three catalog-sync jobs synchronously (no Celery broker needed).
Use this on first deploy to fill the pool before the Beat schedule kicks in.

  docker compose exec backend python manage.py jobs_init
  docker compose exec backend python manage.py jobs_init --skip-fx
  docker compose exec backend python manage.py jobs_init --skip-hs
"""
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "First-run pool fill: static catalogs + 365-day FX backfill + HS codes sync"

    def add_arguments(self, parser):
        parser.add_argument("--skip-catalogs", action="store_true", help="Skip static catalog seed")
        parser.add_argument("--skip-fx",       action="store_true", help="Skip FX rate backfill")
        parser.add_argument("--skip-hs",       action="store_true", help="Skip HS codes sync")
        parser.add_argument("--fx-days",  type=int, default=365,    help="FX backfill window (default 365)")

    def handle(self, *args, **options):
        from core.tasks import seed_static_catalogs, sync_fx_rates, sync_hs_codes

        if not options["skip_catalogs"]:
            self.stdout.write("▶  Seeding static catalogs (Incoterms, ContainerTypes, PackageTypes, "
                              "Surcharges, DocumentTypes, CustomsRegimes)…")
            result = seed_static_catalogs.apply()
            self.stdout.write(self.style.SUCCESS(f"   ✓ Static catalogs: {result.result}"))

        if not options["skip_fx"]:
            days = options["fx_days"]
            self.stdout.write(f"▶  Fetching {days}-day FX history from Frankfurter/ECB (top 10 currencies)…")
            result = sync_fx_rates.apply(kwargs={"backfill_days": days})
            self.stdout.write(self.style.SUCCESS(f"   ✓ FX rates: {result.result}"))

        if not options["skip_hs"]:
            self.stdout.write("▶  Syncing HS 2022 codes from GitHub (datasets/harmonized-system)…")
            result = sync_hs_codes.apply()
            self.stdout.write(self.style.SUCCESS(f"   ✓ HS codes: {result.result}"))

        self.stdout.write(self.style.SUCCESS("\n✅  jobs_init complete — Beat schedule will maintain data going forward."))
