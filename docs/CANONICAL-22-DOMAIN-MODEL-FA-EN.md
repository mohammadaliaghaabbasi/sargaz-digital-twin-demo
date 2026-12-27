# مدل داده مرجع یکپارچه ۲۲ حوزه / Canonical 22-Domain Project Model

تاریخ / Date: 2026-12-27  
نسخه / Version: Project schema v2  
وضعیت / Status: زیرساخت داده مشترک تحویل اولیه؛ همه قابلیت‌های مهندسی هنوز تکمیل یا اعتبارسنجی نشده‌اند.

## هدف / Purpose

تمام ۲۲ حوزه محصول زیر یک شیء پروژه و یک revision مشترک نگهداری می‌شوند. مدل‌های سایت، زمین‌شناسی، برنامه‌ریزی معدن، حفاری، ناوگان، ROM، دارایی‌ها، فرآیند، آزمایشگاه، موازنه، خردایش، فلوتاسیون، آبگیری، آب/انرژی/معرف، قابلیت اطمینان، HSE، شبیه‌سازی، مشاور، اقتصاد، گزارش، مدیریت تغییر و یکپارچگی داده دیگر نباید به پروژه‌های مرورگری جداگانه تبدیل شوند.

All 22 domains live under one project document and share the project revision, equipment registry, process graph, scenarios and run history. This is a data architecture foundation, not a claim that every engineering capability is complete.

## قرارداد پروژه / Project contract

- `schemaVersion: 2` — مهاجرت خودکار مدل‌های قبلی هنگام load/save.
- `equipment[]` — شناسه پایدار تجهیز، نوع، ظرفیت، availability، توان، ابعاد، موقعیت و metadata.
- `links[]` — یال‌های ارتباطی با ارجاع به شناسه تجهیز؛ مقصد/مبدأ نامعتبر رد می‌شود.
- `domains.process.nodes/edges` به‌صورت projection از `equipment[]/links[]` ساخته می‌شوند؛ شناسه موازی و مستقل برای همان تجهیز/اتصال ایجاد نمی‌شود.
- `domains` — دقیقاً ۲۲ ظرف دامنه با کلیدهای پایدار و وضعیت مستقل.
- `dataCatalog[]` — ثبت منابع داده و قرارداد منشأ؛ API ثبت داده، واحد و status را اجباری می‌کند و برای MEASURED منبع/زمان و برای APPROVED مرجع/تأییدکننده را الزام می‌کند.
- `domains[domain].records[]` — projection خودکار رکوردهای Data Hub به حوزه متناظر؛ دفتر مرکزی منبع یگانه است و هر حوزه داده‌های خود را از همان رکوردها می‌خواند، بدون کپی مستقل.
- `dataQualitySummary` — شمارش MEASURED/APPROVED/ASSUMED/SYNTHETIC/UNKNOWN؛ با ورود هر داده مالک یا فرض مهندسی، وضعیت کل پروژه به `MIXED_UNVALIDATED` تغییر می‌کند تا هیچ‌کس آن را به اشتباه twin واقعی و کالیبره تلقی نکند.
- APIهای `registerDataRecord()`، `updateDataRecord()`، `removeDataRecord()`، `importDataRecords()`، `exportDataTemplate()` و `getDataCatalog()` برای CRUD، ورود گروهی و خواندن provenance در دسترس‌اند.
- پنل مرکزی Data Hub ورود JSON/CSV، خروجی JSON/CSV، ویرایش/حذف رکوردها و قالب متخصص چندحوزه‌ای (نمونه پارامترهای خالی برای هر ۲۲ حوزه) را در اختیار کاربر می‌گذارد؛ JSON مقدارهای شیء/آرایه‌ای مثل survey و payloadهای block model را حفظ می‌کند.
- هر ویرایش رکورد، snapshot قبلی آن را در آرایه revisions (حداکثر ۲۰ نسخه محلی) نگه می‌دارد.
- Data Hub شمارش وضعیت کیفیت داده را نشان می‌دهد و پروژه دارای داده ترکیبی را با برچسب `MIXED_UNVALIDATED` مشخص می‌کند.
- `scenarios[]` و `runs[]` — سناریوها و اجرای محاسبات با revision مرجع.
- ذخیره‌سازی فعلی همچنان localStorage مرورگر است؛ این schema به‌تنهایی backend، هم‌زمانی چندکاربره یا audit trail سازمانی ایجاد نمی‌کند.

## ۲۲ حوزه / Domain registry

| حوزه | وضعیت آغازین | داده‌های اصلی |
|---|---|---|
| Site / GIS | DATA_GATED | CRS، survey، surfaces، boundaries |
| Geology / Block model | DATA_GATED | domains، drillholes، blocks، grade models |
| Mine planning | DATA_GATED | benches، phases، schedules، constraints |
| Drilling & blasting | CONCEPTUAL | patterns، holes، blast records |
| Fleet & dispatch | SCREENING | routes، vehicles، cycles، dispatch rules |
| ROM & blending | PARTIAL | stockpiles، parcels، blend plans |
| Assets & equipment | PARTIAL | equipment registry، datasheets، maintenance plans |
| Process & flowsheet | PARTIAL | nodes، edges، ports، streams |
| Sampling & laboratory | SCREENING | samples، assays، QA/QC batches |
| Mass/metal balance | SCREENING | balances، constraints، reconciliations |
| Comminution | DATA_GATED | testwork، models |
| Flotation | SCREENING | testwork، kinetics، products |
| Dewatering & tailings | SCREENING | thickening/filtration tests، tailings |
| Water/energy/reagents | DATA_GATED | water، energy، reagents |
| Reliability & maintenance | DATA_GATED | failure events، work orders، indicators |
| HSE & environment | DATA_GATED | hazards، incidents، environmental samples |
| Simulation | PARTIAL | scenarios، snapshots، runs |
| Engineering advisor | SCREENING | recommendations، decisions |
| Economics | DATA_GATED | cost bases، CAPEX/OPEX، evaluations |
| Reporting | PARTIAL | report definitions، exports |
| Change management | NOT_IMPLEMENTED | requests، approvals، actions |
| Integrations | NOT_CONNECTED | connectors، data contracts |

وضعیت هر ظرف صرفاً بیانگر سطح فعلی قابلیت/داده است؛ وجود کلید یا آرایه به معنای پیاده‌سازی موتور محاسباتی آن حوزه نیست.

## منشأ و کیفیت داده / Data provenance contract

هر مقدار مهندسی جدید باید تا حد امکان این metadata را حمل کند؛ کیفیت QA و عدم‌قطعیت نیز برای تحلیل مهندسی ثبت می‌شوند:

```json
{
  "value": 0,
  "unit": "t/h",
  "dataStatus": "SYNTHETIC",
  "sourceType": "DEMO_INPUT",
  "sourceRef": null,
  "measuredAt": null,
  "validFrom": null,
  "validTo": null,
  "quality": "UNVERIFIED",
  "uncertainty": null,
  "uncertaintyUnit": "",
  "approvedBy": null,
  "notes": "Illustrative only"
}
```

وضعیت‌های مجاز پیشنهادی:
- `MEASURED`: اندازه‌گیری خام با منبع و زمان مشخص.
- `APPROVED`: داده بازبینی و تأییدشده توسط مالک/مسئول.
- `SYNTHETIC`: داده ساختگی صرفاً برای آزمون نرم‌افزار.
- `ASSUMED`: فرض مهندسی صریح و قابل جایگزینی.
- `UNKNOWN`: مقدار نامعلوم؛ نباید با مقدار پیش‌فرض پنهان جایگزین شود.

## ورود داده واقعی توسط متخصص / Expert data onboarding

1. از پنل «داده‌ها» قالب JSON چندحوزه‌ای بگیرید یا CSV را با ستون‌های `id,domain,entityRef,field,key,value,unit,dataStatus,sourceType,sourceRef,measuredAt,validFrom,validTo,quality,approvedBy,applyToModel,notes` آماده کنید.
2. برای هر رکورد شناسه تجهیز/نمونه، پارامتر، مقدار، واحد، حوزه و کلید پایدار تعیین کنید. چندین مقدار زمانی برای یک پارامتر مجاز است؛ شناسه رکورد باید یکتا باشد.
3. داده `MEASURED` باید مرجع منبع و زمان اندازه‌گیری داشته باشد؛ داده `APPROVED` باید مرجع و تأییدکننده داشته باشد. فرض مهندسی را `ASSUMED` ثبت کنید. مقدار نامعلوم را `UNKNOWN` بگذارید.
4. فقط فیلدهای پشتیبانی‌شده تجهیزات (ظرفیت t/h، دسترس‌پذیری %، توان kW، راندمان %، ابعاد m و نام) با انتخاب صریح «اعمال به مدل» به مدل اصلی تجهیز متصل می‌شوند. داده‌های دیگر در دفتر داده نگهداری می‌شوند تا adapter و مدل تخصصی آن حوزه تکمیل شود.
5. داده واردشده از CSV/JSON به‌صورت پیش‌فرض به مدل محاسباتی متصل نمی‌شود مگر اینکه `applyToModel=true` و فیلد/واحد/تجهیز معتبر باشد.
6. قالب خالی ۲۲ حوزه صرفاً فهرست پارامترهای پیشنهادی برای ورود است؛ شناسه‌های نمونه و مقادیر UNKNOWN، داده واقعی سایت محسوب نمی‌شوند.
7. قبل از استفاده واقعی، متخصص باید مرجع داده، مبنای اندازه‌گیری، محدوده اعتبار، شرایط عملیاتی، عدم‌قطعیت و تأیید را بررسی کند. ورود داده به‌تنهایی کالیبراسیون یا اعتبارسنجی فیزیکی ایجاد نمی‌کند.

## قواعد مهندسی / Engineering rules

1. شناسه تجهیز، گره فرآیند و جریان باید در تمام پنل‌ها یکسان بماند.
2. نتایج آزمون و سناریو باید project revision، ورودی‌ها، واحدها، status داده و snapshot مدل را ثبت کنند.
3. هیچ داده مصنوعی یا فرضی نباید به‌عنوان داده واقعی سایت نمایش داده شود.
4. نتایج آزمایشگاه، معدن، کارخانه و سناریو باید از همین پروژه مشترک خوانده شوند؛ کپی موازی و بدون پیوند ممنوع.
5. مدل DAG تخصصی باید در گام بعدی به همین process graph و شناسه تجهیزات متصل شود؛ تا قبل از آن دو solver هنوز یک موتور واحد محسوب نمی‌شوند.
6. اتصال آینده به LIMS/CMMS/historian/SCADA فقط با مجوز، قرارداد داده و دسترسی read-only طراحی می‌شود. هیچ مسیر فرمان PLC/DCS تعریف نشده است.
7. برای سایت واقعی، CRS، survey، block model، OEM datasheet، testwork و سوابق عملیاتی باید از مالک دریافت و مستقل اعتبارسنجی شوند.

## تحویل و آزمون / Delivery & verification

- Store schema v2، حفظ backward compatibility در مسیر load/normalize، و نگهداری domainهای ناشناخته در سطح پروژه.
- process graph در normalize از registry تجهیزات و links مشتق می‌شود؛ آزمون مرورگر برابری تعداد و شناسه‌ها را کنترل می‌کند.
- رکوردهای واردشده در Data Hub در normalize به `domains.site.records`، `domains.geology.records` و حوزه متناظر projection می‌شوند؛ آزمون مرورگر projection داده survey به Site را کنترل می‌کند.
- آزمون مرورگر اکنون وجود هر ۲۲ domain، وضعیت‌های آغازین Site و Process، ثبت داده مصنوعی، رد داده MEASURED فاقد منبع/زمان، ورود/ویرایش داده متخصص از UI، snapshot نسخه قبلی، اعمال صریح ظرفیت تجهیز، دریافت قالب و ورود CSV دارای BOM را بررسی می‌کند.
- این آزمون، صحت داده معدن/کارخانه یا اعتبار فیزیکی مدل‌ها را اثبات نمی‌کند.
- هنوز data catalog عمومی برای همه دامنه‌هاست و adapter محاسباتی اختصاصی برای GIS، geology، fleet، LIMS، metallurgy، utilities، reliability و economics کامل نیست.
- ذخیره‌سازی همچنان localStorage همان مرورگر است؛ برای کار چندمتخصصی باید backend، احراز هویت، نقش‌ها، audit trail و کنترل نسخه سرور ساخته شود.
- گام بعد: اتصال جریان‌های DAG به equipment IDs و ترسیم stream overlay روی همان scene مرکزی؛ سپس adapterهای دامنه‌ای و آزمون‌های regression.
