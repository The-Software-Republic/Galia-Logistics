"""
Management command to seed 20 Spanish parties (exporters, importers, carriers, agents).
"""
from django.core.management.base import BaseCommand
from django.db import transaction
from core.models import Party


class Command(BaseCommand):
    help = "Seed 20 Spanish parties (exporters, importers, carriers, agents)"

    @transaction.atomic
    def handle(self, *args, **options):
        # Define parties: (name, legal_name, tax_id, city, party_type, phone, email, website)
        parties_data = [
            # 8 Exporters
            {
                "name": "Cerámica España SA",
                "legal_name": "Cerámica España SA",
                "tax_id": "A12345678",
                "city": "Barcelona",
                "country": "ES",
                "party_type": "CUSTOMER",
                "phone": "+34-93-4567890",
                "email": "export@ceramica-espana.es",
                "website": "https://www.ceramica-espana.es",
            },
            {
                "name": "Cítricos Levante SL",
                "legal_name": "Cítricos Levante Sociedad Limitada",
                "tax_id": "B23456789",
                "city": "Valencia",
                "country": "ES",
                "party_type": "CUSTOMER",
                "phone": "+34-96-1234567",
                "email": "export@citricos-levante.es",
                "website": "https://www.citricos-levante.es",
            },
            {
                "name": "Automoción del Sur SL",
                "legal_name": "Automoción del Sur SL",
                "tax_id": "C34567890",
                "city": "Madrid",
                "country": "ES",
                "party_type": "CUSTOMER",
                "phone": "+34-91-5678901",
                "email": "export@automotion-sur.es",
                "website": "https://www.automotion-sur.es",
            },
            {
                "name": "Aceites Ecológicos SL",
                "legal_name": "Aceites Ecológicos Sociedad Limitada",
                "tax_id": "D45678901",
                "city": "Valencia",
                "country": "ES",
                "party_type": "CUSTOMER",
                "phone": "+34-96-2345678",
                "email": "export@aceites-ecologicos.es",
                "website": "https://www.aceites-ecologicos.es",
            },
            {
                "name": "Moda Ibérica SL",
                "legal_name": "Moda Ibérica SL",
                "tax_id": "E56789012",
                "city": "Barcelona",
                "country": "ES",
                "party_type": "CUSTOMER",
                "phone": "+34-93-6789012",
                "email": "export@moda-iberica.es",
                "website": "https://www.moda-iberica.es",
            },
            {
                "name": "Bodegas Torres",
                "legal_name": "Bodegas Torres SA",
                "tax_id": "F67890123",
                "city": "Madrid",
                "country": "ES",
                "party_type": "CUSTOMER",
                "phone": "+34-91-7890123",
                "email": "export@bodegas-torres.es",
                "website": "https://www.bodegas-torres.es",
            },
            {
                "name": "Maquinaria Industrial SA",
                "legal_name": "Maquinaria Industrial SA",
                "tax_id": "G78901234",
                "city": "Bilbao",
                "country": "ES",
                "party_type": "CUSTOMER",
                "phone": "+34-94-4567890",
                "email": "export@maquinaria-industrial.es",
                "website": "https://www.maquinaria-industrial.es",
            },
            {
                "name": "Alimentos Selectos SL",
                "legal_name": "Alimentos Selectos SL",
                "tax_id": "H89012345",
                "city": "Vigo",
                "country": "ES",
                "party_type": "CUSTOMER",
                "phone": "+34-986-234567",
                "email": "export@alimentos-selectos.es",
                "website": "https://www.alimentos-selectos.es",
            },
            # 5 Importers
            {
                "name": "Electrónica Moderna SL",
                "legal_name": "Electrónica Moderna SL",
                "tax_id": "I90123456",
                "city": "Madrid",
                "country": "ES",
                "party_type": "CUSTOMER",
                "phone": "+34-91-8901234",
                "email": "import@electronica-moderna.es",
                "website": "https://www.electronica-moderna.es",
            },
            {
                "name": "Textiles Asiáticos SA",
                "legal_name": "Textiles Asiáticos SA",
                "tax_id": "J01234567",
                "city": "Barcelona",
                "country": "ES",
                "party_type": "CUSTOMER",
                "phone": "+34-93-9012345",
                "email": "import@textiles-asiaticos.es",
                "website": "https://www.textiles-asiaticos.es",
            },
            {
                "name": "Maquinaria Pesada SL",
                "legal_name": "Maquinaria Pesada SL",
                "tax_id": "K12345678",
                "city": "Bilbao",
                "country": "ES",
                "party_type": "CUSTOMER",
                "phone": "+34-94-5678901",
                "email": "import@maquinaria-pesada.es",
                "website": "https://www.maquinaria-pesada.es",
            },
            {
                "name": "Materias Primas Química",
                "legal_name": "Materias Primas Química SL",
                "tax_id": "L23456789",
                "city": "Valencia",
                "country": "ES",
                "party_type": "CUSTOMER",
                "phone": "+34-96-3456789",
                "email": "import@materias-primas-quimica.es",
                "website": "https://www.materias-primas-quimica.es",
            },
            {
                "name": "Productos Químicos Industria",
                "legal_name": "Productos Químicos Industria SA",
                "tax_id": "M34567890",
                "city": "Vigo",
                "country": "ES",
                "party_type": "CUSTOMER",
                "phone": "+34-986-345678",
                "email": "import@productos-quimicos.es",
                "website": "https://www.productos-quimicos.es",
            },
            # 4 Navíeras (Carriers)
            {
                "name": "Balearia",
                "legal_name": "Balearia SA",
                "tax_id": "N45678901",
                "city": "Valencia",
                "country": "ES",
                "party_type": "CARRIER",
                "phone": "+34-96-4567890",
                "email": "booking@balearia.com",
                "website": "https://www.balearia.com",
            },
            {
                "name": "Naviera Armas",
                "legal_name": "Naviera Armas SA",
                "tax_id": "O56789012",
                "city": "Vigo",
                "country": "ES",
                "party_type": "CARRIER",
                "phone": "+34-986-456789",
                "email": "booking@naviera-armas.es",
                "website": "https://www.naviera-armas.es",
            },
            {
                "name": "Trasmediterranea",
                "legal_name": "Trasmediterranea SA",
                "tax_id": "P67890123",
                "city": "Madrid",
                "country": "ES",
                "party_type": "CARRIER",
                "phone": "+34-91-9876543",
                "email": "booking@trasmediterranea.es",
                "website": "https://www.trasmediterranea.es",
            },
            {
                "name": "Grimaldi",
                "legal_name": "Grimaldi Lines Spain SL",
                "tax_id": "Q78901234",
                "city": "Barcelona",
                "country": "ES",
                "party_type": "CARRIER",
                "phone": "+34-93-1234567",
                "email": "booking@grimaldi.es",
                "website": "https://www.grimaldi.com",
            },
            # 3 Agentes (Agents/Forwarders)
            {
                "name": "Logista Logistics",
                "legal_name": "Logista Logistics SL",
                "tax_id": "R89012345",
                "city": "Barcelona",
                "country": "ES",
                "party_type": "AGENT",
                "phone": "+34-93-2345678",
                "email": "info@logista-logistics.es",
                "website": "https://www.logista-logistics.es",
            },
            {
                "name": "Boluda Logistics",
                "legal_name": "Boluda Logistics SA",
                "tax_id": "S90123456",
                "city": "Madrid",
                "country": "ES",
                "party_type": "AGENT",
                "phone": "+34-91-3456789",
                "email": "info@boluda-logistics.es",
                "website": "https://www.boluda-logistics.es",
            },
            {
                "name": "Tiba Logistics",
                "legal_name": "Tiba Logistics SL",
                "tax_id": "T01234567",
                "city": "Valencia",
                "country": "ES",
                "party_type": "AGENT",
                "phone": "+34-96-5678901",
                "email": "info@tiba-logistics.es",
                "website": "https://www.tiba-logistics.es",
            },
        ]

        created_count = 0
        skipped_count = 0

        for party_data in parties_data:
            tax_id = party_data["tax_id"]
            party_type = party_data.pop("party_type")

            # Check if party already exists
            if Party.objects.filter(tax_id=tax_id).exists():
                self.stdout.write(
                    self.style.WARNING(
                        f"Skipping {party_data['name']} (tax_id={tax_id}) - already exists"
                    )
                )
                skipped_count += 1
                continue

            # Map role_taxonomy based on party_type
            if party_type == "CUSTOMER":
                role_taxonomy = Party.RoleTaxonomy.SHIPPER
            elif party_type == "CARRIER":
                role_taxonomy = Party.RoleTaxonomy.CARRIER
            elif party_type == "AGENT":
                role_taxonomy = Party.RoleTaxonomy.AGENT
            else:
                role_taxonomy = Party.RoleTaxonomy.OTHER

            # Create party
            party = Party.objects.create(
                entity_type=Party.EntityType.COMPANY,
                role_taxonomy=role_taxonomy,
                **party_data,
            )

            created_count += 1
            self.stdout.write(
                self.style.SUCCESS(
                    f"Created {party_type}: {party.name} (tax_id={tax_id})"
                )
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"\n✓ Seed completed: {created_count} created, {skipped_count} skipped"
            )
        )
