# اتصال صف بررسی متخصص به مدل کاری، صحنه و شبیه‌سازی / Specialist Review → Working Model → Scene → Simulation

## جریان اجرایی / Execution flow
1. کاربر پروژه مقصد، نوع منبع، شناسه بسته، مالک، نسخه منبع و فایل را ثبت می‌کند.
2. آداپتور فایل در مرورگر اجرا می‌شود. CSV parser داخلی است؛ XLSX، PDF و DXF کتابخانه متناظر را هنگام انتخاب فایل بارگذاری می‌کنند. DWG همچنان نیازمند تبدیل تأییدشده به DXF است.
3. رکوردهای استخراج‌شده در صف بررسی همان Workspace نمایش داده می‌شوند. رکورد خام و ارجاع به فایل/صفحه/ردیف حفظ می‌شود.
4. متخصص می‌تواند فیلدهای ساخت‌یافته را اصلاح کند و سپس با نام و مدرک، رکورد را تأیید یا با دلیل رد کند.
5. هر رکورد تأییدشده بلافاصله با ProjectStore.commitEngineeringImport اعمال می‌شود و یک Revision جدید در همان پروژه می‌سازد. رکورد ردشده وارد مدل نمی‌شود. رکوردهای باقی‌مانده را می‌توان پس از تعیین تکلیف همه، به‌صورت مرحله‌ای اعمال کرد.
6. ProjectStore قبل از نوشتن، Project ID و Working Revision را کنترل می‌کند. اگر نسخه در فاصله بررسی تا اعمال تغییر کرده باشد، اعمال متوقف می‌شود. اعتبارسنجی رکوردها و تغییر تجهیزات در یک write اتمیک انجام می‌شود.
7. انتشار تغییرات به اشتراک‌گذارهای موجود می‌رسد؛ SargazSceneAPI.refresh() صحنه اصلی را روی همان Revision به‌روزرسانی می‌کند. مدل موازی یا viewport دوم ساخته نمی‌شود.
8. پس از هر Revision، اجرای DAG موجود آغاز می‌شود. نتیجه باید model_revision همان Revision را داشته باشد و snapshot مدل/داده را نگه دارد. اگر حل‌گر اجرا نشود یا نتیجه ثبت نشود، رابط این را جداگانه گزارش می‌کند؛ ذخیره مدل به‌اشتباه به‌عنوان موفقیت شبیه‌سازی نمایش داده نمی‌شود.

## اتصال‌های محاسباتی پشتیبانی‌شده / Supported equipment mappings
برای اعمال مستقیم به تجهیز، نگاشت صریح و واحد دقیق لازم است:
- name
- capacity → t/h
- availability و eff → %
- power → kW
- dims.length, dims.width, dims.height → m

سایر داده‌ها می‌توانند با منشأ و وضعیت در Data Catalog ذخیره شوند، اما به‌صورت خودکار پارامتر تجهیز یا topology فرآیند نمی‌شوند. استخراج entity از DXF به‌تنهایی معنای مهندسی هندسه را تأیید نمی‌کند؛ نمادشناسی PFD/P&ID نیز هنوز به نگاشت متخصص نیاز دارد.

## حفظ شواهد و نسخه / Provenance and revisions
- هر رکورد واردشده دارای ID پایدار مشتق از Package ID و Record ID، نوع منبع، مرجع فایل/صفحه/ردیف، وضعیت داده، تأییدکننده و مرجع تأیید در notes است.
- ProjectStore دفتر lastEngineeringImport را با بسته، نسخه منبع، فایل، شناسه رکوردهای واردشده و Revision مبدأ ثبت می‌کند.
- هر اجرای DAG دارای snapshot و model_revision است؛ اجرای نسخه قدیمی، اجرای نسخه جاری محسوب نمی‌شود.
- مدل مرجع (modelBaseline) در این عملیات دست‌نخورده می‌ماند.

## محدودیت‌ها / Limits
- XLSX، PDF و DXF به بارگذاری کتابخانه‌های متناظر از CDN در زمان انتخاب فایل نیاز دارند؛ حالت آفلاین بدون cache آن کتابخانه‌ها پشتیبانی نمی‌شود.
- PDF اسکن‌شده نیازمند OCR است؛ استخراج متن PDF به‌تنهایی کافی نیست.
- DWG مستقیم parse نمی‌شود؛ تبدیل معتبر/دارای مجوز و ثبت نسخه مبدل لازم است.
- PFD/P&ID به‌صورت خودکار به گراف فرآیند canonical تبدیل نمی‌شود؛ نگاشت شناسه‌ها و تأیید مهندس فرآیند لازم است.
- فقط فیلدهای فهرست‌شده به پارامتر تجهیزات متصل می‌شوند؛ سایر رکوردها فقط در Data Catalog می‌مانند.
- فایل در مرورگر کاربر خوانده می‌شود و این PR سرویس ذخیره‌سازی خصوصی/چندکاربره اضافه نمی‌کند. داده محرمانه را در دستگاه مشترک یا فضای عمومی ذخیره نکنید.
- شبیه‌سازی فعلی غربالگری است؛ با ورود داده واقعی به‌تنهایی کالیبره یا از نظر عملیاتی تأیید نمی‌شود. اعتبارسنجی متخصص و داده واقعی مستقل لازم است.

## وضعیت / Status
| Capability | Status |
|---|---|
| CSV/XLSX/PDF/DXF extraction adapters | Implemented; external parser dependencies for XLSX/PDF/DXF |
| Specialist edit/approve/reject UI | Implemented in existing Workspace |
| One approved record → one atomic Working Revision | Implemented |
| Stale revision and project identity guard | Implemented |
| Existing 3D scene refresh on same Revision | Implemented by existing Scene API |
| DAG run and immutable snapshot bound to exact Revision | Integrated; runtime acceptance pending CI/browser smoke |
| DWG conversion | Blocked pending approved converter |
| PDF OCR and semantic PFD/P&ID topology mapping | Not implemented |
| Secure private upload/storage and multi-user review permissions | Not implemented |

## آزمون‌های افزوده / Added tests
- Atomic ProjectStore import, single-revision increment, stale revision rejection and rollback on invalid patch.
- Multiple approved fields targeting one equipment.
- Static integration contract for adapter script order, review actions, same-scene refresh and revision-bound DAG run.
- Existing parser/review tests remain enabled in the quality workflow.
