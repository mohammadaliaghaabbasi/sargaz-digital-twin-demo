import json
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
SITE = ROOT / "site"


class PublicSiteEvidenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads((SITE / "data" / "site-evidence.json").read_text(encoding="utf-8"))
        cls.sources = {item["id"]: item for item in cls.data.get("sources", [])}
        cls.facts = {item["id"]: item for item in cls.data.get("facts", [])}
        cls.register = {item["id"]: item for item in cls.data.get("data_register", [])}

    def test_every_fact_source_reference_resolves(self):
        for fact in self.facts.values():
            for source_id in fact.get("source_ids", []):
                self.assertIn(source_id, self.sources, f"{fact['id']} -> {source_id}")

    def test_historical_monthly_output_is_not_nameplate(self):
        for record_id, expected in (("PLT-003", 2500), ("PLT-004", 1000)):
            record = self.register[record_id]
            self.assertEqual(record["value"], expected)
            self.assertEqual(record["status"], "REPORTED_HISTORICAL")
            self.assertIn("نیست", record["limitation"])

    def test_geology_records_and_mining_unknowns_are_explicit(self):
        self.assertIn("GEO-002", self.register)
        self.assertIn("GEO-003", self.register)
        self.assertEqual(self.register["MINE-001"]["status"], "UNKNOWN")
        self.assertIsNone(self.register["MINE-001"]["value"])

    def test_public_homepage_and_mine_page_explain_evidence_boundary(self):
        home = (SITE / "index.html").read_text(encoding="utf-8")
        mine = (SITE / "mine.html").read_text(encoding="utf-8")
        dossier = (SITE / "evidence.html").read_text(encoding="utf-8")
        self.assertIn('id="publicFacts"', home)
        self.assertIn('index.html?mode=mine', mine)
        self.assertIn("مفهومی و مصنوعی‌اند", home)
        self.assertIn("تولید ماهانه تاریخی", dossier)


if __name__ == "__main__":
    unittest.main()
