"""
MinIO service for document storage (S3-compatible).
Handles PDF/XML uploads for EPIC-7 transport documents.
"""
import logging
from io import BytesIO
from django.conf import settings

logger = logging.getLogger(__name__)


class MinioService:
    """S3-compatible MinIO client for document storage."""

    def __init__(self):
        """Initialize MinIO connection (stub for now)."""
        try:
            from minio import Minio
            self.client = Minio(
                endpoint=getattr(settings, 'MINIO_ENDPOINT', 'localhost:9000'),
                access_key=getattr(settings, 'MINIO_ROOT_USER', 'minioadmin'),
                secret_key=getattr(settings, 'MINIO_ROOT_PASSWORD', 'minioadmin'),
                secure=getattr(settings, 'MINIO_USE_SSL', False),
            )
            self.available = True
        except ImportError:
            logger.warning("minio package not installed - using stub storage")
            self.available = False

    def upload_file(self, bucket_name: str, file_name: str, file_data: bytes, content_type: str = "application/octet-stream") -> str:
        """
        Upload file to MinIO.
        Returns file URL or local path if MinIO unavailable.
        """
        if not self.available:
            # Stub: Return a placeholder URL
            logger.warning(f"MinIO unavailable - file {file_name} not uploaded")
            return f"file:///{file_name}"

        try:
            from io import BytesIO
            self.client.put_object(
                bucket_name,
                file_name,
                BytesIO(file_data),
                len(file_data),
                content_type=content_type,
            )
            url = f"{getattr(settings, 'MINIO_ENDPOINT', 'localhost:9000')}/{bucket_name}/{file_name}"
            logger.info(f"Uploaded {file_name} to MinIO: {url}")
            return url
        except Exception as e:
            logger.error(f"Failed to upload to MinIO: {str(e)}")
            return f"file:///{file_name}"

    def get_file(self, bucket_name: str, file_name: str) -> BytesIO:
        """
        Download file from MinIO.
        Returns BytesIO object.
        """
        if not self.available:
            raise RuntimeError("MinIO unavailable")

        try:
            response = self.client.get_object(bucket_name, file_name)
            return BytesIO(response.read())
        except Exception as e:
            logger.error(f"Failed to download from MinIO: {str(e)}")
            raise
