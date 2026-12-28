# ممیزی اجرایی مدل مرجع سرگز — مرحله بعدی
# Sargaz Reference Model Audit — Next Engineering Gate

تاریخ / Date: 2026-12-28
شاخه / Branch: feat/reference-model-audit-register
مبنای کد / Code baseline: main @ 0acb3db32efb5b06848311ccb6ebf10ee0d49898

## هدف
این سند، مدل مرجع را از «یک baseline نرم‌افزاری» به «دفتر ثبت شواهد مهندسی» نزدیک می‌کند. baseline فعلی فقط snapshot داده‌های موجود در برنامه است؛ به‌خودی‌خود مدل واقعی معدن یا کارخانه نیست.

## یافته‌های تأییدشده از مخزن
1. فایل `site/data/plant-layout.synthetic.json` صریحاً `dataset_status=SYNTHETIC`، `scale_status=not_to_scale` و دستگاه مختصات محلی دلخواه را اعلام می‌کند. `north_reference` تهی است. مختصات و ابعاد آن قابل استفاده برای جانمایی واقعی نیستند.
2. همین فایل شامل ۱۷ شناسه تجهیز/دارایی مفهومی است (از ROM-01 تا TAIL-FP)، اما seed اولیه `SargazProjectStore` در `site/js/plant-project-store.js` چهار تجهیز (CR-01، ML-01، FLOT-CU، TH-TL) و سه اتصال دارد. این دو منبع دو نمای داده با دامنه متفاوت‌اند؛ نباید بی‌بررسی با هم ادغام یا به‌عنوان inventory کامل معرفی شوند.
3. برخی تجهیزات و مسیرها در فایل layout فقط فرضیه/سناریوی جایگزین هستند؛ برای نمونه FLOT-BULK صراحتاً مسیر جایگزین مفهومی است و TAIL-FP فقط به‌عنوان خانواده تجهیز گزارش عمومی شده، نه دارایی با تعداد/مکان/ابعاد تأییدشده.
4. گراف موجود شامل شاخه‌های Cu و Zn و اتصال‌های مشترک به TH-TL است؛ وجود این گراف در JSON، مدرک فلوشیت مصوب نیست. اتصال FLOT-CU → COND-ZN در route alternative و مسیرهای Zn باید با PFD/P&ID و مهندس فرآیند تطبیق داده شوند.
5. مدل مرجع در کد از Working جدا و محافظت می‌شود، اما ایجاد baseline از وضعیت موجود فقط «ثبت وضعیت فعلی» است. اگر منبع اولیه synthetic باشد، baseline نیز synthetic می‌ماند.

## تصمیم معماری
- Reference = نسخه شواهد تأییدشده و قفل‌شده؛ تا قبل از ورود اسناد مالک، baseline فعلی با برچسب DEMO/SYNTHETIC حفظ می‌شود و به As-built ارتقا نمی‌یابد.
- Working = نسخه قابل ویرایش که هر تغییر آن revision مستقل می‌سازد.
- Simulation Run = snapshot تغییرناپذیر برنامه‌ای از یک revision مشخص؛ نتایج هرگز به هندسه یا داده ورودی بازنویسی نمی‌شوند.
- یک Asset ID واحد باید در registry، geometry adapter، process graph، data catalog، solver و scene overlay استفاده شود.
- هیچ تبدیل واحد/مختصات ضمنی مجاز نیست. هر geometry adapter باید CRS، datum، axis order، unit، origin/transform و tolerance را اعلام کند.
- شناسه‌های تکراری یا ناسازگار بین فایل layout و project store باید در مرحله import به‌صورت conflict گزارش شوند؛ ادغام خودکار ممنوع است.
- «گزارش‌شده عمومی»، «طراحی»، «برداشت‌شده»، «As-built»، «اندازه‌گیری‌شده» و «تأییدشده» وضعیت‌های جدا هستند.

## ثبت شواهد و ورودی‌های لازم
| حوزه | وضعیت فعلی | مدرک لازم برای عبور |
|---|---|---|
| محدوده و مختصات سایت | نامعلوم / DATA_GATED | Survey با CRS، datum، واحد، شمال، نقاط کنترل و دقت |
| توپوگرافی، پیت و bench | موجود نیست | سطح برداشت‌شده، خطوط شکست، پیت/رمپ/bench و تاریخ برداشت |
| جاده و ناوگان | مفهومی / DATA_GATED | نقشه مسیر، عرض/شیب/شعاع، ناوگان و چرخه واقعی |
| تجهیزات کارخانه | inventory کامل تأیید نشده | Equipment List مصوب با tag، سازنده، مدل، ابعاد، ظرفیت، توان و موقعیت |
| فلوشیت | مسیر مفهومی/متنازع | PFD/P&ID، stream table، ports، split، recycle و مرزهای عملیاتی |
| خوراک و عیار | داده معتبر ثبت نشده | نمونه‌برداری، assay، timestamp، QA/QC و uncertainty |
| آب و انرژی | داده کامل ثبت نشده | meter/historian، موازنه، واحد و دوره زمانی |
| هندسه سازنده | LOD2/LOD3 تأییدشده موجود نیست | CAD/IFC/STEP/GLB مجاز و اتصال به Asset ID |
| مالکیت و تأیید | تأیید مالک برای dataset حاضر ثبت نشده | مجوز استفاده و نام/سمت تأییدکننده فنی |

## Gate بعدی: حل ناسازگاری منبع و قرارداد import
قبل از افزودن هندسه واقعی، باید adapter واحد ساخته شود که:
1. هر منبع را با dataset ID، revision، status و provenance وارد کند.
2. فهرست دارایی‌ها را با کلید پایدار تطبیق دهد و missing/duplicate/conflicting IDs را گزارش کند.
3. هندسه را تنها پس از تأیید واحد و CRS به مختصات صحنه تبدیل کند.
4. توپولوژی فرآیند را از روی connection IDs و ports بخواند، نه خطوط تزئینی یا ترتیب آرایه.
5. import را اتمیک انجام دهد: خطا در validation نباید بخشی از مدل را اعمال کند.
6. گزارش تغییرات را به Reference/Working comparison و audit log متصل کند.

## وضعیت
- انجام‌شده: ثبت ممیزی ساختاری و machine-readable؛ شناسایی عدم‌تطابق دامنه inventory؛ حفظ مرز Synthetic.
- در حال انجام: پیاده‌سازی تست regression برای جلوگیری از پنهان‌شدن اختلاف inventory و ادغام خام داده.
- مسدود با داده بیرونی: CRS/Survey، Equipment List، PFD/P&ID، OEM assets، historian و تأیید مالک.
- خارج از ادعای این مرحله: صحت As-built، کالیبراسیون فرآیند یا پذیرش عملیاتی.



## تکمیل نرم‌افزاری بعدی / Software implementation in this gate
- قرارداد قابل‌اجرا برای CRS و تبدیل مختصات ساخته شد: افقی/Datum، واحد، ترتیب محور، مبدأ، شمال و tolerance باید صریح باشند؛ تبدیل مختصات بدون این داده‌ها رد می‌شود.
- تطبیق فهرست دارایی‌ها پیاده شد: شناسه‌های تکراری، اختلاف بین منابع و دارایی‌های غایب گزارش می‌شوند؛ هیچ ادغام خودکاری انجام نمی‌شود.
- اعتبارسنجی گراف فرآیند پیاده شد: هر Stream باید شناسه یکتا، دو Asset ثبت‌شده، دو Port ثبت‌شده و واحد داشته باشد.
- Import Plan اتمیک است: وجود خطا به معنی رد کامل طرح ورود است؛ هیچ mutation روی مدل جاری انجام نمی‌شود.
- آزمون‌های Node برای تبدیل مختصات، inventory conflict، ports/streams و رد import ناقص به CI افزوده شدند.

## وضعیت شش مانع تکمیل / Six remaining completion gates
| مورد | اقدام نرم‌افزاری | مانع بیرونی / پذیرش نهایی |
|---|---|---|
| ۱ هندسه و مختصات واقعی | قرارداد CRS و import validation | Survey، control points، سطح برداشت و As-built مالک |
| ۲ هندسه OEM و LOD2/3 | ثبت geometryRef، LOD و provenance در Asset Registry | فایل مجاز OEM/CAD و ابعاد تأییدشده |
| ۳ داده عملیاتی | data catalog و قرارداد connector با timestamp/quality | دسترسی read-only و مجاز به SCADA/Historian؛ این build هیچ فرمان کنترلی نمی‌فرستد |
| ۴ حل‌گرهای آب/انرژی/معدن/فرآوری | جداسازی ورودی‌ها، ثبت واحد/کیفیت و منع ادعای validated با داده synthetic | داده‌های کالیبراسیون، تست و تأیید متخصص حوزه |
| ۵ ذخیره‌سازی دائمی چندکاربره | export/import محلی و snapshot مرورگر موجود؛ API/backend contract هنوز پیاده‌سازی نشده | backend امن، احراز هویت، مجوزها، backup و سیاست نگهداری |
| ۶ Safari واقعی | تست خودکار Chromium و responsive emulation | اجرای تست روی Safari واقعی macOS/iOS و ثبت نسخه سیستم‌عامل/دستگاه |

**وضعیت واقعی:** قرارداد import و تست‌های آن در این شاخه پیاده شده‌اند؛ این به معنی ورود داده واقعی یا رفع موانع خارجی نیست. Backend چندکاربره، connector زنده، حل‌گرهای کالیبره و تست فیزیکی Safari هنوز تکمیل نشده‌اند.

## English summary
The current baseline is a protected application snapshot, not an owner-verified Sargaz reference. The synthetic layout declares arbitrary local coordinates and not-to-scale geometry. Its 17 conceptual asset IDs differ in scope from the four-equipment ProjectStore seed. The two sources must not be silently merged. The software gate now includes a CRS-explicit coordinate contract, inventory conflict reporting, asset-owned port validation for process streams and an atomic import-plan validator. The five focused Node tests passed locally; GitHub Actions status is not yet confirmed. Real geometry and process validation remain gated by owner-approved survey, equipment register, PFD/P&ID, OEM files and operating data.
