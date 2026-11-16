"""
Core API views for FocusMate AI - Module 1.
"""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

class HealthCheckView(APIView):
    """
    Health check endpoint to verify backend connectivity and service status.
    GET /api/health/
    Returns:
        {
            "status": "ok",
            "service": "FocusMate AI",
            "module": 1
        }
    """
    def get(self, request, *args, **kwargs):
        return Response(
            {
                "status": "ok",
                "service": "FocusMate AI",
                "module": 1
            },
            status=status.HTTP_200_OK
        )
