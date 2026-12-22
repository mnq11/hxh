# مرجع قصة Hunter × Hunter — Hunter × Hunter Story Reference

موقع مرجعي عربي (واجهة RTL) وقاعدة بيانات JSON لقصة **Hunter × Hunter**: المانغا حتى الفصل 420 وأنمي 2011 حتى الحلقة 148، مبنيان على ويكي Hunterpedia. الموقع تطبيق صفحة واحدة بلا اعتماديات (HTML/CSS/JS خالص).

An Arabic-first reference website and JSON database for the Hunter × Hunter story (manga to chapter 420, the 2011 anime to episode 148), built from the Hunterpedia wiki. A zero-dependency static SPA with Python build scripts.

## ماذا يوفّر
- **السجلات:** الشخصيات والمنظمات والأماكن والأغراض والكائنات والبطاقات (نحو 1,660 سجلاً) مع علاقاتها (رسم الشبكة).
- **النن:** موسوعة من 53 مدخلاً و259 قدرة لـ156 شخصية، و19 ملفاً للعالم (امتحان الصيادين، القارة المظلمة، حرب الخلافة…).
- **القصة:** الأقواس السبعة والفصول والحلقات مع الربط بين الفصل والحلقة.
- **قارئ المانغا ومشغّل الحلقات** (يعملان على ملفاتك المحلية فقط، انظر «ما لا يتضمنه المستودع»).
- **أدوات الفريق:** مراجعة أسماء الشخصيات في الحلقات، وتحديد المتحدثين بمساعدة التعرف الآلي (صوت + صورة + ويكي)، وصفحات التقدّم والتحقق.

## التشغيل السريع
```bash
python serve_root.py        # ثم افتح http://localhost:8000/site/
```
لا يحتاج الموقع إلى أي حزم. الصور تُجلب من ويكي Hunterpedia مباشرة إن لم توجد نسخة محلية.

## هيكل المشروع
| المسار | المحتوى |
|---|---|
| `site/` | الموقع (SPA): `app.js` و`ui.js` و`ux.js` وملفات الصفحات (`watch.js`, `speakers.js`, `dialogue.js`…) و`data/` (JSON جاهز للعرض) و`fonts/` |
| `data/` | قاعدة البيانات المبنية من الويكي: `db.json`, `enriched.json`, `images.json`… |
| `content/` | النصوص العربية (بصياغة مستقلة): الشخصيات والأقواس والفصول والنن والعالم والقدرات |
| `content/ANIME/` | بيانات الحلقات الخفيفة فقط: `speakers.json` (تحديدات المتحدثين) والقاموس والخريطة. الوسائط مستبعدة |
| `scripts/` | سكربتات الزحف والبناء والتصدير والتحقق وتجارب التعرف الآلي |
| `deliver/` | نسخة تسليم من قاعدة البيانات ومراجعة الموقع |
| `docs/` | التوثيق: [البناء والبيانات](docs/BUILD_AND_DATA.md) · [البنية](docs/ARCHITECTURE.md) · [مخطط البيانات](docs/DATA.md) · [التعرف على المتحدثين](docs/SPEAKER_RECOGNITION.md) |

## إعادة بناء البيانات
```bash
python -m pip install -r requirements.txt
python scripts/crawl.py && python scripts/build_db.py && python scripts/enrich.py
python scripts/prune_scope.py && python scripts/export_site_data.py
```
التفاصيل الكاملة (الصور والمانغا والفهرسة) في [docs/BUILD_AND_DATA.md](docs/BUILD_AND_DATA.md). أدوات الوسائط والتعرف الآلي تحتاج `requirements-media.txt`.

## ما لا يتضمنه المستودع
لا يحتوي المستودع على محتوى محمي بحقوق نشر أو ملفات ثقيلة: صفحات المانغا، لقطات الحلقات والفيديو والصوت، ملفات الترجمة (العربية والإنجليزية)، صور الويكي المحلية، وبصمات الصوت/الصورة المحسوبة (`content/ANIME/voice2` و`face` نحو 70 ميجابايت)، وأوزان النماذج. كلها مذكورة في `.gitignore`، وتُعاد توليدها من ملفاتك المصرّح بها بالسكربتات الموضحة في التوثيق. ضع وسائطك في المسارات نفسها ليعمل المشغّل والقارئ محلياً.

## الترخيص والإسناد
انظر [NOTICE.md](NOTICE.md): نص الويكي بترخيص CC BY-SA، و«© Yoshihiro Togashi / Shueisha» لحقوق العمل الأصلي. المشروع غير رسمي ولا يرتبط بالناشر.
