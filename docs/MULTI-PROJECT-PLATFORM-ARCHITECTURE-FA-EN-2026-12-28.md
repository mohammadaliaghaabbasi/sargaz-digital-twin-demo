# معماری پلتفرم چندپروژه‌ای دوقلوی دیجیتال صنعتی / Multi-Project Industrial Digital Twin Platform

## تصمیم محصول / Product decision
سرگز پروژهٔ مرجع و اولین نمونهٔ اجرایی است؛ اما هستهٔ نرم‌افزار به سرگز اختصاصی نیست. هر معدن یا کارخانه به‌صورت یک Project مستقل با هویت، مدل مرجع، مدل کاری، منابع داده، دامنه‌های مهندسی، نسخه‌ها، مجوزها و تاریخچهٔ جداگانه ثبت می‌شود.

Sargaz is the first reference implementation, not a hard-coded product identity. Every mine or plant is an independently registered Project with isolated identity, reference model, working model, data sources, engineering domains, revisions, permissions, and history.

## سه لایهٔ معماری / Three architectural layers
1. **Platform Core / هستهٔ پلتفرم:** lifecycle, identity, registry, provenance, coordinate contracts, data adapters, versioning, comparison, audit, access governance and solver orchestration.
2. **Facility Template / قالب نوع تأسیسات:** mine, mineral-processing plant, integrated mine+plant, manufacturing, utility or custom industrial facility. Templates provide optional domain modules and validation rules; they do not contain site facts.
3. **Project Instance / نمونهٔ پروژه:** site-specific geometry, equipment, process topology, measured data, operating assumptions, engineering approvals and solver parameters.

## مرز مدل‌ها / Model separation
- Reference Model: controlled baseline with evidence and approvals; protected from ordinary edits.
- Working Model: project-specific editable copy with revision history.
- Simulation Run: immutable snapshot bound to exact project ID, model revision, solver version, source-data revisions and input assumptions.
- No run may combine records from different projects unless an explicit comparison workflow imports approved aggregate metrics. No silent cross-project merge.

## ثبت پروژه / Project registration
The project definition contract is site/data/project-definition.schema.json; runtime validation is site/js/project-definition.js. Required concepts are stable unique projectId, project name, facility type, lifecycle state, independent reference and working model IDs, units and coordinate-contract reference, enabled domains, data-source register, governance owner, approvers, access mode and retention policy.

A source is not considered connected merely because a file was uploaded. Connected requires an explicit adapter ID. Source data must keep provenance, source revision, timestamp, units, quality and approval status in its own domain contract.

## متخصص چگونه پروژه را تکمیل می‌کند؟ / Expert-led project commissioning
1. Create a project and select facility type/template.
2. Upload source packages: survey/CAD/As-built, OEM drawings, PFD/P&ID, equipment register, laboratory data, operating logs, utilities, and production/economic data.
3. Assign each package owner, revision, date, units, coordinate reference, confidentiality and approval status.
4. Map source tags/IDs to project Asset/Stream/Port IDs. Unresolved or conflicting mappings are rejected for review, never guessed.
5. Have specialists validate geometry, equipment, process topology, mass balance, utilities, operating rules and uncertainty.
6. Build a Working model from approved evidence, keeping Reference protected.
7. Run simulations against exact revisions; display results on the same project scene and compare before/after.
8. Save an auditable project package with reports, assumptions, validation gaps and reproducible run snapshots.

The assistant can help interpret, normalize, map and model supplied information, but cannot certify engineering facts that have not been evidenced or approved by the responsible specialist.

## مقایسهٔ چند کارخانه / Multi-facility comparison
- Compare only explicitly selected and semantically compatible KPIs.
- Normalize units, time windows, production basis, feed grade, moisture, availability and boundary definitions before comparison.
- Show source quality, uncertainty, missing fields and comparability warnings beside each metric.
- Preserve each facility's independent project ID, model, data, permissions and revisions.
- Never compare raw values with different definitions as if they were equivalent.
- Cross-project comparison does not imply shared access to detailed source data; access control and aggregation must be enforced first.

## ماژول‌های دامنه / Domain modules
Geology, survey, mine planning, drilling/blasting, fleet/haulage, ROM/blending, crushing, grinding, flotation, thickening, filtration, tailings, water, energy, maintenance/reliability, HSE/environment, laboratory, economics, reporting and change management are optional modules. A project enables only the domains it needs. Domain modules share project identity and registry contracts but retain specialist schemas and solvers.

## وضعیت سرگز / Sargaz status
- Sargaz remains the first project instance; current synthetic geometry and conceptual process data remain labelled synthetic/unverified.
- Existing six-layer scene, scene-object operations, process links, reference/working/run separation and asset/domain audit are reusable platform capabilities.
- New project-definition runtime and schema provide the first executable multi-project boundary and validation tests.
- A complete multi-project workspace UI, persistent project catalogue, secure multi-user backend, import adapters and expert approval workflow are not yet implemented.
- Survey/As-built, OEM, PFD/P&ID, SCADA/Historian and validated operating data still require authorized source packages and specialist review.

## وضعیت اجرایی / Implementation status
| Capability | Status |
|---|---|
| Project identity and profile schema | Implemented in this change |
| Project isolation and comparison manifest validation | Implemented in this change |
| Sargaz first project instance | Existing project; evidence-limited |
| Full project catalogue and create/open/archive UI | Not implemented |
| Secure multi-user backend and access enforcement | Not implemented |
| Import adapters for external engineering systems | Not implemented |
| Specialist approval and sign-off workflow | Contract defined; workflow not implemented |
| Cross-facility KPI normalization and comparison UI | Contract defined; engine/UI not implemented |

## اصول غیرقابل مذاکره / Non-negotiable rules
- Never fabricate site geometry, OEM detail, operating values or engineering approvals.
- Never silently merge IDs, inventories, streams, units, coordinate systems or project data.
- Every simulation run must identify its project and exact model/data revisions.
- Every displayed comparison must expose metric definitions, units, basis, time window, provenance and uncertainty.
- Project-specific extensions must not break the shared core or another facility's data.
