# آداپتور فایل‌های مهندسی و صف بررسی متخصص / Engineering File Adapters & Specialist Review

## هدف / Purpose
این تغییر لایهٔ خواندن فایل را از قرارداد بستهٔ مهندسی جدا می‌کند. فایل اصلی دست‌نخورده می‌ماند؛ خروجی استخراج‌شده فقط «رکورد کاندید» است و هیچ‌گاه خودکار حقیقت مهندسی یا ورودی مدل کاری تلقی نمی‌شود.

## آداپتورهای پیاده‌سازی‌شده / Implemented adapters
- **CSV:** parser داخلی با پشتیبانی از کوتیشن، کامای داخل سلول، کوتیشن escape شده و newline داخل سلول.
- **XLSX/XLS:** آداپتور SheetJS؛ کتابخانه باید صریحاً تزریق/بارگذاری شود.
- **PDF:** آداپتور PDF.js برای استخراج متن و شماره صفحه. PDF اسکن‌شده بدون OCR قابل استخراج قابل‌اعتماد نیست و باید در صف بررسی بماند.
- **DXF:** آداپتور dxf-parser برای استخراج entityها و layerها. استخراج CRS، datum و north reference از روی فایل حدس زده نمی‌شود.
- **DWG:** عمداً مسدود است تا مبدل معتبر/دارای مجوز DWG→DXF به همراه نسخه و منشأ مبدل پیکربندی شود.

## گردش بررسی / Review lifecycle
- هر رکورد شناسه، ارجاع به فایل/صفحه/ردیف و کیفیت اولیهٔ unknown دارد.
- متخصص می‌تواند رکورد را اصلاح، تأیید یا رد کند.
- تأیید نیازمند نام بازبین و مرجع مدرک است؛ رد نیازمند نام بازبین و دلیل است.
- ساخت batch فقط پس از تعیین تکلیف همهٔ رکوردها مجاز است؛ رکوردهای تأییدشده باید targetId و targetType صریح داشته باشند.
- batch به projectId، packageId و sourceRevision قفل می‌شود.
- apply فقط از طریق handlerهای صریح انجام می‌شود و باید revision جدید Working Model را برگرداند؛ سپس rebuildScene و runSimulation با همان revision اجرا می‌شوند. در صورت عدم تأیید apply، هیچ موفقیتی گزارش نمی‌شود.

## محدودیت اجرایی مهم / Important implementation boundary
این PR شامل parserها و موتور صف بررسی و قرارداد اعمال revision-aware است. هنوز رابط بارگذاری/بازبینی داخل Workspace به APIهای واقعی project store و scene متصل نشده و handler نهایی اعمال به دامنه‌های دارایی/فرآیند باید با قراردادهای PR دریافت بسته مهندسی یکپارچه شود. تا آن زمان نباید ادعا کرد که فایل‌ها در مدل سه‌بعدی اعمال می‌شوند. PR قبلی قرارداد دریافت متخصص (#8) در وضعیت باز و غیرقابل merge گزارش شده؛ ابتدا باید آن وابستگی با main همگام شود.

## امنیت و صحت / Security and correctness
- فایل‌های محرمانهٔ OEM، آزمایشگاه و عملیات در GitHub Pages یا مخزن عمومی ذخیره نشوند.
- checksum فقط تمامیت فایل را می‌سنجد، نه صحت مهندسی آن.
- PDF OCR، تشخیص معنای نقشه P&ID، استخراج topology از نمادها و تبدیل DWG تا زمان پیکربندی موتور معتبر، خودکار/تأییدشده نیست.
- هیچ واحد، مختصات، اتصال فرآیندی یا مشخصه تجهیز از روی حدس تکمیل نمی‌شود.

## وضعیت / Status
| Capability | Status |
|---|---|
| CSV parser | Implemented and tested |
| XLSX/XLS adapter | Implemented; requires SheetJS runtime |
| PDF text adapter | Implemented; requires PDF.js; OCR not included |
| DXF entity adapter | Implemented; requires dxf-parser; CRS remains review-gated |
| DWG direct parsing | Blocked; approved converter required |
| Specialist review state machine | Implemented and tested |
| Revision-bound approved batch | Implemented and tested |
| Workspace review UI | Not yet integrated |
| Apply to canonical Working Model and 3D scene | Not yet integrated |
| Re-run simulation from applied revision | Contract implemented; project-specific handler not yet integrated |
