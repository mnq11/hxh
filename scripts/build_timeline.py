#!/usr/bin/env python3
"""Build site/timeline_data.js: every relationship event in in-story order, and who enters the story in each period.
Events up to the voyage are curated below (chapter = where it is shown); voyage-day dates follow the wiki "Timeline" page.
The voyage relations themselves come from site/situation_data.js. Run: python scripts/build_timeline.py"""
import json, re
E = json.load(open("site/data/entities.json", encoding="utf-8"))
S = json.loads(open("site/situation_data.js", encoding="utf-8").read().split("window.SITUATION=", 1)[1].rstrip().rstrip(";"))
Z = " Zoldyck"; H = " Hui Guo Rou"
P = [("old", "قبل القصة بعقود", "قبل 1999 بعقود"), ("past", "سنوات قبل امتحان الصيادين", "قبل 1999"),
     ("exam", "امتحان الصيادين", "يناير 1999"), ("zold", "قصر آل زولديك", "1999"), ("arena", "ساحة السماء", "1999"),
     ("york", "يورك نيو", "سبتمبر 1999"), ("gi", "جزيرة الطمع", "1999 – 2000"), ("ant", "نمل الكيميرا", "2000"),
     ("elec", "انتخابات الرئيس وأزمة ألوكا", "2000، حتى 10 أغسطس"), ("pre", "قبل الإبحار", "أغسطس 2000 – أغسطس 2001"),
     ("d1", "اليوم 1 على السفينة", "8 أغسطس 2001"), ("d2", "اليوم 2", "9 أغسطس 2001"), ("d3", "اليوم 3 و4", "10 – 11 أغسطس"),
     ("d5", "اليوم 5", "12 أغسطس"), ("d6", "اليوم 6", "13 أغسطس"), ("d7", "اليوم 7", "14 أغسطس"), ("d8", "اليوم 8 (الوليمة)", "15 أغسطس"),
     ("d9", "اليوم 9", "16 أغسطس"), ("d10", "اليوم 10", "17 أغسطس"), ("d11", "اليوم 11", "18 أغسطس"),
     ("d12", "اليوم 12", "19 أغسطس"), ("law", "بعد إعلان الأحكام العرفية الخاصة", "19 أغسطس وما بعده")]

# period | from | to | type | chapter (0 = none) | what happened
R = """
old|Maha Zoldyck|Isaac Netero|hunt|0|تقاتلا في شبابهما، ونيتيرو هو من واجهه ونجا
old|Beyond Netero|Isaac Netero|family|0|بيوند ابن الرئيس نيتيرو
old|Beyond Netero|Nasubi~H|ally|0|تحالف قديم: يدعمه الملك مقابل أن يجعله حاكماً أسطورياً
old|Beyond Netero|Longhi|family|401|زرع أبناءً ملعونين في كاكين، ومنهم لونغي
old|Beyond Netero|Furykov|curse|415|ابنه الآخر، وفيه لعنة تنشط بعد الموت
past|Ging Freecss|Gon Freecss|family|1|ترك ابنه في جزيرة الحوت ليعيش مع ميتو
past|Kite|Gon Freecss|ally|1|أنقذه في الغابة وأخبره أن أباه صياد حيّ
past|Kurapika|Chrollo Lucilfer|hunt|0|مجزرة عشيرة كورتا على يد العناكب، ومنها يبدأ ثأره
past|Illumi Zoldyck|Killua Zoldyck|curse|0|زرع إبرة في دماغه ليقوده بالخوف
past|Biscuit Krueger|Wing|teach|0|علّمت وينغ النن قبل أن يصير معلّماً
past|Gotoh|Killua Zoldyck|protect|0|رعاه منذ صغره
exam|Gon Freecss|Leorio Paradinight|ally|3|يلتقيان على متن السفينة إلى الامتحان
exam|Gon Freecss|Kurapika|ally|3|رفيقان في الطريق إلى موقع الامتحان
exam|Gon Freecss|Killua Zoldyck|ally|5|يتعارفان عند موقع الامتحان ويصيران صديقين
exam|Tonpa|Gon Freecss|attack|6|يحاول إقصاءه بعصير فاسد
exam|Hisoka Morow|Leorio Paradinight|attack|9|يهاجمه في مستنقع الاحتيال ويتركه حياً
exam|Isaac Netero|Killua Zoldyck|teach|14|لعبة الكرة في منتصف الليل تكشف الفارق بينهما
exam|Gon Freecss|Hisoka Morow|hunt|24|يستهدف شارته في جزيرة زيفيل
exam|Hanzo|Gon Freecss|attack|34|يكسر ذراعه في النزال النهائي
exam|Illumi Zoldyck|Killua Zoldyck|curse|36|يكشف هويته ويأمره بالانسحاب من حياة غون
exam|Killua Zoldyck|Bodoro|kill|36|يقتله ويغادر الامتحان
exam|Gon Freecss|Illumi Zoldyck|hunt|37|يواجهه ويطالبه بأن يترك كيلوا
zold|Canary|Gon Freecss|attack|40|تمنعه بالقوة من دخول أرض العائلة
zold|Canary|Killua Zoldyck|protect|42|تذكر طلبه القديم أن تكون صديقته
zold|Silva Zoldyck|Killua Zoldyck|love|42|يسمح له بالرحيل بعد عهد ألا يخون أصدقاءه
arena|Wing|Gon Freecss|teach|47|يعلّمه النن في ساحة السماء
arena|Wing|Killua Zoldyck|teach|47|يعلّمه النن مع غون
arena|Wing|Zushi|teach|47|تلميذه
arena|Gido|Gon Freecss|attack|50|أول نزال نن لغون
arena|Hisoka Morow|Kastro|kill|53|يقتله في نزال ساحة السماء
arena|Gon Freecss|Hisoka Morow|hunt|61|ينازله ليردّ له الشارة
york|Izunavi|Kurapika|teach|63|علّمه النن (يُسترجع عند دخوله يورك نيو)
york|Kurapika|Neon Nostrade|protect|66|يصير حارساً في عائلة نوسترايد
york|Kurapika|Melody|ally|66|زميلان في الحراسة
york|Kurapika|Basho|ally|66|زميلان في الحراسة
york|Kurapika|Uvogin|kill|82|يأسره ثم يقتله
york|Nobunaga Hazama|Gon Freecss|attack|92|أسر غون وكيلوا وأراد ضمّ غون إلى العناكب
york|Chrollo Lucilfer|Neon Nostrade|attack|0|يسرق قدرتها على التنبؤ
york|Zeno Zoldyck|Chrollo Lucilfer|attack|99|يقاتله مع سيلفا بأجر من العشرة دونز
york|Kurapika|Chrollo Lucilfer|curse|108|يقيّده بسلسلة تحكم بقلبه وتمنعه من النن
york|Pakunoda|Chrollo Lucilfer|protect|117|تنقل ذكرياتها إلى رفاقها وتموت لإنقاذه
gi|Biscuit Krueger|Gon Freecss|teach|135|تصير معلّمته في جزيرة الطمع
gi|Biscuit Krueger|Killua Zoldyck|teach|135|تدرّبه مع غون
gi|Genthru|Gon Freecss|hunt|153|قاتل القنابل يهدد اللاعبين
gi|Hisoka Morow|Gon Freecss|ally|159|ينضم إلى فريقه مؤقتاً لمواجهة رازور
gi|Razor|Gon Freecss|attack|162|مباراة كرة المراوغة
gi|Gon Freecss|Genthru|attack|175|يهزمه مع كيلوا وبيسكيت
ant|Kite|Gon Freecss|teach|186|يلتقيان مجدداً ويصطحبهما في بعثته
ant|Neferpitou|Kite|kill|199|يهاجمه فور ولادته، فيخسر كايت حياته
ant|Isaac Netero|Neferpitou|hunt|0|يقود فريق الإبادة إلى حدود NGL
ant|Knuckle Bine|Gon Freecss|teach|205|يختبرهما ويدرّبهما بالقتال
ant|Meruem|Komugi|love|244|لعبة «غو» ثم الغونغي تغيّره
ant|Isaac Netero|Meruem|attack|297|المبارزة الأخيرة بينهما
ant|Meruem|Isaac Netero|kill|298|يُجهز عليه فينفجر نيتيرو بقنبلة الوردة
ant|Gon Freecss|Neferpitou|kill|305|يدفع كل قدرته ثمناً ليقتله انتقاماً لكايت
ant|Meruem|Komugi|love|318|يموتان معاً وهما يلعبان
elec|Ging Freecss|Pariston Hill|hunt|320|تنافسهما على انتخاب رئيس الرابطة
elec|Killua Zoldyck|Alluka Zoldyck|protect|322|يخرجها من سجنها لينقذ غون
elec|Illumi Zoldyck|Alluka Zoldyck|hunt|323|يريد قتلها أو التحكم بقدرتها
elec|Illumi Zoldyck|Killua Zoldyck|hunt|330|ينصب له فخاً بالإبر
elec|Alluka Zoldyck|Gon Freecss|protect|0|أمنية كيلوا تشفيه
elec|Gon Freecss|Ging Freecss|family|338|يلتقي أباه أخيراً فوق شجرة العالم
past|Pairo|Kurapika|love|0|صديق طفولته في عشيرة كورتا
york|Light Nostrade|Kurapika|ally|-66|يوظّفه في حراسة العائلة
york|Dalzollene|Kurapika|ally|-66|رئيس الحرس الذي يعمل كورابيكا تحت إمرته
york|Squala|Eliza|love|-75|علاقة حب تنتهي بمقتل سكوالا
york|Uvogin|Worm|kill|-78|من «وحوش الظل» الذين قضى عليهم
york|Uvogin|Porcupine|kill|-78|من «وحوش الظل» الذين قضى عليهم
york|Uvogin|Leech|kill|-79|يقتله رغم العلق الذي زرعه فيه
york|Uvogin|Rabid Dog|kill|-79|يقتله وهو مشلول الحركة
york|Feitan Portor|Owl|attack|-80|يأسره العناكب ويعذّبه فيتان
york|Phinks Magcub|Dalzollene|kill|-80|يقتله عند اقتحام العناكب لإنقاذ أوفوغين
york|Franklin Bordeau|Shachmono Tocino|kill|-96|يسقط في مذبحة المزاد برشاش فرانكلين
york|Shizuku Murasaki|Ivlenkov|kill|-96|تقتله وهو يحاول الفرار من المذبحة
ant|Crab|Reina|kill|-188|يخطف الطفلين فيكونان أول ضحايا الملكة
ant|Gyro's Father|Gyro|attack|204|طفولة من القسوة والعنف
ant|Pike|Balda|kill|-193|يقتله حين تعلق بعثة بوكل في خيوطه
ant|Gun-toting Ant|Ponzu|kill|-194|تصيبها بالرصاص وهي تحاول الفرار
ant|Neferpitou|Pokkle|attack|-197|تستخرج منه سرّ النن
ant|Pig|Pokkle|kill|-198|يذبحه طعاماً للملكة
ant|Killua Zoldyck|Rammot|attack|-192|يهزمه مع غون فيحمل عليهما حقداً
ant|Colt|Kite|protect|-200|يتولّى رعاية آخر أبناء الملكة، وهي كايت في حياته الجديدة
ant|Knov|Palm Siberia|teach|-215|تلميذته
ant|Morel Mackernasey|Knuckle Bine|teach|-205|تلميذه
ant|Morel Mackernasey|Shoot McMahon|teach|-205|تلميذه
ant|Palm Siberia|Gon Freecss|love|218|موعد معه في المدينة
ant|Feitan Portor|Zazan|kill|229|يقضي عليها في مدينة النيازك
ant|Phinks Magcub|Gorilla|kill|-225|يترك له الضربة الأولى ثم يقتله
ant|Shizuku Murasaki|Pike|kill|-226|تستنزف دمه بمكنستها
ant|Shalnark|Pell|attack|-226|يغرس فيه هوائي التحكم
ant|Kalluto Zoldyck|Longhorn Beetle|attack|-227|يواجهه في قصر زازان
ant|Killua Zoldyck|Ortho Siblings|kill|241|يقطع رأسيهما وهو على وشك الموت
ant|Ikalgo|Killua Zoldyck|ally|-240|ينقذه كيلوا فينقلب من خصم إلى حليف
ant|Bloster|Tsukuma|attack|-232|يفتك برجال الشرطة وينجو تسوكوما مبتوراً
ant|Silva Zoldyck|Cheetu|kill|-288|يسحقه من فوق
ant|Knov|Flutter|kill|-258|يباغته ويقتله ليقطع عيون النمل
ant|Neferpitou|Meruem|protect|-262|من الحرس الملكي
ant|Shaiapouf|Meruem|protect|-262|من الحرس الملكي
ant|Menthuthuyoupi|Meruem|protect|-262|من الحرس الملكي
ant|Knuckle Bine|Menthuthuyoupi|attack|269|يلكمه أثناء اقتحام القصر
ant|Shoot McMahon|Menthuthuyoupi|attack|269|يهاجمه من فوق يده الطائرة
ant|Morel Mackernasey|Shaiapouf|attack|273|يحبسه في «السجن الدخاني»
ant|Ikalgo|Bloster|attack|283|يقاتله بالدبابة في قبو القصر
ant|Ikalgo|Welfin|ally|296|لا يقتله ويذكّره بصداقتهما
ant|Welfin|Gyro|ally|315|يخرج باحثاً عن صديقه القديم
ant|Koala|Kite|protect|-318|يلازمه مدى حياته تكفيراً عن ذنبه
past|Mito Freecss|Gon Freecss|love|-1|تربّيه أمّاً له منذ كان في الثانية
past|Gon Freecss|Kon|ally|-1|رعى هذا الدب الثعلبي في جزيرة الحوت
past|Pietro|Leorio Paradinight|love|-2|صديق مات بمرض كان علاجه ممكناً لو توفر المال
past|Kikyo Zoldyck|Killua Zoldyck|love|-3|أمومة متملّكة تريده قاتلاً للعائلة
exam|Lippo|Gon Freecss|ally|-14|يشرف على مرحلتي البرج والجزيرة
exam|Killua Zoldyck|Johness|kill|-16|ينتزع قلبه في برج الخدع
exam|Majtani|Kurapika|attack|-15|نزاله في برج الخدع، ويحسمه كورابيكا بضربة
exam|Sedokan|Gon Freecss|attack|-15|مبارزة الشموع في برج الخدع
exam|Leroute|Leorio Paradinight|attack|-17|رهان على حساب وقت فريقه
exam|Hisoka Morow|Togari|kill|-19|توغاري يعود للانتقام فيقتله هيسوكا
exam|Geretta|Gon Freecss|hunt|-25|يترصّده في جزيرة زيفيل ليأخذ شارتيه
exam|Imori|Killua Zoldyck|attack|-26|يحاول أخذ شارته مع أخويه
zold|Milluki Zoldyck|Killua Zoldyck|attack|-40|يجلده عقاباً على طعنه وهروبه
zold|Zebro|Gon Freecss|ally|-40|يعينه على التدرّب لفتح بوابة الاختبار
arena|Sadaso|Killua Zoldyck|hunt|-55|يترصّد الصبيين لنيل فوز سهل
arena|Killua Zoldyck|Sadaso|attack|-58|يهدده فيغادر ساحة السماء
arena|Riehlvelt|Gon Freecss|attack|-59|أحد الثلاثة الذين تحدّوا الصبيين
arena|Machi Komacine|Hisoka Morow|ally|-56|تخيط له ذراعه بخيوط النن
gi|Battera|Tsezguerra|ally|-145|شريكه في محاولة إنهاء اللعبة
gi|Ging Freecss|Dwun|ally|-180|من أصحابه الذين صنعوا اللعبة معه
gi|Ging Freecss|List|ally|-180|من أصحابه الذين صنعوا اللعبة معه
gi|Binolt|Gon Freecss|hunt|-139|يترصّد الثلاثة في البرية
gi|Genthru|Jispa|kill|-154|أول من يسقط حين يكشف أنه صانع القنابل
gi|Genthru|Nickes|attack|-154|يزرع قنابله في أعضاء التحالف
gi|Bara|Genthru|ally|-154|شريكه في فريق القنابل
gi|Sub|Genthru|ally|-154|شريكه في فريق القنابل
gi|Biscuit Krueger|Bara|attack|-176|تهزمه في معركة القنابل
gi|Killua Zoldyck|Sub|attack|-176|يهزمه في معركة القنابل
gi|Goreinu|Gon Freecss|ally|-160|ينضم إلى فريقه لمواجهة رازور
gi|Razor|Bopobo|kill|-163|يقتله حين يتمرد عليه
gi|Tsezguerra|Gon Freecss|ally|-170|تحالف للحصول على بطاقات رازور
ant|Meruem|Chimera Ant Queen|family|-235|ابن الملكة، وولادته القاسية تكلّفها حياتها
elec|Nanika|Mitsuba|kill|-322|تُسحق بعد رفضها أربعة طلبات
elec|Nanika|Hassam|kill|-322|يُسحق مع ميتسوبا
elec|Nanika|Alluka Zoldyck|love|-322|كيان يشاركها جسدها
elec|Tsubone|Killua Zoldyck|protect|-326|أمرها سيلفا بمرافقته مع ألوكا
elec|Amane|Alluka Zoldyck|protect|-326|تُكلَّف بمرافقتها
elec|Illumi Zoldyck|Needle People|curse|-330|يتحكم بهم بالإبر لتطويق كيلوا
elec|Hisoka Morow|Illumi Zoldyck|ally|-323|يتعاونان في مطاردة كيلوا وألوكا
elec|Leorio Paradinight|Ging Freecss|attack|-333|لكمة أمام الجميع لأنه لا يزور ابنه
past|Sarasa|Chrollo Lucilfer|love|-397|صديقة طفولة في مدينة النيازك، ومقتلها نقطة تحوّل له
""".strip().split("\n")

def nid(x):
    x = x.replace("~H", H)
    return x if x in E else None
events, bad = [], []
for line in R:
    per, a, b, t, c, text = line.split("|")
    x, y = nid(a), nid(b)
    if not x or not y: bad.append((a, b)); continue
    events.append([per, x, y, t, int(c), text])

# voyage relations: which day (from the wiki timeline) each one falls on; the rest stay "on the ship"
def key(a, b, t): return "%s>%s:%s" % (a.replace(H, ""), b.replace(H, ""), t)
DAY = {}
for d, ks in {
 "pre": "Kurapika>Leorio Paradinight Kurapika>Mizaistom Nana Cheadle Yorkshire>Beyond Netero Kurapika>Hanzo Kurapika>Biscuit Krueger Kurapika>Izunavi Kurapika>Melody Kurapika>Basho Saiyu>Beyond Netero Steiner>Beyond Netero Pariston Hill>Beyond Netero Ging Freecss>Beyond Netero Ging Freecss>Pariston Hill",
 "d1": "Sayird>Kurton Vincent>Sandra Vincent>Oito Tuffdy>Momoze Kurapika>Woble Kurapika>Oito Bill>Woble Kurapika>Bill Kurapika>Zhang Lei Kurapika>Tubeppa Hanzo>Marayam Biscuit Krueger>Marayam Izunavi>Tyson Theta>Tserriednich",
 "d2": "Hanzo>Tuffdy Musse>Camilla Camilla>Musse Kurapika>Sakata Kurapika>Maor Kurapika>Babimyna",
 "d5": "Rihan>Salé-salé", "d6": "Yushohi>Salé-salé Halkenburg>Nasubi Halkenburg>Shikaku", "d8": "Keeney>Fugetsu Kacho>Fugetsu",
 "d9": "Melody>Fugetsu Kurapika>Ladiolus", "d10": "Kurapika>Longhi Sarahell>Woble Camilla>Sarahell Hinrigh Biganduffno>Padaille Nobunaga Hazama>Luini Bonolenov Ndongo>Lynch Fullbokko Hinrigh Biganduffno>Morena Prudo Xi>Zhang Lei Onior Longbao>Zhang Lei",
 "d11": "Halkenburg>Balsamilco Might", "d12": "Halkenburg>Benjamin Morena Prudo>Borksen Unma>Halkenburg Unma>Furykov Furykov>Benjamin Tajao>Phinks Magcub",
 "law": "Benjamin>Camilla Benjamin>Fukataki Moswana>Benjamin Camilla>Benjamin Benjamin>Tserriednich Tserriednich>Benjamin Benjamin>Tubeppa Benjamin>Tyson Benjamin>Danjin Salkov>Tserriednich Rihan>Tubeppa Kanjidol>Luzurus Ridge>Kanjidol Ridge>Luzurus Basho>Luzurus",
}.items(): DAY[d] = ks
for a, b, t, ch, note in S["rels"]:
    pair = a.replace(H, "") + ">" + b.replace(H, "")
    if any(e[1] == a and e[2] == b and e[3] == t for e in events) or pair in ("Beyond Netero>Nasubi", "Beyond Netero>Furykov", "Beyond Netero>Longhi", "Ging Freecss>Gon Freecss", "Kurapika>Chrollo Lucilfer", "Killua Zoldyck>Alluka Zoldyck", "Hisoka Morow>Alluka"):
        continue
    per = next((d for d, ks in DAY.items() if re.search(r"(^| )" + re.escape(pair) + r"($| )", ks)), None)
    if pair in ("Hisoka Morow>Shalnark", "Hisoka Morow>Kortopi", "Chrollo Lucilfer>Hisoka Morow", "Illumi Zoldyck>Hisoka Morow"): per = "pre"
    events.append([per or "ship", a, b, t, ch, note])
P.insert(next(i for i, p in enumerate(P) if p[0] == "d1"), ("staff", "طواقم الأجنحة والعائلات منذ الإبحار", "أغسطس 2001"))
P.insert(-1, ("ship", "أثناء الرحلة (اليوم غير محدد)", "أغسطس 2001"))

def debut_period(i):
    m = re.search(r"Chapter\s*(\d+)", E[i]["f"].get("manga debut", {}).get("t", ""), re.I)
    if not m: return "none", 0
    n = int(m.group(1))
    for limit, p in [(38, "exam"), (43, "zold"), (63, "arena"), (119, "york"), (185, "gi"), (318, "ant"), (339, "elec"), (357, "pre"), (9999, "ship")]:
        if n <= limit: return p, n
debut = {}
for i, e in E.items():
    if e["ty"] == "character":
        p, n = debut_period(i); debut.setdefault(p, []).append((n, i))
debut = {p: [i for _, i in sorted(v)] for p, v in debut.items()}
P.append(("none", "بلا ظهور مؤرّخ في المانجا", "—"))
# relations that follow from documented affiliation (situation.js rosters): only for people with no event yet
H_ = lambda n: n + H
QUEEN = {"الثانية": "Duazul", "الثالثة": "Tang Zhao Li", "الرابعة": "Katrono", "الخامسة": "Swinko-swinko", "السادسة": "Seiko"}
BOSS = {"heil": ("Morena Prudo", "من أعضاء عائلة هيل-لي تحت قيادة مورينا"), "xi": ("Onior Longbao", "من عائلة شي-يو تحت زعامة أونيور"),
        "cha": ("Brocco Li", "من عائلة تشا-آر تحت زعامة بروكو لي"), "beyond": ("Beyond Netero", "من فريق بيوند للرحلة"),
        "ipa": ("Steiner", "يعمل في ملف تصاريح الرحلة"), "zod": ("Isaac Netero", "من الأبراج الاثني عشر الذين جمعهم الرئيس")}
def debut_ch(i):
    m = re.search(r"Chapter\s*(\d+)", E[i]["f"].get("manga debut", {}).get("t", ""), re.I)
    return -int(m.group(1)) if m else -358
done = {x for e in events for x in e[1:3]}
def add(per, a, b, t, text):
    if a in E and b in E and a != b and a not in done:
        events.append([per, a, b, t, debut_ch(a), text]); done.add(a)
    elif a not in E or b not in E: bad.append((a, b))
for g in S["groups"]:
    gid = g["id"]
    for i, role in g["m"]:
        if re.fullmatch(r"p\d+", gid):
            prince = g["m"][0][0]
            if i == prince: continue
            if role.startswith("جاسوس"):
                q = next((v for k, v in QUEEN.items() if k in role), None)
                if q: add("staff", i, H_(q), "ally", "يتجسس لحسابها داخل أحد أجنحة الأمراء")
            elif role in ("حارس", "جندي خاص", "قائد الحرس"):
                add("staff", i, prince, "protect", {"حارس": "من حرّاس جناحه", "جندي خاص": "من جنود معسكره الخاصين", "قائد الحرس": "قائد حرسه"}[role])
            elif role in ("من الخدم", "المساعد الشخصي"):
                add("staff", i, prince, "ally", "في خدمة جناحه" if role == "من الخدم" else "مساعده الشخصي")
        elif gid in BOSS:
            add("past" if gid == "zod" else "staff", i, BOSS[gid][0], "ally", BOSS[gid][1])
# queens and their children, as stated in the roster roles
for i, role in next(g for g in S["groups"] if g["id"] == "queens")["m"]:
    for g in S["groups"]:
        m = re.fullmatch(r"p(\d+)", g["id"])
        if not m: continue
        kid = g["m"][0][0]
        short = g["t"].split("معسكر ")[-1].split(" (")[0]
        if short in role: events.append(["staff", i, kid, "family", -358, "أمّه" if short not in ("كاميلا", "توبيبا", "كاتشو", "فوغيتسو", "موموزي") else "أمّها"]); done.update((i, kid))
for a, q, text in (("Mandam", "Duazul", "قائد ومنسّق الحرس الملكي التابع لها"), ("Satobi", "Duazul", "قائد حرسها الملكي"), ("Mushaho", "Swinko-swinko", "قائد حرسها الملكي"), ("Koroabde", "Tang Zhao Li", "جاسوس لحسابها")):
    add("staff", a, H_(q), "protect" if a != "Koroabde" else "ally", text)
for a in ("Nugui", "Morrissey"):
    add("staff", a, H_("Nasubi"), "ally", "في خدمة الملك")
# chapters taken from the wiki page references (<ref name="chapN">), reviewed against the cited sentence
CHAPTER = {
    ('Mito Freecss', 'Gon Freecss', 'love'): 1,
    ('Gon Freecss', 'Kon', 'ally'): 1,
    ('Pietro', 'Leorio Paradinight', 'love'): 7,
    ('Cluck', 'Isaac Netero', 'ally'): 319,
    ('Gel', 'Isaac Netero', 'ally'): 319,
    ('Ginta', 'Isaac Netero', 'ally'): 319,
    ('Kanzai', 'Isaac Netero', 'ally'): 319,
    ('Pyon', 'Isaac Netero', 'ally'): 319,
    ('Sarasa', 'Chrollo Lucilfer', 'love'): 395,
    ('Majtani', 'Kurapika', 'attack'): 18,
    ('Sedokan', 'Gon Freecss', 'attack'): 17,
    ('Hisoka Morow', 'Togari', 'kill'): 19,
    ('Zebro', 'Gon Freecss', 'ally'): 39,
    ('Sadaso', 'Killua Zoldyck', 'hunt'): 57,
    ('Machi Komacine', 'Hisoka Morow', 'ally'): 55,
    ('Riehlvelt', 'Gon Freecss', 'attack'): 48,
    ('Light Nostrade', 'Kurapika', 'ally'): 68,
    ('Dalzollene', 'Kurapika', 'ally'): 70,
    ('Uvogin', 'Porcupine', 'kill'): 76,
    ('Uvogin', 'Leech', 'kill'): 76,
    ('Uvogin', 'Rabid Dog', 'kill'): 75,
    ('Phinks Magcub', 'Dalzollene', 'kill'): 78,
    ('Franklin Bordeau', 'Shachmono Tocino', 'kill'): 73,
    ('Shizuku Murasaki', 'Ivlenkov', 'kill'): 73,
    ('Binolt', 'Gon Freecss', 'hunt'): 136,
    ('Battera', 'Tsezguerra', 'ally'): 122,
    ('Genthru', 'Jispa', 'kill'): 143,
    ('Genthru', 'Nickes', 'attack'): 130,
    ('Bara', 'Genthru', 'ally'): 143,
    ('Sub', 'Genthru', 'ally'): 143,
    ('Goreinu', 'Gon Freecss', 'ally'): 127,
    ('Razor', 'Bopobo', 'kill'): 161,
    ('Killua Zoldyck', 'Sub', 'attack'): 175,
    ('Ging Freecss', 'Dwun', 'ally'): 184,
    ('Ging Freecss', 'List', 'ally'): 184,
    ('Killua Zoldyck', 'Rammot', 'attack'): 191,
    ('Pike', 'Balda', 'kill'): 190,
    ('Gun-toting Ant', 'Ponzu', 'kill'): 190,
    ('Pig', 'Pokkle', 'kill'): 198,
    ('Colt', 'Kite', 'protect'): 215,
    ('Morel Mackernasey', 'Knuckle Bine', 'teach'): 200,
    ('Morel Mackernasey', 'Shoot McMahon', 'teach'): 205,
    ('Knov', 'Palm Siberia', 'teach'): 200,
    ('Phinks Magcub', 'Gorilla', 'kill'): 225,
    ('Shizuku Murasaki', 'Pike', 'kill'): 228,
    ('Shalnark', 'Pell', 'attack'): 226,
    ('Kalluto Zoldyck', 'Longhorn Beetle', 'attack'): 225,
    ('Bloster', 'Tsukuma', 'attack'): 224,
    ('Ikalgo', 'Killua Zoldyck', 'ally'): 238,
    ('Knov', 'Flutter', 'kill'): 246,
    ('Silva Zoldyck', 'Cheetu', 'kill'): 278,
    ('Nanika', 'Mitsuba', 'kill'): 322,
    ('Nanika', 'Hassam', 'kill'): 322,
    ('Nanika', 'Alluka Zoldyck', 'love'): 322,
    ('Hisoka Morow', 'Illumi Zoldyck', 'ally'): 323,
    ('Tsubone', 'Killua Zoldyck', 'protect'): 324,
    ('Amane', 'Alluka Zoldyck', 'protect'): 324,
    ('Illumi Zoldyck', 'Needle People', 'curse'): 328,
    ('Leorio Paradinight', 'Ging Freecss', 'attack'): 325,
    ('Uvogin', 'Worm', 'kill'): 75,
}
for e in events:
    if e[4] <= 0: e[4] = CHAPTER.get((e[1], e[2], e[3]), e[4])

# spoiler-shield level (story.js arc index 0..6) needed to show each period / event
LVL = {"old": 0, "past": 0, "exam": 0, "zold": 0, "arena": 1, "york": 2, "gi": 3, "ant": 4, "elec": 5, "none": 6}
EARLY = {("Beyond Netero", "Isaac Netero"): 6, ("Kurapika", "Chrollo Lucilfer"): 2, ("Illumi Zoldyck", "Killua Zoldyck"): 4, ("Biscuit Krueger", "Wing"): 3}
for e in events:
    lv = LVL.get(e[0], 6)
    if e[0] in ("old", "past"):
        lv = 6 if abs(e[4]) > 339 or "Beyond" in e[1] else EARLY.get((e[1], e[2]), lv)
    e.append(lv)
P = [[k, t, d, LVL.get(k, 6)] for k, t, d in P]
order = [p[0] for p in P]
events.sort(key=lambda e: (order.index(e[0]), abs(e[4])))
data = {"periods": P, "events": events, "debut": debut}
open("site/timeline_data.js", "w", encoding="utf-8").write("/* يولّده scripts/build_timeline.py — لا يُعدَّل يدوياً */\nwindow.TIMELINE=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
chars = sum(len(v) for v in debut.values()); linked = {x for e in events for x in e[1:3]}
print("events", len(events), "characters", chars, "with dated relations", len(linked))
print("unknown ids:", bad)
for p in P:
    print(p[0], sum(e[0] == p[0] for e in events), len(debut.get(p[0], [])), end=" | ")
