from __future__ import annotations

from django.urls import path

from classroom import views

urlpatterns = [
    path("api/health/", views.health, name="health"),
    path("api/rooms/", views.create_room, name="create-room"),
    path("api/rooms/<str:code>/", views.room_lookup, name="room-lookup"),
]
