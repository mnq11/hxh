import re, json, glob, os, csv, collections, sys
A='content/ANIME'
TASH=re.compile('[\u064B-\u0652\u0670\u0640]')
def norm(s):
    s=TASH.sub('',s)
    s=re.sub('[إأآٱ]','ا',s); s=s.replace('ى','ي')
    return s
def cues(path):
    txt=open(path,encoding='utf-8').read().replace('\r','')
    out=[]
    for blk in re.split(r'\n\n+',txt):
        L=blk.strip('\n').split('\n')
        i=next((k for k,l in enumerate(L) if '-->' in l),None)
        if i is None: continue
        out.append((L[i],'\n'.join(L[i+1:]).strip()))
    return out
AR={}
for p in sorted(glob.glob(A+'/subs/E*.ar.vtt')):
    n=int(os.path.basename(p)[1:4]); AR[n]=cues(p)
tokrx=re.compile(r'[\u0621-\u064A]+')
freq=collections.Counter(); inpar=collections.Counter()
per_tok={}
for n,cs in AR.items():
    for _,t in cs:
        pars=' '.join(re.findall(r'\(([^)]*)\)',t))
        for w in tokrx.findall(norm(pars)): inpar[w]+=1
        for w in tokrx.findall(norm(t)): freq[w]+=1
common={w for w,c in freq.items() if c>=25 and len(w)>=3}
AL='ابتثجحخدذرزسشصضطظعغفقكلمنهوية'
def edits1(w):
    sp=[(w[:i],w[i:]) for i in range(len(w)+1)]
    d=[a+b[1:] for a,b in sp if b]
    t=[a+b[1]+b[0]+b[2:] for a,b in sp if len(b)>1]
    r=[a+c+b[1:] for a,b in sp if b for c in AL]
    i=[a+c+b for a,b in sp for c in AL]
    return set(d+t+r+i)
sus={}
for w,c in freq.items():
    if c<=2 and len(w)>=4 and inpar[w]==0 and w not in common:
        hit=[x for x in edits1(w) if x in common and freq[x]>=40*c]
        if hit and c==1 and len(w)>=5:
            t=max(hit,key=lambda x:freq[x])
            if len(t)>=5 and freq[t]>=60: sus[w]=t
# name spelling variants
VAR={'Gon':['جون','غون','قون','جن','غن'],'Killua':['كيلوا','كيلوه','كيلو','كيلوة'],'Leorio':['يوريو','ليوريو','ليريو','ليوريوا'],'Kurapika':['كورابيكا','كورابيكا','كورابيكا','كوراپيكا','كورابيكاا'],'Hisoka':['هيسوكا','هيسوكاا'],'Neon':['نيون','نيو']}
def name_counts(n):
    c=collections.Counter()
    for _,t in AR[n]:
        for m in re.findall(r'\(([^)]*)\)',t):
            m=norm(m).strip()
            for k,vs in VAR.items():
                for v in vs:
                    if re.search(r'(^|\s)'+v+r'(\s|$)',m): c[k+':'+v]+=1
    return c
rep=json.load(open(A+'/verify_report.json'))['episodes']
disp=json.load(open(A+'/en_displaced.json'))['episodes']
alg=json.load(open(A+'/en_align_report.json'))['episodes']
rows=[]
glob_names=collections.Counter()
for n in sorted(AR):
    r=rep.get(str(n)); 
    if not r: continue
    cs=AR[n]; N=len(cs) or 1
    empty=sum(1 for _,t in cs if not t)
    dup=sum(1 for i in range(1,len(cs)) if cs[i][1] and cs[i][1]==cs[i-1][1])
    typo=[]
    for _,t in cs:
        for w in tokrx.findall(norm(t)):
            if w in sus: typo.append(w)
    nc=name_counts(n); glob_names.update(nc)
    f=r['form']['counts']; tx=r['text']
    a=alg.get(str(n)) or {}
    d=disp.get(str(n))
    dn=len(d) if isinstance(d,list) else (len(d.get('items',d)) if isinstance(d,dict) else 0)
    row=dict(ep=n,arCues=N,enCues=tx['enCues'],
      arLag=r['ar']['lag'],arOnP90=r['ar']['onsetP90'],enOnP90=r['en']['onsetP90'],arDrift=r['ar']['drift'],
      flagRate=round(tx['flags']/max(1,tx['groups']),3),flags=tx['flags'],noAr=tx['noAr'],arOnly=tx['arOnly'],
      leadPunctPct=round(f['leadPunct']/max(1,f['lines'])*100,1),unbalPct=round(f['unbalanced']/N*100,1),
      cps=f['cps'],overlap=f['overlap'],emptyCues=empty,dupCues=dup,typoHits=len(typo),displaced=dn,
      alignLow=a.get('low'),alignMid=a.get('mid'),alignHigh=a.get('high'),timeCheck=a.get('timeCheck'),
      gonJ=nc.get('Gon:جون',0),gonG=nc.get('Gon:غون',0))
    # risk score
    s=0
    s+=min(40,row['flagRate']*100*1.5)
    s+=min(15,dn*1.0)
    s+=min(15,(row['alignLow'] or 0)*0.8)
    s+=min(10,max(0,(row['arOnP90']-1.0))*20)
    s+=min(10,typo and len(typo)*2 or 0)
    s+=min(10,row['noAr']+row['arOnly'])
    row['risk']=round(s,1); rows.append(row)
json.dump(dict(schemaVersion=1,suspTypos=sus,rows=rows,nameTotals=dict(glob_names)),open(A+'/scan_all.json','w'),ensure_ascii=False)
with open(A+'/scan_all.csv','w',newline='',encoding='utf-8-sig') as fh:
    w=csv.DictWriter(fh,fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
print(len(rows),'episodes; suspected typos',len(sus))
print(sorted(sus.items(),key=lambda kv:-freq[kv[1]])[:40])
print(dict(glob_names))
rs=sorted(rows,key=lambda x:-x['risk'])[:12]
for x in rs: print(x['ep'],x['risk'],x['flagRate'],x['displaced'],x['alignLow'],x['typoHits'])
