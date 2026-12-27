# ماتریس وضعیت ۲۲ ماژول / 22-Module Delivery Status Matrix

تاریخ / Date: 2026-12-27  
مبنای وضعیت / Status basis: کد و آزمون‌های موجود در مخزن عمومی؛ نه وعده یا طرح آینده.

**تعریف وضعیت / Status legend**
- **فعال / Implemented:** مسیر قابل اجرا و آزمون دارد.
- **غربالگری / Screening:** محاسبه یا نمایش محدود با داده مصنوعی؛ نه مدل معتبر عملیاتی.
- **جزئی / Partial:** بخشی از وظیفه ماژول موجود است.
- **باز / Not implemented:** هنوز قابلیت اصلی ساخته نشده است.
- **نیازمند داده / Data-gated:** بدون داده مصوب، survey یا testwork قابل تکمیل نیست.

| کد | ماژول / Module | وضعیت | آنچه اکنون وجود دارد / Current delivery | آنچه باز است / Open work |
|---|---|---|---|---|
| M01 | پروژه و حاکمیت داده / Project & Data Governance | جزئی / Partial | پروژه مرورگر با schema v2، registry مشترک ۲۲ حوزه، Data Hub برای CRUD و ورود JSON/CSV، provenance، snapshot تغییر هر رکورد، revision و undo/redo محلی | backend چندکاربره، نقش‌ها، audit trail سرور، conflict resolution و زنجیره خام داده |
| M02 | GIS و مدل سایت / GIS & Site Model | باز · نیازمند داده / Data-gated | مدل سه‌بعدی مفهومی در دستگاه مختصات نمایشی | survey، CRS، DEM، CAD/GIS و مدل مکان‌مرجع واقعی |
| M03 | زمین‌شناسی و بلوک مدل / Geology & Block Model | باز · نیازمند داده | شواهد عمومی زمین‌شناسی و unknownها در Evidence Register | block model، domain، grade، density، QA/QC اکتشاف و uncertainty |
| M04 | برنامه‌ریزی معدن / Mine Planning | باز · نیازمند داده | هیچ برنامه استخراج واقعی وجود ندارد | pit/bench sequence، برنامه تولید و قیود مصوب |
| M05 | حفاری و آتشباری / Drilling & Blasting | جزئی / Partial | دارایی‌های نمایشی و نمایش آموزشی غیرعملیاتی | لاگ حفاری، fragmentation، داده مصوب و مدل KPI |
| M06 | ناوگان و Dispatch / Fleet & Dispatch | غربالگری / Screening | موتور رویدادگسسته ساده برای کامیون، چرخه، صف بارگیری/سنگ‌شکن، payload و availability | مسیر واقعی، شیب، فاصله، خرابی، dispatch و کالیبراسیون با داده شیفت |
| M07 | ROM و Blending | جزئی / Partial | خوراک ROM خروجی مدل معدن به ظرفیت کارخانه منتقل می‌شود | stockpile، blending دامنه‌ها، عیار/رطوبت محموله و ردیابی کامل |
| M08 | دارایی‌ها و تجهیزات / Assets & Equipment | جزئی / Partial | افزودن/ویرایش/حذف، ابعاد، ظرفیت، availability، مختصات و اتصالات در صحنه اصلی؛ اعمال صریح پارامترهای پشتیبانی‌شده از Data Hub | Tag register کامل، datasheet سازنده، OEM library، تعمیرات و provenance سازنده |
| M09 | گراف فرآیند و Flowsheet | جزئی / Partial | گراف تجهیزات/اتصالات و endpointهای خوراک/محصول؛ حل‌گر DAG تخصصی مستقل | تطبیق با PFD/P&ID و survey؛ نمایش نتیجه DAG به‌صورت overlay روی صحنه مرکزی |
| M10 | نمونه‌برداری و آزمایشگاه / Sampling & Laboratory | غربالگری / Screening | کنترل QA/QC بلانک، CRM و duplicate | زنجیره تحویل نمونه، LIMS، روش‌های آزمایشگاهی و نتایج تأییدشده |
| M11 | موازنه جرم/فلز / Mass & Metal Balance | غربالگری / Screening | چهار جریان خشک، residual جامد/Cu/Zn و WLS روی دبی‌ها | عدم‌قطعیت عیار، covariance، رطوبت، آب، چندعنصری و validation |
| M12 | خردایش و آسیاکنی / Comminution & Grinding | باز · نیازمند testwork | تجهیز نمایشی و ظرفیت غربالگری شبکه | Bond/SMC، PSD، liberation، kWh/t و مدل کالیبره |
| M13 | فلوتاسیون/جدایش / Flotation & Separation | غربالگری / Screening | حساسیت ساده بازیابی Cu/Zn | kinetics، grade-recovery، reagent، locked-cycle و pilot data |
| M14 | آبگیری و باطله / Dewatering & Tailings | غربالگری / Screening | بازیابی ترتیبی آب تیکنر/فیلتر و نمایش تجهیزات مفهومی | settling، rheology، filtration cycle، cake moisture و tailings characterization |
| M15 | آب، انرژی و معرف / Water, Energy & Reagents | باز / Not implemented | بخشی از بازیابی آب غربالگری در M14 | موازنه کامل خدمات، kWh/t، m³/t، kg/t و داده کنتورها |
| M16 | تعمیرات و قابلیت اطمینان / Maintenance & Reliability | باز / Not implemented | ورودی availability ساده در مدل‌ها | CMMS، MTBF، MTTR، failure/repair، spare parts و reliability model |
| M17 | HSE و محیط‌زیست / HSE & Environment | باز / Not implemented | مرزهای ایمنی و نبود کنترل عملیاتی در اسناد | risk register، monitoring، permits، corrective actions و متخصص مسئول |
| M18 | موتور سناریو و شبیه‌سازی / Scenario & Simulation Engine | جزئی / Partial | شبکه ظرفیت سری/موازی، mine event screening و scenario compare | dynamic process، recycle، inventories، reliability و optimization |
| M19 | مشاور مهندسی / Engineering Advisor | غربالگری / Screening | کارت پیشنهادی با کیفیت شواهد، فرض‌ها، گزینه، اثر شبکه، آزمون بعدی و محدودیت | RCA معتبر، هزینه/اجرا، ریسک کمی و peer review |
| M20 | اقتصاد و CAPEX/OPEX / Economics | باز / Not implemented | هیچ برآورد اقتصادی معتبر وجود ندارد | cost basis، quotations، OPEX/CAPEX، NPV و sensitivity |
| M21 | گزارش و داشبورد / Reporting & Dashboard | جزئی / Partial | تاریخچه محلی، snapshot، export JSON پروژه و CSV دفتر داده/تاریخچه اجرا | PDF/CSV report، KPI dashboard مدیریتی و audit-ready pack |
| M22 | مدیریت تغییر و اقدام / Change & Action Management | باز / Not implemented | تصمیم انسانی و عدم اجرای خودکار در اسناد | workflow تأیید، مسئول، مجوز، baseline، اقدام و تحقق منافع |

## مرکز ورود داده متخصص / Expert data onboarding

پنل Data Hub به Workspace اصلی اضافه شد. متخصص می‌تواند برای هر یک از ۲۲ حوزه رکوردهای پارامتری با شناسه، مقدار، واحد، وضعیت داده، منبع، زمان اندازه‌گیری، بازه اعتبار و تأییدکننده ثبت/ویرایش/حذف کند؛ قالب چندحوزه‌ای JSON دریافت کند؛ و CSV/JSON را گروهی وارد یا CSV را صادر کند. تغییر هر رکورد تا ۲۰ snapshot قبلی در مرورگر نگهداری می‌شود. اتصال به تجهیز برای ظرفیت، availability، توان، راندمان، ابعاد و نام فقط با انتخاب صریح کاربر و کنترل واحد انجام می‌شود. این قابلیت، ورود و مدیریت داده را ممکن می‌کند؛ برای سایر حوزه‌ها adapter محاسباتی اختصاصی و برای استفاده سازمانی backend/roles/audit server هنوز لازم است.

## تغییر معماری ثبت‌شده / Architecture change delivered

در 2026-12-27 مدل پروژه به schema v2 ارتقا یافت و ۲۲ حوزه در یک `domains` مشترک زیر همان پروژه ثبت شدند. این کار یکپارچگی ساختار داده را پایه‌گذاری می‌کند؛ هنوز به معنی تکمیل موتور محاسباتی هر حوزه یا اتصال flowsheet DAG به صحنه نیست. جزئیات قرارداد در [Canonical 22-Domain Model](CANONICAL-22-DOMAIN-MODEL-FA-EN.md) آمده است.

## ترتیب ادامه / Remaining delivery sequence

1. **بستن P0:** end-to-end browser acceptance، نمایش overlay جریان/DAG، مقایسه بصری baseline/proposal، و ثبت آزمون واقعی Safari iOS/Android.
2. **تکمیل P1:** datasheet/OEM، sampling/LIMS workflow، گزارش PDF/CSV، کارت تصمیم مشاور کامل‌تر و کنترل داده/عدم‌قطعیت.
3. **ساخت P2:** مدل‌های خردایش، فلوتاسیون، آبگیری، reliability، انرژی/معرف و اقتصاد فقط با testwork و مبنای فنی.
4. **اعتبارسنجی P3:** survey، As-built، داده تاریخی/عملیاتی مصوب، نمونه‌برداری، calibration، validation مستقل و تأیید مالک.

**مرز سخت / Hard boundary:** M02–M04 و مدل‌های P2/P3 را نمی‌توان با هندسه فرضی یا اعداد ساختگی «تمام‌شده» اعلام کرد. تا وقتی داده واقعی و مجوز مالک دریافت نشده، وضعیت آن‌ها باید باز/نیازمند داده بماند. این مخزن عمومی یک demonstrator مفهومی است؛ نه دوقلوی دیجیتال عملیاتی.


## لایه یکپارچگی و اثر تغییرات / Integrity layer

موتور INTEGRITY-1.0 و دفتر changeLedger به‌عنوان لایه مشترک کنترل اضافه شده‌اند. این لایه 22 حوزه را پایش می‌کند، اما پایش یک حوزه به معنی وجود solver آن نیست. برای نمونه، Site، Geology، Mine Planning، Comminution، Utilities، Reliability، HSE و Economics همچنان data-gated / stored-only هستند. رکوردهای Data Hub تا زمان adapter اختصاصی در محاسبات آن حوزه مصرف نمی‌شوند و باید هشدار DOMAIN_DATA_NOT_CONSUMED بگیرند. جزئیات اتصال‌های واقعی و تست‌ها در [مستند یکپارچگی بین‌حوزه‌ای](CROSS-DOMAIN-INTEGRITY-AND-CHANGE-IMPACT-FA-EN.md) ثبت شده است.
