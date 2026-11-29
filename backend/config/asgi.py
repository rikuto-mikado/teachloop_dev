"""ASGI entrypoint: HTTP goes to Django, WebSockets go to Channels.

Run with exactly one process:  daphne -b 0.0.0.0 -p $PORT config.asgi:application
"""

from __future__ import annotations

import os

from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django_asgi_app = get_asgi_application()

# Imports that touch Django models/settings must come after get_asgi_application().
from channels.routing import ProtocolTypeRouter, URLRouter  # noqa: E402
from channels.security.websocket import OriginValidator  # noqa: E402
from django.conf import settings  # noqa: E402

from classroom.routing import websocket_urlpatterns  # noqa: E402

application = ProtocolTypeRouter(
    {
        "http": django_asgi_app,
        # The frontend is served from a different origin than the backend, so we
        # validate against FRONTEND_ORIGIN rather than ALLOWED_HOSTS.
        "websocket": OriginValidator(
            URLRouter(websocket_urlpatterns),
            settings.FRONTEND_ORIGINS,
        ),
    }
)
