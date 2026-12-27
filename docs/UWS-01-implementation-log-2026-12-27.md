# UWS-01 Implementation Log / گزارش اجرای UWS-01

Date: 2026-12-27
Scope: public repository `sargaz-digital-twin-demo` only.

## Completed in this increment / انجام‌شده در این گام

- Added `window.SargazSceneAPI` to the existing master scene module `site/js/sargaz-integrated-scene.js`.
- API version: `UWS-01`.
- Exposed read-only scene snapshot: project ID/revision, equipment count, scene object count, layer names, camera position/target, and selected equipment.
- Exposed shared-scene operations: select/highlight an equipment object, focus camera on it, clear highlight, set layer visibility, and subscribe to project-store changes.
- Canvas click selection now publishes `sargaz:scene-selection` and uses the same selection/highlight path as the public API.
- Added browser smoke assertions that verify the API is present, resolves a baseline project equipment ID to the master scene, and toggles scene layers.
- No second Three.js scene, renderer, canvas, or iframe was added.

## Important limits / محدودیت‌های مهم

- This increment establishes the scene contract only. It does **not** yet move the editor, mine operations, or lab UI into the homepage viewport.
- Dynamic add/update/delete geometry, direct drag-preview/confirm, mine overlays, and lab result overlays remain pending UWS-02 through UWS-04.
- Current custom-equipment rendering still uses the previous expansion-yard behavior until UWS-02 replaces it.
- Project persistence remains browser-local `localStorage`; no cross-device/backend synchronization is implied.
- Geometry remains conceptual/synthetic and is not As-built or operational.

## Validation / اعتبارسنجی

- Browser smoke now asserts the UWS-01 API contract.
- CI execution and deployment status must be read from the resulting GitHub Actions runs; this document does not pre-claim a pass.

## Next single implementation sequence / توالی بعدی

1. UWS-02: make the homepage viewport the only editor viewport; add/update/remove/drag preview/confirm must mutate the shared project and immediately update this same scene.
2. UWS-03: replace the independent mine renderer with controls and overlays on the master scene.
3. UWS-04: move lab inputs/results into workspace panels and show bottlenecks/flows on the master scene.
4. UWS-05: end-to-end regression across save, refresh, operations, test results, and mobile interaction.


## UWS-04 — DAG solver on the canonical Sargaz scene / ادغام حل‌گر DAG در صحنه مرجع سرگز

**Branch:** `feat/sargaz-dag-canonical-scene`  
**PR:** [#1](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/pull/1)  
**Validated code head:** `55b3946d789a12f60a76642c0e2a6c302c317d01`

### Implemented / انجام‌شده
- The DAG solver reads the active equipment, links, and feed boundaries from `SargazProjectStore`; it does not read the standalone demo flowsheet as its model.
- It computes dry solids, water, Cu and Zn streams; rejects cycles/recycle and implicit multi-branch splits; checks mass/water/metal closure and equipment capacity utilization.
- The protected Reference and current Working model are solved with the same resolved input values. The run stores both model snapshots, the input provenance, revision IDs, node/edge results, residuals, and numeric deltas.
- Only valid `MEASURED`/`APPROVED` Data Catalog records with `applyToModel=true`, exact keys, and exact units override form defaults. The user can disable catalog precedence to run scenario overrides.
- Solved streams and utilization markers render on the existing central Three.js scene. An overlay is rejected when its model revision is stale.
- Legacy `flowsheet.html` redirects to the same Workspace test panel.

### Sargaz-specific data boundary / مرز داده سرگز
- The current model contains only `FLOT-CU`; it does not contain a verified Zn flotation stage. The solver does not route Zn into the Cu concentrate. A Zn product requires a separately defined and verified `FLOT-ZN` node and explicit stream roles.
- Public geological descriptions mention Ag-bearing mineralogy, but no validated quantitative Ag assay/recovery is available in this model; Ag/Au are not fabricated or calculated.
- The `FLOT-CU → TH-TL` role mapping is a synthetic seed assumption, visibly warned and awaiting confirmation against the actual process flowsheet.

### Validation / اعتبارسنجی
All checks passed on the validated code head above:
- Public site quality checks — run `52091829412`: success.
- Integrated simulator tests — run `52091829343`: success.
- Desktop + mobile-emulation browser smoke — run `52091829391`: success. This includes data-catalog precedence, reference/working snapshots, actual 3D stream drawing, and stale-overlay rejection.

**Not claimed:** live deployment, real Safari device verification, process-model calibration, or As-built validation. Those remain separate acceptance steps.


## Merge and deployment / ادغام و انتشار

- PR #1 was squash-merged into `main`; merge commit: `59828d3e90d1f38751a0c9b3a5916e21624ef67d`.
- GitHub Pages deployment workflow run `52092641468` completed successfully.
- Published Workspace URL: https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/
- The successful deployment confirms publication of the merged site artifact; it does not replace real Safari-device verification, process calibration, or As-built validation.
