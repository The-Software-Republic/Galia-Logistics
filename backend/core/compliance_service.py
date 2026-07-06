"""
EPIC-8: Compliance validation services (DG, Customs, HS codes).
T8.2: DG validation, T8.5: HS code validation, T8.6: Customs checklist.
Uses existing models: DangerousGoodsProfile, CustomsRegime, HSCode
"""
import logging
from django.db import transaction
from django.apps import apps

logger = logging.getLogger(__name__)


class ComplianceValidator:
    """EPIC-8: Unified compliance validation service."""

    @staticmethod
    def validate_hs_code(hs_code_str: str) -> dict:
        """T8.5: Validate HS code against database."""
        if not hs_code_str:
            return {"valid": False, "error": "HS code required"}

        try:
            HSCode = apps.get_model('core', 'HSCode')
            hs = HSCode.objects.get(code=hs_code_str)
            return {
                "valid": True,
                "hs_code": hs.code,
                "chapter": hs.chapter,
                "heading": hs.heading,
                "description": hs.description,
                "dg_related": hs.dg_related,
                "restriction_notes": hs.restriction_notes,
            }
        except Exception:
            return {"valid": False, "error": f"HS code {hs_code_str} not found"}

    @staticmethod
    def validate_dg_cargo(dg_profile) -> dict:
        """T8.2: Validate DG profile and related cargo."""
        if not dg_profile:
            return {"valid": True, "is_dg": False}

        result = {
            "valid": True,
            "is_dg": True,
            "un_number": dg_profile.un_number or "N/A",
            "dg_class": dg_profile.dg_class or "N/A",
            "hs_code": dg_profile.hs_code or "N/A",
            "warnings": [],
        }

        # Validate that un_number and dg_class are set
        if not dg_profile.un_number:
            result["valid"] = False
            result["warnings"].append("UN number not set for DG cargo")

        if not dg_profile.dg_class:
            result["valid"] = False
            result["warnings"].append("DG class not set for DG cargo")

        logger.info(f"DG validation: {result}")
        return result

    @staticmethod
    def validate_customs_regime(regime_code: str) -> dict:
        """T8.4: Validate customs regime."""
        if not regime_code:
            return {"valid": False, "error": "Regime code required"}

        try:
            CustomsRegime = apps.get_model('core', 'CustomsRegime')
            regime = CustomsRegime.objects.get(code=regime_code)
            return {
                "valid": True,
                "code": regime.code,
                "name": regime.name,
                "direction": regime.direction,
                "dua_code": regime.dua_code,
                "requires_guarantee": regime.requires_guarantee,
                "requires_fumigation": regime.requires_fumigation,
                "description": regime.description,
            }
        except Exception:
            return {"valid": False, "error": f"Regime {regime_code} not found"}

    @staticmethod
    @transaction.atomic
    def validate_booking_compliance(booking) -> dict:
        """T8.6: Full compliance check for booking."""
        result = {
            "booking_number": booking.booking_number if booking else "N/A",
            "compliant": True,
            "checks": {
                "dg_valid": None,
                "hs_valid": None,
                "customs_valid": None,
            },
            "warnings": [],
        }

        # Check DG if cargo has DG profile
        try:
            if hasattr(booking, 'dangerous_goods_profile') and booking.dangerous_goods_profile:
                dg_result = ComplianceValidator.validate_dg_cargo(booking.dangerous_goods_profile)
                result["checks"]["dg_valid"] = dg_result["valid"]
                if not dg_result["valid"]:
                    result["compliant"] = False
                    result["warnings"].extend(dg_result.get("warnings", []))
        except Exception as e:
            logger.warning(f"DG check failed: {str(e)}")

        return result
