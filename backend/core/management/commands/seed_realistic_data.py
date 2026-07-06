"""
Seed realista NVOCC: multimodal, contactos, ubicaciones, rutas, schedules,
bookings, shipments, containers, BLs.
"""
from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta, date


class Command(BaseCommand):
    help = "Seed datos sintéticos realistas para demo NVOCC"

    def handle(self, *args, **options):
        self._clean()
        parties = self._parties()
        locs = self._locations()
        routes = self._routes(locs)
        self._schedules(routes, parties)
        self._operations(parties, routes, locs)
        self._catalogs()
        self.stdout.write(self.style.SUCCESS("✅ Seed OK — demo.admin01 / DemoAdmin#2026"))

    # ------------------------------------------------------------------
    def _clean(self):
        from core.models import (
            BillOfLading, Container, Shipment,
            Booking, File, Schedule, Route, PartyContact, Party, Location,
            CorrespondentAgreement,
        )
        self.stdout.write("🗑  Limpiando datos logísticos previos...")
        BillOfLading.objects.all().delete()
        Container.objects.all().delete()
        Shipment.objects.all().delete()
        Booking.objects.all().delete()
        File.objects.all().delete()
        Schedule.objects.all().delete()
        CorrespondentAgreement.objects.all().delete()
        Route.objects.all().delete()
        PartyContact.objects.all().delete()
        Party.objects.filter(tax_id__startswith="SEED").delete()
        Location.objects.all().delete()

    # ------------------------------------------------------------------
    def _parties(self):
        from core.models import Party, PartyContact

        rows = [
            ("Aceros Valencia S.L.", "ES", "SEEDC001", "customer", "Valencia"),
            ("Muebles Levante Export S.A.", "ES", "SEEDC002", "customer", "Alicante"),
            ("Cerámica Castellón Pro S.L.", "ES", "SEEDC003", "customer", "Castellón"),
            ("Frutas del Mediterráneo S.A.", "ES", "SEEDC004", "customer", "Murcia"),
            ("Textil Alcoy International S.L.", "ES", "SEEDC005", "customer", "Alcoy"),
            ("Karachi Importers Co. Ltd.", "PK", "SEEDK001", "consignee", "Karachi"),
            ("Lahore Trading Company", "PK", "SEEDK002", "consignee", "Lahore"),
            ("Dubai Gateway LLC", "AE", "SEEDAE01", "consignee", "Dubai"),
            ("Hamburg Spedition GmbH", "DE", "SEEDDE01", "shipper", "Hamburg"),
            ("Rotterdam Cargo BV", "NL", "SEEDNL01", "shipper", "Rotterdam"),
            ("MSC Mediterranean Shipping Co.", "CH", "SEEDMS01", "carrier", "Ginebra"),
            ("Maersk Line A/S", "DK", "SEEDMK01", "carrier", "Copenhague"),
            ("Iberia Cargo S.A.", "ES", "SEEDIB01", "carrier", "Madrid"),
            ("Renfe Mercancias S.A.", "ES", "SEEDRF01", "carrier", "Madrid"),
            ("Balearia Eurolineas Maritimas S.A.", "ES", "SEEDBL01", "carrier", "Denia"),
            ("APM Terminals Valencia S.A.", "ES", "SEEDWH01", "warehouse", "Valencia"),
            ("Noatum Port Services S.A.", "ES", "SEEDWH02", "warehouse", "Valencia"),
            ("Geodis Freight Forwarding S.A.", "FR", "SEEDA001", "agent", "Madrid"),
            ("Kuehne+Nagel Espana S.A.", "ES", "SEEDA002", "agent", "Barcelona"),
            ("Customs Border Spain S.L.", "ES", "SEEDCB01", "customs_broker", "Valencia"),
        ]

        parties = {}
        for name, country, tax_id, role, city in rows:
            p = Party.objects.create(
                name=name, country=country, tax_id=tax_id,
                role_taxonomy=role, city=city,
            )
            parties[tax_id] = p

        contacts = [
            ("SEEDC001", "Carlos Perez Ruiz", "EXPORT", "carlos.perez@aceros-valencia.es", "+34 961 234 567"),
            ("SEEDC001", "Ana Martinez Lopez", "OPERATIONS", "a.martinez@aceros-valencia.es", "+34 961 234 568"),
            ("SEEDC002", "Javier Sanchez Mora", "COMMERCIAL", "j.sanchez@muebleslevante.com", "+34 965 123 456"),
            ("SEEDC003", "Maria Garcia Vidal", "MANAGEMENT", "m.garcia@ceramicacastellon.es", "+34 964 321 654"),
            ("SEEDC004", "Pedro Romero Gil", "EXPORT", "p.romero@frutasmed.es", "+34 968 456 789"),
            ("SEEDC005", "Laura Torres Blasco", "COMMERCIAL", "l.torres@textilalcoy.com", "+34 966 789 012"),
            ("SEEDK001", "Ahmed Khan", "IMPORT", "ahmed.khan@karachiimporters.pk", "+92 21 9876543"),
            ("SEEDA002", "Isabel Fontana Roca", "CUSTOMER_SERVICE", "i.fontana@kuehne-nagel.es", "+34 932 456 789"),
        ]
        for tax_id, name, position, email, phone in contacts:
            if tax_id in parties:
                PartyContact.objects.create(
                    party=parties[tax_id],
                    name=name,
                    position=position,
                    email=email,
                    phone=phone,
                    contact_scope="shared",
                    is_primary=True,
                )

        return parties

    # ------------------------------------------------------------------
    def _locations(self):
        from core.models import Location

        rows = [
            # (name, country, city, location_type, mode, unlocode, iata_code)
            ("Puerto de Valencia", "ES", "Valencia", "PORT", "SEA", "ESVLC", ""),
            ("Puerto de Barcelona", "ES", "Barcelona", "PORT", "SEA", "ESBCN", ""),
            ("Puerto de Bilbao", "ES", "Bilbao", "PORT", "SEA", "ESBIO", ""),
            ("Puerto de Algeciras", "ES", "Algeciras", "PORT", "SEA", "ESALG", ""),
            ("Port of Karachi", "PK", "Karachi", "PORT", "SEA", "PKKAR", ""),
            ("Port of Rotterdam", "NL", "Rotterdam", "PORT", "SEA", "NLRTM", ""),
            ("Port of Hamburg", "DE", "Hamburg", "PORT", "SEA", "DEHAM", ""),
            ("Jebel Ali Port", "AE", "Dubai", "PORT", "SEA", "AEJEA", ""),
            ("Aeropuerto Valencia VLC", "ES", "Valencia", "AIRPORT", "AIR", "ESVLC", "VLC"),
            ("Aeropuerto Madrid MAD", "ES", "Madrid", "AIRPORT", "AIR", "ESMAD", "MAD"),
            ("Aeropuerto Barcelona BCN", "ES", "Barcelona", "AIRPORT", "AIR", "ESBCN", "BCN"),
            ("Karachi Int Airport KHI", "PK", "Karachi", "AIRPORT", "AIR", "PKKAR", "KHI"),
            ("Dubai Int Airport DXB", "AE", "Dubai", "AIRPORT", "AIR", "AEDXB", "DXB"),
            ("Terminal Ferroviaria Fuentes de Ebro", "ES", "Zaragoza", "RAIL_TERMINAL", "RAIL", "ESZAZ", ""),
            ("Madrid Abronigal Terminal", "ES", "Madrid", "RAIL_TERMINAL", "RAIL", "ESMAD", ""),
            ("Terminal Intermodal BCN Morrot", "ES", "Barcelona", "RAIL_TERMINAL", "RAIL", "ESBCN", ""),
            ("APM Terminals Valencia", "ES", "Valencia", "SEAPORT_TERMINAL", "SEA", "ESVLC", ""),
            ("Almacen Riba-roja de Turia", "ES", "Riba-roja de Turia", "WAREHOUSE", "MULTIMODAL", "", ""),
            ("CL Logistics Zaragoza", "ES", "Zaragoza", "WAREHOUSE", "MULTIMODAL", "", ""),
        ]

        locs = {}
        for name, country, city, loc_type, mode, unlocode, iata in rows:
            loc = Location.objects.create(
                name=name, country=country, city=city,
                location_type=loc_type, mode=mode,
                unlocode=unlocode, iata_code=iata,
            )
            locs[name] = loc

        return locs

    # ------------------------------------------------------------------
    def _routes(self, locs):
        from core.models import Route

        L = locs
        vlc = L["Puerto de Valencia"]
        bcn = L["Puerto de Barcelona"]
        bao = L["Puerto de Bilbao"]
        alg = L["Puerto de Algeciras"]
        kar = L["Port of Karachi"]
        rtm = L["Port of Rotterdam"]
        ham = L["Port of Hamburg"]
        jea = L["Jebel Ali Port"]
        vlcair = L["Aeropuerto Valencia VLC"]
        madair = L["Aeropuerto Madrid MAD"]
        dxbair = L["Dubai Int Airport DXB"]
        khiair = L["Karachi Int Airport KHI"]
        zazrail = L["Terminal Ferroviaria Fuentes de Ebro"]
        madrail = L["Madrid Abronigal Terminal"]
        bcnrail = L["Terminal Intermodal BCN Morrot"]

        rows = [
            # (orig, dest, oc, dc, mode, dir, transport, scope)
            (vlc, kar, "ES", "PK", "SEA", "EXPORT", "LCL", "port_port"),
            (vlc, kar, "ES", "PK", "SEA", "EXPORT", "FCL", "port_port"),
            (bcn, kar, "ES", "PK", "SEA", "EXPORT", "LCL", "port_port"),
            (vlc, jea, "ES", "AE", "SEA", "EXPORT", "LCL", "port_port"),
            (vlc, rtm, "ES", "NL", "SEA", "EXPORT", "FCL", "port_port"),
            (bao, ham, "ES", "DE", "SEA", "EXPORT", "FCL", "port_port"),
            (vlc, alg, "ES", "ES", "SEA", "EXPORT", "CABOTAGE_FERRY", "port_port"),
            (bao, vlc, "ES", "ES", "SEA", "IMPORT", "CABOTAGE_FERRY", "port_port"),
            (kar, vlc, "PK", "ES", "SEA", "IMPORT", "LCL", "port_port"),
            (rtm, vlc, "NL", "ES", "SEA", "IMPORT", "FCL", "port_port"),
            (vlcair, khiair, "ES", "PK", "AIR", "EXPORT", "AIR_CARGO", "port_port"),
            (madair, dxbair, "ES", "AE", "AIR", "EXPORT", "AIR_CARGO", "port_port"),
            (madrail, bcnrail, "ES", "ES", "RAIL", "EXPORT", "RAIL_CONTAINER", "port_port"),
            (zazrail, bcnrail, "ES", "ES", "RAIL", "EXPORT", "RAIL_CONTAINER", "port_port"),
        ]

        routes = []
        for orig, dest, oc, dc, mode, direction, transport, scope in rows:
            r = Route.objects.create(
                origin_location=orig,
                destination_location=dest,
                origin_country=oc,
                destination_country=dc,
                mode=mode,
                operation_direction=direction,
                transport=transport,
                service_scope=scope,
            )
            routes.append(r)

        return routes

    # ------------------------------------------------------------------
    def _schedules(self, routes, parties):
        from core.models import Schedule

        msc = parties["SEEDMS01"]
        maersk = parties["SEEDMK01"]
        iberia = parties["SEEDIB01"]
        renfe = parties["SEEDRF01"]
        balearia = parties["SEEDBL01"]

        today = date.today()

        sea_routes = [r for r in routes if r.mode == "SEA" and r.transport != "CABOTAGE_FERRY"][:6]
        ferry_routes = [r for r in routes if r.transport == "CABOTAGE_FERRY"]
        air_routes = [r for r in routes if r.mode == "AIR"]
        rail_routes = [r for r in routes if r.mode == "RAIL"]

        vessels = [
            ("MSC Gulsun", "2EA4"),
            ("MSC Irina", "2EA5"),
            ("Maersk Eindhoven", "ME40"),
            ("MSC Loreto", "LO40"),
            ("Maersk Emden", "EM50"),
            ("MSC Sofia", "SF40"),
        ]

        # ETDs variados: pasado, inminente, futuro → distintos colores en UI
        offsets = [-28, -14, -3, 3, 10, 18, 25, 35]
        transit = 21

        for i, route in enumerate(sea_routes):
            carrier = msc if i % 2 == 0 else maersk
            vessel, voy_base = vessels[i % len(vessels)]
            for j, etd_off in enumerate(offsets):
                etd = today + timedelta(days=etd_off + i)
                eta = etd + timedelta(days=transit)
                closing = etd - timedelta(days=5)
                Schedule.objects.create(
                    route=route,
                    carrier=carrier,
                    transport_unit="VESSEL",
                    voyage=f"{voy_base}{j+1:02d}",
                    service_name=vessel,
                    etd=etd,
                    eta=eta,
                    closing_date=closing,
                    transit_time_days=transit,
                    dangerous_goods_allowed=(j % 2 == 0),
                    status="published",
                )

        for i, route in enumerate(ferry_routes):
            for j in range(4):
                etd = today + timedelta(days=j * 3 + i)
                Schedule.objects.create(
                    route=route,
                    carrier=balearia,
                    transport_unit="FERRY",
                    voyage=f"BAL{i}{j+1:02d}",
                    service_name="Balearia Express",
                    etd=etd,
                    eta=etd + timedelta(hours=18),
                    closing_date=etd - timedelta(days=1),
                    status="published",
                )

        for i, route in enumerate(air_routes):
            for j in range(5):
                etd = today + timedelta(days=j * 2 + i)
                Schedule.objects.create(
                    route=route,
                    carrier=iberia,
                    transport_unit="FLIGHT",
                    voyage=f"IB{4800 + i * 10 + j}",
                    etd=etd,
                    eta=etd + timedelta(hours=10),
                    closing_date=etd - timedelta(hours=6),
                    status="published",
                )

        for i, route in enumerate(rail_routes):
            for j in range(3):
                etd = today + timedelta(days=j * 7 + i * 2)
                Schedule.objects.create(
                    route=route,
                    carrier=renfe,
                    transport_unit="TRAIN",
                    voyage=f"RF{1100 + i * 10 + j}",
                    etd=etd,
                    eta=etd + timedelta(hours=8),
                    closing_date=etd - timedelta(hours=12),
                    status="published",
                )

    # ------------------------------------------------------------------
    def _operations(self, parties, routes, locs):
        from core.models import Booking, Shipment, File, Container, BillOfLading

        customers = [v for k, v in parties.items() if k.startswith("SEEDC")]
        consignees = [v for k, v in parties.items() if k.startswith("SEEDK") or k.startswith("SEEDAE")]

        sea_exp = [r for r in routes if r.mode == "SEA" and r.operation_direction == "EXPORT" and r.transport != "CABOTAGE_FERRY"]
        today = date.today()

        statuses_b = ["confirmed", "confirmed", "confirmed", "requested", "draft", "confirmed", "completed", "confirmed", "confirmed", "requested"]
        statuses_s = ["in_transit", "booked", "in_transit", "planned", "draft", "booked", "completed", "booked", "in_transit", "planned"]
        bl_releases = ["original_released", "telex_released", "original_pending", "draft", "surrendered", "original_released", "sea_waybill", "original_released", "telex_released", "original_pending"]
        cont_types = ["20ST", "40HC", "20ST", "40ST", "40HC", "20ST", "40HC", "20ST", "40ST", "40HC"]
        vessels = ["MSC Gulsun", "MSC Irina", "Maersk Eindhoven", "MSC Loreto", "Maersk Emden",
                   "MSC Sofia", "MSC Gulsun", "Maersk Eindhoven", "MSC Irina", "MSC Loreto"]
        voyages = ["2EA401", "2EA501", "ME4001", "LO4001", "EM5001",
                   "SF4001", "2EA402", "ME4002", "2EA502", "LO4002"]

        for i in range(10):
            customer = customers[i % len(customers)]
            consignee = consignees[i % len(consignees)]
            route = sea_exp[i % len(sea_exp)]
            dest_city = route.destination_location.city if route.destination_location else "?"

            f = File.objects.create(
                file_number=f"EXP-2026-{i+1:04d}",
                customer_party=customer,
                route=route,
                status="open" if i < 7 else "in_progress",
                title=f"Exportacion Valencia a {dest_city}",
            )

            b = Booking.objects.create(
                booking_number=f"BK-2026-{i+1:04d}",
                file=f,
                customer_party=customer,
                route=route,
                status=statuses_b[i],
                notes=f"Mercancia ref: {customer.name[:25]}",
            )

            shp = Shipment.objects.create(
                shipment_number=f"SHP-2026-{i+1:04d}",
                file=f,
                route=route,
                customer_party=customer,
                status=statuses_s[i],
                operation_type="FCL" if route.transport == "FCL" else "LCL",
                vessel=vessels[i],
                voyage=voyages[i],
                etd=today + timedelta(days=i * 3),
                eta=today + timedelta(days=i * 3 + 22),
            )
            shp.bookings.add(b)

            cont = Container.objects.create(
                container_number=f"MSCU{i+1:07d}",
                file=f,
                container_type=cont_types[i],
                seal_number=f"SEAL{i+1:05d}",
                shipment=shp,
                status="on_board" if statuses_s[i] == "in_transit" else "loaded" if statuses_s[i] == "booked" else "planned",
            )

            bl = BillOfLading.objects.create(
                bl_number=f"HBL-2026-{i+1:04d}",
                file=f,
                bl_type="HBL",
                release_status=bl_releases[i],
                shipment=shp,
                customer_party=customer,
                shipper_party=customer,
                consignee_party=consignee,
                origin_location=route.origin_location,
                destination_location=route.destination_location,
                vessel=vessels[i],
                voyage=voyages[i],
                freight_terms="PREPAID" if i % 2 == 0 else "COLLECT",
                package_count=20 + i * 5,
                gross_weight=500 + i * 100,
                issue_date=today - timedelta(days=i),
            )
            bl.containers.add(cont)

        self.stdout.write(f"  ✓ 10 expedientes, bookings, shipments, containers y BLs creados")

    # ------------------------------------------------------------------
    def _catalogs(self):
        from core.models import (
            Currency, ExchangeRate, Incoterm, PackageType, ContainerType,
            SurchargeCatalog, DocumentType, CustomsRegime, HSCode,
        )
        from decimal import Decimal

        self.stdout.write("📦  Seeding catálogos...")

        # ── Currency ──────────────────────────────────────────────────────
        currencies = {}
        for code, name, symbol in [
            ("EUR", "Euro", "€"), ("USD", "US Dollar", "$"), ("GBP", "British Pound", "£"),
            ("CNY", "Chinese Yuan Renminbi", "¥"), ("AED", "UAE Dirham", "د.إ"),
            ("PKR", "Pakistani Rupee", "₨"), ("SGD", "Singapore Dollar", "S$"),
            ("JPY", "Japanese Yen", "¥"), ("CHF", "Swiss Franc", "Fr"),
            ("MXN", "Mexican Peso", "$"), ("BRL", "Brazilian Real", "R$"),
            ("INR", "Indian Rupee", "₹"), ("MYR", "Malaysian Ringgit", "RM"),
            ("AUD", "Australian Dollar", "A$"), ("CAD", "Canadian Dollar", "CA$"),
        ]:
            obj, _ = Currency.objects.get_or_create(
                code=code, defaults={"name": name, "symbol": symbol, "is_active": True}
            )
            currencies[code] = obj

        # ── ExchangeRate (vs EUR, Day+1 consolidated) ─────────────────────
        today = date.today()
        rates = [
            ("USD", "1.0823"), ("GBP", "0.8571"), ("CNY", "7.8542"), ("AED", "3.9748"),
            ("PKR", "300.50"), ("SGD", "1.4625"), ("JPY", "163.84"), ("CHF", "0.9452"),
            ("MXN", "18.75"), ("BRL", "5.42"), ("INR", "90.15"), ("MYR", "5.09"),
            ("AUD", "1.6312"), ("CAD", "1.4788"),
        ]
        eur = currencies["EUR"]
        for to_code, rate in rates:
            ExchangeRate.objects.get_or_create(
                from_currency=eur, to_currency=currencies[to_code], date=today,
                defaults={"rate": Decimal(rate), "source": "ECB"},
            )

        # ── Incoterm 2020 ─────────────────────────────────────────────────
        incoterms = [
            ("EXW", "Ex Works", "ANY", "At named place", "From origin to destination"),
            ("FCA", "Free Carrier", "ANY", "Delivery to carrier", "Main carriage + destination"),
            ("CPT", "Carriage Paid To", "ANY", "Until carrier at origin", "From destination port onward"),
            ("CIP", "Carriage and Insurance Paid To", "ANY", "Until carrier at origin", "From destination port onward"),
            ("DAP", "Delivered at Place", "ANY", "Until named place, not unloaded", "Unloading + customs import"),
            ("DPU", "Delivered at Place Unloaded", "ANY", "Until unloaded at named place", "Customs import + duties"),
            ("DDP", "Delivered Duty Paid", "ANY", "Full chain to buyer", "Nothing"),
            ("FAS", "Free Alongside Ship", "SEA", "To alongside vessel at origin port", "Loading + main carriage + destination"),
            ("FOB", "Free on Board", "SEA", "Until goods on board at origin port", "Main carriage + destination"),
            ("CFR", "Cost and Freight", "SEA", "Until port of destination", "Discharge + destination delivery"),
            ("CIF", "Cost, Insurance and Freight", "SEA", "Until port of destination", "Discharge + destination delivery"),
        ]
        for code, name, mode_scope, seller_risk, buyer_risk in incoterms:
            Incoterm.objects.get_or_create(
                code=code, defaults={"name": name, "mode_scope": mode_scope,
                                     "seller_risk": seller_risk, "buyer_risk": buyer_risk}
            )

        # ── PackageType ───────────────────────────────────────────────────
        pkg_types = [
            ("CTN", "Carton", True, True), ("PLT", "Pallet", True, True),
            ("BG", "Bag", True, True), ("DR", "Drum", False, True),
            ("CR", "Crate", True, True), ("RLL", "Roll", False, False),
            ("BLK", "Bulk", False, False), ("BND", "Bundle", True, False),
            ("CS", "Case", True, True), ("PC", "Piece", True, True),
            ("CYL", "Cylinder", False, True), ("BOX", "Box", True, True),
            ("PKG", "Package", True, True), ("SET", "Set", True, False),
            ("TBE", "Tube", False, False), ("ENV", "Envelope", True, False),
        ]
        for code, name, stackable, dg in pkg_types:
            PackageType.objects.get_or_create(
                code=code, defaults={"name": name, "is_stackable": stackable,
                                     "is_dangerous_compatible": dg}
            )

        # ── ContainerType ─────────────────────────────────────────────────
        ct_rows = [
            ("20GP", "20' General Purpose", "1.00", False, False, 28180, 33.2),
            ("40GP", "40' General Purpose", "2.00", False, False, 26680, 67.7),
            ("40HC", "40' High Cube", "2.00", False, False, 26480, 76.4),
            ("45HC", "45' High Cube", "2.25", False, False, 27700, 86.0),
            ("20RF", "20' Reefer", "1.00", True, False, 27700, 28.3),
            ("40RF", "40' Reefer", "2.00", True, False, 29700, 59.3),
            ("20OT", "20' Open Top", "1.00", False, True, 28100, 32.7),
            ("40OT", "40' Open Top", "2.00", False, True, 26520, 65.7),
            ("20FR", "20' Flat Rack", "1.00", False, True, 27900, 0),
            ("40FR", "40' Flat Rack", "2.00", False, True, 39000, 0),
            ("20TK", "20' Tank", "1.00", False, True, 26000, 0),
            ("LCL", "LCL / Groupage", "0.00", False, False, 0, 0),
        ]
        for iso, name, teu, reefer, special, payload, vol in ct_rows:
            ContainerType.objects.get_or_create(
                iso_code=iso, defaults={
                    "name": name, "teu_equivalent": Decimal(teu),
                    "is_reefer": reefer, "is_special": special,
                    "max_payload_kg": payload, "internal_volume_m3": Decimal(str(vol)),
                }
            )

        # ── SurchargeCatalog ──────────────────────────────────────────────
        surcharges = [
            ("THC", "Terminal Handling Charge", "SEA", "per_container", True,
             "Port terminal handling at origin or destination"),
            ("BAF", "Bunker Adjustment Factor", "SEA", "per_container", True,
             "Fuel surcharge linked to bunker price index"),
            ("CAF", "Currency Adjustment Factor", "SEA", "per_container", False,
             "Exchange rate fluctuation surcharge"),
            ("ISPS", "ISPS Security Surcharge", "SEA", "per_container", True,
             "International Ship & Port Facility Security Code fee"),
            ("VGM", "Verified Gross Mass", "SEA", "per_container", True,
             "Mandatory weight verification per SOLAS"),
            ("WRS", "War Risk Surcharge", "SEA", "per_container", False,
             "Red Sea / geopolitical risk premium"),
            ("PSS", "Peak Season Surcharge", "SEA", "per_container", False,
             "Applied during peak demand periods (Q3/Q4)"),
            ("OWS", "Overweight Surcharge", "SEA", "per_container", False,
             "Containers exceeding standard payload limits"),
            ("LS", "Low Sulphur Surcharge", "SEA", "per_container", True,
             "IMO 2020 sulphur cap compliance cost"),
            ("PCS", "Port Congestion Surcharge", "SEA", "per_container", False,
             "Applied when destination port is congested"),
            ("AMS", "Automated Manifest System", "SEA", "per_bl", True,
             "US CBP advance cargo filing fee"),
            ("ENS", "Entry Summary Declaration", "SEA", "per_bl", True,
             "EU ICS2 advance cargo security filing"),
            ("BL", "Bill of Lading Fee", "SEA", "per_bl", True,
             "Documentation fee for issuing HBL/MBL"),
            ("FSC", "Fuel Surcharge", "AIR", "per_kg", True,
             "IATA fuel surcharge on air freight"),
            ("SSC", "Security Surcharge", "AIR", "per_kg", True,
             "IATA security surcharge for air shipments"),
            ("SCC", "Screening / Handling", "AIR", "per_kg", False,
             "X-ray and physical cargo inspection"),
            ("AW", "Airline Surcharge", "AIR", "per_kg", False,
             "Carrier-specific additional charges"),
            ("ADR", "Dangerous Goods Surcharge", "", "per_container", False,
             "ADR/IMDG/IATA dangerous goods handling fee"),
            ("REEFER", "Reefer Surcharge", "SEA", "per_container", False,
             "Power plug, monitoring and pre-trip inspection"),
            ("OOG", "Out of Gauge Surcharge", "SEA", "per_container", False,
             "Oversized / break-bulk cargo handling"),
            ("TOLL", "Road Toll / Vignette", "ROAD", "flat", False,
             "Highway tolls and motorway passes"),
            ("FUEL_RD", "Road Fuel Surcharge", "ROAD", "per_cbm", True,
             "Diesel price adjustment for road transport"),
            ("CUST", "Customs Clearance", "", "per_bl", False,
             "Customs agent fee for import/export DUA"),
            ("INS", "Cargo Insurance", "", "percent", False,
             "All-risk or named-perils cargo insurance premium"),
            ("COD", "Cash on Delivery Fee", "", "flat", False,
             "Collection of payment at destination on behalf of shipper"),
        ]
        for code, name, mode, unit, mandatory, desc in surcharges:
            SurchargeCatalog.objects.get_or_create(
                code=code, defaults={"name": name, "mode": mode, "unit": unit,
                                     "is_mandatory": mandatory, "description": desc}
            )

        # ── DocumentType ──────────────────────────────────────────────────
        doc_types = [
            ("HBL", "House Bill of Lading", "SEA", True, True, None, "NVOCC / Freight forwarder"),
            ("MBL", "Master Bill of Lading", "SEA", True, True, None, "Ocean carrier / shipping line"),
            ("SWB", "Sea Waybill", "SEA", False, False, None, "Ocean carrier"),
            ("AWB", "Air Waybill", "AIR", True, True, None, "IATA airline / GSSA"),
            ("HAWB", "House Air Waybill", "AIR", True, True, None, "Air freight forwarder"),
            ("CMR", "CMR Consignment Note", "ROAD", True, True, None, "Road carrier"),
            ("CIM", "CIM Rail Consignment Note", "RAIL", True, True, None, "Rail operator"),
            ("PACKING", "Packing List", "", True, True, None, "Shipper"),
            ("CI", "Commercial Invoice", "", True, True, None, "Shipper / exporter"),
            ("EUR1", "EUR.1 Movement Certificate", "", True, True, 12, "Customs authority / chamber of commerce"),
            ("ATR", "A.TR Movement Certificate", "", True, True, 12, "Customs authority (Turkey-EU)"),
            ("COO", "Certificate of Origin", "", True, True, 12, "Chamber of commerce"),
            ("PHYTO", "Phytosanitary Certificate", "", True, True, 30, "MAPA / national plant authority"),
            ("VET", "Veterinary Certificate", "", True, True, 30, "Veterinary authority / SENASA"),
            ("DGD", "Dangerous Goods Declaration", "", True, True, None, "Shipper / DG agent"),
            ("MSDS", "Safety Data Sheet (SDS/MSDS)", "", True, True, None, "Manufacturer"),
            ("FUMIG", "Fumigation Certificate", "", False, True, 60, "Certified fumigation company"),
            ("ISF", "Importer Security Filing (10+2)", "SEA", False, True, None, "US CBP / importer"),
            ("EX1", "Export Declaration (EX1/SAD)", "", True, False, None, "Customs / exporter"),
            ("DUA", "DUA / Single Administrative Document", "", False, True, None, "Customs authority"),
            ("LC", "Letter of Credit", "", False, True, None, "Issuing bank"),
            ("BG", "Bank Guarantee", "", False, False, None, "Bank"),
            ("CERT_ANAL", "Certificate of Analysis", "", False, True, None, "Laboratory / manufacturer"),
            ("INSP", "Inspection Certificate (SGS/BV)", "", False, True, None, "SGS / Bureau Veritas / INTERTEK"),
            ("ARRIVAL", "Arrival Notice", "SEA", False, True, None, "Destination agent / NVOCC"),
        ]
        for code, name, mode, req_exp, req_imp, validity, authority in doc_types:
            DocumentType.objects.get_or_create(
                code=code, defaults={
                    "name": name, "mode": mode,
                    "is_required_export": req_exp, "is_required_import": req_imp,
                    "validity_days": validity, "issuing_authority": authority,
                }
            )

        # ── CustomsRegime ─────────────────────────────────────────────────
        regimes = [
            ("REG_IMP", "Standard Import Clearance", "4000", "IMPORT", False, False,
             "Standard definitive import into EU — DUA with duty and VAT payment"),
            ("REG_EXP", "Standard Export Clearance", "1000", "EXPORT", False, False,
             "Standard export declaration from EU — EX1 / SAD procedure"),
            ("REG_TT", "External Community Transit (T1)", "T1", "BOTH", True, False,
             "Goods move under customs suspense across EU/EFTA without paying duties"),
            ("REG_IT", "Internal Community Transit (T2)", "T2", "BOTH", False, False,
             "Community goods transiting third-country territory (e.g. Switzerland)"),
            ("REG_ATA", "ATA Carnet (Temporary Admission)", "5300", "BOTH", True, False,
             "Temporary import of professional equipment, trade fair goods, samples"),
            ("REG_IPR", "Inward Processing Relief", "5100", "IMPORT", True, False,
             "Import raw materials duty-free for processing and re-export"),
            ("REG_OPR", "Outward Processing Relief", "2100", "EXPORT", False, False,
             "Temporary export for processing abroad and re-import of finished goods"),
            ("REG_CW", "Customs Warehouse (Type C/D/E)", "7100", "IMPORT", False, False,
             "Goods stored under customs suspense until cleared for free circulation"),
            ("REG_FZ", "Free Zone / Special Economic Zone", "FZ", "BOTH", False, False,
             "EU free zone — no import duties, simplified VAT for goods in transit/re-export"),
            ("REG_RET", "Returned Goods Relief", "6110", "IMPORT", False, False,
             "Re-import of EU goods within 3 years with duty exemption"),
            ("REG_FUMIG", "Fumigation Required (Oceania / ASEAN)", "—", "IMPORT", False, True,
             "Wood packaging (ISPM 15), raw timber and plant material for AU, NZ, US, ASEAN ports"),
            ("REG_AEO", "AEO Simplified Procedure", "AEO", "BOTH", False, False,
             "Simplified customs declaration for Authorised Economic Operators"),
            ("REG_ENTR", "End-Use Relief", "4451", "IMPORT", False, False,
             "Reduced or zero duty for goods used for a specific end-use purpose"),
        ]
        for code, name, dua, direction, guarantee, fumig, desc in regimes:
            CustomsRegime.objects.get_or_create(
                code=code, defaults={
                    "name": name, "dua_code": dua, "direction": direction,
                    "requires_guarantee": guarantee, "requires_fumigation": fumig,
                    "description": desc,
                }
            )

        # ── HSCode ────────────────────────────────────────────────────────
        hs_codes = [
            # Chapter 27 — Mineral fuels
            ("270900", "27", "2709", "Petroleum oils and oils obtained from bituminous minerals, crude", False, ""),
            ("271019", "27", "2710", "Light petroleum distillates (petrol, kerosene, jet fuel)", False, ""),
            # Chapter 72 — Iron and steel
            ("720811", "72", "7208", "Hot-rolled flat-rolled iron/steel, width ≥ 600 mm, not clad", False, ""),
            ("721049", "72", "7210", "Flat-rolled iron/steel, coated, galvanised", False, "Antidumping duties may apply (EU Reg 2016/1328)"),
            # Chapter 73 — Steel articles
            ("730410", "73", "7304", "Seamless tubes and pipes of iron or steel", False, ""),
            # Chapter 84 — Machinery
            ("840710", "84", "8407", "Spark-ignition reciprocating piston engines", False, ""),
            ("847130", "84", "8471", "Portable digital ADP machines ≤ 10 kg (laptops/tablets)", False, ""),
            # Chapter 85 — Electrical equipment
            ("850440", "85", "8504", "Static converters (rectifiers, inverters, voltage regulators)", False, ""),
            ("854231", "85", "8542", "Processors and controllers, electronic integrated circuits", False, "EAR99 / dual-use check required"),
            # Chapter 87 — Vehicles
            ("870321", "87", "8703", "Motor cars, spark ignition, cylinder capacity ≤ 1000 cc", False, ""),
            ("870322", "87", "8703", "Motor cars, spark ignition, 1000 cc < cylinder capacity ≤ 1500 cc", False, ""),
            # Chapter 08 — Fruit
            ("080510", "08", "0805", "Oranges, fresh or dried", False, ""),
            ("080610", "08", "0806", "Grapes, fresh", False, ""),
            ("080390", "08", "0803", "Bananas, fresh or dried (exc. plantains)", False, ""),
            # Chapter 09 — Coffee, tea
            ("090111", "09", "0901", "Coffee, not roasted, not decaffeinated", False, ""),
            # Chapter 39 — Plastics
            ("390110", "39", "3901", "Polyethylene, specific gravity < 0.94", False, ""),
            ("391520", "39", "3915", "Waste and scrap of polymers of styrene", False, "Basel Convention — check import permit"),
            # Chapter 29 — Organic chemicals
            ("291410", "29", "2914", "Acetone (propan-2-one)", True, "IMDG Class 3 — flammable liquid"),
            ("291611", "29", "2916", "Acrylic acid and its salts", True, "IMDG Class 8 — corrosive"),
            # Chapter 28 — Inorganic chemicals
            ("280110", "28", "2801", "Chlorine", True, "IMDG Class 2.3 — toxic gas. Restricted routing."),
            ("281410", "28", "2814", "Anhydrous ammonia", True, "IMDG Class 2.3 — refrigerated liquefied gas"),
            # Chapter 94 — Furniture
            ("940161", "94", "9401", "Upholstered seats with metal frame (exc. garden/camping)", False, ""),
            ("940360", "94", "9403", "Wooden furniture, NES", False, "ISPM 15 wood packaging required for some destinations"),
            # Chapter 61/62 — Clothing
            ("610910", "61", "6109", "T-shirts, singlets of cotton, knitted or crocheted", False, ""),
            ("620342", "62", "6203", "Men's trousers of cotton, not knitted", False, ""),
            # Chapter 04 — Dairy
            ("040210", "04", "0402", "Milk powder, fat content ≤ 1.5%, unsweetened", False, ""),
            # Chapter 30 — Pharmaceuticals
            ("300490", "30", "3004", "Medicaments, mixed or unmixed, put up in measured doses", False, ""),
            # Chapter 88 — Aircraft
            ("880240", "88", "8802", "Aeroplanes and other powered aircraft, MTOW > 15 000 kg", False, "Dual-use / export licence may be required"),
            # Chapter 93 — Arms
            ("930190", "93", "9301", "Military weapons, other than revolvers, pistols", True, "STRICT export licence required in all jurisdictions"),
            # Chapter 71 — Precious metals
            ("710812", "71", "7108", "Gold (incl. gold plated with platinum), non-monetary, unwrought", False, ""),
        ]
        for code, chapter, heading, desc, dg, notes in hs_codes:
            HSCode.objects.get_or_create(
                code=code, defaults={"chapter": chapter, "heading": heading,
                                     "description": desc, "dg_related": dg,
                                     "restriction_notes": notes}
            )

        self.stdout.write(
            f"  ✓ {Currency.objects.count()} currencies, "
            f"{ExchangeRate.objects.count()} FX rates, "
            f"{Incoterm.objects.count()} incoterms, "
            f"{PackageType.objects.count()} package types, "
            f"{ContainerType.objects.count()} container types, "
            f"{SurchargeCatalog.objects.count()} surcharges, "
            f"{DocumentType.objects.count()} doc types, "
            f"{CustomsRegime.objects.count()} customs regimes, "
            f"{HSCode.objects.count()} HS codes"
        )
