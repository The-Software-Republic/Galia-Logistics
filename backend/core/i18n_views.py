"""
EPIC-11: i18n (Internationalization) - REST API endpoints for language management
"""
import logging
from django.conf import settings
from django.utils import translation
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .i18n_strings import ALL_STRINGS

logger = logging.getLogger(__name__)

SUPPORTED_LANGUAGES = {
    'es': 'Español',
    'en': 'English',
}


class I18nViewSet(viewsets.ViewSet):
    """ViewSet for internationalization operations."""
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get'])
    def supported_languages(self, request):
        """Get list of supported languages."""
        return Response({
            'languages': [
                {'code': code, 'name': name}
                for code, name in SUPPORTED_LANGUAGES.items()
            ],
            'default': settings.LANGUAGE_CODE[:2],
        })

    @action(detail=False, methods=['get'])
    def current_language(self, request):
        """Get current user's language preference."""
        current = translation.get_language()
        lang_code = current.split('-')[0] if current else 'es'

        return Response({
            'current': lang_code,
            'full_code': current,
            'name': SUPPORTED_LANGUAGES.get(lang_code, 'Unknown'),
        })

    @action(detail=False, methods=['post'])
    def set_language(self, request):
        """Set user's preferred language."""
        lang = request.data.get('language', 'es')

        if lang not in SUPPORTED_LANGUAGES:
            return Response(
                {'error': f'Unsupported language: {lang}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            # Update user preference
            request.user.preferred_language = lang
            request.user.save(update_fields=['preferred_language'])

            # Activate language for current request
            translation.activate(lang)

            logger.info(f"User {request.user.username} switched to {lang}")

            return Response({
                'message': f'Language changed to {SUPPORTED_LANGUAGES[lang]}',
                'language': lang,
            })
        except Exception as exc:
            logger.error(f"Error setting language: {exc}")
            return Response(
                {'error': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'])
    def translations(self, request):
        """
        Get all translation strings for the current language.
        Frontend uses this to display translated UI.
        """
        current_language = translation.get_language()
        lang_code = current_language.split('-')[0] if current_language else 'es'

        # Convert lazy translation objects to strings
        translations_dict = {}
        for key, value in ALL_STRINGS.items():
            # Force evaluation of lazy translation
            translations_dict[key] = str(value)

        return Response({
            'language': lang_code,
            'translations': translations_dict,
        })

    @action(detail=False, methods=['get'])
    def translation_keys(self, request):
        """Get all available translation keys (for debugging/tooling)."""
        return Response({
            'keys': list(ALL_STRINGS.keys()),
            'count': len(ALL_STRINGS),
        })

    @action(detail=False, methods=['get'])
    def text_direction(self, request):
        """
        Get text direction (ltr or rtl) for current language.
        Used by frontend for RTL language support.
        """
        current_language = translation.get_language()
        lang_code = current_language.split('-')[0] if current_language else 'es'

        rtl_languages = ['ar', 'he', 'fa', 'ur']
        direction = 'rtl' if lang_code in rtl_languages else 'ltr'

        return Response({
            'language': lang_code,
            'direction': direction,
            'is_rtl': direction == 'rtl',
        })
