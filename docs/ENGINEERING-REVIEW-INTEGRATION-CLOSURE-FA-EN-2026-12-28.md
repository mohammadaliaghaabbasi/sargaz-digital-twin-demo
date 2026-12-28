# جمع‌بندی مرحله اتصال داده مهندسی، بررسی متخصص، مدل سه‌بعدی و شبیه‌سازی
# Engineering Intake, Specialist Review, 3D and Simulation Integration — Closure Report

**تاریخ / Date:** 2026-12-28  
**وضعیت / Status:** هسته یکپارچه‌سازی ادغام شد؛ اعتبارسنجی با داده واقعی و زیرساخت عملیاتی همچنان باز است.  
**Merge:** PR #10 merged into `main`  
**Merge commit:** `af93672a7b70ab5573080bba9d5340621d4c5e48`

## 1. هدف / Objective

جریان موردنظر این مرحله:

**استخراج ← بررسی متخصص ← اعمال نسخه‌دار ← نمایش سه‌بعدی ← شبیه‌سازی و مقایسه**

Approved engineering records must update the existing Working Model in the same ProjectStore, refresh the existing 3D scene, and bind the simulation result to the exact resulting Revision. No parallel scene or detached model is introduced.

## 2. انجام‌شده / Implemented

- هویت پروژه و جداسازی داده‌ها و مدل مرجع/کاری در لایه تعریف پروژه.
- قرارداد بسته ورودی مهندسی با نوع منبع، مالک، نسخه، فایل و ارجاع منبع.
- آداپتورهای استخراج CSV، XLSX، PDF و DXF.
- صف بررسی متخصص داخل تب داده‌های همان Workspace.
- امکان اصلاح رکورد، تأیید همراه با نام و مدرک، یا رد همراه با دلیل.
- ثبت اتمیک هر رکورد تأییدشده در ProjectStore و ایجاد Working Revision جدید.
- کنترل شناسه پروژه و Revision جاری برای جلوگیری از ثبت روی نسخه کهنه.
- حفظ مدل مرجع و ثبت منشأ/نسخه/فایل/چک‌سامبسته ورودی.
- نگاشت محدود پارامترهای تجهیزات: name، capacity، availability/eff، power و ابعاد.
- refresh صحنه سه‌بعدی موجود با SargazSceneAPI پس از ثبت Revision.
- اجرای DAG موجود و کنترل تطابق model_revision با Revision ایجادشده.
- تست‌های اتمیک بودن، stale revision، rollback، چندفیلدی و اتصال Workspace/scene/simulation.
- مستندات دوزبانه و اتصال تست‌ها به CI.

## 3. تست‌های اجراشده / Verified Checks

روی آخرین head مربوط به PR #10 یعنی `b45bcdaf38127b6a878e0ca0b98720fbda334b2c`:

- Public site quality checks — SUCCESS
- Integrated simulator tests — SUCCESS
- Browser smoke tests — SUCCESS
- Desktop and mobile-emulation smoke tests — SUCCESS

PR #10 با موفقیت ادغام شد و وضعیت main روی merge commit بالا تأیید شد.

**مرز اعتبار تست:** تست مرورگر در محیط CI و با شبیه‌سازی دستگاه انجام شده است؛ این مدرک تست فیزیکی Safari/iOS/macOS نیست. همچنین موفقیت تست‌های قراردادی به‌تنهایی به معنای تأیید مهندسی یا صحت داده‌های واقعی معدن/کارخانه نیست.

## 4. انجام‌نشده / Not Implemented

- پشتیبانی مستقیم از parsing فایل DWG؛ مسیر فعلی نیازمند تبدیل مجاز به DXF است.
- OCR برای PDFهای اسکن‌شده.
- تشخیص معنایی خودکار نمادها و توپولوژی PFD/P&ID و تبدیل آن به شبکه فرایندی.
- نگاشت معنایی کامل همه انواع رکوردهای مهندسی به تجهیزات، اتصالات و توپولوژی؛ نگاشت تجهیزات فعلاً محدود و صریح است.
- اتصال واقعی به SCADA/Historian، LIMS، سامانه‌های سازمانی یا تجهیزات زنده.
- فضای ذخیره‌سازی خصوصی سمت سرور، کنترل دسترسی چندکاربره و گردش تأیید چندنفره.
- تست میدانی با فایل‌های واقعی و معتبر مالک پروژه و تأیید متخصص فرایند/معدن.
- کالیبراسیون و اعتبارسنجی عملیاتی مدل شبیه‌سازی؛ DAG فعلی ابزار غربالگری است، نه مدل تأییدشده برای تصمیم عملیاتی.
- تست روی دستگاه فیزیکی Safari/iOS/macOS.

## 5. محدودیت‌های داده / Data Boundaries

- داده‌ها و هندسه نمونه فعلی نباید به‌عنوان برداشت نقشه‌برداری‌شده یا As-built تأییدشده سرگز معرفی شوند.
- هنوز بسته‌های واقعی و تأییدشده شامل Survey/CAD، OEM، PFD/P&ID، داده آزمایشگاه و داده عملیاتی ارائه نشده‌اند.
- داده محرمانه OEM یا تولید نباید در GitHub Pages عمومی ذخیره شود.
- نتایج شبیه‌سازی باید همراه با Revision، نسخه حل‌گر، فرضیات، منشأ داده و عدم‌قطعیت تفسیر شوند.

## 6. وضعیت PRهای مرتبط / Related Pull Requests

- PR #10: **Merged** — آداپتورهای PR #9 و اتصال صف بررسی به همان ProjectStore، صحنه و شبیه‌سازی را در main وارد کرد.
- PR #9: در زمان این گزارش هنوز **Open** گزارش شده است؛ تغییراتش در PR #10 ادغام شده‌اند، بنابراین از نظر محتوایی superseded است و نباید جداگانه merge شود. بستن آن به‌عنوان superseded هنوز انجام نشده است.
- PR #8: قرارداد دریافت و اعتبارسنجی بسته مهندسی در شاخه جداگانه است و در زمان آخرین بررسی وضعیت تعارض/mergeability حل‌نشده داشت؛ وابستگی اجرایی PR #10 نیست و نباید به‌عنوان ادغام‌شده معرفی شود.

## 7. معیار بستن این مرحله / Closure Decision

**بخش یکپارچه‌سازی نرم‌افزاری این مرحله بسته شد.** جریان پایه از بررسی متخصص تا ثبت نسخه‌دار، refresh صحنه و اجرای شبیه‌سازی نسخه‌محور در main قرار دارد و CI مربوطه موفق است.

**کل برنامه ورود داده مهندسی به‌طور کامل بسته نشده است.** موارد باقیمانده در بخش 4 به‌عنوان کارهای توسعه/اعتبارسنجی آینده نگهداری می‌شوند و نباید مانع شروع مرحله بعدی محصول شوند، مگر آنکه مرحله بعد مستقیماً به یکی از این قابلیت‌های ناقص وابسته باشد.

## 8. English Summary

The core integration is merged into main. Specialist-reviewed records can be committed as revisioned changes to the existing ProjectStore; the existing 3D scene is refreshed; and the DAG simulation is checked against the exact resulting model revision. All three PR #10 CI workflows passed.

Remaining work includes DWG parsing, scanned-PDF OCR, semantic PFD/P&ID topology extraction, broader domain mapping, private backend and multi-user governance, real owner-provided data validation, simulation calibration, and physical Safari/device testing. These are explicitly deferred and must not be represented as completed.
