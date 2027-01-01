# تلوين الرسومات بالأبيض والأسود

نموذج محلي يتعلم من لقطات الأنمي ويلوّن رسومات المانغا في الموقع. الأصل لا يتغير، والنواتج كلها محلية ولا تُرفع (`content/ANIME/color/` و`assets/color/`).

## الفكرة
1. `color_data.py`: يقص الشخصيات التي سمّاها الفريق من لقطات الحلقات (24,530 لقطة، 211 شخصية، بلا المشاهد المظلمة).
2. `color_train.py`: يصنع من كل لقطة رسمة حبر شبيهة بالمانغا، ويعطي النموذج معها صورة أخرى للشخصية نفسها. يحوّل النموذج المرجع أيضاً إلى رسمة، فيطابق خطوط الشعر بخطوط الشعر وينسخ لونها، ثم يصقل النتيجة.
3. `color_apply.py`: المرجع صورة الشخصية الملونة في الموقع ثم لقطاتها. الخطوط من الرسمة الأصلية، وخلفية الورق تبقى بيضاء.

## ما جُرّب
- شبكة U-Net تأخذ المرجع بالانتباه وحده: استقرت على بني رمادي وتجاهلت المرجع بعد ألفي خطوة.
- بعد إضافة النسخ المباشر من المواضع المتشابهة: أخذت الألوان من المرجع منذ الخطوة 1000، بنموذج مصغر (4.2 مليون معامل، مقاس 128).

## الحدود
- رسومات شخصيات لم تظهر في الأنمي لا مرجع لألوانها، فالنتيجة تخمين وتُسجَّل «تخمين» في `assets/color/index.json`.
- يمكن إعطاء لون بالنقاط في `content/ANIME/color/hints.json`: `{"مفتاح الصورة": [[س, ص, [ر, خ, ز]]]}` والإحداثيات من 0 إلى 1.

## التشغيل
```
python -m venv work\torch
work\torch\Scripts\python -m pip install torch --index-url https://download.pytorch.org/whl/cu126
work\torch\Scripts\python -m pip install numpy opencv-python-headless
work\torch\Scripts\python scripts\color_data.py
work\torch\Scripts\python scripts\color_train.py
work\torch\Scripts\python scripts\color_apply.py --test
```
