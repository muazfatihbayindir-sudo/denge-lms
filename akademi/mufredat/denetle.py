import subprocess,collections,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
R=lambda f:[l.rstrip('\n').split('|') for l in open(f) if l.strip() and l[0]!='#']
E,K,G=R('egitimler.txt'),R('kaynaklar.txt'),R('gruplar.txt')
assert all(len(e)==10 for e in E),[e[0] for e in E if len(e)!=10]; assert all(len(k)==6 for k in K)
ks={k[0] for k in K}; gs={g[0] for g in G}
assert len({e[0] for e in E})==len(E)
for e in E:
    assert set(e[7].split(','))<=ks,e; assert e[5]=='*' or set(e[5].split(','))<=gs,e; assert e[4]=='*' or set(e[4].split(','))<=set('ETMSB'),e; assert e[3] in '123' and e[8] in('hazir','erp','yeni','uzman'),e
print(len(E),'eğitim',collections.Counter(e[8] for e in E),'seviye',collections.Counter(e[3] for e in E))
print('kaynak',len(K),collections.Counter(k[1] for k in K),'kullanılmayan',ks-{x for e in E for x in e[7].split(',')})
print('IC gereken',sum('IC' in e[7].split(',') for e in E))
for g in G:
    c=collections.Counter(e[3] for e in E if e[5]=='*' or g[0] in e[5].split(','));print(g[0],dict(sorted(c.items())))
try:
    o=subprocess.check_output(['docker','exec','denge-erp-genel-db-1','psql','-U','dengeerp','-d','dengeerp','-Atc','select distinct unvan from users where unvan is not null'],text=True).split('\n')
    o={x.strip() for x in o if x.strip()}; m=[u for g in G for u in g[2].split(';')]
    print('ERP unvanı',len(o),'eşlenmeyen',o-set(m),'fazla',set(m)-o,'çift',[x for x in m if m.count(x)>1])
except Exception as x: print('ERP yok',x)
