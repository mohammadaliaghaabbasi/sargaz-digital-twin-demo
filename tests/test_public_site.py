import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
SITE = ROOT / "site"

class PublicSiteTests(unittest.TestCase):
    def test_homepage_has_only_primary_navigation(self):
        page = (SITE / "index.html").read_text(encoding="utf-8")
        self.assertIn('href="lab.html"', page)
        self.assertIn('href="evidence.html"', page)
        self.assertIn('href="mine.html"', page)
        self.assertIn('href="studio.html"', page)
        self.assertNotIn('href="editor.html"', page)
        self.assertNotIn('class="asset-filters"', page)
        self.assertNotIn('class="kpis"', page)
        self.assertNotIn('class="flow-card"', page)

    def test_homepage_mobile_scroll_is_not_locked_by_canvas(self):
        page = (SITE / "index.html").read_text(encoding="utf-8")
        self.assertIn("#world{display:block;width:100%;height:100%;touch-action:pan-y!important;outline:0;cursor:grab}", page)
        self.assertIn('.viewer[data-touch-mode="orbit"] #world{touch-action:none!important}', page)
        self.assertIn('id="touch-mode"', page)
        self.assertNotIn('class="scene-overlay"', page)

    def test_lab_contains_six_engineering_screening_tests(self):
        page = (SITE / "lab.html").read_text(encoding="utf-8")
        for test_id in ("mass", "capacity", "downtime", "recovery", "water", "compare", "qaqc"):
            self.assertIn(test_id + ":{", page)
        self.assertIn("data_status", page.lower())
        self.assertIn("SYNTHETIC", page)
        self.assertIn("localStorage", page)
        self.assertIn("application/json", page)

    def test_studio_supports_custom_equipment_connections_and_scenarios(self):
        page = (SITE / "studio.html").read_text(encoding="utf-8")
        for marker in ("add", "connect", "run", "advise"):
            self.assertIn(marker, page)
        self.assertIn("SargazProjectStore", page)
        self.assertIn("editor.html?embed=1", page)
        self.assertIn("subscribe(()=>{p=window.SargazProjectStore.load()", page)
        self.assertIn("CONCEPT_DESIGN", page)
        self.assertIn("data-edit", page)
        self.assertIn("ویرایش", page.split("function render()")[1].split("function tab")[0])
        self.assertIn("ذخیره تغییرات", page)
        self.assertIn("→", page)
        self.assertIn("صفر = بدون محدودیت تعریف‌شده", page)
        self.assertIn("آب برگشتی و معرف‌ها مدل جریان مستقل ندارند", page)
        self.assertIn("ظرفیت عبور جامد خشک", page)

    def test_scene_controls_are_outside_canvas_and_mobile_scroll_is_explicit(self):
        page = (SITE / "index.html").read_text(encoding="utf-8")
        self.assertIn('class="scene-toolbar"', page)
        self.assertIn('class="scene-status"', page)
        self.assertIn('data-touch-mode="scroll"', page)
        self.assertIn('touchMode?.addEventListener', page)

    def test_mine_page_uses_event_queue_and_shared_plant_network(self):
        page = (SITE / "mine.html").read_text(encoding="utf-8")
        self.assertIn('src="js/mine-haulage-engine.js"', page)
        self.assertIn("SargazMineHaulageEngine.simulate", page)
        self.assertIn("SargazScenarioEngine.run(project", page)
        self.assertIn("SargazProjectStore.subscribe(calc)", page)
        self.assertIn('href="studio.html"', page)
        self.assertIn('id="plantFeed"', page)
        self.assertIn('id="touchMode"', page)
        self.assertIn('data-touch-mode="orbit"', page)

    def test_flowsheet_reads_shared_capacity_model_and_labels_material_balance_bench(self):
        page = (SITE / "flowsheet.html").read_text(encoding="utf-8")
        self.assertIn('src="js/plant-project-store.js"', page)
        self.assertIn('src="js/plant-scenario-engine.js"', page)
        self.assertIn("SargazProjectStore.load()", page)
        self.assertIn("SargazScenarioEngine.run(project", page)
        self.assertIn("شبکه ظرفیت مشترک پروژه", page)
        self.assertIn("میز آزمون مستقل موازنه مواد", page)
        self.assertIn("subscribe(renderSharedNetwork)", page)

    def test_evidence_page_renders_provenance_register_and_sampling_plan(self):
        page = (SITE / "evidence.html").read_text(encoding="utf-8")
        data = (SITE / "data" / "site-evidence.json").read_text(encoding="utf-8")
        self.assertIn("loadEvidenceRegister", page)
        self.assertIn("data_register", data)
        self.assertIn("measurement_points", data)
        self.assertIn("UNKNOWN", data)
        self.assertIn("SYNTHETIC", data)
        self.assertIn("PROPOSED_NOT_INSTALLED", data)
        self.assertIn("نامعلوم", page)

    def test_legacy_simulation_url_redirects_to_lab(self):
        page = (SITE / "simulation.html").read_text(encoding="utf-8")
        self.assertIn("url=lab.html", page)

    def test_scene_selection_distinguishes_tap_from_drag(self):
        scene = (SITE / "js" / "sargaz-integrated-scene.js").read_text(encoding="utf-8")
        self.assertIn("pointerdown", scene)
        self.assertIn("pointerup", scene)
        self.assertIn("moved>7", scene)
        self.assertIn("cameraTween", scene)

    def test_shared_plant_project_store_is_used_across_workspaces(self):
        store = (SITE / "js" / "plant-project-store.js").read_text(encoding="utf-8")
        lab = (SITE / "lab.html").read_text(encoding="utf-8")
        studio = (SITE / "studio.html").read_text(encoding="utf-8")
        home = (SITE / "index.html").read_text(encoding="utf-8")
        self.assertIn("sargaz.digitalTwin.project.v1", store)
        self.assertIn("schemaVersion: 1", store)
        self.assertIn("feedNodeIds", store)
        self.assertIn("productNodeIds", store)
        self.assertIn("SargazProjectStore", store)
        self.assertIn("position: item.position", store)
        editor = (SITE / "editor.html").read_text(encoding="utf-8")
        self.assertIn("sharedToEditorModel()", editor)
        self.assertIn("saveSharedProject()", editor)
        self.assertIn('src="js/plant-project-store.js"', editor)
        self.assertIn('src="js/plant-project-store.js"', lab)
        self.assertIn('src="js/plant-project-store.js"', studio)
        self.assertIn('src="js/plant-project-store.js"', home)
        self.assertIn("window.SargazProjectStore.load()", studio)
        self.assertIn("window.SargazProjectStore.save(p)", studio)
        self.assertIn("fieldsForCurrent()", lab)
        self.assertIn("plant_capacity_", lab)
        self.assertIn("project.runs.push(lastRun)", lab)
        self.assertIn("equipmentSnapshot", studio)
        self.assertIn("activeEquipmentIds", studio)
        self.assertIn("data-capacity", studio)
        self.assertIn("SargazScenarioEngine.run", studio)
        self.assertIn("SargazScenarioEngine.suggest", studio)
        self.assertIn("feedNodeIds", studio)
        self.assertIn("productNodeIds", studio)
        self.assertIn("saveEndpoints", studio)
        self.assertIn("SargazScenarioEngine.run", lab)

    def test_user_equipment_from_shared_project_is_rendered_in_3d(self):
        scene = (SITE / "js" / "sargaz-integrated-scene.js").read_text(encoding="utf-8")
        home = (SITE / "index.html").read_text(encoding="utf-8")
        self.assertIn("function makeUserEquipment()", scene)
        self.assertIn("window.SargazProjectStore", scene)
        self.assertIn("USER-EXPANSION-YARD", scene)
        self.assertIn("custom:{p:[150,125,190]", scene)
        self.assertIn("project.links.forEach", scene)
        self.assertIn("data-camera=" + chr(34) + "custom" + chr(34), home)

    def test_advisor_outputs_evidence_assumptions_risks_and_verification(self):
        studio = (SITE / "studio.html").read_text(encoding="utf-8")
        for marker in ("شواهد پایه:", "فرض سناریو:", "اثر محاسباتی غربالگری", "آزمون لازم:", "ریسک و موارد باز:", "روش تأیید:"):
            self.assertIn(marker, studio)

    def test_studio_cleans_deleted_endpoints_and_recalculates_before_saving(self):
        studio = (SITE / "studio.html").read_text(encoding="utf-8")
        self.assertIn("feedNodeIds:(p.model?.feedNodeIds||[]).filter(x=>x!==id)", studio)
        self.assertIn("productNodeIds:(p.model?.productNodeIds||[]).filter(x=>x!==id)", studio)
        self.assertIn("const r=run();if(!r)return;", studio)
        self.assertIn("linksSnapshot:(r.scenario.topology?.links||p.links).map", studio)
        self.assertIn("modelRevision:p.model?.revision??0", studio)

    def test_store_rejects_invalid_equipment_dimensions_and_stream_rates(self):
        store = (SITE / "js" / "plant-project-store.js").read_text(encoding="utf-8")
        self.assertIn("item.dims.length !== 3", store)
        self.assertIn("item.dims.some(d => !Number.isFinite(d) || d <= 0)", store)
        self.assertIn("!Number.isFinite(link.rate) || link.rate < 0", store)

    def test_imported_scenario_text_is_escaped_before_render(self):
        studio = (SITE / "studio.html").read_text(encoding="utf-8")
        self.assertIn("esc(s.name)", studio)
        self.assertIn("esc(s.result)", studio)

    def test_lab_qa_matrix_is_linked_and_documents_synthetic_scope(self):
        readme = (ROOT / "README.md").read_text(encoding="utf-8")
        qa = (ROOT / "docs" / "qa-acceptance-matrix-fa.md").read_text(encoding="utf-8")
        self.assertIn("docs/qa-acceptance-matrix-fa.md", readme)
        for marker in ("SYNTHETIC", "QA-01", "QA-22", "Safari iOS", "نمونه آزمایشگاهی تأییدشده"):
            self.assertIn(marker, qa)

    def test_scenario_engine_reports_external_and_stream_limits(self):
        engine = (SITE / "js" / "plant-scenario-engine.js").read_text(encoding="utf-8")
        self.assertIn("limitingStreams", engine)
        self.assertIn("externalLimit", engine)
        self.assertIn("محدودیت خوراک ورودی", engine)
        self.assertIn("محدودیت هدف تولید", engine)

    def test_lab_save_and_export_recalculate_current_inputs(self):
        lab = (SITE / "lab.html").read_text(encoding="utf-8")
        self.assertIn("function run(){lastRun=null;", lab)
        self.assertIn("function save(){run();if(!lastRun)return;", lab)
        self.assertIn("function download(){run();if(!lastRun)return;", lab)

    def test_studio_saved_scenarios_restore_equipment_and_topology_snapshots(self):
        studio = (SITE / "studio.html").read_text(encoding="utf-8")
        engine = (SITE / "js" / "plant-scenario-engine.js").read_text(encoding="utf-8")
        self.assertIn("loadedTopology=Array.isArray(s.equipmentSnapshot)&&Array.isArray(s.linksSnapshot)?{equipment:s.equipmentSnapshot.map", studio)
        self.assertIn("scenario.topology=loadedTopology", studio)
        self.assertIn("linksSnapshot:(r.scenario.topology?.links||p.links)", studio)
        self.assertIn("scenarioEquipment=Array.isArray(topology.equipment)", engine)
        self.assertIn("projectLinks=Array.isArray(topology.links)", engine)

    def test_mass_balance_engine_is_loaded_and_reconciles(self):
        engine = (SITE / "js" / "mass-balance-engine.js").read_text(encoding="utf-8")
        lab = (SITE / "lab.html").read_text(encoding="utf-8")
        self.assertIn("WEIGHTED_LEAST_SQUARES_FLOW_RECONCILIATION", engine)
        self.assertIn("SargazMassBalanceEngine.reconcile", lab)
        self.assertIn("reconciledResiduals.cuTph", lab)
        self.assertIn("reconciledResiduals.znTph", lab)
        self.assertIn("cuConcentrateZn", lab)
        self.assertIn("znConcentrateCu", lab)

    def test_mass_balance_uses_measured_streams_and_reports_residuals(self):
        lab = (SITE / "lab.html").read_text(encoding="utf-8")
        self.assertIn("cuConcTph", lab)
        self.assertIn("znConcTph", lab)
        self.assertIn("tailTph", lab)
        self.assertIn("solidsResidualPct", lab)
        self.assertIn("cuResidualPct", lab)
        self.assertIn("znResidualPct", lab)
        self.assertIn("Weighted Least Squares", lab)
        self.assertIn('src="js/mass-balance-engine.js"', lab)
        self.assertIn("measured-balance-screening-1.0", lab)
        self.assertIn("assay-qaqc-screening-1.0", lab)

    def test_lab_has_blank_crm_and_duplicate_qaqc_checks(self):
        lab = (SITE / "lab.html").read_text(encoding="utf-8")
        self.assertIn('data-test="qaqc"', lab)
        self.assertIn("blankPass", lab)
        self.assertIn("crmBias", lab)
        self.assertIn("duplicateRpd", lab)
        self.assertIn("حد پذیرش بلانک", lab)
        self.assertIn("حد بایاس CRM", lab)
        self.assertIn("حد RPD", lab)

    def test_lab_capacity_uses_network_and_records_model_revision_snapshot(self):
        lab = (SITE / "lab.html").read_text(encoding="utf-8")
        self.assertIn("اتصال‌های سری و موازی", lab)
        self.assertIn("model_snapshot:modelSnapshot", lab)
        self.assertIn("geometryStatus:capacityProject.model?.geometryStatus", lab)
        self.assertIn("links:capacityProject.links.map", lab)
        self.assertIn("feedNodeIds:[...(capacityProject.model?.feedNodeIds||[])]", lab)
        self.assertIn("productNodeIds:[...(capacityProject.model?.productNodeIds||[])]", lab)

    def test_shared_scenario_engine_is_loaded_and_network_aware(self):
        engine = (SITE / "js" / "plant-scenario-engine.js").read_text(encoding="utf-8")
        lab = (SITE / "lab.html").read_text(encoding="utf-8")
        studio = (SITE / "studio.html").read_text(encoding="utf-8")
        self.assertIn("SERIES_PARALLEL_NETWORK", engine)
        self.assertIn("FALLBACK_MINIMUM_CAPACITY", engine)
        self.assertIn("SargazScenarioEngine", engine)
        self.assertIn('src="js/plant-scenario-engine.js"', lab)
        self.assertIn('src="js/plant-scenario-engine.js"', studio)

if __name__ == "__main__":
    unittest.main()
