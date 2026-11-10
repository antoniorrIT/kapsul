"""
Generador algorítmico de outfits de Kapsul.

Reglas (v1):
1. Estructura: (parte de arriba + parte de abajo) o (vestido/mono), + calzado,
   + abrigo según la temperatura, + accesorio opcional.
2. Capas por temperatura:
      >= 24 °C  -> sin abrigo, prendas ligeras
      16–24 °C  -> abrigo opcional (ligero/medio)
      8–16 °C   -> abrigo recomendado
      < 8 °C    -> abrigo de abrigo obligatorio, arriba media/abrigada
3. Color: los neutros (negro, blanco, gris, beige, marino) combinan con todo.
   Entre colores con saturación se permiten análogos (<= 40°),
   complementarios (150–210°) o triádicos (~120°). Máximo 2 colores de acento.
4. Bonus a prendas poco usadas (redescubrir el fondo del armario).
"""

from __future__ import annotations

import colorsys
import itertools
import random
from dataclasses import dataclass
from datetime import date

from apps.wardrobe.models import Category, Garment

# ---------------------------------------------------------------- Color utils


def hex_to_hls(hex_color: str) -> tuple[float, float, float]:
    h = hex_color.lstrip("#")
    if len(h) != 6:
        return (0.0, 0.0, 0.0)
    r, g, b = (int(h[i : i + 2], 16) / 255 for i in (0, 2, 4))
    hue, light, sat = colorsys.rgb_to_hls(r, g, b)
    return hue * 360, light, sat


def is_neutral(hex_color: str) -> bool:
    hue, light, sat = hex_to_hls(hex_color)
    if sat < 0.18 or light < 0.18 or light > 0.9:
        return True  # negros, blancos, grises
    if 20 <= hue <= 50 and sat < 0.5 and light > 0.55:
        return True  # beige, camel, crudo
    if 200 <= hue <= 240 and light < 0.32:
        return True  # azul marino / denim oscuro
    return False


def hue_distance(a: float, b: float) -> float:
    d = abs(a - b) % 360
    return min(d, 360 - d)


def pair_harmony(c1: str, c2: str) -> float:
    """Devuelve 0..1 indicando lo bien que combinan dos colores."""
    if is_neutral(c1) or is_neutral(c2):
        return 1.0
    h1, _, _ = hex_to_hls(c1)
    h2, _, _ = hex_to_hls(c2)
    d = hue_distance(h1, h2)
    if d <= 15:
        return 0.95  # monocromático
    if d <= 40:
        return 0.85  # análogos
    if 150 <= d <= 210:
        return 0.8  # complementarios
    if 105 <= d <= 135:
        return 0.65  # triádicos
    return 0.2  # choque


def color_score(colors: list[str]) -> float:
    accents = [c for c in colors if not is_neutral(c)]
    if len(accents) > 2:
        return 0.0
    if len(colors) < 2:
        return 1.0
    pairs = list(itertools.combinations(colors, 2))
    return sum(pair_harmony(a, b) for a, b in pairs) / len(pairs)


# ---------------------------------------------------------- Temperature rules


@dataclass
class LayerRule:
    outerwear: str  # "none" | "optional" | "recommended" | "required"
    min_outer_warmth: int
    top_warmth: tuple[int, int]  # rango permitido (min, max)
    label: str


def layer_rule(temp: float | None) -> LayerRule:
    if temp is None:
        return LayerRule("optional", 1, (1, 3), "Sin datos de clima")
    if temp >= 24:
        return LayerRule("none", 1, (1, 1), "Calor: prendas ligeras")
    if temp >= 16:
        return LayerRule("optional", 1, (1, 2), "Templado: capa ligera opcional")
    if temp >= 8:
        return LayerRule("recommended", 2, (1, 3), "Fresco: añade una capa")
    return LayerRule("required", 3, (2, 3), "Frío: abrígate bien")


def warmth_fit(g: Garment, rule: LayerRule) -> float:
    lo, hi = rule.top_warmth
    if lo <= g.warmth <= hi:
        return 1.0
    return max(0.0, 1 - 0.5 * min(abs(g.warmth - lo), abs(g.warmth - hi)))


def forgotten_bonus(g: Garment) -> float:
    """0..1: más alto cuanto menos se ha usado la prenda."""
    usage = 1 / (1 + g.times_worn)
    if g.last_worn_at:
        days = (date.today() - g.last_worn_at).days
        recency = min(days, 60) / 60
    else:
        recency = 1.0
    return 0.5 * usage + 0.5 * recency


# ------------------------------------------------------------------ Generator


@dataclass
class Suggestion:
    garments: list[Garment]
    score: float
    reasons: list[str]


def _filter_occasion(items: list[Garment], occasion: str | None) -> list[Garment]:
    if not occasion:
        return items
    matching = [g for g in items if not g.occasions or occasion in g.occasions]
    return matching or items  # si no hay ninguna, no bloqueamos


def generate_outfits(
    garments: list[Garment],
    temperature: float | None = None,
    occasion: str | None = None,
    count: int = 3,
    seed: int | None = None,
    attempts: int = 400,
    locked_ids: set[int] | None = None,
    exclude_ids: set[int] | None = None,
) -> tuple[list[Suggestion], LayerRule]:
    """
    locked_ids: prendas bloqueadas (candado) que deben aparecer siempre.
    exclude_ids: prendas a evitar si hay alternativa (para "cambiar" una prenda).
    """
    rng = random.Random(seed)
    rule = layer_rule(temperature)
    locked_ids = locked_ids or set()
    exclude_ids = (exclude_ids or set()) - locked_ids

    locked: dict[str, Garment] = {}
    for g in garments:
        if g.pk in locked_ids and g.category not in locked:
            locked[g.category] = g

    by_cat: dict[str, list[Garment]] = {c.value: [] for c in Category}
    for g in _filter_occasion(garments, occasion):
        by_cat[g.category].append(g)
    for cat, items in by_cat.items():
        preferred = [g for g in items if g.pk not in exclude_ids]
        by_cat[cat] = preferred or items  # si solo queda la excluida, se permite

    tops, bottoms, dresses = by_cat["top"], by_cat["bottom"], by_cat["dress"]
    shoes, outer, acc = by_cat["shoes"], by_cat["outerwear"], by_cat["accessory"]

    def pick(cat: str, pool: list[Garment]) -> Garment:
        return locked.get(cat) or rng.choice(pool)

    can_separates = bool((tops or "top" in locked) and (bottoms or "bottom" in locked))
    has_dress = bool(dresses or "dress" in locked)
    if not (can_separates or has_dress):
        return [], rule

    seen: set[frozenset[int]] = set()
    candidates: list[Suggestion] = []

    for _ in range(attempts):
        pieces: list[Garment] = []
        if "dress" in locked:
            use_dress = True
        elif "top" in locked or "bottom" in locked:
            use_dress = False
        else:
            use_dress = has_dress and (not can_separates or rng.random() < 0.3)
        if use_dress:
            pieces.append(pick("dress", dresses))
        else:
            pieces += [pick("top", tops), pick("bottom", bottoms)]

        if shoes or "shoes" in locked:
            pieces.append(pick("shoes", shoes))

        outer_pool = [o for o in outer if o.warmth >= rule.min_outer_warmth] or outer
        if "outerwear" in locked:
            pieces.append(locked["outerwear"])
        elif outer_pool and (
            rule.outerwear in ("required", "recommended")
            or (rule.outerwear == "optional" and rng.random() < 0.4)
        ):
            pieces.append(rng.choice(outer_pool))

        if "accessory" in locked:
            pieces.append(locked["accessory"])
        elif acc and rng.random() < 0.35:
            pieces.append(rng.choice(acc))

        key = frozenset(g.pk for g in pieces)
        if key in seen:
            continue
        seen.add(key)

        # --- puntuación
        c_score = color_score([g.color_hex for g in pieces])
        if c_score == 0:
            continue
        main = [g for g in pieces if g.category in ("top", "bottom", "dress")]
        w_score = sum(warmth_fit(g, rule) for g in main) / len(main)
        has_outer = any(g.category == "outerwear" for g in pieces)
        layer_ok = 1.0
        if rule.outerwear == "required" and not has_outer:
            layer_ok = 0.4
        if rule.outerwear == "none" and has_outer:
            layer_ok = 0.3
        f_score = sum(forgotten_bonus(g) for g in pieces) / len(pieces)

        score = 0.45 * c_score + 0.3 * w_score * layer_ok + 0.15 * f_score + 0.1 * rng.random()

        reasons = []
        if c_score >= 0.9:
            reasons.append("Colores en armonía")
        elif c_score >= 0.75:
            reasons.append("Contraste equilibrado")
        if w_score * layer_ok >= 0.9:
            reasons.append(rule.label)
        if f_score >= 0.7:
            reasons.append("Incluye prendas olvidadas")

        candidates.append(Suggestion(pieces, round(score, 3), reasons))

    candidates.sort(key=lambda s: s.score, reverse=True)

    # Diversidad: evita repetir la misma prenda principal en las sugerencias
    result: list[Suggestion] = []
    used_main: set[int] = set()
    for s in candidates:
        main_ids = {
            g.pk for g in s.garments if g.category in ("top", "dress") and g.pk not in locked_ids
        }
        if main_ids & used_main and len(candidates) > count * 2:
            continue
        result.append(s)
        used_main |= main_ids
        if len(result) == count:
            break
    return result, rule
