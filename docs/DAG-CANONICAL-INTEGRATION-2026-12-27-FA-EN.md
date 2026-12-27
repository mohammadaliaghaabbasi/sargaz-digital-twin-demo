# حل‌گر DAG متصل به صحنه مرجع سرگز / Sargaz Canonical DAG Solver Integration

تاریخ / Date: 2026-12-27  
شاخه / Branch: `feat/sargaz-dag-canonical-scene`  
دامنه / Scope: `mohammadaliaghaabbasi/sargaz-digital-twin-demo` فقط.

## تصمیم معماری / Architecture

حل‌گر DAG یک موتور محاسباتی تخصصی است، اما مدل داده مستقل ندارد. ورودی آن از `SargazProjectStore` می‌آید: تجهیزات فعال، اتصالات، مرزهای خوراک و revision مدل. خروجی روی همان `SargazSceneAPI` و همان viewport مرکزی معدن تا کارخانه نمایش داده می‌شود. صفحه/renderer سه‌بعدی موازی ایجاد نمی‌شود.

## محاسبات / Calculations

- جریان جامد خشک (t/h)، آب (m³/h)، مس و روی محتوی (kg/h).
- بازیابی Cu در گره `FLOT-CU`؛ بازیابی Zn فقط وقتی گره/مدار `FLOT-ZN` به‌صورت معتبر تعریف شود. در قالب فعلی فقط `FLOT-CU` وجود دارد، بنابراین Zn به‌اشتباه وارد کنسانتره Cu نمی‌شود و در جریان باطله باقی می‌ماند.
- سهم جامد/آب کنسانتره برای هر مرحله فلوتاسیون.
- بازیابی آب و نگهداشت جامد در تیکنر/فیلتر.
- ظرفیت مؤثر غربالگری با ظرفیت و دسترس‌پذیری تجهیز.
- توان و شدت انرژی فقط از مقدار توان ثبت‌شده تجهیز؛ نبود مقدار با صفرِ ساختگی پر نمی‌شود.
- موازنه ورودی/خروجی و residual برای جامد، آب، Cu و Zn.
- حل مستقل مدل مرجع و کاری با ورودی یکسان و ثبت delta.

## قواعد داده / Data rules

حل‌گر فقط رکوردهای `MEASURED` یا `APPROVED` را که `applyToModel=true` دارند و کلید و واحدشان دقیقاً با قرارداد زیر منطبق است، به‌صورت خودکار مصرف می‌کند. در غیر این صورت مقدار فرم فقط ورودی سناریو است:

| کلید / Key | واحد / Unit |
|---|---|
| `process.feed.dry_tph` | `t/h` |
| `process.feed.water_m3h` | `m³/h` یا `m3/h` |
| `process.feed.cu_grade_pct` | `%` |
| `process.feed.zn_grade_pct` | `%` |
| `process.flotation.cu_recovery_pct` | `%` |
| `process.flotation.zn_recovery_pct` | `%` |
| `process.flotation.concentrate_solids_pct` | `%` |
| `process.flotation.concentrate_water_pct` | `%` |
| `process.thickener.water_recovery_pct` | `%` |
| `process.filter.water_recovery_pct` | `%` |


- فرم اولیه سناریو SYNTHETIC است؛ مقدارهای پیش‌فرض به معنی داده واقعی سرگز نیستند.
- تقسیم چندشاخه فقط با `splitFraction` صریح و مجموع برابر ۱ پذیرفته می‌شود.
- چرخه/recycle در این نسخه رد می‌شود.
- برای خروجی‌های فرآیندی، نقش اتصال باید صریح باشد؛ تنها استثنا اتصال seed مشخص `FLOT-CU → TH-TL` است که با هشدار به‌عنوان فرض مصنوعی نگاشت می‌شود و حتی در داده‌های ترکیبی نیز باید با مدار واقعی تأیید شود.
- داده کمی معتبر برای عیار/بازیابی Ag یا Au در این مدل در دسترس نیست؛ بنابراین این عناصر محاسبه نمی‌شوند و مقدار ساختگی برایشان تولید نشده است.
- هیچ اتصال PLC/DCS، فرمان یا کنترل عملیاتی ایجاد نشده است.

## فایل‌ها / Files

- `site/js/dag-process-engine.js`: حل‌گر.
- `site/js/sargaz-integrated-scene.js`: نمایش جریان‌های حل‌شده روی اتصال‌های صحنه مرکزی.
- `site/js/workspace-controller.js`: اجرای مرجع/کاری، ثبت run و نمایش residual.
- `site/index.html`: ورودی‌های حل‌گر داخل پنل آزمایشگاه Workspace.
- `tests/test_dag_solver.mjs`: آزمون‌های چرخه، split، چندخوراک و نقش اتصال.
- `site/flowsheet.html`: انتقال مسیر قدیمی به پنل آزمایشگاه Workspace.

## وضعیت / Status

کد اولیه، آزمون‌های regression و پذیرش مرورگر اضافه شده‌اند. روی commit معتبرشده `55b3946d789a12f60a76642c0e2a6c302c317d01` هر سه گروه آزمون Public Site Quality، Integrated Simulator و Desktop/Mobile Browser Smoke موفق بوده‌اند. این نتیجه به معنی تأیید As-built، کالیبراسیون فرآیند، اجرای واقعی Safari یا انتشار زنده نیست.
