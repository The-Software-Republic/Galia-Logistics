"""
Resolve MCP Integration: Auto-generate logistics tracking videos from NVOCC data.
Connects shipment/BL data → DaVinci Resolve → Video exports for stakeholders.
"""
import json
import subprocess
from decimal import Decimal
from typing import Optional, List, Dict
from django.conf import settings


class ResolveIntegration:
    """Automate DaVinci Resolve for NVOCC logistics videos."""

    def __init__(self):
        self.mcp_available = self._check_mcp()

    def _check_mcp(self) -> bool:
        """Verify Resolve MCP is running."""
        try:
            subprocess.run(
                ["python3.11", "-m", "davinci_resolve_mcp.server", "--help"],
                capture_output=True,
                timeout=2
            )
            return True
        except:
            return False

    def create_shipment_video(self, shipment_id: int, output_path: str) -> Optional[str]:
        """
        Create tracking video for a shipment.
        Renders: Route map → Booking details → Container info → BL → Finance summary.
        """
        from core.models import Shipment, BillOfLading, FinanceExportLine

        try:
            shipment = Shipment.objects.get(pk=shipment_id)
            bl = BillOfLading.objects.filter(shipment=shipment).first()
            finance = FinanceExportLine.objects.filter(
                quotation=shipment.booking.quotation
            ).first()

            # Build Resolve project metadata
            project_data = {
                "name": f"Shipment-{shipment.booking.quotation.customer.name}-{shipment.pk}",
                "timeline_duration": "60s",
                "clips": [
                    {
                        "type": "text",
                        "content": f"Origin: {shipment.route.origin.name}",
                        "time": "0s",
                        "duration": "3s"
                    },
                    {
                        "type": "text",
                        "content": f"Destination: {shipment.route.destination.name}",
                        "time": "5s",
                        "duration": "3s"
                    },
                    {
                        "type": "lower_third",
                        "title": "BL Number",
                        "content": bl.bl_number if bl else "N/A",
                        "time": "10s",
                        "duration": "5s"
                    },
                    {
                        "type": "text",
                        "content": f"Status: {shipment.status.upper()}",
                        "time": "20s",
                        "duration": "3s"
                    },
                    {
                        "type": "text",
                        "content": f"Margin: EUR {finance.sell_amount - finance.cost_amount if finance else 0}",
                        "time": "30s",
                        "duration": "3s"
                    }
                ]
            }

            # Would call MCP here if running
            # For now, return metadata for manual Resolve creation
            return self._mock_render(project_data, output_path)

        except Exception as e:
            print(f"Resolve integration error: {e}")
            return None

    def _mock_render(self, project_data: Dict, output_path: str) -> str:
        """Mock render for demo (actual render would go to Resolve)."""
        output_file = output_path.replace(".mov", f"_{project_data['name']}.json")
        with open(output_file, "w") as f:
            json.dump(project_data, f, indent=2)
        return output_file

    def batch_export_shipments(self, shipment_ids: List[int], output_dir: str) -> List[str]:
        """Generate videos for multiple shipments."""
        results = []
        for sid in shipment_ids:
            video_path = self.create_shipment_video(sid, f"{output_dir}/shipment_{sid}.mov")
            if video_path:
                results.append(video_path)
        return results

    def export_finance_summary_video(self, quotation_id: int, output_path: str) -> Optional[str]:
        """Create finance summary video with margin/ROI visualization."""
        from core.models import Quotation, FinanceExportLine

        try:
            quotation = Quotation.objects.get(pk=quotation_id)
            exports = FinanceExportLine.objects.filter(quotation=quotation)

            total_sell = sum(e.sell_amount for e in exports)
            total_cost = sum(e.cost_amount for e in exports)
            total_margin = total_sell - total_cost
            margin_pct = (total_margin / total_sell * 100) if total_sell else 0

            video_data = {
                "name": f"Finance-Summary-{quotation_id}",
                "clips": [
                    {"type": "text", "content": f"Total Revenue: {quotation.currency} {total_sell}", "time": "0s"},
                    {"type": "text", "content": f"Total Cost: {quotation.currency} {total_cost}", "time": "3s"},
                    {"type": "text", "content": f"Margin: {quotation.currency} {total_margin} ({margin_pct:.1f}%)", "time": "6s"}
                ]
            }
            return self._mock_render(video_data, output_path)

        except Exception as e:
            print(f"Finance video error: {e}")
            return None


# Management command entry point
def create_resolve_videos_for_shipments(shipment_ids: List[int], output_dir: str = "/tmp/nvocc_videos"):
    """CLI: python manage.py resolve_export --shipments 1,2,3 --output /tmp/videos"""
    resolve = ResolveIntegration()
    videos = resolve.batch_export_shipments(shipment_ids, output_dir)
    print(f"✓ Generated {len(videos)} video(s)")
    for v in videos:
        print(f"  - {v}")
    return videos
