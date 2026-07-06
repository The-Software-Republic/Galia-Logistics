"""
T3.3: Pricing Calculator Service

Calculates shipment quotes based on:
- Tariff matrix rates (origin→destination zones)
- Customer-specific discounts (T3.4)
- Applicable charge concepts (T3.2)
- Surcharges and adjustments
"""
from decimal import Decimal
from django.db.models import Q
from datetime import date
from .models import (
    TariffMatrix, TariffMatrixLine, TariffDiscount, ChargeConcept
)


class PricingCalculator:
    def __init__(self, booking):
        self.booking = booking
        self.origin_zone = booking.origin_location.zone if booking.origin_location else None
        self.dest_zone = booking.destination_location.zone if booking.destination_location else None
        self.party = booking.shipper if hasattr(booking, 'shipper') else booking.party if hasattr(booking, 'party') else None
        self.quote_items = []
        self.total = Decimal('0.00')

    def calculate_quote(self):
        """Generate complete quote with base rate, charges, and discounts."""
        if not self.origin_zone or not self.dest_zone:
            raise ValueError("Booking must have origin and destination zones")

        # 1. Get base tariff rate
        base_rate = self._get_base_rate()

        # 2. Apply customer discount if applicable
        discount_pct = self._get_customer_discount()

        # 3. Calculate base freight
        discounted_rate = base_rate * (Decimal('100') - discount_pct) / Decimal('100')
        self.quote_items.append({
            'concept': 'Base Freight',
            'amount': discounted_rate,
            'type': 'FREIGHT',
        })
        self.total = discounted_rate

        # 4. Add applicable charges
        self._add_standard_charges()

        return {
            'items': self.quote_items,
            'total': self.total,
            'currency': 'USD',
            'discount_pct': float(discount_pct),
        }

    def _get_base_rate(self):
        """Retrieve applicable tariff rate from matrix."""
        today = date.today()
        matrix = TariffMatrix.objects.filter(
            Q(valid_from__lte=today) & Q(Q(valid_to__isnull=True) | Q(valid_to__gte=today)),
            is_active=True
        ).order_by('-valid_from').first()

        if not matrix:
            raise ValueError("No active tariff matrix found")

        try:
            line = TariffMatrixLine.objects.get(
                matrix=matrix,
                origin_zone=self.origin_zone,
                dest_zone=self.dest_zone,
            )
            return Decimal(str(line.base_rate))
        except TariffMatrixLine.DoesNotExist:
            raise ValueError(f"No rate found for {self.origin_zone.code}→{self.dest_zone.code}")

    def _get_customer_discount(self):
        """Check if party has negotiated discount."""
        if not self.party:
            return Decimal('0.00')

        today = date.today()
        discount = TariffDiscount.objects.filter(
            Q(party=self.party) & Q(valid_from__lte=today) &
            (Q(valid_to__isnull=True) | Q(valid_to__gte=today))
        ).order_by('-valid_from').first()

        return Decimal(str(discount.discount_pct)) if discount else Decimal('0.00')

    def _add_standard_charges(self):
        """Add applicable charges (documentation, handling, etc.)."""
        concepts = ChargeConcept.objects.filter(
            type__in=['DOCUMENTATION', 'HANDLING'],
            is_active=True,
            default_amount__isnull=False
        )

        for concept in concepts:
            self.quote_items.append({
                'concept': concept.name,
                'amount': Decimal(str(concept.default_amount)),
                'type': concept.type,
            })
            self.total += Decimal(str(concept.default_amount))
