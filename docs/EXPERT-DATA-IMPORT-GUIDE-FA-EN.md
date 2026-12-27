# راهنمای ورود داده واقعی متخصص / Expert Real-Data Onboarding Guide

نسخه قرارداد: 1.0  
مخزن: Sargaz Digital Twin public demonstrator  
مرز استفاده: ورود داده و آماده‌سازی مدل؛ نه گواهی صحت مهندسی یا اتصال کنترلی.

## 1) گردش کار پیشنهادی متخصص

1. از Workspace اصلی وارد تب «داده‌ها / Data Hub» شوید.
2. قالب JSON چندحوزه‌ای را دریافت کنید؛ یا CSV مطابق ستون‌های پایین بسازید.
3. شناسه‌های نمونه را با شناسه‌های واقعی تجهیز، نقطه نمونه‌برداری، گمانه، پشته، مسیر، ابزار اندازه‌گیری یا سند جایگزین کنید.
4. برای هر مقدار، واحد، منبع، زمان اندازه‌گیری، بازه اعتبار و کیفیت را ثبت کنید.
5. داده خام را با `MEASURED`، داده بازبینی و تأییدشده را با `APPROVED`، فرض مهندسی را با `ASSUMED` و داده تست نرم‌افزار را با `SYNTHETIC` ثبت کنید. اگر داده ندارید `UNKNOWN` باقی بماند.
6. CSV/JSON را وارد کنید؛ داده‌ها در دفتر مرکزی ثبت و به‌صورت projection در دامنه متناظر `project.domains[domain].records` قابل خواندن می‌شوند. دفتر داده را می‌توانید به JSON یا CSV صادر کنید؛ مقدارهای ساختاریافته مثل هندسه و آرایه‌ها در JSON حفظ می‌شوند. ورود داده به‌صورت پیش‌فرض محاسبات را تغییر نمی‌دهد.
7. برای پارامترهای پشتیبانی‌شده تجهیز، رکورد را ویرایش و گزینه «اعمال صریح به مدل» را فعال کنید. شناسه تجهیز و واحد باید دقیقاً تطبیق داشته باشد.
8. پس از ورود، متخصص باید QA/QC، واحدها، محدوده اعتبار، شرایط عملیاتی، عدم‌قطعیت و انطباق با مدارک As-built را بررسی کند.

## 2) ساختار CSV

ستون‌ها:

```csv
id,domain,entityRef,field,key,value,unit,dataStatus,sourceType,sourceRef,measuredAt,validFrom,validTo,quality,uncertainty,uncertaintyUnit,approvedBy,applyToModel,notes
```

- `id`: شناسه یکتا؛ اگر خالی باشد هنگام ورود ساخته می‌شود.
- `domain`: یکی از کلیدهای ۲۲ حوزه در بخش 4.
- `entityRef`: شناسه واقعی موجودیت؛ مانند TAG تجهیز، Sample ID یا Drillhole ID.
- `field`: نام پارامتر یا فیلد.
- `key`: کلید پایدار و یکتا؛ پیشنهاد: `domain.entityRef.field`.
- `value`: مقدار عددی یا متنی. برای داده نامعلوم خالی.
- `unit`: واحد صریح؛ مقدار بدون واحد را با `dimensionless` مشخص کنید.
- `dataStatus`: `MEASURED`, `APPROVED`, `ASSUMED`, `SYNTHETIC`, `UNKNOWN`.
- `sourceRef`: شماره سند، شماره نمونه، نام فایل، شناسه تگ یا مرجع قابل پیگیری.
- `measuredAt`: زمان اندازه‌گیری ISO-8601 همراه timezone.
- `validFrom/validTo`: بازه اعتبار داده.
- `approvedBy`: مسئول/متخصص تأییدکننده.
- `applyToModel`: فقط `true` برای اتصال صریح به فیلدهای پشتیبانی‌شده تجهیز؛ در سایر موارد `false`.

## 3) ساختار JSON برای داده‌های ساختاریافته

برای GIS، هندسه، block model، آرایه‌های نمونه‌برداری، سوابق تعمیرات یا مجموعه داده‌های چندفیلدی از JSON استفاده کنید. مقدار `value` می‌تواند شیء یا آرایه JSON باشد؛ `unit` در این حالت `json` یا واحد هندسی مشخص باشد. JSON خروجی دفتر داده نیز همین ساختار را بدون تخت‌سازی حفظ می‌کند.

```json
{
  "schemaVersion": 1,
  "records": [
    {
      "domain": "site",
      "entityRef": "SURVEY-2026-001",
      "field": "control_points",
      "key": "site.SURVEY-2026-001.control_points",
      "value": {
        "crs": "EPSG:XXXX",
        "points": [
          {"id": "CP-01", "x": 0, "y": 0, "z": 0}
        ]
      },
      "unit": "json",
      "dataStatus": "MEASURED",
      "sourceType": "OWNER_SURVEY",
      "sourceRef": "Survey report [document number]",
      "measuredAt": "2026-01-01T10:00:00+03:30",
      "quality": "PENDING_REVIEW",
      "uncertainty": null,
      "uncertaintyUnit": "",
      "approvedBy": null,
      "applyToModel": false,
      "notes": "Replace all placeholders with owner survey data."
    }
  ]
}
```

نمونه بالا صرفاً ساختار ورود را نشان می‌دهد؛ CRS، مختصات و تاریخ نمونه را با داده واقعی جایگزین کنید. از EPSG فرضی یا مختصات ساختگی برای سایت استفاده نکنید.

## 4) شناسه حوزه‌ها / Domain keys

| حوزه | domain key | نمونه موجودیت‌ها |
|---|---|---|
| سایت و GIS | `site` | SURVEY, DEM, BOUNDARY, ROAD |
| زمین‌شناسی | `geology` | DRILLHOLE, DOMAIN, BLOCK, GRADE |
| برنامه‌ریزی معدن | `minePlanning` | PIT, BENCH, PHASE, SCHEDULE |
| حفاری و انفجار | `drillingBlasting` | PATTERN, HOLE, BLAST |
| ناوگان | `fleet` | TRUCK, LOADER, ROUTE, SHIFT |
| ROM و اختلاط | `romBlending` | STOCKPILE, PARCEL, BLEND |
| تجهیزات | `assets` | EQUIPMENT TAG, DATASHEET, WORK ORDER |
| فرآیند کارخانه | `process` | NODE, STREAM, PORT, PFD |
| آزمایشگاه | `laboratory` | SAMPLE, ASSAY, QAQC |
| موازنه جرم/فلز | `massBalance` | STREAM, ASSAY, BALANCE |
| خردایش | `comminution` | TESTWORK, PSD, BOND, SMC |
| فلوتاسیون | `flotation` | TEST, KINETICS, RECOVERY |
| آبگیری و باطله | `dewatering` | THICKENER, FILTER, TAILINGS |
| آب/انرژی/معرف | `utilities` | METER, WATER, POWER, REAGENT |
| نگهداری و قابلیت اطمینان | `reliability` | FAILURE, REPAIR, WORK ORDER |
| HSE و محیط زیست | `hseEnvironment` | HAZARD, INCIDENT, MONITOR |
| شبیه‌سازی | `simulation` | SCENARIO, RUN, SNAPSHOT |
| مشاور مهندسی | `advisor` | DECISION, RECOMMENDATION |
| اقتصاد | `economics` | COST BASE, CAPEX, OPEX |
| گزارش | `reporting` | REPORT, KPI, PERIOD |
| مدیریت تغییر | `changeManagement` | CHANGE, APPROVAL, ACTION |
| یکپارچه‌سازی | `integrations` | SYSTEM, TAG, DATA CONTRACT |

## 5) اتصال فعلی به محاسبات

فقط فیلدهای زیر با انتخاب صریح کاربر به تجهیز موجود در `equipment[]` متصل می‌شوند:

| field | unit لازم | اثر روی مدل |
|---|---|---|
| `capacity` | `t/h` | ظرفیت تجهیز و محاسبه گلوگاه |
| `availability` | `%` | دسترس‌پذیری تجهیز |
| `power` | `kW` | مشخصات توان تجهیز؛ هنوز در موازنه انرژی کامل مصرف نمی‌شود |
| `eff` | `%` | راندمان ثبت‌شده؛ موتورهای فیزیکی ممکن است هنوز از آن استفاده نکنند |
| `dims.length`, `dims.width`, `dims.height` | `m` | ابعاد تجهیز در صحنه سه‌بعدی |
| `name` | `text` | نام تجهیز |

برای سایر پارامترها، Data Hub در حال حاضر دفتر داده مرجع و منشأ است؛ adapter محاسباتی اختصاصی هر دامنه باید قبل از استفاده در نتایج مهندسی ساخته و آزموده شود. صرف ثبت عیار، مختصات، بازیابی، توان یا هزینه به معنای آن نیست که همه solverها خودکار از آن استفاده می‌کنند.

## 6) حداقل مدارک برای تبدیل demonstrator به twin معتبر

- **GIS/site:** مختصات و CRS مصوب، survey، DEM، boundary و برداشت As-built.
- **Geology/mine:** drillhole collars/surveys/assays، QA/QC، block model، density، domains، mine method و برنامه تولید.
- **Assets/process:** tag register، OEM datasheets، PFD/P&ID، مشخصات ابعادی، ظرفیت، curveها، موقعیت واقعی و tie-inها.
- **Metallurgy/lab:** sampling protocol، chain of custody، assays، CRM/blanks/duplicates، comminution/flotation/dewatering testwork.
- **Operations:** historian/tags، shift reports، downtime، production, water, energy, reagent, maintenance؛ با دسترسی و مجوز مالک.
- **Economics/HSE:** cost basis، quotations، assumptions، permits، monitoring و مسئولیت‌های تأیید.
- **Validation:** data reconciliation، calibration، blind test، sensitivity/uncertainty، independent review و sign-off مالک.

## 7) محدودیت‌های استقرار فعلی

- ذخیره‌سازی در `localStorage` همان مرورگر است؛ بین دستگاه‌ها/متخصصان همگام نمی‌شود.
- Data Hub یک ابزار ورود داده و نگهداری provenance است؛ جایگزین LIMS، historian، CMMS، GIS یا پایگاه داده سازمانی نیست.
- هیچ اتصال زنده یا نوشتن روی PLC/DCS وجود ندارد.
- قبل از استفاده عملیاتی، backend امن، احراز هویت، RBAC، audit trail سمت سرور، کنترل نسخه/تعارض، پشتیبان‌گیری و مجوزهای دسترسی لازم است.
- همه مدل‌ها باید با داده مالک کالیبره و مستقل اعتبارسنجی شوند؛ این نسخه demonstrator است.
