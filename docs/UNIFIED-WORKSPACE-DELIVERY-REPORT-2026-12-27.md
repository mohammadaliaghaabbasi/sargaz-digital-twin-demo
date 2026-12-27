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
