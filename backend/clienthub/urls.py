"""
Galia Logistics URL Configuration.
"""
from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse
# drf_spectacular is disabled in INSTALLED_APPS (see settings.py TODO) pending a schema-generation
# fix; keep these routes commented out in lockstep so urls.py doesn't import a package that isn't
# actually enabled/installed.
# from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("core.urls")),
    path("auth/", include("social_django.urls", namespace="social")),

    # API Documentation
    # path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    # path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    # path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
]
