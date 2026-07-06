"""
PROD-1213: Sample-driven manual QA checklist validation.

Tests to verify QA checklist documentation exists and covers complete flow.
"""
import os
from django.test import TestCase


class QAChecklistTestCase(TestCase):
    """Test QA checklist documentation and completeness."""

    def setUp(self):
        self.project_root = os.path.dirname(
            os.path.dirname(os.path.dirname(
                os.path.dirname(os.path.abspath(__file__))
            ))
        )
        self.docs_root = os.path.join(self.project_root, 'docs', 'nvocc')

    def test_qa_checklist_exists(self):
        """QA checklist document should exist."""
        checklist_path = os.path.join(self.docs_root, 'PROD-1213-QA-CHECKLIST.md')
        assert os.path.exists(checklist_path), f"QA checklist not found at {checklist_path}"

    def test_qa_checklist_covers_complete_flow(self):
        """QA checklist should cover tariff → BL flow."""
        checklist_path = os.path.join(self.docs_root, 'PROD-1213-QA-CHECKLIST.md')

        with open(checklist_path, 'r') as f:
            content = f.read()

        # Check for all main phases
        phases = [
            'Test Environment Setup',
            'Test Data Setup',
            'Phase 1: Quotation',
            'Phase 2: Booking',
            'Phase 3: Warehouse Reception',
            'Phase 4: Shipment',
            'Phase 5: Container Assignment',
            'Phase 6: Transport Documents',
            'Phase 7: Operational Blockers',
            'Phase 8: BL Release',
            'Phase 9: Finance Export',
        ]

        for phase in phases:
            assert phase in content, f"Missing phase: {phase}"

    def test_qa_checklist_covers_master_data(self):
        """QA checklist should include master data setup."""
        checklist_path = os.path.join(self.docs_root, 'PROD-1213-QA-CHECKLIST.md')

        with open(checklist_path, 'r') as f:
            content = f.read()

        master_data = [
            'Create Master Parties',
            'Create Master Locations',
            'Create Route',
            'Create Schedule',
            'Import Tariff',
        ]

        for item in master_data:
            assert item in content, f"Missing master data setup: {item}"

    def test_qa_checklist_includes_validation_steps(self):
        """QA checklist should include validation checkpoints."""
        checklist_path = os.path.join(self.docs_root, 'PROD-1213-QA-CHECKLIST.md')

        with open(checklist_path, 'r') as f:
            content = f.read()

        # Check for validation sections
        assert 'Expected Result' in content, "Missing expected results"
        assert 'Validation' in content, "Missing validation checkpoints"
        assert '[ ]' in content, "Missing checkbox format"

    def test_qa_checklist_covers_blockers(self):
        """QA checklist should include operational blocker validation."""
        checklist_path = os.path.join(self.docs_root, 'PROD-1213-QA-CHECKLIST.md')

        with open(checklist_path, 'r') as f:
            content = f.read()

        assert 'Operational Blockers' in content, "Missing blocker validation"
        assert 'Missing tariff' in content, "Missing tariff blocker"
        assert 'Missing schedule' in content, "Missing schedule blocker"
        assert 'Missing warehouse' in content, "Missing warehouse blocker"
        assert 'Missing HBL' in content, "Missing HBL blocker"

    def test_qa_checklist_covers_audit_trail(self):
        """QA checklist should validate audit trail recording."""
        checklist_path = os.path.join(self.docs_root, 'PROD-1213-QA-CHECKLIST.md')

        with open(checklist_path, 'r') as f:
            content = f.read()

        assert 'Audit Trail Validation' in content, "Missing audit trail validation"
        assert 'CREATE' in content, "Missing CREATE action in audit"
        assert 'UPDATE' in content, "Missing UPDATE action in audit"

    def test_qa_checklist_covers_permissions(self):
        """QA checklist should validate role-based permissions."""
        checklist_path = os.path.join(self.docs_root, 'PROD-1213-QA-CHECKLIST.md')

        with open(checklist_path, 'r') as f:
            content = f.read()

        assert 'Permission-Based Access' in content, "Missing permission validation"
        assert 'Commercial User' in content, "Missing commercial user tests"
        assert 'Operations User' in content, "Missing operations user tests"
        assert 'Documentation User' in content, "Missing documentation user tests"

    def test_qa_checklist_covers_finance_export(self):
        """QA checklist should validate finance export functionality."""
        checklist_path = os.path.join(self.docs_root, 'PROD-1213-QA-CHECKLIST.md')

        with open(checklist_path, 'r') as f:
            content = f.read()

        assert 'Phase 9: Finance Export' in content, "Missing finance export phase"
        assert 'Total Cost' in content, "Missing cost validation"
        assert 'Total Revenue' in content, "Missing revenue validation"
        assert 'Margin' in content, "Missing margin calculation"
        assert 'CSV' in content, "Missing CSV export"
        assert 'JSON' in content, "Missing JSON export"

    def test_qa_checklist_includes_error_scenarios(self):
        """QA checklist should include negative testing scenarios."""
        checklist_path = os.path.join(self.docs_root, 'PROD-1213-QA-CHECKLIST.md')

        with open(checklist_path, 'r') as f:
            content = f.read()

        assert 'Error Scenarios' in content, "Missing error scenario testing"
        assert 'Missing Required Data' in content, "Missing required field validation"
        assert 'Business Rule Violations' in content, "Missing business rule testing"

    def test_qa_checklist_includes_sign_off(self):
        """QA checklist should include sign-off section."""
        checklist_path = os.path.join(self.docs_root, 'PROD-1213-QA-CHECKLIST.md')

        with open(checklist_path, 'r') as f:
            content = f.read()

        assert 'Final Sign-Off' in content, "Missing sign-off section"
        assert 'QA Sign-Off' in content, "Missing QA approval line"

    def test_qa_checklist_has_test_data_values(self):
        """QA checklist should include concrete test data values."""
        checklist_path = os.path.join(self.docs_root, 'PROD-1213-QA-CHECKLIST.md')

        with open(checklist_path, 'r') as f:
            content = f.read()

        # Check for actual test values
        test_values = [
            'Test Shipper Ltd',
            'Test Consignee Inc',
            'Test Freight Forwarder',
            'ESBIO',  # Bilbao port code
            'PKKAR',  # Karachi port code
            'BK2026-001',  # Booking number format
            'SH-2026-0501',  # Shipment number format
            'EXP-2026-0501',  # File number format
        ]

        for value in test_values:
            assert value in content, f"Missing test data value: {value}"

    def test_qa_checklist_includes_data_tables(self):
        """QA checklist should use structured tables for clarity."""
        checklist_path = os.path.join(self.docs_root, 'PROD-1213-QA-CHECKLIST.md')

        with open(checklist_path, 'r') as f:
            content = f.read()

        # Check for markdown table format
        assert '| Field' in content, "Missing table structure"
        assert '|-----' in content or '|-' in content, "Missing table separators"

    def test_qa_checklist_references_related_docs(self):
        """QA checklist should reference related documentation."""
        checklist_path = os.path.join(self.docs_root, 'PROD-1213-QA-CHECKLIST.md')

        with open(checklist_path, 'r') as f:
            content = f.read()

        assert 'Related Documentation' in content, "Missing related docs section"
        assert 'CODEX-HANDOFF' in content, "Missing CODEX reference"
        assert 'CORE-DATA-MODEL' in content, "Missing data model reference"
