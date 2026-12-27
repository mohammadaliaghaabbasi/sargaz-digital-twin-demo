# Cross-domain impact & engineering-scope governance | کنترل اثرات بین‌حوزه‌ای و محدوده مهندسی

**Status / وضعیت:** Governance foundation implemented in the public demonstrator. This is not a claim that all 22 engineering domains have validated solvers.

## What changed / چه چیزی اضافه شد
- A single read-only governance layer is loaded inside the central 3D workspace; it does not create another application page or renderer.
- Every project revision event is diffed against the prior in-memory project snapshot. Equipment, process links, feed/product boundaries, mine inputs, data records, scenarios, and domain records are detected.
- A dependency graph computes downstream domains that may be affected. These are impact flags, not automatic recalculation of unsupported physical models.
- The shared project store records a revisioned change ledger in the browser-local project (last 100 entries), including changed domains, impacted domains, reasons, and critical/high warning codes.
- The existing Data Hub integrity panel displays severity counts, latest change, impacted domains, data/model scope warnings, solver coverage, and run snapshots that are no longer current. Its expandable history shows the latest 20 revisioned changes; the project ledger retains up to 100. There is one canonical panel and one canonical integrity engine.
- Scope checks cover synthetic/unknown values applied to calculations, measured/approved data without provenance, reversed validity dates, assumed values used by solvers, process links exceeding registered equipment capacity, conceptual geometry, and data domains without a connected solver adapter.
- The API `window.SargazIntegrityEngine.analyze(project, previousProject)` supports deterministic checks; `changedDomains` and `expandAffected` expose the dependency impact graph.

## Impact graph / گراف وابستگی
The graph is declared in `site/js/system-integrity-engine.js` as `DEPENDENCIES`. Examples:
- Site/GIS → geology, mine planning, fleet, HSE/environment.
- Geology → mine planning, drilling/blasting, ROM/blending, flotation.
- Mine planning → drilling/blasting, fleet, simulation, economics.
- Fleet → ROM/blending, process, utilities, economics.
- Process → mass balance, comminution, flotation, dewatering, utilities, simulation.
- Laboratory → geology, mass balance, flotation.
- Mass balance → flotation, dewatering, reporting.
- Utilities/reliability/HSE/economics/simulation → their downstream decision, risk, reporting and change-management domains.
- Change management and integrations have broad reverse-impact edges because their changes can affect multiple source domains.

The UI distinguishes **changed domains** from **impacted domains**. A downstream domain is not silently recalculated unless an actual solver adapter exists.

## Current adapter coverage / اتصال واقعی موتورهای محاسباتی
| Domain | Current adapter | Status and boundary |
|---|---|---|
| Fleet | Mine haulage event model | Screening; no calibrated routes, shift dispatch or real fleet feed |
| Assets | Shared capacity network | Partial; supported equipment fields influence capacity calculations |
| Process | Shared capacity network | Partial; capacity graph is shared, but the DAG mass-balance solver is not yet a full scene-backed process adapter |
| Mass balance | Four-stream reconciliation | Screening; limited covariance/uncertainty and stream coverage |
| Flotation | Recovery sensitivity | Screening only; no kinetics or validated testwork model |
| Dewatering | Sequential water recovery | Screening only; no physical thickener/filter model |
| Laboratory | Basic blank/CRM/duplicate QA/QC | Screening; no full LIMS chain-of-custody |
| Simulation | Scenario/capacity engine | Partial; no comprehensive dynamic process/reliability simulation |
| Advisor | Rule-based screening | Screening only; no validated root-cause or cost model |
| Reporting | Local JSON/CSV exports | Output adapter only; no full KPI/PDF reporting engine |
| Remaining stored-only domains | No calculation solver | Data can be catalogued/projected, but does not yet change engineering calculations |

**Important:** The central 3D scene can overlay canonical equipment connections and declared link limits, but this is topology visualization only—not solved stream flow. The separate DAG solver in `flowsheet.html` still uses its sample flowsheet JSON and remains separate from the canonical central 3D equipment model. The governance panel explicitly reports this gap rather than pretending it is integrated.

## Severity policy / سیاست شدت هشدار
- **critical:** blocking input/provenance issue (e.g. synthetic/unknown value applied to a model, measured data without provenance, no equipment). Do not treat affected output as valid until corrected.
- **high:** strong warning or out-of-scope condition (e.g. unsupported binding, process cycle, incomplete approval, flow above registered equipment capacity). Review before relying on output.
- **medium:** model/data limitation or assumption (e.g. conceptual geometry, uncalibrated dataset, assumed inputs, data stored without a solver adapter). Output remains screening-only.
- **info:** system boundary or informational note (e.g. no operational PLC/DCS control).

## Revision and result validity / اعتبار نسخه نتایج
Runs are stored with the project revision used to calculate them. Because saving the run itself increments the project revision once, the governance layer compares a run to the immediately preceding revision. A later model/data change makes the old run stale. The UI reports the stale count; it does not rewrite historical results.

## Persistence and limitations / ذخیره‌سازی و محدودیت
- Project state, the revisioned change ledger (last 100 entries), and run history are browser-local. There is no shared cloud audit, multi-user locking, RBAC, or server-side immutable event log.
- The dependency graph is a conservative engineering impact map. It is not a substitute for discipline-specific sign-off, safety analysis, design codes, or calibrated process models.
- The public model remains conceptual/synthetic until owner-approved survey, geological, OEM, laboratory, process, water, energy, maintenance, HSE and economic records are entered and independently validated.
- No PLC/SCADA write path or operational command capability is introduced.
- A scope warning does not prove a physical failure; it explains why the current model cannot support the requested claim or calculation.

## Verification / آزمون
Regression test: `tests/test_governance_engine.mjs` checks impact propagation, stale-run handling, provenance blocks, conceptual geometry warnings, and missing solver-adapter notices. Browser-level UI and real device verification are still required before claiming production readiness.
