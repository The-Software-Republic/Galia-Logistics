from __future__ import annotations

from datetime import date, datetime, timedelta, time

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from core.models import (
    Cargo,
    Container,
    EventTracking,
    Location,
    Milestone,
    Party,
    PartyRole,
    Package,
    Route,
    Shipment,
    ShipmentContainer,
    ShippingInstruction,
    BillOfLading,
    Booking,
)


TODAY = date.today()


def _location(*, name: str | None = None, unlocode: str | None = None, terminal_code: str | None = None, location_type: str | None = None, country: str | None = None):
    qs = Location.objects.all()
    if unlocode:
        qs = qs.filter(unlocode=unlocode)
    if terminal_code:
        qs = qs.filter(terminal_code=terminal_code)
    if name:
        qs = qs.filter(name=name)
    if location_type:
        qs = qs.filter(location_type=location_type)
    if country:
        qs = qs.filter(country=country)
    return qs.first()


def _party_role(code: str) -> PartyRole:
    return PartyRole.objects.get(code=code)


def _ensure_party(name: str, *, country: str, city: str, website: str = "", tax_id: str = "", roles: tuple[str, ...] = (), notes: str = "") -> Party:
    party, _ = Party.objects.update_or_create(
        name=name,
        defaults={
            "entity_type": Party.EntityType.COMPANY,
            "legal_name": name,
            "trade_name": name,
            "country": country,
            "city": city,
            "website": website,
            "tax_id": tax_id,
            "billing_profile": Party.BillingProfile.STANDARD,
            "is_branch": False,
            "is_active": True,
            "notes": notes,
        },
    )
    if roles:
        party.roles.set([_party_role(code) for code in roles])
    return party


def _purge_schedules():
    # Delete leaf records first because most FKs use PROTECT.
    EventTracking.objects.all().delete()
    Milestone.objects.all().delete()
    ShippingInstruction.objects.all().delete()
    BillOfLading.objects.all().delete()
    ShipmentContainer.objects.all().delete()
    Package.objects.all().delete()
    Cargo.objects.all().delete()
    Container.objects.all().delete()
    Shipment.objects.all().delete()


class Command(BaseCommand):
    help = "Reset schedules and seed a Valencia multimodal route matrix with real carriers and correspondents."

    def handle(self, *args, **options):
        with transaction.atomic():
            self.stdout.write(self.style.WARNING("Deactivating existing routes..."))
            Route.objects.update(is_active=False)
            self.stdout.write(self.style.WARNING("Purging existing schedules..."))
            _purge_schedules()

            self.stdout.write(self.style.WARNING("Ensuring carrier and correspondent parties..."))
            carriers = {
                "sea_export": _ensure_party(
                    "A.P. Moller - Maersk",
                    country="DK",
                    city="Copenhagen",
                    website="https://www.maersk.com",
                    roles=("ocean_carrier",),
                    notes="Global ocean carrier used as demo carrier for export sea schedules.",
                ),
                "sea_import": _ensure_party(
                    "Mediterranean Shipping Company (MSC)",
                    country="CH",
                    city="Geneva",
                    website="https://www.msc.com",
                    roles=("ocean_carrier",),
                    notes="Global ocean carrier used as demo carrier for import sea schedules.",
                ),
                "air_export": _ensure_party(
                    "Lufthansa Cargo",
                    country="DE",
                    city="Frankfurt am Main",
                    website="https://www.lufthansa-cargo.com",
                    roles=("air_cargo_carrier",),
                    notes="Air cargo carrier used for export air schedules.",
                ),
                "air_import": _ensure_party(
                    "Emirates SkyCargo",
                    country="AE",
                    city="Dubai",
                    website="https://www.skycargo.com",
                    roles=("air_cargo_carrier",),
                    notes="Air cargo carrier used for import air schedules.",
                ),
                "rail_export": _ensure_party(
                    "Renfe Mercancías",
                    country="ES",
                    city="Madrid",
                    website="https://www.renfe.com/es/en",
                    roles=("rail_operator",),
                    notes="Rail operator used for export rail schedules.",
                ),
                "rail_import": _ensure_party(
                    "DB Cargo",
                    country="DE",
                    city="Mainz",
                    website="https://www.dbcargo.com",
                    roles=("rail_operator",),
                    notes="Rail operator used for import rail schedules.",
                ),
                "road_export": _ensure_party(
                    "Dachser SE",
                    country="DE",
                    city="Kempten",
                    website="https://www.dachser.com",
                    roles=("road_carrier",),
                    notes="Road carrier used for export road schedules.",
                ),
                "road_import": _ensure_party(
                    "DHL Freight",
                    country="DE",
                    city="Bonn",
                    website="https://www.dhl.com/global-en/home/our-divisions/freight.html",
                    roles=("road_carrier",),
                    notes="Road carrier used for import road schedules.",
                ),
                "cabotage_export": _ensure_party(
                    "Baleària",
                    country="ES",
                    city="Dénia",
                    website="https://www.balearia.com",
                    roles=("feeder", "cabotage"),
                    notes="Ferry/cabotage operator used for Balearic schedules.",
                ),
                "cabotage_import": _ensure_party(
                    "Trasmed GLE",
                    country="ES",
                    city="Barcelona",
                    website="https://www.trasmed.com",
                    roles=("feeder", "cabotage"),
                    notes="Ferry/cabotage operator used for Balearic schedules.",
                ),
            }

            correspondents = {
                "cn": _ensure_party(
                    "Sinotrans Limited",
                    country="CN",
                    city="Beijing",
                    website="https://en.sinotrans.com",
                    roles=("freight_forwarder",),
                    notes="Preferred destination correspondent for China export lanes.",
                ),
                "ma": _ensure_party(
                    "CEVA Logistics Morocco",
                    country="MA",
                    city="Casablanca",
                    website="https://www.cevalogistics.com",
                    roles=("freight_forwarder",),
                    notes="Preferred origin correspondent for Morocco import lanes.",
                ),
                "de": _ensure_party(
                    "Kuehne+Nagel Germany",
                    country="DE",
                    city="Hamburg",
                    website="https://www.kuehne-nagel.com",
                    roles=("freight_forwarder",),
                    notes="Preferred correspondent for German gateways.",
                ),
                "es": _ensure_party(
                    "Kuehne+Nagel España",
                    country="ES",
                    city="Madrid",
                    website="https://es.kuehne-nagel.com",
                    roles=("freight_forwarder",),
                    notes="Preferred correspondent for Spanish gateways.",
                ),
                "fr": _ensure_party(
                    "GEODIS France",
                    country="FR",
                    city="Levallois-Perret",
                    website="https://geodis.com",
                    roles=("freight_forwarder",),
                    notes="Preferred correspondent for French rail/road lanes.",
                ),
                "ae": _ensure_party(
                    "Kuehne+Nagel UAE",
                    country="AE",
                    city="Dubai",
                    website="https://www.kuehne-nagel.com",
                    roles=("freight_forwarder",),
                    notes="Preferred correspondent for Middle East air lanes.",
                ),
                "us": _ensure_party(
                    "Expeditors International",
                    country="US",
                    city="Seattle",
                    website="https://www.expeditors.com",
                    roles=("freight_forwarder",),
                    notes="Preferred correspondent for US air and sea lanes.",
                ),
                "fr2": _ensure_party(
                    "Rhenus Logistics España",
                    country="ES",
                    city="Barcelona",
                    website="https://www.rhenus.com",
                    roles=("freight_forwarder",),
                    notes="Preferred correspondent for Iberian cabotage/road connections.",
                ),
            }

            self.stdout.write(self.style.WARNING("Building Valencia route matrix..."))

            valencia_sea = _location(unlocode="ESVLC", location_type="PORT", country="ES")
            valencia_sea_terminal = _location(unlocode="ESVLC", terminal_code="MSCVC", location_type="SEAPORT_TERMINAL", country="ES") or valencia_sea
            valencia_air = _location(terminal_code="LEVC", location_type="AIRPORT", country="ES")
            valencia_air_cargo = _location(terminal_code="VLC-CARGO", location_type="AIR_CARGO_TERMINAL", country="ES") or valencia_air
            valencia_rail = _location(name="Valencia - Fuente de Sant Lluís", location_type="RAIL_TERMINAL", country="ES")
            if not valencia_rail:
                valencia_rail = Location.objects.create(
                    name="Valencia - Fuente de Sant Lluís",
                    mode=Location.Mode.RAIL,
                    location_type=Location.LocationType.RAIL_TERMINAL,
                    unlocode="ESVLC",
                    terminal_code="VFSL",
                    country="ES",
                    state_province="VC",
                    city="Valencia",
                    postal_code="46013",
                    address="València-Font de Sant Lluís freight rail terminal",
                    is_active=True,
                    notes="Demo rail terminal created from public Valencia intermodal sources.",
                )
            palma_ferry = _location(terminal_code="PMI-FERRY", location_type="SEAPORT_TERMINAL", country="ES")
            if not palma_ferry:
                raise CommandError("Palma ferry terminal not found.")
            valencia_ferry = _location(terminal_code="VLC-FERRY", location_type="SEAPORT_TERMINAL", country="ES")
            if not valencia_ferry:
                raise CommandError("Valencia ferry terminal not found.")

            shanghai = _location(unlocode="CNSGH", location_type="SEAPORT_TERMINAL", country="CN")
            casablanca = _location(unlocode="MACAS", location_type="PORT", country="MA")
            frankfurt = _location(terminal_code="EDDF", location_type="AIRPORT", country="DE")
            dubai = _location(terminal_code="OMDB", location_type="AIRPORT", country="AE")
            madrid_rail = _location(unlocode="ESMAD", location_type="RAIL_TERMINAL", country="ES")
            perpignan_rail = _location(unlocode="FRPGF", location_type="RAIL_TERMINAL", country="FR")
            madrid_road = _location(unlocode="ESBBM", location_type="ROAD_HUB", country="ES")
            paris_road = _location(unlocode="FRATY", location_type="ROAD_HUB", country="FR")
            milan_road = _location(unlocode="ITMIL", location_type="ROAD_HUB", country="IT")

            if not all([valencia_sea, valencia_sea_terminal, valencia_air, valencia_air_cargo, valencia_rail, shanghai, casablanca, frankfurt, dubai, madrid_rail, perpignan_rail, madrid_road, paris_road, milan_road]):
                raise CommandError("One or more required locations were not found in the database.")

            route_defs = [
                {
                    "key": "sea-export",
                    "origin": valencia_sea_terminal,
                    "destination": shanghai,
                    "mode": Route.Mode.SEA,
                    "direction": Route.Direction.EXPORT,
                    "transport": Route.Transport.FCL,
                    "correspondent": correspondents["cn"],
                    "carrier": carriers["sea_export"],
                    "shipment_type": Shipment.OperationType.FCL,
                    "vessel": "MAERSK LIMA",
                    "voyage": "245E",
                    "etd": TODAY + timedelta(days=7),
                    "eta": TODAY + timedelta(days=28),
                    "closing": TODAY + timedelta(days=4),
                    "notes": "Valencia export sea call for East Asia.",
                },
                {
                    "key": "sea-import",
                    "origin": casablanca,
                    "destination": valencia_sea,
                    "mode": Route.Mode.SEA,
                    "direction": Route.Direction.IMPORT,
                    "transport": Route.Transport.LCL,
                    "correspondent": correspondents["ma"],
                    "carrier": carriers["sea_import"],
                    "shipment_type": Shipment.OperationType.LCL,
                    "vessel": "MSC NAIROBI",
                    "voyage": "118W",
                    "etd": TODAY + timedelta(days=10),
                    "eta": TODAY + timedelta(days=18),
                    "closing": TODAY + timedelta(days=6),
                    "notes": "Valencia import sea call from North Africa.",
                },
                {
                    "key": "air-export",
                    "origin": valencia_air_cargo,
                    "destination": frankfurt,
                    "mode": Route.Mode.AIR,
                    "direction": Route.Direction.EXPORT,
                    "transport": Route.Transport.AIR_CARGO,
                    "correspondent": correspondents["de"],
                    "carrier": carriers["air_export"],
                    "shipment_type": Shipment.OperationType.FCL,
                    "vessel": "LH 1157",
                    "voyage": "VLC-FRA-01",
                    "etd": TODAY + timedelta(days=5),
                    "eta": TODAY + timedelta(days=5),
                    "closing": TODAY + timedelta(days=2),
                    "notes": "Valencia air export call to Frankfurt.",
                },
                {
                    "key": "air-import",
                    "origin": dubai,
                    "destination": valencia_air,
                    "mode": Route.Mode.AIR,
                    "direction": Route.Direction.IMPORT,
                    "transport": Route.Transport.AIR_CARGO,
                    "correspondent": correspondents["es"],
                    "carrier": carriers["air_import"],
                    "shipment_type": Shipment.OperationType.FCL,
                    "vessel": "EK 191",
                    "voyage": "DXB-VLC-01",
                    "etd": TODAY + timedelta(days=8),
                    "eta": TODAY + timedelta(days=8),
                    "closing": TODAY + timedelta(days=4),
                    "notes": "Valencia air import call from Dubai.",
                },
                {
                    "key": "rail-export",
                    "origin": valencia_rail,
                    "destination": perpignan_rail,
                    "mode": Route.Mode.RAIL,
                    "direction": Route.Direction.EXPORT,
                    "transport": Route.Transport.RAIL_CONTAINER,
                    "correspondent": correspondents["fr"],
                    "carrier": carriers["rail_export"],
                    "shipment_type": Shipment.OperationType.FCL,
                    "vessel": "RENFE-MED-21",
                    "voyage": "VLC-PGF-01",
                    "etd": TODAY + timedelta(days=3),
                    "eta": TODAY + timedelta(days=4),
                    "closing": TODAY + timedelta(days=1),
                    "notes": "Mediterranean rail corridor export call.",
                },
                {
                    "key": "rail-import",
                    "origin": perpignan_rail,
                    "destination": valencia_rail,
                    "mode": Route.Mode.RAIL,
                    "direction": Route.Direction.IMPORT,
                    "transport": Route.Transport.RAIL_CONTAINER,
                    "correspondent": correspondents["es"],
                    "carrier": carriers["rail_import"],
                    "shipment_type": Shipment.OperationType.FCL,
                    "vessel": "DB-CARGO-84",
                    "voyage": "PGF-VLC-01",
                    "etd": TODAY + timedelta(days=6),
                    "eta": TODAY + timedelta(days=7),
                    "closing": TODAY + timedelta(days=3),
                    "notes": "Rail import call into Valencia from France.",
                },
                {
                    "key": "road-export",
                    "origin": _location(unlocode="ESAMS", location_type="ROAD_HUB", country="ES"),
                    "destination": paris_road,
                    "mode": Route.Mode.ROAD,
                    "direction": Route.Direction.EXPORT,
                    "transport": Route.Transport.ROAD_FTL,
                    "correspondent": correspondents["es"],
                    "carrier": carriers["road_export"],
                    "shipment_type": Shipment.OperationType.FCL,
                    "vessel": "DACHSER-TRK-19",
                    "voyage": "VLC-MAD-01",
                    "etd": TODAY + timedelta(days=2),
                    "eta": TODAY + timedelta(days=2),
                    "closing": TODAY + timedelta(days=1),
                    "notes": "National road export call from Valencia inland.",
                },
                {
                    "key": "road-import",
                    "origin": milan_road,
                    "destination": _location(unlocode="ESAMS", location_type="ROAD_HUB", country="ES"),
                    "mode": Route.Mode.ROAD,
                    "direction": Route.Direction.IMPORT,
                    "transport": Route.Transport.ROAD_LTL,
                    "correspondent": correspondents["es"],
                    "carrier": carriers["road_import"],
                    "shipment_type": Shipment.OperationType.FCL,
                    "vessel": "DHL-FRT-77",
                    "voyage": "MAD-VLC-01",
                    "etd": TODAY + timedelta(days=4),
                    "eta": TODAY + timedelta(days=4),
                    "closing": TODAY + timedelta(days=2),
                    "notes": "National road import call to Valencia inland.",
                },
                {
                    "key": "cabotage-export",
                    "origin": valencia_ferry,
                    "destination": palma_ferry,
                    "mode": Route.Mode.SEA,
                    "direction": Route.Direction.EXPORT,
                    "transport": Route.Transport.CABOTAGE_FERRY,
                    "correspondent": correspondents["fr2"],
                    "carrier": carriers["cabotage_export"],
                    "shipment_type": Shipment.OperationType.FCL,
                    "vessel": "BALEÀRIA ELEANOR",
                    "voyage": "VLC-PMI-01",
                    "etd": TODAY + timedelta(days=1),
                    "eta": TODAY + timedelta(days=1),
                    "closing": TODAY,
                    "notes": "Balearic freight ferry export call.",
                },
                {
                    "key": "cabotage-import",
                    "origin": palma_ferry,
                    "destination": valencia_ferry,
                    "mode": Route.Mode.SEA,
                    "direction": Route.Direction.IMPORT,
                    "transport": Route.Transport.CABOTAGE_FERRY,
                    "correspondent": correspondents["es"],
                    "carrier": carriers["cabotage_import"],
                    "shipment_type": Shipment.OperationType.FCL,
                    "vessel": "TRASMED CIUDAD DE BARCELONA",
                    "voyage": "PMI-VLC-01",
                    "etd": TODAY + timedelta(days=2),
                    "eta": TODAY + timedelta(days=2),
                    "closing": TODAY + timedelta(days=1),
                    "notes": "Balearic freight ferry import call.",
                },
            ]

            created_routes = 0
            created_shipments = 0
            for spec in route_defs:
                route = Route.objects.create(
                    origin_location=spec["origin"],
                    destination_location=spec["destination"],
                    origin_country=spec["origin"].country or (spec["origin"].unlocode[:2] if spec["origin"].unlocode else "ES"),
                    destination_country=spec["destination"].country or (spec["destination"].unlocode[:2] if spec["destination"].unlocode else "ES"),
                    mode=spec["mode"],
                    operation_direction=spec["direction"],
                    transport=spec["transport"],
                    preferred_correspondent=spec["correspondent"],
                    notes=f"VALENCIA-TEST|{spec['key']}|{spec['notes']}",
                    is_active=True,
                )
                created_routes += 1

                shipment = Shipment.objects.create(
                    shipment_number=f"VAL-{spec['key'].upper()}-{TODAY.strftime('%y%m%d')}",
                    operation_type=spec["shipment_type"],
                    customer_party=spec["carrier"],
                    route=route,
                    status=Shipment.Status.BOOKED,
                    vessel=spec["vessel"],
                    voyage=spec["voyage"],
                    closing_date=spec["closing"],
                    etd=spec["etd"],
                    eta=spec["eta"],
                    notes=f"Valencia test schedule for {route}.",
                )
                created_shipments += 1

                booking = Booking.objects.create(
                    booking_number=f"VAL-BKG-{spec['key'].upper()}-{TODAY.strftime('%y%m%d')}",
                    customer_party=spec["carrier"],
                    route=route,
                    status=Booking.Status.CONFIRMED,
                    notes=f"Demo booking created for {route}.",
                )
                shipment.bookings.add(booking)

            self.stdout.write(self.style.SUCCESS(f"Seeded {created_routes} Valencia routes and {created_shipments} schedules."))
