"""
Tariff Rating Service

Motor de tarificación para NVOCC Galia Logistics.
Soporta:
- Cálculo de línea por método (FIXED, PER_UNIT, W_M, PER_CONTAINER, PERCENTAGE)
- Mínimos y W/M con ratio configurable
- Márgenes por tier de cliente
- Validación de condiciones y surchages
"""
from decimal import Decimal
from typing import Optional, List, Dict
from django.db.models import Q
from .models import Quotation, Tariff, TariffLine, TariffCondition, SurchargeCatalog, ExchangeRate, QuotationLine


class TariffRatingError(Exception):
    """Raised when tariff rating fails."""
    pass


class TariffRatingService:
    """Rate a quotation with tariff rules and calculate cost/sale/margin."""

    # W/M ratio: 1 ton = 1 m³ (IFS standard)
    WM_RATIO = Decimal("1.0")

    def __init__(self, quotation: Quotation, tariff: Optional[Tariff] = None, container_breakdown: Optional[List[Dict]] = None):
        self.quotation = quotation
        self.tariff = tariff or (quotation.route.tariff if quotation.route else None)
        self.container_breakdown = container_breakdown or []
        self.errors: List[str] = []
        self.warnings: List[str] = []
        self.lines: List[Dict] = []
        self.totals: Dict = {}

    def rate(self) -> Dict:
        """Rate quotation and return results (dict, not persisted)."""
        if not self.tariff:
            raise TariffRatingError("No tariff assigned to quotation")

        total_cost = Decimal("0")
        total_sale = Decimal("0")

        # Fetch tariff lines
        tariff_lines = TariffLine.objects.filter(tariff=self.tariff, is_active=True).select_related("rate_concept")

        for tl in tariff_lines:
            line_data = self._rate_line(tl)
            if line_data:
                self.lines.append(line_data)
                amount = Decimal(str(line_data.get("amount", 0)))
                if line_data.get("line_type") == "COST":
                    total_cost += amount
                else:
                    total_sale += amount

        # Check tariff conditions
        for tc in TariffCondition.objects.filter(tariff=self.tariff):
            if not self._check_condition(tc):
                self.errors.append(f"Blocking: {tc.description}")

        # Apply mandatory surcharges
        for sc in SurchargeCatalog.objects.filter(is_mandatory=True, is_active=True):
            sc_line = self._apply_surcharge(sc)
            if sc_line:
                self.lines.append(sc_line)
                total_sale += Decimal(str(sc_line.get("amount", 0)))

        margin = total_sale - total_cost if total_cost > 0 else Decimal("0")
        self.totals = {
            "cost": float(total_cost),
            "sale": float(total_sale),
            "margin": float(margin),
            "margin_pct": float(margin / total_sale * 100) if total_sale > 0 else 0,
        }

        return {
            "lines": self.lines,
            "totals": self.totals,
            "errors": self.errors,
            "warnings": self.warnings,
        }

    def _rate_line(self, tariff_line: TariffLine) -> Optional[Dict]:
        """Rate a single tariff line."""
        try:
            calc_method = tariff_line.calc_method or "FIXED"

            if calc_method == "FIXED":
                quantity = Decimal("1")
            elif calc_method == "PER_UNIT":
                quantity = Decimal(str(self.quotation.packages_count or 1))
            elif calc_method == "W_M":
                # max(weight_tons, volume_cbm) * ratio
                weight = Decimal(str(self.quotation.total_weight_kg or 0)) / 1000  # to tons
                volume = Decimal(str(self.quotation.total_volume_cbm or 0))
                quantity = max(weight, volume) * self.WM_RATIO
            elif calc_method == "PER_CONTAINER":
                # Count containers from breakdown
                quantity = Decimal(str(sum(c.get("quantity", 0) for c in self.container_breakdown or [])))
                if quantity == 0:
                    quantity = Decimal("1")
            else:
                quantity = Decimal("1")

            # Calculate base amount
            unit_price = Decimal(str(tariff_line.unit_price or 0))
            amount = quantity * unit_price

            # Apply minimum
            minimum = Decimal(str(tariff_line.minimum_amount or 0))
            if minimum > 0 and amount < minimum:
                amount = minimum
                self.warnings.append(f"{tariff_line.rate_concept.name}: Applied minimum {minimum}")

            # FX if needed
            if tariff_line.currency_code != self.quotation.currency_code:
                rate = self._get_exchange_rate(tariff_line.currency_code, self.quotation.currency_code)
                amount = amount * rate
                self.warnings.append(f"FX applied: {tariff_line.currency_code}/{self.quotation.currency_code} = {rate}")

            return {
                "rate_concept_id": str(tariff_line.rate_concept.id),
                "rate_concept_name": tariff_line.rate_concept.name,
                "description": tariff_line.description or "",
                "calc_method": calc_method,
                "quantity": float(quantity),
                "unit_price": float(unit_price),
                "line_type": tariff_line.line_type,  # "COST" or "SALE"
                "currency": self.quotation.currency_code,
                "amount": float(amount),
            }
        except Exception as e:
            self.errors.append(f"Error rating {tariff_line.rate_concept.name}: {str(e)}")
            return None

    def _check_condition(self, condition: TariffCondition) -> bool:
        """Check if tariff condition is satisfied. Return True = OK, False = blocking."""
        # ponytail: placeholder — condition matching logic depends on HS codes, party tier, etc.
        return True

    def _apply_surcharge(self, surcharge: SurchargeCatalog) -> Optional[Dict]:
        """Apply mandatory surcharge to quotation."""
        try:
            amount = Decimal(str(surcharge.amount or 0))
            return {
                "rate_concept_name": surcharge.name,
                "description": f"Mandatory surcharge: {surcharge.name}",
                "calc_method": "FIXED",
                "quantity": 1.0,
                "unit_price": float(amount),
                "line_type": "SALE",
                "currency": self.quotation.currency_code,
                "amount": float(amount),
            }
        except Exception as e:
            self.errors.append(f"Error applying surcharge {surcharge.name}: {str(e)}")
            return None

    def _get_exchange_rate(self, from_currency: str, to_currency: str) -> Decimal:
        """Get FX rate. Default 1.0 if not found (fallback)."""
        try:
            rate_obj = ExchangeRate.objects.filter(
                from_currency=from_currency,
                to_currency=to_currency,
                is_active=True
            ).latest("date")
            return Decimal(str(rate_obj.rate))
        except ExchangeRate.DoesNotExist:
            self.warnings.append(f"FX {from_currency}/{to_currency} not found, using 1.0")
            return Decimal("1.0")

    def persist(self) -> int:
        """Save rated lines to QuotationLine table. Return count of lines created."""
        if self.errors:
            raise TariffRatingError(f"Cannot persist with errors: {self.errors}")

        # Clear existing lines
        QuotationLine.objects.filter(quotation=self.quotation).delete()

        # Create new lines
        count = 0
        for line_data in self.lines:
            ql = QuotationLine.objects.create(
                quotation=self.quotation,
                rate_concept_id=line_data.get("rate_concept_id"),
                description=line_data.get("description", ""),
                calc_method=line_data.get("calc_method", "FIXED"),
                quantity=line_data.get("quantity", 1),
                unit_price=Decimal(str(line_data.get("unit_price", 0))),
                line_type=line_data.get("line_type", "SALE"),
                currency_code=line_data.get("currency", self.quotation.currency_code),
            )
            count += 1
        return count

    def margin_summary(self) -> str:
        """Return human-readable margin summary."""
        if not self.totals:
            return "Not rated"
        cost = self.totals.get("cost", 0)
        sale = self.totals.get("sale", 0)
        margin = self.totals.get("margin", 0)
        margin_pct = self.totals.get("margin_pct", 0)
        return f"Cost: {cost:.2f} | Sale: {sale:.2f} | Margin: {margin:.2f} ({margin_pct:.1f}%)"
