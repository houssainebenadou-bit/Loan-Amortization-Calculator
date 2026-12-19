"""Tests de la version Python : même logique que la version web.

Lancement : python -m unittest discover -s tests
"""

import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app import calculer_resume, construire_lignes, mensualite  # noqa: E402


class TestCalculs(unittest.TestCase):
    def test_cas_de_reference(self):
        # 100 000 DH, 5 % par an, 120 mois -> 1 060,66 DH
        self.assertAlmostEqual(mensualite(100000, 5, 120), 1060.66, places=2)

    def test_taux_zero(self):
        self.assertEqual(mensualite(12000, 0, 12), 1000)

    def test_tableau_complet(self):
        lignes = construire_lignes(100000, 5, 120)
        self.assertEqual(len(lignes), 120)
        self.assertEqual(lignes[-1]["Reste dû"], 0)
        capital_total = sum(ligne["Capital remboursé"] for ligne in lignes)
        self.assertAlmostEqual(capital_total, 100000, delta=0.05)

    def test_resume_reference(self):
        resume = calculer_resume(100000, 5, 120)
        self.assertAlmostEqual(resume["interets_totaux"], 27278.62, delta=0.05)
        self.assertAlmostEqual(resume["total_rembourse"], 127278.62, delta=0.05)
        self.assertEqual(resume["duree_reelle"], 120)
        self.assertEqual(resume["mois_gagnes"], 0)

    def test_assurance_et_frais(self):
        resume = calculer_resume(100000, 5, 120, assurance=50, frais=1000)
        self.assertEqual(resume["assurance_totale"], 6000)
        self.assertAlmostEqual(resume["cout_total"], 27278.62 + 7000, delta=0.05)
        self.assertAlmostEqual(resume["mensualite_totale"], 1110.66, places=2)
        premiere = resume["lignes"][0]
        self.assertAlmostEqual(premiere["Total payé"],
                               premiere["Mensualité"] + 50, places=2)

    def test_remboursement_anticipe(self):
        # +200 DH/mois : 97 mois au lieu de 120, 5 624,74 DH économisés
        resume = calculer_resume(100000, 5, 120, remboursement_anticipe=200)
        self.assertEqual(resume["duree_reelle"], 97)
        self.assertEqual(resume["mois_gagnes"], 23)
        self.assertAlmostEqual(resume["interets_economises"], 5624.74, delta=0.05)
        self.assertEqual(resume["lignes"][-1]["Reste dû"], 0)
        self.assertEqual(resume["lignes"][0]["Remboursement anticipé"], 200)

    def test_remboursement_anticipe_enorme(self):
        lignes = construire_lignes(100000, 5, 120, remboursement_anticipe=200000)
        self.assertEqual(len(lignes), 1)
        self.assertEqual(lignes[0]["Reste dû"], 0)

    def test_entrees_invalides(self):
        with self.assertRaises(ValueError):
            mensualite(0, 5, 120)
        with self.assertRaises(ValueError):
            mensualite(100000, -1, 120)
        with self.assertRaises(ValueError):
            mensualite(100000, 5, 0)
        with self.assertRaises(ValueError):
            construire_lignes(100000, 5, 120, assurance=-10)
        with self.assertRaises(ValueError):
            calculer_resume(100000, 5, 120, frais=-10)


if __name__ == "__main__":
    unittest.main()
