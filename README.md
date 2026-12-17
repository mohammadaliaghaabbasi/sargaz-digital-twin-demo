# Sargaz Digital Twin — Public Demonstrator

A browser-based, conceptual demonstration of a copper–zinc mineral-processing digital-twin workflow.

**Open the live demo:** https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/

## Included
- Interactive conceptual 3D plant view and equipment editor.
- Scenario controls for a simplified steady-state mass/metal/water balance.
- A graph-based sample flowsheet laboratory.
- Evidence dossier separating publicly reported facts, engineering inference, synthetic placeholders, and unknowns.
- Persian methodology, validation limits, readiness notes, management brief, and data-request checklist.

## Data integrity and safety
This is **not** an as-built model, calibrated plant simulator, live digital twin, or operational control system. The 3D equipment positions, dimensions, and illustrative capacities are synthetic placeholders. Publicly reported nameplate figures are not measured current production. Unknown site geometry and equipment details remain unknown; no plant boundary or surveyed equipment coordinates are fabricated.

No PLC/DCS connection or write/control capability exists. Any future data integration must be authorized, security-reviewed, and read-only.

The private engineering repository remains separate. This public repository contains only the demonstration website, synthetic sample model, and selected public-evidence material.

## Run locally
Serve the `site/` directory using any static HTTP server. Do not open the HTML files directly with `file://`, because the browser blocks JSON fetch requests.

## License
No license is granted by this demonstration repository unless a separate LICENSE file is added.


## Integrated synthetic simulator
- [Interactive mine-to-plant scenario lab](https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/simulation.html)
- [3D mine operations](https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/mine.html)
- [Simulation methodology and assumptions](https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/simulation-methodology-fa.md)
- Python engine: `simulation/integrated_twin.py`; run with `python -m simulation.integrated_twin`.
- Tests: `python -m unittest discover -s tests -v`.
- All default parameters are SYNTHETIC and must be replaced with owner-approved data before operational use.
