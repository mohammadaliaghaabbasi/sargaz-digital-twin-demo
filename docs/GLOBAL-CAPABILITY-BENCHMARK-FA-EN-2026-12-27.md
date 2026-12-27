# ارزیابی تطبیقی قابلیت‌ها با سامانه‌های جهانی معدن و کارخانه
# Global Benchmark: Mining & Processing Digital Platforms

تاریخ بررسی / Review date: 2026-12-27  
مبنای ارزیابی / Basis: وضعیت واقعی کد و آزمون مخزن عمومی + صفحات رسمی منتشرشده توسط عرضه‌کنندگان.  
دامنه / Scope: معدن روباز، ناوگان، کارخانه فرآوری، شبیه‌سازی، یکپارچگی داده و محیط سه‌بعدی.

> این سند ارزیابی فنی اولیه است، نه آزمون آزمایشگاهی محصولات تجاری و نه ادعای برابری عملکرد. قابلیت‌های عرضه‌کنندگان از صفحات رسمی محصول استخراج شده‌اند؛ ادعاهای بازاریابی بدون آزمون مستقل به‌عنوان نتیجه قطعی تلقی نشده‌اند.

## 1. سامانه‌های مرجع / Reference platforms

| سامانه | حوزه تخصصی مستندشده | قابلیت‌های شاخص بر اساس منبع رسمی |
|---|---|---|
| Hexagon MinePlan | طراحی، مدل‌سازی و برنامه‌ریزی معدن | CAD سه‌بعدی معدن، survey و point cloud، block model، pit optimization، سناریو و زمان‌بندی |
| Hexagon OP Pro / Fleet | عملیات و ناوگان | موقعیت و وضعیت لحظه‌ای ناوگان، چرخه تولید، تحلیل بارگیری/حمل، تخصیص کامیون و سلامت دارایی |
| Dassault GEOVIA | زمین‌شناسی و برنامه‌ریزی معدن | drillhole، مدل‌سازی زمین‌شناسی و بلوکی، تحلیل ژئواستاتیستیک، طراحی معدن، زمان‌بندی و ارزیابی اقتصادی سناریو |
| ABB Ability OMS | یکپارچه‌سازی عملیات معدن تا کارخانه | برنامه‌ریزی کوتاه‌مدت، fleet management، LIMS، تولید، نگهداری، KPI، تحلیل عملکرد و یکپارچگی سیستم‌ها |
| AVEVA Process / Dynamic Simulation | مهندسی و شبیه‌سازی فرآیند کارخانه | steady-state و dynamic simulation، کتابخانه واحدهای عملیاتی، مدل‌سازی رفتار گذرا، اتصال به داده عملیاتی و مهندسی |
| Bentley iTwin | پلتفرم زیرساختی دوقلوی دیجیتال | تجمیع engineering، GIS، reality data، IoT و داده سازمانی در تجربه 2D/3D وبی، کنترل دسترسی و API |

## 2. جایگاه نسخه فعلی Sargaz / Current demonstrator

| محور | Sargaz فعلی | فاصله اصلی با محصولات مرجع |
|---|---|---|
| محیط سه‌بعدی یکپارچه | صحنه اصلی واحد، انتخاب و ویرایش تجهیزات، لایه‌ها و نمایش نتایج آزمون | فاقد GIS/CRS، survey، point cloud و مدل as-built معتبر |
| مدل دارایی | CRUD تجهیزات، ابعاد، ظرفیت، availability، مختصات و اتصالات | فاقد asset registry کامل، OEM datasheet، تله‌متری و CMMS |
| معدن و حمل | شبیه‌سازی رویدادگسسته ساده برای چرخه کامیون و خوراک‌دهی به ظرفیت کارخانه | فاقد شبکه مسیر واقعی، dispatch بهینه، داده GPS و کالیبراسیون شیفت |
| زمین‌شناسی و برنامه معدن | هنوز داده و مدل واقعی وجود ندارد | block model، resource estimation، pit design و mine scheduling ساخته نشده |
| فرآیند کارخانه | شبکه ظرفیت، حل‌گر DAG تخصصی جدا، حساسیت ساده بازیابی و چند آزمون مهندسی | مدل دینامیکی کالیبره، recycle، kinetics، unit operationهای معتبر و overlay کامل حل‌گر روی صحنه باز است |
| موازنه و آزمایشگاه | موازنه محدود چهار جریان و QA/QC پایه | LIMS، نمونه‌برداری end-to-end، uncertainty/covariance و اعتبارسنجی مستقل وجود ندارد |
| آب و انرژی | بازیابی ترتیبی آب تیکنر/فیلتر به‌صورت غربالگری | موازنه کامل آب، انرژی، معرف، tailings و کنتورها وجود ندارد |
| نگهداری و قابلیت اطمینان | availability ساده در ورودی مدل | MTBF/MTTR، failure modes، CMMS، asset health و predictive maintenance وجود ندارد |
| داده و حاکمیت | ذخیره مرورگر، revision محلی، undo/redo، JSON و CSV | backend، نقش‌ها، audit trail، historian، API integration و conflict handling وجود ندارد |
| سناریو و مشاور | مقایسه محدود baseline/proposal و کارت مشاور با شواهد و تأیید انسانی | optimizer معتبر، uncertainty، economics، RCA کالیبره و تصمیم‌پذیری مبتنی بر داده واقعی باز است |

## 3. نتیجه مقایسه / What the comparison means

Sargaz در وضعیت فعلی **یک محیط یکپارچه نمایشی و نمونه اولیه تصمیم‌یار** است؛ نه رقیب عملکردی کامل GEOVIA، Hexagon، ABB یا AVEVA. این محصولات نیز یک نرم‌افزار واحد هم‌نوع نیستند: GEOVIA و MinePlan در زمین‌شناسی/طراحی/برنامه‌ریزی معدن تخصص دارند؛ Hexagon OP Pro و Wenco در fleet management و dispatch؛ ABB در اتصال عملیات معدن و کارخانه؛ AVEVA در مهندسی و شبیه‌سازی فرآیند؛ Bentley iTwin در تجمیع داده و بستر دوقلوی دیجیتال زیرساختی.

مزیت فعلی Sargaz در این مرحله، تجربه وبی واحد برای دیدن صحنه، تجهیزات، آزمون و سناریو در یک محیط کم‌هزینه و قابل توسعه است. این مزیت رابط کاربری و معماری محصول است، نه برتری مدل‌های مهندسی یا دقت محاسبات.

## 4. اولویت قابلیت‌ها برای نزدیک شدن به الگوی جهانی / Capability roadmap

### P0 — یکپارچگی واقعی مدل و تجربه واحد
1. یک canonical project model برای asset، location، process node، flow، material stream، scenario و result.
2. نمایش روی صحنه مرکزی برای تمام خروجی‌ها؛ حذف شکاف بین network model و DAG solver و overlay کردن جریان/نتیجه بر تجهیزات واقعی همان scene.
3. Data provenance برای هر مقدار: منبع، واحد، timestamp، وضعیت واقعی/مصنوعی/فرضی، کیفیت و تأیید.
4. نسخه‌بندی و snapshot قابل بازتولید سناریوها، با کنترل سازگاری و آزمون regression.

### P1 — مهندسی فرآیند و معدن
5. تکمیل flowsheet با mass/metal/water balance و نمایش چهارچوب جریان در صحنه.
6. تعریف تجهیز از روی template و datasheet سازنده، همراه با واحدها، حدود کاری، منحنی‌ها و پارامترهای قابل کالیبراسیون.
7. ارتقای مدل ناوگان از چرخه ساده به شبکه مسیر/صف/بارگیری/تخلیه و stockpile، فقط با ورودی‌های مستند.
8. گزارش PDF/CSV و داشبورد KPI قابل ردیابی به اجرای مشخص.

### P2 — مدل‌های فیزیکی و عملکردی
9. خردایش و آسیاکنی با testwork (Bond/SMC، PSD، توان و ظرفیت).
10. فلوتاسیون و جدایش با kinetics و grade-recovery و داده آزمایشگاهی.
11. آبگیری، باطله، آب، انرژی و معرف با موازنه‌های کامل و داده معتبر.
12. reliability و maintenance با failure history و CMMS.

### P3 — اتصال و اعتبارسنجی عملیاتی
13. GIS/Survey/As-built و block model با داده مالک و CRS مشخص.
14. read-only historian/SCADA/IoT و LIMS/CMMS/ERP connectors با قرارداد داده و مجوز.
15. RBAC، audit trail، مدیریت تغییر و تأیید رسمی.
16. کالیبراسیون، blind validation و پذیرش مستقل توسط مهندس/مالک فرآیند.

## 5. تصمیم اجرایی / Recommended execution rule

در قدم بعدی به‌جای افزودن ده‌ها قابلیت پراکنده، باید P0 را به‌عنوان یک بسته منسجم تحویل دهیم: «مدل داده واحد + اتصال واقعی flowsheet به صحنه اصلی + نمایش نتیجه آزمایش/سناریو روی همان تجهیزات + منشأ و کیفیت داده». این بسته پایه‌ای است که قابلیت‌های P1 تا P3 را بدون ساخت دوباره زیرساخت ممکن می‌کند.

## 6. منابع رسمی عرضه‌کنندگان / Official vendor sources

- Hexagon Mine Design & Planning: https://hexagon.com/products/mine-design-and-planning
- Hexagon OP Pro: https://hexagon.com/products/op-pro
- Hexagon Fleet Management & Operations: https://hexagon.com/products/fleet-management-and-operations
- Dassault Systèmes GEOVIA Surpac: https://www.3ds.com/products/geovia/surpac
- Dassault Systèmes GEOVIA Mine Planning & Design: https://www.3ds.com/products/geovia/mine-planning-design
- ABB Ability Operations Management System for mining: https://new.abb.com/mining/digital-applications/operations-management-system-oms-for-mining
- AVEVA Process Simulation: https://www.aveva.com/en/products/process-simulation/
- AVEVA Dynamic Simulation: https://www.aveva.com/en/products/dynamic-simulation/
- Bentley iTwin Platform: https://developer.bentley.com/itwinplatform/

## 7. محدودیت و امانت‌داری فنی / Limitations

- این benchmark بر مبنای صفحات رسمی محصول است؛ دامنه مجوز، نسخه، قابلیت‌های قابل خرید و عملکرد واقعی باید در demo/RFP/PoC هر vendor راستی‌آزمایی شود.
- امتیاز عددی یا رتبه‌بندی ساختگی ارائه نشده است.
- تا زمان دریافت داده و مجوز مالک، هر مدل واقعی معدن سرگز، ظرفیت، عیار، تجهیزات و رفتار فرآیند باید «نیازمند داده» باقی بماند.
- هیچ اتصال کنترلی به PLC/DCS و هیچ فرمان عملیاتی در این مسیر اضافه نمی‌شود.
