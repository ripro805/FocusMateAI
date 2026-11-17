"""
FocusMate AI - Environment Settings Router
Dynamically loads dev, prod, or test settings according to DJANGO_ENV environment variable.
Defaults to dev settings for local work.
"""

import os

env = os.getenv('DJANGO_ENV', 'dev').strip().lower()

if env in ('prod', 'production'):
    from .prod import *
elif env in ('test', 'testing'):
    from .test import *
else:
    from .dev import *
