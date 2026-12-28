# قرارداد اجرایی EER / EER Runtime Contract

Date: 2026-12-28

## What changed / تغییرات
- Added `site/js/engineering-element-reference.js` as a read-only validation/projection layer over existing ProjectStore collections.
- Added EER audit for equipment, scene objects, connections, process ports, streams and Data Catalog parameter records.
- Added checks for duplicate IDs, unresolved equipment/port references, port ownership, parameter owner/field/unit, non-verified provenance and immutable simulation snapshot/revision consistency.
- Loaded EER in the existing application after ProjectStore and AssetRegistry. No new store, scene, persistence layer or data migration was introduced.
- Added automated contract tests covering valid and invalid relationships and non-destructive behavior.

## Compatibility and boundaries / سازگاری و مرزها
- Existing records are read only. The validator does not create IDs, infer relationships, rewrite records or promote data status.
- Legacy connections without explicit ports remain valid and are reported through the existing connection identity; ports are checked when present.
- Data Catalog rows are treated as the existing parameter records. Missing `entityRef` is a warning; unresolved explicit references are errors.
- Synthetic, assumed and unknown parameter records are warnings, not verified evidence.
- Scene-to-equipment links are validated only when explicit `equipmentRef`/`assetRef` exists. No name-based geometry mapping is inferred.
- Run validation checks snapshot/fingerprint and revision consistency; it does not claim solver reproducibility or engineering calibration.

## Status / وضعیت
- Step 1 audit: complete in PR #11.
- Step 2 runtime EER-1.0 validation layer: implemented in this PR.
- Step 3 full canonical port and parameter editing: not complete.
- Step 4 comprehensive Reference/Working/solver comparison: not complete.
- Step 5 CI and integration validation: pending PR checks.

No real Sargaz data was changed or engineering approval claimed.
