import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
SITE = ROOT / "site"

class PublicSiteTests(unittest.TestCase):
    def test_homepage_is_the_single_workspace_entry(self):
        page = (SITE / "index.html").read_text(encoding="utf-8")
        self.assertIn('id="world"', page)
        self.assertIn('id="workspace"', page)
        for mode in ("equipment", "mine", "tests", "scenarios"):
            self.assertIn('data-workspace-tab="' + mode + '"', page)
            self.assertIn('data-workspace-panel="' + mode + '"', page)
        self.assertRegex(page, r'src="js/workspace-controller\.js(?:\?[^"]*)?"')
        self.assertIn('src="js/mine-haulage-engine.js"', page)
        self.assertIn('src="js/plant-scenario-engine.js"', page)
        self.assertIn('src="js/mass-balance-engine.js"', page)

    def test_legacy_pages_redirect_to_the_single_master_viewport(self):
        for name, mode in (("mine.html", "mine"), ("studio.html", "equipment"),
                           ("editor.html", "equipment"), ("lab.html", "tests")):
            page = (SITE / name).read_text(encoding="utf-8")
            self.assertIn("index.html?mode=" + mode, page)
            self.assertNotIn("new THREE.Scene", page)

    def test_mobile_scroll_and_workspace_layout_are_responsive(self):
        page = (SITE / "index.html").read_text(encoding="utf-8")
        self.assertIn("#world{display:block;width:100%;height:100%;touch-action:pan-y!important;outline:0;cursor:grab}", page)
        self.assertIn('.viewer[data-touch-mode="orbit"] #world{touch-action:none!important}', page)
        self.assertIn(".ws-grid{grid-template-columns:1fr}", page)

    def test_scene_api_supports_live_project_equipment_edits(self):
        scene = (SITE / "js" / "sargaz-integrated-scene.js").read_text(encoding="utf-8")
        for marker in ("version:'UWS-03'", "addEquipment:addProjectEquipment",
                       "updateEquipment:updateProjectEquipment", "removeEquipment:removeProjectEquipment",
                       "startPlacement", "commitPlacement", "cancelPlacement",
                       "refreshProjectScene", "sargaz:scene-ready"):
            self.assertIn(marker, scene)
        self.assertIn("g.position.set(Number(p.x)", scene)
        self.assertNotIn("USER-EXPANSION-YARD", scene)

    def test_workspace_uses_the_project_store_and_renders_custom_assets_in_master_scene(self):
        store = (SITE / "js" / "plant-project-store.js").read_text(encoding="utf-8")
        scene = (SITE / "js" / "sargaz-integrated-scene.js").read_text(encoding="utf-8")
        controller = (SITE / "js" / "workspace-controller.js").read_text(encoding="utf-8")
        self.assertIn("sargaz.digitalTwin.project.v1", store)
        self.assertIn("schemaVersion: 2", store)
        self.assertIn("const DOMAIN_DEFAULTS", store)
        self.assertIn("function mergeDomains", store)
        self.assertIn("dataCatalog", store)
        self.assertIn("window.SargazProjectStore?.subscribe?.(change=>{if(change?.changeKind==='sceneComponent')", scene)
        self.assertIn("else refreshProjectScene()", scene)
        self.assertIn("function restoreStack", store)
        self.assertIn("undo()", store)
        self.assertIn("redo()", store)
        for marker in ("addEquipment", "updateEquipment", "removeEquipment", "commitPlacement",
                       "exportProject", "importProject", "renderHistory", "runAdvisor", "saveEndpoints", "exportRunsCSV"):
            self.assertIn(marker, controller)

    def test_workspace_includes_mine_event_simulation_and_shared_capacity(self):
        controller = (SITE / "js" / "workspace-controller.js").read_text(encoding="utf-8")
        engine = (SITE / "js" / "mine-haulage-engine.js").read_text(encoding="utf-8")
        self.assertIn("SargazMineHaulageEngine.simulate", controller)
        self.assertIn("SargazScenarioEngine.run(p", controller)
        self.assertIn("mineSupplyTph", controller)
        self.assertIn("shovelWaitMin", controller)
        self.assertIn("crusherWaitMin", controller)
        self.assertIn("event.stage==='arrive_shovel'", engine)

    def test_workspace_contains_capacity_downtime_recovery_water_mass_and_qaqc(self):
        controller = (SITE / "js" / "workspace-controller.js").read_text(encoding="utf-8")
        page = (SITE / "index.html").read_text(encoding="utf-8")
        for marker in ("kind==='capacity'", "kind==='downtime'", "kind==='recovery'",
                       "kind==='water'", "kind==='mass'", "kind==='qaqc'"):
            self.assertIn(marker, controller)
        for marker in ("mb-feed", "mb-cu", "mb-zn", "mb-tail", "qc-blank",
                       "qc-crm-certified", "qc-dup-a", "qc-rpd-limit"):
            self.assertIn('id="' + marker + '"', page)
        self.assertIn("SargazMassBalanceEngine.reconcile", controller)

    def test_workspace_scenario_comparison_uses_same_network_engine(self):
        controller = (SITE / "js" / "workspace-controller.js").read_text(encoding="utf-8")
        engine = (SITE / "js" / "plant-scenario-engine.js").read_text(encoding="utf-8")
        self.assertIn("function compare()", controller)
        self.assertIn("equipmentOverrides", controller)
        self.assertIn("SERIES_PARALLEL_NETWORK", engine)
        self.assertIn("limitingStreams", engine)

    def test_legacy_flowsheet_redirects_to_canonical_dag_workspace(self):
        page = (SITE / "flowsheet.html").read_text(encoding="utf-8")
        self.assertIn("index.html?mode=tests", page)
        self.assertIn("window.location.replace", page)
        self.assertNotIn("new THREE.Scene", page)
        self.assertNotIn("demo-flowsheet.v1.json", page)

    def test_dag_solver_uses_shared_project_and_master_scene(self):
        homepage = (SITE / "index.html").read_text(encoding="utf-8")
        engine = (SITE / "js" / "dag-process-engine.js").read_text(encoding="utf-8")
        scene = (SITE / "js" / "sargaz-integrated-scene.js").read_text(encoding="utf-8")
        controller = (SITE / "js" / "workspace-controller.js").read_text(encoding="utf-8")
        self.assertIn('id="ws-dag-panel"', homepage)
        self.assertIn('src="js/dag-process-engine.js', homepage)
        self.assertIn("window.SargazProjectStore.load()", controller)
        self.assertIn("SargazDagEngine.run", controller)
        self.assertIn("showDagResults", scene)
        self.assertIn("project.links", engine)
        self.assertIn("feedNodeIds", engine)

    def test_evidence_page_renders_provenance_register_and_sampling_plan(self):
        page = (SITE / "evidence.html").read_text(encoding="utf-8")
        data = (SITE / "data" / "site-evidence.json").read_text(encoding="utf-8")
        self.assertIn("loadEvidenceRegister", page)
        self.assertIn("data_register", data)
        self.assertIn("measurement_points", data)
        self.assertIn("UNKNOWN", data)
        self.assertIn("SYNTHETIC", data)
        self.assertIn("PROPOSED_NOT_INSTALLED", data)

    def test_project_scope_has_22_modules_and_explicit_p0_to_p3_boundaries(self):
        scope = (ROOT / "docs" / "consulting-scope-and-module-spec-fa.md").read_text(encoding="utf-8")
        for marker in ("M01", "M22", "فاز A — بستن هسته فعلی (P0)",
                       "فاز B — قابلیت مشاوره قابل دفاع (P1)",
                       "فاز C — مدل‌های تخصصی (P2)",
                       "فاز D — اعتبارسنجی اختصاصی سایت (P3)"):
            self.assertIn(marker, scope)

    def test_store_rejects_invalid_dimensions_and_stream_rates(self):
        store = (SITE / "js" / "plant-project-store.js").read_text(encoding="utf-8")
        self.assertIn("item.dims.length !== 3", store)
        self.assertIn("item.dims.some(d => !Number.isFinite(d) || d <= 0)", store)
        self.assertIn("!Number.isFinite(link.rate) || link.rate < 0", store)

    def test_synthetic_and_operational_boundaries_are_explicit(self):
        readme = (ROOT / "README.md").read_text(encoding="utf-8")
        self.assertIn("SYNTHETIC", readme)
        self.assertIn("No PLC/DCS connection", readme)
        self.assertIn("as-built model", readme.lower())

if __name__ == "__main__":
    unittest.main()
