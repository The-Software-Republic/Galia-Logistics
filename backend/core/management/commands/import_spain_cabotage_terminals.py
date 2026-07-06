from __future__ import annotations

from django.core.management.base import BaseCommand
from django.db import transaction

from core.models import Location


TERMINALS = [
    ("ESBCN", "Barcelona Ferry Terminal", "BCN-FERRY", "Barcelona", "Spain", "Mainland cabotage and Balearic freight ferry terminal."),
    ("ESPMI", "Palma Ferry Terminal", "PMI-FERRY", "Palma", "Spain", "Balearic freight ferry terminal."),
    ("ESALC", "Alicante Freight Ferry Terminal", "ALC-FERRY", "Alicante", "Spain", "Freight ferry terminal for Balearic services."),
    ("ESVLC", "Valencia Ferry Terminal", "VLC-FERRY", "Valencia", "Spain", "Freight ferry terminal for Balearic and Canary services."),
    ("ESALG", "Algeciras Ferry Terminal", "ALG-FERRY", "Algeciras", "Spain", "Strait of Gibraltar freight ferry terminal."),
    ("ESHUE", "Huelva Ferry Terminal", "HUE-FERRY", "Huelva", "Spain", "Canary freight ferry terminal."),
    ("ESCAD", "Cádiz Ferry Terminal", "CAD-FERRY", "Cádiz", "Spain", "Canary freight ferry terminal."),
    ("ESLPA", "Las Palmas Ferry Terminal", "LPA-FERRY", "Las Palmas de Gran Canaria", "Spain", "Inter-island and mainland freight ferry terminal."),
    ("ESTCI", "Santa Cruz de Tenerife Ferry Terminal", "TCI-FERRY", "Santa Cruz de Tenerife", "Spain", "Inter-island and mainland freight ferry terminal."),
    ("ESIBZ", "Ibiza Freight Ferry Terminal", "IBZ-FERRY", "Ibiza", "Spain", "Balearic freight ferry terminal."),
    ("ESMAH", "Mahón Ferry Terminal", "MAH-FERRY", "Mahón", "Spain", "Balearic freight ferry terminal."),
]


class Command(BaseCommand):
    help = "Seed Spanish cabotage ferry terminals as child locations under known Spanish ports."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="Parse without saving.")

    def handle(self, *args, **options):
        dry_run = options["dry_run"]
        created = 0
        updated = 0
        skipped = 0

        with transaction.atomic():
            for parent_code, name, terminal_code, city, country, note in TERMINALS:
                parent = Location.objects.filter(unlocode=parent_code, location_type=Location.LocationType.PORT).order_by("id").first()
                if parent is None:
                    skipped += 1
                    continue
                defaults = {
                    "name": name,
                    "mode": Location.Mode.CABOTAGE,
                    "parent_location": parent,
                    "operator_party": None,
                    "operator_name": "",
                    "contact_name": "",
                    "contact_email": "",
                    "contact_phone": "",
                    "website": "",
                    "country": parent.country or "ES",
                    "state_province": parent.state_province,
                    "city": city,
                    "coordinates": parent.coordinates,
                    "postal_code": parent.postal_code,
                    "address": note,
                    "unlocode": parent.unlocode,
                    "iata_code": "",
                    "scac_code": "",
                    "terminal_code": terminal_code,
                    "location_type": Location.LocationType.SEAPORT_TERMINAL,
                    "is_active": True,
                    "notes": f"Cabotage terminal for Spain/Balearics/Canaries; parent port: {parent.name}; source: operational ferry freight linkage.",
                }
                if not dry_run:
                    _, is_created = Location.objects.update_or_create(terminal_code=terminal_code, defaults=defaults)
                    if is_created:
                        created += 1
                    else:
                        updated += 1
                else:
                    if Location.objects.filter(terminal_code=terminal_code).exists():
                        updated += 1
                    else:
                        created += 1

        self.stdout.write(self.style.SUCCESS(f"Imported/updated {created + updated} Spanish cabotage terminals; created={created}; updated={updated}; skipped={skipped}."))
