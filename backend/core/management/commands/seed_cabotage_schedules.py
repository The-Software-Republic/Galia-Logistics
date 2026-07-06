"""
Seed cabotage ferry schedules for 6 months (Balearia, Armas, Fred Olsen).
Real routes + realistic frequencies + synthetic but accurate schedules.
"""
from datetime import datetime, timedelta, time
from django.core.management.base import BaseCommand
from django.db.models import Q
from core.models import Location, Party, Route, Schedule, PartyRole, PartyRoleAssignment


class Command(BaseCommand):
    help = "Seed cabotage schedules (Balearia, Armas/Balearia Canarias, Fred Olsen) for 6 months"

    FERRY_OPERATORS = {
        "BALEARIA": {"name": "Balearia", "website": "https://www.balearia.com", "country": "ES"},
        "ARMAS": {"name": "Armas Trasmediterránea (Balearia Canarias)", "website": "https://armastrasmediterranea.com", "country": "ES"},
        "FREDOLSEN": {"name": "Fred Olsen Express", "website": "https://www.fredolsen.es", "country": "ES"},
    }

    # Puertos (locations) con UNLOCODE reales
    PORTS = {
        # Baleares
        "ESBCN": {"name": "Barcelona", "city": "Barcelona", "country": "ES", "state": "Catalonia", "unlocode": "ESBCN"},
        "ESPMI": {"name": "Palma", "city": "Palma", "country": "ES", "state": "Baleares", "unlocode": "ESPMI"},
        "ESIBZ": {"name": "Ibiza", "city": "Ibiza", "country": "ES", "state": "Baleares", "unlocode": "ESIBZ"},
        "ESALD": {"name": "Alcúdia", "city": "Alcúdia", "country": "ES", "state": "Baleares", "unlocode": "ESALD"},
        "ESCIU": {"name": "Ciutadella", "city": "Ciutadella", "country": "ES", "state": "Baleares", "unlocode": "ESCIU"},
        "ESFMD": {"name": "Formentera", "city": "Formentera", "country": "ES", "state": "Baleares", "unlocode": "ESFMD"},
        "ESDNA": {"name": "Dénia", "city": "Dénia", "country": "ES", "state": "Valencia", "unlocode": "ESDNA"},
        "ESVLC": {"name": "Valencia", "city": "Valencia", "country": "ES", "state": "Valencia", "unlocode": "ESVLC"},

        # Estrecho & Alborán
        "ESALG": {"name": "Algeciras", "city": "Algeciras", "country": "ES", "state": "Andalusia", "unlocode": "ESALG"},
        "MAPTM": {"name": "Tánger Med", "city": "Tánger", "country": "MA", "state": "Tánger-Tetuán", "unlocode": "MAPTM"},
        "ESCEU": {"name": "Ceuta", "city": "Ceuta", "country": "ES", "state": "Ceuta", "unlocode": "ESCEU"},
        "ESALM": {"name": "Almería", "city": "Almería", "country": "ES", "state": "Andalusia", "unlocode": "ESALM"},
        "ESAML": {"name": "Málaga", "city": "Málaga", "country": "ES", "state": "Andalusia", "unlocode": "ESAML"},
        "MANDR": {"name": "Nador", "city": "Nador", "country": "MA", "state": "Oriental", "unlocode": "MANDR"},

        # Canarias (Península-Canarias)
        "ESHVA": {"name": "Huelva", "city": "Huelva", "country": "ES", "state": "Andalusia", "unlocode": "ESHVA"},

        # Canarias (Inter-islas)
        "ESTFS": {"name": "Santa Cruz de Tenerife", "city": "Santa Cruz", "country": "ES", "state": "Canarias", "unlocode": "ESTFS"},
        "ESLPA": {"name": "Las Palmas", "city": "Las Palmas", "country": "ES", "state": "Canarias", "unlocode": "ESLPA"},
        "ESCRP": {"name": "Santa Cruz de La Palma", "city": "Santa Cruz", "country": "ES", "state": "Canarias", "unlocode": "ESCRP"},
        "ESPUJ": {"name": "Puerto del Rosario (Fuerteventura)", "city": "Puerto del Rosario", "country": "ES", "state": "Canarias", "unlocode": "ESPUJ"},
        "ESARR": {"name": "Arrecife", "city": "Arrecife", "country": "ES", "state": "Canarias", "unlocode": "ESARR"},

        # Fred Olsen (fast ferries)
        "ESCRT": {"name": "Los Cristianos", "city": "Arona", "country": "ES", "state": "Canarias", "unlocode": "ESCRT"},
        "ESAGE": {"name": "Agaete", "city": "Agaete", "country": "ES", "state": "Canarias", "unlocode": "ESAGE"},
        "ESPLB": {"name": "Playa Blanca", "city": "Yaiza", "country": "ES", "state": "Canarias", "unlocode": "ESPLB"},
        "ESCOR": {"name": "Corralejo", "city": "La Oliva", "country": "ES", "state": "Canarias", "unlocode": "ESCOR"},
        "ESGMR": {"name": "San Sebastián de La Gomera", "city": "San Sebastián", "country": "ES", "state": "Canarias", "unlocode": "ESGMR"},
        "ESMJB": {"name": "Morro Jable", "city": "Pájara", "country": "ES", "state": "Canarias", "unlocode": "ESMJB"},
    }

    # Rutas reales con frecuencia + transit time
    ROUTES_CONFIG = [
        # Balearia - Baleares (diario, 8h típico)
        {"origin": "ESBCN", "dest": "ESPMI", "operator": "BALEARIA", "freq": "daily", "transit_h": 8, "etd_time": "23:30"},
        {"origin": "ESBCN", "dest": "ESIBZ", "operator": "BALEARIA", "freq": "daily", "transit_h": 6, "etd_time": "22:00"},
        {"origin": "ESVLC", "dest": "ESPMI", "operator": "BALEARIA", "freq": "daily", "transit_h": 6, "etd_time": "22:00"},
        {"origin": "ESDNA", "dest": "ESIBZ", "operator": "BALEARIA", "freq": "daily", "transit_h": 6, "etd_time": "22:30"},
        {"origin": "ESDNA", "dest": "ESFMD", "operator": "BALEARIA", "freq": "daily", "transit_h": 5, "etd_time": "23:00"},
        {"origin": "ESPMI", "dest": "ESIBZ", "operator": "BALEARIA", "freq": "daily", "transit_h": 3, "etd_time": "09:00"},
        {"origin": "ESALD", "dest": "ESCIU", "operator": "BALEARIA", "freq": "daily", "transit_h": 4, "etd_time": "22:00"},
        {"origin": "ESIBZ", "dest": "ESFMD", "operator": "BALEARIA", "freq": "daily", "transit_h": 2, "etd_time": "09:00"},
        {"origin": "ESPMI", "dest": "ESFMD", "operator": "BALEARIA", "freq": "daily", "transit_h": 3, "etd_time": "16:00"},

        # Balearia - Estrecho (diario, 1h)
        {"origin": "ESALG", "dest": "ESCEU", "operator": "BALEARIA", "freq": "daily", "transit_h": 1, "etd_time": "08:00"},
        {"origin": "ESALG", "dest": "MAPTM", "operator": "BALEARIA", "freq": "daily", "transit_h": 1, "etd_time": "09:00"},

        # Balearia Canarias - Alborán (2-3/semana, 12h)
        {"origin": "ESALM", "dest": "ESALM", "operator": "ARMAS", "freq": "2-3x/week", "transit_h": 12, "etd_time": "14:00"},  # Melilla routes
        {"origin": "MANDR", "dest": "ESALM", "operator": "ARMAS", "freq": "2x/week", "transit_h": 10, "etd_time": "10:00"},

        # Balearia Canarias - Península-Canarias (2/semana, 33h)
        {"origin": "ESHVA", "dest": "ESTFS", "operator": "ARMAS", "freq": "2x/week", "transit_h": 33, "etd_time": "18:00"},
        {"origin": "ESHVA", "dest": "ESLPA", "operator": "ARMAS", "freq": "2x/week", "transit_h": 33, "etd_time": "18:00"},

        # Balearia Canarias - Inter-islas (diario cargo + fast ferries)
        {"origin": "ESTFS", "dest": "ESLPA", "operator": "ARMAS", "freq": "daily", "transit_h": 6, "etd_time": "18:00"},
        {"origin": "ESLPA", "dest": "ESPUJ", "operator": "ARMAS", "freq": "3x/week", "transit_h": 6, "etd_time": "20:00"},
        {"origin": "ESLPA", "dest": "ESARR", "operator": "ARMAS", "freq": "3x/week", "transit_h": 8, "etd_time": "20:00"},
        {"origin": "ESPUJ", "dest": "ESARR", "operator": "ARMAS", "freq": "3x/week", "transit_h": 2, "etd_time": "08:00"},

        # Fred Olsen - Fast ferries (Canarias)
        {"origin": "ESCRT", "dest": "ESGMR", "operator": "FREDOLSEN", "freq": "6x/day", "transit_h": 1, "etd_time": "09:30"},  # multiple times
        {"origin": "ESAGE", "dest": "ESTFS", "operator": "FREDOLSEN", "freq": "daily", "transit_h": 2, "etd_time": "07:00"},
        {"origin": "ESLPA", "dest": "ESTFS", "operator": "FREDOLSEN", "freq": "daily", "transit_h": 6, "etd_time": "08:00"},  # cargo
        {"origin": "ESPUJ", "dest": "ESARR", "operator": "FREDOLSEN", "freq": "5x/day", "transit_h": 0.5, "etd_time": "08:00"},  # 25-30min
        {"origin": "ESCOR", "dest": "ESPLB", "operator": "FREDOLSEN", "freq": "5x/day", "transit_h": 0.5, "etd_time": "08:30"},  # 25-30min
        {"origin": "ESLPA", "dest": "ESMJB", "operator": "FREDOLSEN", "freq": "daily", "transit_h": 12, "etd_time": "15:00"},
    ]

    def handle(self, *args, **options):
        self.stdout.write("🚢 Seeding cabotage routes and schedules...\n")

        # 1. Crear o cargar carriers
        carriers = self._create_carriers()
        self.stdout.write(f"✓ Carriers: {', '.join([c.name for c in carriers.values()])}\n")

        # 2. Crear locations
        locations = self._create_locations()
        self.stdout.write(f"✓ Locations: {len(locations)} puertos creados\n")

        # 3. Crear routes
        routes = self._create_routes(carriers, locations)
        self.stdout.write(f"✓ Routes: {len(routes)} rutas creadas\n")

        # 4. Generar schedules para 6 meses
        schedules = self._generate_schedules(routes, carriers)
        self.stdout.write(f"✓ Schedules: {len(schedules)} viajes generados\n")

        self.stdout.write(self.style.SUCCESS("\n✅ Cabotage schedules seeded successfully!"))

    def _create_carriers(self):
        """Crear o cargar ferry operators como Party."""
        carriers = {}

        # Obtener o crear PartyRole para ferry_operator
        ferry_role, _ = PartyRole.objects.get_or_create(
            code="ferry_operator",
            defaults={"name": "Ferry Operator", "description": "Maritime ferry operator"}
        )

        for key, data in self.FERRY_OPERATORS.items():
            party, created = Party.objects.get_or_create(
                name=data["name"],
                defaults={
                    "legal_name": data["name"],
                    "entity_type": Party.EntityType.COMPANY,
                    "country": data["country"],
                    "website": data["website"],
                    "role_taxonomy": Party.RoleTaxonomy.CARRIER,
                    "is_active": True,
                }
            )
            # Asignar rol
            PartyRoleAssignment.objects.get_or_create(party=party, role=ferry_role)
            carriers[key] = party

        return carriers

    def _create_locations(self):
        """Crear puertos (ferry terminals)."""
        locations = {}
        for code, data in self.PORTS.items():
            loc, created = Location.objects.get_or_create(
                unlocode=code,
                location_type=Location.LocationType.FERRY_TERMINAL,
                defaults={
                    "name": data["name"],
                    "city": data["city"],
                    "country": data["country"],
                    "state_province": data.get("state", ""),
                    "mode": Location.Mode.CABOTAGE,
                    "is_active": True,
                }
            )
            locations[code] = loc
        return locations

    def _create_routes(self, carriers, locations):
        """Crear routes CABOTAGE."""
        routes = {}
        created_count = 0

        for cfg in self.ROUTES_CONFIG:
            origin_loc = locations[cfg["origin"]]
            dest_loc = locations[cfg["dest"]]
            carrier = carriers[cfg["operator"]]

            route, created = Route.objects.get_or_create(
                origin_location=origin_loc,
                destination_location=dest_loc,
                mode=Route.Mode.CABOTAGE,
                transport=Route.Transport.CABOTAGE_FERRY,
                operation_direction=Route.Direction.EXPORT,
                defaults={
                    "service_scope": Route.ServiceScope.PORT_PORT,
                    "is_active": True,
                    "notes": f"Operator: {carrier.name}. Freq: {cfg['freq']}",
                }
            )
            if created:
                created_count += 1

            key = (origin_loc.id, dest_loc.id, carrier.id)
            routes[key] = {
                "route": route,
                "carrier": carrier,
                "config": cfg,
            }

        return routes

    def _generate_schedules(self, routes, carriers):
        """Generar schedules para 6 meses basados en frecuencia real."""
        schedules = []
        start_date = datetime.now().date()
        end_date = start_date + timedelta(days=180)

        freq_patterns = {
            "daily": list(range(7)),  # todos los días
            "6x/day": list(range(7)),  # todos los días
            "5x/day": list(range(7)),  # todos los días
            "2x/week": [1, 4],  # martes y viernes
            "3x/week": [1, 3, 5],  # lun, mié, vie
            "2-3x/week": [0, 3, 5],  # lun, mié, vie
        }

        for (origin_id, dest_id, carrier_id), route_data in routes.items():
            route = route_data["route"]
            carrier = route_data["carrier"]
            cfg = route_data["config"]

            freq_type = cfg["freq"]
            weekdays = freq_patterns.get(freq_type, list(range(7)))

            # Multiplicador de viajes diarios
            daily_trips = 1
            if "6x/day" in freq_type:
                daily_trips = 6
            elif "5x/day" in freq_type:
                daily_trips = 5

            current_date = start_date
            trip_num = 0

            while current_date <= end_date:
                # Chequear si este día tiene salida
                if current_date.weekday() in weekdays:
                    # Generar N viajes este día
                    for trip_idx in range(daily_trips):
                        trip_num += 1

                        # Ajustar hora de salida según trip
                        etd_base = datetime.strptime(cfg["etd_time"], "%H:%M").time()
                        if daily_trips > 1:
                            # Spread trips throughout day
                            interval = 24 // daily_trips
                            hours_offset = interval * trip_idx
                            etd = time(
                                (etd_base.hour + hours_offset) % 24,
                                etd_base.minute,
                            )
                        else:
                            etd = etd_base

                        # Calcular ETA
                        departure = datetime.combine(current_date, etd)
                        arrival = departure + timedelta(hours=cfg["transit_h"])

                        # Crear schedule
                        schedule_number = f"{carrier.name[:3].upper()}-{route.origin_location.unlocode[:3]}-{route.destination_location.unlocode[:3]}-{current_date.strftime('%Y%m%d')}-{trip_idx + 1:02d}"

                        sch, created = Schedule.objects.get_or_create(
                            schedule_number=schedule_number,
                            defaults={
                                "route": route,
                                "carrier": carrier,
                                "status": Schedule.Status.PUBLISHED,
                                "transport_unit": Schedule.TransportUnit.FERRY,
                                "service_name": f"{route.origin_location.name} → {route.destination_location.name}",
                                "voyage": f"{route.origin_location.unlocode}-{route.destination_location.unlocode}-{current_date.strftime('%Y%m%d')}-{trip_idx + 1:02d}",
                                "etd": current_date,
                                "eta": arrival.date(),
                                "transit_time_days": max(0, (arrival.date() - current_date).days),
                                "dangerous_goods_allowed": True,
                                "capacity_notes": f"Frequency: {cfg['freq']}. Transit: {cfg['transit_h']}h",
                                "import_source": "seed_cabotage_schedules",
                            }
                        )
                        if created:
                            schedules.append(sch)

                current_date += timedelta(days=1)

        return schedules
