# مخطط البيانات

| الملف | الوصف |
|---|---|
| `data/db.json` | كيانات الويكي (`type`: character/group/place/…) مفتاحها عنوان صفحة الويكي |
| `data/enriched.json`, `data/images.json`, `data/ep_meta.json`, `data/ep_wiki_chars.json` | إثراء الكيانات وروابط الصور وبيانات الحلقات وشخصياتها المرتبطة في الويكي |
| `site/data/entities.json`, `edges.json`, `content.json`, `lore.json`, `nen_terms.json`, `tr.json`, `cats_ar.json` | بيانات العرض الجاهزة |
| `site/data/ep_chars_wiki.json` | `{حلقة: {شخصية: عدد الروابط في ملخص الويكي}}` |
| `site/data/ep_chars_overrides.json` | أحكام الفريق بالمشاهدة: `{حلقة: {شخصية: "yes"|"no"|"unsure"}}` |
| `content/ANIME/speakers.json` | المتحدث لكل سطر: `{episodes: {حلقة: {"<ثانية بداية السطر>[b]": معرّف الشخصية | "#n" الراوي | "#crowd" | "#unk"}}}`؛ اللاحقة `b` للنصف الثاني من سطر يتكلم فيه شخصان |
| `site/data/ep_seen.json` | من يظهر على الشاشة: `{episodes: {حلقة: [المدة، {رقم في ids: [عدد اللقطات، بداية، نهاية، …]}]}}` بالثواني — `scripts/build_seen.py` |
| `content/ANIME/speakers_ai.json` | اقتراح المتحدث لما لم يحدده الفريق: `{episodes: {حلقة: {ثانية: [رقم في ids، الثقة ٪]}}}` — `scripts/speaker_learn.py` |
| `content/ANIME/chapter_map.json` | الربط بين الفصول والحلقات |
| `content/ANIME/manifest.json` | فهرس ملفات الحلقات (مسارات محلية، المدة، المسارات الصوتية) |
| `content/ANIME/glossary*.json` | مطابقة أسماء الشخصيات بين ترجمة الحلقات والموقع |

## ملفات لا تُرفع (تُنتج محلياً)
- `content/ANIME/voice2/E###.json`: بصمة الصوت لكل سطر `{t, h, e (uint8 مرمّز base64), dims:256, scale}` — `scripts/voice_features.py`.
- `content/ANIME/face/E###.json` و`face/refs.json`: لقطة CLIP لكل سطر (3 مقاطع × 512) ومراجع الشخصيات — `scripts/face_scan.py` و`face_refs.py` (يحتاج نموذج `clip-ViT-B-32-vision` بصيغة ONNX في `content/ANIME/clip_cache/model.onnx`).
- `assets/images/o/`, `assets/manga/`, `content/ANIME/{web,source_mkv,subs,subs_en,subs_en_text}`.
