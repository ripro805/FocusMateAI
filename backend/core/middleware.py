import time
import uuid
import json
import logging
import hashlib
from django.conf import settings

logger = logging.getLogger('focusmate.access')


class RequestIDAndLoggingMiddleware:
    """
    Middleware that:
    1. Attaches a unique X-Request-ID to incoming requests and outgoing responses.
    2. Logs structured HTTP request/response metrics without any PII.
    3. Scrubs sensitive headers, tokens, and data.
    """
    SENSITIVE_HEADERS = {'authorization', 'cookie', 'x-csrftoken'}

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # 1. Assign or propagate Request ID
        request_id = request.headers.get('X-Request-ID') or uuid.uuid4().hex
        request.request_id = request_id

        # Anonymized IP hash
        raw_ip = request.META.get('HTTP_X_FORWARDED_FOR', request.META.get('REMOTE_ADDR', '127.0.0.1'))
        if raw_ip:
            raw_ip = raw_ip.split(',')[0].strip()
        salt = getattr(settings, 'SECRET_KEY', 'default-salt')[:16]
        ip_hash = hashlib.sha256(f"{salt}:{raw_ip}".encode('utf-8')).hexdigest()[:12]

        start_time = time.monotonic()

        response = self.get_response(request)

        duration_ms = round((time.monotonic() - start_time) * 1000, 2)

        # Attach request ID to response header
        response['X-Request-ID'] = request_id

        # Skip logging health/ready probes in development to keep logs clean
        if request.path in ('/api/health/', '/api/ready/'):
            return response

        # Structured log entry (zero PII)
        user_id = str(request.user.id) if (hasattr(request, 'user') and request.user.is_authenticated) else 'anonymous'
        log_payload = {
            'request_id': request_id,
            'method': request.method,
            'path': request.path,
            'status': response.status_code,
            'duration_ms': duration_ms,
            'ip_hash': ip_hash,
            'user_id': user_id,
        }
        logger.info(json.dumps(log_payload))

        return response
