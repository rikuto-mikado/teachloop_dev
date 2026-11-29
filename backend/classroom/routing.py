from __future__ import annotations

from django.urls import re_path

from .consumers import RoomConsumer

websocket_urlpatterns = [
    re_path(r"^ws/rooms/(?P<code>[0-9]{6})/$", RoomConsumer.as_asgi()),
]
