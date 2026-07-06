from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from core.models import User
from core.permissions import IsCommercial, IsDocumentation, IsOperations, IsReadOnly


class RolePermissionTest(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()

    def _request(self, method="get"):
        return getattr(self.factory, method)("/api/test/")

    def test_commercial_accepts_commercial_and_admin(self):
        commercial = User.objects.create_user(username="commercial", password="secret", role=User.Role.COMMERCIAL)
        admin = User.objects.create_user(username="admin", password="secret", role=User.Role.ADMIN)
        perm = IsCommercial()
        commercial_request = self._request()
        admin_request = self._request()
        force_authenticate(commercial_request, user=commercial)
        force_authenticate(admin_request, user=admin)
        self.assertTrue(perm.has_permission(commercial_request, None))
        self.assertTrue(perm.has_permission(admin_request, None))

    def test_operations_and_documentation_roles(self):
        ops = User.objects.create_user(username="ops", password="secret", role=User.Role.OPERATIONS)
        doc = User.objects.create_user(username="doc", password="secret", role=User.Role.DOCUMENTATION)
        self.assertTrue(IsOperations().has_permission(self._request(), None) is False)
        ops_request = self._request()
        doc_request = self._request()
        force_authenticate(ops_request, user=ops)
        force_authenticate(doc_request, user=doc)
        self.assertTrue(IsOperations().has_permission(ops_request, None))
        self.assertTrue(IsDocumentation().has_permission(doc_request, None))

    def test_read_only_allows_get_and_blocks_post(self):
        reader = User.objects.create_user(username="reader", password="secret", role=User.Role.READ_ONLY)
        get_request = self._request("get")
        post_request = self._request("post")
        force_authenticate(get_request, user=reader)
        force_authenticate(post_request, user=reader)
        self.assertTrue(IsReadOnly().has_permission(get_request, None))
        self.assertFalse(IsReadOnly().has_permission(post_request, None))
