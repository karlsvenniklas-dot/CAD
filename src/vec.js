/* ---------- vektorläsning av CAD-ritad PDF: sektioner, symboler och adresser blir riktiga objekt ---------- */
function vecRead(pg,vp){return pg.getOperatorList().then(function(ol){var O=window.pdfjsLib.OPS,F=ol.fnArray,A=ol.argsArray,st=[],ctm=vp.transform.slice(),fc=[0,0,0],sc=[0,0,0],lw=1,items=[],cur=null,i,a;
  function mul(m,n){return [m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];}
  function tp(x,y){return [ctm[0]*x+ctm[2]*y+ctm[4],ctm[1]*x+ctm[3]*y+ctm[5]];}
  function col(g){if(typeof g[0]==='string'){var hx=g[0].replace('#','');return [parseInt(hx.substr(0,2),16),parseInt(hx.substr(2,2),16),parseInt(hx.substr(4,2),16)];}return [Math.round(g[0]),Math.round(g[1]),Math.round(g[2])];}
  function bez(p0,p1,p2,p3,out){for(var t=1;t<=6;t++){var u=t/6,v=1-u;out.push([v*v*v*p0[0]+3*v*v*u*p1[0]+3*v*u*u*p2[0]+u*u*u*p3[0],v*v*v*p0[1]+3*v*v*u*p1[1]+3*v*u*u*p2[1]+u*u*u*p3[1]]);}}
  function build(ops,co,prev){var subs=prev||[],s=subs.length?subs[subs.length-1]:null,j=0,k,p,l;for(k=0;k<ops.length;k++){var op=ops[k];
      if(op===O.moveTo){s=[tp(co[j],co[j+1])];subs.push(s);j+=2;}
      else if(op===O.lineTo){if(!s){s=[];subs.push(s);}s.push(tp(co[j],co[j+1]));j+=2;}
      else if(op===O.curveTo){if(s&&s.length){l=s[s.length-1];bez(l,tp(co[j],co[j+1]),tp(co[j+2],co[j+3]),tp(co[j+4],co[j+5]),s);}j+=6;}
      else if(op===O.curveTo2){if(s&&s.length){l=s[s.length-1];bez(l,l,tp(co[j],co[j+1]),tp(co[j+2],co[j+3]),s);}j+=4;}
      else if(op===O.curveTo3){if(s&&s.length){l=s[s.length-1];p=tp(co[j+2],co[j+3]);bez(l,tp(co[j],co[j+1]),p,p,s);}j+=4;}
      else if(op===O.closePath){if(s&&s.length)s.push(s[0].slice());}
      else if(op===O.rectangle){var x=co[j],y=co[j+1],w=co[j+2],hh=co[j+3];j+=4;s=[tp(x,y),tp(x+w,y),tp(x+w,y+hh),tp(x,y+hh),tp(x,y)];subs.push(s);s=null;}}
    return subs;}
  function bb(subs){var b=[1e9,1e9,-1e9,-1e9];subs.forEach(function(q){q.forEach(function(p){if(p[0]<b[0])b[0]=p[0];if(p[1]<b[1])b[1]=p[1];if(p[0]>b[2])b[2]=p[0];if(p[1]>b[3])b[3]=p[1];});});return b;}
  function put(f,s){if(cur)cur=cur.filter(function(q){return q.length>1;});if(!cur||!cur.length)return;var it={p:cur,b:bb(cur)};if(f)it.f=fc;if(s){it.s=sc;it.lw=lw*Math.sqrt(Math.abs(ctm[0]*ctm[3]-ctm[1]*ctm[2]));}items.push(it);}
  for(i=0;i<F.length;i++){var fn=F[i];a=A[i];
    if(fn===O.save)st.push([ctm,fc,sc,lw]);
    else if(fn===O.restore){var q=st.pop();if(q){ctm=q[0];fc=q[1];sc=q[2];lw=q[3];}}
    else if(fn===O.transform)ctm=mul(ctm,a);
    else if(fn===O.paintFormXObjectBegin){st.push([ctm,fc,sc,lw]);if(a&&a[0])ctm=mul(ctm,a[0]);}
    else if(fn===O.paintFormXObjectEnd){var q2=st.pop();if(q2){ctm=q2[0];fc=q2[1];sc=q2[2];lw=q2[3];}}
    else if(fn===O.setLineWidth)lw=a[0];
    else if(fn===O.setStrokeRGBColor)sc=col(a);
    else if(fn===O.setFillRGBColor)fc=col(a);
    else if(fn===O.constructPath)cur=build(a[0],a[1],cur);
    else if(fn===O.setStrokeGray&&a){var gs=Math.round(a[0]*255);sc=[gs,gs,gs];}
    else if(fn===O.setFillGray&&a){var gf=Math.round(a[0]*255);fc=[gf,gf,gf];}
    else if(fn===O.setStrokeCMYKColor&&a)sc=[Math.round(255*(1-a[0])*(1-a[3])),Math.round(255*(1-a[1])*(1-a[3])),Math.round(255*(1-a[2])*(1-a[3]))];
    else if(fn===O.setFillCMYKColor&&a)fc=[Math.round(255*(1-a[0])*(1-a[3])),Math.round(255*(1-a[1])*(1-a[3])),Math.round(255*(1-a[2])*(1-a[3]))];
    else if(fn===O.stroke||fn===O.closeStroke){put(0,1);cur=null;}
    else if(fn===O.fill||fn===O.eoFill){put(1,0);cur=null;}
    else if(fn===O.fillStroke||fn===O.eoFillStroke||fn===O.closeFillStroke||fn===O.closeEOFillStroke){put(1,1);cur=null;}
    else if(fn===O.endPath)cur=null;}
  return items;});}
var VC={neu:function(c){return Math.max(c[0],c[1],c[2])-Math.min(c[0],c[1],c[2])<=26;},red:function(c){return c[0]>215&&c[1]<45&&c[2]<45;},wht:function(c){return c[0]>=244&&c[1]>=244&&c[2]>=244;},
  hex:function(c){return '#'+c.map(function(v){return ('0'+v.toString(16)).slice(-2);}).join('');},
  area:function(q){var s=0;for(var i=0;i<q.length;i++){var a=q[i],b=q[(i+1)%q.length];s+=a[0]*b[1]-b[0]*a[1];}return Math.abs(s)/2;}};
/* teckentolkning: jämför streck med mallens streckfont */
var SFP=null;function sfPts(){if(SFP)return SFP;SFP={};'0123456789ABCDEFGHIJKLMNOPRSTUVXYÅÄÖ/-&()'.split('').forEach(function(ch){var g=SF[ch];if(!g)return;var x0=1e9,x1=-1e9;g.s.forEach(function(q){x0=Math.min(x0,q[0],q[2]);x1=Math.max(x1,q[0],q[2]);});SFP[ch]={w:x1-x0,p:segPts(g.s.map(function(q){return [q[0]-x0,q[1],q[2]-x0,q[3]];}))};});return SFP;}
function segPts(S){var P0=[];S.forEach(function(q){var L=Math.hypot(q[2]-q[0],q[3]-q[1]),n=Math.max(1,Math.round(L/0.09));for(var i=0;i<=n;i++)P0.push([q[0]+(q[2]-q[0])*i/n,q[1]+(q[3]-q[1])*i/n]);});return P0;}
function ptDist(A,B){var s=0;for(var i=0;i<A.length;i++){var m=1e9;for(var j=0;j<B.length;j++){var d=Math.hypot(A[i][0]-B[j][0],A[i][1]-B[j][1]);if(d<m)m=d;}s+=m;}return s/Math.max(1,A.length);}
function readSegs(segs,digitsOnly,colX){ /* segs: [x1,y1,x2,y2] i bildpunkter, upprätt text. Ger sträng, mellanslag vid stora luckor */
  if(!segs.length)return '';var S=segs.slice().sort(function(a,b){return Math.min(a[0],a[2])-Math.min(b[0],b[2]);}),cl=[];
  S.forEach(function(q){var a=Math.min(q[0],q[2]),b=Math.max(q[0],q[2]),t=Math.min(q[1],q[3]),u=Math.max(q[1],q[3]),l=cl[cl.length-1];if(l&&a<=l.x1+0.05*(l.y1-l.y0+1)){l.x1=Math.max(l.x1,b);l.y0=Math.min(l.y0,t);l.y1=Math.max(l.y1,u);l.s.push(q);}else cl.push({x0:a,x1:b,y0:t,y1:u,s:[q]});});
  var hs=cl.map(function(c){return c.y1-c.y0;}).sort(function(a,b){return a-b;}),cap=hs[Math.floor(hs.length*0.6)]||1;if(cap<1)cap=hs[hs.length-1]||1;
  var bots=cl.filter(function(c){return c.y1-c.y0>cap*0.7;}).map(function(c){return c.y1;}).sort(function(a,b){return a-b;}),base=bots.length?bots[Math.floor(bots.length/2)]:cl[0].y1,F=sfPts(),out='',prev=null;
  if(colX&&cl.length)colX.push(cl[0].x0);
  cl.forEach(function(c){if(prev&&c.x0-prev.x1>cap*0.95){var tb=c.x0-prev.x1>cap*3.2;out+=(tb?'\t':' ');if(tb&&colX)colX.push(c.x0);}prev=c;var w=(c.x1-c.x0)/cap,hh=(c.y1-c.y0)/cap,ch='?';
    if(hh<0.32&&w<0.32)ch=(c.y1<base-cap*0.3)?"'":(c.y1>base+cap*0.08?',':'.');
    else if(hh<0.55&&w<0.3&&c.y1>base+cap*0.08)ch=',';
    else if(hh<0.2&&w>=0.32)ch=(c.y1<base-cap*0.25)?'-':'_';
    else{var pts=segPts(c.s.map(function(q){return [(q[0]-c.x0)/cap,(q[1]-base)/cap,(q[2]-c.x0)/cap,(q[3]-base)/cap];})),best=1e9;Object.keys(F).forEach(function(k){if(digitsOnly&&!/[0-9L\/-]/.test(k))return;var g=F[k];if(Math.abs(g.w-w)>0.3)return;var d=ptDist(pts,g.p)+ptDist(g.p,pts);if(d<best){best=d;ch=k;}});if(best>0.36)ch='?';}
    out+=ch;});return out;}
/* symbolmallar som små bitmönster */
var VT=null;function vecTpl(){if(VT)return VT;VT=[];var N=24;Object.keys(SYM).forEach(function(k){if(!TYPES[k])return;[0,90,180,270].forEach(function(r){var S=[];SYM[k].d.forEach(function(d){if(d.f==='w')return;var pp=[];for(var i=0;i<d.p.length;i+=2){var x=d.p[i],y=d.p[i+1],t;if(r===90){t=x;x=y;y=-t;}else if(r===180){x=-x;y=-y;}else if(r===270){t=x;x=-y;y=t;}pp.push([x,y]);}S.push({p:pp,f:!!d.f});});
      if((k==='rd'||k==='vd'||k==='kvd'||k==='blixt'||k==='dosa'||k==='stang'||k==='magnet'||k==='io'||k==='nyckel'||k==='slut')&&r)return;VT.push({k:k,r:r,m:vecBits(S,N),w:r%180?SYM[k].h:SYM[k].w,h:r%180?SYM[k].w:SYM[k].h});});});return VT;}
function vecBits(S,N){var b=[1e9,1e9,-1e9,-1e9];S.forEach(function(q){q.p.forEach(function(p){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1]);});});
  var c=vecBits.c||(vecBits.c=document.createElement('canvas'));c.width=N;c.height=N;var x=c.getContext('2d',{willReadFrequently:true}),w=b[2]-b[0]||1,hh=b[3]-b[1]||1,k=(N-4)/Math.max(w,hh),ox=(N-w*k)/2-b[0]*k,oy=(N-hh*k)/2-b[1]*k;x.clearRect(0,0,N,N);x.lineWidth=1.6;x.strokeStyle='#000';x.fillStyle='#000';x.lineCap='round';
  S.forEach(function(q){x.beginPath();q.p.forEach(function(p,i){x[i?'lineTo':'moveTo'](p[0]*k+ox,p[1]*k+oy);});if(q.f)x.fill();x.stroke();});var d=x.getImageData(0,0,N,N).data,m=new Uint8Array(N*N);for(var i=0;i<N*N;i++)m[i]=d[i*4+3]>90?1:0;return m;}
function vecIoU(a,b){var u=0,n=0;for(var i=0;i<a.length;i++){if(a[i]||b[i])u++;if(a[i]&&b[i])n++;}return u?n/u:0;}
function vecAnalyze(items,W,H,pmm){ /* pmm = bildpunkter per mm papper */
  var i,j,boxes=[],seen={};
  /* adressrutor: vita fyllda rektanglar med mörka streck i */
  items.forEach(function(it){if(!it.f||!VC.wht(it.f))return;var w=(it.b[2]-it.b[0])/pmm,hh=(it.b[3]-it.b[1])/pmm;if(w<3.5||w>60||hh<1.6||hh>8||w/hh<1.5)return;var key=Math.round(it.b[0]/3)+'_'+Math.round(it.b[1]/3)+'_'+Math.round(it.b[2]/3)+'_'+Math.round(it.b[3]/3);if(seen[key])return;seen[key]=1;boxes.push({b:it.b.slice(),segs:[],it:[]});});
  var dark=items.filter(function(it){return it.s&&VC.neu(it.s)&&it.s[0]<110&&!it.f;});
  boxes.forEach(function(bx){var e=0.25*pmm;dark.forEach(function(it){if(it.b[0]>=bx.b[0]+e&&it.b[2]<=bx.b[2]-e&&it.b[1]>=bx.b[1]+e&&it.b[3]<=bx.b[3]-e){bx.it.push(it);it.p.forEach(function(q){for(var k=1;k<q.length;k++)bx.segs.push([q[k-1][0],q[k-1][1],q[k][0],q[k][1]]);});}});});
  boxes=boxes.filter(function(bx){return bx.segs.length>=2;});boxes.forEach(function(bx){bx.t=readSegs(bx.segs,false).replace(/\t/g,' ').trim();bx.it.forEach(function(it){it.lab=1;});});
  var eb=0.6*pmm;items.forEach(function(it){if(!it.s||it.lab)return;for(var k=0;k<boxes.length;k++){var q=boxes[k].b;if(Math.abs(it.b[0]-q[0])<eb&&Math.abs(it.b[1]-q[1])<eb&&Math.abs(it.b[2]-q[2])<eb&&Math.abs(it.b[3]-q[3])<eb){it.lab=1;break;}}});
  /* symboler: blocken ligger som sammanhängande följder i PDF:en (vit bakgrund + röda streck) */
  var exact=vecExact(items,pmm),T=vecTpl().concat(LT.filter(function(t){return !t.std;})),syms=[],rej=[],e2=0.3*pmm,runs=[],cur=null;
  boxes.forEach(function(bx){items.forEach(function(it){if(it.f&&VC.wht(it.f)&&Math.abs(it.b[0]-bx.b[0])<3&&Math.abs(it.b[1]-bx.b[1])<3&&Math.abs(it.b[2]-bx.b[2])<3&&Math.abs(it.b[3]-bx.b[3])<3)it.box=1;});});
  function isRed(it){return (it.s&&VC.red(it.s))||(it.f&&VC.red(it.f));}
  function isLine(it){return it.s&&!it.f&&it.p.every(function(q){return q.length<=3;})&&it.p.length<=2;}
  items.forEach(function(it){if(it.sym||it.lab||it.box){cur=null;return;}var mx=Math.max(it.b[2]-it.b[0],it.b[3]-it.b[1])/pmm,wf=it.f&&!it.s&&VC.wht(it.f),rd=isRed(it);
    if(!(wf||rd)||mx>17){cur=null;return;}
    if(cur&&cur.L.length===1&&isLine(cur.L[0])&&wf){runs.pop();cur=null;}
    if(cur&&it.b[0]<=cur.b[2]+e2&&it.b[2]>=cur.b[0]-e2&&it.b[1]<=cur.b[3]+e2&&it.b[3]>=cur.b[1]-e2){var nb=[Math.min(cur.b[0],it.b[0]),Math.min(cur.b[1],it.b[1]),Math.max(cur.b[2],it.b[2]),Math.max(cur.b[3],it.b[3])],g0=Math.max(cur.b[2]-cur.b[0],cur.b[3]-cur.b[1]),g1=Math.max(nb[2]-nb[0],nb[3]-nb[1]);
      if(!(isLine(it)&&cur.L.length>=3&&g1>g0*1.6)){cur.L.push(it);cur.b=nb;return;}}
    cur={L:[it],b:it.b.slice()};runs.push(cur);});
  var LG=null;if(LT.length>=4){LG={rd:1,srd:1,sld:1,kombi:1,larmdon:1,blixt:1,pil:1,central:1};LT.forEach(function(t){LG[t.k]=1;});}
  function classify(L0){var L=L0.filter(function(it){return isRed(it);}),b=[1e9,1e9,-1e9,-1e9];if(L.length<2)return null;L.forEach(function(it){b[0]=Math.min(b[0],it.b[0]);b[1]=Math.min(b[1],it.b[1]);b[2]=Math.max(b[2],it.b[2]);b[3]=Math.max(b[3],it.b[3]);});var w=(b[2]-b[0])/pmm,hh=(b[3]-b[1])/pmm;if(Math.max(w,hh)<2.4||Math.max(w,hh)>17)return null;
    dark.forEach(function(it){if(it.lab)return;if(it.b[0]>=b[0]-1&&it.b[1]>=b[1]-1&&it.b[2]<=b[2]+1&&it.b[3]<=b[3]+1&&Math.max(it.b[2]-it.b[0],it.b[3]-it.b[1])<0.8*Math.max(b[2]-b[0],b[3]-b[1]))L.push(it);});
    var S=[];L.forEach(function(it){it.p.forEach(function(q){S.push({p:q,f:!!it.f});});});var m=vecBits(S,24),best=0,bt=null,bRd=0,tRd=null;T.forEach(function(t){var ar=(w/hh)/(t.w/t.h);if(ar<0.72||ar>1.38)return;var sc=vecIoU(m,t.m);if(t.learn)sc=Math.min(1,sc+0.05);else if(LG&&!LG[t.k])sc*=0.88;if(sc>best){best=sc;bt=t;}if((t.k==='rd'||t.k==='srd'||t.k==='sld')&&sc>bRd){bRd=sc;tRd=t;}});
    var ok=!!(bt&&best>=0.5);if(ok&&(bt.k==='central'||bt.k==='pil')&&!L.some(function(it){return it.f&&VC.red(it.f);}))ok=false;
    var vr=false;if(!ok&&tRd&&bRd>=0.42&&w/hh>0.6&&w/hh<0.9&&L.length>=5){ok=true;vr=true;best=bRd;bt={k:'rd',r:0,w:SYM.rd.w,h:SYM.rd.h};}
    if(vr){var bh=b[3]-b[1];b=[b[0],b[1]+bh*0.138,b[0]+Math.min(b[2]-b[0],bh*0.69),b[3]];w=(b[2]-b[0])/pmm;hh=(b[3]-b[1])/pmm;}
    return {ok:ok,k:bt?bt.k:'',r:bt?bt.r:0,s:best,x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,w:w,h:hh,vr:vr,sz:bt?Math.max(w,hh)/Math.max(bt.w,bt.h):0,L:L0.concat(L.filter(function(it){return L0.indexOf(it)<0;}))};}
  var rejQ=[];runs.forEach(function(r){var q=classify(r.L);if(!q)return;if(q.ok)syms.push(q);else rejQ.push(q);if(!q.ok)rej.push([Math.round(q.w*10)/10,Math.round(q.h*10)/10,r.L.length,q.k,Math.round(q.s*100),r.L.map(function(it){return (it.f?(VC.wht(it.f)?'w':'R'):'')+(it.s?'s':'')+it.p.map(function(u){return u.length;}).join('/')+'@'+Math.round(it.b[0]-r.b[0])+','+Math.round(it.b[1]-r.b[1])+','+Math.round(it.b[2]-r.b[0])+','+Math.round(it.b[3]-r.b[1]);}).join(' '),Math.round(q.x),Math.round(q.y),items.indexOf(r.L[0])]);});
  /* samma pappersstorlek som de säkra träffarna, per typ där det finns flera */
  var good=syms.filter(function(q){return q.s>=0.7;}).map(function(q){return q.sz;}).sort(function(a,b){return a-b;}),med=good.length?good[Math.floor(good.length/2)]:0;
  if(med)syms=syms.filter(function(q){return q.sz>med*0.6&&q.sz<med*1.6;});
  /* sirenhatt rakt ovanför blixtljus eller rökdetektor hör ihop med den */
  syms.forEach(function(hq){if(hq.k!=='larmdon'||hq.dead)return;var bm=null,bd=1e9;syms.forEach(function(q){if(q.dead||q.ex||(q.k!=='blixt'&&q.k!=='rd'))return;var hw=q.w*pmm/2,hh2=q.h*pmm/2,gap=(q.y-hh2)-(hq.y+hq.h*pmm/2);if(Math.abs(q.x-hq.x)<hw*0.5&&gap>-hh2*0.6&&gap<1.2*pmm&&Math.abs(gap)<bd){bd=Math.abs(gap);bm=q;}});
    if(bm){var t0=Math.min(hq.y-hq.h*pmm/2,bm.y-bm.h*pmm/2),t1=bm.y+bm.h*pmm/2;bm.k=bm.k==='blixt'?'kombi':'srd';bm.y=(t0+t1)/2;bm.h=(t1-t0)/pmm;bm.L=bm.L.concat(hq.L);hq.dead=1;}});
  syms.forEach(function(hq){if(hq.k!=='blixt'||hq.dead||hq.ex)return;var bm=null;syms.forEach(function(q){if(q.dead||q.ex||q.k!=='rd')return;var hw=q.w*pmm/2,hh2=q.h*pmm/2,gap=(q.y-hh2)-(hq.y+hq.h*pmm/2);if(Math.abs(q.x-hq.x)<hw*0.5&&hq.h<q.h*0.8&&gap>-hh2*0.6&&gap<0.6*pmm)bm=q;});
    if(bm){var t0=Math.min(hq.y-hq.h*pmm/2,bm.y-bm.h*pmm/2),t1=bm.y+bm.h*pmm/2;bm.k='sld';bm.y=(t0+t1)/2;bm.h=(t1-t0)/pmm;bm.L=bm.L.concat(hq.L);hq.dead=1;}});
  /* hatt som inte är en ren sirenkupa (kupa med kryssad ring) ovanför en rökdetektor: sockelsirén/larmdon */
  rejQ.forEach(function(hq){if(hq.dead||hq.w<2||hq.h>hq.w)return;var bm=null,bd=1e9;syms.forEach(function(q){if(q.dead||q.ex||q.k!=='rd')return;var hw=q.w*pmm/2,hh2=q.h*pmm/2,gap=(q.y-hh2)-(hq.y+hq.h*pmm/2);if(Math.abs(q.x-hq.x)<hw*0.5&&hq.w>q.w*0.6&&hq.w<q.w*1.4&&gap>-hh2*0.6&&gap<1.2*pmm&&Math.abs(gap)<bd){bd=Math.abs(gap);bm=q;}});
    if(bm){var t0=Math.min(hq.y-hq.h*pmm/2,bm.y-bm.h*pmm/2),t1=bm.y+bm.h*pmm/2;bm.k='sld';bm.y=(t0+t1)/2;bm.h=(t1-t0)/pmm;bm.L=bm.L.concat(hq.L);hq.dead=1;}});
  syms.forEach(function(q){q.L.forEach(function(it){it.sym=1;});});
  syms=syms.filter(function(q){return !q.dead;});
  var nEx=exact.length,nCl=syms.length;syms=exact.concat(syms);
  /* hänvisningslinjer: röda öppna linjer som slutar i en adressruta */
  function stackOf(bx){return boxes.filter(function(o){if(o===bx||!/\d/.test(o.t))return false;var ov=Math.min(bx.b[2],o.b[2])-Math.max(bx.b[0],o.b[0]),gp=Math.max(o.b[1]-bx.b[3],bx.b[1]-o.b[3]);return ov>0.6*Math.min(bx.b[2]-bx.b[0],o.b[2]-o.b[0])&&gp>-0.6*pmm&&gp<2.4*pmm;});}
  var lead=[],LN=[];items.forEach(function(it){if(it.sym||it.lab||!it.s||it.f||!VC.red(it.s)||it.p.length>12)return;it.p.forEach(function(q){if(q.length<2||q.length>4)return;var a=q[0],b=q[q.length-1];if(Math.hypot(a[0]-b[0],a[1]-b[1])<1.2*pmm)return;LN.push({a:a,b:b,it:it});});});
  function inB(p,u,e){return p[0]>=u[0]-e&&p[0]<=u[2]+e&&p[1]>=u[1]-e&&p[1]<=u[3]+e;}
  function symD(q,p){var hw=q.hw||q.w*pmm/2,hh=q.hh||q.h*pmm/2;return Math.hypot(Math.max(Math.abs(p[0]-q.x)-hw,0),Math.max(Math.abs(p[1]-q.y)-hh,0));}
  LN.forEach(function(l){var e=0.9*pmm,hitb=null,far=null;
    boxes.forEach(function(bx){[[l.a,l.b],[l.b,l.a]].forEach(function(pr){if(inB(pr[0],bx.b,e)&&!inB(pr[1],bx.b,e)){hitb=bx;far=pr[1];}});});
    if(!hitb)boxes.forEach(function(bx){stackOf(bx).forEach(function(o){var u=[Math.min(bx.b[0],o.b[0]),Math.min(bx.b[1],o.b[1]),Math.max(bx.b[2],o.b[2]),Math.max(bx.b[3],o.b[3])];[[l.a,l.b],[l.b,l.a]].forEach(function(pr){if(!hitb&&inB(pr[0],u,e)&&!inB(pr[1],u,e)){hitb=bx;far=pr[1];}});});});
    if(hitb){l.used=1;l.it.lead=1;lead.push({bx:hitb,far:far,l:l});}});
  /* hänvisningslinje i flera delar: följ nästa linje som börjar där den förra slutar */
  lead.forEach(function(ld){for(var hop=0;hop<3;hop++){var near=false;syms.forEach(function(q){if(symD(q,ld.far)<2.2*pmm)near=true;});if(near)break;var nx=null;LN.forEach(function(l){if(l.used||nx)return;if(Math.hypot(l.a[0]-ld.far[0],l.a[1]-ld.far[1])<0.6*pmm)nx=[l,l.b];else if(Math.hypot(l.b[0]-ld.far[0],l.b[1]-ld.far[1])<0.6*pmm)nx=[l,l.a];});if(!nx)break;nx[0].used=1;nx[0].it.lead=1;ld.far=nx[1];}});
  lead.forEach(function(l){var bm=null,bd=1e9;syms.forEach(function(q){var d=symD(q,l.far)+(q.t?1.5*pmm:0);if(d<bd){bd=d;bm=q;}});if(bm&&bd<3.4*pmm&&!bm.t){bm.t=l.bx.t;bm.bx=l.bx;bm.lx=(l.bx.b[0]+l.bx.b[2])/2;bm.ly=(l.bx.b[1]+l.bx.b[3])/2;l.bx.used=1;}});
  /* rutor utan hänvisningslinje: närmaste symbol */
  boxes.forEach(function(bx){if(bx.used||!/\d/.test(bx.t))return;var cx=(bx.b[0]+bx.b[2])/2,cy=(bx.b[1]+bx.b[3])/2,bm=null,bd=1e9;syms.forEach(function(q){if(q.t)return;var d=Math.hypot(Math.max(bx.b[0]-q.x,0,q.x-bx.b[2]),Math.max(bx.b[1]-q.y,0,q.y-bx.b[3]));if(d<bd){bd=d;bm=q;}});if(bm&&bd<5.5*pmm){bm.t=bx.t;bm.bx=bx;bm.lx=cx;bm.ly=cy;bx.used=1;}});
  /* två adressrutor staplade på varandra hör till samma symbol */
  syms.forEach(function(q){if(!q.bx||q.t2)return;var st=stackOf(q.bx).filter(function(o){return !o.used;})[0];if(st){q.t2=st.t;q.l2x=(st.b[0]+st.b[2])/2;q.l2y=(st.b[1]+st.b[3])/2;st.used=1;}});
  boxes.forEach(function(bx){if(bx.used||!/\d/.test(bx.t))return;var cx=(bx.b[0]+bx.b[2])/2,cy=(bx.b[1]+bx.b[3])/2,bm=null,bd=1e9;syms.forEach(function(q){if(!q.t||q.t2)return;var d=Math.hypot(Math.max(bx.b[0]-q.x,0,q.x-bx.b[2]),Math.max(bx.b[1]-q.y,0,q.y-bx.b[3]));if(d<bd){bd=d;bm=q;}});if(bm&&bd<5.5*pmm){bm.t2=bx.t;bm.l2x=cx;bm.l2y=cy;bx.used=1;}});
  /* röda figurer som inte gick att känna igen men som har en adressruta: ta med dem som osäkra */
  var resc=rejQ.filter(function(q){return !q.dead&&!q.L.some(function(it){return it.sym||it.lead;});}),nRes=0;
  if(resc.length){lead.forEach(function(l){if(l.bx.used||!/\d/.test(l.bx.t))return;var bm=null,bd=1e9;resc.forEach(function(q){if(q.t)return;var d=Math.hypot(q.x-l.far[0],q.y-l.far[1]);if(d<bd){bd=d;bm=q;}});if(bm&&bd<4*pmm){bm.t=l.bx.t;bm.lx=(l.bx.b[0]+l.bx.b[2])/2;bm.ly=(l.bx.b[1]+l.bx.b[3])/2;l.bx.used=1;}});
    boxes.forEach(function(bx){if(bx.used||!/\d\d?[.,:]\d/.test(bx.t))return;var bm=null,bd=1e9;resc.forEach(function(q){if(q.t)return;var d=Math.hypot(Math.max(bx.b[0]-q.x,0,q.x-bx.b[2]),Math.max(bx.b[1]-q.y,0,q.y-bx.b[3]));if(d<bd){bd=d;bm=q;}});if(bm&&bd<4*pmm){bm.t=bx.t;bm.lx=(bx.b[0]+bx.b[2])/2;bm.ly=(bx.b[1]+bx.b[3])/2;bx.used=1;}});
    resc.forEach(function(q){if(!q.t)return;if(!q.k||!SYM[q.k]||q.s<0.34){q.k='rd';q.r=0;q.sz=0;q.gs=1;}q.unc=1;q.vr=false;q.L.forEach(function(it){it.sym=1;});syms.push(q);nRes++;});}
  /* svarta eller grå streck som hör till symbolen (kontur, kupa) ska följa med den och inte bli kvar i underlaget */
  syms.forEach(function(q){var hw=q.hw||q.w*pmm/2,hh=q.hh||q.h*pmm/2;if(!(hw>0&&hh>0))return;var m=0.18*Math.max(hw,hh)+1,x0=q.x-hw-m,y0=q.y-hh-m,x1=q.x+hw+m,y1=q.y+hh+m;
    items.forEach(function(it){if(it.sym||it.lab||it.box||it.lead||!it.s||it.f)return;if(!VC.neu(it.s)||it.s[0]>=200)return;if(it.b[0]>=x0&&it.b[1]>=y0&&it.b[2]<=x1&&it.b[3]<=y1){it.sym=1;q.L.push(it);}});});
  var nFree=boxes.filter(function(bx){return !bx.used&&/\d\d?[.,:]\d/.test(bx.t);}).length;(window.__vdbg=window.__vdbg||[]).push({free:boxes.filter(function(bx){return !bx.used&&/\d\d?[.,:]\d/.test(bx.t);}).map(function(bx){return [bx.t,bx.b.map(Math.round)];}),rej:rej,W:W,H:H,resc:resc.length});
  /* sektionsfärger */
  var cols={};items.forEach(function(it){if(!it.f||it.s||VC.red(it.f))return;var c=it.f,sp=Math.max(c[0],c[1],c[2])-Math.min(c[0],c[1],c[2]);if(VC.neu(c)?!(c[0]>110&&c[0]<236):sp<60)return;var k=VC.hex(c);(cols[k]=cols[k]||{c:c,it:[],a:0}).it.push(it);it.p.forEach(function(q){cols[k].a+=VC.area(q);});});
  return {boxes:boxes,syms:syms,cols:cols,rej:rej,med:med,nEx:nEx,nCl:nCl,nRes:nRes,nFree:nFree};}
function vecMask(L,W,H,f){var c=document.createElement('canvas');c.width=Math.ceil(W*f);c.height=Math.ceil(H*f);var x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.strokeStyle='#000';x.lineWidth=2;x.lineJoin='round';
  L.forEach(function(it){x.beginPath();it.p.forEach(function(q){q.forEach(function(p,i){x[i?'lineTo':'moveTo'](p[0]*f,p[1]*f);});x.closePath();});x.fill();x.stroke();});
  var d=x.getImageData(0,0,c.width,c.height).data,m=new Uint8Array(c.width*c.height);for(var i=0;i<m.length;i++)m[i]=d[i*4+3]>110?1:0;return {m:m,w:c.width,h:c.height};}
function vecPolys(M,minPx){var w=M.w,h=M.h,m=M.m,lab=new Int32Array(w*h),n=0,out=[],st=new Int32Array(w*h),DX=[1,0,-1,0],DY=[0,1,0,-1];
  function at(x,y,l){return x>=0&&y>=0&&x<w&&y<h&&lab[y*w+x]===l;}
  for(var p0=0;p0<w*h;p0++){if(!m[p0]||lab[p0])continue;n++;var sp=0,cnt=0;st[sp++]=p0;lab[p0]=n;while(sp){var p=st[--sp],px=p%w,py=(p-px)/w;cnt++;if(px>0&&m[p-1]&&!lab[p-1]){lab[p-1]=n;st[sp++]=p-1;}if(px<w-1&&m[p+1]&&!lab[p+1]){lab[p+1]=n;st[sp++]=p+1;}if(py>0&&m[p-w]&&!lab[p-w]){lab[p-w]=n;st[sp++]=p-w;}if(py<h-1&&m[p+w]&&!lab[p+w]){lab[p+w]=n;st[sp++]=p+w;}}
    if(cnt<minPx)continue;var x0=p0%w,y0=(p0-x0)/w,x=x0,y=y0,d=0,pts=[[x0,y0]],guard=0;
    do{var Lx,Ly,Rx,Ry;if(d===0){Lx=x;Ly=y-1;Rx=x;Ry=y;}else if(d===1){Lx=x;Ly=y;Rx=x-1;Ry=y;}else if(d===2){Lx=x-1;Ly=y;Rx=x-1;Ry=y-1;}else{Lx=x-1;Ly=y-1;Rx=x;Ry=y-1;}
      var nd=at(Lx,Ly,n)?(d+3)%4:at(Rx,Ry,n)?d:(d+1)%4;if(nd!==d){if(x!==x0||y!==y0||guard)pts.push([x,y]);d=nd;}
      x+=DX[d];y+=DY[d];}while(!(x===x0&&y===y0)&&++guard<2000000);
    out.push({pts:pts,n:cnt});}
  return out;}
function vecUnderlay(items,W,H,pmm,texts,skip){var c=document.createElement('canvas');c.width=W;c.height=H;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.lineCap='round';x.lineJoin='round';
  /* allt som inte har blivit ett eget objekt ritas som i originalet, i sin egen färg */
  items.forEach(function(it){if(it.lab||it.sym||it.lead||it.sec||it.cab)return;var mx=Math.max(it.b[2]-it.b[0],it.b[3]-it.b[1])/pmm;
    if(it.f&&!(VC.wht(it.f)&&mx<70)){x.beginPath();it.p.forEach(function(q){q.forEach(function(p,i){x[i?'lineTo':'moveTo'](p[0],p[1]);});x.closePath();});x.fillStyle=VC.red(it.f)?'#ff0000':VC.hex(it.f);x.fill();}
    if(it.s&&!(VC.neu(it.s)&&it.s[0]>=235)){x.beginPath();it.p.forEach(function(q){q.forEach(function(p,i){x[i?'lineTo':'moveTo'](p[0],p[1]);});});x.strokeStyle=VC.red(it.s)?'#ff0000':VC.hex(it.s);x.lineWidth=Math.max(0.9,it.lw||1);x.stroke();}});
  /* text som ligger som riktig text i PDF:en */
  (texts||[]).forEach(function(t){if(!t.s||!(t.h>1))return;if((skip||[]).some(function(b){return t.x>=b[0]&&t.x<=b[2]&&t.y>=b[1]&&t.y<=b[3];}))return;x.save();x.translate(t.x0,t.y0);x.rotate(t.a||0);x.font=Math.max(4,t.h)+'px Arial, Helvetica, sans-serif';x.fillStyle='#111';x.textBaseline='alphabetic';var mw=x.measureText(t.s).width;if(t.w>1&&mw>1)x.scale(Math.max(0.6,Math.min(1.5,t.w/mw)),1);x.fillText(t.s,0,0);x.restore();});
  return c;}
/* sektionsförteckningen på försättsbladet: färgruta, nummer och omfattning */
function vecLegend(items,pmm){var sw=[],dark=items.filter(function(it){return it.s&&VC.neu(it.s)&&it.s[0]<110&&!it.f;});
  items.forEach(function(it){if(!it.f||VC.neu(it.f)||VC.red(it.f))return;var w=(it.b[2]-it.b[0])/pmm,hh=(it.b[3]-it.b[1])/pmm;if(w<2.5||w>9||hh<2.5||hh>9||w/hh<0.7||w/hh>1.4)return;if(sw.some(function(q){return Math.abs(q.b[0]-it.b[0])<3&&Math.abs(q.b[1]-it.b[1])<3;}))return;sw.push({b:it.b,c:it.f});});
  if(sw.length<1)return {};var xs=sw.map(function(q){return q.b[0];}).sort(function(a,b){return a-b;}),xm=xs[Math.floor(xs.length/2)];sw=sw.filter(function(q){return Math.abs(q.b[0]-xm)<3*pmm;}).sort(function(a,b){return a.b[1]-b.b[1];});
  var out={};sw.forEach(function(q,i){var y0=q.b[1]-0.5*pmm,y1=q.b[3]+0.5*pmm,segs=[];dark.forEach(function(it){if(it.b[1]>=y0&&it.b[3]<=y1&&it.b[0]>q.b[2]&&it.b[0]<q.b[2]+190*pmm)it.p.forEach(function(s){for(var k=1;k<s.length;k++)segs.push([s[k-1][0],s[k-1][1],s[k][0],s[k][1]]);});});
    var cols=readSegs(segs,false).split('\t').map(function(s){return s.trim();}).filter(function(s){return s;}),nr=parseInt(cols[0],10);out[VC.hex(q.c)]={nr:nr>0&&nr<200?nr:i+1,name:(cols[1]||'').replace(/\?/g,'').slice(0,60)};});return out;}
function vecTexts(pg,vp){return pg.getTextContent().then(function(tc){return tc.items.map(function(it){var t=window.pdfjsLib.Util.transform(vp.transform,it.transform),l=Math.hypot(t[0],t[1])||1,w=(it.width||0)*vp.scale;return {s:String(it.str||'').trim(),x:t[4]+t[0]/l*w/2+t[2]*0.35,y:t[5]+t[1]/l*w/2+t[3]*0.35,x0:t[4],y0:t[5],h:Math.hypot(t[2],t[3]),w:w,a:Math.atan2(t[1],t[0])};}).filter(function(q){return q.s;});},function(){return [];});}
function vecScale(texts){var L=[];texts.forEach(function(q){var m=q.s.match(/^(\d{1,4})\s*M$/i);if(m)L.push({v:+m[1],x:q.x,y:q.y});});if(L.length<2)return 0;L.sort(function(a,b){return a.v-b.v;});var a=L[0],b=L[L.length-1],d=Math.hypot(b.x-a.x,b.y-a.y);return b.v>a.v&&d>20?(b.v-a.v)/d:0;}
/* bygger ett blad av en PDF-sida. Ger false om sidan inte är vektorritad eller inte är en brandlarmsplan */
function vecPlan(items,W,H,pmm,mpp,legend,crop,texts,CM){var neutral=items.filter(function(it){return it.s&&VC.neu(it.s);}).length;if(neutral<60)return false;texts=texts||[];CM=CM||{};legend=legend||{};
  var R=vecAnalyze(items,W,H,pmm),areas=[],devs=[],f=Math.min(1,1500/Math.max(W,H)),minA=Math.max(30,1.5/(mpp*mpp)*f*f),C0=[],marks=0,secPos={};
  Object.keys(R.cols).forEach(function(hx){var C=R.cols[hx];if(C.a/(pmm*pmm)<60)return;var P0=vecPolys(vecMask(C.it,W,H,f),Math.min(minA,(5*pmm*f)*(5*pmm*f))),keep=[],mk=null,mks=[];
    P0.forEach(function(q){var b=[1e9,1e9,-1e9,-1e9];q.pts.forEach(function(p){b[0]=Math.min(b[0],p[0]/f);b[1]=Math.min(b[1],p[1]/f);b[2]=Math.max(b[2],p[0]/f);b[3]=Math.max(b[3],p[1]/f);});var w=(b[2]-b[0])/pmm,hh=(b[3]-b[1])/pmm;
      if(w>=6&&w<=26&&hh>=6&&hh<=26&&Math.abs(w-hh)<0.18*w){var tx=null;texts.forEach(function(t){if(/^\d{1,3}$/.test(t.s)&&t.x>=b[0]&&t.x<=b[2]&&t.y>=b[1]&&t.y<=b[3])tx=t;});if(tx){mk={nr:+tx.s,x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,r:(b[2]-b[0])/2};mks.push(mk);return;}if(q.n/(f*f)>0.7*(b[2]-b[0])*(b[3]-b[1])&&q.n/(f*f)<0.86*(b[2]-b[0])*(b[3]-b[1])&&w<20)return;}
      if(q.n>=minA)keep.push(q);});
    mks.forEach(function(m){items.forEach(function(it){if(!it.s||it.f||VC.hex(it.s)!==hx||it.p.length!==1||it.p[0].length!==2)return;var a=it.p[0][0],b=it.p[0][1],e=m.r+1.5*pmm;if(Math.hypot(a[0]-m.x,a[1]-m.y)<e)m.far=b;else if(Math.hypot(b[0]-m.x,b[1]-m.y)<e)m.far=a;});});
    if(mk)marks++;C0.push({hx:hx,a:C.a,keep:keep,mk:mk,mks:mks,it:C.it,neu:VC.neu(C.c)});});
  var addrBoxes=R.boxes.filter(function(bx){return /\d\d[.,]\d\d/.test(bx.t);}).length;if(!marks&&!addrBoxes)return false;
  function legName(n){var nm=null;Object.keys(legend).forEach(function(k){if(legend[k].nr===n)nm=legend[k].name;});return nm;}
  var used={};Object.keys(CM).forEach(function(k){used[CM[k]]=1;});Object.keys(legend).forEach(function(k){used[legend[k].nr]=1;});C0.forEach(function(c){c.mks.forEach(function(m){used[m.nr]=1;});});var extra=0;
  C0.sort(function(a,b){return b.a-a.a;}).forEach(function(c){var nr=c.mk?c.mk.nr:CM[c.hx]||(legend[c.hx]&&legend[c.hx].nr);if(!nr){if(marks||c.neu)return;do{extra++;}while(used[extra]);nr=extra;used[nr]=1;}if(c.neu&&!c.mk)return;CM[c.hx]=nr;c.it.forEach(function(it){it.sec=1;});
    c.keep.forEach(function(q){var nr0=nr;if(c.mks.length>1){var bd=1e9,cx=0,cy=0;q.pts.forEach(function(p){cx+=p[0]/f;cy+=p[1]/f;});cx/=q.pts.length;cy/=q.pts.length;c.mks.forEach(function(m){var t=m.far||[m.x,m.y],d=Math.hypot(t[0]-cx,t[1]-cy);if(m.far&&inPoly(m.far[0]*f,m.far[1]*f,q.pts))d=-1;if(d<bd){bd=d;nr=m.nr;}});}
      var pts=simplify(q.pts.map(function(p){return [p[0]/f*mpp,p[1]/f*mpp];}),Math.max(0.08,0.35/pmm/f*mpp*2));if(pts.length>=3&&polyArea(pts)>=1.5)areas.push({id:uid('a'),sec:nr,pts:pts,_c:c.hx,_n:legName(nr)});nr=nr0;});
    c.mks.forEach(function(m){secPos[m.nr]=[m.x*mpp,m.y*mpp];});});
  /* lösa nummer intill en symbol utan adressruta: läs dem som symbolens märkning så att de följer med */
  var looseSkip=[],nLoose=0;try{(function(){var need=R.syms.filter(function(q){return !q.t&&TYPES[q.k]&&TYPES[q.k].a;});if(!need.length)return;var C=[],RX=/^\d{1,4}$|^\d{1,2}[.:,]\d{1,3}$/;
    function inMk(x,y){var r=false;C0.forEach(function(c){c.mks.forEach(function(m){if(Math.hypot(x-m.x,y-m.y)<m.r+0.5*pmm)r=true;});});return r;}
    texts.forEach(function(t){if(!RX.test(t.s)||inMk(t.x,t.y))return;if(R.boxes.some(function(bx){return t.x>=bx.b[0]&&t.x<=bx.b[2]&&t.y>=bx.b[1]&&t.y<=bx.b[3];}))return;var hw=Math.max(t.w,t.h)/2+1,hh=t.h/2+1;C.push({t:t.s,x:t.x,y:t.y,b:[t.x-hw,t.y-hh,t.x+hw,t.y+hh],tx:1});});
    var rng=9*pmm,sm=items.filter(function(it){if(!it.s||it.f||it.sym||it.lab||it.lead||it.box||it.cab||!VC.neu(it.s)||it.s[0]>110)return false;if(Math.max(it.b[2]-it.b[0],it.b[3]-it.b[1])>5*pmm)return false;var cx=(it.b[0]+it.b[2])/2,cy=(it.b[1]+it.b[3])/2;return need.some(function(q){return Math.abs(cx-q.x)<rng+(q.hw||q.w*pmm/2)&&Math.abs(cy-q.y)<rng+(q.hh||q.h*pmm/2);});});
    if(sm.length&&sm.length<4000){sm.sort(function(a,b){return a.b[0]-b.b[0];});var par=sm.map(function(_,k){return k;});function fnd(k){while(par[k]!==k){par[k]=par[par[k]];k=par[k];}return k;}var gx=1.1*pmm,i,j;
      for(i=0;i<sm.length;i++){var A=sm[i].b;for(j=i+1;j<sm.length;j++){var B=sm[j].b;if(B[0]>A[2]+gx)break;if(Math.min(A[3],B[3])-Math.max(A[1],B[1])>-0.3*pmm)par[fnd(i)]=fnd(j);}}
      var G={};sm.forEach(function(it,k){var r=fnd(k),g=G[r]||(G[r]={b:[1e9,1e9,-1e9,-1e9],it:[]});g.it.push(it);g.b[0]=Math.min(g.b[0],it.b[0]);g.b[1]=Math.min(g.b[1],it.b[1]);g.b[2]=Math.max(g.b[2],it.b[2]);g.b[3]=Math.max(g.b[3],it.b[3]);});
      Object.keys(G).forEach(function(r){var g=G[r],hh=(g.b[3]-g.b[1])/pmm,ww=(g.b[2]-g.b[0])/pmm;if(hh<1.1||hh>5||ww>16)return;var segs=[];g.it.forEach(function(it){it.p.forEach(function(q){for(var k=1;k<q.length;k++)segs.push([q[k-1][0],q[k-1][1],q[k][0],q[k][1]]);});});if(segs.length<2)return;var t=readSegs(segs,false).replace(/\s+/g,'');if(!RX.test(t))return;var x=(g.b[0]+g.b[2])/2,y=(g.b[1]+g.b[3])/2;if(inMk(x,y))return;C.push({t:t,x:x,y:y,b:g.b,it:g.it});});}
    var PR=[];need.forEach(function(q){var hw=q.hw||q.w*pmm/2,hh=q.hh||q.h*pmm/2;C.forEach(function(c){var d=Math.hypot(Math.max(Math.abs(c.x-q.x)-hw,0),Math.max(Math.abs(c.y-q.y)-hh,0));if(d<5.5*pmm)PR.push([d,q,c]);});});PR.sort(function(a,b){return a[0]-b[0];});
    PR.forEach(function(pr){var q=pr[1],c=pr[2];if(q.t||c.used)return;c.used=1;q.t=c.t;q.lx=c.x;q.ly=c.y;q.loose=1;nLoose++;if(c.it)c.it.forEach(function(it){it.lab=1;});else looseSkip.push(c.b);});})();}catch(e){}
  var szs=R.syms.filter(function(q){return !q.ex&&q.sz>0;}).map(function(q){return q.sz;}).sort(function(a,b){return a-b;}),mSz=szs.length?szs[Math.floor(szs.length/2)]:0,symK=mSz?Math.max(0.3,Math.min(2,mSz/0.3528)):1;
  R.syms.forEach(function(q){var d={id:uid('d'),type:q.k,x:q.x*mpp,y:q.y*mpp,note:''};if(mSz&&q.sz>0){var dk=q.sz/mSz;if(dk<0.82||dk>1.2)d.k=Math.round(dk*100)/100;}if(q.r)d.rot=q.r;if(q.k==='pil'&&d.rot==null)d.rot=0;
    var t=String(q.t||'').replace(/\s+/g,'');if(t){var m=t.match(/^(\d{1,2})[.,:\/-](\d{1,3})$/);if(m&&TYPES[q.k].a){d.loop=Math.max(1,+m[1]);d.addr=+m[2];}else if(q.loose&&/^\d{1,4}$/.test(t)&&TYPES[q.k].a){d.loop=1;d.addr=+t;d.pl=t;}else d.note='Avläst märkning: '+q.t;}
    if(q.t2&&d.addr>=200&&TYPES[q.k].a===1){var m2=String(q.t2).replace(/\s+/g,'').match(/^(\d{1,2})[.,:\/-](\d{1,3})$/);if(m2&&+m2[2]<200){var sw=q.t;q.t=q.t2;q.t2=sw;d.loop=Math.max(1,+m2[1]);d.addr=+m2[2];sw=q.lx;q.lx=q.l2x;q.l2x=sw;sw=q.ly;q.ly=q.l2y;q.l2y=sw;}}
    if(q.t2){var m3=String(q.t2).replace(/\s+/g,'').match(/^(\d{1,2})[.,:\/-](\d{1,3})$/);if(m3&&d.addr!=null&&TYPES[q.k].ld&&TYPES[q.k].g==='rök'){d.loop2=Math.max(1,+m3[1]);d.addr2=+m3[2];if(q.l2x!=null){d.l2x=q.l2x*mpp-d.x;d.l2y=q.l2y*mpp-d.y;}}else d.note=(d.note?d.note+'. ':'')+'Även märkt '+q.t2;}
    if(d.addr==null&&!d.note&&q.k!=='pil'&&areas.length&&!areas.some(function(a){return inPoly(d.x,d.y,a.pts);})){var far=true,lim=4*pmm*mpp;areas.forEach(function(a){if(far&&edgeDist(d.x,d.y,a.pts)<lim)far=false;});if(far){q.L.forEach(function(it){it.sym=0;});if(q.ir)for(var ii=q.ir[0];ii<=q.ir[1];ii++)items[ii].sym=0;return;}}
    if(!q.ex&&(q.vr||q.s<0.7))d.q=1;if(q.unc){d.q=1;d.note=(d.note?d.note+'. ':'')+(q.gs?'Symbolen gick inte att känna igen, typen är en gissning':'Osäker typ')+'. Kontrollera mot originalet';}
    if(q.lx!=null){d.lx=q.lx*mpp-d.x;d.ly=q.ly*mpp-d.y;}d._q=q;devs.push(d);});
  /* detektor ritad utanför byggnaden med samma adress som en inne i byggnaden är en förklarande not, inte en enhet till */
  (function(){function far(d){if(areas.some(function(a){return inPoly(d.x,d.y,a.pts);}))return false;var lim=4*pmm*mpp,f=true;areas.forEach(function(a){if(f&&edgeDist(d.x,d.y,a.pts)<lim)f=false;});return f;}
    var ins={};devs.forEach(function(d){d._f=areas.length?far(d):false;if(!d._f&&d.addr!=null&&TYPES[d.type].a===1)ins[d.loop+'.'+d.addr]=1;});
    devs=devs.filter(function(d){var q=d._q,drop=d._f&&d.addr!=null&&TYPES[d.type].a===1&&ins[d.loop+'.'+d.addr];delete d._q;delete d._f;if(drop){q.L.forEach(function(it){it.sym=0;});if(q.ir)for(var ii=q.ir[0];ii<=q.ir[1];ii++)items[ii].sym=0;if(q.bx)q.bx.it.forEach(function(it){it.lab=0;});}return !drop;});})();
  /* kabelvägar: blå streck är slinga, lila larmdonsslinga. Streckade linjer fogas ihop */
  var cables=[];[[function(c){return c[2]>215&&c[0]<60&&c[1]<60;},''],[function(c){return c[0]>180&&c[2]>180&&c[1]<80;},'ld']].forEach(function(cc){var segs=[];items.forEach(function(it){if(!it.s||it.f||it.sym||it.lab||!cc[0](it.s))return;it.p.forEach(function(q){if(q.length<2)return;var L=0;for(var k=1;k<q.length;k++)L+=Math.hypot(q[k][0]-q[k-1][0],q[k][1]-q[k-1][1]);if(L>0.3*pmm)segs.push(q.map(function(p){return [p[0],p[1]];}));});it.cab=1;});
    var cur=null,gap=4*pmm;segs.forEach(function(q){if(cur){var e=cur[cur.length-1];if(Math.hypot(q[0][0]-e[0],q[0][1]-e[1])<gap){cur=cur.concat(q);cables[cables.length-1].px=cur;cables[cables.length-1].n++;return;}}cur=q;cables.push({px:cur,kind:cc[1],n:1});});});
  var mkP=[];C0.forEach(function(q){q.mks.forEach(function(m){mkP.push([m.x,m.y,m.r+2*pmm]);});});for(var chg=true;chg;){chg=false;cables.forEach(function(c){if(c.dead)return;var e=[c.px[0],c.px[c.px.length-1]];if(e.some(function(p){return mkP.some(function(m){return Math.hypot(p[0]-m[0],p[1]-m[1])<m[2];});})){c.dead=1;chg=true;e.forEach(function(p){mkP.push([p[0],p[1],5*pmm]);});}});}
  cables=cables.filter(function(c){return !c.dead;});
  cables=cables.map(function(c){var L=0;for(var k=1;k<c.px.length;k++)L+=Math.hypot(c.px[k][0]-c.px[k-1][0],c.px[k][1]-c.px[k-1][1]);if(L<12*pmm)return null;var e0=c.px[0],e1=c.px[c.px.length-1],atM=false;C0.forEach(function(q){q.mks.forEach(function(m){if(Math.hypot(e0[0]-m.x,e0[1]-m.y)<m.r+2*pmm||Math.hypot(e1[0]-m.x,e1[1]-m.y)<m.r+2*pmm)atM=true;});});if(atM)return null;var pts=simplify(c.px.map(function(p){return [p[0]*mpp,p[1]*mpp];}),0.15);var o={id:uid('c'),loop:1,pts:pts};if(c.kind)o.kind=c.kind;return (c.n>=4||pts.length>=3)?o:null;}).filter(function(c){return c&&c.pts.length>1;});
  var skipT=looseSkip.slice();R.boxes.forEach(function(bx){if(bx.used)skipT.push(bx.b);});C0.forEach(function(c){c.mks.forEach(function(m){skipT.push([m.x-m.r,m.y-m.r,m.x+m.r,m.y+m.r]);});});
  var cv=vecUnderlay(items,W,H,pmm,texts,skipT),off=[0,0];
  if(crop&&areas.length){var b=[1e9,1e9,-1e9,-1e9];areas.forEach(function(a){a.pts.forEach(function(p){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1]);});});
    /* väx rutan så att hela byggnaden kommer med, även delar utan sektionsfärg, adressrutor och sektionsnummer utanför */
    try{(function(){var g=2*pmm,GW=Math.ceil(W/g)+1,GH=Math.ceil(H/g)+1,occ=new Uint8Array(GW*GH),big=0.5*Math.max(W,H);function mark(x,y,v){var cx=Math.floor(x/g),cy=Math.floor(y/g);if(cx>=0&&cy>=0&&cx<GW&&cy<GH&&occ[cy*GW+cx]<v)occ[cy*GW+cx]=v;}
      items.forEach(function(it){if(Math.max(it.b[2]-it.b[0],it.b[3]-it.b[1])>big)return;var col=it.s||it.f;if(!col)return;if(it.f&&!it.s&&VC.wht(it.f))return;it.p.forEach(function(q){for(var k=0;k<q.length;k++){mark(q[k][0],q[k][1],1);if(k){var dx=q[k][0]-q[k-1][0],dy=q[k][1]-q[k-1][1],n=Math.min(400,Math.floor(Math.hypot(dx,dy)/g));for(var u=1;u<n;u++)mark(q[k-1][0]+dx*u/n,q[k-1][1]+dy*u/n,1);}}});});
      var st=[],x0=Math.floor(b[0]/mpp/g),y0=Math.floor(b[1]/mpp/g),x1=Math.ceil(b[2]/mpp/g),y1=Math.ceil(b[3]/mpp/g),X,Y;for(Y=Math.max(0,y0);Y<=Math.min(GH-1,y1);Y++)for(X=Math.max(0,x0);X<=Math.min(GW-1,x1);X++){occ[Y*GW+X]=2;st.push(Y*GW+X);}
      var R=2,nb=[x0,y0,x1,y1];while(st.length){var c=st.pop(),cx=c%GW,cy=(c-cx)/GW;if(cx<nb[0])nb[0]=cx;if(cy<nb[1])nb[1]=cy;if(cx>nb[2])nb[2]=cx;if(cy>nb[3])nb[3]=cy;for(var dy=-R;dy<=R;dy++)for(var dx=-R;dx<=R;dx++){var qx=cx+dx,qy=cy+dy;if(qx<0||qy<0||qx>=GW||qy>=GH)continue;var q=qy*GW+qx;if(occ[q]===1){occ[q]=2;st.push(q);}}}
      var gb=[nb[0]*g*mpp,nb[1]*g*mpp,(nb[2]+1)*g*mpp,(nb[3]+1)*g*mpp];if((gb[2]-gb[0])*(gb[3]-gb[1])<0.8*W*mpp*H*mpp)b=[Math.min(b[0],gb[0]),Math.min(b[1],gb[1]),Math.max(b[2],gb[2]),Math.max(b[3],gb[3])];})();}catch(e){}
    var mg=8*pmm*mpp,px=Math.max(0,Math.floor((b[0]-mg)/mpp)),py=Math.max(0,Math.floor((b[1]-mg)/mpp)),qx=Math.min(W,Math.ceil((b[2]+mg)/mpp)),qy=Math.min(H,Math.ceil((b[3]+mg)/mpp)),c2=document.createElement('canvas');c2.width=qx-px;c2.height=qy-py;c2.getContext('2d').drawImage(cv,px,py,qx-px,qy-py,0,0,qx-px,qy-py);cv=c2;off=[px*mpp,py*mpp];var x1=(qx-px)*mpp,y1=(qy-py)*mpp;
    areas.forEach(function(a){a.pts.forEach(function(p){p[0]-=off[0];p[1]-=off[1];});});cables.forEach(function(a){a.pts.forEach(function(p){p[0]-=off[0];p[1]-=off[1];});});devs.forEach(function(d){d.x-=off[0];d.y-=off[1];});devs=devs.filter(function(d){return d.x>=0&&d.y>=0&&d.x<=x1&&d.y<=y1;});
    Object.keys(secPos).forEach(function(n){secPos[n][0]-=off[0];secPos[n][1]-=off[1];if(secPos[n][0]<0||secPos[n][1]<0||secPos[n][0]>x1||secPos[n][1]>y1)delete secPos[n];});}
  return {cv:cv,areas:areas,devs:devs,boxes:R.boxes.length,secPos:secPos,off:off,cables:cables,freeBox:R.boxes.filter(function(q){return !q.used&&/\d\d[.,]\d\d/.test(q.t);}).map(function(q){return {x:(q.b[0]+q.b[2])/2*mpp-off[0],y:(q.b[1]+q.b[3])/2*mpp-off[1],t:q.t};}),symK:Math.round(symK*100)/100,nRes:R.nRes||0,nFree:R.nFree||0,nLoose:nLoose};}

/* rader av streckad text inom ett område: [{y,cap,cols:[{x,t}]}] */
function vecLines(items,x0,y0,x1,y1,maxL){maxL=maxL||1e9;var segs=[];items.forEach(function(it){if(!it.s||it.f||!VC.neu(it.s)||it.s[0]>110)return;if(it.b[0]<x0||it.b[2]>x1||it.b[1]<y0||it.b[3]>y1)return;it.p.forEach(function(q){for(var k=1;k<q.length;k++)if(Math.hypot(q[k][0]-q[k-1][0],q[k][1]-q[k-1][1])<=maxL)segs.push([q[k-1][0],q[k-1][1],q[k][0],q[k][1]]);});});
  if(!segs.length)return [];segs.sort(function(a,b){return Math.min(a[1],a[3])-Math.min(b[1],b[3]);});var L=[];
  segs.forEach(function(q){var t=Math.min(q[1],q[3]),u=Math.max(q[1],q[3]),l=L[L.length-1];if(l&&t<=l.y1+0.5){l.y1=Math.max(l.y1,u);l.s.push(q);}else L.push({y0:t,y1:u,s:[q]});});
  for(var i=L.length-1;i>0;i--){var a=L[i-1],b=L[i],hb=b.y1-b.y0,ha=a.y1-a.y0;if(ha<hb*0.45&&b.y0-a.y1<hb*0.4){b.y0=a.y0;b.s=b.s.concat(a.s);L.splice(i-1,1);}}
  return L.filter(function(l){return l.y1-l.y0>2&&l.s.length>2;}).map(function(l){var cx=[],t=readSegs(l.s,false,cx).split('\t');return {y:(l.y0+l.y1)/2,cap:l.y1-l.y0,cols:t.map(function(q,i){return {x:cx[i]||0,t:q.trim()};}).filter(function(q){return q.t;})};});}
/* namnrutan: anläggning, ort, nummer, upprättad och reviderad */
function vecTitle(items,W,H){var xr=0.76*W;items.forEach(function(it){if(it.f&&VC.red(it.f)&&it.b[1]>0.9*H&&it.b[2]-it.b[0]>0.1*W&&it.b[0]>0.6*W)xr=Math.min(Math.max(xr,it.b[0]),it.b[0]);});
  var L=vecLines(items,0.45*W,0.885*H,xr-1,0.988*H,0.02*W),o={},big=[];
  L.forEach(function(l){var t=l.cols.map(function(q){return q.t;}).join(' ').replace(/\?/g,'').trim(),m;if(!t)return;
    if((m=t.match(/^UPPR.TTAD\s+(?:AV\s+)?(.*?)\s*(\d{4}-\d\d-\d\d)?$/))){o.by=(m[1]||'').trim();o.date=m[2]||'';}
    else if((m=t.match(/^REVIDERAD\s+(?:AV\s+)?(.*)$/)))o.rev=m[1].trim();
    else big.push({t:t,cap:l.cap});});
  var mc=big.reduce(function(a,q){return Math.max(a,q.cap);},0);big=big.filter(function(q){return q.cap>mc*0.7;});
  if(big[0])o.client=big[0].t;if(big.length>=3){o.ort=big[1].t;o.anl=big[2].t;}else if(big[1])o.anl=big[1].t;return o;}
/* sektionsförteckningen: nummer och omfattning ur tabellen under den breda röda rubrikraden */
function vecSecTable(items,W,H,pmm){var hd=null;items.forEach(function(it){if(!it.f||!VC.red(it.f))return;var w=(it.b[2]-it.b[0])/pmm,hh=(it.b[3]-it.b[1])/pmm;if(w>120&&hh>4&&hh<16&&it.b[1]<0.5*H&&(!hd||w>(hd[2]-hd[0])/pmm))hd=it.b;});
  if(!hd)return {};var L=vecLines(items,hd[0],hd[3],hd[2],0.86*H,6*pmm),out={},cur=null,nx=null;
  L.forEach(function(l){var c=l.cols;if(!c.length)return;var n=/^\d{1,3}$/.test(c[0].t)&&c[0].x<hd[0]+30*pmm?+c[0].t:0;
    if(n&&c[1]){cur=n;nx=c[1].x;out[n]=c[1].t;}else if(n){cur=n;nx=null;out[n]='';}
    else if(cur){var q=c[0];if(nx==null&&q.x<hd[0]+0.45*(hd[2]-hd[0])){nx=q.x;out[cur]=q.t;}else if(nx!=null&&Math.abs(q.x-nx)<4*pmm)out[cur]=(out[cur]+' '+q.t).trim();}});
  Object.keys(out).forEach(function(k){out[k]=out[k].replace(/\?/g,'').replace(/\s+/g,' ').trim().slice(0,90);if(!out[k])delete out[k];});return out;}
/* bladnamn ur banderollens text */
function vecSheetName(texts,W,H){var L=texts.filter(function(t){return t.y>0.9*H&&t.x0>0.74*W&&t.x0<0.955*W&&t.s;}).sort(function(a,b){return a.x0-b.x0;});return L.map(function(t){return t.s;}).join(' ').replace(/\s+/g,' ').trim().slice(0,40);}
/* funktionsbeskrivningen: riktig text i kolumner */
function vecFunc(texts,W,H){var find=function(re){for(var i=0;i<texts.length;i++)if(re.test(texts[i].s))return texts[i];return null;},hL=find(/^LARMLAGRING/i),hF=find(/^FUNKTIONER SOM AKTIVERAS/i),cB=find(/^LARMSIGNALER/i),cC=find(/^.TERST.LLNING/i);
  if(!hF||!cB)return null;var out={over:[],rows:[]},hh=cB.h||10,T=texts.filter(function(t){return t.y0<0.9*H;});
  if(hL){var O=T.filter(function(t){return t.y0>hL.y0+hh*0.5&&t.y0<hF.y0-hh*0.5;}).sort(function(a,b){return a.y0-b.y0||a.x0-b.x0;}),ln=[];O.forEach(function(t){var l=ln[ln.length-1];if(l&&Math.abs(l.y-t.y0)<hh*0.6)l.it.push(t);else ln.push({y:t.y0,it:[t]});});
    ln.forEach(function(l){l.it.sort(function(a,b){return a.x0-b.x0;});var a=l.it[0].s,b=l.it.slice(1).map(function(q){return q.s;}).join(' ');var m=!b&&a.match(/^(.*?:)\s*(.+)$/);if(m){a=m[1];b=m[2];}else if(!b&&a.length>38){b=a;a='ÖVRIGT:';}out.over.push([a,b]);});}
  var yTop=Math.max(cB.y0,hF.y0)+hh*0.6,xB=cB.x0-hh*0.6,xC=cC?cC.x0-hh*2.5:1e9,B=[],A=[],C=[];T.forEach(function(t){if(t.y0<=yTop)return;if(t.x0>=xC)C.push(t);else if(t.x0>=xB)B.push(t);else A.push(t);});
  B.sort(function(a,b){return a.y0-b.y0||a.x0-b.x0;});var rows=[];B.forEach(function(t){var r=rows[rows.length-1];if(r&&t.y0-r.y1<hh*1.9){r.t+=' '+t.s;r.y1=t.y0;}else rows.push({y0:t.y0,y1:t.y0,t:t.s,a:'',c:''});});
  if(!rows.length)return out.over.length?out:null;
  function near(t){var bm=null,bd=1e9;rows.forEach(function(r){var d=Math.abs((r.y0+r.y1)/2-t.y0);if(d<bd){bd=d;bm=r;}});return bd<hh*3?bm:null;}
  C.forEach(function(t){var r=near(t);if(r)r.c=(r.c+' '+t.s).trim();});
  A.sort(function(a,b){return a.y0-b.y0;}).forEach(function(t){if(t.y0<rows[0].y0-hh*0.8)return;var r=null;rows.forEach(function(q){if(t.y0>=q.y0-hh*0.8)r=q;});if(r)r.a=(r.a+' '+t.s).trim();});
  var la='';rows.forEach(function(r){if(r.a)la=r.a;out.rows.push([(r.a||la).replace(/\s+/g,' '),r.t.replace(/\s+/g,' ').trim(),/MANU/i.test(r.c)?'MANUELLT':/AUTO/i.test(r.c)?'AUTOMATISK':'']);});return out;}

/* exakt blockmatchning: mallens symboler ligger som obrutna punktföljder i PDF:en */
var VX=null;function vecSeq(){if(VX)return VX;VX=[];Object.keys(SYM).forEach(function(k){if(!TYPES[k])return;var V=[];SYM[k].d.forEach(function(d){for(var i=0;i<d.p.length;i+=2)V.push([d.p[i],d.p[i+1]]);});if(V.length<4)return;var m=1,bd=0;for(var i=1;i<V.length;i++){var dd=Math.hypot(V[i][0]-V[0][0],V[i][1]-V[0][1]);if(dd>bd){bd=dd;m=i;}}VX.push({k:k,V:V,m:m,d:bd,sz:Math.max(SYM[k].w,SYM[k].h)});});VX.sort(function(a,b){return b.V.length-a.V.length;});return VX;}
function vecExact(items,pmm){var X=[],Y=[],IT=[],ST=[],i,j;items.forEach(function(it,ii){it.p.forEach(function(q){ST.push(X.length);q.forEach(function(p){X.push(p[0]);Y.push(p[1]);IT.push(ii);});});});
  var T=vecSeq(),N=X.length,out=[],used=0;
  for(var si=0;si<ST.length;si++){var s0=ST[si];if(s0<used)continue;var it0=items[IT[s0]];if(!((it0.f&&(VC.wht(it0.f)||VC.red(it0.f)))||(it0.s&&VC.red(it0.s))))continue;
    for(var ti=0;ti<T.length;ti++){var t=T[ti],n=t.V.length;if(s0+n>N)continue;var ax=X[s0],ay=Y[s0],dx=X[s0+t.m]-ax,dy=Y[s0+t.m]-ay,len=Math.hypot(dx,dy),sc=len/t.d,mm=sc*t.sz/pmm;if(!(mm>2.5&&mm<22))continue;
      var vx=t.V[t.m][0]-t.V[0][0],vy=t.V[t.m][1]-t.V[0][1],zr=(dx*vx+dy*vy)/(t.d*t.d),zi=(dy*vx-dx*vy)/(t.d*t.d),tol=Math.max(0.7,0.035*sc*t.sz),ok=true;
      for(j=1;j<n;j++){var ux=t.V[j][0]-t.V[0][0],uy=t.V[j][1]-t.V[0][1];if(Math.abs(ax+zr*ux-zi*uy-X[s0+j])>tol||Math.abs(ay+zi*ux+zr*uy-Y[s0+j])>tol){ok=false;break;}}
      if(!ok)continue;var red=false;for(j=IT[s0];j<=IT[s0+n-1];j++){var q=items[j];if((q.s&&VC.red(q.s))||(q.f&&VC.red(q.f)))red=true;}if(!red)continue;
      var cx=ax-zr*t.V[0][0]+zi*t.V[0][1],cy=ay-zi*t.V[0][0]-zr*t.V[0][1],deg=Math.atan2(zi,zr)*180/Math.PI,rot=((-deg)%360+360)%360;[0,90,180,270,360].forEach(function(a){if(Math.abs(rot-a)<2.5)rot=a%360;});
      for(j=IT[s0];j<=IT[s0+n-1];j++)items[j].sym=1;out.push({k:t.k,r:Math.round(rot),s:1,x:cx,y:cy,sz:sc/pmm,L:[],ir:[IT[s0],IT[s0+n-1]],ex:1,hw:sc*SYM[t.k].w/2,hh:sc*SYM[t.k].h/2});used=s0+n;break;}}
  return out;}

/* lär symbolerna ur ritningens egen symbolförklaring på försättsbladet */
var LT=[],LTN=[];
var LKEY=[[/SOCKELSIR.N.*(LARM|BLIXT|OPTISK)/,'sld'],[/SOCKELSIR/,'srd'],[/KAPSLAD/,'kvd'],[/V.RMEDETEKTOR/,'vd'],[/R.KDETEKTOR|R.KDET/,'rd'],[/BRANDKNAPP|LARMKNAPP/,'knapp'],[/LARMS.NDARE/,'ls'],[/KOMBI/,'kombi'],[/BLIXT/,'blixt'],[/ANGREPP/,'pil'],[/LARMDON|SIR.N|KLOCKA/,'larmdon'],[/CENTRAL/,'central'],[/ADRESSMODUL|ADRESSENHET|I\/O/,'io'],[/SLUTMOTST/,'slut'],[/KOPPLINGSDOSA/,'dosa'],[/NYCKEL/,'nyckel'],[/ST.NGNINGSKNAPP/,'stang'],[/MAGNET/,'magnet']];
function vecLearn(items,W,H,pmm,tx){var out=[],names=[],red=items.filter(function(it){var mx=Math.max(it.b[2]-it.b[0],it.b[3]-it.b[1])/pmm;return ((it.s&&VC.red(it.s))||(it.f&&VC.red(it.f)))&&mx<=17;});if(red.length>9000)return 0;red.sort(function(a,b){return a.b[0]-b.b[0];});tx=tx||[];
  var par=red.map(function(_,k){return k;});function fnd(k){while(par[k]!==k){par[k]=par[par[k]];k=par[k];}return k;}var e=0.8*pmm,i,j;
  for(i=0;i<red.length;i++){var A=red[i].b;for(j=i+1;j<red.length;j++){var B=red[j].b;if(B[0]>A[0]+17*pmm+e)break;if(B[0]<=A[2]+e&&B[2]>=A[0]-e&&B[1]<=A[3]+e&&B[3]>=A[1]-e)par[fnd(i)]=fnd(j);}}
  var G={};red.forEach(function(it,k){var r=fnd(k);(G[r]=G[r]||[]).push(it);});
  Object.keys(G).forEach(function(r){var L=G[r],b=[1e9,1e9,-1e9,-1e9];L.forEach(function(it){b[0]=Math.min(b[0],it.b[0]);b[1]=Math.min(b[1],it.b[1]);b[2]=Math.max(b[2],it.b[2]);b[3]=Math.max(b[3],it.b[3]);});var w=(b[2]-b[0])/pmm,hh=(b[3]-b[1])/pmm;if(Math.max(w,hh)<2.4||Math.max(w,hh)>17||L.length<2)return;
    var ln=vecLines(items,b[2]+1.5*pmm,b[1]-2*pmm,b[2]+80*pmm,b[3]+2*pmm,6*pmm),cy=(b[1]+b[3])/2,best=null;ln.forEach(function(l){if(!best||Math.abs(l.y-cy)<Math.abs(best.y-cy))best=l;});
    var txt=best?best.cols.map(function(c){return c.t;}).join(' ').replace(/\?/g,'').toUpperCase():'',k=null;
    if(!/[A-ZÅÄÖ]{4}/.test(txt)){var tt=tx.filter(function(t){return t.x0>=b[2]&&t.x0<=b[2]+45*pmm&&Math.abs(t.y0-t.h*0.35-cy)<Math.max(2*pmm,(b[3]-b[1])*0.6);}).sort(function(a,c){return a.x0-c.x0;});txt=tt.map(function(t){return t.s;}).join(' ').toUpperCase();}
    if(!/[A-ZÅÄÖ]{4}/.test(txt)||/\d{2}[.,]\d{2}/.test(txt))return;for(i=0;i<LKEY.length;i++)if(LKEY[i][0].test(txt)){k=LKEY[i][1];break;}names.push(txt+(k?'':' (okänd)'));if(!k||!SYM[k])return;
    items.forEach(function(it){if(it.s&&!it.f&&VC.neu(it.s)&&it.s[0]<110&&it.b[0]>=b[0]-1&&it.b[1]>=b[1]-1&&it.b[2]<=b[2]+1&&it.b[3]<=b[3]+1)L.push(it);});
    var S=[];L.forEach(function(it){it.p.forEach(function(q){S.push({p:q,f:!!it.f});});});var ar=(w/hh)/(SYM[k].w/SYM[k].h),same=ar>0.8&&ar<1.25;
    var mb=vecBits(S,24),old=0;vecTpl().forEach(function(t){if(t.k===k)old=Math.max(old,vecIoU(mb,t.m));});out.push({k:k,r:0,m:mb,w:same?SYM[k].w:w/0.3528,h:same?SYM[k].h:hh/0.3528,learn:1,std:old>=0.7});});
  if(out.length<3)return 0;LT=LT.concat(out);LTN=LTN.concat(names);return out.length;}
