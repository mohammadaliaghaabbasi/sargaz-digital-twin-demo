# مدل مرجع و مدل کاری / Reference and Working Model

تاریخ: 2026-12-27  
نسخه قرارداد: REFERENCE-WORKING-1.0  
دامنه: Workspace مرکزی، یک مدل پروژه، یک صحنه سه‌بعدی

## اصل معماری / Core rule

The project maintains two explicitly separated states:

1. **Reference baseline (modelBaseline)** — a protected snapshot of the accepted starting point.
2. **Working model** — the current editable canonical project (equipment, links, model, dataCatalog, and domains).

Ordinary edits, data imports, equipment changes, link changes, undo/redo and scenario work must not silently overwrite the reference. Only the explicit **Set current state as new reference** action promotes the working state to a new reference. The old reference remains available through the normal revision undo stack.

مدل مرجع شامل revision مبدأ، وضعیت اعتبار داده، مدل، تجهیزات، اتصالات، دفتر داده، projection حوزه‌ها و snapshot هندسه تجهیزات در صحنه اصلی است. این snapshot به‌صورت خودکار هنگام ایجاد پروژه ثبت می‌شود. در پروژه‌های قدیمی فاقد baseline، وضعیت فعلی هنگام اولین بارگذاری با برچسب LEGACY_CURRENT_STATE_CAPTURED ثبت می‌شود؛ این برچسب به معنی بازیابی تاریخچه‌ای که قبلاً وجود نداشته نیست.

## رابط کاربری / User workflow

- **نمایش اختلاف با مدل مرجع:** در نوار ابزار بالای viewport اصلی.
- **خط کهربایی:** مرز هندسی نسخه مرجع.
- **خط سبز:** مرز هندسی نسخه کاری.
- فقط تجهیزات افزوده، حذف‌شده یا تغییرکرده در overlay اختلاف نمایش داده می‌شوند تا صحنه شلوغ نشود.
- تب Data Hub مرجع فعال، revision مرجع، نوع منبع، وضعیت داده، شمار اختلاف تجهیزات/اتصالات/داده و اختلاف شاخص‌های عددی را نشان می‌دهد.
- **ثبت وضعیت فعلی به‌عنوان مرجع جدید:** فقط با اقدام صریح کاربر و تأیید.
- **بازگردانی مدل کاری به مرجع:** تجهیزات، اتصالات، مدل، داده‌ها و projection حوزه‌ها را از مرجع بازسازی می‌کند. Run history حفظ می‌شود و نتایج متعلق به revisionهای پیشین به‌عنوان stale شناسایی می‌شوند.

## مقایسه عددی / Numeric comparison

SargazProjectStore.compareBaseline() compares:

- Equipment: additions, removals, name/type, capacity, availability, power, efficiency, enabled state, dimensions and position.
- Connections: additions, removals and declared rate changes.
- Data catalog: added, removed and modified records, including provenance/status fields.
- Aggregate asset indicators: enabled equipment count, sum of rated equipment capacities, and sum of capacity weighted by availability.
- Same-input capacity-network solver comparison: the exact same feed and target are run against the baseline equipment/link graph and the current working graph; throughput, bottleneck and delta are saved with both model snapshots and revision references.

**Important:** capacity sums are equipment-level indicators. They are not plant throughput, solved stream flow, reconciled mass balance, production forecast, or a validated process KPI. The existing capacity-network solver must be run separately for a throughput claim. The comparison UI labels this boundary explicitly. The same-input solver result is marked SCREENING_ONLY and is not a dynamic process simulation or a solved multi-stream DAG/mass balance.

## Geometry comparison boundary / محدوده مقایسه هندسی

The overlay uses detailed wireframe ghost meshes reconstructed from the **same master Three.js scene** and transformed against captured world-space bounds. It does not create a second renderer or a separate simplified mine. Amber geometry represents the reference state; green geometry represents the working state. If an asset has been removed or its type changed, the reference is shown as a bounds proxy rather than pretending the original mesh can be reconstructed.

Current geometry coverage is limited to equipment objects that exist in the canonical project and can be resolved in the master scene. It does not yet create a full baseline/working pair for survey surfaces, pit/underground solids, block models, stockpiles, roads, process streams, water networks, buildings or all detailed plant assets. A record in dataCatalog does not automatically create 3D geometry. Those domains need explicit, unit-aware geometry adapters and source-coordinate/CRS contracts before being visualized as real geometry.

## Data integrity and provenance / منشأ و اعتبار داده

- A baseline preserves the source datasetStatus; it never upgrades synthetic or assumed data to measured/approved.
- A legacy project is snapshotted as it exists at first baseline initialization. Do not describe it as the historical original unless the original owner data and survey are available.
- A newly imported verified dataset does not silently replace the baseline. Review it first, then explicitly promote it if it is the intended reference.
- Unknown or synthetic records remain marked as such. Baseline comparison is version comparison, not engineering validation.
- The baseline is protected from ordinary application saves, but the current persistence is browser localStorage, not a cryptographically immutable or centrally backed-up audit vault. Export the project JSON and retain owner-controlled source files for durable records.

## Tests / آزمون‌ها

- tests/test_baseline_model.mjs: first capture, baseline preservation under edits, added equipment, numeric deltas, explicit baseline promotion and reset.
- tests/browser-smoke.cjs: baseline world-bounds capture, detailed same-viewport reference/working geometry overlay, and a same-input capacity-solver delta.
- Browser emulation is not a physical Safari/iOS acceptance test.
- No real Sargaz calibration or physical-model acceptance is claimed by these tests.

## Next engineering integration

The next required layer is not another page. It is the shared engineering geometry/stream adapter contract:

1. Connect the DAG flowsheet to canonical equipment IDs, ports and links.
2. Persist each solved stream (value, unit, source, status, model revision, timestamp and uncertainty) as a versioned result.
3. Render reference and working stream/pipe states on the same scene, with delta labels and out-of-scope warnings.
4. Add survey/CRS-based geometry adapters for mine surfaces, benches, stockpiles and plant assets.
5. Re-run the same approved input set against both reference and working model and compare mass, metal, water, energy and throughput outputs only where a validated solver exists.

No live operational control, PLC/DCS writes, or real-site calibration is included.
