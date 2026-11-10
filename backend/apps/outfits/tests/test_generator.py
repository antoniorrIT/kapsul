from django.test import TestCase

from apps.accounts.models import User
from apps.outfits.generator import color_score, generate_outfits, is_neutral, layer_rule
from apps.wardrobe.models import Garment


class ColorRulesTests(TestCase):
    def test_neutrals(self):
        for c in ("#000000", "#FFFFFF", "#808080", "#D8C3A5", "#1B2A4A"):
            self.assertTrue(is_neutral(c), c)
        self.assertFalse(is_neutral("#E63946"))

    def test_three_accents_rejected(self):
        self.assertEqual(color_score(["#E63946", "#2A9D8F", "#F4D35E"]), 0)

    def test_complementary_ok_clash_low(self):
        self.assertGreaterEqual(color_score(["#1E64C8", "#E68A1E"]), 0.75)  # azul + naranja
        self.assertLess(color_score(["#E63946", "#7BC043"]), 0.5)  # rojo + verde ~ choque


class LayerRuleTests(TestCase):
    def test_rules(self):
        self.assertEqual(layer_rule(30).outerwear, "none")
        self.assertEqual(layer_rule(5).outerwear, "required")
        self.assertEqual(layer_rule(None).outerwear, "optional")


class GeneratorTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user("a@a.com", "pass12345!")

        def g(name, cat, color, warmth=2):
            return Garment.objects.create(
                owner=self.user, name=name, category=cat, color_hex=color, warmth=warmth
            )

        g("Camiseta blanca", "top", "#FFFFFF", 1)
        g("Jersey gris", "top", "#888888", 3)
        g("Vaquero", "bottom", "#1B2A4A", 2)
        g("Chino beige", "bottom", "#D8C3A5", 1)
        g("Zapatillas", "shoes", "#FFFFFF", 1)
        g("Abrigo negro", "outerwear", "#111111", 3)

    def test_cold_includes_outerwear(self):
        res, _ = generate_outfits(list(self.user.garments.all()), temperature=3, seed=1)
        self.assertTrue(res)
        for s in res:
            self.assertIn("outerwear", [g.category for g in s.garments])

    def test_hot_excludes_outerwear(self):
        res, _ = generate_outfits(list(self.user.garments.all()), temperature=30, seed=1)
        self.assertTrue(res)
        self.assertNotIn("outerwear", [g.category for g in res[0].garments])

    def test_empty_wardrobe(self):
        res, _ = generate_outfits([], temperature=20)
        self.assertEqual(res, [])


class LockTests(GeneratorTests):
    def test_locked_garment_always_present(self):
        jersey = self.user.garments.get(name="Jersey gris")
        for seed in range(5):
            res, _ = generate_outfits(
                list(self.user.garments.all()), temperature=10, seed=seed, locked_ids={jersey.pk}
            )
            self.assertIn(jersey, res[0].garments)

    def test_exclude_swaps_garment(self):
        camiseta = self.user.garments.get(name="Camiseta blanca")
        res, _ = generate_outfits(
            list(self.user.garments.all()), temperature=20, seed=3, exclude_ids={camiseta.pk}
        )
        self.assertNotIn(camiseta, res[0].garments)
