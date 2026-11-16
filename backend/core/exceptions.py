from rest_framework.views import exception_handler
from rest_framework.exceptions import APIException
from rest_framework.response import Response
from rest_framework import status

def custom_exception_handler(exc, context):
    """
    Standardizes all API error responses to the uniform structure:
    {
        "error": {
            "code": "...",
            "message": "...",
            "fields": { ... }  # optional, present on validation errors
        }
    }
    """
    # Call REST framework's default exception handler first to get the standard response
    response = exception_handler(exc, context)

    if response is not None:
        data = response.data
        code = getattr(exc, 'default_code', 'error')
        
        # Determine human-friendly message and field errors
        message = "An error occurred."
        fields = {}

        if isinstance(data, dict):
            if 'detail' in data:
                message = str(data['detail'])
                # If DRF sets a custom code in detail
                if hasattr(data['detail'], 'code'):
                    code = str(data['detail'].code)
            else:
                code = 'validation_error'
                message = "Validation error. Please verify the submitted data."
                fields = data
        elif isinstance(data, list):
            message = "; ".join([str(item) for item in data])
            code = 'validation_error'

        # Structure normalized error payload
        custom_payload = {
            "error": {
                "code": code,
                "message": message,
            }
        }
        if fields:
            custom_payload["error"]["fields"] = fields

        response.data = custom_payload

    return response
