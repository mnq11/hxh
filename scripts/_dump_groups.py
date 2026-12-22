import importlib.util,sys,re,numpy as np
sp=importlib.util.spec_from_file_location('v','scripts/verify_subs.py'); V=importlib.util.module_from_spec(sp); sp.loader.exec_module(V)
A='content/ANIME/'
n=int(sys.argv[1]); lo=float(sys.argv[2]) if len(sys.argv)>2 else 0; hi=float(sys.argv[3]) if len(sys.argv)>3 else 1e9
ar=V.read_blocks(A+'subs/E%03d.ar.vtt'%n); en=V.read_blocks(A+'subs_en/E%03d.en.vtt'%n)
ar=[a for a in ar if a[2].strip()]
# group by overlap using same rule as verify (reimplemented quickly)
E=list(enumerate(en)); par={}
def f(x):
    while par.setdefault(x,x)!=x: par[x]=par[par[x]]; x=par[x]
    return x
def u(a,b): par[f(a)]=f(b)
ap=0
for k,(s,e,t,c) in E:
    f(('e',k))
    while ap<len(ar) and ar[ap][1]<s-0.3: ap+=1
    q=ap
    while q<len(ar) and ar[q][0]<=e+0.3:
        a=ar[q]; ov=min(e,a[1])-max(s,a[0])
        if ov>0.12 or ov>0.4*min(e-s,a[1]-a[0]): u(('e',k),('a',q))
        q+=1
for i in range(len(ar)): f(('a',i))
G={}
for x in list(par): G.setdefault(f(x),[]).append(x)
rows=[]
for nodes in G.values():
    ai=sorted(i for t,i in nodes if t=='a'); ek=sorted(i for t,i in nodes if t=='e')
    t0=min([ar[i][0] for i in ai]+[en[k][0] for k in ek]); rows.append((t0,ai,ek))
rows.sort()
for t0,ai,ek in rows:
    if not(lo<=t0<=hi): continue
    at=' ⏎ '.join(ar[i][2].replace('\n',' ') for i in ai)[:95]; et=' / '.join(en[k][2].replace('\n',' ')+'['+en[k][3][-1:]+']' for k in ek)[:95]
    print('%6.1f | %s || %s'%(t0,at or '—',et or '—'))
