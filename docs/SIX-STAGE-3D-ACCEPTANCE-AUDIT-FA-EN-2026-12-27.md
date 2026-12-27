# ممیزی و پذیرش شش‌مرحله‌ای مدل سه‌بعدی سرگز
# Sargaz Six-Stage 3D Model Acceptance Audit

**تاریخ / Date:** 2026-12-27  
**مبنای ممیزی / Audited revision:** `e80d71c3b5ea28d97f5c05237a7ce34709920073`  
**دامنه / Scope:** مخزن عمومی `sargaz-digital-twin-demo` فقط.  
**قاعده / Rule:** قابلیت نرم‌افزاری، دادهٔ واقعی معدن، و پذیرش روی دستگاه فیزیکی سه نوع مدرک جدا هستند. سبز بودن CI جای دادهٔ As-built یا آزمون میدانی را نمی‌گیرد.

## نتیجهٔ اجرایی / Executive result

این ممیزی، هستهٔ نرم‌افزاری Workspace، مدل مرجع/کاری و مسیر حل‌گر را موجود و قابل آزمون می‌داند؛ اما شش مرحله را به‌صورت یک‌جا «تکمیل نهایی عملیاتی» اعلام نمی‌کند. چند پیش‌نیاز بیرونی در اختیار این مخزن نیست: نقشه‌برداری تأییدشده، Equipment List واقعی، مدار فرآیندی مصوب، داده‌های اندازه‌گیری‌شده، تأیید مالک و آزمون Safari روی دستگاه واقعی.

| مرحله | وضعیت کد | شواهد قابل بازبینی | مانع/مرز باقی‌مانده |
|---|---|---|---|
| 01 — ممیزی و قفل مرجع / Reference audit & lock | **انجام‌شده برای قرارداد نرم‌افزار؛ مرجع واقعی تأییدنشده** | `modelBaseline`، `sourceKind`، `sourceRevision`، حفظ baseline در save عادی، مقایسه و reset؛ آزمون `test_baseline_model.mjs` | baseline اولیه synthetic/conceptual است؛ ثبت آن به معنی مرجع As-built نیست. |
| 02 — هندسه و مقیاس / Geometry & scale | **جزئی / داده‌محور و مسدود برای هندسه واقعی** | قفل موجودی دارایی‌ها، شناسه‌ها و ابعاد نمایشی؛ صحنه مرکزی Three.js؛ دادهٔ `plant-layout.synthetic.json` | همهٔ مختصات و ابعاد چیدمان کارخانه placeholder و local arbitrary هستند؛ مقیاس نقشه‌برداری‌شده، CRS، سطوح معدن، جاده‌ها و LOD مهندسی/جزئیات واقعی موجود نیستند. تولید هندسه واقعی بدون فایل survey/CAD و مشخصات سازنده جعل داده خواهد بود. |
| 03 — اتصال داده، تجهیز و صحنه / Data-to-scene integration | **انجام‌شده برای registry و مسیرهای پشتیبانی‌شده؛ جزئی برای هندسهٔ کل سایت** | `SargazProjectStore`، `SargazSceneAPI`، شناسه مشترک تجهیزات و اتصالات، همگام‌سازی viewport، کنترل اثر تغییرات | هر رکورد Data Catalog خودکار هندسه تولید نمی‌کند؛ adapterهای survey، زمین‌شناسی، بلوک‌مدل، stockpile، آب/برق و ساختمان‌ها هنوز کامل نیستند. |
| 04 — مدل کاری، نسخه و بازگشت / Working model & versioning | **انجام‌شده در محدوده مرورگر محلی** | کپی مرجع/کاری، ویرایش، undo/redo، import/export، baseline promotion/reset، snapshotهای مدل در اجرای DAG | persistence مبتنی بر localStorage است؛ vault غیرقابل‌دستکاری، backend چندکاربره، کنترل دسترسی و audit trail ابری وجود ندارد. تاریخچهٔ محلی جای پشتیبان‌گیری سازمانی را نمی‌گیرد. |
| 05 — حل‌گر و نمایش نتایج / Solvers & 3D results | **انجام‌شده برای DAG و ظرفیت غربالگری؛ سایر حوزه‌ها جزئی یا data-gated** | حل مستقل مرجع/کاری با ورودی یکسان، snapshotهای run، residualهای جامد/آب/Cu/Zn، نمایش جریان‌ها و رد overlay قدیمی روی همان viewport؛ تست DAG و browser smoke | recycle/dynamic/kinetics، کالیبراسیون، مدل‌های کامل انرژی/آب/معدن و حل‌گرهای حوزه‌های data-gated تکمیل نیستند. مدار Zn و مسیرهای seed باید با flowsheet واقعی تأیید شوند؛ Ag/Au محاسبه نمی‌شوند. |
| 06 — آزمون یکپارچه و پذیرش / Integrated QA & acceptance | **CI موفق؛ پذیرش واقعی دستگاه/معدن باز** | کیفیت سایت، تست‌های Python/Node، browser smoke در Chromium desktop و mobile emulation، استقرار Pages | Safari واقعی iOS/macOS، Android واقعی، عملکرد روی سخت‌افزار ضعیف، تطبیق As-built و validation مستقل فرآیند انجام نشده‌اند. |

## شواهد اجرایی / Current CI evidence

روی revision ممیزی‌شده `e80d71c3b5ea28d97f5c05237a7ce34709920073`:

- Public site quality checks: run `52092766759` — **success**
- GitHub Pages deployment: run `52092766801` — **success**

روی merge commit قبلی `59828d3e90d1f38751a0c9b3a5916e21624ef67d`:

- Site validation: `52092641421` — **success**
- Browser smoke: `52092641441` — **success**
- Integrated simulator: `52092641493` — **success**
- Pages deployment: `52092641468` — **success**

این شواهد فقط همان تست‌های خودکار را ثابت می‌کنند؛ به معنی پذیرش Safari واقعی یا تأیید داده و هندسهٔ معدن نیستند.

## تصمیم هندسی و مرجع / Geometry and reference decisions

1. **یک صحنه، یک renderer، یک registry.** صفحات قدیمی باید فقط به Workspace مرکزی هدایت شوند.
2. **مرجع محافظت‌شده و کاری قابل ویرایش.** baseline فقط با اقدام صریح کاربر ارتقا یابد؛ هر Run باید revision و snapshot دقیق مدل/داده/ورودی را نگه دارد.
3. **طبقه‌بندی وضعیت هندسه اجباری است:** `CONCEPTUAL`, `SYNTHETIC`, `DESIGN`, `AS_BUILT`, `SURVEYED`, `OPERATING`. این‌ها قابل جایگزینی با یکدیگر نیستند. در حال حاضر فقط placeholder/conceptual برای بخش عمده چیدمان قابل اثبات است.
4. **LOD فقط پس از منبع معتبر:** LOD1 برای حجم کلی، LOD2 برای هندسه مهندسی، LOD3 برای جزئیات سازنده. تا وقتی مدل سازنده/CAD و محدودیت مجوز دریافت نشده، LOD2/3 واقعی نباید با هندسه ساختگی پر شود.
5. **قرارداد مختصات قبل از مدل زمین:** CRS، datum، واحد، مبدأ محلی، محورهای تبدیل و خطای مجاز باید از نقشه‌بردار/مالک تأیید شوند. `local arbitrary demo coordinates` مختصات معدن نیست.
6. **شناسه‌ها پایدار بمانند:** تبدیل CAD/IFC/STEP به GLB نباید ID تجهیز، اتصال، پورت یا رابطهٔ مهندسی را از بین ببرد.

## تست پذیرش سرتاسری / End-to-end acceptance protocol

سناریوی زیر معیار عبور نسخه نرم‌افزاری است و باید در Browser Smoke اجرا شود:

1. باز کردن baseline و ثبت revision/sourceKind/status.
2. ساخت/ویرایش Working بدون تغییر baseline.
3. تغییر ظرفیت تجهیز و مشاهده همان ID در registry و viewport؛ بدون renderer موازی.
4. تغییر اتصال یا حذف تجهیز و مشاهده هشدار/اثر وابسته.
5. اجرای DAG و ظرفیت با ورودی یکسان روی Reference و Working؛ ذخیره snapshotها و residualها.
6. نمایش جریان و تجهیز محدودکننده روی همان scene؛ رد نتیجه stale پس از تغییر revision.
7. refresh و بازیابی پروژه، Run history و baseline.
8. reset مدل کاری به baseline و اثبات عدم تغییر baseline و حفظ سوابق Run.
9. اجرای desktop/mobile Chromium؛ سپس آزمون Safari و دستگاه واقعی به‌عنوان پذیرش دستی جداگانه.

## ورودی‌های لازم برای بستن موارد بیرونی / Owner-supplied closure evidence

- نقشه‌برداری معدن و کارخانه با CRS/datum، سطح زمین، پیت/زیرزمین، benchها، جاده‌ها، stockpileها و نقاط کنترل.
- Equipment List مصوب شامل tag، سازنده، مدل، ابعاد، ظرفیت نامی، توان، پورت‌ها، موقعیت و وضعیت بهره‌برداری.
- PFD/P&ID و فهرست streamها با مبنای واحد، جهت، split/recycle و مرزهای خوراک/محصول.
- داده‌های زمانی اندازه‌گیری‌شده و آزمایشگاهی، منبع، timestamp، واحد، uncertainty، QA/QC و تأییدکننده.
- مدل‌های CAD/IFC/STEP/GLB با مجوز استفاده و ارتباط پایدار با asset ID.
- تأیید کتبی مالک/نمایندهٔ فنی برای استفاده از داده‌ها و معیارهای validation.
- آزمون Safari/iOS و Android روی دستگاه فیزیکی و ثبت نسخه مرورگر/سیستم/نتیجه.

## وضعیت نهایی / Final disposition

**قابل اعلام به‌عنوان تکمیل‌شده:** هستهٔ یکپارچه نرم‌افزاری، baseline/working workflow محلی، مقایسهٔ مرجع/کاری، اتصال DAG و نمایش جریان در صحنه مرکزی، regression/CI ثبت‌شده.

**نباید تکمیل‌شده اعلام شود:** هندسه واقعی As-built، مدل زمین و مختصات survey، LOD مهندسی/سازنده، کالیبراسیون فرآیند سرگز، حل‌گرهای کامل همه حوزه‌ها، backend سازمانی چندکاربره، پذیرش Safari واقعی و اعتبارسنجی مستقل.

این مرزبندی نقص پنهان نیست؛ فهرست صریح شواهدی است که برای تبدیل demonstrator فعلی به digital twin معتبر عملیاتی باید از مالک و متخصصان معدن دریافت و آزمون شود.
