from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import GarmentViewSet, choices

router = DefaultRouter()
router.register("garments", GarmentViewSet, basename="garment")

urlpatterns = [path("choices/", choices, name="wardrobe-choices"), *router.urls]
