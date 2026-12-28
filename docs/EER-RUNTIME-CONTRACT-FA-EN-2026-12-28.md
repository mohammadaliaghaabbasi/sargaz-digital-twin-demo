# قرارداد اجرایی EER / EER Runtime Contract

Date / تاریخ: 2026-12-28

## تغییرات پیاده‌سازی / Implementation

- لایه فقط‌خواندنی `site/js/engineering-element-reference.js` روی مجموعه‌های موجود ProjectStore اضافه شد.
  - Added the read-only `site/js/engineering-element-reference.js` layer over existing ProjectStore collections.
- ممیزی هویت برای تجهیزات، اشیای صحنه، اتصالات، پورت‌ها، جریان‌ها، رکوردهای حوزه‌ای و پارامترهای Data Catalog اضافه شد.
  - Added identity auditing for equipment, scene objects, connections, ports, streams, domain records and Data Catalog parameters.
- کنترل شناسه تکراری، endpoint نامعتبر، پورت ناموجود یا متعلق به تجهیز اشتباه، مالک پارامتر، فیلد/واحد ناقص و منشأ ناکافی داده انجام می‌شود.
  - Checks cover duplicate IDs, invalid endpoints, missing or mis-owned ports, parameter ownership, missing fields/units and insufficient provenance.
- ارجاع جریان به اتصال اصلی و سازگاری نسخه Snapshot اجرای محاسبات با `model_revision` بررسی می‌شود.
  - Stream-to-connection references and simulation snapshot consistency with `model_revision` are validated.
- فایل در صفحه موجود، بعد از ProjectStore و AssetRegistry بارگذاری شده است؛ Store، صحنه، لایه ذخیره‌سازی یا مهاجرت داده جدیدی ایجاد نشده است.
  - The module is loaded in the existing page after ProjectStore and AssetRegistry; no parallel store, scene, persistence layer or data migration was added.
- تست‌های خودکار قرارداد و عدم‌تغییر داده‌های ورودی اضافه شده‌اند.
  - Automated contract and non-mutation tests were added.

## سازگاری و مرزها / Compatibility and boundaries

- داده‌های موجود فقط خوانده می‌شوند؛ قرارداد شناسه جدیدی تولید نمی‌کند، روابط را حدس نمی‌زند و رکوردها را بازنویسی نمی‌کند.
  - Existing records are read only; the contract does not generate IDs, infer relationships or rewrite records.
- اتصال قدیمی بدون پورت صریح همچنان قابل قبول است؛ اما هر ارجاع پورتی که وجود داشته باشد باید معتبر باشد.
  - Legacy connections without explicit ports remain valid; any supplied port reference must resolve correctly.
- پارامتر می‌تواند به تجهیز، شیء صحنه، اتصال یا رکورد حوزه‌ای موجود ارجاع دهد. ارجاع صریح نامعتبر خطا محسوب می‌شود.
  - A parameter may reference an existing equipment item, scene object, connection or domain record. An explicit unresolved reference is an error.
- پارامتر بدون مالک صریح هشدار می‌گیرد؛ پارامترهای SYNTHETIC، ASSUMED و UNKNOWN تأییدشده محسوب نمی‌شوند.
  - A parameter without an explicit owner is warned; SYNTHETIC, ASSUMED and UNKNOWN values are not treated as verified.
- اتصال هندسه به تجهیز فقط با `equipmentRef` یا `assetRef` صریح بررسی می‌شود؛ تطبیق نامی انجام نمی‌شود.
  - Geometry-to-equipment mapping is checked only when an explicit `equipmentRef` or `assetRef` exists; no name-based inference is used.
- بررسی اجرای محاسبات، وجود Snapshot و fingerprint و تطابق نسخه را کنترل می‌کند؛ این کار به‌تنهایی بازتولیدپذیری حل‌گر یا کالیبراسیون مهندسی را اثبات نمی‌کند.
  - Simulation-run checks validate snapshot, fingerprint and revision consistency; they do not by themselves prove solver reproducibility or engineering calibration.

## وضعیت مراحل / Phase status

- گام ۱، ممیزی ساختار موجود: تکمیل‌شده در PR شماره ۱۱.
  - Step 1, audit of the existing structure: completed in PR #11.
- گام ۲، قرارداد اجرایی EER-1.0 و اعتبارسنجی روابط: پیاده‌سازی شده؛ منتظر تکمیل کنترل‌های CI روی آخرین commit.
  - Step 2, EER-1.0 runtime contract and relationship validation: implemented; final CI checks on the latest commit are pending.
- گام ۳، ویرایش و مدیریت کامل پورت‌ها و پارامترها و اتصال کامل جریان حل‌شده به شناسه EER: هنوز تکمیل نشده است.
  - Step 3, full port/parameter editing and complete binding of solved streams to EER identities: not yet complete.
- گام ۴، مقایسه جامع مدل مرجع، مدل کاری و خروجی حل‌گر: هنوز تکمیل نشده است.
  - Step 4, comprehensive Reference/Working/Solver comparison: not yet complete.
- گام ۵، تست نهایی یکپارچه و ثبت نتیجه: پس از تکمیل CI انجام می‌شود.
  - Step 5, final integrated testing and result recording: to be completed after CI finishes.

هیچ داده واقعی سرگز تغییر نکرده و هیچ تأیید مهندسی ادعا نمی‌شود.

No real Sargaz data was changed and no engineering approval is claimed.
