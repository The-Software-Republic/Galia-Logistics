"""
EPIC-11: i18n (Internationalization) - Middleware for language detection
Detects user language preferences and applies translations.
"""
import logging
from django.utils import translation
from django.conf import settings

logger = logging.getLogger(__name__)

SUPPORTED_LANGUAGES = ['es', 'en']


class I18nMiddleware:
    """
    Middleware to detect and set the user's preferred language.
    Priority: User preference > Browser header > Default language
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # 1. Check user preference from database if authenticated
        if request.user and request.user.is_authenticated:
            lang = getattr(request.user, 'preferred_language', None)
            if lang and lang in SUPPORTED_LANGUAGES:
                translation.activate(lang)
                request.LANGUAGE_CODE = lang
                logger.debug(f"User {request.user.username} language: {lang}")
            else:
                # Use default
                translation.activate(settings.LANGUAGE_CODE)
        else:
            # 2. Check Accept-Language header
            accept_language = request.META.get('HTTP_ACCEPT_LANGUAGE', '')
            lang = self._parse_accept_language(accept_language)
            if lang in SUPPORTED_LANGUAGES:
                translation.activate(lang)
                request.LANGUAGE_CODE = lang
            else:
                translation.activate(settings.LANGUAGE_CODE)

        response = self.get_response(request)
        return response

    @staticmethod
    def _parse_accept_language(accept_language):
        """
        Parse Accept-Language header and return supported language.
        Example: "es-ES,es;q=0.9,en;q=0.8"
        """
        if not accept_language:
            return 'es'  # default

        languages = [
            lang.split(';')[0].split('-')[0].lower()
            for lang in accept_language.split(',')
        ]

        for lang in languages:
            if lang in SUPPORTED_LANGUAGES:
                return lang

        return 'es'  # fallback to Spanish


class RTLMiddleware:
    """
    Middleware to detect RTL (Right-to-Left) languages and set appropriate flag.
    Currently only Arabic (ar) supports RTL. Can be extended for other RTL languages.
    """

    RTL_LANGUAGES = ['ar', 'he', 'fa', 'ur']

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        current_language = translation.get_language()
        lang_code = current_language.split('-')[0] if current_language else 'es'

        # Mark request as RTL if needed
        request.is_rtl = lang_code in self.RTL_LANGUAGES
        request.text_direction = 'rtl' if request.is_rtl else 'ltr'

        response = self.get_response(request)

        # Add header to response for client-side RTL detection
        response['X-Text-Direction'] = request.text_direction

        return response
