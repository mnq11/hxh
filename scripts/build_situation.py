#!/usr/bin/env python3
"""Build site/situation_data.js: the camps and the typed relations as they stand at the latest chapter.
Rosters come from the wiki infobox fields (site/data/entities.json); relations are curated below.
Run from the project root: python scripts/build_situation.py"""
import json, re, sys

E = json.load(open("site/data/entities.json", encoding="utf-8"))
CH = 420
H = " Hui Guo Rou"
PRINCES = ["Benjamin", "Camilla", "Zhang Lei", "Tserriednich", "Tubeppa", "Tyson", "Luzurus", "Salé-salé",
           "Halkenburg", "Kacho", "Fugetsu", "Momoze", "Marayam", "Woble"]
QUEEN = {"Benjamin": "Unma", "Camilla": "Duazul", "Zhang Lei": "Tang Zhao Li", "Tserriednich": "Unma", "Tubeppa": "Duazul",
         "Tyson": "Katrono", "Luzurus": "Duazul", "Salé-salé": "Swinko-swinko", "Halkenburg": "Duazul", "Kacho": "Seiko",
         "Fugetsu": "Seiko", "Momoze": "Sevanti", "Marayam": "Sevanti", "Woble": "Oito"}
def ar_name(i): return (E[i].get("ar") or {}).get("n") or i

# ---- rosters ----
def camp_of(i):
    """(camp, role) from the infobox: the camp a person serves in now; a second prince means whose soldier they are."""
    f = E[i]["f"]; occ = f.get("occupation", {}).get("t", "")
    guard = own = None
    for part in occ.split("\n"):
        for p in PRINCES:
            if p not in part: continue
            if "Bodyguard" in part or "assigned to" in part: guard = p
            elif re.search(r"Soldier|Guard|Servant|Maid|Majordomo|private second|Assistant", part, re.I): own = own or p
        m = re.search(r"assigned to Prince (\S+)", part)
        if m and m.group(1) in PRINCES: guard = m.group(1)
    p = guard or own
    if not p: return None
    if guard and own and own != guard: role = "جندي %s، مكلّف بحراسة %s" % (ar_name(own + H).split()[0], ar_name(guard + H).split()[0])
    elif re.search(r"Maid|Servant|Majordomo", occ): role = "من الخدم"
    elif "Captain" in occ: role = "قائد الحرس"
    elif "Soldier" in occ or "Private" in occ: role = "جندي خاص"
    else: role = "حارس"
    return p, role

camps = {p: [] for p in PRINCES}
for p in PRINCES:
    camps[p] += [[p + H, "الأمير"]] + ([["Oito" + H, "أمه الملكة"]] if p == "Woble" else [])
placed = {m[0] for v in camps.values() for m in v if QUEEN.get("x") is None}
# overrides where the infobox is empty or out of date (dead, or moved by events)
FIX = {"Vincent": ("Woble", "جندي بنيامين"), "Musse": ("Camilla", "جندي بنيامين"), "Barrigen": ("Marayam", "حارس"),
       "Keeney": ("Kacho", "حارس"), "Myuhan": ("Tserriednich", "جندي خاص"), "Sandra": ("Woble", "من الخدم"),
       "Woody": ("Woble", "جاسوس للملكة الخامسة"), "Kurton": ("Woble", "حارس"), "Tuffdy": ("Momoze", "جاسوس للملكة الخامسة"),
       "Shikaku": ("Halkenburg", "جندي بنيامين"), "Wolfe": ("Camilla", "حارس"), "Woble (boy)": ("Woble", "الرضيع البديل على السفينة"),
       "Shimanu": ("Woble", "من الخدم"), "Mark": ("Tserriednich", "المساعد الشخصي"), "Vergei": ("Marayam", "قائد الحرس"),
       "Hanzo": ("Marayam", "حارس"), "Bladge": ("Momoze", "جاسوس للملكة الثالثة"), "Laroc": ("Momoze", "جاسوس للملكة الرابعة"),
       "Sayird": ("Woble", "حارس من فريق بيوند"), "Nagmum": ("Momoze", "جاسوس للملكة السادسة"), "Nipaper": ("Momoze", "جاسوس للملكة الثانية")}
for i, e in sorted(E.items()):
    if e["ty"] != "character": continue
    got = FIX.get(i) or camp_of(i)
    if not got: continue
    p, role = got
    if any(m[0] == i for m in camps[p]): continue
    camps[p].append([i, role])

def group(gid, title, color, members): return {"id": gid, "t": title, "c": color, "m": members}
def by_aff(name, roles=None):
    out = []
    for i, e in sorted(E.items()):
        aff = e["f"].get("affiliation", {}).get("t", "") + "\n" + e["f"].get("occupation", {}).get("t", "")
        if e["ty"] == "character" and name in aff and "unwilling" not in aff.split(name)[1][:16]: out.append([i, (roles or {}).get(i, "")])
    return out
def named(s, role=""): return [[i, role] for i in s.split("|")]

groups = []
for n, p in enumerate(PRINCES, 1):
    groups.append(group("p%d" % n, "معسكر %s (%d)" % (ar_name(p + H).replace(" هوي غو رو", ""), n), "--enh", camps[p]))
heil = by_aff("Heil-Ly Family", {"Morena Prudo": "الزعيمة"}) + named("Borksen", "جُنّدت قسراً") + named("Luini|Padaille", "قُتل")
xi = by_aff("Xi-Yu Family", {"Onior Longbao": "الزعيم", "Hinrigh Biganduffno": "نائب الزعيم"}) + named("Lynch Fullbokko|Tassi|Misha Hao")
cha = by_aff("Cha-R Family", {"Brocco Li": "الزعيم", "Ken'i Wang": "نائب الزعيم", "Tajao": "نائب الزعيم"}) + named("Vic")
def uniq(L):
    seen = set(); return [m for m in L if not (m[0] in seen or seen.add(m[0]) or m[0].endswith(H))]
groups += [group("heil", "عائلة هيل-لي", "--man", uniq(heil)), group("xi", "عائلة شي-يو", "--man", uniq(xi)), group("cha", "عائلة تشا-آر", "--man", uniq(cha))]
groups.append(group("court", "الملك والقضاء والجيش", "--spe", named("Nasubi Hui Guo Rou", "الملك") + named("Nugui", "خادم الملك") +
    named("Morrissey", "كبير الحُجّاب") + named("Cleapatro", "القاضي الأعلى") + named("Bell", "كبير الجرّاحين")))
sons = {}
for p in PRINCES:
    if p != "Woble": sons.setdefault(QUEEN[p], []).append(ar_name(p + H).replace(" هوي غو رو", ""))
groups.append(group("queens", "الملكات", "--spe", [[q + H, "أم " + " و".join(s)] for q, s in sons.items()]))
groups.append(group("zod", "رابطة الصيادين والأبراج", "--con", uniq([m for m in by_aff("Zodiacs (") if m[0] != "Kurapika"]) ))
groups.append(group("beyond", "فريق بيوند", "--emi", named("Beyond Netero", "قيد الاحتجاز") + named("Ging Freecss|Pariston Hill|Muherr|Curly|Golem|Mascher|Marione|Pekotero|Usamen") ))
groups.append(group("ipa", "وكالات التصاريح", "--muted", named("Steiner|IPA Director|Peuckert")))
groups.append(group("troupe", "العناكب وهيسوكا", "--tra", named("Chrollo Lucilfer", "الزعيم") +
    named("Nobunaga Hazama|Feitan Portor|Phinks Magcub|Machi Komacine|Franklin Bordeau|Shizuku Murasaki|Bonolenov Ndongo|Kalluto Zoldyck|Illumi Zoldyck") +
    named("Hisoka Morow", "المطلوب") + named("Shalnark|Kortopi", "قتلهما هيسوكا")))
groups.append(group("out", "خارج السفينة", "--muted" , named("Gon Freecss|Killua Zoldyck|Alluka Zoldyck")))

# ---- relations:  from | to | type | chapter | what happened ----
TYPES = {"kill": ["قتل", "--tra"], "attack": ["هجوم", "--enh"], "curse": ["لعنة أو تحكّم", "--man"], "hunt": ["عداء ومطاردة", "--tra"],
         "ally": ["تحالف وتعاون", "--con"], "protect": ["حماية", "--emi"], "teach": ["تدريب نن", "--accent"], "family": ["قرابة ونسب", "--spe"]}
R = """
Benjamin~|Tserriednich~|attack|417|أطلق عليه النار وسحق رأسه ظاناً أنه قتله، وكان ما رآه وهماً من قدرة تسيريدنيخ
Tserriednich~|Benjamin~|curse|419|أوهمه بموته وخرج من الغرفة 1004 متخفياً
Benjamin~|Camilla~|attack|416|اقتحم مقرّها وأصابها بمرض TSK-17
Benjamin~|Fukataki|kill|416|أطلق النار على خادمتَي كاميلا فقتلهما
Moswana|Benjamin~|curse|416|انتحرت أمامه لتفعّل لعنة «الذين لا يملكون» عليه
Camilla~|Benjamin~|curse|416|خطتها منذ عشر سنوات: لعنة تقتله
Benjamin~|Tubeppa~|attack|417|نشر TSK-17 في الغرفة التي استقبلهما فيها
Benjamin~|Tyson~|attack|417|نشر TSK-17 في الغرفة التي استقبلهما فيها
Furykov|Benjamin~|attack|413|أصابه بمرض TSK-17 تحت تهديد الملكة أونما
Unma~|Furykov|curse|413|هدّدته بتفعيل اللعنة التي في جسده إن لم ينفّذ
Unma~|Halkenburg~|ally|413|اختارت فوزه على حساب ابنها بنيامين
Beyond Netero|Furykov|curse|415|زرع في ابنه لعنة تنشط بموته
Beyond Netero|Furykov|family|413|فوريكوف ابنه
Beyond Netero|Longhi|family|401|لونغي ابنته
Halkenburg~|Benjamin~|attack|413|أطلق سهم النن نحوه من الغرفة 1009
Halkenburg~|Balsamilco Might|curse|411|سكن جسده بعد موت جسده هو، ثم غادره
Halkenburg~|Shikaku|kill|386|سهمه نقل وعي حارسه إلى جسد شيكاكو، ثم انتحر الجسد
Halkenburg~|Nasubi Hui Guo Rou|hunt|382|رفع السلاح على أبيه ليوقف الحرب
Kanjidol|Luzurus~|attack|414|قتل حارسَين من حرسه في نومهما
Ridge|Kanjidol|attack|414|قاتله وأوقفه
Ridge|Luzurus~|protect|417|ساعده على الفرار قبل وصول الجيش
Basho|Luzurus~|protect|420|يحرسه
Chiyamasi|Yushohi|ally|414|شريكان في خطة بنيامين وقت الأحكام العرفية
Rihan|Salé-salé~|attack|382|أزال وحشه الحارس
Yushohi|Salé-salé~|kill|382|قتله في اليوم السادس
Rihan|Tubeppa~|hunt|415|يحتجزها تحت السلاح بأمر الأحكام العرفية
Musse|Camilla~|attack|373|أطلق عليها النار
Camilla~|Musse|kill|373|قدرتها المضادة أخذت حياته وأعادتها
Sarahell|Woble~|hunt|411|تجمع لعنة لقتل وبل وتتنكر خادمةً
Camilla~|Sarahell|ally|411|قائدة حرسها ومنفّذة خطتها
Vincent|Sandra|kill|363|قتلها عند باب جناح وبل
Vincent|Oito~|attack|364|جاء لاغتيالها ثم ابتلع السم
Sayird|Kurton|kill|361|طعنه وهو تحت سيطرة وحش حارس
Tuffdy|Momoze~|kill|368|خنقها في الليلة الأولى
Hanzo|Tuffdy|kill|374|انتقم لموموزي
Keeney|Fugetsu~|protect|382|حاول تهريب التوأمين وانتحر لتبرئة ذلك
Kacho~|Fugetsu~|protect|383|ماتت كاتشو، ووحشها يلازم أختها على هيئتها
Melody|Fugetsu~|protect|411|تحرسها مع «كاتشو» في مكتب العدالة
Hanzo|Marayam~|protect|374|يحرسه
Biscuit Krueger|Marayam~|protect|366|تحرسه
Izunavi|Tyson~|protect|375|يحرس الأميرة
Kurapika|Woble~|protect|412|حارسها، ويعلن أنها خارج المنافسة
Kurapika|Oito~|protect|412|كشف سرّ تبديلها للرضيع وبقي في صفّها
Bill|Woble~|protect|412|يحرس الملكة والرضيع مع كورابيكا
Kurapika|Bill|ally|412|شريكه في دروس النن
Kurapika|Tserriednich~|hunt|358|عنده بقية عيون عشيرة كورتا
Kurapika|Zhang Lei~|ally|404|تفاهم: النن والمعلومات مقابل الأمان
Kurapika|Tubeppa~|ally|365|هدنة مقابل معلومات عن الوحوش الحارسة
Kurapika|Longhi|ally|401|كشفت له أنها ابنة بيوند وعرضت عليه عقداً
Kurapika|Longhi|teach|401|أيقظ نن لديها ضمن الدروس
Kurapika|Maor|teach|388|من متدربي الغرفة 1014
Kurapika|Ladiolus|teach|388|أيقظ النن لديها
Kurapika|Babimyna|teach|388|يراقب الدروس ويحضرها
Kurapika|Sakata|teach|411|من متدربي الغرفة 1014
Kurapika|Melody|ally|358|رفيقة قديمة، استأجرها لتحرس أحد الأمراء
Kurapika|Basho|ally|358|رفيق قديم، استأجره ليحرس أحد الأمراء
Kurapika|Hanzo|ally|358|استأجره ليحرس أحد الأمراء
Kurapika|Biscuit Krueger|ally|358|استأجرها بتوصية من كيلوا لتحرس أحد الأمراء
Kurapika|Izunavi|ally|358|استأجره ليحرس أحد الأمراء
Kurapika|Leorio Paradinight|ally|358|صديقه وزميله في الأبراج
Kurapika|Mizaistom Nana|ally|380|زميل الأبراج وسنده في التحقيق
Cheadle Yorkshire|Beyond Netero|hunt|358|تحتجزه الرابطة وتراقبه
Pariston Hill|Beyond Netero|ally|358|يقود فريق بعثته
Ging Freecss|Beyond Netero|ally|358|انضم إلى فريق البعثة
Saiyu|Pariston Hill|ally|358|جاسوسه بين الأبراج
Ging Freecss|Gon Freecss|family|358|ابنه
Beyond Netero|Nasubi Hui Guo Rou|ally|358|عرض على الملك مجداً أسطورياً مقابل دعم البعثة
Ging Freecss|Pariston Hill|hunt|358|ينافسه ويكبحه داخل فريق البعثة
Saiyu|Beyond Netero|ally|358|متواطئ مع باريستون لتحريره أثناء الرحلة
Steiner|Beyond Netero|ally|358|كلّفته وكالة التصاريح بأن يكون مرشداً له
Theta|Tserriednich~|attack|385|حاولت قتله في الزيتسو وفشلت
Theta|Tserriednich~|teach|385|علّمته النن والزيتسو
Salkov|Tserriednich~|ally|418|نفّذ تعليمات تمثيلية موته
Benjamin~|Danjin|attack|416|اعتقله للاستجواب
Morena Prudo|Tserriednich~|ally|384|كان راعي العائلة ثم قطع صلته بها
Morena Prudo|Borksen|curse|410|أرغمها على الانضمام بقدرتها
Morena Prudo|Nasubi Hui Guo Rou|hunt|408|هدفها تدمير كاكين
Hinrigh Biganduffno|Padaille|kill|392|قتله حين هوجم في الزحام
Nobunaga Hazama|Luini|kill|393|طعنه، ثم وُجدت جثته مقطوعة
Bonolenov Ndongo|Lynch Fullbokko|kill|391|قتلها وتنكر بهيئتها
Hinrigh Biganduffno|Morena Prudo|hunt|390|مكلّف بتصفيتها
Xi-Yu:Onior Longbao|Zhang Lei~|ally|390|عائلته تسند الأمير الثالث
Brocco Li|Luzurus~|ally|384|عائلته يدعمها الأمير السابع
Tajao|Phinks Magcub|ally|406|يقود العناكب عبر الممرات الخفية
Ken'i Wang|Nobunaga Hazama|ally|384|تعاون مؤقت ضد هيل-لي
Hinrigh Biganduffno|Nobunaga Hazama|ally|399|تعاون مؤقت في التتبع
Chrollo Lucilfer|Hisoka Morow|hunt|358|يبحث العناكب عنه ليقتلوه
Hisoka Morow|Shalnark|kill|357|قتله بعد عودته من الموت
Hisoka Morow|Kortopi|kill|357|قتله بعد عودته من الموت
Illumi Zoldyck|Hisoka Morow|ally|358|بينهما عقد، رغم انضمامه للعناكب
Kurapika|Chrollo Lucilfer|hunt|358|ثأر مجزرة كورتا
Killua Zoldyck|Alluka Zoldyck|protect|349|يرعى أخته خارج السفينة
"""
rels = []
for line in R.strip().split("\n"):
    a, b, t, c, x = line.split("|")
    a, b = [s.split(":")[-1].replace("~", H) for s in (a, b)]
    rels.append([a, b, t, int(c), x])

STATE = {"Benjamin": ["risk", "ملعون ومصاب بـTSK-17"], "Camilla": ["risk", "مصابة بـTSK-17"], "Tubeppa": ["risk", "مصابة بـTSK-17"],
         "Tyson": ["risk", "مصابة بـTSK-17"], "Halkenburg": ["risk", "مات جسده وروحه في جسد آخر"],
         "Tserriednich": ["risk", "يُظَنّ ميتاً، وهو حيّ متخفٍّ"]}
state = {k + H: v for k, v in STATE.items()}
for g in groups:
    for i, _ in g["m"]:
        if i in E and (E[i].get("st") or "").startswith("Deceased"): state.setdefault(i, ["dead", "متوفّى"])

seen = set()
for g in groups:  # one node per person
    g["m"] = [m for m in g["m"] if not (m[0] in seen or seen.add(m[0]))]
missing = sorted({i for g in groups for i, _ in g["m"] if i not in E} | {x for r in rels for x in r[:2] if x not in E})
for g in groups: g["m"] = [m for m in g["m"] if m[0] in E]
inside = {i for g in groups for i, _ in g["m"]}
rels = [r for r in rels if r[0] in E and r[1] in E]
orphan = sorted({x for r in rels for x in r[:2]} - inside)
data = {"ch": CH, "types": TYPES, "groups": groups, "rels": rels, "state": state}
open("site/situation_data.js", "w", encoding="utf-8").write("/* يولّده scripts/build_situation.py — لا يُعدَّل يدوياً */\nwindow.SITUATION=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("groups", len(groups), "people", len(inside), "relations", len(rels))
print("not in database:", missing)
print("in relations but in no camp:", orphan)
for g in groups: print(g["t"], len(g["m"]), ", ".join(m[0].replace(H, "") for m in g["m"]))
