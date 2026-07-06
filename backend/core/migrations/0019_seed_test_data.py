"""
Migración de datos: seed completo de datos de prueba para verificar
todas las áreas de la aplicación.

Datos realistas con empresas españolas, facturación multi-anual,
pipeline de ventas, proyectos, operaciones y módulo financiero.

NOTA: Los usuarios de producción (migración 0018) NO se modifican.
      Se reutilizan como propietarios de las relaciones.
"""
import uuid
import random
from datetime import date, timedelta
from decimal import Decimal

from django.db import migrations
from django.utils import timezone

random.seed(2026)  # Reproducible
TODAY = date(2026, 4, 11)


def d(days_ago):
    return TODAY - timedelta(days=days_ago)


def money(low, high):
    return Decimal(str(round(random.uniform(low, high), 2)))


def create_test_data(apps, schema_editor):
    # === Modelos ===
    User = apps.get_model("core", "User")
    Client = apps.get_model("core", "Client")
    ClientContact = apps.get_model("core", "ClientContact")
    Product = apps.get_model("core", "Product")
    ClientPriceList = apps.get_model("core", "ClientPriceList")
    Opportunity = apps.get_model("core", "Opportunity")
    Quotation = apps.get_model("core", "Quotation")
    QuotationLine = apps.get_model("core", "QuotationLine")
    Invoice = apps.get_model("core", "Invoice")
    InvoiceLine = apps.get_model("core", "InvoiceLine")
    Payment = apps.get_model("core", "Payment")
    Commission = apps.get_model("core", "Commission")
    CreditNote = apps.get_model("core", "CreditNote")
    Contract = apps.get_model("core", "Contract")
    CostCenter = apps.get_model("core", "CostCenter")
    Project = apps.get_model("core", "Project")
    Milestone = apps.get_model("core", "Milestone")
    ProjectBudgetLine = apps.get_model("core", "ProjectBudgetLine")
    TimeEntry = apps.get_model("core", "TimeEntry")
    Expense = apps.get_model("core", "Expense")
    Asset = apps.get_model("core", "Asset")
    ActivityLog = apps.get_model("core", "ActivityLog")
    Notification = apps.get_model("core", "Notification")
    Skill = apps.get_model("core", "Skill")
    TeamMember = apps.get_model("core", "TeamMember")
    TeamMemberSkillLevel = apps.get_model("core", "TeamMemberSkillLevel")
    Absence = apps.get_model("core", "Absence")
    ProjectAssignment = apps.get_model("core", "ProjectAssignment")

    # Verificar que no hay datos previos (idempotente)
    if Client.objects.exists():
        return

    # === Cargar usuarios existentes (de migración 0018) ===
    users = list(User.objects.all())
    if not users:
        return
    user_map = {u.username: u for u in users}
    admin = user_map.get("falanzaves") or users[0]
    sales = user_map.get("bflores") or users[0]
    support = user_map.get("igarrido") or users[0]
    ceo = user_map.get("jruiz") or users[0]
    ops = user_map.get("rmelero") or users[0]

    # =========================================================================
    # PRODUCTOS (12 servicios IT realistas)
    # =========================================================================
    products_data = [
        ("ERP Cloud Basico", "Licencia anual ERP modulo basico (contabilidad + inventario)", "4500.00"),
        ("ERP Cloud Premium", "Licencia anual ERP todos los modulos + soporte prioritario", "12000.00"),
        ("Consultoria de Procesos", "Jornada consultoria optimizacion de procesos BPM", "850.00"),
        ("Soporte Tecnico Premium", "Pack anual soporte 24/7 con SLA 4h", "2400.00"),
        ("Migracion de Datos", "Servicio migracion completa de sistema legacy", "6500.00"),
        ("Modulo CRM", "Extension CRM para ERP Cloud con automatizaciones", "3200.00"),
        ("Modulo RRHH", "Extension Recursos Humanos: nominas, vacaciones, formacion", "2800.00"),
        ("Formacion Presencial", "Jornada formacion in-situ 8h (max 12 asistentes)", "1200.00"),
        ("Hosting Dedicado", "Servidor dedicado mensual: 8vCPU, 32GB RAM, 500GB SSD", "450.00"),
        ("Auditoria de Seguridad", "Revision completa seguridad IT: pentest + informe ejecutivo", "5500.00"),
        ("Desarrollo a Medida", "Hora de desarrollo personalizado (fullstack)", "95.00"),
        ("Backup Cloud", "Servicio backup cloud mensual con retencion 90 dias", "180.00"),
    ]
    products = []
    for name, desc, price in products_data:
        products.append(Product.objects.create(
            name=name, description=desc, default_price=Decimal(price)
        ))

    # =========================================================================
    # CLIENTES (20 empresas españolas realistas)
    # =========================================================================
    clients_data = [
        ("Grupo Inmobiliario Levante S.A.", "A12345601", "Av. del Puerto 33, 46021 Valencia", "+34 961 001 001", "admin@grupoinmlevante.es",
         "Grupo con 8 promociones activas. Facturacion trimestral. Contacto principal: Director de IT. Cuidado con periodos de vacaciones agosto.", True),
        ("Clinica Dental Sonrisa Plus S.L.", "B12345602", "Calle Mayor 15, 41001 Sevilla", "+34 954 002 002", "gerencia@sonrisaplus.es",
         "3 clinicas en Sevilla. Software de gestion de citas integrado.", False),
        ("Tecnologias Verdes Iberia S.A.", "A12345603", "Parque Tecnologico Boecillo, 47151 Valladolid", "+34 983 003 003", "info@tecverdes.es",
         "Sector renovables. Compliance estricto con normativa medioambiental. Requiere informes mensuales de consumo cloud.", True),
        ("Restaurante La Huerta Dorada S.L.", "B12345604", "Plaza del Ayuntamiento 8, 46002 Valencia", "+34 963 004 004", "direccion@lahuertadorada.es",
         "Cadena de 5 restaurantes. TPV integrado con ERP.", False),
        ("Farmaceutica BioNova S.A.", "A12345605", "Pol. Ind. Tres Cantos, 28760 Madrid", "+34 918 005 005", "comercial@bionova.es",
         "Multinacional con sede en Madrid. Compliance FDA y EMA. Doble aprobacion para cualquier cambio en produccion.", True),
        ("Logistica Rapida del Sur S.L.", "B12345606", "Pol. Ind. Guadalhorce, 29004 Malaga", "+34 952 006 006", "ops@logisticarapida.es",
         "Flota de 150 vehiculos. GPS integrado con sistema de rutas.", True),
        ("Academia Digital Formacion S.L.", "B12345607", "Calle Universidad 22, 37001 Salamanca", "+34 923 007 007", "info@academiadigital.es",
         "Plataforma e-learning con 3000 alumnos activos. Picos de carga en septiembre y enero.", False),
        ("Construcciones Mediterraneo S.A.", "A12345608", "Av. Diagonal 450, 08006 Barcelona", "+34 934 008 008", "admin@consmed.es",
         "IMPORTANTE: Factura desglosada por obra. Cada proyecto es un centro de costes independiente.", True),
        ("Hotel Playa Marina S.L.", "B12345609", "Paseo Maritimo 120, 03001 Alicante", "+34 965 009 009", "reservas@playamarina.es",
         "Hotel 4* con 200 habitaciones. Temporada alta mayo-octubre.", False),
        ("Consulting IT Solutions S.L.", "B12345610", "Torre Picasso P.28, 28020 Madrid", "+34 917 010 010", "info@itsolutions.es",
         "Partner tecnologico. Posible alianza para proyectos conjuntos.", False),
        ("Bodega Vinos del Valle S.A.", "A12345611", "Ctra. Jerez Km 3, 11402 Cadiz", "+34 956 011 011", "pedidos@vinosdelvalle.es",
         "Exportacion internacional a 15 paises. Sistema de trazabilidad de lotes.", False),
        ("Energia Solar Levante S.A.", "A12345612", "Av. de la Ciencia 50, 30007 Murcia", "+34 968 012 012", "info@solarlevante.es",
         "Plantas fotovoltaicas en 3 comunidades autonomas. Subvenciones pendientes de resolucion.", True),
        ("Centro Medico Salud Plus S.L.", "B12345613", "Av. de la Salud 22, 08019 Barcelona", "+34 934 013 013", "recepcion@saludplus.es",
         "Datos sanitarios: cumplimiento RGPD y LOPD estricto. Cifrado extremo a extremo obligatorio.", True),
        ("Textil Moda Express S.L.", "B12345614", "Pol. Ind. Sur, 03201 Elche", "+34 966 014 014", "produccion@modaexpress.es",
         "Temporadas primavera/otono. Picos de facturacion en febrero y septiembre.", False),
        ("Ingenieria Puentes y Caminos S.A.", "A12345615", "Calle Ingenieros 10, 48011 Bilbao", "+34 944 015 015", "proyectos@puentesycaminos.es",
         "Obra publica. Certificaciones ISO 9001 y 14001. Facturacion por certificaciones de obra.", True),
        ("Deportes Outdoor Aventura S.L.", "B12345616", "Av. Montana 12, 18001 Granada", "+34 958 016 016", "ventas@outdooraventura.es",
         "E-commerce con 8000 referencias. Integracion con Shopify y Amazon.", False),
        ("Editorial Cultura Viva S.A.", "A12345617", "Calle Cervantes 40, 28014 Madrid", "+34 913 017 017", "redaccion@culturaviva.es",
         "Sector editorial. Pagos a 90 dias confirmados. Catalogo digital con 12000 titulos.", True),
        ("Transporte Frigorifico Polar S.L.", "B12345618", "Pol. Ind. Henares, 28806 Alcala de Henares", "+34 916 018 018", "logistica@frigopolar.es",
         "Temperatura controlada. Certificacion ATP. Trazabilidad obligatoria de cadena de frio.", True),
        ("Clinica Veterinaria Mascota Feliz S.L.", "B12345619", "Calle Animales 8, 29010 Malaga", "+34 951 019 019", "citas@mascotafeliz.es",
         "2 clinicas. Gestion de historiales clinicos digitales.", False),
        ("Distribuidora Norte Premium S.A.", "A12345620", "Pol. Ind. Astigarraga 5, 20115 San Sebastian", "+34 943 020 020", "pedidos@distrinorte.es",
         "Cadena de frio para productos lacteos. 80 rutas diarias. Integracion EDI con grandes superficies.", True),
    ]
    clients = []
    for bname, tax, addr, phone, email, wiki, cpx in clients_data:
        clients.append(Client.objects.create(
            business_name=bname, tax_id=tax, address=addr, phone=phone,
            email=email, wiki_notes=wiki, is_complex=cpx,
            risk_status="GREEN",
            account_manager=random.choice([admin, sales, ceo]),
        ))

    # =========================================================================
    # CONTACTOS (2-3 por cliente)
    # =========================================================================
    contact_names = [
        ("Pedro", "Sanchez"), ("Laura", "Fernandez"), ("Miguel", "Herrero"),
        ("Sofia", "Delgado"), ("Andres", "Romero"), ("Elena", "Torres"),
        ("Francisco", "Vega"), ("Isabel", "Castro"), ("Raul", "Ortiz"),
        ("Marta", "Munoz"), ("Jorge", "Molina"), ("Teresa", "Jimenez"),
        ("Alberto", "Ruiz"), ("Nuria", "Blanco"), ("Diego", "Moreno"),
        ("Cristina", "Garcia"), ("Pablo", "Navarro"), ("Lucia", "Lopez"),
        ("Sergio", "Martinez"), ("Eva", "Gutierrez"), ("Alvaro", "Perez"),
        ("Beatriz", "Diaz"), ("Carlos", "Gonzalez"), ("Diana", "Iglesias"),
        ("Fernando", "Alonso"), ("Ana", "Santos"), ("Manuel", "Ramos"),
        ("Patricia", "Serrano"), ("Roberto", "Dominguez"), ("Carmen", "Gil"),
    ]
    contact_roles = [
        "Director General", "Director Financiero", "Responsable TI",
        "Responsable Compras", "Director Comercial", "Jefe de Proyecto",
        "Contabilidad", "Administracion",
    ]
    ci = 0
    for client in clients:
        n_contacts = random.choice([2, 2, 3])
        for j in range(n_contacts):
            fn, ln = contact_names[ci % len(contact_names)]
            domain = client.email.split("@")[1]
            ClientContact.objects.create(
                client=client, name=f"{fn} {ln}",
                role=contact_roles[ci % len(contact_roles)],
                email=f"{fn.lower()}.{ln.lower()}@{domain}",
                phone=f"+34 6{random.randint(10,99)} {random.randint(100,999)} {random.randint(100,999)}",
                is_primary=(j == 0),
            )
            ci += 1

    # =========================================================================
    # TARIFAS (precios negociados por cliente)
    # =========================================================================
    for client in clients:
        for prod in random.sample(products, random.randint(3, 7)):
            discount = Decimal(str(random.choice([0, 0, 5, 10, 15, 20]))) / 100
            ClientPriceList.objects.create(
                client=client, product=prod,
                unit_price=(prod.default_price * (1 - discount)).quantize(Decimal("0.01")),
            )

    # =========================================================================
    # CENTROS DE COSTES (6 departamentos)
    # =========================================================================
    cc_data = [
        ("CC-DEV", "Desarrollo", "Departamento de desarrollo de software", ops),
        ("CC-CONS", "Consultoria", "Servicios de consultoria y analisis", ceo),
        ("CC-INFRA", "Infraestructura", "Hosting, cloud y operaciones", ops),
        ("CC-SALES", "Comercial", "Equipo de ventas y marketing", sales),
        ("CC-SUPP", "Soporte", "Soporte tecnico y atencion al cliente", support),
        ("CC-ADMIN", "Administracion", "Gestion administrativa y financiera", admin),
    ]
    cost_centers = []
    for code, name, desc, mgr in cc_data:
        cost_centers.append(CostCenter.objects.create(
            code=code, name=name, description=desc, manager=mgr,
        ))

    # =========================================================================
    # OPORTUNIDADES (50) - pipeline de ventas multi-anual
    # =========================================================================
    opp_descriptions = [
        "Implantacion ERP completo", "Migracion a cloud", "Modulo CRM integrado",
        "Consultoria de optimizacion", "Auditoria de seguridad anual",
        "Desarrollo modulo personalizado", "Soporte premium 24/7",
        "Formacion equipo tecnico", "Hosting dedicado anual",
        "Backup y disaster recovery", "Integracion API terceros",
        "Automatizacion de procesos", "Renovacion licencias anuales",
        "Proyecto de digitalizacion", "Analisis de datos y BI",
    ]
    opp_statuses_weighted = (
        ["CLOSED_WON"] * 20 + ["CLOSED_LOST"] * 10 +
        ["QUOTATION"] * 10 + ["LEAD"] * 10
    )
    opportunities = []
    for i in range(50):
        cl = clients[i % len(clients)]
        desc = opp_descriptions[i % len(opp_descriptions)]
        val = money(3000, 80000)
        status = random.choice(opp_statuses_weighted)
        days_ago = random.randint(0, 800)
        assigned = random.choice([sales, admin, ceo])
        opp = Opportunity.objects.create(
            client=cl,
            product_description=f"{desc} - {cl.business_name[:30]}",
            value=val, status=status,
            assigned_to=assigned,
            expected_close_date=d(days_ago - 30) if status in ("LEAD", "QUOTATION") else None,
        )
        # Backdatear created_at
        Opportunity.objects.filter(pk=opp.pk).update(
            created_at=timezone.now() - timedelta(days=days_ago)
        )
        opportunities.append(opp)

    # =========================================================================
    # PRESUPUESTOS (30) + LINEAS DE PRESUPUESTO
    # =========================================================================
    quotations = []
    for opp in opportunities:
        if opp.status not in ("QUOTATION", "CLOSED_WON"):
            continue
        if opp.status == "CLOSED_WON":
            vs = "APPROVED"
        else:
            vs = random.choice(["PENDING", "PENDING", "REJECTED"])

        q = Quotation.objects.create(
            client=opp.client, opportunity=opp,
            title=f"PPTO: {opp.product_description[:60]}",
            notes="Validez 30 dias. IVA no incluido. Condiciones de pago: 30 dias.",
            value=opp.value,
            validation_status=vs,
        )
        quotations.append(q)

        # Crear 2-4 lineas por presupuesto
        n_lines = random.randint(2, 4)
        total = Decimal("0")
        for li in range(n_lines):
            prod = random.choice(products)
            qty = Decimal(str(random.choice([1, 2, 3, 5, 10, 20, 40])))
            price = prod.default_price * Decimal(str(random.choice(["0.85", "0.90", "1.00", "1.00", "1.10"])))
            disc = Decimal(str(random.choice([0, 0, 5, 10])))
            line_total = (qty * price * (1 - disc / 100)).quantize(Decimal("0.01"))
            total += line_total
            QuotationLine.objects.create(
                quotation=q, description=f"{prod.name} - {prod.description[:40]}",
                quantity=qty, unit_price=price.quantize(Decimal("0.01")),
                discount_pct=disc, line_type="SALE",
            )
            # Añadir linea de coste en algunos
            if li == 0:
                cost_total = (line_total * Decimal("0.6")).quantize(Decimal("0.01"))
                QuotationLine.objects.create(
                    quotation=q, description=f"Coste: {prod.name}",
                    quantity=1, unit_price=cost_total,
                    discount_pct=0, line_type="COST",
                )
        Quotation.objects.filter(pk=q.pk).update(value=total)

    # =========================================================================
    # CONTRATOS (15) - vigencias variadas
    # =========================================================================
    contract_titles = [
        "Mantenimiento ERP Anual", "Soporte Premium 24/7",
        "Hosting y Backup Cloud", "Consultoria Estrategica Trimestral",
        "Desarrollo a Medida", "Licencia Software Integral",
        "Servicio de Migracion", "Auditoria de Seguridad Anual",
        "Formacion Continua", "Gestion de Infraestructura",
        "Outsourcing IT", "Servicio de Monitorizacion",
        "Contrato Marco de Servicios", "SLA Garantizado",
        "Mantenimiento Correctivo y Evolutivo",
    ]
    for i in range(15):
        cl = clients[i % len(clients)]
        start = d(random.randint(0, 600))
        duration = random.choice([180, 365, 365, 730])
        end = start + timedelta(days=duration)
        if end <= TODAY:
            st = random.choice(["EXPIRED", "RENEWED"])
        elif start <= TODAY:
            st = "ACTIVE"
        else:
            st = "DRAFT"
        opp = random.choice([o for o in opportunities if o.client == cl][:1] or [None])
        Contract.objects.create(
            client=cl, opportunity=opp,
            contract_number=f"CTR-{start.year}-{i+1:04d}",
            title=contract_titles[i],
            start_date=start, end_date=end,
            value=money(5000, 60000),
            auto_renew=random.choice([True, True, False]),
            conditions="Condiciones estandar. Revision anual. Penalizacion por cancelacion anticipada del 15%.",
            status=st,
        )

    # =========================================================================
    # PROYECTOS (12) + HITOS + PRESUPUESTO INTERNO
    # =========================================================================
    won_opps = [o for o in opportunities if o.status == "CLOSED_WON"][:12]
    proj_statuses = ["PLANNING", "IN_PROGRESS", "IN_PROGRESS", "IN_PROGRESS", "COMPLETED"]
    ms_templates = [
        "Kickoff y planificacion", "Analisis de requisitos",
        "Diseno de solucion tecnica", "Desarrollo fase 1 (MVP)",
        "Desarrollo fase 2 (integraciones)", "Testing y QA",
        "Formacion usuarios finales", "Go-live / Puesta en produccion",
        "Revision post-implantacion", "Cierre de proyecto",
    ]
    projects = []
    for i, opp in enumerate(won_opps):
        ps = proj_statuses[i % len(proj_statuses)]
        q = [q for q in quotations if q.opportunity_id == opp.pk]
        proj = Project.objects.create(
            client=opp.client, opportunity=opp,
            quotation=q[0] if q else None,
            name=f"PRJ-{i+1:03d}: {opp.product_description[:50]}",
            status=ps,
            contracted_amount=opp.value,
            target_margin_pct=Decimal(str(random.choice([20, 25, 30, 35]))),
            start_date=d(random.randint(30, 400)),
            end_date_planned=d(random.randint(0, 29)),
            manager=random.choice([ops, admin]),
            cost_center=random.choice(cost_centers[:3]),
        )
        projects.append(proj)

        # Hitos (4-7 por proyecto)
        n_milestones = random.randint(4, 7)
        selected_ms = random.sample(ms_templates, n_milestones)
        for j, ms_name in enumerate(selected_ms):
            offset = random.randint(-90, 90)
            ms_date = d(-offset)
            if ps == "COMPLETED":
                ms_st = "COMPLETED"
            elif ms_date < TODAY:
                ms_st = random.choice(["COMPLETED"] * 3 + ["DELAYED"])
            else:
                ms_st = "PENDING"
            Milestone.objects.create(
                project=proj, name=ms_name, due_date=ms_date, status=ms_st,
            )

        # Presupuesto interno (lineas de ingreso y coste)
        budget_categories_cost = ["personal", "subcontratacion", "licencias", "viajes", "gastos_directos"]
        for month_off in range(6):
            month_date = d(month_off * 30)
            # Ingreso
            ProjectBudgetLine.objects.create(
                project=proj, line_type="INCOME",
                category="otros", concept=f"Facturacion mes {month_off + 1}",
                planned_amount=(opp.value / 6).quantize(Decimal("0.01")),
                month=month_date.replace(day=1), phase="Ejecucion",
            )
            # Costes
            for cat in random.sample(budget_categories_cost, 2):
                ProjectBudgetLine.objects.create(
                    project=proj, line_type="COST",
                    category=cat, concept=f"{cat.replace('_', ' ').title()} mes {month_off + 1}",
                    planned_amount=money(500, 5000),
                    month=month_date.replace(day=1), phase="Ejecucion",
                )

    # =========================================================================
    # FACTURAS (80) + LINEAS - distribuidas 2024-2026
    # =========================================================================
    invoices = []
    inv_seq = 1

    # Facturas vinculadas a presupuestos aprobados
    approved_q = [q for q in quotations if q.validation_status == "APPROVED"]
    for q in approved_q:
        days_ago = random.randint(5, 600)
        inv_date = d(days_ago)
        year = inv_date.year
        subtotal = q.value
        tax = (subtotal * Decimal("0.21")).quantize(Decimal("0.01"))
        total = subtotal + tax
        st = random.choice(["PAID"] * 5 + ["SENT", "OVERDUE"])
        inv = Invoice.objects.create(
            client=q.client, quotation=q,
            invoice_number=f"FAC-{year}-{inv_seq:04d}",
            date=inv_date, due_date=inv_date + timedelta(days=30),
            client_business_name_frozen=q.client.business_name,
            client_tax_id_frozen=q.client.tax_id,
            subtotal=subtotal, tax=tax, total=total, status=st,
        )
        invoices.append(inv)
        inv_seq += 1

    # Facturas recurrentes mensuales (30 meses de historia)
    for month_offset in range(30):
        n_inv = random.randint(1, 3)
        for _ in range(n_inv):
            cl = random.choice(clients)
            inv_date = d(month_offset * 30 + random.randint(0, 25))
            year = inv_date.year
            subtotal = money(800, 18000)
            tax = (subtotal * Decimal("0.21")).quantize(Decimal("0.01"))
            total = subtotal + tax
            if month_offset < 2:
                st = random.choice(["PAID"] * 2 + ["SENT"] * 2 + ["OVERDUE", "DRAFT"])
            else:
                st = random.choice(["PAID"] * 7 + ["OVERDUE"])
            inv = Invoice.objects.create(
                client=cl,
                invoice_number=f"FAC-{year}-{inv_seq:04d}",
                date=inv_date, due_date=inv_date + timedelta(days=30),
                client_business_name_frozen=cl.business_name,
                client_tax_id_frozen=cl.tax_id,
                subtotal=subtotal, tax=tax, total=total, status=st,
            )
            invoices.append(inv)
            inv_seq += 1

    # Lineas de factura
    for inv in invoices:
        n_lines = random.randint(1, 4)
        for _ in range(n_lines):
            prod = random.choice(products)
            qty = Decimal(str(random.choice([1, 1, 2, 3, 5, 10])))
            price = prod.default_price * Decimal(str(random.choice(["0.85", "0.95", "1.00", "1.00"])))
            disc = Decimal(str(random.choice([0, 0, 0, 5, 10])))
            line_total = (qty * price.quantize(Decimal("0.01")) * (1 - disc / 100)).quantize(Decimal("0.01"))
            InvoiceLine.objects.create(
                invoice=inv, product=prod,
                description=f"{prod.name}",
                quantity=qty, unit_price=price.quantize(Decimal("0.01")),
                discount_pct=disc, line_total=line_total,
            )

    # =========================================================================
    # PAGOS (con referencias bancarias)
    # =========================================================================
    methods = ["TRANSFER", "CARD", "CASH"]
    for inv in invoices:
        if inv.status == "PAID":
            ref = f"TRF-{random.randint(100000,999999)}" if random.random() > 0.3 else ""
            Payment.objects.create(
                invoice=inv, amount=inv.total,
                date=inv.date + timedelta(days=random.randint(3, 25)),
                method=random.choice(methods),
                reference=ref,
                status="COMPLETED",
            )
        elif inv.status == "OVERDUE":
            partial = (inv.total * Decimal(str(random.choice(["0.3", "0.5"])))).quantize(Decimal("0.01"))
            Payment.objects.create(
                invoice=inv, amount=partial,
                date=inv.due_date + timedelta(days=random.randint(1, 20)),
                method=random.choice(methods),
                reference=f"PARCIAL-{random.randint(1000,9999)}",
                status="COMPLETED",
            )
            Payment.objects.create(
                invoice=inv, amount=inv.total - partial,
                date=d(random.randint(0, 5)),
                method=random.choice(methods),
                reference="",
                status="PENDING",
            )
        elif inv.status == "SENT" and random.random() > 0.5:
            Payment.objects.create(
                invoice=inv, amount=inv.total,
                date=d(random.randint(0, 10)),
                method=random.choice(methods),
                reference="",
                status="PENDING",
            )

    # =========================================================================
    # COMISIONES (sobre facturas pagadas)
    # =========================================================================
    paid_invoices = [inv for inv in invoices if inv.status == "PAID"]
    for inv in paid_invoices[:40]:
        seller = random.choice([sales, admin])
        amt = (inv.total * Decimal("0.08")).quantize(Decimal("0.01"))
        paid = random.choice([True, True, True, False])
        Commission.objects.create(
            invoice=inv, user_seller=seller, amount=amt,
            paid=paid,
            paid_at=timezone.now() - timedelta(days=random.randint(1, 60)) if paid else None,
        )

    # =========================================================================
    # NOTAS DE CREDITO (6)
    # =========================================================================
    overdue_invs = [inv for inv in invoices if inv.status == "OVERDUE"][:6]
    reasons = [
        "Devolucion parcial por defecto en servicio prestado",
        "Descuento comercial acordado con posterioridad a la facturacion",
        "Error en el calculo del importe de horas",
        "Abono por retraso en la entrega del proyecto",
        "Bonificacion por fidelidad de cliente",
        "Correccion de tarifa aplicada incorrectamente",
    ]
    for i, inv in enumerate(overdue_invs):
        CreditNote.objects.create(
            invoice=inv,
            credit_note_number=f"NC-{inv.date.year}-{i+1:04d}",
            date=inv.date + timedelta(days=random.randint(30, 90)),
            reason=reasons[i],
            amount=(inv.total * Decimal(str(random.choice(["0.10", "0.15", "0.20"])))).quantize(Decimal("0.01")),
            status=random.choice(["ISSUED", "APPLIED"]),
        )

    # =========================================================================
    # HORAS (120 registros distribuidos en 2 anos)
    # =========================================================================
    hour_descs = [
        "Analisis de requisitos funcionales",
        "Configuracion de modulos ERP",
        "Reunion de seguimiento semanal",
        "Desarrollo de integraciones API",
        "Migracion de datos historicos",
        "Pruebas de aceptacion de usuario (UAT)",
        "Soporte post-implantacion",
        "Revision y resolucion de incidencias",
        "Formacion a usuarios finales",
        "Documentacion tecnica del proyecto",
        "Optimizacion de rendimiento de consultas",
        "Deploy a produccion y verificacion",
        "Sesion de refinamiento de backlog",
        "Configuracion de informes y dashboards",
        "Resolucion de bugs criticos",
        "Diseno de arquitectura de solucion",
        "Revision de codigo (code review)",
        "Configuracion de CI/CD",
    ]
    for _ in range(120):
        cl = random.choice(clients)
        user = random.choice(users)
        proj = random.choice(projects) if random.random() > 0.3 else None
        hours = Decimal(str(random.choice(["1.00", "1.50", "2.00", "2.50", "3.00", "4.00", "5.00", "6.00", "7.00", "8.00"])))
        rate = Decimal(str(random.choice([55, 65, 75, 85, 90, 100, 120])))
        TimeEntry.objects.create(
            client=cl, user=user, project=proj,
            date=d(random.randint(1, 600)),
            hours=hours, description=random.choice(hour_descs),
            hourly_rate=rate, total_cost=(hours * rate).quantize(Decimal("0.01")),
        )

    # =========================================================================
    # GASTOS (70 registros)
    # =========================================================================
    exp_descs = [
        ("Billete AVE Madrid-Barcelona ida/vuelta", 120, 250),
        ("Hotel 1 noche (viaje a cliente)", 80, 180),
        ("Almuerzo de trabajo con cliente", 30, 80),
        ("Taxi aeropuerto-oficina", 20, 50),
        ("Parking centro ciudad (jornada completa)", 15, 30),
        ("Material de oficina (toner, papel)", 30, 120),
        ("Licencia software auxiliar (mensual)", 15, 100),
        ("Gasolina vehiculo empresa", 40, 90),
        ("Envio certificado de documentacion", 10, 25),
        ("Dietas jornada completa fuera", 35, 60),
        ("Alquiler sala de reuniones", 50, 200),
        ("Compra de adaptadores/cables IT", 15, 80),
        ("Mensajeria urgente a cliente", 10, 35),
        ("Vuelo Bilbao-Madrid (lowcost)", 50, 150),
        ("Peaje autopista (ida y vuelta)", 8, 25),
    ]
    for _ in range(70):
        desc, low, high = random.choice(exp_descs)
        proj = random.choice(projects) if random.random() > 0.4 else None
        cl = proj.client if proj else random.choice(clients)
        Expense.objects.create(
            client=cl, project=proj,
            date=d(random.randint(1, 600)),
            description=desc,
            amount=money(low, high),
            billable=random.choice([True, True, True, False]),
        )

    # =========================================================================
    # ACTIVOS / LICENCIAS (35)
    # =========================================================================
    asset_templates = [
        "ERP Cloud Basico - Licencia {y}", "ERP Cloud Premium - Licencia {y}",
        "Soporte Tecnico Premium {y}", "Modulo CRM - Licencia {y}",
        "Modulo RRHH - Licencia {y}", "Hosting Dedicado Plan Anual {y}",
        "Certificado SSL Wildcard {y}", "Backup Cloud Anual {y}",
        "Licencia Office 365 Business {y}", "Antivirus Corporativo {y}",
    ]
    for i in range(35):
        cl = random.choice(clients)
        tmpl = random.choice(asset_templates)
        y = random.choice([2025, 2026, 2027])
        exp = date(y, random.randint(1, 12), random.randint(1, 28))
        near = 0 < (exp - TODAY).days < 30
        Asset.objects.create(
            client=cl,
            product_name=tmpl.format(y=y),
            license_key=f"LIC-{y}-{random.randint(10000,99999)}",
            expiration_date=exp,
            notification_sent=near and random.random() > 0.5,
        )

    # =========================================================================
    # LOG DE GESTION (100 actividades)
    # =========================================================================
    act_descs = {
        "CALL": [
            "Llamada de seguimiento comercial: cliente interesado en ampliar modulos",
            "Llamada para resolver incidencia critica en modulo de facturacion",
            "Llamada de presentacion de nuevos servicios cloud 2026",
            "Seguimiento telefonico post-venta: cliente satisfecho",
            "Llamada recordatorio de renovacion de contrato",
        ],
        "MEETING": [
            "Reunion presencial: revision trimestral de KPIs y SLA",
            "Videoconferencia de kickoff de nuevo proyecto",
            "Reunion de presentacion de resultados del Q1",
            "Workshop de definicion de requisitos con equipo del cliente",
            "Reunion de cierre de proyecto y lecciones aprendidas",
        ],
        "EMAIL": [
            "Envio de propuesta comercial actualizada con nuevas tarifas",
            "Confirmacion de condiciones de pago a 30 dias",
            "Envio de informe mensual de actividad y soporte",
            "Respuesta a solicitud tecnica sobre integracion API",
            "Envio de factura y desglose de servicios del mes",
        ],
        "NOTE": [
            "Cliente muestra interes en ampliar licencia a Premium",
            "Cambio de contacto principal: nuevo Director de IT",
            "Alta satisfaccion con servicio de soporte - posible caso de exito",
            "Posible upsell detectado: necesitan modulo RRHH",
            "Cliente comenta posible expansion a nueva sede en 2027",
        ],
        "RECOVERY_TASK": [
            "ALERTA: Sin actividad comercial durante 60 dias - reactivar",
            "Factura vencida hace 30 dias - contactar con departamento financiero",
            "Cliente inactivo 90 dias - programar visita comercial",
        ],
    }
    for _ in range(100):
        atype = random.choice(list(act_descs.keys()))
        desc = random.choice(act_descs[atype])
        cl = random.choice(clients)
        opp = random.choice([o for o in opportunities if o.client == cl][:1] or [None])
        al = ActivityLog.objects.create(
            client=cl, user=random.choice(users),
            opportunity=opp,
            activity_type=atype, description=f"{desc} - {cl.business_name}",
        )
        ActivityLog.objects.filter(pk=al.pk).update(
            created_at=timezone.now() - timedelta(days=random.randint(0, 400))
        )

    # =========================================================================
    # NOTIFICACIONES (40)
    # =========================================================================
    notif_msgs = [
        "Factura FAC-2026-{n:04d} pagada por {cl}",
        "ALERTA: Factura vencida de {cl} - importe pendiente",
        "Hito retrasado en proyecto con {cl} - requiere atencion",
        "Presupuesto pendiente de aprobacion para {cl}",
        "Activo proximo a expirar para {cl} - renovar antes del vencimiento",
        "Oportunidad cerrada como GANADA con {cl} - crear proyecto",
        "Cliente {cl} inactivo durante 90 dias - alerta de recuperacion",
        "Comision liquidada por venta a {cl}",
        "Contrato proximo a expirar con {cl} - renovacion pendiente",
        "Nuevo lead registrado para {cl} - asignar comercial",
    ]
    for _ in range(40):
        cl = random.choice(clients)
        Notification.objects.create(
            user=random.choice(users),
            message=random.choice(notif_msgs).format(
                n=random.randint(1, 99), cl=cl.business_name
            ),
            read=random.choice([True, True, False, False, False]),
        )

    # =========================================================================
    # SKILLS (competencias tecnicas)
    # =========================================================================
    skills_data = [
        ("Python", "TECH"), ("Django", "TECH"), ("React", "TECH"),
        ("TypeScript", "TECH"), ("PostgreSQL", "TECH"), ("Docker", "TOOL"),
        ("Kubernetes", "TOOL"), ("AWS", "TOOL"), ("Git", "TOOL"),
        ("Jira", "TOOL"), ("Ingles", "LANG"), ("Frances", "LANG"),
        ("Node.js", "TECH"), ("Java", "TECH"), ("Go", "TECH"),
        ("Terraform", "TOOL"), ("CI/CD", "TOOL"), ("Scrum", "TOOL"),
    ]
    skills = []
    for name, cat in skills_data:
        s, _ = Skill.objects.get_or_create(name=name, defaults={"category": cat})
        skills.append(s)

    # =========================================================================
    # TEAM MEMBERS (perfiles operativos para los 5 usuarios)
    # =========================================================================
    tm_data = [
        (admin, "LEAD", "40.00", "120.00", 4, "Arquitectura, gestion de equipos, DevOps"),
        (ceo, "ARCHITECT", "20.00", "150.00", 2, "Estrategia, relaciones institucionales"),
        (ops, "SENIOR", "40.00", "100.00", 3, "Operaciones, infraestructura, monitoring"),
        (sales, "MIDDLE", "40.00", "85.00", 3, "CRM, ventas, gestion de cuentas"),
        (support, "MIDDLE", "40.00", "75.00", 4, "Soporte tecnico, atencion al cliente"),
    ]
    team_members = []
    for user, seniority, capacity, cost, max_proj, domain in tm_data:
        tm, created = TeamMember.objects.get_or_create(
            user=user,
            defaults={
                "seniority": seniority,
                "weekly_capacity_hours": Decimal(capacity),
                "hourly_cost": Decimal(cost),
                "domain_experience": domain,
                "max_concurrent_projects": max_proj,
            }
        )
        team_members.append(tm)

        # Asignar skills al team member
        member_skills = random.sample(skills, random.randint(4, 8))
        for sk in member_skills:
            tm.skills.add(sk)
            level = random.choice(["BASIC", "INTERMEDIATE", "ADVANCED", "EXPERT"])
            TeamMemberSkillLevel.objects.get_or_create(
                member=tm, skill=sk,
                defaults={"level": level},
            )

    # =========================================================================
    # AUSENCIAS (vacaciones y bajas)
    # =========================================================================
    absence_data = [
        ("VACATION", "Vacaciones Semana Santa 2026", date(2026, 3, 30), date(2026, 4, 3), "APPROVED"),
        ("VACATION", "Vacaciones verano 2026", date(2026, 8, 1), date(2026, 8, 15), "APPROVED"),
        ("VACATION", "Vacaciones Navidad 2025", date(2025, 12, 23), date(2025, 12, 31), "APPROVED"),
        ("SICK", "Gripe", date(2026, 2, 10), date(2026, 2, 12), "APPROVED"),
        ("PERSONAL", "Asunto personal", date(2026, 5, 15), date(2026, 5, 15), "PENDING"),
        ("TRAINING", "Curso AWS Solutions Architect", date(2026, 6, 2), date(2026, 6, 4), "APPROVED"),
        ("HOLIDAY", "Festivo comunidad autonoma", date(2026, 3, 19), date(2026, 3, 19), "APPROVED"),
        ("VACATION", "Puente mayo 2026", date(2026, 5, 1), date(2026, 5, 4), "PENDING"),
    ]
    for abs_type, notes, start, end, status in absence_data:
        tm = random.choice(team_members)
        Absence.objects.create(
            member=tm, absence_type=abs_type,
            start_date=start, end_date=end,
            status=status, notes=notes,
        )

    # =========================================================================
    # ASIGNACIONES A PROYECTOS
    # =========================================================================
    roles_in_project = [
        "Tech Lead", "Desarrollador Senior", "Desarrollador",
        "Analista Funcional", "QA / Tester", "DevOps",
        "Consultor", "Soporte Tecnico",
    ]
    for proj in projects:
        n_members = min(random.randint(2, 4), len(team_members))
        assigned_members = random.sample(team_members, n_members)
        for tm in assigned_members:
            ProjectAssignment.objects.create(
                member=tm, project=proj,
                role_in_project=random.choice(roles_in_project),
                allocation_pct=random.choice([25, 50, 75, 100]),
                start_date=proj.start_date or d(60),
                end_date=proj.end_date_planned,
                is_billable=random.choice([True, True, False]),
                estimated_hours=Decimal(str(random.choice([40, 80, 120, 160, 240]))),
                notes="",
            )

    # =========================================================================
    # ACTUALIZAR SEMAFOROS DE RIESGO
    # =========================================================================
    for cl in clients:
        overdue_count = Invoice.objects.filter(client=cl, status="OVERDUE").count()
        overdue_total = Decimal("0")
        for inv in Invoice.objects.filter(client=cl, status="OVERDUE"):
            overdue_total += inv.total
        if overdue_count >= 3 or overdue_total >= Decimal("10000.00"):
            Client.objects.filter(pk=cl.pk).update(risk_status="RED")
        elif overdue_count >= 1 or overdue_total >= Decimal("3000.00"):
            Client.objects.filter(pk=cl.pk).update(risk_status="YELLOW")


def remove_test_data(apps, schema_editor):
    """Limpieza reversa: elimina todos los datos de prueba."""
    models_to_clean = [
        "ProjectAssignment", "Absence", "TeamMemberSkillLevel",
        "TeamMember", "Skill", "Notification", "ActivityLog",
        "Asset", "Expense", "TimeEntry", "ProjectBudgetLine",
        "Milestone", "Project", "CostCenter", "Contract",
        "CreditNote", "Commission", "Payment", "InvoiceLine",
        "Invoice", "QuotationLine", "Quotation", "Opportunity",
        "ClientPriceList", "Product", "ClientContact", "Client",
    ]
    for model_name in models_to_clean:
        Model = apps.get_model("core", model_name)
        Model.objects.all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0018_seed_production_users"),
    ]

    operations = [
        migrations.RunPython(create_test_data, remove_test_data),
    ]
