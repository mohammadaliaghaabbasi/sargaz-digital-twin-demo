import unittest
from simulation.integrated_twin import DEFAULTS, run_scenario, simulate_mine, simulate_plant

class IntegratedTwinTests(unittest.TestCase):
    def test_mine_produces_ore_and_waste(self):
        r=simulate_mine(DEFAULTS["mine"])
        self.assertGreater(r["cycles"],0)
        self.assertGreater(r["ore_to_rom_t"],0)
        self.assertGreater(r["waste_t"],0)

    def test_plant_mass_balance_closes(self):
        r=simulate_plant(DEFAULTS["plant"], 100)
        self.assertAlmostEqual(r["mass_balance_error_tph"],0,places=6)
        self.assertGreater(r["cu_concentrate_tph"],0)
        self.assertGreater(r["zn_concentrate_tph"],0)

    def test_water_recovery_consistent(self):
        r=simulate_plant(DEFAULTS["plant"],100)
        self.assertAlmostEqual(r["total_reclaim_m3ph"],r["thickener_reclaim_m3ph"]+r["filter_reclaim_m3ph"],places=5)
        self.assertGreater(r["water_recovery_pct"],60)

    def test_bottleneck_caps_feed(self):
        p={**DEFAULTS["plant"],"grinding_capacity_tph":30}
        r=simulate_plant(p,100)
        self.assertEqual(r["bottleneck"],"grinding")
        self.assertLessEqual(r["feed_tph"],30*DEFAULTS["plant"]["availability_mill"])

    def test_integration_couples_mine_to_plant(self):
        r=run_scenario({"mine":{"truck_count":1}})
        self.assertLess(r["plant"]["feed_tph"],DEFAULTS["plant"]["feed_target_tph"])
        self.assertEqual(r["integration"]["plant_feed_tph"],r["plant"]["feed_tph"])

    def test_recovery_bounds(self):
        with self.assertRaises((ValueError, ZeroDivisionError)):
            simulate_plant({**DEFAULTS["plant"],"cu_concentrate_grade_pct":0},100)

if __name__ == "__main__":
    unittest.main()
