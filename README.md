# Sargaz Digital Twin — Public Demonstrator

A browser-based, conceptual demonstration of a copper–zinc mineral-processing workflow.

**Open the live demo:** https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/

## وضعیت واقعی یکپارچگی رابط — 2026-12-27

**ورودی اصلی و تنها viewport سه‌بعدی:** [Workspace یکپارچه](https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/).

- نمای اصلی معدن تا کارخانه در `index.html` تنها مرجع Scene/Renderer است.
- پنل‌های تجهیزات، عملیات معدن، آزمایشگاه و مقایسه سناریو داخل همان صفحه و همان viewport هستند.
- مسیرهای قدیمی `mine.html`، `studio.html`، `editor.html` و `lab.html` به حالت متناظر Workspace هدایت می‌شوند؛ renderer موازی نمی‌سازند.
- `SargazSceneAPI` امکان انتخاب/تمرکز، افزودن/ویرایش/حذف، تغییر ابعاد و ظرفیت، جانمایی با preview/confirm، اتصال تجهیزات، تعیین endpointهای خوراک/محصول، کنترل لایه و نمایش ناحیه مرتبط با نتیجه آزمون را روی صحنه اصلی فراهم می‌کند.
- مدل پروژه اکنون schema v2 و یک registry مشترک برای ۲۲ حوزه دارد؛ ظرف‌های داده هر حوزه زیر یک revision مشترک قرار دارند. این زیرساخت، به‌تنهایی به معنای تکمیل موتورهای مهندسی نیست.
- پنل «داده‌ها» امکان ثبت/ویرایش/حذف داده مهندسی، ثبت منبع و زمان و تأییدکننده، ورود JSON/CSV، خروجی JSON/CSV، قالب متخصص چندحوزه‌ای، ثبت کیفیت QA و عدم‌قطعیت را فراهم می‌کند. پارامترهای پشتیبانی‌شده تجهیزات فقط با انتخاب صریح «اعمال به مدل» وارد مدل ظرفیت/دارایی می‌شوند؛ سایر رکوردها نیز از دفتر مرکزی به‌صورت projection در دامنه متناظر از project.domains قابل خواندن‌اند.
- پروژه دارای undo/redo نسخه‌دار، import/export JSON و تاریخچه محلی آزمون‌هاست؛ این تاریخچه فقط در همان مرورگر/دستگاه است.
- ابزار مشاور از موتور سناریو برای غربالگری گلوگاه و پیشنهادهای اولیه استفاده می‌کند؛ پیشنهاد، تصمیم مهندسی قطعی نیست.
- موتور رویدادگسسته ساده معدن در همان Workspace اجرا می‌شود؛ تعداد کامیون‌های نمایشی و سرعت مسیر حمل به سناریوی ناوگان وصل شده و خوراک ROM به موتور ظرفیت شبکه کارخانه تحویل می‌شود.
- پنل آزمایشگاه آزمون ظرفیت، توقف تجهیز، حساسیت بازیابی Cu/Zn، بازیابی آب، reconciliation چهار جریان جرم و QA/QC بلانک/CRM/تکراری را اجرا و با snapshot نسخه‌دار ذخیره می‌کند.
- حل‌گر تخصصی DAG در `site/js/dag-process-engine.js` اکنون از تجهیزات، اتصالات و مرز خوراک مدل مشترک Workspace استفاده می‌کند؛ خروجی جریان‌های جامد/آب/Cu/Zn روی همان viewport مرکزی و اتصالات واقعی مدل کاری نمایش داده می‌شود. مدل مرجع و مدل کاری با ورودی یکسان حل و اختلاف عددی ثبت می‌شود. حل‌گر ظرفیت شبکه همچنان موتور جداگانه‌ای است و نتایج دو موتور با هم خلط نمی‌شوند. `flowsheet.html` مسیر قدیمی را به پنل آزمون همین Workspace هدایت می‌کند.
- کنترل‌گر «اثر تغییرات و محدوده مهندسی» در همان Workspace اضافه شده است: تغییرات تجهیز، اتصالات، داده، سناریو و حوزه‌ها را ردیابی می‌کند؛ حوزه‌های وابسته را از گراف اثرات استخراج می‌کند؛ نتایج قدیمی را مشخص می‌کند و خطا/هشدار/اطلاع را برای داده خارج از محدوده یا موتورهای متصل‌نشده نمایش می‌دهد. این گراف اثرات به‌تنهایی solver جدید یا recalculation فیزیکی برای حوزه‌های فاقد adapter ایجاد نمی‌کند.
- هر پروژه یک مدل مرجع محافظت‌شده و یک مدل کاری دارد. مقایسه هندسی با مش‌های wireframe کهربایی/سبز در همان صحنه اصلی انجام می‌شود؛ مقایسه عددی تغییرات تجهیزات/اتصالات/داده و اجرای موتور ظرفیت با ورودی یکسان روی مرجع و مدل کاری را ثبت می‌کند. baseline اولیه همچنان وضعیت synthetic/conceptual را حفظ می‌کند.

این تغییر، یکپارچگی رابط و مسیر نمونه مصنوعی را هدف می‌گیرد؛ به معنی تکمیل همه ۲۲ ماژول دامنه مشاوره یا ساخت یک دوقلوی دیجیتال عملیاتی نیست.

## مدل داده مرجع

[قرارداد مدل داده یکپارچه ۲۲ حوزه](docs/CANONICAL-22-DOMAIN-MODEL-FA-EN.md) ساختار schema v2، حوزه‌ها، منشأ داده و مرزهای اعتبارسنجی را تعریف می‌کند. [راهنمای ورود داده واقعی متخصص](docs/EXPERT-DATA-IMPORT-GUIDE-FA-EN.md) ساختار CSV/JSON، شناسه حوزه‌ها، واحدها و مدارک لازم برای تبدیل demonstrator به twin معتبر را شرح می‌دهد. قالب قابل دانلود نیز از پنل Data Hub در دسترس است.

## Quality assurance

The Persian [laboratory QA and acceptance matrix](docs/qa-acceptance-matrix-fa.md) records automated coverage, manual browser checks, known limitations, and acceptance criteria. The [user acceptance test guide](docs/user-acceptance-test-fa.md) provides a reproducible nine-step test sequence.

## Engineering consulting scope

The [latest unified-workspace delivery report](docs/UNIFIED-WORKSPACE-DELIVERY-REPORT-2026-12-27.md) records commits, CI evidence, deployment and remaining gaps.

The [22-module implementation status matrix](docs/22-module-status-matrix-fa-en.md) distinguishes delivered, screening, partial, open, and data-gated capabilities.

The [cross-domain impact and engineering-scope governance](docs/CROSS-DOMAIN-IMPACT-AND-SCOPE-GOVERNANCE-FA-EN.md) documents the dependency graph, change-impact panel, severity rules, stale-run detection, and the domains that still lack solver adapters.

The [Sargaz canonical DAG integration report](docs/DAG-CANONICAL-INTEGRATION-2026-12-27-FA-EN.md) records solver-to-project and solver-to-scene integration, reference/working comparison, and acceptance boundaries. The [reference and working-model contract](docs/REFERENCE-AND-WORKING-MODEL-FA-EN.md) documents the protected baseline, live 3D geometry overlay, numeric deltas, explicit baseline promotion/reset, and current geometry coverage boundaries.

The Persian [mine-to-product consulting scope and module specification](docs/consulting-scope-and-module-spec-fa.md) defines the real consulting workflow, sampling and laboratory testwork menu, 22 product modules, model-engine boundaries, advisor decision-card requirements, and staged development priorities. It is a target specification, not a claim that every module is already implemented.

## Engineering tests currently implemented

- Measured-stream dry-solids and Cu/Zn balance, raw residuals, and weighted least-squares reconciliation of four mass flows (assays treated as fixed).
- Effective capacity and bottleneck screening.
- Single-equipment downtime screening.
- Recovery sensitivity using user-entered recoveries.
- Sequential thickener/filter water-recovery balance.
- Side-by-side capacity scenario comparison on the same series/parallel topology.
- Laboratory QA/QC screening for blanks, certified reference material (CRM), and duplicate precision.

The browser-side JavaScript engines and the Python reference engine are separate implementations; numerical parity is not assumed until explicit cross-engine regression tests are added. JSON project export and CSV run-history export are available; PDF reporting is not yet implemented.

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


## Global capability benchmark / مقایسه با سامانه‌های جهانی

- [Global Capability Benchmark (FA/EN)](docs/GLOBAL-CAPABILITY-BENCHMARK-FA-EN-2026-12-27.md) — مقایسه مستند با Hexagon, GEOVIA, ABB, AVEVA و Bentley و نقشه راه شکاف قابلیت‌ها.


- [Cross-domain integrity & change impact (FA/EN)](docs/CROSS-DOMAIN-INTEGRITY-AND-CHANGE-IMPACT-FA-EN.md) — change ledger, impact propagation, boundary warnings, adapter coverage and remaining integration gaps.
