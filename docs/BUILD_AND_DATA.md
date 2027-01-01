> هذا الملف هو دليل البناء وإعادة توليد البيانات (كان README المشروع قبل إعادة التنظيم). نظرة عامة في [README](../README.md).

# مرجع قصة Hunter × Hunter

توثيق عربي للقصة وحدها (المانغا + أنمي 2011 كخريطة للأحداث): الشخصيات، المنظمات، الأماكن، نظام النن، القدرات، القارة المظلمة وحرب الخلافة، الأقواس والفصول.
**خارج النطاق ومحذوف:** الموسيقى والأغاني، السلع، الألعاب، المسرحيات والأفلام والروايات، أنمي 1999 وOVA، الشخصيات غير الأساسية (non-canon)، استفتاءات الشعبية، وكل ما يخص المؤلف كشخص.

## التشغيل
```
python serve_root.py          # يفتح http://localhost:8000/site/
```
تشغيل الموقع لا يحتاج إلى حزم Python إضافية. لإعادة بناء قاعدة البيانات ثبّت `python -m pip install -r requirements.txt` أولاً. لاختبارات المتصفح الاختيارية استخدم `python -m pip install -r requirements-dev.txt` ثم `python -m playwright install chromium`.

## صفحات الموقع
| المسار | المحتوى |
|---|---|
| `#/story`, `#/arc/<arc>` | القصة والأقواس السبعة |
| `#/characters`, `#/groups`, `#/items`, `#/fauna`, `#/cards` | السجلات (1662 سجلاً في التطبيق: بيانات المصدر الأصلية مع سجل الفصل 0 من Mangadar) |
| `#/places`, `#/places/<id>` | خريطة العالم: 120 مكاناً، ست رحلات، وفهرس حسب المنطقة |
| `#/nen` ثم `#/nen-guide` | نظام النن + موسوعة من 53 مدخلاً (الأساسيات، المبادئ، التقنيات، الأنواع، القيود، التدريب…) |
| `#/abilities` | 259 قدرة لـ 156 شخصية، 72 منها بشرح عربي |
| `#/lore`, `#/lore/<id>` | 19 ملفاً: امتحان الصيادين، الرابطة، البروج، انتخابات الرئيس 13، القارة المظلمة، التهديدات الخمسة، الحوت الأسود، كاكين، حرب الخلافة، فرقة العناكب، آل زولديك، مجزرة كورتا، مدينة النيازك، نمل الكيميرا، جزيرة الطمع… |
| `#/media` | الفصول (424 سجلاً: الفصل 0، والفصول 1–420، وثلاثة فصول خاصة)، وحلقات 2011 (148)، والمجلدات (40) |
| `#/gallery` | أغلفة المجلدات وصور الفصول ولقطات الحلقات |
| `#/stats` | إحصاءات من السجلات نفسها |
| `#/graph` | شبكة العلاقات |

## إعادة بناء البيانات
```
python -m pip install -r requirements.txt
python scripts/crawl.py && python scripts/build_db.py && python scripts/enrich.py
python scripts/prune_scope.py            # يبقي نطاق القصة فقط (scripts/scope.py)
python scripts/export_site_data.py       # site/data/entities.json, edges.json, content.json
python scripts/extract_abilities.py      # data/abilities_raw.json
python scripts/build_lore.py             # site/data/lore.json
```
النصوص العربية في `content/` (`arcs_world_ar.py`, `chars_ar.py`, `lore_nen_ar.py`, `lore_world_ar.py`, `abilities_ar.py`) مكتوبة بصياغة مستقلة. بيانات الويكي بترخيص CC BY-SA.

## الصور
الصور تُحمَّل مباشرة من Hunterpedia. لنسخها محلياً: `python scripts/download_images.py` (تحتاج أن يسمح جهازك بالنطاق `static.wikia.nocookie.net`) ثم يلتقطها الموقع تلقائياً من `assets/images/` مع الرجوع للرابط الأصلي عند غياب الملف. الحقوق: © Yoshihiro Togashi / Shueisha.

## صفحات المانغا المحلية
فهرس الفصول يعرض السجلات الـ423 كلها في الجدول أو البطاقات. لعرض صفحات نسخة محلية داخل صفحة الفصل، ضع الصور في مجلد الفصل ثم أنشئ الفهرس:
```
assets/manga/hunter-x-hunter/chapter-001/001.jpg
assets/manga/hunter-x-hunter/chapter-001/002.jpg
python scripts/index_manga.py
```
لتحميل الفصول المرقمة 0–420 من Mangadar ثم إنشاء الفهرس تلقائياً، شغّل:
```
python scripts/download_mangadar.py
```
ينزّل السكربت الصور المعلنة في صفحات الفصول ويحفظها في مجلد مستقل لكل فصل، مع إيقاع طلبات محدود والاستئناف بتخطي الصور الموجودة. يمكن تحديد مدى أصغر مثل `--start 0 --end 5`؛ والاستجابة 403 توقف التنزيل ولا يحاول السكربت الالتفاف عليها. يتطلب الوصول إلى Mangadar من جهازك.

لإنشاء مجلدات السجلات الـ424 مسبقاً قبل التنزيل، استخدم `python scripts/index_manga.py --init-folders`. مجلدات الفصول المرقمة تستخدم `chapter-000` إلى `chapter-420`. للفصول الخاصة استخدم أسماء `hisoka-s-past` و`kurapika-s-memories-part-one` و`kurapika-s-memories-part-two`؛ وهما جزآ ذكريات كورابيكا المسجلان محلياً 0A و0B. تُقبل JPG وPNG وWebP وAVIF، وتُرتّب الصفحات طبيعياً حسب أرقام أسمائها. ولأرشيفات CBZ/ZIP المحلية المسماة مثل `chapter-001.cbz` ضعها في مجلد ثم شغّل:
```
python scripts/index_manga.py --archives assets/manga/archives
```
تُستخرج صور الأرشيف إلى مجلد الفصل، ثم تُكتب `assets/manga/manifest.json` ليقرأه الموقع. أداة الفهرسة لا تتصل بأي موقع؛ ضع فيها الملفات التي حصلت عليها عبر وصولك المصرّح به. خلال فحص صفحة Mangadar، أعادت طلبات صور الفصول 403، لذلك لم تُنزّل صور منها ولم تُتجاوز هذه الاستجابة.

## ملاحظة
الموقع النشط هو `site/`، وتُبنى بياناته من `data/` و`content/` باستخدام `scripts/` الموجودة في جذر المشروع. مجلد `hxh-reference/` نسخة أقدم محفوظة للمقارنة، وليس موقع التشغيل. بيانات الموقع الحالية تغطي المانغا حتى الفصل 420 وأنمي 2011 حتى الحلقة 148؛ تحقق من المصدر عند تحديثها.
