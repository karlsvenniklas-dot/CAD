import fitz,json,random
S=json.load(open('symbols.json'))
doc=fitz.open();pg=doc.new_page(width=1190,height=842)
sh=pg.new_shape()
# sektion gul + grå
sh.draw_rect(fitz.Rect(200,200,600,600));sh.finish(fill=(0.9,0.9,0.2),color=None)
sh.draw_rect(fitz.Rect(600,200,900,600));sh.finish(fill=(0.55,0.55,0.55),color=None)
# väggar
random.seed(1)
for i in range(40):
    x=200+i*17.5
    for a,b in [((x,200),(x+17.5,200)),((x,600),(x+17.5,600))]:
        sh.draw_line(a,b);g=random.randint(0,60)/255;sh.finish(color=(g,g,g),width=1.2)
for i in range(20):
    y=200+i*20
    for a,b in [((200,y),(200,y+20)),((900,y),(900,y+20)),((600,y),(600,y+20))]:
        sh.draw_line(a,b);g=random.randint(0,60)/255;sh.finish(color=(g,g,g),width=1.2)
# blå linje + grön text-linje
sh.draw_line((220,620),(880,620));sh.finish(color=(0,0,1),width=1)
# sektionsmarkörer
for (cx,cy,col) in [(300,680,(0.9,0.9,0.2)),(750,680,(0.55,0.55,0.55))]:
    sh.draw_circle((cx,cy),22);sh.finish(fill=col,color=None)
    sh.draw_circle((cx,cy),22);sh.finish(color=(0,0,0),width=0.8)
sh.commit()
pg.insert_text((294,686),"1",fontsize=16);pg.insert_text((744,686),"2",fontsize=16)
pg.insert_text((420,300),"KONTOR 101",fontsize=12);pg.insert_text((700,560),"LAGER",fontsize=12)
def sym(k,x,y,sc=1.0):
    sh=pg.new_shape()
    for d in S[k]['d']:
        P=[(x+d['p'][i]*sc,y+d['p'][i+1]*sc) for i in range(0,len(d['p']),2)]
        if d.get('f')=='w': continue
        sh.draw_polyline(P);sh.finish(color=(1,0,0) if d.get('s')=='r' else (0,0,0),width=0.5,closePath=False)
    sh.commit()
pos=[(300,300,'61'),(450,450,'62'),(700,300,'59'),(800,480,'60')]
for x,y,n in pos:
    sym('rd',x,y);pg.insert_text((x-6,y+20),n,fontsize=9)
sym('knapp',250,560);pg.insert_text((244,578),"7",fontsize=9)
doc.save('/tmp/los.pdf');pg.get_pixmap(dpi=60).save('/tmp/los.png')
