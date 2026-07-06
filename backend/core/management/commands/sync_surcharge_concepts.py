"""
Mirror the surcharge catalog (Reference Data) into Cost Concepts (RateConcept)
as read-only system concepts, so they can be added as tariff pricing lines.
Idempotent — safe to run repeatedly (also wired into the 6h catalog jobs).
"""
from django.core.management.base import BaseCommand
from core.models import SurchargeCatalog, RateConcept


# SurchargeCatalog.Unit -> RateConcept.ChargeUnit
UNIT_MAP = {
    "per_bl": RateConcept.ChargeUnit.BL,
    "per_container": RateConcept.ChargeUnit.CONTAINER,
    "per_teu": RateConcept.ChargeUnit.CONTAINER,
    "per_kg": RateConcept.ChargeUnit.KG,
    "per_cbm": RateConcept.ChargeUnit.CBM,
    "flat": RateConcept.ChargeUnit.FIXED,
    "percent": RateConcept.ChargeUnit.FIXED,
}


class Command(BaseCommand):
    help = "Mirror SurchargeCatalog entries into RateConcept as read-only system concepts."

    def handle(self, *args, **options):
        created = updated = 0
        for s in SurchargeCatalog.objects.filter(is_active=True):
            default_unit = UNIT_MAP.get(s.unit, RateConcept.ChargeUnit.FIXED)
            note = f"Surcharge catalog: {s.code}. Mode: {s.mode or 'ALL'}. Unit: {s.get_unit_display()}."
            concept, was_created = RateConcept.objects.update_or_create(
                code=s.code,
                defaults={
                    "name": s.name,
                    "category": "surcharge",
                    "default_unit": default_unit,
                    "is_system": True,
                    "is_active": s.is_active,
                    "notes": note,
                },
            )
            created += was_created
            updated += not was_created

        self.stdout.write(self.style.SUCCESS(
            f"✅ Surcharge concepts synced: {created} created, {updated} updated."
        ))
