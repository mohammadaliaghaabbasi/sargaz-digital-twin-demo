# گزارش تحویل Workspace یکپارچه / Unified Workspace Delivery Report

تاریخ / Date: 2026-12-27  
مخزن / Repository: `mohammadaliaghaabbasi/sargaz-digital-twin-demo`  
آخرین commit وضعیت قبل از گزارش / Status baseline commit: `161b51a7a07cdc0542d6d455d09f8388ad7a6fda`
commit گزارش / Report commit: `31fd4076748627d830330d4d27e9c8623637afa3`  
آخرین commit کد Workspace / Latest workspace code commit: `9a7f0851027c69a0cd62a89595a4a0ec92318217`  
commit تست مرورگر / Browser-smoke test commit: `87ffc8d7c4ecd6150660c43145adfb46fe3bef05`

## نتیجه تحویل / Delivery result

نسخه عمومی اکنون یک Workspace مرکزی دارد. صفحه `index.html` تنها viewport سه‌بعدی اصلی را میزبانی می‌کند. مسیرهای `mine.html`، `studio.html`، `editor.html` و `lab.html` به حالت‌های Workspace هدایت می‌شوند؛ برای این مسیرها renderer سه‌بعدی موازی وجود ندارد.

### قابلیت‌های اجراشده / Implemented capabilities

1. **Scene API:** نسخه `UWS-02` با انتخاب/تمرکز تجهیز، کنترل لایه، افزودن/ویرایش/حذف، وضعیت فعال/غیرفعال، ظرفیت، availability، ابعاد، مختصات و preview/confirm جانمایی.
2. **Project model:** اتصال تجهیزات، حذف وابستگی‌ها، تعیین endpointهای خوراک و محصول، revision، undo/redo محلی، import/export JSON و تاریخچه اجرا.
3. **Mine-to-plant:** موتور رویدادگسسته ساده ناوگان معدن؛ تعداد کامیون‌ها و سرعت حرکت کامیون‌های نمایشی از ورودی سناریو اثر می‌گیرد؛ خوراک ROM به موتور ظرفیت شبکه کارخانه تحویل می‌شود.
4. **Engineering tests:** ظرفیت، توقف تجهیز، حساسیت بازیابی Cu/Zn، بازیابی آب تیکنر/فیلتر، موازنه جرم/فلز چهار جریان و QA/QC بلانک/CRM/تکراری.
5. **Scenario/advisor:** مقایسه ظرفیت مبنا/پیشنهاد روی یک snapshot، ذخیره سناریو و کارت مشاور غربالگری با کیفیت شواهد، فرض‌ها، گزینه‌ها، اثر، ریسک، آزمون بعدی و نیاز به تأیید انسانی.
6. **Reporting:** export پروژه به JSON و تاریخچه اجرا به CSV.
7. **Traceability:** ثبت revision، ورودی‌ها، نتیجه و وضعیت SYNTHETIC در تاریخچه مرورگر.

## آزمون و انتشار / Tests and deployment

| آزمون | نتیجه | Commit/Run |
|---|---|---|
| Browser Smoke desktop + mobile emulation | PASS | [Run 52069027836](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52069027836) · `87ffc8d` |
| Integrated Simulator Tests | PASS | [Run 52069027859](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52069027859) · `87ffc8d` |
| Public Site Quality Checks | PASS | [Run 52069061864](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52069061864) · `ad4422d` |
| Site Validation | PASS | [Run 52068843541](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52068843541) · `cf2805d` |
| GitHub Pages Deployment | PASS | [Run 52069061841](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52069061841) · `ad4422d` |

Browser smoke موارد افزودن/ویرایش/حذف، جانمایی، اتصالات، endpointها، undo/redo، اجرای معدن، آزمون‌های مهندسی، مقایسه/مشاور، export CSV/JSON، هدایت صفحات قدیمی و mobile emulation را پوشش می‌دهد.

## موارد باز / Remaining work

- آزمون واقعی Safari iOS و Android/WebGL روی دستگاه کاربر انجام نشده است.
- حل‌گر تخصصی DAG در `flowsheet.html` باقی مانده؛ overlay نتایج DAG روی صحنه مرکزی هنوز متصل نیست.
- مقایسه فعلی throughput را روی یک snapshot می‌سنجد؛ نمایش هم‌زمان هندسه/جریان baseline و proposal و rollback بصری کامل نیست.
- PDF مدیریتی، KPI dashboard کامل، backend چندکاربره، cloud sync، نقش‌ها و audit trail ابری وجود ندارند.
- ماژول‌های GIS/CRS، survey، block model، mine planning، crushing/grinding calibration، flotation kinetics، reliability، HSE، economics و change management هنوز کامل نیستند.
- وضعیت تک‌تک ۲۲ ماژول در [ماتریس وضعیت](22-module-status-matrix-fa-en.md) ثبت شده است.

## مرز مهندسی / Engineering boundary

تمام هندسه‌ها و ورودی‌های نسخه عمومی مصنوعی یا مفهومی‌اند. این نسخه As-built، مدل کالیبره، ابزار dispatch واقعی یا سامانه کنترل کارخانه نیست. هیچ اتصال PLC/DCS یا امکان صدور فرمان عملیاتی وجود ندارد. تکمیل P2/P3 نیازمند داده مصوب مالک، survey، datasheet، testwork، نمونه‌برداری، calibration و validation مستقل است. موتورهای JavaScript و Python دو پیاده‌سازی مستقل‌اند و parity عددی آن‌ها هنوز ادعا نمی‌شود.

## نسخه منتشرشده / Deployed site

https://mohammadaliaghaabbasi.github.io/sargaz-digital-twin-demo/


## تغییر رابط کاربری UWS-03 / Fixed 3D-First Studio

پس از تحویل Workspace یکپارچه، رابط کاربری به محیط ثابت سه‌بعدی تبدیل شد: نوار ابزار عمودی در دسکتاپ، پنل زمینه‌ای تنظیمات، viewport مرکزی ثابت و پنل نتایج جمع‌شونده در پایین. در موبایل نوار ابزار افقی و پنل تنظیمات شناور است. renderer اصلی و مدل پروژه حفظ شده‌اند؛ هیچ صحنه سه‌بعدی موازی ایجاد نشده است.

- کد رابط: commit `361fdf22091e29fa3d957644aae46733cde473ad`
- آزمون‌های مرورگر به‌روزشده: commit `013a9daf7fe4473a815943a7422b936d0e275131`
- تصمیم و جزئیات: [UWS-03 Fixed Studio](UWS-03-fixed-studio-implementation-fa-en.md)
- معیارهای جدید آزمون: عدم اسکرول سند دسکتاپ، حفظ ارتفاع viewport، حضور پنل ابزار، انتقال نتایج به نوار پایین و باز شدن پنل زمینه‌ای موبایل.

وضعیت PASS/FAIL نهایی این آزمون‌ها پس از تکمیل اجرای GitHub Actions ثبت می‌شود؛ شبیه‌سازی مرورگر موبایل جایگزین آزمون واقعی Safari روی دستگاه نیست.


### وضعیت نهایی UWS-03 / UWS-03 final verification

**PASS** Browser smoke دسکتاپ و mobile emulation: [Run 52070744519](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52070744519). Integrated simulator tests: [Run 52070744523](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52070744523). Public site quality: [Run 52070744517](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52070744517). انتشار GitHub Pages: [Run 52070744520](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52070744520).

آزمون‌ها تأیید کردند که صفحه دسکتاپ اسکرول سند ندارد، viewport سه‌بعدی در حین جابه‌جایی ابزارها باقی می‌ماند، نتایج در پنل پایین قرار دارند و پنل زمینه‌ای در موبایل باز می‌شود. آزمون فیزیکی Safari/iOS همچنان باز است.

## مرکز داده متخصص و ورود داده واقعی / Expert Data Hub

تاریخ اجرا / Date: 2026-12-27

- تب «داده‌ها» به همان Workspace سه‌بعدی اضافه شد؛ صفحه و renderer جداگانه‌ای ساخته نشده است.
- متخصص می‌تواند برای هر ۲۲ حوزه داده با domain، entityRef، field، key، value، unit، dataStatus، sourceRef، measuredAt، validFrom/validTo، quality، approvedBy و notes ثبت، ویرایش و حذف کند.
- ورود گروهی JSON/CSV، خروجی CSV و قالب JSON شامل پارامترهای خالی برای هر ۲۲ حوزه اضافه شد. CSV دارای UTF-8 BOM نیز پشتیبانی می‌شود.
- تغییر هر رکورد تا ۲۰ snapshot قبلی در مرورگر ثبت می‌شود.
- اتصال صریح به مدل تجهیز برای ظرفیت، availability، توان، راندمان، نام و ابعاد با کنترل واحد پشتیبانی می‌شود. داده SYNTHETIC/UNKNOWN به مدل متصل نمی‌شود.
- رکوردهای سایر حوزه‌ها در دفتر داده مرجع ذخیره می‌شوند؛ تا زمان ساخت adapter تخصصی، صرف ذخیره‌سازی آن‌ها به معنی استفاده solverها از آن‌ها نیست.
- ذخیره‌سازی همچنان localStorage مرورگر است و همگام‌سازی چندکاربره، RBAC، audit trail سمت سرور و backup سازمانی هنوز وجود ندارد.

**Commits اصلی Data Hub:** store/API 299a91f, UI d2335f9, controller 1f37186, model-binding 21454e4, 22-domain template 95734ce, audit snapshots e9ebff4. آخرین اصلاحات ورود CSV/اعتبارسنجی در c267190 و پوشش تست قالب ۲۲ حوزه در c47fbe3 ثبت شده‌اند.

**مستندات:** [راهنمای ورود داده واقعی متخصص](EXPERT-DATA-IMPORT-GUIDE-FA-EN.md) · [قرارداد مدل ۲۲ حوزه](CANONICAL-22-DOMAIN-MODEL-FA-EN.md).

**وضعیت آزمون:** Browser smoke desktop/mobile، Integrated Simulator Tests، Public Site Quality Checks و GitHub Pages Deployment روی commit `4c21018` موفق شدند؛ [Browser Smoke Run 52076014221](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52076014221) و [Integrated Tests 52076014237](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52076014237). این اجرا CRUD داده، اعمال صریح ظرفیت، metadata کیفیت/عدم‌قطعیت، template coverage برای ۲۲ حوزه و CSV import/export را پوشش داد. آزمون تکمیلی structured JSON import/export نیز PASS شد: [Run 52076213280](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52076213280). آزمون projection رکوردهای Data Hub به دامنه‌های canonical نیز PASS شد: [Run 52076456553](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52076456553). این تست ورود داده survey به Data Hub و خواندن همان رکورد از `project.domains.site.records` را کنترل کرد. آزمون داده واقعی مالک/متخصص و validation فیزیکی هنوز انجام نشده است.

## کنترل اثرات بین‌حوزه‌ای و محدوده مهندسی / Cross-domain impact & scope governance

تاریخ اجرا / Date: 2026-12-27

- فایل `site/js/system-integrity-engine.js` به‌عنوان کنترل‌گر read-only در همان Workspace مرکزی بارگذاری شد؛ صفحه یا renderer جدیدی ایجاد نشده است.
- تغییرات تجهیزات، اتصال‌های فرآیند، مرز خوراک/محصول، ورودی‌های معدن، رکوردهای Data Hub، سناریوها و projectionهای دامنه‌ای با snapshot قبلی مقایسه می‌شوند.
- گراف وابستگی، حوزه‌های مستقیم و غیرمستقیم متأثر را مشخص می‌کند. این مورد «تحلیل اثر تغییر» است؛ برای حوزه فاقد solver به معنی محاسبه مجدد فیزیکی نیست.
- پنل یکپارچگی Data Hub، severityهای critical / high / medium / info، علت، حوزه، شناسه رکورد/تجهیز، پوشش solver و تعداد نتایج قدیمی را نشان می‌دهد؛ تاریخچه بازشونده ۲۰ تغییر اخیر را همراه حوزه‌های متأثر نشان می‌دهد و دفتر پروژه تا ۱۰۰ تغییر را نگه می‌دارد.
- قواعد شامل اتصال داده SYNTHETIC/UNKNOWN به مدل، داده MEASURED/APPROVED بدون provenance لازم، بازه اعتبار معکوس، استفاده از ASSUMED، دبی اتصال بالاتر از ظرفیت ثبت‌شده، هندسه مفهومی و نبود solver adapter برای حوزه دارای داده است.
- دفتر تغییرات revisionدار تا ۱۰۰ رویداد در مدل پروژه و localStorage مرورگر ثبت می‌شود؛ audit سازمانی/چندکاربره یا immutable server log نیست.
- تست مستقل `tests/test_governance_engine.mjs` برای dependency propagation، stale-run، provenance blocks و solver gap اضافه شد.

**محدودیت مهم:** اتصال واقعی محاسباتی فعلاً به شبکه ظرفیت، موتور ساده معدن، reconciliation چهار جریان، حساسیت بازیابی، بازیابی ترتیبی آب، QA/QC پایه و موتور سناریو محدود است. حل‌گر DAG در `flowsheet.html` هنوز به مدل تجهیزات و صحنه سه‌بعدی مرکزی متصل نشده و حوزه‌هایی مانند GIS، geology، mine planning، comminution، utilities، reliability، HSE، economics و change management هنوز solver تخصصی ندارند. پنل این شکاف‌ها را آشکار می‌کند؛ آن‌ها را به‌عنوان اتصال تکمیل‌شده جا نمی‌زند.

مستندات: [گراف اثرات و قواعد محدوده مهندسی](CROSS-DOMAIN-IMPACT-AND-SCOPE-GOVERNANCE-FA-EN.md).


## یکپارچگی بین‌حوزه‌ای و اثر تغییرات / Cross-domain integrity

تاریخ: 2026-12-27 · Engine: INTEGRITY-1.0

- موتور SargazIntegrityEngine در هر ذخیره، 22 حوزه را از نظر محدوده، منشأ داده، endpoint، چرخه فرآیند، ظرفیت تجهیز و مصرف‌شدن داده بررسی می‌کند.
- changeLedger در هر revision، تغییر موجودیت/پارامتر، حوزه‌های اثرپذیر و کد هشدارهای مهم را ثبت می‌کند؛ نگهداری 100 رویداد آخر محلی است.
- پنل یکپارچگی در تب «داده‌ها» هشدارها را با شدت، دلیل و اقدام پیشنهادی نمایش می‌دهد.
- لایه توپولوژی canonical با دکمه «نمایش مسیر اتصال‌ها روی سه‌بعدی» روی همان صحنه اصلی ترسیم می‌شود. این لایه فقط مسیر و نرخ اعلامی اتصال را نشان می‌دهد، نه دبی حل‌شده شاخه‌ها.
- تست مرورگر برای انتشار اثر تغییر تجهیز به Assets/Process/Simulation، هشدار نرخ جریان بالاتر از ظرفیت، هشدار داده حوزه فاقد adapter و ترسیم اتصال در صحنه اضافه شد.
- محدودیت اصلی: flowsheet DAG هنوز solver آزمایشی مستقل است و هنوز به graph پورت‌دار canonical و overlay نتایج محاسباتی در صحنه مرکزی تبدیل نشده است. رکوردهای بیشتر حوزه‌ها هم فقط ذخیره می‌شوند؛ adapter تخصصی ندارند.
- هیچ‌یک از این تست‌ها کالیبراسیون یا صحت فیزیکی مدل را اثبات نمی‌کند.

مستند فنی: [Cross-domain Integrity & Change Impact](CROSS-DOMAIN-INTEGRITY-AND-CHANGE-IMPACT-FA-EN.md).


### تأیید نهایی کنترل اثرات / Cross-domain governance verification

| کنترل | وضعیت | اجرای GitHub Actions |
|---|---|---|
| Regression تست dependency graph، provenance، واحدها، solver gaps و stale runs | PASS | [Browser workflow — governance regression step](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52078490557) |
| Browser smoke دسکتاپ و mobile emulation، شامل دفتر تاریخچه اثر تغییرات و undo/redo | PASS | [Run 52078490557](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52078490557) |
| Site validation و syntax موتور integrity/project store | PASS | [Run 52078471369](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52078471369) |
| Public site quality checks | PASS | [Run 52078523179](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52078523179) |
| Integrated simulator tests | PASS | [Run 52078490561](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52078490561) |
| GitHub Pages deployment | PASS | [Run 52078523275](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52078523275) |

**وضعیت انتشار:** نسخه شامل گراف وابستگی، هشدارهای محدوده، دفتر اثر تغییرات و تاریخچه ۲۰ مورد اخیر روی GitHub Pages منتشر شده است. آزمون فیزیکی Safari/iOS و اعتبارسنجی مهندسی با داده مصوب مالک همچنان انجام نشده‌اند.


## مدل مرجع ثابت و مدل کاری / Reference baseline and working model

تاریخ: 2026-12-27 · Contract: REFERENCE-WORKING-1.0

- پروژه اکنون snapshot مرجع مستقل با نام modelBaseline دارد؛ ذخیره‌های معمولی فقط مدل کاری را تغییر می‌دهند و baseline را حفظ می‌کنند.
- baseline شامل revision مبدأ، وضعیت اعتبار داده، تجهیزات، اتصالات، model، dataCatalog، projection حوزه‌ها و snapshot هندسه world-space تجهیزات قابل شناسایی در صحنه اصلی است.
- در صحنه سه‌بعدی مرکزی، overlay اختلاف هندسی با خطوط کهربایی برای مرجع و سبز برای مدل کاری نمایش داده می‌شود. فقط تجهیزات افزوده/حذف‌شده/تغییرکرده نمایش داده می‌شوند.
- مقایسه عددی، تغییرات فیلدهای تجهیزات (ظرفیت، دسترس‌پذیری، توان، بازده، ابعاد، موقعیت و وضعیت)، اتصالات و رکوردهای داده را گزارش می‌کند.
- شاخص جمع ظرفیت اسمی و جمع ظرفیت وزن‌دار با دسترس‌پذیری گزارش می‌شود؛ این شاخص‌ها throughput واقعی کارخانه یا حل جریان شبکه نیستند.
- در Data Hub دو عملیات صریح وجود دارد: تثبیت وضعیت فعلی به‌عنوان مرجع جدید و بازگردانی مدل کاری به مرجع. عملیات بازگردانی، تاریخچه اجراها را نگه می‌دارد و نتایج نسخه‌های قدیمی stale می‌شوند.
- پروژه‌های قدیمی بدون baseline با برچسب LEGACY_CURRENT_STATE_CAPTURED ثبت می‌شوند؛ این کار تاریخچه اصلی ازدست‌رفته را بازسازی نمی‌کند.
- محدوده فعلی overlay هندسه تجهیزات قابل resolve در صحنه است؛ مدل کامل زمین‌شناسی، سطوح نقشه‌برداری، پیت/زیرزمینی، stockpile، جاده، stream و تمام دارایی‌های کارخانه هنوز geometry adapter اختصاصی ندارند.
- baseline در localStorage مرورگر محافظت می‌شود، نه در یک audit vault رمزنگاری‌شده یا backend چندکاربره.

راهنما: [مدل مرجع و مدل کاری](REFERENCE-AND-WORKING-MODEL-FA-EN.md).

**تست‌های جدید:** tests/test_baseline_model.mjs و browser smoke برای ثبت هندسه مرجع، مقایسه و overlay در همان viewport اضافه شده‌اند. وضعیت نهایی CI و Pages پس از اجرای workflow ثبت خواهد شد.


## مقایسه مدل مرجع و مدل کاری / Reference-versus-working model

تاریخ: 2026-12-27 · Contract: REFERENCE-WORKING-1.0

- baseline مستقل در مدل پروژه ایجاد شد؛ ذخیره‌های معمولی و importهای بعدی آن را بی‌صدا بازنویسی نمی‌کنند.
- هندسه تجهیزات مرجع از bounds جهان‌مختصات همان صحنه اصلی ثبت می‌شود. در حالت مقایسه، مش‌های wireframe جزئیات همان تجهیزات در همان renderer بازسازی می‌شوند: کهربایی برای مرجع، سبز برای مدل کاری. برای تجهیز حذف‌شده یا تغییر نوع‌یافته، proxy هندسی استفاده می‌شود.
- مقایسه عددی تغییرات تجهیزات، اتصال‌ها و رکوردهای داده را گزارش می‌کند؛ شاخص جمع ظرفیت اسمی و ظرفیت وزن‌دار با availability به‌عنوان شاخص دارایی نمایش داده می‌شوند.
- دکمه مقایسه ظرفیت مرجع/کاری، همان ورودی خوراک و هدف را به موتور ظرفیت شبکه برای هر دو snapshot می‌دهد؛ throughput، گلوگاه و delta را با دو snapshot و revision ذخیره می‌کند. خروجی SCREENING_ONLY است.
- Data Hub امکان ثبت مرجع جدید با تأیید صریح و بازگردانی مدل کاری به مرجع را دارد؛ history اجراها حفظ می‌شود.
- پروژه‌های قدیمی فاقد baseline با وضعیت موجود هنگام نخستین بارگذاری snapshot می‌شوند و ادعای بازیابی اصل تاریخی ندارند.
- محدوده هندسه مقایسه فعلی تجهیزات قابل شناسایی در صحنه است؛ زمین‌شناسی، سطوح survey، block model، stockpile، جاده، streamهای حل‌شده و تمام دارایی‌های کارخانه هنوز geometry adapter اختصاصی ندارند.
- persistence فعلی همچنان localStorage مرورگر است؛ baseline رمزنگاری‌شده، cloud backup یا audit چندکاربره نیست.

راهنمای فنی: [مدل مرجع و مدل کاری](REFERENCE-AND-WORKING-MODEL-FA-EN.md).

**تست‌ها:** tests/test_baseline_model.mjs و tests/browser-smoke.cjs شامل baseline protection، مقایسه هندسه و مقایسه ظرفیت با ورودی یکسان هستند. اجرای نهایی browser workflow و انتشار Pages در بخش وضعیت نهایی ثبت خواهد شد.


### تأیید نهایی مدل مرجع/کاری / Reference-working verification

| کنترل | وضعیت | مدرک |
|---|---|---|
| Baseline regression: حفظ مرجع، delta عددی، promotion و reset | PASS | [Browser workflow run 52084665841](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52084665841) |
| Browser smoke: ثبت هندسه مرجع، overlay هندسه مرجع/کاری، مقایسه ظرفیت با ورودی یکسان، CRUD و mobile emulation | PASS | [Run 52084665841](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52084665841) |
| Governance regression و syntax checks | PASS | [Run 52084665841](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52084665841) |
| Site validation | PASS | [Run 52084688802](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52084688802) |
| Integrated simulator tests | PASS | [Run 52084665818](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52084665818) |
| Public site quality checks | PASS | [Run 52084839505](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52084839505) |
| GitHub Pages deployment including this report | PASS | [Run 52084839491](https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52084839491) |

**وضعیت انتشار:** نسخه شامل baseline مستقل، مش‌های ghost جزئیات‌دار در همان viewport، مقایسه عددی و اجرای یکسان موتور ظرفیت روی مدل مرجع/کاری منتشر شد. آزمون مرورگر فیزیکی Safari/iOS و تأیید مهندسی با داده مصوب مالک همچنان خارج از این CI هستند.
