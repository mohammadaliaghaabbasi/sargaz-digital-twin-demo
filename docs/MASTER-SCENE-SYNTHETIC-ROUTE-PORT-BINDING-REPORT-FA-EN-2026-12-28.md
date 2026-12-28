# گزارش نگاشت مفهومی مسیرها و پورت‌ها
# Synthetic Scene Route & Port Binding Report

تاریخ / Date: 2026-12-28
فایل نگاشت / Mapping source: `site/js/scene-route-bindings.synthetic.js`
نسخه مبنا / Scene revision: `SARGAZ-CONCEPT-LAYOUT-003`

## پوشش تعریف‌شده / Defined Coverage

- 32 مسیر بصری تعریف شده‌اند: جاده حمل، نوارهای انتقال و خطوط لوله.
- برای هر مسیر یک شناسه مسیر، دارایی مبدأ/مقصد، پورت مبدأ/مقصد و نوع جریان تعریف شده است.
- 64 شناسه پورت در فایل نگاشت یکتا هستند.
- دو مقصد بارگیری محصول به‌عنوان گره خارجی صریح تعریف شده‌اند: `EXTERNAL-CU-SHIPMENT` و `EXTERNAL-ZN-SHIPMENT`.

## وضعیت اعتبار / Verification Status

تمام این نگاشت‌ها دارای وضعیت:
- `sourceStatus = SYNTHETIC_CONCEPTUAL`
- `verificationStatus = UNVERIFIED_NOT_CANONICAL`
- `sourceRef = SARGAZ-CONCEPT-LAYOUT-003`

این داده‌ها از نام و هندسه طرح مفهومی استخراج شده‌اند تا اتصال بصری قابل ردیابی و قابل آزمون باشد. آن‌ها P&ID، طراحی مصوب، مدارک As-built یا اتصال واقعی تأییدشده سرگز نیستند و در Solver به‌عنوان اتصال عملیاتی معتبر فرض نمی‌شوند.

## مرز مهم / Important Boundary

این فایل یک لایه نگاشت مفهومی بین route geometry و پورت‌های پیشنهادی است. این نگاشت هنوز به Connectionهای canonical در ProjectStore و پورت‌های تأییدشده `domains.process` تبدیل نشده است. در inspector با برچسب «مفهومی و تأییدنشده» نمایش داده می‌شود.

## آزمون پذیرش / Acceptance

- [x] 32 route ID یکتا در تعریف نگاشت.
- [x] 64 port ID یکتا در تعریف نگاشت.
- [x] آزمون runtime: هر 32 route geometry یک binding دارد.
- [x] آزمون runtime: تمام endpoint assetها در master scene موجودند یا صریحاً EXTERNAL هستند.
- [x] آزمون browser: نمایش مبدأ، مقصد، پورت‌ها، نوع جریان و وضعیت تأییدنشده در inspector.
- [x] 64 شناسه پورت یکتا؛ هیچ route یا endpoint بدون نگاشت مفهومی نیست.
- [ ] تطبیق مهندسی: تأیید متخصص و مدارک مصوب؛ خارج از دامنه داده فعلی.

**وضعیت:** پوشش runtime و نمایش inspector آزموده شده است؛ تا تأیید متخصص و اتصال به Connectionهای canonical در ProjectStore، این نگاشت اتصال عملیاتی معتبر محسوب نمی‌شود.
