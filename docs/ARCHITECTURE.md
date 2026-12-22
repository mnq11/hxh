# بنية الموقع

تطبيق صفحة واحدة بلا اعتماديات (HTML/CSS/JS خالص)، بمسارات hash (`#/…`) وواجهة RTL.

## ترتيب تحميل السكربتات (`site/index.html`)
`ui.js` → `app.js` → `lore.js` → `ux.js` → `discover.js` → `names.js` → `reader.js` → `watch.js` → `dialogue.js` → `progress.js` → `marks.js` → `chapters_review.js` → `speakers.js` → `verify.js`

- `app.js`: التوجيه، تحميل `site/data/*.json`، وكائن `HXH_CTX` المشترك (`E`, `charactersIn`, `epWiki`, `epVerdict`, `chips`…).
- `watch.js` / `dialogue.js`: مشغّل الحلقات والترجمات وفهرس الحوار وقائمة «الشخصيات في هذه الحلقة».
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
