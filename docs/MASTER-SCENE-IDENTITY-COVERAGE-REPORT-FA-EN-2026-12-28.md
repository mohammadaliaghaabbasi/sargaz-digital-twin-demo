# گزارش پوشش هویت اجزای سه‌بعدی
# Master Scene Identity Coverage Report

تاریخ / Date: 2026-12-28
نسخه آزموده‌شده / Tested head: `fdf01eb727d3367b95e2d7edc87b5bde6455ab68`
اجرای مرورگر و ممیزی فضایی / Browser + spatial workflow: https://github.com/mohammadaliaghaabbasi/sargaz-digital-twin-demo/actions/runs/52333383616

## نتیجه آزمون / Test Result

| شاخص | نتیجه |
|---|---:|
| گروه‌های اصلی runtime | 88 |
| قطعات بصری ثبت‌شده | 2,625 |
| شناسه یکتای گروه | 88 از 88 |
| شناسه یکتای قطعه | 2,625 از 2,625 |
| قطعه بدون مالک معتبر | 0 |
| گروه بدون bounds رندرشده | 0 |

تمام قطعات بصری با شناسه owner-scoped ساخته می‌شوند. انواع Mesh، Line، Points و Sprite در inventory و picking لحاظ شده‌اند. قطعه از inspector قابل انتخاب است و کلیک مستقیم در Canvas نیز به قطعه و مالک آن resolve می‌شود.

All reported identities were extracted from the runtime scene, not counted from source-code declarations. The test verifies complete child coverage, unique IDs, and owner references.

## دامنه انتخاب و ویرایش / Selection & Edit Scope

- گروه مادر: شناسه مستقل، انتخاب از فهرست و Canvas، bounds و transform قابل بازرسی.
- قطعه بصری فرزند: شناسه مستقل، مالک مشخص، انتخاب و برجسته‌سازی مستقل.
- ویرایش فعلی: transform در سطح گروه مادر؛ قطعه بصری به‌تنهایی هنوز ویرایش مستقل هندسی یا پارامتر فرایندی ندارد.
- چهار رکورد canonical تجهیزات پروژه در نسخه seed موجود است؛ سایر گروه‌ها به‌عنوان master-scene groups شناخته می‌شوند و وضعیت فقدان رکورد مهندسی/اتصال/پارامتر در inspector صریح نمایش داده می‌شود.

## محدودیت اعتبار / Evidence Boundary

این گزارش فقط کامل بودن هویت runtime و انتخاب را تأیید می‌کند. این اعداد تأییدکننده ابعاد As-built، Surveyed، مشخصات سازنده، اتصال مهندسی یا صحت فرایند نیستند. هندسه همچنان مفهومی/مصنوعی است.

## وضعیت

- [x] 88 گروه runtime شناخته شده‌اند.
- [x] 2,625 قطعه بصری شناسه یکتا دارند.
- [x] همه قطعات به مالک دقیق متصل‌اند.
- [x] آزمون مرورگر دسکتاپ و mobile-emulation موفق.
- [x] ممیزی فضایی همان اجرا: 88 گروه، 0 گروه بدون bounds، 69 کاندیدای AABB.
- [x] تکرار آزمون پس از تغییرات رابط کاربری پیش‌فرض و نمایش وضعیت مالکیت/اتصال/پارامتر؛ Browser smoke و spatial audit موفق.
- [ ] تکمیل اتصال canonical و ممیزی مهندسی هندسه و پورت‌ها.

**نتیجه:** مشکل شناسایی runtime و هویت قطعات در نسخه آزموده‌شده برطرف شده است؛ دفتر تمام اجزای سه‌بعدی نمای پیش‌فرض است و جست‌وجوی قطعات هم آزموده شد. تکمیل اتصال مهندسی و اعتبار هندسه هنوز باز است.
