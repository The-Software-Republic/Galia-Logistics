"""Management command: Export shipments as videos via Resolve MCP."""
from django.core.management.base import BaseCommand
from core.resolve_integration import ResolveIntegration

class Command(BaseCommand):
    help = "Export NVOCC shipments as tracking videos via DaVinci Resolve"

    def add_arguments(self, parser):
        parser.add_argument("--shipments", type=str, help="Comma-separated shipment IDs")
        parser.add_argument("--output", type=str, default="/tmp/nvocc_videos", help="Output directory")
        parser.add_argument("--finance", type=int, help="Quotation ID for finance summary video")

    def handle(self, *args, **options):
        resolve = ResolveIntegration()
        
        if options["finance"]:
            video = resolve.export_finance_summary_video(options["finance"], options["output"])
            self.stdout.write(self.style.SUCCESS(f"✓ Finance video: {video}"))
        
        if options["shipments"]:
            shipment_ids = [int(x.strip()) for x in options["shipments"].split(",")]
            videos = resolve.batch_export_shipments(shipment_ids, options["output"])
            self.stdout.write(self.style.SUCCESS(f"✓ Generated {len(videos)} shipment videos"))
            for v in videos:
                self.stdout.write(f"  {v}")
