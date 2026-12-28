# دفتر ثبت یکپارچه دارایی‌ها / Unified Asset Registry — 2026-12-28

## هدف / Purpose
یک نمای هویتی واحد و فقط‌خواندنی روی مجموعه‌های موجود Working ایجاد شده است؛ این کار داده‌های فعلی را به مخزن موازی منتقل نمی‌کند و شناسه‌ها را بی‌اجازه ادغام یا بازنویسی نمی‌کند.

## دامنه / Scope
- تجهیزات موجود در `equipment` با همان Equipment ID.
- اشیای مکانی/سازه‌ای موجود در `sceneObjects` مانند bench، road، stockpile، building و سایر انواع ثبت‌شده با همان Object ID.
- اتصالات فرآیندی موجود در `links` با همان Connection/Link ID.
- هر رکورد داده‌ای که به `entityRef` یا `assetId` اشاره کند، در ممیزی پیوند داده بررسی می‌شود.

## قرارداد / Contract
- `SargazAssetRegistry.list()` نمای یکپارچه می‌دهد؛ `get(id)` رکورد را پیدا می‌کند؛ `audit()` شناسه‌های تکراری میان مجموعه‌ها، endpoint نامعتبر و provenance هندسه را گزارش می‌کند.
- `audit().unlinkedData` ارجاع داده‌ای که به دارایی شناخته‌شده متصل نیست را گزارش می‌کند؛ رکورد را حذف یا خودکار remap نمی‌کند.
- وضعیت دیداری `visible` مستقل از وضعیت عملیاتی `enabled` باقی می‌ماند.
- این Registry در این revision یک **projection/adapter** بر داده‌های canonical موجود است، نه مهاجرت به جدول واحد persisted. CRUD همچنان از APIهای موجود Store عبور می‌کند تا history/revision/undo حفظ شود.

## آزمون / Tests
آزمون‌ها پوشش می‌دهند: تجمیع سه مجموعه، حفظ ID، تشخیص collision بین مجموعه‌ها، endpoint نامعتبر و داده بدون مرجع معتبر.

## محدودیت / Boundary
این کار مختصات survey، دارایی واقعی جدید، تأیید PFD/P&ID یا صحت هندسه را ایجاد نمی‌کند. داده‌های مصنوعی/مفهومی همان وضعیت قبلی را حفظ می‌کنند. تبدیل projection به Registry persisted و اتصال چندکاربره در مرحله بعد، پس از قرارداد مهاجرت و backend بررسی خواهد شد.

## توسعهٔ ممیزی حوزه‌ای و اجرای شبیه‌سازی / Domain and simulation provenance audit

در نسخهٔ بعدی، Registry علاوه بر سه مجموعهٔ هویتی، تمام آرایه‌های رکوردی زیر `project.domains` را به‌صورت شمارش و گزارش ممیزی می‌کند؛ بدون ساخت شناسهٔ جعلی و بدون ادغام با دارایی‌های مکانی:
- geology، minePlanning، drillingBlasting، fleet، romBlending، assets
- process، laboratory، massBalance، comminution، flotation، dewatering، utilities
- reliability، hseEnvironment، simulation، advisor، economics، reporting، changeManagement، integrations و site

موارد گزارش‌شده:
- شمارش حوزه/مجموعه/رکورد؛
- رکوردهای فاقد شناسهٔ پایدار؛
- ارجاع‌های صریح `entityRef`، `assetId`، `equipmentRef`، `nodeRef` و `streamRef` که به شناسهٔ شناخته‌شده متصل نیستند؛
- رکوردهای دادهٔ بدون مقصد شناخته‌شده؛
- اجرای شبیه‌سازی فاقد snapshot/fingerprint یا دارای اختلاف میان `model_revision` و `model_snapshot.revision`.

ارجاع به یک شناسهٔ موجود در حوزهٔ دیگر به‌عنوان شناسهٔ حوزه‌ای حل می‌شود، اما این کار به معنی تأیید صحت داده یا تطبیق مهندسی نیست.

## مرزهای فنی / Technical boundaries
- Registry همچنان یک projection ممیزی‌پذیر روی مدل Working است؛ backend چندکاربره یا آرشیو دائمی ابری اضافه نشده است.
- اجرای شبیه‌سازی فقط در صورت وجود snapshot و fingerprint با revision آن تطبیق داده می‌شود؛ این آزمون، اعتبار علمی solver یا صحت کالیبراسیون را اثبات نمی‌کند.
- دادهٔ زندهٔ SCADA/Historian و دسترسی OEM/Survey هنوز به اتصال و مجوز منبع نیاز دارد.
