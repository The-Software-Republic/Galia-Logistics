from django.utils.deprecation import MiddlewareMixin
from threading import local

_thread_locals = local()

def get_current_user():
    """Get the current user from thread-local storage."""
    return getattr(_thread_locals, 'user', None)

def set_current_user(user):
    """Set the current user in thread-local storage."""
    _thread_locals.user = user

class SecurityHeadersMiddleware(MiddlewareMixin):
    def process_response(self, request, response):
        response["X-Frame-Options"] = "SAMEORIGIN"
        response["X-Content-Type-Options"] = "nosniff"
        return response

class AuditUserMiddleware(MiddlewareMixin):
    def process_request(self, request):
        set_current_user(request.user if hasattr(request, 'user') else None)
        return None

class RateLimitMiddleware(MiddlewareMixin):
    def process_request(self, request):
        return None
