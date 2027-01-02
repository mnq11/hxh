# بنية الموقع

تطبيق صفحة واحدة بلا اعتماديات (HTML/CSS/JS خالص)، بمسارات hash (`#/…`) وواجهة RTL.

## ترتيب تحميل السكربتات (`site/index.html`)
`ui.js` → `app.js` → `lore.js` → `nen_guide_data.js` → `nen_scenes.js` → `nen_guide.js` → `ability_scenes.js` → `abilities_data1.js` → `abilities_data2.js` → `abilities.js` → `nen.js` → `nen_types.js` → `vows_data.js` → `vows.js` → `story_data.js` → `story.js` → `arcs_data.js` → `arcs.js` → `media_data.js` → `media.js` → `gallery_data.js` → `gallery.js` → `ux.js` → `discover.js` → `names.js` → `reader.js` → `player.js` → `watch.js` → `dialogue.js` → `progress.js` → `marks.js` → `chapters_review.js` → `speakers.js` → `persons.js` → `persons_all.js` → `verify.js`

- `app.js`: التوجيه، تحميل `site/data/*.json`، وكائن `HXH_CTX` المشترك (`E`, `charactersIn`, `epWiki`, `epVerdict`, `chips`…).
- `watch.js` / `dialogue.js`: مشغّل الحلقات والترجمات وفهرس الحوار وقائمة «الشخصيات في هذه الحلقة».
- `nen_types.js`: أنواع النن (`#/nen-type` و`#/nen-type/النوع`): مهمة واحدة بستة أنواع، ولعبة «خمّن النوع»، وصفحة لكل نوع نصها مربوط بلوح قصصي. بعد أي تعديل على نصوص الأنواع أو الألواح شغّل `node scripts/check_nen_types.js`.
- `vows.js` و`vows_data.js`: الشروط والقيود (`#/vows`، و`#/vows/الفئة`، و`#/vows/الفئة/الشخصية|القدرة`): لكل شرط مشهد بحالتين (يتحقق أو ينكسر)، ولعبة «هل ستعمل القدرة؟». النصوص في `content/vows_ar.py` وتصحيحاتها في `content/vows_ar2.py`. بعد أي تعديل شغّل `node scripts/check_vows.js`.
- `story.js` و`story_data.js` و`story.css`: القصة (`#/story` و`#/story/المحطة`): خريطة خيوط الشخصيات، ومشهد لكل محطة مربوط بنصها، وأحجام الأركات، ولعبة «أيهما حدث أولاً؟». تحترم درع الحرق عبر `HXH_STORY.shield`. بعد أي تعديل شغّل `node scripts/check_story.js`.
- `arcs.js` و`arcs_data.js` و`arcs.css`: صفحات الأركات السبعة (`#/arc/الأرك`، و`?ch=رقم` يفتح فصلاً): الأرك في دقيقة، ثم لوحة خاصة بكل أرك (من بقي في الامتحان، البرج، العنكبوت، دفتر البطاقات، المواجهات، جولات الانتخاب، الأمراء)، ثم الشخصيات قبل الأرك وبعده، ثم فصوله. درع الحرق يغطي `.ar-body`. الفحص: `node scripts/check_arcs.js`.
- `media.js` و`media_data.js` و`media.css`: الفصول والحلقات. `#/media` نظرة عامة: «من أين أكمل؟» (جسر بين الفصول والحلقات، `?at=e148` أو `?at=c69`) وخط النشر منذ 1998 بتوقفاته. و`#/media/chapters` و`/episode` و`/volume` قوائم ببحث وتصفية (`?arc=&q=&dir=desc&s=&open=رقم`). التواريخ يولّدها `scripts/build_media.py`. الفحص: `node scripts/check_media.js`.
- `gallery.js` و`gallery_data.js` و`gallery.css`: معرض الصور. `#/gallery` مقارنة المانغا بالأنمي (`?cmp=المعرّف`) ثم جدار الصور، و`#/gallery/النوع` الجدار وحده (`?m=m|a&c=لون&arc=&q=&i=المعرّف~رقم الصورة`). الأبعاد والألوان يولّدها `scripts/build_gallery.py` من النسخ المحلية. الفحص: `node scripts/check_gallery.js`.
- `map.js` و`map_data.js` و`map.css`: خريطة العالم (`#/places`، و`#/places/المعرّف`). خريطة واحدة متصلة من القارة المظلمة إلى شوارع يورك نيو: الماء واليابسة على canvas، والأماكن الـ120 أزرار فوقها. في `map_data.js` أشكال اليابسة (رسم أصلي، لا نسخة من خريطة منشورة)، وموقع كل مكان مع درجة دقته (1 على خريطة في المصدر، 2 تقريبي، 0 غير معروف)، وست رحلات بفصولها. أماكن الدقة 0 تظهر في إطار مستقل. الفحص: `node scripts/check_map.js`.
- `voices.js` و`voices.css`: بصمات الأصوات (`#/voices`): خطة حلقات تغطي كل الأصوات، وجلسات استماع وتحديد سريعة، ودقة كل شخصية. الحفظ والتصدير عبر `speakers.js`.
- `nen.js` / `nen.css`: بوابة نظام النن (`#/nen`): معمل من ثماني محطات يبني مستخدم نن واحداً (يُحفظ في `localStorage` باسم `hxh_nen_user`)، وثلاث معارك مشروحة بألواح `ability_scenes.js`، والمستخدمون حسب النوع.
- `nen_guide.js` / `nen_guide.css`: موسوعة النن التفاعلية (`#/nen-guide/المدخل`)، مدخل واحد في كل مرة مع مشهد مربوط بجمل النص في الاتجاهين. المشاهد في `nen_scenes.js`، والخلاصات وعبارات الربط في `nen_guide_data.js`، والنص نفسه في `data/lore.json`. بعد أي تعديل على النص شغّل `node scripts/check_nen_guide.js`.
- `abilities.js`: كتالوج القدرات التفاعلي (`#/abilities/الشخصية/القدرة`). كل قدرة لها لوح قصصي في `abilities_data1.js` و`abilities_data2.js`: سطر لكل خطوة بصيغة «عبارة من النص§ما يحدث§أفعال»، والأفعال موثقة في رأس `ability_scenes.js`. بعد أي تعديل على الشروح أو الألواح شغّل `node scripts/check_abilities.js`.
- `player.js` / `player.css`: مشغّل الفيديو (شريط تحكم خاص، معاينة من `content/ANIME/kf`، العجلة للصوت، ملء الشاشة للإطار كاملاً حتى تبقى الترجمة). يُستخدم في المشاهدة وصفحة الحلقة وتحديد المتحدثين.
- `persons.js` / `persons_all.js`: بصمات الشخصيات (انظر [CHARACTER_FINGERPRINTS](CHARACTER_FINGERPRINTS.md)).
- `reader.js`: قارئ المانغا المحلي. `progress.js` / `marks.js`: التقدم والعلامات (localStorage).
- `speakers.js`: صفحة تحديد المتحدثين (انظر [التعرف على المتحدثين](SPEAKER_RECOGNITION.md)).
- `verify.js` / `chapters_review.js`: صفحات التحقق ومراجعة حدود الفصول.

## تدفق البيانات
```
Hunterpedia API ─ scripts/crawl.py ─► data/pages.jsonl (غير مرفوع)
        └ scripts/build_db.py ─► data/db.json ─ enrich.py ─► data/enriched.json
content/*.py (النص العربي) + data/*.json ─ export_site_data.py / build_lore.py ─► site/data/*.json ─► site/
```
صفحات الحلقات والمانغا تقرأ فهارس محلية (`content/ANIME/manifest.json`, `assets/manga/manifest.json`) تُنتجها سكربتات الفهرسة من ملفاتك أنت.

## تخزين محلي في المتصفح
`hxh_spk` (تحديدات المتحدثين)، `hxh_spk_cast`، `hxh_nar_fix`، `hxh_clip_v`… كلها على جهاز المستخدم؛ وملف `content/ANIME/speakers.json` يُحمَّل أساساً مشتركاً لتحديدات الفريق.

- **الشبكة الشاملة** (`#/graph` و`#/graph/all`): `site/allnet.js`، تجمع بيانات الشبكتين أدناه مع `edges.json`.
- **شبكة عائلة زولديك** (`#/graph/zoldyck`): `site/zoldyck.js`، المواضع والعلاقات مكتوبة فيه.
- `site/timeline.js` + `site/timeline_data.js` (`scripts/build_timeline.py`): الخط الزمني للعلاقات بزمن القصة — `#/graph/timeline[/id]`.
- **شبكة «الوضع الحالي»** (`#/graph/now`): `site/situation.js` + `situation.css`، وبياناتها `site/situation_data.js` التي يولّدها `python scripts/build_situation.py` (المعسكرات من حقول الويكي، والعلاقات مكتوبة في السكربت بفصل كل واحدة). عند صدور فصل جديد: عدّل `CH` والعلاقات ثم أعد التوليد.
- `site/charpage.js` + `charpage.css`: هوية صفحة الشخصية (لون وهالة حسب نوع النن والصورة، أرقام قابلة للنقر، ورحلة عبر الأركات)، تستعمل `HXH_TIMELINE.appearances`. و`charsections.js` يعيد عرض أقسام الصفحة (سداسي النن والقدرات، البيانات، شجرة الأقارب، العلاقات، ذات الصلة) دون تغيير بياناتها.
- `site/fauna.js` + `fauna.css`: دليل الكائنات (`#/fauna?k=&at=&q=`) وتوسعة صفحة الكائن (حقائق سريعة، كائنات من الموطن والفئة، تنقل).
- `site/relhub.js` + `relhub.css`: مركز العلاقات في صفحة الشخصية وتبويب `#/graph/<id>`، وعرض أعضاء المنظمة وعلاقاتها في صفحتها (الخط الزمني + الوضع الحالي + القرابة + الظهور المشترك).
- `site/scene3d.js` + `scene3d.css` (المحرّك) و`scene3d_places.js` (تعريف كل مكان) و`scene3d_more.js` (مشاهد مصغّرة لبقية الأماكن: صف لكل مكان وأشكال مشتركة، وحدود الدول مأخوذة من صور الخرائط): 11 مشهداً مفصّلاً و98 مصغّراً ثلاثي الأبعاد (`#/places/<مفتاح>`) بمراحل قصصية تحترم درع الحرق؛ يحمّل `vendor/three.min.js` (r147، MIT) عند فتح مشهد فقط. و`scene3d_links.js` يشتقّ علاقات كل مكان (ضمن، فيه، بجواره، رحلات القصة) من بيانات `map.js` ويعرضها تحت المشهد ولافتاتٍ داخله (زر «الروابط»).
