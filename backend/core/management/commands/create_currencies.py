"""
Create currencies via API POST /api/currencies/
Currencies: EUR, USD, GBP, CNY, SGD (extracted from tariff currency field)
Usage: python manage.py create_currencies [--api-base-url http://localhost:8000]
"""
import os
import json
import requests
from decimal import Decimal
from django.core.management.base import BaseCommand
from core.models import Currency


CURRENCY_DATA = [
    {"code": "EUR", "name": "Euro", "symbol": "€"},
    {"code": "USD", "name": "US Dollar", "symbol": "$"},
    {"code": "GBP", "name": "British Pound", "symbol": "£"},
    {"code": "CNY", "name": "Chinese Yuan", "symbol": "¥"},
    {"code": "SGD", "name": "Singapore Dollar", "symbol": "$"},
]


class Command(BaseCommand):
    help = "Create currencies via POST /api/currencies/ and save to database"

    def add_arguments(self, parser):
        parser.add_argument(
            "--api-base-url",
            type=str,
            default=os.getenv("API_BASE_URL", "http://localhost:8000"),
            help="Base URL for API (default: http://localhost:8000)",
        )
        parser.add_argument(
            "--skip-api",
            action="store_true",
            help="Skip API calls, only create in database",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Print what would be created without creating",
        )

    def handle(self, *args, **options):
        api_base_url = options["api_base_url"].rstrip("/")
        skip_api = options["skip_api"]
        dry_run = options["dry_run"]

        if dry_run:
            self.stdout.write(self.style.WARNING("DRY RUN MODE - no changes will be made"))

        self.stdout.write(f"\n📱 Creating currencies ({len(CURRENCY_DATA)} total)...")

        currency_ids = {}
        created_count = 0
        skipped_count = 0
        error_count = 0

        for currency_data in CURRENCY_DATA:
            code = currency_data["code"]
            name = currency_data["name"]
            symbol = currency_data["symbol"]

            # Check if already exists
            existing = Currency.objects.filter(code=code).first()
            if existing:
                self.stdout.write(
                    self.style.WARNING(f"  ⚠️  {code} ({name}): already exists (id={existing.id})")
                )
                currency_ids[code] = str(existing.id)
                skipped_count += 1
                continue

            if dry_run:
                self.stdout.write(f"  📄 {code} ({name}): would create")
                continue

            # Create via API if not skipping
            if not skip_api:
                try:
                    api_url = f"{api_base_url}/api/currencies/"
                    payload = {"code": code, "name": name, "symbol": symbol, "is_active": True}

                    self.stdout.write(f"  🌐 POST {api_url}")
                    response = requests.post(api_url, json=payload, timeout=10)

                    if response.status_code in [200, 201]:
                        result = response.json()
                        currency_id = result.get("id")
                        currency_ids[code] = currency_id
                        self.stdout.write(
                            self.style.SUCCESS(f"  ✅ {code} ({name}): created (id={currency_id})")
                        )
                        created_count += 1
                    else:
                        self.stdout.write(
                            self.style.ERROR(
                                f"  ❌ {code} ({name}): API error {response.status_code}"
                            )
                        )
                        error_count += 1
                except requests.RequestException as e:
                    self.stdout.write(
                        self.style.ERROR(f"  ❌ {code} ({name}): request error: {e}")
                    )
                    error_count += 1
            else:
                # Create directly in database
                try:
                    currency, created = Currency.objects.get_or_create(
                        code=code,
                        defaults={
                            "name": name,
                            "symbol": symbol,
                            "is_active": True,
                        },
                    )
                    currency_ids[code] = str(currency.id)
                    if created:
                        self.stdout.write(
                            self.style.SUCCESS(f"  ✅ {code} ({name}): created (id={currency.id})")
                        )
                        created_count += 1
                    else:
                        self.stdout.write(
                            self.style.WARNING(f"  ⚠️  {code} ({name}): already exists")
                        )
                        skipped_count += 1
                except Exception as e:
                    self.stdout.write(
                        self.style.ERROR(f"  ❌ {code} ({name}): database error: {e}")
                    )
                    error_count += 1

        # Print summary
        self.stdout.write("\n" + "=" * 60)
        self.stdout.write(self.style.SUCCESS(f"✅ Created: {created_count}"))
        self.stdout.write(self.style.WARNING(f"⚠️  Skipped: {skipped_count}"))
        if error_count > 0:
            self.stdout.write(self.style.ERROR(f"❌ Errors: {error_count}"))

        # Output currency_ids as JSON
        self.stdout.write("\n📋 Currency IDs:")
        self.stdout.write(json.dumps(currency_ids, indent=2))

        return json.dumps(currency_ids)
