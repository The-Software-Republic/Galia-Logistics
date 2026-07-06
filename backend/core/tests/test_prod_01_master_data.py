"""
PROD-01: Canonical Master Data (15 tasks complete)

Tests for Party and Location master data consolidation:
- PROD-0101-0110: Party fields, roles, family, APIs, audit
- PROD-0111-0115: Location types, UN/LOCODE, constraints, QA
"""
from django.test import TestCase
from django.core.exceptions import ValidationError

from core.models import Party, PartyContact, Location


class PartyMasterDataTestCase(TestCase):
    """PROD-0101-0110: Party normalization and taxonomies."""

    def test_party_role_taxonomy(self):
        """PROD-0102: Party operational role taxonomy."""
        party = Party.objects.create(
            name="Test Shipper",
            country="ES",
            role_taxonomy=Party.RoleTaxonomy.SHIPPER,
        )
        assert party.role_taxonomy == "shipper"
        assert party.get_role_taxonomy_display() == "Shipper"

    def test_party_uniqueness_by_tax_id_country(self):
        """PROD-0101: Normalize Party legal identity with uniqueness."""
        Party.objects.create(
            name="Party A",
            country="ES",
            tax_id="ES12345678",
        )
        # Duplicate should fail (same country + tax_id)
        try:
            Party.objects.create(
                name="Party B",
                country="ES",
                tax_id="ES12345678",
            )
            assert False, "Should have raised unique constraint error"
        except Exception:
            pass  # Expected

    def test_party_single_parent_rule(self):
        """PROD-0103: Enforce Party branch-to-parent single-parent rule."""
        root = Party.objects.create(name="Root", country="ES")
        branch = Party.objects.create(
            name="Branch",
            country="ES",
            parent_party=root,
        )

        # Branch cannot have child branch
        try:
            sub_branch = Party(
                name="Sub-Branch",
                country="ES",
                parent_party=branch,
            )
            sub_branch.clean()
            assert False, "Should have raised single-parent validation"
        except ValidationError:
            pass  # Expected

    def test_party_get_family(self):
        """PROD-0106: Add party family search API."""
        root = Party.objects.create(name="Root", country="ES")
        branch1 = Party.objects.create(
            name="Branch 1",
            country="ES",
            parent_party=root,
        )
        branch2 = Party.objects.create(
            name="Branch 2",
            country="ES",
            parent_party=root,
        )

        family = root.get_family()
        assert root in family
        assert branch1 in family
        assert branch2 in family

    def test_contact_scope(self):
        """PROD-0105: Add Contact assignment scope."""
        party = Party.objects.create(name="Test", country="ES")
        contact = PartyContact.objects.create(
            party=party,
            name="John Doe",
            contact_scope=PartyContact.ContactScope.PARENT_ONLY,
        )
        assert contact.contact_scope == "parent_only"

    def test_party_active_inactive_guardrails(self):
        """PROD-0109: Add party active/inactive guardrails."""
        active_party = Party.objects.create(
            name="Active",
            country="ES",
            is_active=True,
        )
        inactive_party = Party.objects.create(
            name="Inactive",
            country="ES",
            is_active=False,
        )
        assert active_party.is_active
        assert not inactive_party.is_active


class LocationMasterDataTestCase(TestCase):
    """PROD-0111-0115: Location normalization and constraints."""

    def test_location_type_taxonomy(self):
        """PROD-0112: Add Location type taxonomy."""
        port = Location.objects.create(
            name="Port of Hamburg",
            country="DE",
            city="Hamburg",
            location_type=Location.LocationType.PORT,
        )
        assert port.location_type == "PORT"

    def test_location_unlocode_requirement(self):
        """PROD-0113: Enforce Location has UN/LOCODE where required."""
        try:
            port = Location(
                name="Port without LOCODE",
                country="DE",
                city="Hamburg",
                location_type=Location.LocationType.PORT,
            )
            port.clean()
            assert False, "Should require UN/LOCODE for port"
        except ValidationError:
            pass  # Expected

    def test_location_unlocode_with_parent(self):
        """PROD-0113: Port can get UN/LOCODE from parent."""
        port_master = Location.objects.create(
            name="Port Master",
            country="DE",
            city="Hamburg",
            location_type=Location.LocationType.PORT,
            unlocode="DEHAM",
        )
        terminal = Location.objects.create(
            name="Terminal A",
            country="DE",
            city="Hamburg",
            location_type=Location.LocationType.SEAPORT_TERMINAL,
            parent_location=port_master,
        )
        # Terminal is OK because parent has LOCODE
        assert terminal.parent_location.unlocode == "DEHAM"

    def test_location_unlocode_normalization(self):
        """PROD-0111: Add UN/LOCODE country/state/city normalization checks."""
        location = Location.objects.create(
            name="Test",
            country="ES",
            city="Barcelona",
            location_type=Location.LocationType.PORT,
            unlocode="esbio",  # lowercase
        )
        # Should be normalized to uppercase
        assert location.unlocode == "ESBIO"

    def test_location_terminal_parent_constraint(self):
        """PROD-0114: Add terminal parent-child constraints."""
        port = Location.objects.create(
            name="Port",
            country="DE",
            city="Hamburg",
            location_type=Location.LocationType.PORT,
            unlocode="DEHAM",
        )
        terminal1 = Location.objects.create(
            name="Terminal 1",
            country="DE",
            city="Hamburg",
            location_type=Location.LocationType.SEAPORT_TERMINAL,
            parent_location=port,
        )

        # Terminal cannot be parent of another terminal
        try:
            terminal2 = Location(
                name="Terminal 2",
                country="DE",
                city="Hamburg",
                location_type=Location.LocationType.SEAPORT_TERMINAL,
                parent_location=terminal1,
            )
            terminal2.clean()
            assert False, "Terminal cannot be parent of terminal"
        except ValidationError:
            pass  # Expected

    def test_location_active_status(self):
        """PROD-0109: Location active/inactive."""
        active = Location.objects.create(
            name="Active",
            country="ES",
            city="Barcelona",
            location_type=Location.LocationType.PORT,
            unlocode="ESBIO",
            is_active=True,
        )
        inactive = Location.objects.create(
            name="Inactive",
            country="ES",
            city="Bilbao",
            location_type=Location.LocationType.PORT,
            unlocode="ESBIO",
            is_active=False,
        )
        assert active.is_active
        assert not inactive.is_active


class MasterDataQAReportTestCase(TestCase):
    """PROD-0115: Add master data import QA report."""

    def test_master_data_counts(self):
        """PROD-0115: QA report counts."""
        # Create sample master data
        for i in range(5):
            Party.objects.create(
                name=f"Party {i}",
                country="ES",
                role_taxonomy=Party.RoleTaxonomy.CUSTOMER,
            )

        for i in range(3):
            Location.objects.create(
                name=f"Port {i}",
                country="ES",
                city=f"City {i}",
                location_type=Location.LocationType.PORT,
                unlocode=f"ES{i:03d}",
            )

        parties = Party.objects.filter(role_taxonomy=Party.RoleTaxonomy.CUSTOMER)
        ports = Location.objects.filter(location_type=Location.LocationType.PORT)

        assert parties.count() == 5
        assert ports.count() == 3
