"""
Django management command to create 8 multimodal routes for demo purposes.

Routes created:
- ES-CHINA-LCL: Valencia→Shanghai (Multimodal LCL)
- ES-ROTTERDAM: Barcelona→Rotterdam (SEA FCL)
- ES-AMERICAS: Cádiz→Miami (SEA FCL)
- ES-CABOTAGE: Barcelona→Bilbao (Cabotage ferry)
- ES-AIR-TOKYO: Madrid→Tokyo (AIR cargo)
- ES-RAIL-PARIS: Madrid→Paris (RAIL container)
- ES-ROTTERDAM-IMPORT: Rotterdam→Valencia (SEA FCL import)
- ES-CHINA-FCL: Barcelona→Shanghai (Multimodal FCL)

Usage:
    python manage.py create_demo_multimodal_routes
"""

from django.core.management.base import BaseCommand
from django.db import IntegrityError
from core.models import Route, Location, Party
import json


class Command(BaseCommand):
    help = "Create 8 multimodal demo routes with carriers"

    def add_arguments(self, parser):
        parser.add_argument(
            '--output',
            type=str,
            default='routes_output.json',
            help='Output file for route creation summary (JSON)',
        )

    def _ensure_location(self, unlocode, name, location_type, country):
        """Get or create a location."""
        loc, created = Location.objects.get_or_create(
            unlocode=unlocode,
            location_type=location_type,
            defaults={
                'name': name,
                'country': country,
            }
        )
        return loc

    def _ensure_party(self, name, country, roles, city=None, website=None):
        """Get or create a party (carrier/forwarder)."""
        party, created = Party.objects.get_or_create(
            name=name,
            defaults={
                'country': country,
                'city': city or name.split()[0],
                'entity_type': 'CARRIER',
                'website': website or f'https://www.{name.lower().replace(" ", "")}.com',
            }
        )
        return party

    def handle(self, *args, **options):
        self.stdout.write(self.style.SUCCESS("\n" + "="*80))
        self.stdout.write(self.style.SUCCESS("Creating 8 Multimodal Demo Routes"))
        self.stdout.write(self.style.SUCCESS("="*80))

        # Create locations
        self.stdout.write(self.style.WARNING("\n[1/3] Creating locations..."))
        locations = {
            'ESVLC': self._ensure_location('ESVLC', 'Valencia', 'PORT', 'ES'),
            'ESBIO': self._ensure_location('ESBIO', 'Bilbao', 'PORT', 'ES'),
            'ESBCN': self._ensure_location('ESBCN', 'Barcelona', 'PORT', 'ES'),
            'ESCAD': self._ensure_location('ESCAD', 'Cádiz', 'PORT', 'ES'),
            'LEMAD': self._ensure_location('LEMAD', 'Madrid', 'AIRPORT', 'ES'),
            'CNSHA': self._ensure_location('CNSHA', 'Shanghai', 'PORT', 'CN'),
            'NLRTM': self._ensure_location('NLRTM', 'Rotterdam', 'PORT', 'NL'),
            'USMIA': self._ensure_location('USMIA', 'Miami', 'PORT', 'US'),
            'USHOU': self._ensure_location('USHOU', 'Houston', 'PORT', 'US'),
            'JPTYO': self._ensure_location('JPTYO', 'Tokyo', 'AIRPORT', 'JP'),
            'FRPAR': self._ensure_location('FRPAR', 'Paris', 'RAIL_TERMINAL', 'FR'),
        }
        self.stdout.write(self.style.SUCCESS(f"✓ {len(locations)} locations ready"))

        # Create carriers
        self.stdout.write(self.style.WARNING("\n[2/3] Creating carriers..."))
        carriers = {
            'Maersk': self._ensure_party(
                'Maersk', 'DK', ('ocean_carrier',), 'Copenhagen', 'https://www.maersk.com'
            ),
            'MSC': self._ensure_party(
                'Mediterranean Shipping Company (MSC)', 'CH', ('ocean_carrier',),
                'Geneva', 'https://www.msc.com'
            ),
            'CMA CGM': self._ensure_party(
                'CMA CGM', 'FR', ('ocean_carrier',), 'Marseille', 'https://www.cma-cgm.com'
            ),
            'Emirates': self._ensure_party(
                'Emirates SkyCargo', 'AE', ('air_cargo_carrier',), 'Dubai',
                'https://www.skycargo.com'
            ),
            'DB Cargo': self._ensure_party(
                'DB Cargo', 'DE', ('rail_operator',), 'Mainz', 'https://www.dbcargo.com'
            ),
            'Sinotrans': self._ensure_party(
                'Sinotrans Limited', 'CN', ('freight_forwarder',), 'Beijing',
                'https://en.sinotrans.com'
            ),
            'Expeditors': self._ensure_party(
                'Expeditors International', 'US', ('freight_forwarder',), 'Seattle',
                'https://www.expeditors.com'
            ),
        }
        self.stdout.write(self.style.SUCCESS(f"✓ {len(carriers)} carriers ready"))

        # Define routes
        routes_config = [
            {
                'name': 'ES-CHINA-LCL',
                'origin_location': locations['ESVLC'],
                'destination_location': locations['CNSHA'],
                'mode': 'MULTIMODAL',
                'operation_direction': 'EXPORT',
                'transport': 'LCL',
                'service_scope': 'PORT_PORT',
                'preferred_correspondent': carriers['Sinotrans'],
                'notes': 'Valencia to Shanghai LCL consolidation route with FCL+LCL options',
            },
            {
                'name': 'ES-ROTTERDAM',
                'origin_location': locations['ESBCN'],
                'destination_location': locations['NLRTM'],
                'mode': 'SEA',
                'operation_direction': 'EXPORT',
                'transport': 'FCL',
                'service_scope': 'PORT_PORT',
                'preferred_correspondent': carriers['MSC'],
                'notes': 'Barcelona to Rotterdam FCL feeder service to northern Europe',
            },
            {
                'name': 'ES-AMERICAS',
                'origin_location': locations['ESCAD'],
                'destination_location': locations['USMIA'],
                'mode': 'SEA',
                'operation_direction': 'EXPORT',
                'transport': 'FCL',
                'service_scope': 'PORT_PORT',
                'preferred_correspondent': carriers['Expeditors'],
                'notes': 'Cádiz to Miami/Houston transatlantic route',
            },
            {
                'name': 'ES-CABOTAGE',
                'origin_location': locations['ESBCN'],
                'destination_location': locations['ESBIO'],
                'mode': 'CABOTAGE',
                'operation_direction': 'EXPORT',
                'transport': 'CABOTAGE_FERRY',
                'service_scope': 'PORT_PORT',
                'preferred_correspondent': None,
                'notes': 'Barcelona→Valencia→Bilbao short-sea cabotage network',
            },
            {
                'name': 'ES-AIR-TOKYO',
                'origin_location': locations['LEMAD'],
                'destination_location': locations['JPTYO'],
                'mode': 'AIR',
                'operation_direction': 'EXPORT',
                'transport': 'AIR_CARGO',
                'service_scope': 'DOOR_DOOR',
                'preferred_correspondent': carriers['Emirates'],
                'notes': 'Madrid to Tokyo air cargo express service',
            },
            {
                'name': 'ES-RAIL-PARIS',
                'origin_location': locations['LEMAD'],
                'destination_location': locations['FRPAR'],
                'mode': 'RAIL',
                'operation_direction': 'EXPORT',
                'transport': 'RAIL_CONTAINER',
                'service_scope': 'DOOR_DOOR',
                'preferred_correspondent': carriers['DB Cargo'],
                'notes': 'Madrid to Paris rail container service via European rail network',
            },
            {
                'name': 'ES-ROTTERDAM-IMPORT',
                'origin_location': locations['NLRTM'],
                'destination_location': locations['ESVLC'],
                'mode': 'SEA',
                'operation_direction': 'IMPORT',
                'transport': 'FCL',
                'service_scope': 'PORT_PORT',
                'preferred_correspondent': carriers['Maersk'],
                'notes': 'Rotterdam to Valencia return import route',
            },
            {
                'name': 'ES-CHINA-FCL',
                'origin_location': locations['ESBCN'],
                'destination_location': locations['CNSHA'],
                'mode': 'MULTIMODAL',
                'operation_direction': 'EXPORT',
                'transport': 'FCL',
                'service_scope': 'PORT_PORT',
                'preferred_correspondent': carriers['CMA CGM'],
                'notes': 'Barcelona to Shanghai FCL mainline service with consolidation options',
            },
        ]

        # Create routes
        self.stdout.write(self.style.WARNING("\n[3/3] Creating routes..."))
        created_routes = []
        route_names = {}  # Map route id to name for later reference
        for route_config in routes_config:
            try:
                # Extract name before creating route (Route model doesn't have name field)
                route_name = route_config.pop('name')
                # Prepend name to notes
                if route_config['notes']:
                    route_config['notes'] = f"{route_name}: {route_config['notes']}"
                else:
                    route_config['notes'] = route_name

                route = Route.objects.create(**route_config)
                route_names[str(route.id)] = route_name
                created_routes.append(route)
                self.stdout.write(
                    self.style.SUCCESS(f"  ✓ {route_name} ({route.id})")
                )
            except IntegrityError as e:
                self.stdout.write(
                    self.style.ERROR(f"  ✗ {route_config.get('name', 'Unknown')}: {e}")
                )
            except Exception as e:
                self.stdout.write(
                    self.style.ERROR(f"  ✗ {route_config.get('name', 'Unknown')}: {e}")
                )

        # Generate summary
        self.stdout.write(self.style.SUCCESS(f"\n{len(created_routes)}/8 routes created"))

        # Prepare output
        output_data = {
            'routes_created': len(created_routes),
            'total_routes': len(routes_config),
            'routes': []
        }

        for route in created_routes:
            route_name = route_names.get(str(route.id), 'Unknown')
            output_data['routes'].append({
                'route_id': str(route.id),
                'name': route_name,
                'mode': route.mode,
                'origin': f"{route.origin_location.unlocode} - {route.origin_location.name}",
                'destination': f"{route.destination_location.unlocode} - {route.destination_location.name}",
                'transport': route.transport,
                'carrier': route.preferred_correspondent.name if route.preferred_correspondent else 'N/A',
                'direction': route.operation_direction,
                'is_active': route.is_active,
                'notes': route.notes,
            })

        # Write to output file
        try:
            with open(options['output'], 'w') as f:
                json.dump(output_data, f, indent=2)
            self.stdout.write(self.style.SUCCESS(f"\n✓ Output written to {options['output']}"))
        except Exception as e:
            self.stdout.write(self.style.ERROR(f"Error writing output: {e}"))

        # Print tabular summary
        self.stdout.write(self.style.SUCCESS("\n" + "="*105))
        self.stdout.write(self.style.SUCCESS("TABULAR SUMMARY"))
        self.stdout.write(self.style.SUCCESS("="*105))
        self.stdout.write(
            f"{'#':<3} {'Route Name':<20} {'Mode':<12} {'Origin':<20} {'Destination':<20} {'Carrier':<25}"
        )
        self.stdout.write("-" * 105)

        for idx, route in enumerate(created_routes, 1):
            route_name = route_names.get(str(route.id), 'Unknown')
            self.stdout.write(
                f"{idx:<3} "
                f"{route_name:<20} "
                f"{route.mode:<12} "
                f"{route.origin_location.name:<20} "
                f"{route.destination_location.name:<20} "
                f"{(route.preferred_correspondent.name if route.preferred_correspondent else 'N/A'):<25}"
            )

        self.stdout.write(self.style.SUCCESS("="*105 + "\n"))
