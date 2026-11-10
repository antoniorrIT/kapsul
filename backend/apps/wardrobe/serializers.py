from rest_framework import serializers

from .models import Garment


class GarmentSerializer(serializers.ModelSerializer):
    category_label = serializers.CharField(source="get_category_display", read_only=True)
    # Nº de looks guardados que usan la prenda (para avisar antes de borrarla)
    outfits_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Garment
        fields = [
            "id",
            "name",
            "category",
            "category_label",
            "color_hex",
            "color_name",
            "warmth",
            "occasions",
            "seasons",
            "brand",
            "image",
            "times_worn",
            "last_worn_at",
            "outfits_count",
            "created_at",
        ]
        read_only_fields = ["id", "times_worn", "last_worn_at", "created_at"]

    def validate_color_hex(self, value):
        v = value.strip()
        if not v.startswith("#"):
            v = "#" + v
        if len(v) != 7:
            raise serializers.ValidationError("Formato de color inválido (#RRGGBB).")
        try:
            int(v[1:], 16)
        except ValueError as exc:
            raise serializers.ValidationError("Formato de color inválido (#RRGGBB).") from exc
        return v.upper()

    def to_internal_value(self, data):
        # Con multipart/form-data los arrays llegan como "casual,work" o repetidos
        if hasattr(data, "getlist"):
            data = data.copy()
            for f in ("occasions", "seasons"):
                values = data.getlist(f)
                if len(values) == 1 and "," in values[0]:
                    values = [v for v in values[0].split(",") if v]
                if values == [""]:
                    values = []
                data.setlist(f, values)
        return super().to_internal_value(data)
