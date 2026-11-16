from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny

class HealthCheckView(APIView):
    """
    Lightweight health-check endpoint to verify frontend-backend connectivity.
    Open to anonymous access.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(
            {
                "status": "ok",
                "service": "FocusMate AI",
                "module": 1
            },
            status=status.HTTP_200_OK
        )
