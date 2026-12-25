import json,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
R=lambda f:[l.rstrip('\n').split('|') for l in open(f) if l.strip() and l[0]!='#']
D=json.dumps({'E':R('egitimler.txt'),'K':R('kaynaklar.txt'),'G':R('gruplar.txt')},ensure_ascii=False).replace('<','\\u003c')
open('mufredat.html','w').write(open('sablon.html').read().replace('/*VERI*/null',D))
