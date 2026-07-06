"""
ClientHub - Seed masivo multi-anual (2023-2026).
~1500+ registros distribuidos en 3 anos para ML realista.
"""
import random
from datetime import date, datetime, time, timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.utils import timezone

from core.models import (
    User, Client, ClientContact, Product, ClientPriceList,
    Opportunity, Quotation, Invoice, Payment, Commission,
    Project, Milestone, TimeEntry, Expense, Asset,
    ActivityLog, AuditLog, Notification,
    InvoiceLine, CreditNote, Contract,
    PartyRole, Party, PartyRoleAssignment, PartyContact, Location, Route, Currency,
    RateConcept, QuotationLine, Booking, Shipment, Container,
    ShipmentContainer, Cargo, Package, BillOfLading, ShippingInstruction, EventTracking,
)

random.seed(42)
TODAY = date.today()


def d(days_ago):
    return TODAY - timedelta(days=days_ago)


def rand_date(start, end):
    delta = (end - start).days
    return start + timedelta(days=random.randint(0, max(delta, 1)))


def money(low, high):
    return Decimal(str(round(random.uniform(low, high), 2)))


class Command(BaseCommand):
    help = "Seed masivo multi-anual (~1500+ registros, 2023-2026)"

    def handle(self, *args, **options):
        self.stdout.write("=" * 70)
        self.stdout.write("  CLIENTHUB - Seed masivo multi-anual")
        self.stdout.write("=" * 70)

        self._seed_nvocc_demo_flow()

        if Client.objects.exists():
            self._ok("Seed legacy omitido: clientes existentes")
            return

        if User.objects.filter(username="admin").exists():
            self._ok("Seed legacy omitido: usuario admin existente")
            return

        # ==================================================================
        # USUARIOS (10)
        # ==================================================================
        admin = User.objects.create_superuser(
            username="admin", email="admin@clienthub.local",
            password="admin1234", first_name="Carlos", last_name="Garcia",
            role=User.Role.ADMIN, commission_rate=Decimal("0.00"),
        )
        sellers_data = [
            ("mlopez", "Maria", "Lopez", "10.00"),
            ("jmartinez", "Javier", "Martinez", "8.50"),
            ("cnavarro", "Carmen", "Navarro", "9.00"),
            ("dmoreno", "Daniel", "Moreno", "7.50"),
            ("lsanchez", "Lucia", "Sanchez", "11.00"),
            ("rortega", "Roberto", "Ortega", "9.50"),
        ]
        sellers = []
        for u, fn, ln, c in sellers_data:
            sellers.append(User.objects.create_user(
                username=u, email=f"{u}@clienthub.local", password="vendedor1234",
                first_name=fn, last_name=ln, role=User.Role.SALES,
                commission_rate=Decimal(c),
            ))

        support = []
        for u, fn, ln in [("aruiz", "Ana", "Ruiz"), ("pgarcia", "Pablo", "Garcia"), ("iblanco", "Irene", "Blanco")]:
            support.append(User.objects.create_user(
                username=u, email=f"{u}@clienthub.local", password="soporte1234",
                first_name=fn, last_name=ln, role=User.Role.SUPPORT,
                commission_rate=Decimal("0.00"),
            ))
        all_users = [admin] + sellers + support
        self._ok(f"Usuarios: {User.objects.count()}")

        # ==================================================================
        # CLIENTES (25)
        # ==================================================================
        clients_raw = [
            ("Mediterranean Tile Export S.L.", "ESB21010001", "Calle Logistica 1, Barcelona, Spain", "+34 961 210101", "ops1@demo-nvocc.example", "Legacy CRM mirror of Party / Customer Master customer.", False),
            ("Azulejos Levante S.A.", "ESB21010002", "Calle Logistica 2, Bilbao, Spain", "+34 962 210102", "ops2@demo-nvocc.example", "Legacy CRM mirror of Party / Customer Master customer.", True),
            ("Bodega Costa Atlantica S.L.", "ESB21010003", "Calle Logistica 3, Madrid, Spain", "+34 963 210103", "ops3@demo-nvocc.example", "Legacy CRM mirror of Party / Customer Master customer.", False),
            ("Textil Moda Iberia S.L.", "ESB21010004", "Calle Logistica 4, Valencia, Spain", "+34 964 210104", "ops4@demo-nvocc.example", "Legacy CRM mirror of Party / Customer Master customer.", False),
            ("Solar Components Murcia S.A.", "ESB21010005", "Calle Logistica 5, Barcelona, Spain", "+34 965 210105", "ops5@demo-nvocc.example", "Legacy CRM mirror of Party / Customer Master customer.", True),
            ("Friofarma Europa S.L.", "ESB21010006", "Calle Logistica 6, Bilbao, Spain", "+34 966 210106", "ops6@demo-nvocc.example", "Temperature-controlled logistics customer aligned with party data.", True),
            ("Maquinaria Norte Export S.L.", "ESB21010007", "Calle Logistica 7, Madrid, Spain", "+34 967 210107", "ops7@demo-nvocc.example", "Legacy CRM mirror of Party / Customer Master customer.", False),
            ("Ceramicas Castellon 1920 S.A.", "ESB21010008", "Calle Logistica 8, Valencia, Spain", "+34 968 210108", "ops8@demo-nvocc.example", "Legacy CRM mirror of Party / Customer Master customer.", False),
            ("Olivares del Sur S.Coop.", "ESB21010009", "Calle Logistica 9, Barcelona, Spain", "+34 969 210109", "ops9@demo-nvocc.example", "Export food customer aligned with party data.", False),
            ("Muebles Habitat Valencia S.L.", "ESB21010010", "Calle Logistica 10, Bilbao, Spain", "+34 960 210110", "ops10@demo-nvocc.example", "Legacy CRM mirror of Party / Customer Master customer.", False),
            ("Electrodomesticos Ebro S.A.", "ESB21010011", "Calle Logistica 11, Madrid, Spain", "+34 961 210111", "ops11@demo-nvocc.example", "Legacy CRM mirror of Party / Customer Master customer.", True),
            ("Juguetes Mediterraneo S.L.", "ESB21010012", "Calle Logistica 12, Valencia, Spain", "+34 962 210112", "ops12@demo-nvocc.example", "Seasonal export customer aligned with party data.", False),
            ("Alimentacion Seco Iberia S.L.", "ESB21010013", "Calle Logistica 13, Barcelona, Spain", "+34 963 210113", "ops13@demo-nvocc.example", "Legacy CRM mirror of Party / Customer Master customer.", False),
            ("Quimica Verde Tarragona S.A.", "ESB21010014", "Calle Logistica 14, Bilbao, Spain", "+34 964 210114", "ops14@demo-nvocc.example", "DG/compliance-sensitive logistics customer aligned with party data.", True),
            ("Repuestos Industriales Bilbao S.L.", "ESB21010015", "Calle Logistica 15, Madrid, Spain", "+34 965 210115", "ops15@demo-nvocc.example", "Legacy CRM mirror of Party / Customer Master customer.", False),
            ("Calzado Elche Global S.L.", "ESB21010016", "Calle Logistica 16, Valencia, Spain", "+34 966 210116", "ops16@demo-nvocc.example", "Legacy CRM mirror of Party / Customer Master customer.", False),
            ("Vinos del Sur Export S.A.", "ESB21010017", "Calle Logistica 17, Barcelona, Spain", "+34 967 210117", "ops17@demo-nvocc.example", "Export wine customer aligned with party data.", False),
            ("Cosmetica Barcelona S.L.", "ESB21010018", "Calle Logistica 18, Bilbao, Spain", "+34 968 210118", "ops18@demo-nvocc.example", "Legacy CRM mirror of Party / Customer Master customer.", False),
            ("Herramientas Cantabrico S.L.", "ESB21010019", "Calle Logistica 19, Madrid, Spain", "+34 969 210119", "ops19@demo-nvocc.example", "Legacy CRM mirror of Party / Customer Master customer.", False),
            ("Packaging Circular Iberia S.A.", "ESB21010020", "Calle Logistica 20, Valencia, Spain", "+34 960 210120", "ops20@demo-nvocc.example", "Legacy CRM mirror of Party / Customer Master customer.", True),
            ("Valencia Bonded Warehouse", "WH21010001", "Port logistics area 1, Spain", "+34 971 210101", "warehouse1@demo-nvocc.example", "Legacy CRM supplier record complementing warehouse party master data.", True),
            ("Barcelona ZAL Consolidation", "WH21010002", "Port logistics area 2, Spain", "+34 972 210102", "warehouse2@demo-nvocc.example", "Legacy CRM supplier record complementing warehouse party master data.", True),
            ("Ocean Blue Line", "CAR21010001", "Carrier desk 1, Barcelona, Spain", "+34 931 210101", "bookings1@demo-nvocc.example", "Legacy CRM supplier record complementing carrier party master data.", True),
            ("Iberian Sea Carriers", "CAR21010002", "Carrier desk 2, Barcelona, Spain", "+34 932 210102", "bookings2@demo-nvocc.example", "Legacy CRM supplier record complementing carrier party master data.", True),
            ("Sindh Destination Agency", "AGT21010001", "Destination agency office 1", "+00 91 210101", "release1@demo-nvocc.example", "Legacy CRM supplier record complementing destination agent party master data.", True),
        ]
        clients = []
        for bname, tax, addr, phone, email, wiki, cpx in clients_raw:
            clients.append(Client.objects.create(
                business_name=bname, tax_id=tax, address=addr, phone=phone,
                email=email, wiki_notes=wiki, is_complex=cpx,
                risk_status=Client.RiskStatus.GREEN,
            ))

        # Contacts (2-3 per client)
        fnames = ["Pedro", "Laura", "Miguel", "Sofia", "Andres", "Elena", "Francisco",
                   "Isabel", "Raul", "Marta", "Jorge", "Teresa", "Alberto", "Nuria",
                   "Diego", "Cristina", "Pablo", "Lucia", "Sergio", "Eva",
                   "Alvaro", "Beatriz", "Carlos", "Diana", "Fernando"]
        lnames = ["Sanchez", "Fernandez", "Herrero", "Delgado", "Romero", "Torres",
                   "Vega", "Castro", "Ortiz", "Munoz", "Molina", "Jimenez", "Ruiz", "Blanco"]
        roles = ["Director General", "Director Financiero", "Responsable TI",
                 "Responsable Compras", "Administrativo/a", "Director Comercial",
                 "Jefe de Proyecto", "Contabilidad"]
        for i, cl in enumerate(clients):
            for j in range(random.choice([2, 2, 3])):
                fn = fnames[(i * 3 + j) % len(fnames)]
                ln = lnames[(i * 3 + j) % len(lnames)]
                domain = cl.email.split("@")[1]
                ClientContact.objects.create(
                    client=cl, name=f"{fn} {ln}", role=roles[(i*3+j) % len(roles)],
                    email=f"{fn.lower()}.{ln.lower()}@{domain}",
                    phone=f"+34 6{random.randint(10,99)} {random.randint(100,999)} {random.randint(100,999)}",
                    is_primary=(j == 0),
                )
        self._ok(f"Clientes: {Client.objects.count()} | Contactos: {ClientContact.objects.count()}")

        # ==================================================================
        # PRODUCTOS (12)
        # ==================================================================
        prods_raw = [
            ("ERP Cloud Basico", "Licencia anual ERP modulo basico", "4500.00"),
            ("ERP Cloud Premium", "Licencia anual ERP todos los modulos", "12000.00"),
            ("Consultoria de Procesos", "Jornada consultoria optimizacion", "800.00"),
            ("Soporte Tecnico Premium", "Pack anual soporte 24/7", "2400.00"),
            ("Migracion de Datos", "Servicio migracion sistema legacy", "6000.00"),
            ("Modulo CRM", "Extension CRM para ERP Cloud", "3200.00"),
            ("Modulo RRHH", "Extension Recursos Humanos", "2800.00"),
            ("Formacion Presencial", "Jornada formacion in-situ 8h", "1200.00"),
            ("Hosting Dedicado", "Servidor dedicado mensual", "450.00"),
            ("Auditoria de Seguridad", "Revision completa seguridad IT", "5500.00"),
            ("Desarrollo a Medida", "Hora de desarrollo personalizado", "95.00"),
            ("Backup Cloud", "Servicio backup cloud mensual", "180.00"),
        ]
        products = []
        for name, desc, price in prods_raw:
            products.append(Product.objects.create(
                name=name, description=desc, default_price=Decimal(price)
            ))
        self._ok(f"Productos: {Product.objects.count()}")

        # ==================================================================
        # TARIFAS (~60)
        # ==================================================================
        for cl in clients:
            for prod in random.sample(products, random.randint(2, 5)):
                discount = Decimal(str(random.choice([0, 0, 5, 10, 15]))) / 100
                ClientPriceList.objects.create(
                    client=cl, product=prod,
                    unit_price=(prod.default_price * (1 - discount)).quantize(Decimal("0.01")),
                )
        self._ok(f"Tarifas: {ClientPriceList.objects.count()}")

        # ==================================================================
        # OPORTUNIDADES (80) - distribuidas 2023-2026
        # ==================================================================
        opp_statuses = ([Opportunity.Status.CLOSED_WON] * 4 +
                        [Opportunity.Status.CLOSED_LOST] * 2 +
                        [Opportunity.Status.QUOTATION] * 2 +
                        [Opportunity.Status.LEAD] * 2)
        opportunities = []
        for _ in range(80):
            cl = random.choice(clients)
            prod = random.choice(products)
            seller = random.choice(sellers)
            st = random.choice(opp_statuses)
            val = prod.default_price * Decimal(str(random.choice([1, 1, 2, 3, 5, 8])))
            opp = Opportunity(
                client=cl, product_description=prod.name, value=val,
                status=st, assigned_to=seller,
            )
            opp.save()
            # Backdate created_at
            days_ago = random.randint(0, 900)
            Opportunity.objects.filter(pk=opp.pk).update(
                created_at=timezone.now() - timedelta(days=days_ago)
            )
            opportunities.append(opp)
        self._ok(f"Oportunidades: {Opportunity.objects.count()}")

        # ==================================================================
        # PRESUPUESTOS (35)
        # ==================================================================
        quotations = []
        qi = 0
        for opp in opportunities:
            if opp.status in (Opportunity.Status.QUOTATION, Opportunity.Status.CLOSED_WON):
                if opp.status == Opportunity.Status.CLOSED_WON:
                    vs = Quotation.ValidationStatus.APPROVED
                elif qi % 4 == 0:
                    vs = Quotation.ValidationStatus.REJECTED
                else:
                    vs = Quotation.ValidationStatus.PENDING
                q = Quotation.objects.create(
                    client=opp.client, opportunity=opp, value=opp.value,
                    validation_status=vs,
                )
                quotations.append(q)
                qi += 1
        self._ok(f"Presupuestos: {Quotation.objects.count()}")

        # ==================================================================
        # FACTURAS (60) - distribuidas 2023-2026 para ML
        # ==================================================================
        invoices = []
        inv_seq = 1
        approved = [q for q in quotations if q.validation_status == Quotation.ValidationStatus.APPROVED]

        # Facturas vinculadas a presupuestos aprobados
        for q in approved:
            days_ago = random.randint(5, 800)
            inv_date = d(days_ago)
            year = inv_date.year
            subtotal = q.value
            tax = (subtotal * Decimal("0.21")).quantize(Decimal("0.01"))
            total = subtotal + tax
            st = random.choice([Invoice.Status.PAID] * 6 + [Invoice.Status.SENT, Invoice.Status.OVERDUE])
            inv = Invoice.objects.create(
                client=q.client, quotation=q,
                invoice_number=f"FAC-{year}-{inv_seq:04d}",
                date=inv_date, due_date=inv_date + timedelta(days=30),
                subtotal=subtotal, tax=tax, total=total, status=st,
            )
            invoices.append(inv)
            inv_seq += 1

        # Facturas recurrentes sin presupuesto (servicios mensuales)
        for month_offset in range(36):  # 3 anos de historia
            n_invoices = random.randint(1, 4)
            for _ in range(n_invoices):
                cl = random.choice(clients)
                inv_date = d(month_offset * 30 + random.randint(0, 25))
                year = inv_date.year
                subtotal = money(500, 15000)
                tax = (subtotal * Decimal("0.21")).quantize(Decimal("0.01"))
                total = subtotal + tax

                if month_offset < 3:  # Recientes: mix de estados
                    st = random.choice([Invoice.Status.PAID] * 3 + [Invoice.Status.SENT] * 2 + [Invoice.Status.OVERDUE, Invoice.Status.DRAFT])
                else:  # Antiguas: mayormente pagadas
                    st = random.choice([Invoice.Status.PAID] * 8 + [Invoice.Status.OVERDUE])

                inv = Invoice.objects.create(
                    client=cl, quotation=None,
                    invoice_number=f"FAC-{year}-{inv_seq:04d}",
                    date=inv_date, due_date=inv_date + timedelta(days=30),
                    subtotal=subtotal, tax=tax, total=total, status=st,
                )
                invoices.append(inv)
                inv_seq += 1
        self._ok(f"Facturas: {Invoice.objects.count()}")

        # ==================================================================
        # LINEAS DE FACTURA (~200)
        # ==================================================================
        for inv in invoices:
            n_lines = random.randint(1, 4)
            for li in range(n_lines):
                prod = random.choice(products)
                qty = Decimal(str(random.choice([1, 1, 2, 3, 5, 10])))
                price = prod.default_price * Decimal(str(random.choice([0.8, 0.9, 1.0, 1.0, 1.1])))
                disc = Decimal(str(random.choice([0, 0, 0, 5, 10])))
                InvoiceLine.objects.create(
                    invoice=inv, product=prod,
                    description=f"{prod.name} - Servicio",
                    quantity=qty, unit_price=price.quantize(Decimal("0.01")),
                    discount_pct=disc, line_total=Decimal("0"),
                )
        self._ok(f"Lineas de factura: {InvoiceLine.objects.count()}")

        # ==================================================================
        # PAGOS (~80)
        # ==================================================================
        methods = list(Payment.Method.values)
        for inv in invoices:
            if inv.status == Invoice.Status.PAID:
                Payment.objects.create(
                    invoice=inv, amount=inv.total,
                    date=inv.date + timedelta(days=random.randint(3, 25)),
                    method=random.choice(methods),
                    status=Payment.Status.COMPLETED,
                )
            elif inv.status == Invoice.Status.OVERDUE:
                partial = (inv.total * Decimal(str(random.choice([0.3, 0.5])))).quantize(Decimal("0.01"))
                Payment.objects.create(
                    invoice=inv, amount=partial,
                    date=inv.due_date + timedelta(days=random.randint(1, 20)),
                    method=random.choice(methods), status=Payment.Status.COMPLETED,
                )
                Payment.objects.create(
                    invoice=inv, amount=inv.total - partial,
                    date=d(0), method=random.choice(methods), status=Payment.Status.PENDING,
                )
            elif inv.status == Invoice.Status.SENT and random.random() > 0.6:
                Payment.objects.create(
                    invoice=inv, amount=inv.total, date=d(random.randint(0, 5)),
                    method=random.choice(methods), status=Payment.Status.PENDING,
                )
        self._ok(f"Pagos: {Payment.objects.count()}")

        # ==================================================================
        # COMISIONES
        # ==================================================================
        for inv in Invoice.objects.filter(status=Invoice.Status.PAID):
            opp = None
            if inv.quotation and inv.quotation.opportunity:
                opp = inv.quotation.opportunity
            else:
                opp = Opportunity.objects.filter(
                    client=inv.client, status=Opportunity.Status.CLOSED_WON
                ).first()
            if opp and opp.assigned_to.commission_rate > 0:
                amt = (inv.total * opp.assigned_to.commission_rate / 100).quantize(Decimal("0.01"))
                paid = random.choice([True, True, True, False])
                Commission.objects.create(
                    invoice=inv, user_seller=opp.assigned_to, amount=amt,
                    paid=paid,
                    paid_at=timezone.now() - timedelta(days=random.randint(1, 60)) if paid else None,
                )
        self._ok(f"Comisiones: {Commission.objects.count()}")

        # ==================================================================
        # NOTAS DE CREDITO (8)
        # ==================================================================
        overdue_invs = list(Invoice.objects.filter(status=Invoice.Status.OVERDUE)[:8])
        nc_seq = 1
        for inv in overdue_invs:
            CreditNote.objects.create(
                invoice=inv,
                credit_note_number=f"NC-{inv.date.year}-{nc_seq:04d}",
                date=inv.date + timedelta(days=random.randint(30, 90)),
                reason=random.choice([
                    "Devolucion parcial por defecto en servicio",
                    "Descuento comercial acordado posteriormente",
                    "Error en el calculo del importe original",
                    "Abono por retraso en la entrega",
                ]),
                amount=(inv.total * Decimal(str(random.choice([0.1, 0.15, 0.2, 0.25])))).quantize(Decimal("0.01")),
                status=random.choice([CreditNote.Status.ISSUED, CreditNote.Status.APPLIED]),
            )
            nc_seq += 1
        self._ok(f"Notas de credito: {CreditNote.objects.count()}")

        # ==================================================================
        # CONTRATOS (20)
        # ==================================================================
        ct_seq = 1
        contract_titles = [
            "Mantenimiento ERP Anual", "Soporte Premium 24/7",
            "Hosting y Backup Cloud", "Consultoria Estrategica",
            "Desarrollo a Medida", "Licencia Software",
            "Servicio de Migracion", "Auditoria de Seguridad Anual",
            "Formacion Continua", "Gestion de Infraestructura",
        ]
        for _ in range(20):
            cl = random.choice(clients)
            start = rand_date(date(2023, 1, 1), date(2026, 1, 1))
            duration = random.choice([180, 365, 365, 730])
            end = start + timedelta(days=duration)
            if end <= TODAY:
                st = random.choice([Contract.Status.EXPIRED, Contract.Status.RENEWED])
            elif start <= TODAY:
                st = Contract.Status.ACTIVE
            else:
                st = Contract.Status.DRAFT
            opp = random.choice(list(Opportunity.objects.filter(client=cl)[:3]) or [None])
            Contract.objects.create(
                client=cl, opportunity=opp,
                contract_number=f"CTR-{start.year}-{ct_seq:04d}",
                title=random.choice(contract_titles),
                start_date=start, end_date=end,
                value=money(3000, 50000),
                auto_renew=random.choice([True, True, False]),
                conditions="Condiciones estandar. Revision anual.",
                status=st,
            )
            ct_seq += 1
        self._ok(f"Contratos: {Contract.objects.count()}")

        # ==================================================================
        # PROYECTOS (15) + HITOS (~55)
        # ==================================================================
        won = list(Opportunity.objects.filter(status=Opportunity.Status.CLOSED_WON)[:15])
        proj_sts = [Project.Status.PLANNING, Project.Status.IN_PROGRESS,
                    Project.Status.IN_PROGRESS, Project.Status.COMPLETED, Project.Status.COMPLETED]
        projects = []
        ms_templates = [
            "Kickoff y planificacion", "Analisis de requisitos", "Diseno de solucion",
            "Implementacion fase 1", "Implementacion fase 2", "Testing y QA",
            "Formacion usuarios", "Go-live", "Revision post-implantacion",
        ]
        for opp in won:
            ps = random.choice(proj_sts)
            proj = Project.objects.create(
                client=opp.client, opportunity=opp,
                name=f"Proyecto: {opp.product_description[:40]} - {opp.client.business_name[:25]}",
                status=ps,
            )
            projects.append(proj)
            for name in random.sample(ms_templates, random.randint(3, 6)):
                offset = random.randint(-60, 60)
                ms_date = d(-offset)
                if ps == Project.Status.COMPLETED:
                    ms_st = Milestone.Status.COMPLETED
                elif ms_date < TODAY:
                    ms_st = random.choice([Milestone.Status.COMPLETED] * 3 + [Milestone.Status.DELAYED])
                else:
                    ms_st = Milestone.Status.PENDING
                Milestone.objects.create(project=proj, name=name, due_date=ms_date, status=ms_st)
        self._ok(f"Proyectos: {Project.objects.count()} | Hitos: {Milestone.objects.count()}")

        # ==================================================================
        # HORAS (100) - distribuidas en 2 anos
        # ==================================================================
        hour_descs = [
            "Analisis de requisitos funcionales", "Configuracion de modulos",
            "Reunion de seguimiento", "Desarrollo de integraciones",
            "Migracion de datos historicos", "Pruebas de aceptacion",
            "Soporte post-implantacion", "Revision de incidencias",
            "Formacion a usuarios", "Documentacion tecnica",
            "Optimizacion de rendimiento", "Deploy a produccion",
            "Sesion de refinamiento", "Configuracion de informes",
            "Resolucion de bugs", "Diseno de arquitectura",
        ]
        workers = sellers + support
        for _ in range(100):
            cl = random.choice(clients)
            user = random.choice(workers)
            proj = random.choice(projects) if random.random() > 0.3 else None
            hours = Decimal(str(random.choice([1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8])))
            rate = Decimal(str(random.choice([55, 65, 75, 85, 90, 100, 120])))
            TimeEntry.objects.create(
                client=cl, user=user, project=proj,
                date=d(random.randint(1, 700)),
                hours=hours, description=random.choice(hour_descs),
                hourly_rate=rate, total_cost=Decimal("0"),
            )
        self._ok(f"Horas: {TimeEntry.objects.count()}")

        # ==================================================================
        # GASTOS (60) - distribuidos en 2 anos
        # ==================================================================
        exp_descs = [
            "Desplazamiento a oficina del cliente", "Almuerzo de trabajo",
            "Material de oficina", "Taxi aeropuerto", "Hotel 1 noche",
            "Parking centro ciudad", "Licencia software auxiliar",
            "Impresion documentacion", "Envio certificado",
            "Billete AVE ida/vuelta", "Alquiler sala reunion",
            "Compra adaptadores/cables", "Gasolina vehiculo empresa",
            "Mensajeria urgente", "Dietas jornada completa",
        ]
        for _ in range(60):
            Expense.objects.create(
                client=random.choice(clients), date=d(random.randint(1, 700)),
                description=random.choice(exp_descs),
                amount=money(15, 500),
                billable=random.choice([True, True, True, False]),
            )
        self._ok(f"Gastos: {Expense.objects.count()}")

        # ==================================================================
        # ACTIVOS (30)
        # ==================================================================
        asset_tmpl = [
            ("ERP Cloud Basico - Licencia {y}", "ECB-{y}-{s:03d}"),
            ("ERP Cloud Premium - Licencia {y}", "ECP-{y}-{s:03d}"),
            ("Soporte Tecnico Premium {y}", "STP-{y}-{s:03d}"),
            ("Modulo CRM - Licencia {y}", "CRM-{y}-{s:03d}"),
            ("Modulo RRHH - Licencia {y}", "HRM-{y}-{s:03d}"),
            ("Hosting Dedicado Plan Anual", "HST-{y}-{s:03d}"),
            ("Certificado SSL Wildcard", "SSL-{y}-{s:03d}"),
            ("Backup Cloud Anual", "BCK-{y}-{s:03d}"),
        ]
        for i in range(30):
            cl = random.choice(clients)
            tmpl = random.choice(asset_tmpl)
            y = random.choice([2024, 2025, 2026])
            exp = date(y + 1, random.randint(1, 12), random.randint(1, 28))
            near = (exp - TODAY).days < 30 and exp >= TODAY
            Asset.objects.create(
                client=cl,
                product_name=tmpl[0].format(y=y),
                license_key=tmpl[1].format(y=y, s=i + 1),
                expiration_date=exp,
                notification_sent=near and random.random() > 0.5,
            )
        self._ok(f"Activos: {Asset.objects.count()}")

        # ==================================================================
        # LOG DE GESTION (80) - distribuidos
        # ==================================================================
        act_types = list(ActivityLog.ActivityType.values)
        act_descs = {
            "CALL": ["Llamada seguimiento comercial", "Llamada resolver incidencia", "Llamada presentar nuevos servicios", "Seguimiento telefonico post-venta"],
            "MEETING": ["Reunion presencial en oficinas", "Videoconferencia revision trimestral", "Reunion kickoff proyecto", "Presentacion resultados"],
            "EMAIL": ["Envio propuesta comercial", "Confirmacion condiciones pago", "Envio informe mensual", "Respuesta solicitud tecnica"],
            "NOTE": ["Interes en ampliar modulo", "Cambio contacto principal", "Satisfaccion con soporte", "Posible upsell detectado"],
            "RECOVERY_TASK": ["Sin actividad 60 dias", "Factura vencida 30 dias", "Reactivacion cliente inactivo"],
        }
        for _ in range(80):
            atype = random.choice(act_types)
            desc = random.choice(act_descs.get(atype, ["Actividad registrada"]))
            cl = random.choice(clients)
            al = ActivityLog(
                client=cl, user=random.choice(all_users),
                activity_type=atype, description=f"{desc} - {cl.business_name}",
            )
            al.save()
            ActivityLog.objects.filter(pk=al.pk).update(
                created_at=timezone.now() - timedelta(days=random.randint(0, 500))
            )
        self._ok(f"Actividades: {ActivityLog.objects.count()}")

        # ==================================================================
        # NOTIFICACIONES (30)
        # ==================================================================
        notif_msgs = [
            "Factura {inv} pagada por {cl}", "ALERTA: Factura vencida de {cl}",
            "Hito retrasado en proyecto de {cl}", "Presupuesto pendiente para {cl}",
            "Activo por expirar para {cl}", "Oportunidad cerrada en {cl}",
            "Cliente {cl} inactivo 90 dias", "Comision liquidada por venta a {cl}",
            "Contrato proximo a expirar para {cl}", "Nuevo lead registrado para {cl}",
        ]
        for _ in range(30):
            cl = random.choice(clients)
            Notification.objects.create(
                user=random.choice(all_users),
                message=random.choice(notif_msgs).format(
                    inv=f"FAC-2026-{random.randint(1,99):04d}", cl=cl.business_name
                ),
                read=random.choice([True, True, False, False, False]),
            )
        self._ok(f"Notificaciones: {Notification.objects.count()}")

        # ==================================================================
        # RECALCULAR SEMAFOROS
        # ==================================================================
        for cl in clients:
            cl.update_risk_status()
        risk = {}
        for cl in Client.objects.all():
            risk[cl.risk_status] = risk.get(cl.risk_status, 0) + 1
        self._ok(f"Semaforo: GREEN={risk.get('GREEN',0)} YELLOW={risk.get('YELLOW',0)} RED={risk.get('RED',0)}")

        # ==================================================================
        # RESUMEN
        # ==================================================================
        self.stdout.write("\n" + "=" * 70)
        self.stdout.write("  RESUMEN DE DATOS")
        self.stdout.write("=" * 70)
        models = [
            ("User", User), ("Client", Client), ("ClientContact", ClientContact),
            ("Product", Product), ("ClientPriceList", ClientPriceList),
            ("Opportunity", Opportunity), ("Quotation", Quotation),
            ("Invoice", Invoice), ("InvoiceLine", InvoiceLine),
            ("Payment", Payment), ("Commission", Commission),
            ("CreditNote", CreditNote), ("Contract", Contract),
            ("Project", Project), ("Milestone", Milestone),
            ("TimeEntry", TimeEntry), ("Expense", Expense), ("Asset", Asset),
            ("ActivityLog", ActivityLog), ("AuditLog", AuditLog),
            ("Notification", Notification),
        ]
        total = 0
        for name, model in models:
            count = model.objects.count()
            total += count
            self.stdout.write(f"  {name:<20} {count:>5}")
        self.stdout.write("-" * 70)
        self.stdout.write(f"  {'TOTAL':<20} {total:>5}")
        self.stdout.write("=" * 70)
        self.stdout.write(self.style.SUCCESS("\n  Seed completado."))

    def _ok(self, msg):
        self.stdout.write(self.style.SUCCESS(f"  [OK] {msg}"))

    def _seed_nvocc_demo_flow(self):
        currencies = {}
        for code, name, symbol in [
            ("EUR", "Euro", "EUR"),
            ("USD", "US Dollar", "$"),
            ("GBP", "Pound Sterling", "GBP"),
        ]:
            currencies[code], _ = Currency.objects.update_or_create(
                code=code,
                defaults={"name": name, "symbol": symbol, "is_active": True},
            )

        role_data = [
            ("customer", "Customer"),
            ("shipper", "Shipper"),
            ("exporter", "Exporter"),
            ("consignee", "Consignee"),
            ("receiver", "Receiver"),
            ("notify_party", "Notify party"),
            ("carrier", "Carrier"),
            ("shipping_company", "Shipping company"),
            ("ocean_carrier", "Ocean carrier"),
            ("feeder", "Feeder / Cabotage"),
            ("cabotage", "Cabotage operator"),
            ("airline", "Airline"),
            ("air_cargo_carrier", "Air cargo carrier"),
            ("road_carrier", "Road carrier"),
            ("rail_operator", "Rail operator"),
            ("agent", "Agent"),
            ("correspondent", "Correspondent"),
            ("warehouse", "Warehouse"),
            ("terminal_operator", "Terminal operator"),
            ("port_operator", "Port operator"),
            ("customs_broker", "Customs broker"),
            ("trucker", "Trucker"),
            ("supplier", "Supplier"),
            ("consolidator", "Consolidator"),
            ("freight_forwarder", "Freight forwarder"),
        ]
        roles = {}
        for code, name in role_data:
            roles[code], _ = PartyRole.objects.update_or_create(
                code=code,
                defaults={"name": name, "description": f"NVOCC demo {name.lower()}", "is_active": True},
            )

        party_groups = {
            "maritime": [
                ("Ocean Blue Line", "CAR21010001", "bookings1@demo-nvocc.example", "+34 931 210101", "Carrier desk 1, Barcelona, Spain", "ES", "CT", "Barcelona", ["carrier", "shipping_company", "supplier", "ocean_carrier"], Party.BillingProfile.PREPAID),
                ("Iberian Sea Carriers", "CAR21010002", "bookings2@demo-nvocc.example", "+34 932 210102", "Carrier desk 2, Barcelona, Spain", "ES", "CT", "Barcelona", ["carrier", "shipping_company", "supplier", "ocean_carrier"], Party.BillingProfile.PREPAID),
                ("Atlantic Bridge Shipping", "CAR21010003", "bookings3@demo-nvocc.example", "+34 933 210103", "Carrier desk 3, Valencia, Spain", "ES", "VC", "Valencia", ["carrier", "shipping_company", "supplier", "ocean_carrier"], Party.BillingProfile.PREPAID),
                ("Mediterranean Box Lines", "CAR21010004", "bookings4@demo-nvocc.example", "+34 934 210104", "Carrier desk 4, Valencia, Spain", "ES", "VC", "Valencia", ["carrier", "shipping_company", "supplier", "ocean_carrier"], Party.BillingProfile.PREPAID),
                ("Europa Feeder Service", "CAR21010005", "bookings5@demo-nvocc.example", "+34 935 210105", "Carrier desk 5, Barcelona, Spain", "ES", "CT", "Barcelona", ["carrier", "shipping_company", "supplier", "feeder", "cabotage"], Party.BillingProfile.PREPAID),
                ("Horizon Ocean Line", "CAR21010006", "bookings6@demo-nvocc.example", "+34 936 210106", "Carrier desk 6, Bilbao, Spain", "ES", "PV", "Bilbao", ["carrier", "shipping_company", "supplier", "ocean_carrier"], Party.BillingProfile.PREPAID),
                ("Alboran Maritime", "CAR21010007", "bookings7@demo-nvocc.example", "+34 937 210107", "Carrier desk 7, Algeciras, Spain", "ES", "AN", "Algeciras", ["carrier", "shipping_company", "supplier", "feeder", "cabotage"], Party.BillingProfile.PREPAID),
                ("Global Container Partners", "CAR21010008", "bookings8@demo-nvocc.example", "+34 938 210108", "Carrier desk 8, Tarragona, Spain", "ES", "CT", "Tarragona", ["carrier", "shipping_company", "supplier", "ocean_carrier"], Party.BillingProfile.PREPAID),
                ("Short Sea Nexus", "CAB21010001", "cabotage1@demo-nvocc.example", "+34 939 210109", "Short sea desk 1, Barcelona, Spain", "ES", "CT", "Barcelona", ["feeder", "cabotage"], Party.BillingProfile.PREPAID),
                ("Balearic Coastal Cargo", "CAB21010002", "cabotage2@demo-nvocc.example", "+34 930 210110", "Short sea desk 2, Palma, Spain", "ES", "PM", "Palma", ["feeder", "cabotage"], Party.BillingProfile.PREPAID),
            ],
            "air": [
                ("Iberia Air Cargo Solutions", "AIR21010001", "air1@demo-nvocc.example", "+34 911 210101", "Air cargo terminal 1, Madrid, Spain", "ES", "MD", "Madrid", ["airline", "air_cargo_carrier"], Party.BillingProfile.PREPAID),
                ("Catalonia Air Freight Hub", "AIR21010002", "air2@demo-nvocc.example", "+34 912 210102", "Air cargo terminal 2, Barcelona, Spain", "ES", "CT", "Barcelona", ["airline", "air_cargo_carrier"], Party.BillingProfile.PREPAID),
                ("Madrid SkyCargo Desk", "AIR21010003", "air3@demo-nvocc.example", "+34 913 210103", "Air cargo terminal 3, Madrid, Spain", "ES", "MD", "Madrid", ["airline", "air_cargo_carrier"], Party.BillingProfile.PREPAID),
                ("Valencia Air Logistics", "AIR21010004", "air4@demo-nvocc.example", "+34 914 210104", "Air cargo terminal 4, Valencia, Spain", "ES", "VC", "Valencia", ["airline", "air_cargo_carrier"], Party.BillingProfile.PREPAID),
                ("Andalus Air Express", "AIR21010005", "air5@demo-nvocc.example", "+34 915 210105", "Air cargo terminal 5, Malaga, Spain", "ES", "AN", "Malaga", ["airline", "air_cargo_carrier"], Party.BillingProfile.PREPAID),
                ("Pyrenees Cargo Airways", "AIR21010006", "air6@demo-nvocc.example", "+34 916 210106", "Air cargo terminal 6, Zaragoza, Spain", "ES", "AR", "Zaragoza", ["airline", "air_cargo_carrier"], Party.BillingProfile.PREPAID),
                ("MedAir Freight Network", "AIR21010007", "air7@demo-nvocc.example", "+34 917 210107", "Air cargo terminal 7, Seville, Spain", "ES", "AN", "Seville", ["airline", "air_cargo_carrier"], Party.BillingProfile.PREPAID),
                ("Cargo Wings Iberia", "AIR21010008", "air8@demo-nvocc.example", "+34 918 210108", "Air cargo terminal 8, Bilbao, Spain", "ES", "PV", "Bilbao", ["airline", "air_cargo_carrier"], Party.BillingProfile.PREPAID),
                ("Oceanic Air Charter", "AIR21010009", "air9@demo-nvocc.example", "+34 919 210109", "Air cargo terminal 9, Madrid, Spain", "ES", "MD", "Madrid", ["airline", "air_cargo_carrier"], Party.BillingProfile.PREPAID),
                ("Skyline Pharma Cargo", "AIR21010010", "air10@demo-nvocc.example", "+34 910 210110", "Air cargo terminal 10, Barcelona, Spain", "ES", "CT", "Barcelona", ["airline", "air_cargo_carrier"], Party.BillingProfile.PREPAID),
            ],
            "road": [
                ("Iberian Road Freight", "ROD21010001", "road1@demo-nvocc.example", "+34 951 210101", "Road hub 1, Madrid, Spain", "ES", "MD", "Madrid", ["road_carrier", "trucker"], Party.BillingProfile.STANDARD),
                ("Mediterranean Trucking Network", "ROD21010002", "road2@demo-nvocc.example", "+34 952 210102", "Road hub 2, Valencia, Spain", "ES", "VC", "Valencia", ["road_carrier", "trucker"], Party.BillingProfile.STANDARD),
                ("Valencia Road Shuttle", "ROD21010003", "road3@demo-nvocc.example", "+34 953 210103", "Road hub 3, Valencia, Spain", "ES", "VC", "Valencia", ["road_carrier", "trucker"], Party.BillingProfile.STANDARD),
                ("North Coast Haulage", "ROD21010004", "road4@demo-nvocc.example", "+34 954 210104", "Road hub 4, Bilbao, Spain", "ES", "PV", "Bilbao", ["road_carrier", "trucker"], Party.BillingProfile.STANDARD),
                ("Madrid Cross-Dock Transport", "ROD21010005", "road5@demo-nvocc.example", "+34 955 210105", "Road hub 5, Madrid, Spain", "ES", "MD", "Madrid", ["road_carrier", "trucker"], Party.BillingProfile.STANDARD),
                ("Andalucia Road Connect", "ROD21010006", "road6@demo-nvocc.example", "+34 956 210106", "Road hub 6, Seville, Spain", "ES", "AN", "Seville", ["road_carrier", "trucker"], Party.BillingProfile.STANDARD),
                ("Catalan Land Bridge", "ROD21010007", "road7@demo-nvocc.example", "+34 957 210107", "Road hub 7, Barcelona, Spain", "ES", "CT", "Barcelona", ["road_carrier", "trucker"], Party.BillingProfile.STANDARD),
                ("Ebro Corridor Transport", "ROD21010008", "road8@demo-nvocc.example", "+34 958 210108", "Road hub 8, Zaragoza, Spain", "ES", "AR", "Zaragoza", ["road_carrier", "trucker"], Party.BillingProfile.STANDARD),
                ("Cantabrian Cargo Movers", "ROD21010009", "road9@demo-nvocc.example", "+34 959 210109", "Road hub 9, Santander, Spain", "ES", "CB", "Santander", ["road_carrier", "trucker"], Party.BillingProfile.STANDARD),
                ("Central Iberia Express", "ROD21010010", "road10@demo-nvocc.example", "+34 950 210110", "Road hub 10, Madrid, Spain", "ES", "MD", "Madrid", ["road_carrier", "trucker"], Party.BillingProfile.STANDARD),
            ],
            "rail": [
                ("EuroRail Cargo Iberia", "RAI21010001", "rail1@demo-nvocc.example", "+34 941 210101", "Rail terminal 1, Zaragoza corridor", "ES", "AR", "Zaragoza", ["rail_operator"], Party.BillingProfile.STANDARD),
                ("Zaragoza Rail Logistics", "RAI21010002", "rail2@demo-nvocc.example", "+34 942 210102", "Rail terminal 2, Zaragoza corridor", "ES", "AR", "Zaragoza", ["rail_operator"], Party.BillingProfile.STANDARD),
                ("Catalan Intermodal Rail", "RAI21010003", "rail3@demo-nvocc.example", "+34 943 210103", "Rail terminal 3, Barcelona corridor", "ES", "CT", "Barcelona", ["rail_operator"], Party.BillingProfile.STANDARD),
                ("Atlantic Rail Freight", "RAI21010004", "rail4@demo-nvocc.example", "+34 944 210104", "Rail terminal 4, Bilbao corridor", "ES", "PV", "Bilbao", ["rail_operator"], Party.BillingProfile.STANDARD),
                ("Central Corridor Rail Services", "RAI21010005", "rail5@demo-nvocc.example", "+34 945 210105", "Rail terminal 5, Madrid corridor", "ES", "MD", "Madrid", ["rail_operator"], Party.BillingProfile.STANDARD),
                ("Mediterranean Rail Link", "RAI21010006", "rail6@demo-nvocc.example", "+34 946 210106", "Rail terminal 6, Valencia corridor", "ES", "VC", "Valencia", ["rail_operator"], Party.BillingProfile.STANDARD),
                ("Pyrenees Rail Hub", "RAI21010007", "rail7@demo-nvocc.example", "+34 947 210107", "Rail terminal 7, Zaragoza corridor", "ES", "AR", "Zaragoza", ["rail_operator"], Party.BillingProfile.STANDARD),
                ("Iberian Intermodal Rail", "RAI21010008", "rail8@demo-nvocc.example", "+34 948 210108", "Rail terminal 8, Tarragona corridor", "ES", "CT", "Tarragona", ["rail_operator"], Party.BillingProfile.STANDARD),
                ("Southern Rail Gateway", "RAI21010009", "rail9@demo-nvocc.example", "+34 949 210109", "Rail terminal 9, Seville corridor", "ES", "AN", "Seville", ["rail_operator"], Party.BillingProfile.STANDARD),
                ("North Sea Rail Cargo", "RAI21010010", "rail10@demo-nvocc.example", "+34 940 210110", "Rail terminal 10, Bilbao corridor", "ES", "PV", "Bilbao", ["rail_operator"], Party.BillingProfile.STANDARD),
            ],
            "neutral": [
                ("Mediterranean Tile Export S.L.", "ESB21010001", "ops1@demo-nvocc.example", "+34 961 210101", "Calle Logistica 1, Barcelona, Spain", "ES", "CT", "Barcelona", ["customer", "shipper", "exporter"], Party.BillingProfile.STANDARD),
                ("Friofarma Europa S.L.", "ESB21010002", "ops2@demo-nvocc.example", "+34 962 210102", "Calle Logistica 2, Madrid, Spain", "ES", "MD", "Madrid", ["customer", "consignee"], Party.BillingProfile.STANDARD),
                ("Quimica Verde Tarragona S.A.", "ESB21010003", "ops3@demo-nvocc.example", "+34 963 210103", "Calle Logistica 3, Tarragona, Spain", "ES", "CT", "Tarragona", ["customer", "exporter"], Party.BillingProfile.STANDARD),
                ("Packaging Circular Iberia S.A.", "ESB21010004", "ops4@demo-nvocc.example", "+34 964 210104", "Calle Logistica 4, Valencia, Spain", "ES", "VC", "Valencia", ["customer", "shipper"], Party.BillingProfile.STANDARD),
                ("Sindh Destination Agency", "AGT21010001", "release1@demo-nvocc.example", "+00 91 210101", "Destination agency office 1", "MA", "", "Casablanca", ["agent", "correspondent"], Party.BillingProfile.STANDARD),
                ("Rio de la Plata Logistics", "AGT21010002", "release2@demo-nvocc.example", "+54 11 210102", "Destination agency office 2", "AR", "", "Buenos Aires", ["agent", "correspondent"], Party.BillingProfile.STANDARD),
                ("Maghreb Port Agency", "AGT21010003", "release3@demo-nvocc.example", "+212 5 210103", "Destination agency office 3", "MA", "", "Tanger", ["agent", "correspondent"], Party.BillingProfile.STANDARD),
                ("Andes Cargo Services", "AGT21010004", "release4@demo-nvocc.example", "+51 1 210104", "Destination agency office 4", "PE", "", "Callao", ["agent", "correspondent"], Party.BillingProfile.STANDARD),
                ("Valencia Bonded Warehouse", "WH21010001", "warehouse1@demo-nvocc.example", "+34 971 210101", "Port logistics area 1, Spain", "ES", "VC", "Valencia", ["warehouse", "supplier"], Party.BillingProfile.THIRD_PARTY),
                ("Barcelona ZAL Consolidation", "WH21010002", "warehouse2@demo-nvocc.example", "+34 972 210102", "Port logistics area 2, Spain", "ES", "CT", "Barcelona", ["warehouse", "supplier", "consolidator"], Party.BillingProfile.THIRD_PARTY),
            ],
        }
        location_specs = [
            ("Rotterdam Port", Location.LocationType.PORT, Location.Mode.SEA, "NLRTM", "NL", "Rotterdam", "", "Port of Rotterdam authority", "Port of Rotterdam Authority", "ops@portofrotterdam.com", "+31 10 210 100", "https://www.portofrotterdam.com", "RTM-SEA"),
            ("Antwerp Port", Location.LocationType.PORT, Location.Mode.SEA, "BEANR", "BE", "Antwerp", "", "Port of Antwerp-Bruges authority", "Port of Antwerp-Bruges", "ops@portofantwerpbruges.com", "+32 3 210 100", "https://www.portofantwerpbruges.com", "ANR-SEA"),
            ("Hamburg Port", Location.LocationType.PORT, Location.Mode.SEA, "DEHAM", "DE", "Hamburg", "", "Hamburg Port Authority", "Hamburg Port Authority", "info@hpa.hamburg.de", "+49 40 210 100", "https://www.hamburgportauthority.de", "HAM-SEA"),
            ("Bremerhaven Port", Location.LocationType.PORT, Location.Mode.SEA, "DEBRV", "DE", "Bremerhaven", "", "Port authority office", "bremenports", "info@bremenports.de", "+49 471 210 100", "https://www.bremenports.de", "BRV-SEA"),
            ("Valencia Port", Location.LocationType.PORT, Location.Mode.SEA, "ESVLC", "ES", "Valencia", "", "Port operator desk", "Valenciaport", "ops@valenciaport.com", "+34 96 210 100", "https://www.valenciaport.com", "VLC-SEA"),
            ("Barcelona Port", Location.LocationType.PORT, Location.Mode.SEA, "ESBCN", "ES", "Barcelona", "", "Port operator desk", "Port de Barcelona", "ops@portdebarcelona.cat", "+34 93 210 100", "https://www.portdebarcelona.cat", "BCN-SEA"),
            ("Algeciras Port", Location.LocationType.PORT, Location.Mode.SEA, "ESALG", "ES", "Algeciras", "", "Port operator desk", "APBA", "ops@apba.es", "+34 95 210 100", "https://www.apba.es", "ALG-SEA"),
            ("Le Havre Port", Location.LocationType.PORT, Location.Mode.SEA, "FRLEH", "FR", "Le Havre", "", "Port operator desk", "HAROPA Port", "contact@haropaport.com", "+33 2 210 100", "https://www.haropaport.com", "LEH-SEA"),
            ("Marseille Port", Location.LocationType.PORT, Location.Mode.SEA, "FRMRS", "FR", "Marseille", "", "Port operator desk", "GPMM", "info@marseille-port.fr", "+33 4 210 100", "https://www.marseille-port.fr", "MRS-SEA"),
            ("Genoa Port", Location.LocationType.PORT, Location.Mode.SEA, "ITGOA", "IT", "Genoa", "", "Port operator desk", "Port of Genoa", "info@portsofgenoa.com", "+39 10 210 100", "https://www.portsofgenoa.com", "GOA-SEA"),
            ("La Spezia Port", Location.LocationType.PORT, Location.Mode.SEA, "ITSPE", "IT", "La Spezia", "", "Port operator desk", "Port of La Spezia", "info@portlaspezia.it", "+39 18 210 100", "https://www.portlaspezia.it", "SPE-SEA"),
            ("Trieste Port", Location.LocationType.PORT, Location.Mode.SEA, "ITTRS", "IT", "Trieste", "", "Port operator desk", "Port of Trieste", "info@porttrieste.it", "+39 40 210 100", "https://www.porttrieste.it", "TRS-SEA"),
            ("Piraeus Port", Location.LocationType.PORT, Location.Mode.SEA, "GRPIR", "GR", "Piraeus", "", "Port operator desk", "OLP", "info@olp.gr", "+30 21 210 100", "https://www.olp.gr", "PIR-SEA"),
            ("Felixstowe Port", Location.LocationType.PORT, Location.Mode.SEA, "GBFXT", "GB", "Felixstowe", "", "Port operator desk", "Port of Felixstowe", "info@portoffelixstowe.co.uk", "+44 1394 210 100", "https://www.portoffelixstowe.co.uk", "FXT-SEA"),
            ("Southampton Port", Location.LocationType.PORT, Location.Mode.SEA, "GBSOU", "GB", "Southampton", "", "Port operator desk", "ABP Southampton", "info@abports.co.uk", "+44 2380 210 100", "https://www.abports.co.uk", "SOU-SEA"),
            ("Gdansk Port", Location.LocationType.PORT, Location.Mode.SEA, "PLGDN", "PL", "Gdansk", "", "Port operator desk", "Port of Gdansk", "info@portgdansk.pl", "+48 58 210 100", "https://www.portgdansk.pl", "GDN-SEA"),
            ("Copenhagen Port", Location.LocationType.PORT, Location.Mode.SEA, "DKCPH", "DK", "Copenhagen", "", "Port operator desk", "Port of Copenhagen", "info@portofcopenhagen.com", "+45 33 210 100", "https://www.portofcopenhagen.com", "CPH-SEA"),
            ("Dublin Port", Location.LocationType.PORT, Location.Mode.SEA, "IEDUB", "IE", "Dublin", "", "Port operator desk", "Dublin Port Company", "info@dublinport.ie", "+353 1 210 100", "https://www.dublinport.ie", "DUB-SEA"),
            ("Lisbon Port", Location.LocationType.PORT, Location.Mode.SEA, "PTLIS", "PT", "Lisbon", "", "Port operator desk", "Port of Lisbon", "info@portodelisboa.pt", "+351 21 210 100", "https://www.portodelisboa.pt", "LIS-SEA"),
            ("Rotterdam Seaport Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "NL", "Rotterdam", "3198", "Seaport terminal", "ECT", "ops@ect.nl", "+31 10 210 200", "https://www.ect.nl", "RTM-ECT"),
            ("Antwerp Seaport Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "BE", "Antwerp", "9130", "Seaport terminal", "PSA Antwerp", "ops@psa-antwerp.be", "+32 3 210 200", "https://www.psa-antwerp.be", "ANR-PSA"),
            ("Hamburg Container Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "DE", "Hamburg", "20457", "Container terminal", "HHLA", "ops@hhla.de", "+49 40 210 200", "https://www.hhla.de", "HAM-HHLA"),
            ("Valencia Container Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "ES", "Valencia", "46024", "Container terminal", "MSC Terminal", "ops@terminal.example", "+34 96 210 200", "https://example.com", "VLC-CT"),
            ("Barcelona Container Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "ES", "Barcelona", "08039", "Container terminal", "BEST", "ops@best.com", "+34 93 210 200", "https://www.best.com", "BCN-BEST"),
            ("Algeciras Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "ES", "Algeciras", "11201", "Container terminal", "APM Terminals", "ops@apmterminals.com", "+34 95 210 200", "https://www.apmterminals.com", "ALG-APM"),
            ("Le Havre Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "FR", "Le Havre", "76600", "Container terminal", "Terminal de France", "ops@tdf.fr", "+33 2 210 200", "https://www.tdf.fr", "LEH-TDF"),
            ("Marseille Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "FR", "Marseille", "13016", "Container terminal", "MPCT", "ops@mpct.fr", "+33 4 210 200", "https://www.mpct.fr", "MRS-MPCT"),
            ("Genoa Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "IT", "Genoa", "16149", "Container terminal", "VTE", "ops@vte.it", "+39 10 210 200", "https://www.vte.it", "GOA-VTE"),
            ("Piraeus Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "GR", "Piraeus", "18538", "Container terminal", "PCT", "ops@pct.com.gr", "+30 21 210 200", "https://www.pct.com.gr", "PIR-PCT"),
            ("Felixstowe Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "GB", "Felixstowe", "IP11", "Container terminal", "Hutchison Ports", "info@hutchisonports.co.uk", "+44 1394 210 200", "https://www.hutchisonports.co.uk", "FXT-HPC"),
            ("Southampton Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "GB", "Southampton", "SO15", "Container terminal", "DP World", "info@dpworld.com", "+44 2380 210 200", "https://www.dpworld.com", "SOU-DPW"),
            ("Gdansk Deepwater Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "PL", "Gdansk", "80-610", "Container terminal", "Baltic Hub", "info@baltichub.com", "+48 58 210 200", "https://www.baltichub.com", "GDN-BH"),
            ("Copenhagen Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "DK", "Copenhagen", "2150", "Container terminal", "CMP", "info@cmp.dk", "+45 33 210 200", "https://www.cmp.dk", "CPH-CMP"),
            ("Dublin Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "IE", "Dublin", "D01", "Container terminal", "Dublin Ferryport", "info@dublinferryport.ie", "+353 1 210 200", "https://www.dublinferryport.ie", "DUB-DFP"),
            ("Lisbon Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "", "PT", "Lisbon", "1990", "Container terminal", "Liscont", "info@liscont.com", "+351 21 210 200", "https://www.liscont.com", "LIS-LISCONT"),
            ("Amsterdam Airport Schiphol", Location.LocationType.AIRPORT, Location.Mode.AIR, "NLAMS", "NL", "Amsterdam", "1118", "Airport cargo terminal", "Schiphol Cargo", "cargo@schiphol.nl", "+31 20 210 300", "https://www.schipholcargo.com", "AMS-CARGO"),
            ("Frankfurt Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "DEFRA", "DE", "Frankfurt", "60547", "Airport cargo terminal", "FRA Cargo", "cargo@fraport.de", "+49 69 210 300", "https://www.fra-cargo.de", "FRA-CARGO"),
            ("Paris Charles de Gaulle Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "FRCDG", "FR", "Paris", "95700", "Airport cargo terminal", "Aeroports de Paris", "cargo@adp.fr", "+33 1 210 300", "https://www.parisaeroport.fr", "CDG-CARGO"),
            ("London Heathrow Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "GBLHR", "GB", "London", "TW6", "Airport cargo terminal", "Heathrow Cargo", "cargo@heathrow.com", "+44 20 210 300", "https://www.heathrow.com", "LHR-CARGO"),
            ("Brussels Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "BEBRU", "BE", "Brussels", "1930", "Airport cargo terminal", "Brussels Airport Cargo", "cargo@brusselsairport.be", "+32 2 210 300", "https://www.brusselsairport.be", "BRU-CARGO"),
            ("Madrid Barajas Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "ESMAD", "ES", "Madrid", "28042", "Airport cargo terminal", "Aena Cargo", "cargo@aena.es", "+34 91 210 300", "https://www.aena.es", "MAD-CARGO"),
            ("Barcelona El Prat Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "ESBCN", "ES", "Barcelona", "08820", "Airport cargo terminal", "Aena Cargo", "cargo@aena.es", "+34 93 210 301", "https://www.aena.es", "BCN-CARGO"),
            ("Milan Malpensa Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "ITMXP", "IT", "Milan", "21010", "Airport cargo terminal", "SEA Milano", "cargo@seamilano.eu", "+39 2 210 300", "https://www.milanomalpensa-airport.com", "MXP-CARGO"),
            ("Rome Fiumicino Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "ITFCO", "IT", "Rome", "00054", "Airport cargo terminal", "ADR Cargo", "cargo@adr.it", "+39 6 210 300", "https://www.adr.it", "FCO-CARGO"),
            ("Vienna Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "ATVIE", "AT", "Vienna", "1300", "Airport cargo terminal", "Vienna Cargo", "cargo@viennaairport.com", "+43 1 210 300", "https://www.viennaairport.com", "VIE-CARGO"),
            ("Prague Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "CZPRG", "CZ", "Prague", "16008", "Airport cargo terminal", "Prague Cargo", "cargo@prg.aero", "+420 2 210 300", "https://www.prg.aero", "PRG-CARGO"),
            ("Warsaw Chopin Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "PLWAW", "PL", "Warsaw", "00-001", "Airport cargo terminal", "LOT Cargo", "cargo@lotcargo.pl", "+48 22 210 300", "https://www.lotcargo.pl", "WAW-CARGO"),
            ("Copenhagen Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "DKCPH", "DK", "Copenhagen", "2770", "Airport cargo terminal", "Copenhagen Air Cargo", "cargo@cph.dk", "+45 32 210 300", "https://www.cph.dk", "CPH-CARGO"),
            ("Dublin Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "IEDUB", "IE", "Dublin", "K67", "Airport cargo terminal", "Dublin Airport Cargo", "cargo@daa.ie", "+353 1 210 300", "https://www.dublinairport.com", "DUB-CARGO"),
            ("Helsinki Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "FIHEL", "FI", "Helsinki", "01531", "Airport cargo terminal", "Finnair Cargo", "cargo@finnair.com", "+358 9 210 300", "https://www.helsinki-airport.fi", "HEL-CARGO"),
            ("Zurich Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "CHZRH", "CH", "Zurich", "8058", "Airport cargo terminal", "Swissport Cargo", "cargo@swissport.com", "+41 43 210 300", "https://www.zurich-airport.com", "ZRH-CARGO"),
            ("Oslo Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "NOOSL", "NO", "Oslo", "2060", "Airport cargo terminal", "Oslo Airport Cargo", "cargo@avinor.no", "+47 64 210 300", "https://www.osl.no", "OSL-CARGO"),
            ("Stockholm Arlanda Airport", Location.LocationType.AIRPORT, Location.Mode.AIR, "SEARN", "SE", "Stockholm", "19045", "Airport cargo terminal", "Swedavia Cargo", "cargo@swedavia.se", "+46 10 210 300", "https://www.swedavia.com", "ARN-CARGO"),
            ("Madrid Airport Cargo Terminal", Location.LocationType.AIR_CARGO_TERMINAL, Location.Mode.AIR, "", "ES", "Madrid", "28042", "Air cargo terminal", "Aena Cargo", "cargo@aena.es", "+34 91 210 301", "https://www.aena.es", "MAD-ACT"),
            ("Frankfurt Cargo City", Location.LocationType.AIR_CARGO_TERMINAL, Location.Mode.AIR, "", "DE", "Frankfurt", "60549", "Air cargo terminal", "Fraport Cargo", "cargo@fraport.de", "+49 69 210 301", "https://www.fraport.com", "FRA-ACT"),
            ("Amsterdam Schiphol Cargo Terminal", Location.LocationType.AIR_CARGO_TERMINAL, Location.Mode.AIR, "", "NL", "Amsterdam", "1118", "Air cargo terminal", "Schiphol Cargo", "cargo@schiphol.nl", "+31 20 210 301", "https://www.schipholcargo.com", "AMS-ACT"),
            ("Brussels Cargo Terminal", Location.LocationType.AIR_CARGO_TERMINAL, Location.Mode.AIR, "", "BE", "Brussels", "1930", "Air cargo terminal", "Brucargo", "cargo@brucargo.be", "+32 2 210 301", "https://www.brucargo.be", "BRU-ACT"),
            ("Paris Cargo Terminal", Location.LocationType.AIR_CARGO_TERMINAL, Location.Mode.AIR, "", "FR", "Paris", "95700", "Air cargo terminal", "ADP Cargo", "cargo@adp.fr", "+33 1 210 301", "https://www.parisaeroport.fr", "CDG-ACT"),
            ("London Heathrow Cargo Terminal", Location.LocationType.AIR_CARGO_TERMINAL, Location.Mode.AIR, "", "GB", "London", "TW6", "Air cargo terminal", "Heathrow Cargo", "cargo@heathrow.com", "+44 20 210 301", "https://www.heathrow.com", "LHR-ACT"),
            ("Milan Cargo Terminal", Location.LocationType.AIR_CARGO_TERMINAL, Location.Mode.AIR, "", "IT", "Milan", "21010", "Air cargo terminal", "Malpensa Cargo", "cargo@malpensacargo.it", "+39 2 210 301", "https://www.milanomalpensa-airport.com", "MXP-ACT"),
            ("Rome Cargo Terminal", Location.LocationType.AIR_CARGO_TERMINAL, Location.Mode.AIR, "", "IT", "Rome", "00054", "Air cargo terminal", "Fiumicino Cargo", "cargo@adr.it", "+39 6 210 301", "https://www.adr.it", "FCO-ACT"),
            ("Warsaw Cargo Terminal", Location.LocationType.AIR_CARGO_TERMINAL, Location.Mode.AIR, "", "PL", "Warsaw", "00-001", "Air cargo terminal", "Warsaw Cargo", "cargo@wawcargo.pl", "+48 22 210 301", "https://www.lotcargo.pl", "WAW-ACT"),
            ("Hamburg Rail Freight Hub", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "DEHAM", "DE", "Hamburg", "", "Rail cargo hub", "Hamburg Rail", "rail@hamburgrail.de", "+49 40 210 400", "https://www.hamburgrail.de", "HAM-RAIL"),
            ("Rotterdam Rail Freight Hub", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "NLRTM", "NL", "Rotterdam", "", "Rail cargo hub", "Rotterdam Rail", "rail@rotterdamrail.nl", "+31 10 210 400", "https://www.rotterdamrail.nl", "RTM-RAIL"),
            ("Antwerp Rail Freight Hub", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "BEANR", "BE", "Antwerp", "", "Rail cargo hub", "Antwerp Rail", "rail@antwerprrail.be", "+32 3 210 400", "https://www.antwerprrail.be", "ANR-RAIL"),
            ("Duisburg Rail Freight Hub", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "DEDUI", "DE", "Duisburg", "", "Rail cargo hub", "Duisport", "rail@duisport.de", "+49 203 210 400", "https://www.duisport.de", "DUI-RAIL"),
            ("Milan Rail Freight Hub", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "ITMIL", "IT", "Milan", "", "Rail cargo hub", "Milano Smistamento", "rail@milano.it", "+39 2 210 400", "https://www.terminalimilano.it", "MIL-RAIL"),
            ("Prague Rail Freight Hub", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "CZPRG", "CZ", "Prague", "", "Rail cargo hub", "Prague Intermodal", "rail@pragueintermodal.cz", "+420 2 210 400", "https://www.pragueintermodal.cz", "PRG-RAIL"),
            ("Warsaw Rail Freight Hub", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "PLWAW", "PL", "Warsaw", "", "Rail cargo hub", "Warsaw Rail", "rail@warsawrail.pl", "+48 22 210 400", "https://www.warsawrail.pl", "WAW-RAIL"),
            ("Vienna Rail Freight Hub", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "ATVIE", "AT", "Vienna", "", "Rail cargo hub", "Vienna Cargo", "rail@viennarail.at", "+43 1 210 400", "https://www.viennarail.at", "VIE-RAIL"),
            ("Budapest Rail Freight Hub", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "HUBUD", "HU", "Budapest", "", "Rail cargo hub", "Budapest Intermodal", "rail@budapestrail.hu", "+36 1 210 400", "https://www.budapestrail.hu", "BUD-RAIL"),
            ("Madrid Dry Port", Location.LocationType.DRY_PORT, Location.Mode.ROAD, "", "ES", "Madrid", "28001", "Dry port and customs hub", "Madrid Dry Port S.L.", "ops@madriddryport.example", "+34 91 210 400", "https://madriddryport.example", "DRY-MAD"),
            ("Zaragoza Dry Port", Location.LocationType.DRY_PORT, Location.Mode.ROAD, "", "ES", "Zaragoza", "50001", "Dry port and customs hub", "Zaragoza Dry Port S.L.", "ops@zaragozadryport.example", "+34 97 210 400", "https://zaragozadryport.example", "DRY-ZAZ"),
            ("Lyon Dry Port", Location.LocationType.DRY_PORT, Location.Mode.ROAD, "", "FR", "Lyon", "69000", "Dry port and customs hub", "Lyon Port Intermodal", "ops@lyondryport.fr", "+33 4 210 400", "https://lyondryport.fr", "DRY-LYS"),
            ("Milan Dry Port", Location.LocationType.DRY_PORT, Location.Mode.ROAD, "", "IT", "Milan", "20100", "Dry port and customs hub", "Milano Dry Port", "ops@milandryport.it", "+39 2 210 400", "https://milandryport.it", "DRY-MIL"),
            ("Prague Dry Port", Location.LocationType.DRY_PORT, Location.Mode.ROAD, "", "CZ", "Prague", "11000", "Dry port and customs hub", "Prague Dry Port", "ops@praguedryport.cz", "+420 2 210 400", "https://praguedryport.cz", "DRY-PRG"),
        ]
        location_lookup = {}
        terminal_child_specs = []
        for idx, (name, location_type, mode, unlocode, country, city, postal_code, address, operator_name, contact_email, contact_phone, website, terminal_code) in enumerate(location_specs, start=1):
            location, _ = Location.objects.update_or_create(
                name=name,
                defaults={
                    "mode": mode,
                    "country": country,
                    "state_province": "",
                    "city": city,
                    "postal_code": postal_code,
                    "address": address,
                    "unlocode": unlocode,
                    "iata_code": unlocode[-3:] if location_type == Location.LocationType.AIRPORT else "",
                    "scac_code": "",
                    "terminal_code": terminal_code,
                    "location_type": location_type,
                    "operator_name": operator_name,
                    "contact_name": "Operations Desk",
                    "contact_email": contact_email,
                    "contact_phone": contact_phone,
                    "website": website,
                    "is_active": True,
                    "notes": f"Seeded multimodal location {idx}.",
                },
            )
            location_lookup[name] = location
        for base_name, child_name, child_type, child_mode, child_terminal_code, child_address in [
            ("Rotterdam Port", "Rotterdam Maasvlakte Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "RTM-MVT", "Maasvlakte container terminal"),
            ("Antwerp Port", "Antwerp Deurganck Dock", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "ANR-DGD", "Deurganck container terminal"),
            ("Hamburg Port", "Hamburg Altenwerder Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "HAM-AWT", "Altenwerder container terminal"),
            ("Barcelona Port", "Barcelona BEST Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "BCN-BEST", "BEST container terminal"),
            ("Valencia Port", "Valencia CSP Terminal", Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA, "VLC-CSP", "CSP container terminal"),
            ("Paris Charles de Gaulle Airport", "CDG Cargo Terminal", Location.LocationType.AIR_CARGO_TERMINAL, Location.Mode.AIR, "CDG-ACT", "Air cargo terminal"),
            ("Frankfurt Airport", "Frankfurt Cargo Center", Location.LocationType.AIR_CARGO_TERMINAL, Location.Mode.AIR, "FRA-CCT", "Cargo city terminal"),
            ("Amsterdam Airport Schiphol", "Schiphol Cargo Building", Location.LocationType.AIR_CARGO_TERMINAL, Location.Mode.AIR, "AMS-CB", "Cargo building"),
            ("Madrid Barajas Airport", "Madrid Cargo Terminal 1", Location.LocationType.AIR_CARGO_TERMINAL, Location.Mode.AIR, "MAD-ACT1", "Cargo terminal 1"),
            ("Hamburg Rail Freight Hub", "Hamburg Intermodal Terminal", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "HAM-IMT", "Intermodal rail terminal"),
            ("Rotterdam Rail Freight Hub", "Rotterdam Rail Terminal", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "RTM-RT1", "Rail terminal"),
            ("Antwerp Rail Freight Hub", "Antwerp Rail Terminal", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "ANR-RT1", "Rail terminal"),
            ("Duisburg Rail Freight Hub", "Duisburg Intermodal Terminal", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "DUI-IMT", "Intermodal rail terminal"),
            ("Milan Rail Freight Hub", "Milano Smistamento Yard", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "MIL-SMT", "Classification yard"),
            ("Prague Rail Freight Hub", "Prague Cargo Rail Terminal", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "PRG-CRT", "Cargo rail terminal"),
            ("Warsaw Rail Freight Hub", "Warsaw Intermodal Terminal", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "WAW-IMT", "Intermodal rail terminal"),
            ("Vienna Rail Freight Hub", "Vienna Container Terminal", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "VIE-CT", "Container terminal"),
            ("Budapest Rail Freight Hub", "Budapest Intermodal Terminal", Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL, "BUD-IMT", "Intermodal rail terminal"),
        ]:
            parent = location_lookup[base_name]
            child, _ = Location.objects.update_or_create(
                name=child_name,
                defaults={
                    "mode": child_mode,
                    "parent_location": parent,
                    "country": parent.country,
                    "state_province": "",
                    "city": parent.city,
                    "postal_code": parent.postal_code,
                    "address": child_address,
                    "unlocode": parent.unlocode,
                    "iata_code": "",
                    "scac_code": "",
                    "terminal_code": child_terminal_code,
                    "location_type": child_type,
                    "operator_name": parent.operator_name,
                    "contact_name": "Terminal Operations",
                    "contact_email": parent.contact_email,
                    "contact_phone": parent.contact_phone,
                    "website": parent.website,
                    "is_active": True,
                    "notes": f"Child terminal of {parent.name}.",
                },
            )
            terminal_child_specs.append(child)
        european_warehouses = [
            ("Amsterdam North Logistics Park", "NLAMS", "NL", "Amsterdam"),
            ("Rotterdam Maasvlakte Warehouse", "NLRTM", "NL", "Rotterdam"),
            ("Antwerp North Dock Warehouse", "BEANR", "BE", "Antwerp"),
            ("Brussels Freight Village", "BEBRU", "BE", "Brussels"),
            ("Hamburg Elbe Warehouse", "DEHAM", "DE", "Hamburg"),
            ("Bremen Logistics Center", "DEBRE", "DE", "Bremen"),
            ("Duisburg Rhine Logistics Park", "DEDUI", "DE", "Duisburg"),
            ("Cologne Air Cargo Park", "DECGN", "DE", "Cologne"),
            ("Frankfurt Main Cargo Park", "DEFRA", "DE", "Frankfurt"),
            ("Munich South Freight Center", "DEMUC", "DE", "Munich"),
            ("Paris North Freight Park", "FRPAR", "FR", "Paris"),
            ("Lyon Intermodal Logistics Park", "FRLYS", "FR", "Lyon"),
            ("Marseille Mediterranean Warehouse", "FRMRS", "FR", "Marseille"),
            ("Le Havre Seine Logistics Park", "FRLEH", "FR", "Le Havre"),
            ("Barcelona Inland Cargo Park", "ESBCN", "ES", "Barcelona"),
            ("Valencia Portside Logistics Park", "ESVLC", "ES", "Valencia"),
            ("Madrid Central Cargo Park", "ESMAD", "ES", "Madrid"),
            ("Zaragoza Ebro Logistics Park", "ESZAZ", "ES", "Zaragoza"),
            ("Bilbao Biscay Logistics Park", "ESBIO", "ES", "Bilbao"),
            ("Seville Guadalquivir Logistics Park", "ESSVQ", "ES", "Seville"),
            ("Lisbon Atlantic Warehouse Park", "PTLIS", "PT", "Lisbon"),
            ("Porto Douro Freight Park", "PTOPO", "PT", "Porto"),
            ("Madrid Airport Cargo Warehouse", "ESMAD", "ES", "Madrid"),
            ("Milan North Logistics Park", "ITMIL", "IT", "Milan"),
            ("Genoa Ligurian Freight Park", "ITGOA", "IT", "Genoa"),
            ("Rome Centro Logistico", "ITROM", "IT", "Rome"),
            ("Turin North Cargo Park", "ITTUR", "IT", "Turin"),
            ("Vienna Danube Logistics Park", "ATVIE", "AT", "Vienna"),
            ("Prague Vltava Logistics Park", "CZPRG", "CZ", "Prague"),
            ("Bratislava Danube Freight Park", "SKBTS", "SK", "Bratislava"),
            ("Budapest Central Cargo Park", "HUBUD", "HU", "Budapest"),
            ("Warsaw Vistula Logistics Park", "PLWAW", "PL", "Warsaw"),
            ("Gdansk Baltic Warehouse Park", "PLGDN", "PL", "Gdansk"),
            ("Copenhagen Harbor Logistics Park", "DKCPH", "DK", "Copenhagen"),
            ("Oslo Fjord Freight Park", "NOOSL", "NO", "Oslo"),
            ("Stockholm Archipelago Logistics Park", "SESTO", "SE", "Stockholm"),
            ("Helsinki Gulf Freight Park", "FIHEL", "FI", "Helsinki"),
            ("Zurich Gateway Warehouse", "CHZRH", "CH", "Zurich"),
            ("Basel Rhine Cargo Park", "CHBSL", "CH", "Basel"),
            ("Luxembourg Freight Village", "LULUX", "LU", "Luxembourg"),
            ("Geneva Lake Logistics Park", "CHGVA", "CH", "Geneva"),
            ("Bologna Emilia Cargo Park", "ITBLQ", "IT", "Bologna"),
            ("Verona Intermodal Warehouse", "ITVRN", "IT", "Verona"),
            ("Madrid South Distribution Park", "ESMAD", "ES", "Madrid"),
            ("Barcelona East Distribution Park", "ESBCN", "ES", "Barcelona"),
            ("Valencia North Distribution Park", "ESVLC", "ES", "Valencia"),
            ("Bilbao North Distribution Park", "ESBIO", "ES", "Bilbao"),
            ("Lille Cross Dock Park", "FRLIL", "FR", "Lille"),
            ("Marseille East Distribution Park", "FRMRS", "FR", "Marseille"),
            ("Hamburg South Distribution Park", "DEHAM", "DE", "Hamburg"),
            ("Duisburg South Distribution Park", "DEDUI", "DE", "Duisburg"),
            ("Bordeaux Atlantic Logistics Park", "FRBOD", "FR", "Bordeaux"),
            ("Porto North Freight Warehouse", "PTOPO", "PT", "Porto"),
        ]
        for idx, (name, unlocode, country, city) in enumerate(european_warehouses, start=1):
            Location.objects.update_or_create(
                name=name,
                defaults={
                    "mode": Location.Mode.ROAD,
                    "country": country,
                    "state_province": "",
                    "city": city,
                    "postal_code": "",
                    "address": f"Fictitious European warehouse zone {idx}",
                    "unlocode": unlocode,
                    "iata_code": "",
                    "scac_code": "",
                    "terminal_code": f"WH-EU-{idx:03d}",
                    "location_type": Location.LocationType.WAREHOUSE,
                    "operator_name": f"{city} Logistics Services",
                    "contact_name": "Operations Desk",
                    "contact_email": f"ops{idx:02d}@warehouse.example",
                    "contact_phone": f"+44 20 70{idx:02d} {210000 + idx}",
                    "website": f"https://warehouse{idx:02d}.example",
                    "is_active": True,
                    "notes": "Synthetic European warehouse used for planning, pricing and routing demos.",
                },
            )
        container_depots = [
            ("Rotterdam Empty Depot", "NLRTM", "NL", "Rotterdam", "Container depot"),
            ("Antwerp Empty Depot", "BEANR", "BE", "Antwerp", "Container depot"),
            ("Hamburg Empty Depot", "DEHAM", "DE", "Hamburg", "Container depot"),
            ("Valencia Empty Depot", "ESVLC", "ES", "Valencia", "Container depot"),
            ("Barcelona Empty Depot", "ESBCN", "ES", "Barcelona", "Container depot"),
            ("Algeciras Empty Depot", "ESALG", "ES", "Algeciras", "Container depot"),
            ("Le Havre Empty Depot", "FRLEH", "FR", "Le Havre", "Container depot"),
            ("Paris Empty Depot", "FRPAR", "FR", "Paris", "Container depot"),
            ("Milan Empty Depot", "ITMIL", "IT", "Milan", "Container depot"),
            ("Genoa Empty Depot", "ITGOA", "IT", "Genoa", "Container depot"),
            ("Warsaw Empty Depot", "PLWAW", "PL", "Warsaw", "Container depot"),
            ("Prague Empty Depot", "CZPRG", "CZ", "Prague", "Container depot"),
        ]
        for idx, (name, unlocode, country, city, address) in enumerate(container_depots, start=1):
            Location.objects.update_or_create(
                name=name,
                defaults={
                    "mode": Location.Mode.ROAD,
                    "country": country,
                    "state_province": "",
                    "city": city,
                    "postal_code": "",
                    "address": address,
                    "unlocode": unlocode,
                    "iata_code": "",
                    "scac_code": "",
                    "terminal_code": f"DEP-EU-{idx:03d}",
                    "location_type": Location.LocationType.DEPOT,
                    "operator_name": f"{city} Container Services",
                    "contact_name": "Depot Operations",
                    "contact_email": f"depot{idx:02d}@container.example",
                    "contact_phone": f"+31 10 80{idx:02d} {210500 + idx}",
                    "website": f"https://containerdepot{idx:02d}.example",
                    "is_active": True,
                    "notes": "Synthetic container depot used for empty equipment flows.",
                },
            )
        party_specs = []
        for group_name, items in party_groups.items():
            for idx, (name, tax_id, email, phone, address, country, state_province, city, role_codes, billing_profile) in enumerate(items, start=1):
                party_specs.append({
                    "name": name,
                    "tax_id": tax_id,
                    "email": email,
                    "phone": phone,
                    "address": address,
                    "country": country,
                    "state_province": state_province,
                    "city": city,
                    "roles": role_codes,
                    "billing_profile": billing_profile,
                    "is_branch": False,
                    "parent_family": None,
                    "group": group_name,
                })
        parties = {}
        for spec in party_specs:
            party, _ = Party.objects.update_or_create(
                name=spec["name"],
                defaults={
                    "tax_id": spec["tax_id"],
                    "email": spec["email"],
                    "phone": spec["phone"],
                    "address": spec["address"],
                    "country": spec["country"],
                    "state_province": spec["state_province"],
                    "city": spec["city"],
                    "billing_profile": spec["billing_profile"],
                    "is_branch": spec["is_branch"],
                    "notes": f"Seeded NVOCC {spec['group']} demo party.",
                    "is_active": True,
                },
            )
            parties[spec["name"]] = party
            for role_code in spec["roles"]:
                PartyRoleAssignment.objects.get_or_create(party=party, role=roles[role_code])

        branch_specs = []
        branch_templates = [
            ("Branch North", ["customer", "shipper"]),
            ("Export Office", ["exporter", "customer"]),
            ("Import Desk", ["consignee", "receiver"]),
            ("Carrier Branch", ["carrier", "shipping_company"]),
            ("Agency Branch", ["agent", "correspondent"]),
            ("Warehouse Branch", ["warehouse"]),
            ("Air Branch", ["air_cargo_carrier"]),
            ("Road Branch", ["road_carrier", "trucker"]),
            ("Rail Branch", ["rail_operator"]),
            ("Cabotage Branch", ["feeder", "cabotage"]),
            ("Documentation Branch", ["notify_party", "agent"]),
            ("Customer Service Branch", ["customer"]),
            ("Operations Branch", ["freight_forwarder"]),
            ("Consolidation Branch", ["warehouse", "consolidator"]),
            ("Port Desk Branch", ["port_operator", "agent"]),
        ]
        base_parties = [p for p in parties.values() if not p.is_branch]
        for idx, (suffix, role_codes) in enumerate(branch_templates, start=1):
            parent = base_parties[(idx * 3) % len(base_parties)]
            branch_specs.append({
                "name": f"{parent.name} {suffix}",
                "parent": parent,
                "tax_id": f"{parent.tax_id}-B{idx:02d}",
                "email": f"{parent.name.lower().replace(' ', '').replace('.', '')}.b{idx}@demo-nvocc.example",
                "phone": parent.phone,
                "address": f"Branch office for {parent.name}",
                "country": parent.country or "ES",
                "state_province": parent.state_province,
                "city": parent.city,
                "roles": role_codes,
                "billing_profile": Party.BillingProfile.STANDARD,
            })
        for spec in branch_specs:
            branch, _ = Party.objects.update_or_create(
                name=spec["name"],
                defaults={
                    "parent_party": spec["parent"],
                    "tax_id": spec["tax_id"],
                    "email": spec["email"],
                    "phone": spec["phone"],
                    "address": spec["address"],
                    "country": spec["country"],
                    "state_province": spec["state_province"],
                    "city": spec["city"],
                    "billing_profile": spec["billing_profile"],
                    "is_branch": True,
                    "notes": f"Branch office of {spec['parent'].name}.",
                    "is_active": True,
                },
            )
            parties[spec["name"]] = branch
            for role_code in spec["roles"]:
                PartyRoleAssignment.objects.get_or_create(party=branch, role=roles[role_code])

        contact_positions = [
            "IMPORT", "EXPORT", "DOCUMENTATION", "PRICING", "COMMERCIAL", "MANAGEMENT",
            "MARKETING", "IT", "OPERATIONS", "CUSTOMER_SERVICE", "FINANCE", "CUSTOMS",
        ]
        PartyContact.objects.all().delete()
        family_roots = [parties[name] for name in [
            "Ocean Blue Line",
            "Iberian Sea Carriers",
            "Atlantic Bridge Shipping",
            "Mediterranean Box Lines",
            "Europa Feeder Service",
            "Horizon Ocean Line",
            "Alboran Maritime",
            "Global Container Partners",
            "Iberia Air Cargo Solutions",
            "Catalonia Air Freight Hub",
        ]]
        all_branch_parties = [party for party in parties.values() if party.is_branch]
        contact_seed_parties = family_roots + all_branch_parties + [parties[name] for name in [
            "Mediterranean Tile Export S.L.",
            "Friofarma Europa S.L.",
            "Quimica Verde Tarragona S.A.",
            "Packaging Circular Iberia S.A.",
            "Sindh Destination Agency",
            "Rio de la Plata Logistics",
            "Maghreb Port Agency",
            "Andes Cargo Services",
        ]]
        first_names = ["Ana", "Luis", "Marta", "Javier", "Carla", "Diego", "Laura", "Pablo", "Sofia", "Raul", "Nuria", "Victor"]
        last_names = ["Gomez", "Lopez", "Perez", "Sanchez", "Torres", "Ruiz", "Molina", "Fernandez", "Romero", "Vega", "Navarro", "Ortega"]
        contact_count = 75
        for idx in range(contact_count):
            party = contact_seed_parties[idx % len(contact_seed_parties)]
            person_name = f"{first_names[idx % len(first_names)]} {last_names[idx % len(last_names)]} {idx + 1:02d}"
            contact, _ = PartyContact.objects.update_or_create(
                party=party,
                email=f"contact{idx + 1:02d}@demo-nvocc.example",
                defaults={
                    "name": person_name,
                    "position": contact_positions[idx % len(contact_positions)],
                    "phone": f"+34 9{idx % 10} {210200 + idx}",
                    "mobile": f"+34 6{idx % 10} {310200 + idx}",
                    "address": f"{party.city or 'Madrid'} contact desk {idx + 1}",
                    "notes": "Seeded multimodal contact with canonical position and family shareable linkage.",
                    "is_primary": (idx % 6 == 0),
                },
            )
            shared_family = family_roots[idx % len(family_roots)]
            shared_choices = [shared_family, *shared_family.branch_parties.all()[:2]]
            contact.shared_parties.set(shared_choices)

        port_specs = [
            ("ESVLC", "Port of Valencia", "ES", "Valencia"), ("ESBCN", "Port of Barcelona", "ES", "Barcelona"),
            ("ESBIO", "Port of Bilbao", "ES", "Bilbao"), ("ESALG", "Port of Algeciras", "ES", "Algeciras"),
            ("ESTAR", "Port of Tarragona", "ES", "Tarragona"), ("ESCAD", "Port of Cadiz", "ES", "Cadiz"),
            ("PKKHI", "Port of Karachi", "PK", "Karachi"), ("ARBUE", "Port of Buenos Aires", "AR", "Buenos Aires"),
            ("UYMVD", "Port of Montevideo", "UY", "Montevideo"), ("MACAS", "Port of Casablanca", "MA", "Casablanca"),
            ("PECLL", "Port of Callao", "PE", "Callao"), ("BRSSZ", "Port of Santos", "BR", "Santos"),
            ("USNWK", "Port Newark", "US", "Newark"), ("AEJEA", "Jebel Ali Port", "AE", "Dubai"),
            ("MXVER", "Port of Veracruz", "MX", "Veracruz"), ("MAPTM", "Tanger Med", "MA", "Tangier"),
            ("COCTG", "Port of Cartagena", "CO", "Cartagena"), ("TRMER", "Port of Mersin", "TR", "Mersin"),
            ("EGALY", "Port of Alexandria", "EG", "Alexandria"), ("CLVAP", "Port of Valparaiso", "CL", "Valparaiso"),
            ("ECGYE", "Port of Guayaquil", "EC", "Guayaquil"), ("PAMIT", "Manzanillo International Terminal", "PA", "Colon"),
            ("CAMTR", "Port of Montreal", "CA", "Montreal"), ("KRPUS", "Port of Busan", "KR", "Busan"),
            ("CNSHA", "Port of Shanghai", "CN", "Shanghai"),
        ]
        ports = []
        for code, name, country, city in port_specs:
            port, _ = Location.objects.update_or_create(
                name=name,
                defaults={
                    "country": country,
                    "city": city,
                    "postal_code": "",
                    "address": "",
                    "unlocode": code,
                    "location_type": Location.LocationType.PORT,
                    "notes": "Seeded port master used by routes and multimodal lanes.",
                },
            )
            ports.append(port)
        origin_ports = [p for p in ports if p.country == "ES"]
        destination_ports = [p for p in ports if p.country != "ES"]
        routes = []
        for idx in range(60):
            origin = origin_ports[idx % len(origin_ports)]
            destination = destination_ports[idx % len(destination_ports)]
            route, _ = Route.objects.update_or_create(
                origin_location=origin,
                destination_location=destination,
                mode=Route.Mode.SEA,
                operation_direction=Route.Direction.EXPORT,
                defaults={
                    "origin_country": origin.country,
                    "destination_country": destination.country,
                    "notes": f"Demo NVOCC export lane {origin.city} to {destination.city}.",
                    "is_active": True,
                },
            )
            routes.append(route)

        concepts = {}
        concept_specs = [
            ("freight", "Ocean freight", "freight", RateConcept.ChargeUnit.WM),
            ("baf", "Bunker adjustment factor", "freight", RateConcept.ChargeUnit.WM),
            ("thc_origin", "Origin THC", "origin", RateConcept.ChargeUnit.CBM),
            ("thc_destination", "Destination THC", "destination", RateConcept.ChargeUnit.CBM),
            ("pickup", "Origin pickup", "origin", RateConcept.ChargeUnit.SHIPMENT),
            ("export_customs", "Export customs clearance", "customs", RateConcept.ChargeUnit.SHIPMENT),
            ("import_customs", "Import customs coordination", "customs", RateConcept.ChargeUnit.SHIPMENT),
            ("bl_issuing", "House B/L issuing", "document", RateConcept.ChargeUnit.BL),
            ("doc_fee", "Documentation fee", "document", RateConcept.ChargeUnit.DOCUMENT),
            ("ens_ics2", "ENS/ICS2 filing", "document", RateConcept.ChargeUnit.SHIPMENT),
            ("vgm", "SOLAS VGM handling", "origin", RateConcept.ChargeUnit.CONTAINER),
            ("warehouse_in", "Warehouse reception", "origin", RateConcept.ChargeUnit.PACKAGE),
        ]
        base_units = [
            RateConcept.ChargeUnit.FIXED,
            RateConcept.ChargeUnit.WM,
            RateConcept.ChargeUnit.CBM,
            RateConcept.ChargeUnit.CONTAINER,
            RateConcept.ChargeUnit.DOCUMENT,
            RateConcept.ChargeUnit.SHIPMENT,
        ]
        base_categories = ["origin", "freight", "destination", "customs", "document", "warehouse"]
        while len(concept_specs) < 60:
            seq = len(concept_specs) + 1
            category = base_categories[seq % len(base_categories)]
            concept_specs.append((
                f"demo_charge_{seq:02d}",
                f"Demo {category} charge {seq:02d}",
                category,
                base_units[seq % len(base_units)],
            ))
        for code, name, category, unit in concept_specs:
            concepts[code], _ = RateConcept.objects.update_or_create(
                code=code,
                defaults={
                    "name": name,
                    "category": category,
                    "default_unit": unit,
                    "is_active": True,
                    "notes": "Seeded demo rate concept used as tariff input.",
                },
            )

        commodities = [
            ("Ceramic tiles", "690721", "Glazed ceramic wall and floor tiles on fumigated pallets.", False, False),
            ("Wine cases", "220421", "Bottled Spanish wine in export cartons.", False, False),
            ("Fashion garments", "620342", "Hanging and boxed textile garments.", False, False),
            ("Solar inverters", "850440", "Solar power inverter units packed in cartons.", False, False),
            ("Pharma samples", "300490", "Pharmaceutical samples under controlled documentation.", False, True),
            ("Industrial valves", "848180", "Steel industrial valves in wooden crates.", False, False),
            ("Cosmetics", "330499", "Cosmetic products in retail cartons.", False, False),
            ("Paint additives", "320890", "Limited quantity paint additives with DG paperwork.", True, False),
        ]
        vessels = ["MV Levante Star", "MV Iberia Trader", "MV Alboran Express", "MV Atlantic Runner", "MV Turia Bridge", "MV Ebro Horizon"]
        container_prefixes = ["MSCU", "TLLU", "HLXU", "CMAU", "ECMU", "SEGU"]
        package_types = ["PALLET", "CARTON", "CRATE", "DRUM", "BUNDLE"]
        customer_parties = [parties[name] for name, *_ in party_groups["neutral"][:4]]
        consignee_parties = [parties[name] for name in (
            "Sindh Destination Agency",
            "Rio de la Plata Logistics",
            "Maghreb Port Agency",
            "Andes Cargo Services",
        )]
        agent_names = [
            "Sindh Destination Agency",
            "Rio de la Plata Logistics",
            "Maghreb Port Agency",
            "Andes Cargo Services",
        ]
        warehouse_names = [
            "Valencia Bonded Warehouse",
            "Barcelona ZAL Consolidation",
            "Bilbao Port Logistics Hub",
            "Algeciras Cross Dock",
            "Madrid Inland Cargo Center",
            "Zaragoza Maritime Depot",
            "Tarragona Chemical Logistics",
            "Sevilla Export Warehouse",
        ]

        for idx in range(60):
            seq = idx + 1
            customer = customer_parties[idx % len(customer_parties)]
            consignee = consignee_parties[idx % len(consignee_parties)]
            route = routes[idx]
            currency = currencies["EUR"] if idx % 4 else currencies["USD"]
            commodity, hs_code, description, is_dg, is_temp = commodities[idx % len(commodities)]
            package_count = 8 + (idx % 28)
            weight = Decimal(f"{5200 + (idx * 315) % 18000}.000")
            volume = Decimal(f"{8 + (idx * 7) % 42}.{(idx * 13) % 1000:03d}")
            chargeable = max(volume, (weight / Decimal("1000")).quantize(Decimal("0.001")))
            client, _ = Client.objects.update_or_create(
                business_name=customer.name,
                defaults={
                    "tax_id": customer.tax_id,
                    "address": customer.address,
                    "phone": customer.phone,
                    "email": customer.email,
                    "wiki_notes": "Linked legacy client for synthetic NVOCC demo quotation.",
                    "is_complex": True,
                    "risk_status": Client.RiskStatus.GREEN,
                },
            )
            quotation, _ = Quotation.objects.update_or_create(
                quotation_number=f"NVOCC-Q-2101-{seq:03d}",
                defaults={
                    "client": client,
                    "customer_party": customer,
                    "route": route,
                    "currency": currency,
                    "title": f"{route.origin_location.city} to {route.destination_location.city} - {commodity}",
                    "notes": (
                        f"Synthetic LCL/FCL quotation. {package_count} packages, "
                        f"{weight} kg, {volume} CBM, FOB {route.origin_location.city}."
                    ),
                    "value": Decimal("0.00"),
                    "validation_status": Quotation.ValidationStatus.APPROVED,
                    "validity_date": TODAY + timedelta(days=20 + (idx % 25)),
                    "status": Quotation.Status.ACCEPTED,
                },
            )
            line_specs = [
                (concepts["freight"], "Ocean freight", QuotationLine.ChargeUnit.WM, chargeable, Decimal("72.00") + Decimal(idx % 19)),
                (concepts["thc_origin"], f"Origin THC {route.origin_location.city}", QuotationLine.ChargeUnit.CBM, volume, Decimal("16.50")),
                (concepts["bl_issuing"], "House B/L issuing fee", QuotationLine.ChargeUnit.BL, Decimal("1.00"), Decimal("65.00")),
                (concepts["ens_ics2"], "ENS/ICS2 filing", QuotationLine.ChargeUnit.SHIPMENT, Decimal("1.00"), Decimal("35.00")),
            ]
            if idx % 3 == 0:
                line_specs.append((concepts["pickup"], "Origin pickup service", QuotationLine.ChargeUnit.SHIPMENT, Decimal("1.00"), Decimal("180.00") + Decimal(idx)))
            for concept, desc, unit, qty, price in line_specs:
                QuotationLine.objects.update_or_create(
                    quotation=quotation,
                    rate_concept=concept,
                    description=f"{desc} - {route.origin_location.city}/{route.destination_location.city}",
                    defaults={
                        "charge_unit": unit,
                        "quantity": qty.quantize(Decimal("0.01")),
                        "unit_price": price,
                        "total_amount": (qty * price).quantize(Decimal("0.01")),
                        "currency": currency,
                        "line_type": QuotationLine.LineType.SALE,
                        "notes": "Synthetic demo tariff-like commercial line.",
                    },
                )
            quotation.recalculate_total()

            booking, _ = Booking.objects.update_or_create(
                booking_number=f"NVOCC-BKG-2101-{seq:03d}",
                defaults={
                    "customer_party": customer,
                    "quotation": quotation,
                    "route": route,
                    "status": Booking.Status.CONFIRMED if idx % 10 else Booking.Status.COMPLETED,
                    "notes": f"Booking confirmed from quotation for {commodity}; consignee {consignee.name}.",
                },
            )
            etd = TODAY - timedelta(days=20 - (idx % 45))
            eta = etd + timedelta(days=18 + (idx % 22))
            shipment_status = Shipment.Status.IN_TRANSIT
            if eta < TODAY - timedelta(days=3):
                shipment_status = Shipment.Status.ARRIVED
            if eta < TODAY - timedelta(days=12):
                shipment_status = Shipment.Status.COMPLETED
            shipment, _ = Shipment.objects.update_or_create(
                shipment_number=f"NVOCC-SHP-2101-{seq:03d}",
                defaults={
                    "operation_type": Shipment.OperationType.FCL if idx % 4 == 0 else Shipment.OperationType.LCL,
                    "customer_party": customer,
                    "route": route,
                    "status": shipment_status,
                    "vessel": vessels[idx % len(vessels)],
                    "voyage": f"{2101 + idx:04d}{route.operation_direction[:1]}",
                    "closing_date": etd - timedelta(days=4),
                    "etd": etd,
                    "eta": eta,
                    "notes": f"Synthetic NVOCC operation with destination agent {agent_names[idx % len(agent_names)]}.",
                },
            )
            shipment.bookings.add(booking)

            cargo, _ = Cargo.objects.update_or_create(
                shipment=shipment,
                commodity=commodity,
                defaults={
                    "description": description,
                    "hs_code": hs_code,
                    "weight": weight,
                    "volume": volume,
                    "packages": package_count,
                    "is_dangerous_goods": is_dg,
                    "is_temperature_controlled": is_temp,
                    "notes": "Synthetic coherent cargo record for NVOCC demo navigation.",
                },
            )
            Package.objects.update_or_create(
                cargo=cargo,
                marks_and_numbers=f"{customer.name[:3].upper()}/{route.destination_location.unlocode}/{seq:03d}",
                package_type=package_types[idx % len(package_types)],
                defaults={
                    "quantity": package_count,
                    "weight": weight,
                    "volume": volume,
                    "length": Decimal("120.000"),
                    "width": Decimal("100.000"),
                    "height": Decimal("95.000") + Decimal(idx % 40),
                    "dimension_unit": "cm",
                    "notes": "Synthetic package detail matched to cargo summary.",
                },
            )

            container_number = f"{container_prefixes[idx % len(container_prefixes)]}{2101000 + seq}"
            seal_number = f"SEAL{210100 + seq}"
            container_status = Container.Status.ON_BOARD
            if shipment_status == Shipment.Status.ARRIVED:
                container_status = Container.Status.DISCHARGED
            if shipment_status == Shipment.Status.COMPLETED:
                container_status = Container.Status.DELIVERED
            container, _ = Container.objects.update_or_create(
                container_number=container_number,
                defaults={
                    "container_type": "40HC" if idx % 3 else "20DV",
                    "seal_number": seal_number,
                    "shipment": shipment,
                    "status": container_status,
                    "notes": f"Synthetic container assigned to {shipment.shipment_number}.",
                },
            )
            ShipmentContainer.objects.update_or_create(
                shipment=shipment,
                container=container,
                defaults={
                    "role": ShipmentContainer.Role.MAIN,
                    "status": ShipmentContainer.Status.DELIVERED if shipment_status == Shipment.Status.COMPLETED else ShipmentContainer.Status.ON_BOARD,
                    "gross_weight": weight,
                    "seal_number": seal_number,
                    "package_count": package_count,
                    "notes": "Load summary aligned with cargo and package records.",
                },
            )

            hbl, _ = BillOfLading.objects.update_or_create(
                bl_number=f"HBL-{route.origin_location.unlocode}-{route.destination_location.unlocode}-2101-{seq:03d}",
                defaults={
                    "bl_type": BillOfLading.BLType.HBL,
                    "release_status": BillOfLading.ReleaseStatus.SURRENDERED if shipment_status == Shipment.Status.COMPLETED else BillOfLading.ReleaseStatus.ORIGINAL_PENDING,
                    "shipment": shipment,
                    "customer_party": customer,
                    "shipper_party": customer,
                    "consignee_party": consignee,
                    "notify_party": consignee,
                    "issue_date": etd + timedelta(days=1),
                    "notes": "Synthetic HBL; shipping instruction data captured in party, route, cargo and container links.",
                },
            )
            hbl.containers.add(container)
            ShippingInstruction.objects.update_or_create(
                instruction_number=f"SI-{route.origin_location.unlocode}-{route.destination_location.unlocode}-2101-{seq:03d}",
                defaults={
                    "shipment": shipment,
                    "bill_of_lading": hbl,
                    "shipper_party": customer,
                    "consignee_party": consignee,
                    "notify_party": consignee,
                    "cargo_description": description,
                    "marks_and_numbers": f"{customer.name[:3].upper()}/{route.destination_location.unlocode}/{seq:03d}",
                    "special_instructions": (
                        "Issue HBL against received cargo and align release with destination agent. "
                        "DG paperwork required." if is_dg else "Issue HBL against received cargo and align release with destination agent."
                    ),
                    "status": ShippingInstruction.Status.ACCEPTED if shipment_status != Shipment.Status.PLANNED else ShippingInstruction.Status.SUBMITTED,
                    "notes": "Synthetic shipping instruction linked to shipment, HBL and operational parties.",
                },
            )

            milestone_specs = [
                ("CARGO_RECEIVED", "Cargo received at origin warehouse", etd - timedelta(days=7), etd - timedelta(days=7), Milestone.Status.COMPLETED, warehouse_names[idx % len(warehouse_names)]),
                ("SI_RECEIVED", "Shipping instructions received", etd - timedelta(days=5), etd - timedelta(days=5), Milestone.Status.COMPLETED, f"{route.origin_location.city} documentation desk"),
                ("GATE_IN", "Container gated in at POL", etd - timedelta(days=1), etd - timedelta(days=1), Milestone.Status.COMPLETED, route.origin_location.name),
                ("ON_BOARD", "Loaded on board", etd, etd, Milestone.Status.COMPLETED, route.origin_location.name),
                ("ARRIVAL_POD", "Arrival at POD", eta, eta if eta <= TODAY else None, Milestone.Status.COMPLETED if eta <= TODAY else Milestone.Status.PENDING, route.destination_location.name),
            ]
            milestone_by_code = {}
            for code, name, planned, actual, status, location in milestone_specs:
                milestone, _ = Milestone.objects.update_or_create(
                    shipment=shipment,
                    code=f"{code}-{seq:03d}",
                    defaults={
                        "booking": booking,
                        "container": container,
                        "name": name,
                        "due_date": planned,
                        "planned_date": planned,
                        "actual_date": actual,
                        "status": status,
                        "location": location,
                        "notes": "Synthetic NVOCC operational milestone.",
                    },
                )
                milestone_by_code[code] = milestone
            event_code, event_type, event_date, location, notes, milestone_code = (
                ("ARRIVAL_POD", EventTracking.EventType.CARRIER, eta, route.destination_location.name, "Vessel arrival reported by carrier.", "ARRIVAL_POD")
                if eta <= TODAY else
                ("ON_BOARD", EventTracking.EventType.CARRIER, etd, route.origin_location.name, "Container loaded on board and departed POL.", "ON_BOARD")
            )
            EventTracking.objects.update_or_create(
                shipment=shipment,
                event_code=f"{event_code}-{seq:03d}",
                defaults={
                    "booking": booking,
                    "container": container,
                    "milestone": milestone_by_code[milestone_code],
                    "event_type": event_type,
                    "event_timestamp": timezone.make_aware(datetime.combine(event_date, time(hour=9 + (idx % 8)))),
                    "location": location,
                    "source": "seed_data",
                    "notes": notes,
                },
            )

        self._ok("NVOCC synthetic demo dataset: 60 parties/routes/quotations/bookings/shipments/cargo/packages/containers/BLs/events seeded idempotently")
