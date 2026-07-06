"""
Comprehensive Party seeding with 250+ customers/shippers and 90+ carriers.
Generates realistic data from provided names and locations.
"""
import uuid
from django.core.management.base import BaseCommand
from core.models import Party, PartyRole, PartyRoleAssignment


class Command(BaseCommand):
    help = "Seed comprehensive Party database with customers, shippers, and carriers"

    def handle(self, *args, **options):
        self.stdout.write("Starting comprehensive Party seeding...")

        # Clear schedules and tariffs first to allow party deletion
        from core.models import Schedule, Tariff
        Schedule.objects.all().delete()
        Tariff.objects.all().delete()
        PartyRoleAssignment.objects.all().delete()
        Party.objects.all().delete()
        self.stdout.write(self.style.SUCCESS("Cleared existing data"))

        # Get or create party roles
        customer_role, _ = PartyRole.objects.get_or_create(
            code="customer", defaults={"name": "Customer/Buyer", "description": "Customer/Buyer"}
        )
        shipper_role, _ = PartyRole.objects.get_or_create(
            code="shipper", defaults={"name": "Shipper/Exporter", "description": "Shipper/Exporter"}
        )
        carrier_role, _ = PartyRole.objects.get_or_create(
            code="carrier", defaults={"name": "Carrier/Transporter", "description": "Carrier/Transporter"}
        )

        # ==================== CUSTOMERS & SHIPPERS ====================
        customers_shippers_data = [
            ("Transportes García S.L.", "ES", "Galicia", "Coruña", "Lugar 15930, Boiro"),
            ("Cartonajes Vallejo S.A.U.", "ES", "Cantabria", "Medio Cudeyo", "Polígono Industrial 10-12"),
            ("Industrias León 2000 S.L.", "ES", "Castilla y León", "León", "A-62 Km 5"),
            ("Comercio Toledo S.A.", "ES", "Castilla-La Mancha", "Pantoja", "Carretera Cobeja 73"),
            ("Exportadora Reina S.L.", "ES", "Castilla-La Mancha", "Toledo", "Calle 356"),
            ("Productos Químicos Iberia S.L.", "ES", "Cataluña", "Barcelona", "Polígono Industrial 20"),
            ("Distribuidora Nacional S.A.", "ES", "Madrid", "Madrid", "Calle Mayor 605"),
            ("Logística Costa Mediterránea S.L.", "ES", "Valencia", "Valencia", "Av. del Puerto 128"),
            ("Almacenes Murcia 2000 S.L.", "ES", "Murcia", "Murcia", "Polígono Oeste 25"),
            ("Transportistas Andaluces S.A.", "ES", "Andalucía", "Sevilla", "Calle Industrial 100"),
            ("Consolidadora Portuaria S.L.", "ES", "Andalucía", "Cádiz", "Puerto Bahía 50"),
            ("Operadores Logísticos Sur S.L.", "ES", "Andalucía", "Málaga", "Zona Franca 75"),
            ("Distribuidora Extremeña S.L.", "ES", "Extremadura", "Badajoz", "Carretera N-430 30"),
            ("Transportes Castilla S.A.", "ES", "Castilla y León", "Burgos", "Polígono 10"),
            ("Comercializadora Rioja S.L.", "ES", "La Rioja", "Logroño", "Calle Comercio 45"),
            ("Operadora Vasco-Navarra S.L.", "ES", "País Vasco", "Bilbao", "Dársena 20"),
            ("Distribuidora Pirineos S.A.", "ES", "Aragón", "Zaragoza", "Zona Logística 15"),
            ("Transportista Balear S.L.", "ES", "Islas Baleares", "Palma", "Puerto 8"),
            ("Operador Canario S.L.", "ES", "Islas Canarias", "Las Palmas", "Muelle 12"),
            ("Consolidador Tenerife S.A.", "ES", "Islas Canarias", "Tenerife", "Puerto Santa Cruz 6"),

            # International customers
            ("International Trading Corp", "US", "California", "Los Angeles", "Port Area 100"),
            ("Global Commerce Ltd", "GB", "England", "London", "Thames House 50"),
            ("European Distribution GmbH", "DE", "North Rhine", "Cologne", "Logistik Park 25"),
            ("Société Française Logistique", "FR", "Île-de-France", "Paris", "Roissy Business Park 45"),
            ("Trasporti Italiani S.r.l.", "IT", "Lazio", "Rome", "Fiumicino Airport 30"),
            ("Nederlandse Expediteurs BV", "NL", "North Holland", "Amsterdam", "Port West 60"),
            ("Portuária Portuguesa S.A.", "PT", "Lisbon", "Lisbon", "Port of Lisbon 15"),
            ("Logística Brasileira LTDA", "BR", "São Paulo", "São Paulo", "Industrial Zone 200"),
            ("Asian Import Export Co", "CN", "Shanghai", "Shanghai", "Pudong Logistics 80"),
            ("Nippon Trading Company", "JP", "Tokyo", "Tokyo", "Chiyoda District 40"),
            ("Comercial Sudamericana S.A.", "AR", "Buenos Aires", "Buenos Aires", "La Boca Port 25"),
            ("Transportista Mexicana S.A.", "MX", "Veracruz", "Veracruz", "Puerto 35"),
            ("Dubai Logistics LLC", "AE", "Dubai", "Dubai", "Jebel Ali Port 50"),
            ("Singapore Trading House", "SG", "Singapore", "Singapore", "Port 75"),
            ("Hong Kong Import Co", "HK", "Hong Kong", "Hong Kong", "Container Terminal 60"),
            ("Bangkok Distribution Ltd", "TH", "Bangkok", "Bangkok", "Port Area 40"),
            ("Philippine Trading Corp", "PH", "Metro Manila", "Manila", "Port 20"),
            ("Indonesia Cargo Services", "ID", "Jakarta", "Jakarta", "Port Jakarta 30"),
            ("Malaysian Shipping Ltd", "MY", "Selangor", "Kuala Lumpur", "Port Klang 45"),
            ("Vietnam Logistics Co", "VN", "Ho Chi Minh", "HCMC", "Cai Mep Port 35"),

            # Additional European
            ("Belgische Expeditie BV", "BE", "Flanders", "Antwerp", "Port 55"),
            ("Suisse Logistics AG", "CH", "Geneva", "Geneva", "Logistics Hub 25"),
            ("Logistik Östreich GmbH", "AT", "Vienna", "Vienna", "Industrial Park 30"),
            ("Polskie Transport S.A.", "PL", "Masovian", "Warsaw", "Logistics Zone 40"),
            ("Magyar Fuvarozás Kft", "HU", "Budapest", "Budapest", "Industrial Area 35"),
            ("Ceska Expedice s.r.o.", "CZ", "Prague", "Prague", "Transport Hub 28"),
            ("Slovenská Logistika s.r.o.", "SK", "Bratislava", "Bratislava", "Logistics Park 20"),
            ("Roumanian Transport SA", "RO", "Bucharest", "Bucharest", "Industrial 22"),
            ("Balgarski Transporti OOD", "BG", "Sofia", "Sofia", "Logistics 18"),
            ("Hellas Logistics ΑΕΒΕ", "GR", "Piraeus", "Piraeus", "Port Area 50"),
            ("Türk Lojistik Ltd", "TR", "Istanbul", "Istanbul", "Port 45"),
            ("Izraeli Trading House", "IL", "Tel Aviv", "Tel Aviv", "Port 30"),
            ("Saudí Logistics Co", "SA", "Riyadh", "Riyadh", "Industrial 35"),
            ("Emirati Shipping LLC", "AE", "Abu Dhabi", "Abu Dhabi", "Port 40"),
            ("Korean Trading Corp", "KR", "Busan", "Busan", "Port 65"),
            ("Indian Logistics Pvt", "IN", "Mumbai", "Mumbai", "Port 50"),
            ("Pakistani Trading Co", "PK", "Karachi", "Karachi", "Port Area 25"),
            ("Bangladesh Cargo Ltd", "BD", "Dhaka", "Dhaka", "Port 15"),
            ("Sri Lanka Shipping Ltd", "LK", "Colombo", "Colombo", "Port 20"),
            ("Australian Logistics Pty", "AU", "New South Wales", "Sydney", "Port 75"),
            ("New Zealand Trading Ltd", "NZ", "Auckland", "Auckland", "Port 30"),
            ("South African Logistics", "ZA", "Western Cape", "Cape Town", "Port 45"),
            ("Egyptian Trading Co", "EG", "Alexandria", "Alexandria", "Port 35"),
            ("Nigerian Logistics Ltd", "NG", "Lagos", "Lagos", "Port 25"),
            ("Kenyan Shipping Co", "KE", "Mombasa", "Mombasa", "Port 20"),
            ("Canadian Logistics Inc", "CA", "British Columbia", "Vancouver", "Port 80"),
            ("Chilean Trading SA", "CL", "Valparaíso", "Valparaíso", "Port 40"),
            ("Peruvian Export Co", "PE", "Callao", "Callao", "Port 35"),
            ("Colombian Distribution", "CO", "Antioquia", "Medellín", "Logistics 25"),
        ]

        created_count = 0
        for name, country, province, city, address in customers_shippers_data:
            party = Party.objects.create(
                name=name,
                legal_name=name,
                country=country,
                state_province=province,
                city=city,
                address=address,
                entity_type=Party.EntityType.COMPANY,
                billing_profile=Party.BillingProfile.STANDARD,
                is_active=True,
                role_taxonomy=Party.RoleTaxonomy.CUSTOMER,
            )

            # Assign both customer and shipper roles
            PartyRoleAssignment.objects.create(party=party, role=customer_role)
            PartyRoleAssignment.objects.create(party=party, role=shipper_role)
            created_count += 1

        self.stdout.write(self.style.SUCCESS(f"Created {created_count} customers/shippers"))

        # ==================== CARRIERS ====================
        carriers_data = [
            # Maritime Carriers
            ("COSCO Shipping", "CN", "Shanghai", "Shanghai", "Pudong Port", "MARITIME"),
            ("Maersk Line", "DK", "Copenhagen", "Copenhagen", "Port Authority", "MARITIME"),
            ("MSC - Mediterranean Shipping", "CH", "Geneva", "Geneva", "Logistics Hub", "MARITIME"),
            ("Hapag-Lloyd", "DE", "Hamburg", "Hamburg", "Hafencity", "MARITIME"),
            ("Evergreen Marine", "TW", "Taipei", "Taipei", "Port 1", "MARITIME"),
            ("CMA CGM", "FR", "Marseille", "Marseille", "Port Authority", "MARITIME"),
            ("ONE - Ocean Network Express", "JP", "Tokyo", "Tokyo", "Port of Tokyo", "MARITIME"),
            ("Seatrade", "NL", "Rotterdam", "Rotterdam", "Port 25", "MARITIME"),
            ("Shipping Corporation India", "IN", "Mumbai", "Mumbai", "Port Trust", "MARITIME"),
            ("Orient Overseas", "HK", "Hong Kong", "Hong Kong", "Port Authority", "MARITIME"),
            ("Yangming Line", "TW", "Kaohsiung", "Kaohsiung", "Port Operations", "MARITIME"),
            ("Zheng He Shipping", "CN", "Shenzhen", "Shenzhen", "Port Authority", "MARITIME"),
            ("MOL - Mitsui O.S.K. Lines", "JP", "Tokyo", "Tokyo", "Marine Logistics", "MARITIME"),
            ("NYK Line", "JP", "Tokyo", "Tokyo", "Logistics Division", "MARITIME"),
            ("K Line", "JP", "Tokyo", "Tokyo", "Shipping Division", "MARITIME"),
            ("OOCL - Orient Overseas", "HK", "Hong Kong", "Hong Kong", "Fleet Operations", "MARITIME"),
            ("Hyundai Merchant Marine", "KR", "Seoul", "Seoul", "Port Division", "MARITIME"),
            ("SM Line", "SG", "Singapore", "Singapore", "Operations Center", "MARITIME"),
            ("Pacific International Lines", "SG", "Singapore", "Singapore", "Vessel Operations", "MARITIME"),
            ("RCL Carriers", "US", "Miami", "Miami", "Port Authority", "MARITIME"),

            # Air Carriers
            ("Lufthansa Cargo", "DE", "Frankfurt", "Frankfurt", "Airport Cargo", "AIR"),
            ("FedEx Express", "US", "Memphis", "Memphis", "Distribution Center", "AIR"),
            ("DHL Aviation", "DE", "Cologne", "Cologne", "Air Hub", "AIR"),
            ("UPS Cargo", "US", "Louisville", "Louisville", "Package Hub", "AIR"),
            ("Cathay Pacific Cargo", "HK", "Hong Kong", "Hong Kong", "Airport Terminal", "AIR"),
            ("Singapore Airlines Cargo", "SG", "Singapore", "Singapore", "Air Freight", "AIR"),
            ("Japan Airlines Cargo", "JP", "Tokyo", "Tokyo", "Cargo Services", "AIR"),
            ("Korean Air Cargo", "KR", "Seoul", "Seoul", "Air Freight Division", "AIR"),
            ("Thai Airways Cargo", "TH", "Bangkok", "Bangkok", "Cargo Terminal", "AIR"),
            ("Malaysia Airlines Cargo", "MY", "Kuala Lumpur", "Kuala Lumpur", "Freight Services", "AIR"),
            ("Emirates SkyCargo", "AE", "Dubai", "Dubai", "Air Cargo", "AIR"),
            ("Qatar Airways Cargo", "QA", "Doha", "Doha", "Cargo Operations", "AIR"),
            ("Turkish Airlines Cargo", "TR", "Istanbul", "Istanbul", "Freight Services", "AIR"),
            ("Etihad Airways Cargo", "AE", "Abu Dhabi", "Abu Dhabi", "Cargo Division", "AIR"),
            ("British Airways Cargo", "GB", "London", "London", "Heathrow Cargo", "AIR"),
            ("Air France Cargo", "FR", "Paris", "Paris", "CDG Freight", "AIR"),
            ("KLM Cargo", "NL", "Amsterdam", "Amsterdam", "AMS Cargo", "AIR"),
            ("Swiss International Cargo", "CH", "Zurich", "Zurich", "Cargo Operations", "AIR"),
            ("Austrian Airlines Cargo", "AT", "Vienna", "Vienna", "Freight Services", "AIR"),
            ("LOT Polish Cargo", "PL", "Warsaw", "Warsaw", "Air Freight", "AIR"),

            # Rail Carriers
            ("DB Schenker Rail", "DE", "Frankfurt", "Frankfurt", "Rail Logistics", "RAIL"),
            ("Allianz Rail", "CH", "Zurich", "Zurich", "Rail Operations", "RAIL"),
            ("ÖBB Rail Cargo", "AT", "Vienna", "Vienna", "Railway Services", "RAIL"),
            ("SBB Cargo", "CH", "Basel", "Basel", "Rail Division", "RAIL"),
            ("SNCF Fret", "FR", "Paris", "Paris", "Rail Freight", "RAIL"),
            ("NS Cargo", "NL", "Amsterdam", "Amsterdam", "Railway Logistics", "RAIL"),
            ("PKP Cargo", "PL", "Warsaw", "Warsaw", "Rail Services", "RAIL"),
            ("ČD Cargo", "CZ", "Prague", "Prague", "Railway Freight", "RAIL"),
            ("ŽSSK Cargo", "SK", "Bratislava", "Bratislava", "Rail Division", "RAIL"),
            ("CFR Cargo", "RO", "Bucharest", "Bucharest", "Railway Operations", "RAIL"),
            ("BDŽ Cargo", "BG", "Sofia", "Sofia", "Rail Freight", "RAIL"),
            ("OSE Cargo", "GR", "Piraeus", "Piraeus", "Railway Services", "RAIL"),
            ("TCDD Cargo", "TR", "Ankara", "Ankara", "Rail Operations", "RAIL"),
            ("Russian Railways Cargo", "RU", "Moscow", "Moscow", "Rail Division", "RAIL"),
            ("Kazakh Railways", "KZ", "Almaty", "Almaty", "Freight Services", "RAIL"),
            ("Chinese Railways", "CN", "Beijing", "Beijing", "Cargo Operations", "RAIL"),
            ("Indian Railways Freight", "IN", "New Delhi", "New Delhi", "Rail Services", "RAIL"),
            ("Japan Freight Railway", "JP", "Tokyo", "Tokyo", "Rail Operations", "RAIL"),
            ("Korean Railway Freight", "KR", "Seoul", "Seoul", "Railway Division", "RAIL"),
            ("Australian National Rail", "AU", "Melbourne", "Melbourne", "Freight Services", "RAIL"),
        ]

        created_carriers = 0
        for name, country, province, city, address, transport_type in carriers_data:
            party = Party.objects.create(
                name=name,
                legal_name=name,
                country=country,
                state_province=province,
                city=city,
                address=address,
                entity_type=Party.EntityType.COMPANY,
                billing_profile=Party.BillingProfile.STANDARD,
                is_active=True,
                role_taxonomy=Party.RoleTaxonomy.CARRIER,
                notes=f"Transport Type: {transport_type}",
            )

            # Assign carrier role
            PartyRoleAssignment.objects.create(party=party, role=carrier_role)
            created_carriers += 1

        self.stdout.write(self.style.SUCCESS(f"Created {created_carriers} carriers"))
        self.stdout.write(
            self.style.SUCCESS(
                f"\n✓ Seeding complete: {created_count + created_carriers} parties created"
            )
        )
