"""
Seed PartyContact with realistic department-based contacts.
4-7 contacts per party (associated), plus 2-3 unassociated for later linking.
"""
import random
import uuid
from django.core.management.base import BaseCommand
from core.models import Party, PartyContact


class Command(BaseCommand):
    help = "Seed PartyContact database with realistic departmental contacts"

    # Department titles and roles
    DEPARTMENTS = {
        "es": [
            ("FINANCE", "Jefe de Finanzas"),
            ("FINANCE", "Contador"),
            ("SALES", "Gerente de Ventas"),
            ("SALES", "Ejecutivo de Ventas"),
            ("OPERATIONS", "Director de Operaciones"),
            ("LOGISTICS", "Supervisor Logístico"),
            ("MARKETING", "Gerente de Marketing"),
            ("MANAGEMENT", "Gerente de Recursos Humanos"),
            ("LOGISTICS", "Jefe de Logística"),
            ("PURCHASING", "Encargado de Compras"),
            ("EXPORT", "Especialista en Exportación"),
            ("IMPORT", "Especialista en Importación"),
            ("LEGAL", "Asesor Legal"),
            ("QUALITY", "Responsable de Calidad"),
        ],
        "en": [
            ("FINANCE", "Finance Manager"),
            ("FINANCE", "Accountant"),
            ("SALES", "Sales Manager"),
            ("SALES", "Sales Executive"),
            ("OPERATIONS", "Operations Director"),
            ("LOGISTICS", "Logistics Supervisor"),
            ("MARKETING", "Marketing Manager"),
            ("MANAGEMENT", "HR Manager"),
            ("LOGISTICS", "Logistics Chief"),
            ("PURCHASING", "Procurement Officer"),
            ("EXPORT", "Export Specialist"),
            ("IMPORT", "Import Specialist"),
            ("LEGAL", "Legal Advisor"),
            ("QUALITY", "Quality Manager"),
        ],
    }

    # First names by country
    FIRST_NAMES = {
        "ES": ["Juan", "María", "Carlos", "Ana", "Pedro", "Rosa", "Miguel", "Carmen", "Diego", "Isabel"],
        "PT": ["João", "Maria", "José", "Ana", "Paulo", "Rosa", "Miguel", "Carla", "António", "Madalena"],
        "FR": ["Jean", "Marie", "Pierre", "Anne", "Louis", "Isabelle", "Michel", "Catherine", "François", "Sophie"],
        "DE": ["Hans", "Maria", "Klaus", "Petra", "Wolfgang", "Gabriele", "Stefan", "Claudia", "Peter", "Angelika"],
        "IT": ["Marco", "Maria", "Giovanni", "Giulia", "Paolo", "Rosa", "Antonio", "Francesca", "Andrea", "Alessandra"],
        "NL": ["Jan", "Maria", "Pieter", "Anna", "Kees", "Rita", "Bart", "Katrien", "Erik", "Marlies"],
        "BE": ["Jan", "Marie", "Filip", "Anna", "Karel", "Rosa", "Dirk", "Katerina", "Bart", "Sophia"],
        "CH": ["Hans", "Maria", "Klaus", "Petra", "Jean", "Marie", "Marco", "Giulia", "Stefan", "Sabine"],
        "AT": ["Franz", "Maria", "Klaus", "Petra", "Wolfgang", "Gabriele", "Stefan", "Claudia", "Helmut", "Angelika"],
        "CZ": ["Jan", "Marie", "Petr", "Anna", "Pavel", "Tereza", "Josef", "Michaela", "Tomáš", "Magdaléna"],
        "SK": ["Jan", "Mária", "Peter", "Anna", "Pavol", "Katarina", "Jozef", "Zuzana", "Tomáš", "Viera"],
        "PL": ["Jan", "Maria", "Piotr", "Anna", "Paweł", "Zofia", "Józef", "Barbara", "Tadeusz", "Krystyna"],
        "HU": ["János", "Mária", "Péter", "Ágnes", "Pavel", "Klara", "József", "Zsuzsanna", "Attila", "Erzsébet"],
        "RO": ["Ion", "Maria", "Gheorghe", "Ana", "Vasile", "Rosa", "Mihai", "Florencia", "Dumitru", "Margareta"],
        "BG": ["Ivan", "Maria", "Georgi", "Anna", "Pavel", "Rosa", "Mihail", "Francheska", "Dimitar", "Margarita"],
        "GR": ["Ioannis", "Maria", "Dimitrios", "Anna", "Panagiotis", "Rosa", "Nikolaos", "Katerina", "Georgios", "Sophia"],
        "TR": ["Mehmet", "Ayşe", "Ahmet", "Fatma", "Ali", "Zeynep", "Mustafa", "Emine", "Hasan", "Nuriye"],
        "US": ["John", "Mary", "James", "Patricia", "Michael", "Linda", "David", "Barbara", "Robert", "Susan"],
        "CA": ["John", "Mary", "James", "Patricia", "Michael", "Linda", "David", "Barbara", "Robert", "Susan"],
        "MX": ["Juan", "María", "Carlos", "Ana", "Pedro", "Rosa", "Miguel", "Carmen", "Diego", "Isabel"],
        "BR": ["João", "Maria", "José", "Ana", "Paulo", "Rosa", "Miguel", "Carla", "Antonio", "Madalena"],
        "AR": ["Juan", "María", "Carlos", "Ana", "Pedro", "Rosa", "Miguel", "Carmen", "Diego", "Isabel"],
        "CL": ["Juan", "María", "Carlos", "Ana", "Pedro", "Rosa", "Miguel", "Carmen", "Diego", "Isabel"],
        "PE": ["Juan", "María", "Carlos", "Ana", "Pedro", "Rosa", "Miguel", "Carmen", "Diego", "Isabel"],
        "CO": ["Juan", "María", "Carlos", "Ana", "Pedro", "Rosa", "Miguel", "Carmen", "Diego", "Isabel"],
        "CN": ["Wei", "Fang", "Zhang", "Hui", "Wang", "Ying", "Li", "Mei", "Liu", "Jing"],
        "JP": ["Hiroshi", "Yuki", "Takeshi", "Sakura", "Kenji", "Aiko", "Masaru", "Chiyo", "Noboru", "Hana"],
        "KR": ["Min-jun", "Ji-won", "Sung-ho", "Eun-ji", "Jae-sung", "Mi-sun", "Dae-jung", "Hye-jin", "Jin-ho", "Na-ri"],
        "IN": ["Raj", "Priya", "Anil", "Deepa", "Vikram", "Ananya", "Suresh", "Kavya", "Arjun", "Meera"],
        "PK": ["Ali", "Fatima", "Ahmed", "Aisha", "Hassan", "Zainab", "Muhammad", "Hana", "Khalid", "Layla"],
        "SG": ["Wei", "Lily", "Ravi", "Meena", "Chen", "Priya", "Tan", "Sophia", "Kumar", "Jade"],
        "MY": ["Ahmad", "Nur", "Rajesh", "Priya", "Mohd", "Siti", "Arun", "Nora", "Arjun", "Lim"],
        "TH": ["Somchai", "Aree", "Prasit", "Porn", "Sombat", "Noi", "Anand", "Lek", "Chakra", "Nuna"],
        "VN": ["Trung", "Linh", "Quang", "Huong", "Minh", "Nhi", "Anh", "Yen", "Hùng", "Hương"],
        "ID": ["Budi", "Siti", "Ahmad", "Fatima", "Rudi", "Nur", "Bambang", "Eka", "Adi", "Putri"],
        "PH": ["Juan", "Maria", "Jose", "Ana", "Pedro", "Rosa", "Miguel", "Carmen", "Diego", "Isabel"],
        "BD": ["Ali", "Fatima", "Ahmed", "Aisha", "Hassan", "Zainab", "Muhammad", "Hana", "Khalid", "Layla"],
        "LK": ["Raj", "Priya", "Anil", "Deepa", "Vikram", "Ananya", "Suresh", "Kavya", "Arjun", "Meera"],
        "AU": ["John", "Mary", "James", "Patricia", "Michael", "Linda", "David", "Barbara", "Robert", "Susan"],
        "NZ": ["John", "Mary", "James", "Patricia", "Michael", "Linda", "David", "Barbara", "Robert", "Susan"],
        "ZA": ["Johan", "Maria", "Pieter", "Anna", "Karel", "Rosa", "Dirk", "Katerina", "Bart", "Sophia"],
        "EG": ["Ahmed", "Fatima", "Hassan", "Aisha", "Muhammad", "Zainab", "Ali", "Hana", "Khalid", "Layla"],
        "NG": ["Chukwu", "Zainab", "Emeka", "Aisha", "Adebayo", "Nkechi", "Kwame", "Hana", "Kofi", "Amara"],
        "KE": ["James", "Mary", "Joseph", "Patricia", "David", "Linda", "Peter", "Barbara", "Robert", "Susan"],
        "AE": ["Ahmed", "Fatima", "Hassan", "Aisha", "Muhammad", "Zainab", "Ali", "Hana", "Khalid", "Layla"],
        "SA": ["Ahmed", "Fatima", "Hassan", "Aisha", "Muhammad", "Zainab", "Ali", "Hana", "Khalid", "Layla"],
        "IL": ["David", "Sarah", "Michael", "Rachel", "Jacob", "Miriam", "Benjamin", "Esther", "Solomon", "Hannah"],
        "QA": ["Ahmed", "Fatima", "Hassan", "Aisha", "Muhammad", "Zainab", "Ali", "Hana", "Khalid", "Layla"],
        "TW": ["Wei", "Fang", "Zhang", "Hui", "Wang", "Ying", "Li", "Mei", "Liu", "Jing"],
        "HK": ["Wei", "Lily", "Zhang", "Hui", "Wang", "Ying", "Chen", "Mei", "Liu", "Jing"],
    }

    # Last names by country
    LAST_NAMES = {
        "ES": ["García", "Rodríguez", "Martínez", "López", "González", "Hernández", "Pérez", "Sánchez", "Ramírez", "Torres"],
        "PT": ["Silva", "Santos", "Oliveira", "Sousa", "Gomes", "Monteiro", "Ferreira", "Costa", "Martins", "Alves"],
        "FR": ["Dupont", "Moreau", "Bernard", "Fournier", "Gérard", "Laurent", "Deschamps", "Dubois", "Leclerc", "Martin"],
        "DE": ["Müller", "Schmidt", "Fischer", "Weber", "Meyer", "Wagner", "Becker", "Schulz", "Hoffmann", "Schäfer"],
        "IT": ["Rossi", "Russo", "Ferrari", "Esposito", "Bianchi", "Romano", "Colombo", "Rizzo", "Marino", "Greco"],
        "NL": ["Jansen", "Janssen", "De Wit", "Hendriks", "Vermeulen", "van der Berg", "De Vos", "Bakker", "Kerkhof", "Vos"],
        "BE": ["Jansen", "Janssen", "De Wit", "Hendriks", "Vermeulen", "van der Berg", "De Vos", "Bakker", "Kerkhof", "Vos"],
        "CH": ["Müller", "Meier", "Schmid", "Keller", "Schmitz", "Lehmann", "König", "Krause", "Kaiser", "Kramer"],
        "AT": ["Müller", "Gruber", "Huber", "Schneider", "Fischer", "Wagner", "Bauer", "Hofer", "Pichler", "Steiner"],
        "CZ": ["Svoboda", "Nováková", "Dvořák", "Nováčková", "Horák", "Antonín", "Vácha", "Pešková", "Králova", "Cervenková"],
        "SK": ["Varga", "Kiss", "Nagy", "Molnár", "Tóth", "Baláž", "Kalina", "Šimko", "Dudáš", "Pavlovičová"],
        "PL": ["Nowak", "Wojcik", "Kaminski", "Lewandowski", "Wisniewski", "Dabrowski", "Piotrowski", "Grabowski", "Zielinski", "Michalski"],
        "HU": ["Nagy", "Molnár", "Kiss", "Tóth", "Varga", "Kovács", "Szász", "Horváth", "Bodnár", "Gyöngyösi"],
        "RO": ["Popescu", "Ion", "George", "Andreescu", "Constantinescu", "Diaconu", "Stoica", "Ionescu", "Popa", "Iancu"],
        "BG": ["Ivanov", "Petrov", "Georgiev", "Nikolov", "Aleksandrov", "Dimitrov", "Todorov", "Vasilev", "Mikhailov", "Fedorov"],
        "GR": ["Papadopoulos", "Papadopoulou", "Nikolaos", "Nikolopoulos", "Georgiou", "Georgiades", "Constantinou", "Constantinus", "Ioannou", "Ioannis"],
        "TR": ["Yılmaz", "Kaya", "Demir", "Aydın", "Çelik", "Şahin", "Polat", "Karaca", "Arslan", "Özdemir"],
        "US": ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez"],
        "CA": ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez"],
        "MX": ["García", "Rodríguez", "Martínez", "López", "González", "Hernández", "Pérez", "Sánchez", "Ramírez", "Torres"],
        "BR": ["Silva", "Santos", "Oliveira", "Sousa", "Gomes", "Monteiro", "Ferreira", "Costa", "Martins", "Alves"],
        "AR": ["García", "Rodríguez", "Martínez", "López", "González", "Hernández", "Pérez", "Sánchez", "Ramírez", "Torres"],
        "CL": ["García", "Rodríguez", "Martínez", "López", "González", "Hernández", "Pérez", "Sánchez", "Ramírez", "Torres"],
        "PE": ["García", "Rodríguez", "Martínez", "López", "González", "Hernández", "Pérez", "Sánchez", "Ramírez", "Torres"],
        "CO": ["García", "Rodríguez", "Martínez", "López", "González", "Hernández", "Pérez", "Sánchez", "Ramírez", "Torres"],
        "CN": ["Wang", "Li", "Liu", "Chen", "Yang", "Zhou", "Huang", "Xu", "Sun", "Guo"],
        "JP": ["Tanaka", "Suzuki", "Yamamoto", "Kobayashi", "Sato", "Nakamura", "Takahashi", "Watanabe", "Ito", "Yamada"],
        "KR": ["Kim", "Lee", "Park", "Choi", "Jung", "Kang", "Cho", "Yoon", "Jang", "Lim"],
        "IN": ["Sharma", "Singh", "Patel", "Kumar", "Rao", "Verma", "Joshi", "Nair", "Desai", "Gupta"],
        "PK": ["Khan", "Ahmed", "Ali", "Hassan", "Malik", "Hussain", "Ibrahim", "Aziz", "Rashid", "Nasir"],
        "SG": ["Wong", "Tan", "Lim", "Lee", "Chen", "Kumar", "Raj", "Patel", "Mehta", "Singh"],
        "MY": ["Ahmad", "Rahman", "Abdullah", "Hassan", "Hussain", "Ibrahim", "Aziz", "Rashid", "Nasir", "Malik"],
        "TH": ["Somsomboon", "Sapsomboon", "Ratanapol", "Somwang", "Pattana", "Sitthisack", "Vitoon", "Sangsai", "Boonchai", "Sumart"],
        "VN": ["Nguyen", "Tran", "Pham", "Hoang", "Vu", "Dang", "Bui", "Do", "Ngo", "Ly"],
        "ID": ["Wijaya", "Santoso", "Hermawan", "Susanto", "Putra", "Hariyanto", "Gunawan", "Purwanto", "Sriwijaya", "Soetrisno"],
        "PH": ["Garcia", "Rodriguez", "Martinez", "Lopez", "Gonzalez", "Hernandez", "Perez", "Sanchez", "Ramirez", "Torres"],
        "BD": ["Khan", "Ahmed", "Ali", "Hassan", "Malik", "Hussain", "Ibrahim", "Aziz", "Rashid", "Nasir"],
        "LK": ["Sharma", "Singh", "Patel", "Kumar", "Rao", "Verma", "Joshi", "Nair", "Desai", "Gupta"],
        "AU": ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez"],
        "NZ": ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez"],
        "ZA": ["Jansen", "Janssen", "De Wit", "Hendriks", "Vermeulen", "van der Berg", "De Vos", "Bakker", "Kerkhof", "Vos"],
        "EG": ["Khan", "Ahmed", "Ali", "Hassan", "Malik", "Hussain", "Ibrahim", "Aziz", "Rashid", "Nasir"],
        "NG": ["Okonkwo", "Obi", "Eze", "Nwankwo", "Adeyemi", "Adebayo", "Afolabi", "Akpan", "Ejiofor", "Okoro"],
        "KE": ["Njoroge", "Kimani", "Kariuki", "Ochieng", "Kipchoge", "Kiplagat", "Kipketer", "Koech", "Kemboi", "Kiplagat"],
        "AE": ["Khan", "Ahmed", "Ali", "Hassan", "Malik", "Hussain", "Ibrahim", "Aziz", "Rashid", "Nasir"],
        "SA": ["Khan", "Ahmed", "Ali", "Hassan", "Malik", "Hussain", "Ibrahim", "Aziz", "Rashid", "Nasir"],
        "IL": ["Levi", "Cohen", "Goldstein", "Silverstein", "Friedman", "Blum", "Stein", "Katz", "Rosen", "Schwartz"],
        "QA": ["Khan", "Ahmed", "Ali", "Hassan", "Malik", "Hussain", "Ibrahim", "Aziz", "Rashid", "Nasir"],
        "TW": ["Wang", "Li", "Liu", "Chen", "Yang", "Zhou", "Huang", "Xu", "Sun", "Guo"],
        "HK": ["Wong", "Chan", "Chen", "Huang", "Lau", "Lee", "Ho", "Hung", "Chung", "Tse"],
    }

    # Phone number formats by country
    PHONE_FORMATS = {
        "ES": ["+34 9{}1234567", "+34 6{}1234567"],
        "PT": ["+351 91{}23456", "+351 21{}234567"],
        "FR": ["+33 1{}23456789", "+33 6{}12345678"],
        "DE": ["+49 30{}123456", "+49 160{}123456"],
        "IT": ["+39 06{}1234567", "+39 320{}1234567"],
        "NL": ["+31 20{}123456", "+31 6{}12345678"],
        "BE": ["+32 2{}1234567", "+32 4{}12345678"],
        "CH": ["+41 44{}123456", "+41 79{}123456"],
        "AT": ["+43 1{}1234567", "+43 664{}1234567"],
        "CZ": ["+420 2{}1234567", "+420 604{}123456"],
        "SK": ["+421 2{}1234567", "+421 904{}123456"],
        "PL": ["+48 22{}1234567", "+48 607{}123456"],
        "HU": ["+36 1{}1234567", "+36 70{}123456"],
        "RO": ["+40 21{}1234567", "+40 723{}123456"],
        "BG": ["+359 2{}1234567", "+359 87{}123456"],
        "GR": ["+30 21{}12345678", "+30 69{}0123456"],
        "TR": ["+90 212{}1234567", "+90 535{}123456"],
        "US": ["+1 202{}1234567", "+1 650{}1234567"],
        "CA": ["+1 416{}1234567", "+1 778{}1234567"],
        "MX": ["+52 55{}12345678", "+52 1{}5512345678"],
        "BR": ["+55 11{}12345678", "+55 11{}987654321"],
        "AR": ["+54 11{}12345678", "+54 9{}11 1234-5678"],
        "CL": ["+56 2{}12345678", "+56 9{}12345678"],
        "PE": ["+51 1{}12345678", "+51 9{}12345678"],
        "CO": ["+57 1{}12345678", "+57 3{}1012345678"],
        "CN": ["+86 10{}12345678", "+86 138{}0012345"],
        "JP": ["+81 3{}12345678", "+81 90{}12345678"],
        "KR": ["+82 2{}12345678", "+82 10{}12345678"],
        "IN": ["+91 11{}12345678", "+91 98{}12345678"],
        "PK": ["+92 21{}1234567", "+92 300{}1234567"],
        "SG": ["+65 6{}1234567", "+65 8{}1234567"],
        "MY": ["+60 3{}12345678", "+60 12{}3456789"],
        "TH": ["+66 2{}1234567", "+66 8{}1234567"],
        "VN": ["+84 24{}12345678", "+84 91{}2345678"],
        "ID": ["+62 21{}12345678", "+62 812{}3456789"],
        "PH": ["+63 2{}12345678", "+63 91{}1234567"],
        "BD": ["+880 2{}1234567", "+880 171{}123456"],
        "LK": ["+94 11{}234567", "+94 77{}234567"],
        "AU": ["+61 2{}12345678", "+61 4{}12345678"],
        "NZ": ["+64 2{}1234567", "+64 2{}1234567"],
        "ZA": ["+27 11{}1234567", "+27 71{}1234567"],
        "EG": ["+20 2{}12345678", "+20 100{}123456"],
        "NG": ["+234 1{}1234567", "+234 803{}1234567"],
        "KE": ["+254 20{}123456", "+254 71{}1234567"],
        "AE": ["+971 4{}1234567", "+971 5{}1234567"],
        "SA": ["+966 11{}1234567", "+966 5{}12345678"],
        "IL": ["+972 2{}1234567", "+972 50{}1234567"],
        "QA": ["+974 4{}1234567", "+974 5{}1234567"],
        "TW": ["+886 2{}12345678", "+886 9{}12345678"],
        "HK": ["+852 2{}12345678", "+852 9{}12345678"],
    }

    def handle(self, *args, **options):
        self.stdout.write("Starting PartyContact seeding...")

        # Clear existing contacts
        PartyContact.objects.all().delete()
        self.stdout.write(self.style.SUCCESS("Cleared existing contacts"))

        # Create or get "Unassigned Contacts" party for generic contacts
        unassigned_party, created = Party.objects.get_or_create(
            name="[Unassigned Contacts]",
            defaults={
                "legal_name": "Unassigned Contacts Pool",
                "country": "XX",
                "entity_type": Party.EntityType.COMPANY,
                "billing_profile": Party.BillingProfile.STANDARD,
                "is_active": True,
            }
        )
        if created:
            self.stdout.write(self.style.SUCCESS("Created Unassigned Contacts pool"))

        parties = Party.objects.all().order_by("country")
        total_contacts = 0
        associated_count = 0
        unassociated_count = 0

        for party in parties:
            country_code = party.country
            is_spanish = country_code in ["ES", "MX", "AR", "CL", "PE", "CO"]
            lang = "es" if is_spanish else "en"

            # Generate 4-7 associated contacts
            num_associated = random.randint(4, 7)
            for i in range(num_associated):
                department, role = random.choice(self.DEPARTMENTS.get(lang, self.DEPARTMENTS["en"]))
                first_name = random.choice(self.FIRST_NAMES.get(country_code, self.FIRST_NAMES["US"]))
                last_name = random.choice(self.LAST_NAMES.get(country_code, self.LAST_NAMES["US"]))
                phone_template = random.choice(self.PHONE_FORMATS.get(country_code, self.PHONE_FORMATS["US"]))
                phone = phone_template.format(random.randint(100, 999))

                # Create contact with available fields (ensure unique email)
                email_base = f"{first_name.lower()}.{last_name.lower()}{i+1}@{party.name.lower().replace(' ', '')}.com"
                contact = PartyContact.objects.create(
                    party=party,
                    name=f"{first_name} {last_name}",
                    phone=phone,
                    email=email_base,
                    position=department,
                )
                associated_count += 1
                total_contacts += 1

            # Generate 2-3 unassociated contacts (in the unassigned pool)
            num_unassociated = random.randint(2, 3)
            for i in range(num_unassociated):
                department, role = random.choice(self.DEPARTMENTS.get(lang, self.DEPARTMENTS["en"]))
                first_name = random.choice(self.FIRST_NAMES.get(country_code, self.FIRST_NAMES["US"]))
                last_name = random.choice(self.LAST_NAMES.get(country_code, self.LAST_NAMES["US"]))
                phone_template = random.choice(self.PHONE_FORMATS.get(country_code, self.PHONE_FORMATS["US"]))
                phone = phone_template.format(random.randint(100, 999))

                # Unassociated contact (in the unassigned pool, available for later linking)
                # Use short UUID to ensure uniqueness
                unique_id = str(uuid.uuid4())[:8]
                contact = PartyContact.objects.create(
                    party=unassigned_party,
                    name=f"{first_name} {last_name} [{unique_id}]",
                    phone=phone,
                    email=f"{first_name.lower()}.{last_name.lower()}.{unique_id}@generic-contact.com",
                    position=department,
                )
                unassociated_count += 1
                total_contacts += 1

        self.stdout.write(self.style.SUCCESS(f"✓ Seeding complete:"))
        self.stdout.write(self.style.SUCCESS(f"  - {associated_count} associated contacts"))
        self.stdout.write(self.style.SUCCESS(f"  - {unassociated_count} unassociated contacts"))
        self.stdout.write(self.style.SUCCESS(f"  - {total_contacts} total contacts created"))
