# سامانه دریافت بسته اطلاعات مهندسی / Expert Engineering Data Intake

## هدف / Purpose
یک قرارداد مشترک برای دریافت داده‌های هر معدن و کارخانه، بدون hard-code کردن اطلاعات یک سایت در هسته. هر بسته به یک Project ID متصل است و قبل از ورود به مدل کاری، منشأ، نسخه، کیفیت، واحدها، مجوز و نگاشت شناسه‌های آن بررسی می‌شود.

A shared intake contract accepts engineering evidence for any facility without embedding site-specific facts in the platform core. Every package is bound to one Project ID and is checked for provenance, revision, quality, units, approval and identity mapping before it can affect a Working Model.

## پنج نوع بسته / Five source-package types
1. **Survey/CAD:** CRS, datum, units, axis order, origin, tolerance and north reference; geometry is not transformed unless a reviewed coordinate transform is supplied.
2. **OEM equipment:** manufacturer, model, equipment tag, drawing/document revision, dimensions, connection interfaces, duty and evidence references. OEM values are not assumed from generic catalogues.
3. **PFD/P&ID:** equipment, stream, port and connection records; IDs and endpoints must be mapped to the project's registry; process engineers approve topology and units.
4. **Laboratory:** sample ID, source report, sample time, method, analyte, value, unit, detection limit, quality and target entity/stream mapping.
5. **Operational:** tag/asset ID, timestamp/time zone, value, unit, source system, quality/status and source revision. SCADA/Historian connection is not implied by upload.

## قرارداد اجرایی / Executable contract
- JSON schema: `site/data/engineering-source-package.schema.json`
- Runtime validator and import planner: `site/js/engineering-intake.js`
- Tests: `tests/test_engineering_intake.mjs`
- An adapter must explicitly implement `validate` and `transform`; no generic parser silently treats arbitrary file bytes as engineering truth.
- Import plans are atomic: any package error, project mismatch, duplicate package, unknown target or unapproved mapping produces zero mutations.
- A mapping marked approved must include target ID/type, approver and approval reference.
- Measured/entered values require explicit unit and timestamp. Quality classes distinguish measured, verified-document, operator-entered, estimated, synthetic and unknown.
- Package approval and record mapping approval are separate decisions.

## گردش‌کار متخصص / Expert workflow
1. Create a source package under the correct project and assign package ID, owner and source revision.
2. Attach files with stable file IDs, names, media types and preferably SHA-256 checksums.
3. Complete source-type-specific metadata, including CRS/units for Survey/CAD.
4. Extract candidate records into a review queue; keep original files immutable.
5. Resolve each external tag/ID against Asset, Stream, Port, Sample or other domain identities. Unknown or ambiguous matches remain pending.
6. Specialist approves/rejects the package and individual mappings with named approver and evidence reference.
7. Generate an atomic import plan. Only fully approved records can be applied to a Working Model revision.
8. Preserve source package, mapping decisions, import report and resulting model revision for audit/replay.

## تفکیک و امنیت / Isolation and security
- Every package has exactly one projectId. Cross-project import is rejected.
- Project-level authorization must be enforced by a secure backend before real confidential packages are stored. The current GitHub Pages app does not provide a secure private upload vault.
- Never put confidential OEM, production or lab files into a public repository. This PR stores contracts and tests only, not site documents.
- File hashes verify integrity, not engineering correctness.
- The assistant may help parse, map and explain records, but a designated specialist owns technical approval.

## وضعیت / Status
| Capability | Status |
|---|---|
| Five source types and package schema | Implemented |
| Runtime package validation | Implemented |
| CRS contract checks for Survey/CAD | Implemented |
| Project isolation and atomic import plan | Implemented |
| Explicit adapter registry interface | Implemented; no live format adapters yet |
| Actual DWG/DXF/PDF/CSV/XLSX/PI interfaces | Not implemented |
| Secure private file storage and access control | Blocked on backend/auth setup |
| Specialist approval UI and audit trail | Contract defined; UI/backend not implemented |
| Applying approved imports to all project domains | Not implemented; import plan only |

## اصل ایمنی مهندسی / Engineering safety rule
No coordinate, equipment property, process topology, laboratory result or operating value may be guessed or silently normalized. Missing units, source references, project identity or approvals must remain visible as validation errors or pending items.
