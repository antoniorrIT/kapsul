from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import OutfitViewSet, city_search_view, stats_view, weather_view

router = DefaultRouter()
router.register("outfits", OutfitViewSet, basename="outfit")

urlpatterns = [
    path("weather/", weather_view, name="weather"),
    path("cities/", city_search_view, name="city-search"),
    path("stats/", stats_view, name="stats"),
    *router.urls,
]
