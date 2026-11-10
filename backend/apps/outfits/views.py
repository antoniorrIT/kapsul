from datetime import timedelta

from django.db.models import Count, F, Q, Sum
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view
from rest_framework.response import Response

from apps.wardrobe.serializers import GarmentSerializer

from .generator import generate_outfits
from apps.wardrobe.models import Category

from .models import Outfit, WearLog
from .serializers import GenerateRequestSerializer, OutfitSerializer
from .weather import WeatherError, current_weather, search_city


class OutfitViewSet(viewsets.ModelViewSet):
    """Looks guardados. Filtro: ?favorite=1"""

    serializer_class = OutfitSerializer

    def get_queryset(self):
        qs = self.request.user.outfits.prefetch_related("garments")
        if self.request.query_params.get("favorite") in ("1", "true"):
            qs = qs.filter(is_favorite=True)
        return qs

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=["post"])
    def favorite(self, request, pk=None):
        outfit = self.get_object()
        outfit.is_favorite = not outfit.is_favorite
        outfit.save(update_fields=["is_favorite"])
        return Response(self.get_serializer(outfit).data)

    @action(detail=True, methods=["post"])
    def wear(self, request, pk=None):
        """Marca el look como usado hoy (y todas sus prendas). Idempotente por día."""
        outfit = self.get_object()
        today = timezone.localdate()
        _, created = WearLog.objects.get_or_create(
            owner=request.user, outfit=outfit, date=today
        )
        if not created:
            return Response(self.get_serializer(outfit).data)
        outfit.times_worn = F("times_worn") + 1
        outfit.last_worn_at = today
        outfit.save(update_fields=["times_worn", "last_worn_at"])
        outfit.garments.update(times_worn=F("times_worn") + 1, last_worn_at=today)
        outfit.refresh_from_db()
        return Response(self.get_serializer(outfit).data)

    @action(detail=False, methods=["post"])
    def generate(self, request):
        """Genera sugerencias (no las guarda). Si hay lat/lon y no temperatura, consulta el clima."""
        params = GenerateRequestSerializer(data=request.data)
        params.is_valid(raise_exception=True)
        p = params.validated_data

        weather = None
        temp = p.get("temperature")
        lat = p.get("latitude") or request.user.latitude
        lon = p.get("longitude") or request.user.longitude
        if temp is None and lat is not None and lon is not None:
            try:
                weather = current_weather(lat, lon)
                temp = weather.get("feels_like") or weather.get("temperature")
            except WeatherError:
                weather = None

        garments = list(request.user.garments.all())
        suggestions, rule = generate_outfits(
            garments,
            temperature=temp,
            occasion=p.get("occasion") or None,
            count=p["count"],
            locked_ids=set(p.get("locked_ids", [])),
            exclude_ids=set(p.get("exclude_ids", [])),
        )
        ctx = {"request": request}
        return Response(
            {
                "temperature": temp,
                "weather": weather,
                "rule": rule.label,
                "suggestions": [
                    {
                        "score": s.score,
                        "reasons": s.reasons,
                        "garments": GarmentSerializer(s.garments, many=True, context=ctx).data,
                    }
                    for s in suggestions
                ],
                "message": None
                if suggestions
                else "Añade al menos una parte de arriba y una de abajo (o un vestido) para generar outfits.",
            }
        )


@api_view(["GET"])
def weather_view(request):
    lat = request.query_params.get("lat") or request.user.latitude
    lon = request.query_params.get("lon") or request.user.longitude
    if lat is None or lon is None:
        return Response(
            {"detail": "Indica una ubicación en tus ajustes."}, status=status.HTTP_400_BAD_REQUEST
        )
    try:
        data = current_weather(float(lat), float(lon))
    except (WeatherError, ValueError) as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)
    return Response({**data, "city": request.user.city})


@api_view(["GET"])
def city_search_view(request):
    q = request.query_params.get("q", "").strip()
    if len(q) < 2:
        return Response([])
    try:
        return Response(search_city(q))
    except WeatherError as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)


@api_view(["GET"])
def stats_view(request):
    """Métricas del armario para la pantalla de Ajustes."""
    user = request.user
    today = timezone.localdate()
    garments = user.garments.all()
    total = garments.count()
    worn = garments.filter(times_worn__gt=0).count()
    forgotten = garments.filter(
        Q(last_worn_at__isnull=True) | Q(last_worn_at__lt=today - timedelta(days=30))
    ).count()
    by_cat = dict(garments.values_list("category").annotate(n=Count("id")))
    top = garments.filter(times_worn__gt=0).order_by("-times_worn")[:3]
    month_logs = user.wear_logs.filter(date__gte=today - timedelta(days=30))
    return Response(
        {
            "garments": total,
            "outfits": user.outfits.count(),
            "favorites": user.outfits.filter(is_favorite=True).count(),
            "usage_ratio": round(worn / total, 2) if total else 0,
            "forgotten": forgotten,
            "wears_last_30_days": month_logs.count(),
            "total_wears": garments.aggregate(n=Sum("times_worn"))["n"] or 0,
            "by_category": [
                {"category": c.value, "label": c.label, "count": by_cat.get(c.value, 0)}
                for c in Category
            ],
            "top_garments": GarmentSerializer(top, many=True, context={"request": request}).data,
            "history": [
                {"date": log.date, "outfit_id": log.outfit_id, "outfit": str(log.outfit)}
                for log in user.wear_logs.select_related("outfit")[:10]
            ],
        }
    )
