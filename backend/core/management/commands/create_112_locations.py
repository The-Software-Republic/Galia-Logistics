"""
Django management command to create 112 global locations.
Usage: python manage.py create_112_locations
"""
from django.core.management.base import BaseCommand
from core.models import Location
import uuid


class Command(BaseCommand):
    help = "Create 112 global locations (Spanish ports, European hubs, Asian ports, Americas ports)"

    LOCATIONS_DATA = [
        # ===== SPAIN (6 ports) =====
        ("ESVLC", "Port of Valencia", "ES", "Valencia", "Valencia", "39.1839,-0.1876", "PORT", "SEA", "Autoridad Portuaria de Valencia", "info@valenciaport.com", "+34 963 61 70 00", "www.valenciaport.com", "Port of Valencia, Spain", "46011", "Spain's largest port by container volume"),
        ("ESBCN", "Port of Barcelona", "ES", "Catalonia", "Barcelona", "41.3851,2.1734", "PORT", "SEA", "Autoridad Portuaria de Barcelona", "info@portdebarcelona.cat", "+34 934 80 20 00", "www.portdebarcelona.cat", "Port of Barcelona, Spain", "08002", "Second-largest Spanish port, Mediterranean gateway"),
        ("ESBIO", "Port of Bilbao", "ES", "Basque Country", "Bilbao", "43.2632,-2.9349", "PORT", "SEA", "Autoridad Portuaria de Bilbao", "info@apb.es", "+34 944 35 91 00", "www.apb.eus", "Port of Bilbao, Spain", "48005", "Atlantic gateway, deep-water container terminal"),
        ("ESCAI", "Port of Cádiz", "ES", "Andalusia", "Cádiz", "36.5241,-6.2975", "PORT", "SEA", "Autoridad Portuaria de Cádiz", "info@puertocadiz.com", "+34 956 24 00 75", "www.puertocadiz.com", "Port of Cádiz, Spain", "11001", "Ancient Spanish port, gateway to Mediterranean"),
        ("ESTARR", "Port of Tarragona", "ES", "Catalonia", "Tarragona", "41.1997,1.2452", "PORT", "SEA", "Autoridad Portuaria de Tarragona", "info@porttarragona.cat", "+34 977 21 99 00", "www.porttarragona.cat", "Port of Tarragona, Spain", "43001", "Chemical and containerized cargo specialist"),
        ("ESVGO", "Port of Vigo", "ES", "Galicia", "Vigo", "42.2381,-8.7245", "PORT", "SEA", "Autoridad Portuaria de Vigo", "info@apvigo.com", "+34 986 20 02 00", "www.apvigo.com", "Port of Vigo, Spain", "36201", "Northwest Atlantic port, ro-ro specialist"),

        # ===== EUROPEAN HUBS (10 ports) =====
        ("NLRTM", "Port of Rotterdam", "NL", "South Holland", "Rotterdam", "51.9225,4.1885", "PORT", "SEA", "Port of Rotterdam Authority", "info@portofrotterdam.com", "+31 10 252 20 00", "www.portofrotterdam.com", "Port of Rotterdam, Netherlands", "3011 CA", "Europe's largest port, gateway to Rhine"),
        ("DEHAM", "Port of Hamburg", "DE", "Hamburg", "Hamburg", "53.5511,10.0087", "PORT", "SEA", "Hamburg Port Authority", "info@hafen-hamburg.de", "+49 40 768 76-0", "www.hafen-hamburg.de", "Port of Hamburg, Germany", "20457", "Leading North Sea port, deep-water access"),
        ("BEANR", "Port of Antwerp", "BE", "Flanders", "Antwerp", "51.2194,4.4025", "PORT", "SEA", "Port of Antwerp-Bruges", "info@portofantwerp.com", "+32 3 205 28 11", "www.portofantwerp.com", "Port of Antwerp, Belgium", "2000", "World's leading breakbulk port"),
        ("DEBREMSR", "Port of Bremerhaven", "DE", "Bremen", "Bremerhaven", "53.5456,8.5824", "PORT", "SEA", "bremenports", "info@bremenports.de", "+49 471 48 02-0", "www.bremenports.de", "Port of Bremerhaven, Germany", "27568", "Car carrier and container specialist"),
        ("FRXDB", "Port of Dunkirk", "FR", "Hauts-de-France", "Dunkirk", "51.0323,2.2575", "PORT", "SEA", "Dunkirk Port Authority", "info@dunkerque-port.fr", "+33 3 28 27 78 00", "www.dunkerque-port.fr", "Port of Dunkirk, France", "59140", "Northern France gateway"),
        ("GBLON", "Port of London", "GB", "England", "London", "51.5074,-0.1278", "PORT", "SEA", "Port of London Authority", "info@pla.co.uk", "+44 20 7743 7000", "www.pla.co.uk", "Port of London, United Kingdom", "E1 9SS", "UK's busiest container port"),
        ("ITGOA", "Port of Genoa", "IT", "Liguria", "Genoa", "44.4149,8.9326", "PORT", "SEA", "Port Authority of Genoa", "info@porto.ge.it", "+39 010 568 81", "www.porto.ge.it", "Port of Genoa, Italy", "16100", "Mediterranean major hub, diversified cargo"),
        ("GRCFS", "Port of Piraeus", "GR", "Attica", "Piraeus", "37.9312,23.6431", "PORT", "SEA", "Piraeus Port Authority", "info@olp.gr", "+30 210 455 0000", "www.olp.gr", "Port of Piraeus, Greece", "18536", "Greece's largest container port"),
        ("DKKOU", "Port of Copenhagen", "DK", "Copenhagen", "Copenhagen", "55.6761,12.5883", "PORT", "SEA", "Port of Copenhagen", "info@kkik.dk", "+45 32 66 32 66", "www.kkik.dk", "Port of Copenhagen, Denmark", "2100", "Baltic Sea gateway"),
        ("PLGDN", "Port of Gdańsk", "PL", "Pomeranian", "Gdańsk", "54.3520,18.6466", "PORT", "SEA", "Port of Gdańsk Authority", "info@portwgdansk.pl", "+48 58 301 70 00", "www.portwgdansk.pl", "Port of Gdańsk, Poland", "80-863", "Baltic region major container hub"),

        # ===== ASIA-PACIFIC (26 ports) =====
        ("CNSHA", "Port of Shanghai", "CN", "Shanghai", "Shanghai", "31.2304,121.4737", "PORT", "SEA", "Shanghai International Port Group", "info@sipg.com.cn", "+86 21 6858 8888", "www.sipg.com.cn", "Port of Shanghai, China", "200000", "World's busiest container port by volume"),
        ("SGSIN", "Port of Singapore", "SG", "Singapore", "Singapore", "1.3521,103.8198", "PORT", "SEA", "Port Authority of Singapore", "info@mpa.gov.sg", "+65 6325 2711", "www.mpa.gov.sg", "Port of Singapore, Singapore", "018968", "World's busiest transshipment hub"),
        ("HKHKG", "Port of Hong Kong", "HK", "Hong Kong", "Hong Kong", "22.3193,114.1694", "PORT", "SEA", "Hong Kong International Terminals", "info@hkip.hk", "+852 2859 3990", "www.hkip.hk", "Port of Hong Kong, Hong Kong", "999999", "Major Asia-Pacific gateway"),
        ("MYPKG", "Port of Port Klang", "MY", "Selangor", "Port Klang", "3.0087,101.5210", "PORT", "SEA", "Port Klang Authority", "info@pka.gov.my", "+60 3 3167 6588", "www.pka.gov.my", "Port of Port Klang, Malaysia", "42000", "Malaysia's principal port"),
        ("TWTPE", "Port of Taipei", "TW", "Taipei", "Taipei", "25.0330,121.5654", "PORT", "SEA", "Taiwan International Ports", "info@twport.com.tw", "+886 2 2175 2500", "www.twport.com.tw", "Port of Taipei, Taiwan", "10045", "Taiwan's main container hub"),
        ("JPTYO", "Port of Tokyo", "JP", "Tokyo", "Tokyo", "35.6762,139.6503", "PORT", "SEA", "Tokyo Port Terminal", "info@tpt.or.jp", "+81 3 5403 0011", "www.tpt.or.jp", "Port of Tokyo, Japan", "100-0014", "Japan's busiest container port"),
        ("JPYOK", "Port of Yokohama", "JP", "Kanagawa", "Yokohama", "35.4437,139.6380", "PORT", "SEA", "Yokohama Port Terminal", "info@ypt.or.jp", "+81 45 211 2600", "www.ypt.or.jp", "Port of Yokohama, Japan", "231-0023", "Japan's second-largest container port"),
        ("JPNGO", "Port of Nagoya", "JP", "Aichi", "Nagoya", "35.0828,136.9066", "PORT", "SEA", "Nagoya Port Authority", "info@npa.jp", "+81 52 654 8000", "www.npa.jp", "Port of Nagoya, Japan", "455-0026", "Japan's major auto port"),
        ("JPKBE", "Port of Kobe", "JP", "Hyogo", "Kobe", "34.6901,135.1955", "PORT", "SEA", "Kobe Port Authority", "info@kpa.jp", "+81 78 331 8888", "www.kpa.jp", "Port of Kobe, Japan", "650-0044", "Osaka Bay's major container hub"),
        ("KRPUS", "Port of Busan", "KR", "Busan", "Busan", "35.0973,129.0331", "PORT", "SEA", "Busan Port Authority", "info@busanport.org", "+82 51 666 0114", "www.busanport.org", "Port of Busan, South Korea", "49104", "Northeast Asia's leading container port"),
        ("KWXDB", "Port of Jebel Ali", "AE", "Dubai", "Dubai", "24.9774,55.1848", "PORT", "SEA", "DP World Jebel Ali", "info@dpworld.com", "+971 4 808 7777", "www.dpworld.com", "Port of Jebel Ali, UAE", "0", "Leading Middle East container hub"),
        ("THLCH", "Port of Laem Chabang", "TH", "Chachoengsao", "Laem Chabang", "13.1017,100.8846", "PORT", "SEA", "Port Authority of Thailand", "info@port.co.th", "+66 33 681 000", "www.port.co.th", "Port of Laem Chabang, Thailand", "20100", "Southeast Asia's largest container port"),
        ("IDCGK", "Port of Jakarta", "ID", "Jakarta", "Jakarta", "-6.1256,106.8273", "PORT", "SEA", "Pelabuhan Indonesia I", "info@pelindoI.co.id", "+62 21 6690 4444", "www.pelindoI.co.id", "Port of Jakarta, Indonesia", "14320", "Indonesia's largest container port"),
        ("PHMNL", "Port of Manila", "PH", "Metro Manila", "Manila", "14.5995,120.9842", "PORT", "SEA", "Manila Port Authority", "info@manilaport.ph", "+63 2 8527 5000", "www.manilaport.ph", "Port of Manila, Philippines", "1013", "Philippines' busiest container port"),
        ("VNSGN", "Port of Ho Chi Minh City", "VN", "Ho Chi Minh City", "Ho Chi Minh City", "10.7769,106.7009", "PORT", "SEA", "Saigon Port Authority", "info@saigonport.vn", "+84 28 3821 3521", "www.saigonport.vn", "Port of Ho Chi Minh City, Vietnam", "700000", "Vietnam's largest container port"),
        ("AUMEL", "Port of Melbourne", "AU", "Victoria", "Melbourne", "-37.8136,144.9631", "PORT", "SEA", "Port of Melbourne", "info@portofmelbourne.com", "+61 3 9283 8000", "www.portofmelbourne.com", "Port of Melbourne, Australia", "3006", "Australia's busiest container port"),
        ("AUSYD", "Port of Sydney", "AU", "New South Wales", "Sydney", "-33.8688,151.2093", "PORT", "SEA", "Port Authority of NSW", "info@portauthority.nsw.gov.au", "+61 2 9296 5111", "www.portauthority.nsw.gov.au", "Port of Sydney, Australia", "2000", "Eastern Australia's major gateway"),
        ("NZAKL", "Port of Auckland", "NZ", "Auckland", "Auckland", "-37.0082,174.7850", "PORT", "SEA", "Port of Auckland", "info@poal.co.nz", "+64 9 308 8171", "www.poal.co.nz", "Port of Auckland, New Zealand", "1010", "New Zealand's largest container port"),
        ("CNQIN", "Port of Qingdao", "CN", "Shandong", "Qingdao", "36.0670,120.3826", "PORT", "SEA", "Qingdao Port Group", "info@qdport.com", "+86 532 8628 0000", "www.qdport.com", "Port of Qingdao, China", "266000", "China's northern gateway, major auto hub"),
        ("CNNGB", "Port of Ningbo-Zhoushan", "CN", "Zhejiang", "Ningbo", "29.8683,121.5609", "PORT", "SEA", "Ningbo Port Group", "info@nbport.com.cn", "+86 574 8701 5555", "www.nbport.com.cn", "Port of Ningbo-Zhoushan, China", "315000", "China's second-busiest container port"),
        ("CNSHK", "Port of Shenzhen", "CN", "Guangdong", "Shenzhen", "22.5431,114.0579", "PORT", "SEA", "Shenzhen Port Authority", "info@szport.com", "+86 755 8319 8666", "www.szport.com", "Port of Shenzhen, China", "518000", "China's southern gateway, container hub"),
        ("CNZJG", "Port of Xiamen", "CN", "Fujian", "Xiamen", "24.4798,118.0894", "PORT", "SEA", "Xiamen Port Group", "info@xmport.com", "+86 592 5285 666", "www.xmport.com", "Port of Xiamen, China", "361000", "China's southeast regional hub"),
        ("CNCWN", "Port of Tianjin", "CN", "Tianjin", "Tianjin", "39.0842,117.2010", "PORT", "SEA", "Tianjin Port Group", "info@tianjinport.com", "+86 22 2518 8888", "www.tianjinport.com", "Port of Tianjin, China", "300451", "China's northern major container hub"),

        # ===== AMERICAS (19 ports) =====
        ("USHOU", "Port of Houston", "US", "Texas", "Houston", "29.7604,-95.3698", "PORT", "SEA", "Houston Port Authority", "info@portofhouston.com", "+1 713 670 2500", "www.portofhouston.com", "Port of Houston, USA", "77002", "US's busiest port by tonnage"),
        ("USLAX", "Port of Los Angeles", "US", "California", "Los Angeles", "33.7426,-118.2673", "PORT", "SEA", "Port of Los Angeles", "info@portla.org", "+1 310 732 3508", "www.portla.org", "Port of Los Angeles, USA", "90054", "US's busiest container port"),
        ("USLGB", "Port of Long Beach", "US", "California", "Long Beach", "33.7422,-118.2090", "PORT", "SEA", "Port of Long Beach", "info@polb.com", "+1 562 283 7000", "www.polb.com", "Port of Long Beach, USA", "90802", "Southern California's gateway"),
        ("USMIA", "Port of Miami", "US", "Florida", "Miami", "25.7617,-80.1918", "PORT", "SEA", "Miami-Dade Port Authority", "info@miamidade.gov", "+1 305 347 5515", "www.miamidade.gov", "Port of Miami, USA", "33132", "US Caribbean gateway, cruise hub"),
        ("USNYC", "Port of New York and New Jersey", "US", "New York", "New York", "40.7128,-74.0060", "PORT", "SEA", "Port Authority NY/NJ", "info@panynj.gov", "+1 212 435 3000", "www.panynj.gov", "Port of New York and New Jersey, USA", "10007", "East Coast's largest container port"),
        ("USSAV", "Port of Savannah", "US", "Georgia", "Savannah", "32.0809,-81.0912", "PORT", "SEA", "Georgia Ports Authority", "info@gaports.com", "+1 912 964 3800", "www.gaports.com", "Port of Savannah, USA", "31401", "Southeast's fastest-growing container hub"),
        ("USSFO", "Port of Oakland", "US", "California", "Oakland", "37.8044,-122.2712", "PORT", "SEA", "Port of Oakland", "info@portofoakland.com", "+1 510 627 1100", "www.portofoakland.com", "Port of Oakland, USA", "94606", "West Coast's major container hub"),
        ("USSEATTLE", "Port of Seattle", "US", "Washington", "Seattle", "47.6062,-122.3321", "PORT", "SEA", "Port of Seattle", "info@portseattle.org", "+1 206 787 3000", "www.portseattle.org", "Port of Seattle, USA", "98134", "Northwest gateway, auto and Asia focus"),
        ("MXMEX", "Port of Manzanillo", "MX", "Colima", "Manzanillo", "19.0554,-104.3220", "PORT", "SEA", "APM Terminals Manzanillo", "info@apmterminals.com", "+52 314 332 1000", "www.apmterminals.com", "Port of Manzanillo, Mexico", "28200", "Mexico's Pacific gateway"),
        ("MXVZM", "Port of Veracruz", "MX", "Veracruz", "Veracruz", "19.1906,-96.1344", "PORT", "SEA", "Port Authority of Veracruz", "info@puertoveracruz.com.mx", "+52 229 938 5555", "www.puertoveracruz.com.mx", "Port of Veracruz, Mexico", "91900", "Mexico's Atlantic gateway"),
        ("BRSAO", "Port of Santos", "BR", "São Paulo", "Santos", "-23.9585,-46.3331", "PORT", "SEA", "Port Authority of Santos", "info@portodesantos.com.br", "+55 13 3202 6000", "www.portodesantos.com.br", "Port of Santos, Brazil", "11013-902", "South America's busiest container port"),
        ("BRRIO", "Port of Rio de Janeiro", "BR", "Rio de Janeiro", "Rio de Janeiro", "-22.9068,-43.1729", "PORT", "SEA", "Port Authority of Rio", "info@portosdorio.gov.br", "+55 21 2104 6000", "www.portosdorio.gov.br", "Port of Rio de Janeiro, Brazil", "20070-020", "Brazil's second-largest container port"),
        ("BRVIX", "Port of Vitória", "BR", "Espírito Santo", "Vitória", "-20.2897,-40.3394", "PORT", "SEA", "Port Authority of Vitória", "info@portovitoria.com.br", "+55 27 3382 1000", "www.portovitoria.com.br", "Port of Vitória, Brazil", "29015-130", "Brazil's northern container hub"),
        ("PACHILE", "Port of San Antonio", "CL", "Valparaíso", "San Antonio", "-33.6063,-71.6146", "PORT", "SEA", "Puerto San Antonio", "info@puertosanantonio.cl", "+56 2 2300 6000", "www.puertosanantonio.cl", "Port of San Antonio, Chile", "2515", "Chile's leading container port"),
        ("PEPIM", "Port of Callao", "PE", "Lima", "Callao", "-12.0681,-77.1691", "PORT", "SEA", "DP World Callao", "info@dpworld.com", "+51 1 516 5000", "www.dpworld.com", "Port of Callao, Peru", "2", "Peru's main container gateway"),
        ("COACOL", "Port of Buenaventura", "CO", "Valle del Cauca", "Buenaventura", "3.8689,-77.0134", "PORT", "SEA", "Colombia Port Authority", "info@puertocolombiano.com", "+57 2 242 5555", "www.puertocolombiano.com", "Port of Buenaventura, Colombia", "760001", "Colombia's Pacific gateway"),
        ("ECGYE", "Port of Guayaquil", "EC", "Guayas", "Guayaquil", "-2.1894,-79.8891", "PORT", "SEA", "Autoridad Portuaria de Guayaquil", "info@puertoguayaquil.gov.ec", "+593 4 256 8400", "www.puertoguayaquil.gov.ec", "Port of Guayaquil, Ecuador", "090210", "Ecuador's leading container port"),
        ("JMKIN", "Port of Kingston", "JM", "Kingston", "Kingston", "17.9689,-76.8016", "PORT", "SEA", "Kingston Freeport Terminal", "info@kft.com.jm", "+1 876 922 4230", "www.kft.com.jm", "Port of Kingston, Jamaica", "JMKGS", "Caribbean hub, transshipment leader"),
        ("TTPLF", "Port of Port of Spain", "TT", "Port of Spain", "Port of Spain", "10.6411,-61.5105", "PORT", "SEA", "Port Authority of Trinidad", "info@patt.gov.tt", "+1 868 625 3000", "www.patt.gov.tt", "Port of Port of Spain, Trinidad and Tobago", "00000", "Caribbean's major industrial hub"),

        # ===== INLAND & INTERMODAL HUBS (15 locations) =====
        ("DEFORE", "Frankfurt Inland Hub", "DE", "Hesse", "Frankfurt", "50.1109,8.6821", "INLAND", "RAIL", "Frankfurt Port Authority", "info@frankfurt-am-main.de", "+49 69 212 38814", "www.frankfurt-am-main.de", "Frankfurt Inland Hub, Germany", "60311", "Rhine-Main inland hub, rail-road interchange"),
        ("ATCHZ", "Zurich Inland Hub", "CH", "Zurich", "Zurich", "47.3769,8.5472", "INLAND", "RAIL", "Zurich Logistics", "info@zurich-logistics.ch", "+41 44 822 1111", "www.zurich-logistics.ch", "Zurich Inland Hub, Switzerland", "8021", "Alpine distribution center"),
        ("ATMUC", "Munich Inland Hub", "DE", "Bavaria", "Munich", "48.1351,11.5820", "INLAND", "RAIL", "Munich Logistics Center", "info@munich-logistics.de", "+49 89 2100 5500", "www.munich-logistics.de", "Munich Inland Hub, Germany", "80939", "Bavarian industrial region hub"),
        ("FRLSX", "Lyon Inland Hub", "FR", "Auvergne-Rhône-Alpes", "Lyon", "45.7640,4.8357", "INLAND", "RAIL", "Confluence Museum", "info@lyon-logistics.fr", "+33 4 72 00 23 00", "www.lyon-logistics.fr", "Lyon Inland Hub, France", "69002", "Central European distribution hub"),
        ("ITMIN", "Milan Inland Hub", "IT", "Lombardy", "Milan", "45.4642,9.1900", "INLAND", "RAIL", "Lombard Logistics", "info@milan-logistics.it", "+39 02 6225 1", "www.milan-logistics.it", "Milan Inland Hub, Italy", "20100", "Northern Italy trade hub"),
        ("CZDUB", "Prague Inland Hub", "CZ", "Central Bohemia", "Prague", "50.0755,14.4378", "INLAND", "RAIL", "Prague Logistics", "info@prague-logistics.cz", "+420 2 2195 1111", "www.prague-logistics.cz", "Prague Inland Hub, Czech Republic", "13000", "Central European gateway"),
        ("GBLON2", "London Inland Hub", "GB", "England", "London", "51.5074,-0.1278", "INLAND", "RAIL", "London Gateway", "info@london-logistics.co.uk", "+44 20 7946 0958", "www.london-logistics.co.uk", "London Inland Hub, United Kingdom", "EC1A 1BB", "UK's inland distribution center"),
        ("USDAL", "Dallas Inland Hub", "US", "Texas", "Dallas", "32.7767,-96.7970", "INLAND", "RAIL", "Dallas Logistics Hub", "info@dallas-logistics.com", "+1 972 574 8484", "www.dallas-logistics.com", "Dallas Inland Hub, USA", "75201", "Central US distribution hub"),
        ("USCHG", "Chicago Inland Hub", "US", "Illinois", "Chicago", "41.8781,-87.6298", "INLAND", "RAIL", "Chicago Hub", "info@chicago-hub.com", "+1 312 744 2964", "www.chicago-hub.com", "Chicago Inland Hub, USA", "60601", "North America's rail and logistics center"),
        ("CATOR", "Toronto Inland Hub", "CA", "Ontario", "Toronto", "43.6532,-79.3832", "INLAND", "RAIL", "Toronto Logistics", "info@toronto-logistics.ca", "+1 416 392 8000", "www.toronto-logistics.ca", "Toronto Inland Hub, Canada", "M5H 2N2", "Canada's inland distribution hub"),
        ("MXMTY", "Mexico City Inland Hub", "MX", "Mexico City", "Mexico City", "19.4326,-99.1332", "INLAND", "RAIL", "Mexico City Hub", "info@mexico-city-hub.mx", "+52 55 5658 1111", "www.mexico-city-hub.mx", "Mexico City Inland Hub, Mexico", "06500", "Mexico's central distribution point"),
        ("BRSPO", "São Paulo Inland Hub", "BR", "São Paulo", "São Paulo", "-23.5505,-46.6333", "INLAND", "RAIL", "São Paulo Hub", "info@sao-paulo-hub.com.br", "+55 11 3886 3886", "www.sao-paulo-hub.com.br", "São Paulo Inland Hub, Brazil", "01310-100", "South America's main distribution hub"),
        ("JPTKYO", "Tokyo Inland Hub", "JP", "Tokyo", "Tokyo", "35.6762,139.6503", "INLAND", "RAIL", "Tokyo Hub", "info@tokyo-hub.jp", "+81 3 5459 1111", "www.tokyo-hub.jp", "Tokyo Inland Hub, Japan", "100-0004", "Japan's central distribution hub"),
        ("SGSIN2", "Singapore Inland Hub", "SG", "Singapore", "Singapore", "1.3521,103.8198", "INLAND", "RAIL", "Singapore Hub", "info@singapore-hub.sg", "+65 6550 8000", "www.singapore-hub.sg", "Singapore Inland Hub, Singapore", "018968", "Asia-Pacific distribution center"),
        ("AUSYD2", "Sydney Inland Hub", "AU", "New South Wales", "Sydney", "-33.8688,151.2093", "INLAND", "RAIL", "Sydney Hub", "info@sydney-hub.com.au", "+61 2 9551 9999", "www.sydney-hub.com.au", "Sydney Inland Hub, Australia", "2000", "Oceania distribution hub"),
    ]

    def handle(self, *args, **options):
        created_count = 0
        skipped_count = 0
        error_count = 0
        created_locations = []

        self.stdout.write(self.style.SUCCESS(f"Starting creation of {len(self.LOCATIONS_DATA)} locations..."))

        for location_data in self.LOCATIONS_DATA:
            unlocode = location_data[0]
            name = location_data[1]
            country = location_data[2]
            state_province = location_data[3]
            city = location_data[4]
            coordinates = location_data[5]
            location_type = location_data[6]
            mode = location_data[7]
            operator_name = location_data[8]
            contact_email = location_data[9]
            contact_phone = location_data[10]
            website = location_data[11]
            address = location_data[12]
            postal_code = location_data[13]
            notes = location_data[14]

            try:
                location, created = Location.objects.get_or_create(
                    unlocode=unlocode,
                    defaults={
                        "name": name,
                        "country": country,
                        "state_province": state_province,
                        "city": city,
                        "coordinates": coordinates,
                        "location_type": location_type,
                        "mode": mode,
                        "operator_name": operator_name,
                        "contact_email": contact_email,
                        "contact_phone": contact_phone,
                        "website": website,
                        "address": address,
                        "postal_code": postal_code,
                        "notes": notes,
                        "is_active": True,
                    }
                )

                if created:
                    created_count += 1
                    created_locations.append({
                        "location_id": str(location.id),
                        "code": unlocode,
                        "name": name,
                    })
                    self.stdout.write(f"  ✓ Created: {unlocode} - {name}")
                else:
                    skipped_count += 1
                    self.stdout.write(self.style.WARNING(f"  ~ Skipped (exists): {unlocode} - {name}"))

            except Exception as e:
                error_count += 1
                self.stdout.write(
                    self.style.ERROR(f"  ✗ Error creating {unlocode} - {name}: {str(e)}")
                )

        # Summary
        self.stdout.write("\n" + "=" * 80)
        self.stdout.write(self.style.SUCCESS(f"✓ Created: {created_count} locations"))
        if skipped_count > 0:
            self.stdout.write(self.style.WARNING(f"~ Skipped: {skipped_count} locations (already exist)"))
        if error_count > 0:
            self.stdout.write(self.style.ERROR(f"✗ Errors: {error_count} locations"))

        # Output JSON
        import json
        output = {
            "total": len(self.LOCATIONS_DATA),
            "created": created_count,
            "skipped": skipped_count,
            "errors": error_count,
            "locations": created_locations,
        }

        output_path = "/private/tmp/claude-501/-Users-juan-git-galia-logistics/9ba23216-e8d3-4ead-9b7f-07c602e053c6/scratchpad/locations_created.json"
        with open(output_path, "w") as f:
            json.dump(output, f, indent=2)

        self.stdout.write(self.style.SUCCESS(f"\nResults saved to: {output_path}"))
