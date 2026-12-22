import csv,json,re,sys,collections
A='content/ANIME/'
rows=list(csv.reader(open(A+'unconfirmed_characters.csv',encoding='utf-8-sig')))[1:]
P={}
for l in open('data/pages.jsonl',encoding='utf-8'):
    d=json.loads(l); P[d['title']]=d
db=json.load(open('data/db.json',encoding='utf-8'))['entities']
def vtt(path):
    try: t=open(path,encoding='utf-8').read()
    except: return ''
    out=[]
    for ln in t.split('\n'):
        if '-->' in ln or ln.strip().isdigit() or ln.startswith('WEBVTT'): continue
        out.append(re.sub(r'<[^>]+>','',ln))
    return '\n'.join(out)
EN={n:vtt(A+'subs_en/E%03d.en.vtt'%n) for n in range(1,149)}
def wikibody(n):
    p=P.get('Episode %d (2011)'%n)
    if not p: return ''
    w=p['wikitext']; e=w.find('}}\n'); b=w[e+3:] if e>0 else w
    return re.split(r'\n==\s*(?:Trivia|Navigation|Gallery|References)',b)[0]
WB={n:wikibody(n) for n in range(1,149)}
def aliases(i):
    e=db.get(i,{}); f=e.get('fields',{})
    al={i}
    for k in ('name','alias','aliases','nickname','nicknames','japanese name'):
        v=f.get(k)
        if isinstance(v,str): al.add(v)
    toks=[t for t in re.split(r"[\s'’]+",i) if len(t)>=4]
    return al,toks
GENERIC=set('Owl Bean Dog Shark Pig Frog Octopus Alligator Mantis Turtle Gorilla Mosquito Centipede Koala Spot Rover Vice Rice Michael Isaac Jeet Auctioneer Remora Sub List'.split())
res=[]
for n,i,ar,_ in rows:
    n=int(n); al,toks=aliases(i)
    ev=[]
    en=EN.get(n,''); wb=WB.get(n,'')
    generic = i in GENERIC or (' ' in i and not any(c.isupper() for c in i[1:]) ) or i.split()[0].lower() in {'the','a','an'} or re.search(r'(examiner|announcer|bartender|hacker|butler|clerk|nurse|soldier|dancer|newscaster|interpreters|ant|siblings|grandmother|exorcist|assassin|auctioneer|guide|agent)',i,re.I)
    for t in toks+[i]:
        if t in GENERIC and t not in (i,): continue
        if re.search(r'(?<![A-Za-z])'+re.escape(t)+r'(?![A-Za-z])',en):
            ev.append('subs_en:'+t); break
    for t in toks+[i]:
        if re.search(r'(?<![A-Za-z])'+re.escape(t)+r'(?![A-Za-z])',re.sub(r'\[\[[^\]|]+\|?','',wb)) :
            ev.append('wiki_text:'+t); break
    cnt=len(re.findall(re.escape(i),wb))
    res.append(dict(n=n,id=i,ar=ar,generic=bool(generic),ev=ev))
sup=[r for r in res if r['ev']]
print('total',len(res),'with evidence',len(sup),'generic/no-name-evidence-possible',sum(1 for r in res if not r['ev'] and r['generic']))
by=collections.Counter()
for r in res:
    k='subs_en' if any(e.startswith('subs_en') for e in r['ev']) else ('wiki_only' if r['ev'] else ('generic' if r['generic'] else 'none'))
    by[k]+=1
print(by)
json.dump(res,open(A+'unconfirmed_check.json','w',encoding='utf-8'),ensure_ascii=False)
