# Sargaz Digital Twin — Public Demonstrator

A browser-based, conceptual demonstration of a copper–zinc mineral-processing workflow.

**Open the live demo:** https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/

## Primary user journey

1. **Plant view** — open the [3D mine-to-plant scene](https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/), rotate and zoom, choose a plant area, and tap equipment to inspect its description.
2. **Engineering lab** — use the [guided engineering lab](https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/lab.html) to define the question, enter only the relevant inputs, validate them, run a screening calculation, inspect warnings, save runs locally, and export JSON.
3. **Mine operations** — open the [mine operations module](https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/mine.html), change haulage fleet assumptions, and see how ROM supply is constrained by the shared plant capacity network.
4. **Studio** — edit baseline equipment, connect process nodes, define feed/product boundaries, and compare scenarios on the shared capacity network.
5. **Evidence** — consult the parameter register for reported facts, synthetic placeholders, unknowns, source quality, and proposed sampling points.

The legacy `simulation.html` URL redirects to the guided lab.

## Quality assurance

The Persian [laboratory QA and acceptance matrix](docs/qa-acceptance-matrix-fa.md) records automated coverage, manual browser checks, known limitations, and acceptance criteria. The [user acceptance test guide](docs/user-acceptance-test-fa.md) provides a reproducible nine-step test sequence.

## Engineering consulting scope

The Persian [mine-to-product consulting scope and module specification](docs/consulting-scope-and-module-spec-fa.md) defines the real consulting workflow, sampling and laboratory testwork menu, 22 product modules, model-engine boundaries, advisor decision-card requirements, and staged development priorities. It is a target specification, not a claim that every module is already implemented.

## Engineering tests currently implemented

- Measured-stream dry-solids and Cu/Zn balance, raw residuals, and weighted least-squares reconciliation of four mass flows (assays treated as fixed).
- Effective capacity and bottleneck screening.
- Single-equipment downtime screening.
- Recovery sensitivity using user-entered recoveries.
- Sequential thickener/filter water-recovery balance.
- Side-by-side capacity scenario comparison on the same series/parallel topology.
- Laboratory QA/QC screening for blanks, certified reference material (CRM), and duplicate precision.

The evidence page also exposes a provenance-aware parameter register and proposed sample/measurement points; proposed points are not installed tags. These are transparent screening calculations, not a calibrated mineral-processing simulator. They do not model assay uncertainty/covariance in reconciliation, flotation kinetics, liberation, comminution size distributions, thickener settling, filter cycles, process recycle convergence, dynamic inventories, or economic optimization.

## Data integrity and safety

This is **not** an as-built model, calibrated plant simulator, live digital twin, or operational control system. The 3D equipment positions, dimensions, and illustrative capacities are synthetic placeholders. Publicly reported nameplate figures are not measured current production. Unknown site geometry and equipment details remain unknown; no plant boundary or surveyed equipment coordinates are fabricated.

Every engineering-lab default is labelled SYNTHETIC. Replace these with owner-approved and traceable data, then calibrate and independently validate the relevant models before engineering use. No PLC/DCS connection or write/control capability exists. Any future data integration must be authorized, security-reviewed, and read-only.

## Supporting technical pages

- [3D mine operations](https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/mine.html)
- [Plant development studio](https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/studio.html)
- [Flowsheet prototype](https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/flowsheet.html)
- [Evidence dossier](https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/evidence.html)
- [Simulation methodology and assumptions](site/simulation-methodology-fa.md)
- Python engine: `simulation/integrated_twin.py`; run with `python -m simulation.integrated_twin`.
- Tests: `python -m unittest discover -s tests -v`.

## Run locally

Serve the `site/` directory using any static HTTP server. Do not open HTML files directly with `file://`, because browsers block JSON fetch requests.

## License

No license is granted by this demonstration repository unless a separate LICENSE file is added.


## Public site update — 2026-12-26
- The homepage now displays a compact source-backed mine/plant facts panel.
- The evidence register adds the historical monthly Cu/Zn concentrate figures quoted in a November 2024 site-visit report. These remain historical media-reported figures, separate from 2024/2025 nameplate capacity.
- The public 3D renderer now disables antialiasing/shadows on small-GPU/mobile profiles and caps rendering at 24 FPS on mobile / 30 FPS on desktop. Animation pauses while the document is hidden.
- Browser smoke coverage now checks the facts panel and historical evidence entry.
- Runtime status: changes committed; the GitHub Actions run must pass before the update is called verified.

- The mine page now displays the published VMS host-rock/mineralogy evidence and explicitly labels the open-pit scene, benches, roads, and fleet as synthetic placeholders because the actual mining method is not established by public sources.
- Both 3D pages cap frame rate and stop scheduling animation frames while the browser tab is hidden; small-GPU/mobile profiles use lower pixel ratio and no shadow maps.
- Added a Python data-integrity test for source references, historical-vs-nameplate separation, geology fields, and mine-model disclaimers.
