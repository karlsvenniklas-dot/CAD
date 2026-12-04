(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var TYPES={
 rd:{n:'Optisk rökdetektor',g:'rök',a:1},srd:{n:'Sockelsirén-RD',g:'rök',a:1,ld:1},sld:{n:'Sockelsirén/larmdon-RD',g:'rök',a:1,ld:1},
 vd:{n:'Värmedetektor',g:'värme',a:1},kvd:{n:'Kapslad värmedetektor',g:'värme',a:1},
 knapp:{n:'Brandknapp/bibrandskåp',g:'knapp',a:2},larmdon:{n:'Larmdon',g:'larmdon',a:2,ld:1},kombi:{n:'Kombi blixt/sirén',g:'larmdon',a:2,ld:1},blixt:{n:'Blixtljus',g:'larmdon',a:2},
 io:{n:'Adressmodul',g:'övrigt',a:2},central:{n:'Brandlarmscentral',g:'övrigt'},ls:{n:'Larmsändare',g:'övrigt'},pil:{n:'Angreppsväg',g:'övrigt'},
 slut:{n:'Slutmotstånd',g:'övrigt'},sakring:{n:'Nätsäkring',g:'övrigt'},dosa:{n:'Kopplingsdosa',g:'övrigt'},nyckel:{n:'Nyckelskåp',g:'övrigt'},stang:{n:'Stängningsknapp port',g:'övrigt'},magnet:{n:'Branddörrmagnet',g:'övrigt'}};
var ORDER=['central','knapp','ls','rd','srd','sld','vd','kvd','pil','blixt','larmdon','slut','sakring','io','kombi','dosa','nyckel','stang','magnet'];
var COMMON=['rd','vd','kvd','knapp','larmdon','kombi','blixt','pil'];
var PALETTE=['#b9ff00','#ffff66','#ff80e0','#d9a066','#9fd0ff','#c8c8c8','#ffb347','#7fe3d0','#f4a6a6','#c5b3ff'];
var TAB6315=[[1,1600],[2,1400],[3,1200],[4,1100],[5,1000],[6,900],[7,850],[8,750],[9,700],[10,650],[12,600],[14,550],[16,500],[18,450],[20,400],[25,300],[30,200]];
var COL={r:'#ff0000',k:'#333333',w:'#fafafa'};
var P, view={s:40,tx:0,ty:0}, tool='select', placeType='rd', sel=null, draft=null, hover=null, tab='prop', undo=[], redo=[], img=null, palAll=false, measure=null;
var cv=$('cv'), ctx=cv.getContext('2d'), DPR=1;

/* ---------- geometri ---------- */
function polyArea(p){var a=0;for(var i=0;i<p.length;i++){var q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1];}return Math.abs(a)/2;}
function centroid(p){var x=0,y=0,a=0;for(var i=0;i<p.length;i++){var q=p[(i+1)%p.length],c=p[i][0]*q[1]-q[0]*p[i][1];a+=c;x+=(p[i][0]+q[0])*c;y+=(p[i][1]+q[1])*c;}if(Math.abs(a)<1e-9)return p[0];return [x/(3*a),y/(3*a)];}
function inPoly(x,y,p){var c=false;for(var i=0,j=p.length-1;i<p.length;j=i++){if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;}return c;}
function segDist(x,y,a,b){var dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/l)):0;return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);}
function edgeDist(x,y,p){var d=1e9;for(var i=0;i<p.length;i++)d=Math.min(d,segDist(x,y,p[i],p[(i+1)%p.length]));return d;}
function lineLen(p){var l=0;for(var i=1;i<p.length;i++)l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return l;}
function bbox(p){var a=[1e9,1e9,-1e9,-1e9];p.forEach(function(q){a[0]=Math.min(a[0],q[0]);a[1]=Math.min(a[1],q[1]);a[2]=Math.max(a[2],q[0]);a[3]=Math.max(a[3],q[1]);});return a;}
function areaOf(d){for(var i=0;i<P.areas.length;i++)if(inPoly(d.x,d.y,P.areas[i].pts))return P.areas[i];return null;}
function secOf(d){var a=areaOf(d);return a?a.sec:null;}
var testing=false;
function now(){try{return new Date().toLocaleString('sv-SE');}catch(e){return new Date().toISOString().replace('T',' ');}}
function setTest(d,r){if(!r)delete d.test;else d.test={r:r,t:now(),n:(d.test&&d.test.n)||''};}
function testable(d){return TYPES[d.type].a||d.type==='central'||d.type==='ls'||d.type==='magnet'||d.type==='stang';}
var mode='srv',svc=false;try{svc=localStorage.getItem('blcad.svc')==='1';}catch(e){}
function oriSet(){return P.ori||(P.ori={det:true,knapp:true,ld:false,styr:false});}
function visDev(d,ori){if(!ori)return true;var t=d.type,o=oriSet(),g=TYPES[t].g;if(t==='central'||t==='pil'||t==='nyckel')return true;if(g==='rök'||g==='värme')return o.det;if(t==='knapp')return o.knapp;if(g==='larmdon')return o.ld;return o.styr;}
function symM(){return 0.0003528*P.scaleN;}             /* meter per punkt i mallen */
function fmt(n,d){return n.toFixed(d==null?1:d).replace('.',',');}
function r7(){return P.rules==='7';}
function RN(){return r7()?'SBF 110:7':'SBF 110:8';}
var REF7={'6.2.2.3':'6.2.2.2','6.3.1.1':'6.3.1','6.3.1.5':'6.3.5','6.3.1.6':'6.3.6','6.3.1.7':'6.3.7','6.3.1.9':'6.3.9','6.5.2.5':'6.5.2.4'};
function refT(r){if(!r7())return r;return String(r).replace(/\d+(\.\d+){2,3}/g,function(m){return REF7[m]||m;});}
function refS(r){return (/^[0-9]/.test(r)?RN()+' avsnitt ':'')+refT(r);}
function chkL(){return r7()?CHK7:CHK;}
function sysConv(){return P.sysMode==='conv';}
function isConv(d){return (sysConv()||P.ldMode==='conv')&&(d.type==='larmdon'||d.type==='kombi'||d.type==='blixt');}
function hasAddr(t){return !!TYPES[t].a&&!(sysConv()&&t==='io');}
function grp(d){if(isConv(d))return 3;if(sysConv())return hasAddr(d.type)?1:0;return TYPES[d.type].a||0;}
function LW(n){return sysConv()?(n?'Sektionsledning':'sektionsledning'):(n?'Slinga':'slinga');}
function AW(){return sysConv()?'Nummer':'Adress';}
function secIn(d,areas){for(var i=0;i<areas.length;i++)if(inPoly(d.x,d.y,areas[i].pts))return areas[i].sec;return null;}
function newAddr(d,areas){if(!hasAddr(d.type)){delete d.addr;delete d.loop;return;}if(sysConv()&&grp(d)===1)d.loop=secIn(d,areas||P.areas)||d.loop||1;else d.loop=d.loop||1;d.addr=null;d.addr=nextAddr(d.type,d.loop);}
function setSys(v){P.sysMode=v;P.ldMode=v==='conv'?'conv':'loop';var PL=allPlans();P.cables=[];P.plans.forEach(function(q){q.cables=[];});
  PL.forEach(function(pl){pl.devices.forEach(function(d){delete d.addr;if(v!=='conv'||TYPES[d.type].g==='larmdon')d.loop=1;});});
  PL.forEach(function(pl){pl.devices.slice().sort(function(a,b){var sa=secIn(a,pl.areas)||999,sb=secIn(b,pl.areas)||999;return sa-sb||(Math.round(a.y)-Math.round(b.y))||a.x-b.x;}).forEach(function(d){newAddr(d,pl.areas);});});
  sel=null;commit();toast(v==='conv'?'Konventionellt system. Varje sektion har egen ledning med ändmotstånd. Skapa kabelväg på nytt.':'Adresserbart system. Alla enheter ligger på slinga 1. Skapa kabelväg på nytt.');}   /* 1 detektorer, 2 övriga adresser, 3 konventionella larmdon */
function addr2Str(d){if(d.addr2==null||sysConv())return '';return String(d.loop2||d.loop||1).padStart(2,'0')+'.'+String(d.addr2).padStart(3,'0');}
function addrStr(d){if(d.addr==null)return '';if(P.adrFmt==='n'&&!sysConv())return ((d.loop||1)>1?(d.loop)+'.':'')+String(d.addr);return isConv(d)?'L'+(d.loop||1)+'.'+String(d.addr).padStart(2,'0'):sysConv()?(d.loop||1)+'/'+d.addr:String(d.loop||1).padStart(2,'0')+'.'+String(d.addr).padStart(3,'0');}
function uid(p){return p+Math.random().toString(36).slice(2,8);}
function secMeta(n){n=String(n);if(!P.sections[n])P.sections[n]={name:'Sektion '+n,color:PALETTE[(n-1)%PALETTE.length]||'#cccccc',rooms:0};return P.sections[n];}
function secNrs(){var s={};P.areas.forEach(function(a){s[a.sec]=1;});return Object.keys(s).map(Number).sort(function(a,b){return a-b;});}
function secRooms(n){var m=secMeta(n);return m.rooms>0?m.rooms:P.areas.filter(function(a){return a.sec===n;}).length;}
function maxSecArea(rooms){for(var i=0;i<TAB6315.length;i++)if(rooms<=TAB6315[i][0])return TAB6315[i][1];return 0;}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

/* ---------- projekt, ångra, lagring ---------- */
function blank(){return {v:1,name:'Nytt projekt',client:'',sheet:'PLAN 1',by:'',scaleN:100,calibrated:false,underlay:null,sections:{},areas:[],devices:[],cables:[],pid:'p1',plans:[],order:['p1']};}
var PLAN_KEYS=['sheet','scaleN','calibrated','underlay','areas','devices','cables','db','kind','roads','texts','north','showUL','secPos','dims','clouds','symK','freeBox','clips'],IMG={},UL={},sheetView='plan',pv=null;
function stash(){var o={pid:P.pid};PLAN_KEYS.forEach(function(k){o[k]=P[k];});return o;}
function activate(pid){if(pid===P.pid)return;for(var i=0;i<P.plans.length;i++)if(P.plans[i].pid===pid){var nw=P.plans[i];P.plans[i]=stash();P.pid=nw.pid;PLAN_KEYS.forEach(function(k){P[k]=nw[k];});img=IMG[P.pid]||null;return;}}
function allPlans(){var m={};m[P.pid]=stash();P.plans.forEach(function(q){m[q.pid]=q;});return P.order.map(function(id){return m[id];}).filter(Boolean);}
function nrMap(){var m={},n=0;allPlans().forEach(function(pl){m[pl.pid]=pl.kind==='situ'?0:++n;});return m;}
function bladName(pl,m){return pl.kind==='situ'?'Situationsplan':'Blad '+m[pl.pid]+': '+(pl.sheet||'Plan');}
function allDevs(){var a=P.devices.slice();P.plans.forEach(function(q){a=a.concat(q.devices);});return a;}
function secInfo(){var info={},NM=nrMap();allPlans().forEach(function(pl){if(pl.kind==='situ')return;var i=NM[pl.pid]-1;pl.areas.forEach(function(a){var q=info[a.sec]=info[a.sec]||{A:0,rooms:0,addr:[],blad:[],plans:[]};q.A+=polyArea(a.pts);q.rooms++;if(q.blad.indexOf(i+1)<0){q.blad.push(i+1);q.plans.push(pl.sheet||('PLAN '+(i+1)));}});
    pl.devices.forEach(function(d){if(d.addr==null)return;for(var j=0;j<pl.areas.length;j++)if(inPoly(d.x,d.y,pl.areas[j].pts)){info[pl.areas[j].sec].addr.push(addrStr(d));if(addr2Str(d))info[pl.areas[j].sec].addr.push(addr2Str(d));break;}});});return info;}
function funcSet(){return P.func||(P.func={over:[['BRANDLARM ÖVERFÖRS TILL:',''],['FELSIGNAL ÖVERFÖRS TILL:','']],rows:[['ALLA BRANDLARM I BYGGNADEN.','LARMDON, LJUDER OCH BLINKAR.','AUTOMATISK']]});}
function styrSet(){if(!P.styr){P.styr=[];var AD=allDevs(),id=0,add=function(n){P.styr.push({id:'s'+(++id),n:n,secs:null,r:'AUTOMATISK'});};
    if(AD.some(function(d){return TYPES[d.type].g==='larmdon';}))add('LARMDON LJUDER OCH BLINKAR');
    if(AD.some(function(d){return d.type==='ls';}))add('LARM ÖVERFÖRS VIA LARMSÄNDARE');
    if(AD.some(function(d){return d.type==='magnet';}))add('DÖRRAR PÅ MAGNET STÄNGER');
    AD.forEach(function(d){if(d.type==='io'&&String(d.note||'').trim())add(String(d.note).trim().toUpperCase());});}
  return P.styr;}
function allSecs(){var o={};allPlans().forEach(function(pl){pl.areas.forEach(function(a){o[a.sec]=1;});});return Object.keys(o).map(Number).sort(function(a,b){return a-b;});}
function styrFill(){var S=styrSet().filter(function(q){return String(q.n).trim();}),all=allSecs();if(!S.length){toast('Lägg först till minst en styrning i matrisen.');return;}
  funcSet().rows=S.map(function(q){var se=(q.secs||[]).filter(function(n){return all.indexOf(n)>=0;}).sort(function(a,b){return a-b;});return [(!q.secs||!se.length||se.length===all.length)?'ALLA BRANDLARM I BYGGNADEN.':'BRANDLARM I SEKTION '+se.join(', ')+'.',String(q.n).toUpperCase(),q.r||''];});
  commit();toast('Funktionsbeskrivningen är ifylld med '+S.length+' rader från styrmatrisen.');}
var LOGO=null;function loadLogo(){LOGO=null;if(P.logo){var im=new Image();im.onload=function(){LOGO=im;if(sheetView!=='plan')refresh();};im.src=P.logo;}}
function coverSet(){var c=P.cover||(P.cover={title:'',notes:''});c.sym=c.sym||{};return c;}
function symName(k){var c=P.cover;return (c&&c.sym&&c.sym[k])||TYPES[k].n;}
function usedTypes(){var u={};allDevs().forEach(function(d){u[d.type]=1;});return u;}
function snap(){var keep={};keep[P.pid]=P.underlay;P.underlay=null;P.plans.forEach(function(q){keep[q.pid]=q.underlay;q.underlay=null;});var s=JSON.stringify(P);P.underlay=keep[P.pid];P.plans.forEach(function(q){q.underlay=keep[q.pid];});Object.keys(keep).forEach(function(k){if(keep[k])UL[k]=keep[k];});return s;}
function commit(){undo.push(lastSnap);if(undo.length>80)undo.shift();redo=[];lastSnap=snap();save();refresh();}
var lastSnap='';
function restore(s){P=JSON.parse(s);if(!!P.logo!==!!LOGO)loadLogo();P.underlay=UL[P.pid]||null;P.plans.forEach(function(q){q.underlay=UL[q.pid]||null;});img=IMG[P.pid]||null;lastSnap=s;sel=null;save();refresh();}
function save(){try{localStorage.setItem('blcad.v1',JSON.stringify(P));}catch(e){try{localStorage.setItem('blcad.v1',snap());}catch(e2){}}if(typeof localSave==='function')localSave();}
function loadImg(pid,src,cb){var im=new Image();im.onload=function(){IMG[pid]=im;if(P.pid===pid){img=im;draw();}if(cb)cb();};im.onerror=function(){toast('Ett underlag kunde inte läsas in.');};im.src=src;}
function loadProject(p,keepView){P=p;ORIG={};cmpOn=false;P.sections=P.sections||{};P.areas=P.areas||[];P.devices=P.devices||[];P.cables=P.cables||[];if(!P.pid){P.pid='p1';P.plans=[];P.order=['p1'];}P.plans=P.plans||[];
  undo=[];redo=[];IMG={};UL={};img=null;sel=null;draft=null;sheetView='plan';lastSnap=snap();
  loadLogo();if(typeof loadSig==='function')loadSig();allPlans().forEach(function(pl){if(pl.underlay&&pl.underlay.src)loadImg(pl.pid,pl.underlay.src,pl.pid===P.pid&&!keepView?fit:null);});
  $('pname').value=P.name;if(!keepView)fit();save();refresh();}
function dbReq(){var bg=parseFloat(P.rep&&P.rep.bg);return Math.max(65,bg>0?bg+10:65);}
function addPlan(situ){var cur=stash();P.plans.push(cur);var id=uid('p');P.pid=id;P.order.push(id);P.sheet='PLAN '+P.order.length;P.scaleN=cur.scaleN;P.calibrated=false;P.underlay=null;P.areas=[];P.devices=[];P.cables=[];P.db=[];P.kind=situ===true?'situ':'';P.roads=[];P.texts=[];P.north=cur.north||0;P.showUL=false;P.secPos={};if(situ===true){P.sheet='SITUATIONSPLAN';P.scaleN=500;P.order.pop();P.order.unshift(id);}img=null;sel=null;sheetView='plan';commit();fit();toast(situ===true?'Situationsplan skapad. Rita byggnaden med Yta, vägar med Väg och sätt ut centralen med Symbol.':'Nytt blad skapat. Lägg in underlaget under Projekt.');}
function delPlan(pid){if(P.order.length<2){toast('Det måste finnas minst ett planblad.');return;}if(pid===P.pid)activate(P.order.filter(function(q){return q!==pid;})[0]);P.plans=P.plans.filter(function(q){return q.pid!==pid;});P.order=P.order.filter(function(q){return q!==pid;});sel=null;commit();fit();}
function movePlan(pid,dir){var i=P.order.indexOf(pid),j=i+dir;if(j<0||j>=P.order.length)return;P.order.splice(i,1);P.order.splice(j,0,pid);commit();}
function showSheet(v,pid){PZ.k=1;PZ.x=0;PZ.y=0;sheetView=v;sel=null;draft=null;if(v==='plan'&&pid){activate(pid);fit();}refresh();}
function toast(t){var e=$('toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(function(){e.style.display='none';},3200);}
function ask(title,note,val,cb){$('dlgT').textContent=title;$('dlgN').textContent=note||'';$('dlgI').value=val||'';$('dlg').classList.add('open');setTimeout(function(){$('dlgI').focus();$('dlgI').select();},30);ask.cb=cb;}
$('dlgf').addEventListener('submit',function(e){e.preventDefault();$('dlg').classList.remove('open');if(ask.cb)ask.cb($('dlgI').value);});
$('dlgC').addEventListener('click',function(){$('dlg').classList.remove('open');});

/* ---------- vy ---------- */
function W2S(x,y){return [x*view.s+view.tx,y*view.s+view.ty];}
function S2W(x,y){return [(x-view.tx)/view.s,(y-view.ty)/view.s];}
function extent(){var b=[1e9,1e9,-1e9,-1e9],add=function(x,y){b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);};
  if(P.underlay){add(0,0);add(P.underlay.w*P.underlay.mpp,P.underlay.h*P.underlay.mpp);}
  P.areas.forEach(function(a){a.pts.forEach(function(q){add(q[0],q[1]);});});P.devices.forEach(function(d){add(d.x,d.y);});P.cables.forEach(function(c){c.pts.forEach(function(q){add(q[0],q[1]);});});
  if(b[0]>b[2])b=[0,0,20,14];return b;}
function fit(){var b=extent(),w=cv.clientWidth||800,h=cv.clientHeight||600,m=w<700?16:60;view.s=Math.min((w-2*m)/Math.max(1e-6,b[2]-b[0]),(h-2*m-(w<700?70:0))/Math.max(1e-6,b[3]-b[1]));view.tx=(w-(b[0]+b[2])*view.s)/2;view.ty=(h-(w<700?60:0)-(b[1]+b[3])*view.s)/2;draw();}
function resize(){DPR=Math.min(window.devicePixelRatio||1,2.5);var w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;cv.width=Math.round(w*DPR);cv.height=Math.round(h*DPR);draw();}

/* ---------- ritning (delas av skärm och export) ---------- */
function drawSym(c,type,x,y,k,rot){var sy=SYM[type];if(!sy)return;c.save();c.translate(x,y);if(rot)c.rotate(-rot*Math.PI/180);c.lineJoin='round';c.lineCap='round';
  for(var i=0;i<sy.d.length;i++){var p=sy.d[i],q=p.p;c.beginPath();c.moveTo(q[0]*k,q[1]*k);for(var j=2;j<q.length;j+=2)c.lineTo(q[j]*k,q[j+1]*k);
    if(p.f){c.closePath();c.fillStyle=COL[p.f];c.fill();}else{c.strokeStyle=COL[p.s];c.lineWidth=Math.max(0.6,0.45*k);c.stroke();}}
  c.restore();}
/* streckfont ur mallen (AutoCAD txt), enheter av versalhöjden */
var SF={"R":{"a":1.0,"s":[[0.0,0.0,0.0,-1.0],[0.0,-1.0,0.506,-1.0],[0.506,-0.494,0.0,-0.494],[0.169,-0.494,0.674,0.0],[0.506,-1.0,0.674,-0.831],[0.674,-0.663,0.506,-0.494],[0.674,-0.831,0.674,-0.663]]},"I":{"a":0.667,"s":[[0.0,-1.0,0.337,-1.0],[0.0,0.0,0.337,0.0],[0.169,-1.0,0.169,0.0]]},"T":{"a":1.0,"s":[[0.0,-1.0,0.674,-1.0],[0.337,-1.0,0.337,0.0]]},"N":{"a":1.0,"s":[[0.0,0.0,0.0,-1.0],[0.0,-1.0,0.674,0.0],[0.674,0.0,0.674,-1.0]]},"G":{"a":1.0,"s":[[0.169,0.0,0.0,-0.157],[0.0,-0.157,0.0,-0.831],[0.0,-0.831,0.169,-1.0],[0.674,0.0,0.169,0.0],[0.169,-1.0,0.674,-1.0],[0.506,-0.494,0.674,-0.494],[0.674,-0.494,0.674,0.0]]},"S":{"a":1.0,"s":[[0.0,-0.157,0.169,0.0],[0.674,-0.157,0.0,-0.831],[0.0,-0.831,0.169,-1.0],[0.169,0.0,0.506,0.0],[0.169,-1.0,0.506,-1.0],[0.506,0.0,0.674,-0.157],[0.506,-1.0,0.674,-0.831]]},"Y":{"a":1.0,"s":[[0.0,-1.0,0.337,-0.494],[0.337,-0.494,0.337,0.0],[0.337,-0.494,0.674,-1.0]]},"M":{"a":1.0,"s":[[0.0,0.0,0.0,-1.0],[0.0,-1.0,0.337,-0.326],[0.337,-0.326,0.674,-1.0],[0.674,-1.0,0.674,0.0]]},"B":{"a":1.0,"s":[[0.0,0.0,0.506,0.0],[0.506,-1.0,0.0,-1.0],[0.506,-0.494,0.169,-0.494],[0.169,-1.0,0.169,0.0],[0.506,0.0,0.674,-0.157],[0.674,-0.326,0.506,-0.494],[0.506,-0.494,0.674,-0.663],[0.674,-0.831,0.506,-1.0],[0.674,-0.157,0.674,-0.326],[0.674,-0.663,0.674,-0.831]]},"O":{"a":1.0,"s":[[0.0,0.0,0.674,0.0],[0.674,-1.0,0.0,-1.0],[0.0,-1.0,0.0,0.0],[0.674,0.0,0.674,-1.0]]},"L":{"a":1.0,"s":[[0.0,-1.0,0.0,0.0],[0.0,0.0,0.674,0.0]]},"E":{"a":1.0,"s":[[0.0,0.0,0.0,-1.0],[0.0,-1.0,0.674,-1.0],[0.0,-0.494,0.337,-0.494],[0.0,0.0,0.674,0.0]]},"K":{"a":1.0,"s":[[0.0,0.0,0.0,-1.0],[0.171,-0.5,0.0,-0.5],[0.671,-1.0,0.171,-0.5],[0.171,-0.5,0.671,0.0]]},"F":{"a":1.0,"s":[[0.0,0.0,0.0,-1.0],[0.0,-1.0,0.671,-1.0],[0.0,-0.5,0.341,-0.5]]},"Ö":{"a":1.0,"s":[[0.659,0.0,0.0,0.0],[0.0,0.0,0.0,-0.671],[0.0,-0.671,0.659,-0.671],[0.159,-0.829,0.159,-1.0],[0.5,-0.829,0.5,-1.0],[0.659,-0.671,0.659,0.0]]},"C":{"a":1.0,"s":[[0.171,0.0,0.0,-0.159],[0.0,-0.159,0.0,-0.829],[0.0,-0.829,0.171,-1.0],[0.5,0.0,0.171,0.0],[0.171,-1.0,0.5,-1.0],[0.671,-0.159,0.5,0.0],[0.5,-1.0,0.671,-0.829]]},"A":{"a":1.0,"s":[[0.0,0.0,0.0,-0.339],[0.0,-0.339,0.323,-1.0],[0.0,-0.339,0.661,-0.339],[0.323,-1.0,0.661,-0.339],[0.661,-0.339,0.661,0.0]]},"D":{"a":1.0,"s":[[0.0,0.0,0.484,0.0],[0.484,-1.0,0.0,-1.0],[0.161,-1.0,0.161,0.0],[0.484,0.0,0.661,-0.161],[0.661,-0.823,0.484,-1.0],[0.661,-0.161,0.661,-0.823]]},"P":{"a":1.0,"s":[[0.0,0.0,0.0,-1.0],[0.0,-1.0,0.508,-1.0],[0.508,-0.508,0.0,-0.508],[0.508,-1.0,0.672,-0.836],[0.672,-0.672,0.508,-0.508],[0.672,-0.836,0.672,-0.672]]},"/":{"a":1.0,"s":[[0.0,0.0,0.672,-1.0]]},"Å":{"a":1.0,"s":[[0.0,0.0,0.0,-0.328],[0.0,-0.328,0.508,-0.836],[0.0,-0.164,0.672,-0.164],[0.344,-1.0,0.164,-0.836],[0.164,-0.836,0.672,-0.328],[0.508,-0.836,0.344,-1.0],[0.672,-0.328,0.672,0.0]]},"Ä":{"a":1.0,"s":[[0.0,0.0,0.0,-0.328],[0.0,-0.328,0.344,-1.0],[0.0,-0.836,0.0,-1.0],[0.0,-0.328,0.672,-0.328],[0.344,-1.0,0.672,-0.328],[0.672,-1.0,0.672,-0.836],[0.672,-0.328,0.672,0.0]]},"É":{"a":1.0,"s":[[0.0,0.0,0.0,-0.661],[0.0,-0.661,0.661,-0.661],[0.0,-0.339,0.323,-0.339],[0.0,0.0,0.661,0.0],[0.5,-1.0,0.161,-0.839]]},"-":{"a":1.0,"s":[[0.0,-0.5,0.661,-0.5]]},"V":{"a":1.333,"s":[[0.0,-1.0,0.5,0.0],[0.5,0.0,1.0,-1.0]]},"X":{"a":1.0,"s":[[0.0,0.0,0.661,-1.0],[0.0,-1.0,0.661,0.0]]},"J":{"a":1.0,"s":[[0.0,-0.177,0.177,0.0],[0.177,0.0,0.5,0.0],[0.5,0.0,0.661,-0.177],[0.661,-0.177,0.661,-1.0]]},"U":{"a":1.0,"s":[[0.0,-1.0,0.0,-0.177],[0.0,-0.177,0.161,0.0],[0.161,0.0,0.5,0.0],[0.5,0.0,0.661,-0.177],[0.661,-0.177,0.661,-1.0]]},"&":{"a":1.0,"s":[[0.161,0.0,0.0,-0.161],[0.0,-0.161,0.0,-0.339],[0.0,-0.339,0.339,-0.661],[0.161,-1.0,0.0,-0.839],[0.0,-0.839,0.0,-0.661],[0.0,-0.661,0.661,0.0],[0.339,0.0,0.161,0.0],[0.339,-0.839,0.161,-1.0],[0.661,-0.339,0.339,0.0],[0.339,-0.661,0.339,-0.839]]},"6":{"a":1.0,"s":[[0.0,-0.5,0.5,-0.5],[0.177,0.0,0.0,-0.161],[0.0,-0.161,0.0,-0.661],[0.0,-0.661,0.339,-1.0],[0.5,0.0,0.177,0.0],[0.339,-1.0,0.5,-1.0],[0.5,-0.5,0.677,-0.339],[0.677,-0.161,0.5,0.0],[0.677,-0.339,0.677,-0.161]]},"4":{"a":1.0,"s":[[0.661,-0.339,0.0,-0.339],[0.0,-0.339,0.5,-1.0],[0.5,-1.0,0.5,0.0]]},"0":{"a":0.833,"s":[[0.161,0.0,0.0,-0.161],[0.0,-0.161,0.0,-0.839],[0.0,-0.839,0.161,-1.0],[0.161,-1.0,0.323,-1.0],[0.323,0.0,0.161,0.0],[0.323,-1.0,0.5,-0.839],[0.5,-0.161,0.323,0.0],[0.5,-0.839,0.5,-0.161]]},"8":{"a":1.0,"s":[[0.177,0.0,0.0,-0.161],[0.0,-0.161,0.0,-0.339],[0.0,-0.339,0.177,-0.5],[0.177,-1.0,0.0,-0.839],[0.0,-0.839,0.0,-0.661],[0.0,-0.661,0.177,-0.5],[0.177,-0.5,0.5,-0.5],[0.5,-1.0,0.177,-1.0],[0.5,0.0,0.177,0.0],[0.5,-0.5,0.677,-0.661],[0.677,-0.839,0.5,-1.0],[0.5,-0.5,0.677,-0.339],[0.677,-0.161,0.5,0.0],[0.677,-0.339,0.677,-0.161],[0.677,-0.661,0.677,-0.839]]},"(":{"a":0.667,"s":[[0.339,-1.0,0.0,-0.661],[0.0,-0.661,0.0,-0.339],[0.0,-0.339,0.339,0.0]]},"5":{"a":1.0,"s":[[0.0,-0.161,0.161,0.0],[0.5,-0.661,0.0,-0.661],[0.0,-0.661,0.0,-1.0],[0.0,-1.0,0.661,-1.0],[0.161,0.0,0.5,0.0],[0.5,0.0,0.661,-0.161],[0.661,-0.5,0.5,-0.661],[0.661,-0.161,0.661,-0.5]]},"1":{"a":0.667,"s":[[0.0,-0.839,0.161,-1.0],[0.0,0.0,0.339,0.0],[0.161,-1.0,0.161,0.0]]},")":{"a":0.667,"s":[[0.0,-1.0,0.333,-0.667],[0.333,-0.667,0.333,-0.333],[0.333,-0.333,0.0,0.0]]},"2":{"a":1.0,"s":[[0.0,-0.838,0.162,-1.0],[0.162,-0.486,0.0,-0.324],[0.0,-0.324,0.0,0.0],[0.0,0.0,0.676,0.0],[0.162,-1.0,0.514,-1.0],[0.514,-0.486,0.162,-0.486],[0.514,-1.0,0.676,-0.838],[0.676,-0.676,0.514,-0.486],[0.676,-0.838,0.676,-0.676]]},"7":{"a":1.0,"s":[[0.0,-1.0,0.676,-1.0],[0.676,-1.0,0.162,0.0]]},".":{"a":0.333,"s":[[0.0,0.0,0.0,-0.167]]},",":{"a":0.5,"s":[[0.167,0.0,0.0,0.15],[0.167,-0.167,0.167,0.0]]},"3":{"a":1.0,"s":[[0.0,-0.833,0.167,-1.0],[0.167,0.0,0.0,-0.167],[0.167,-1.0,0.5,-1.0],[0.5,0.0,0.167,0.0],[0.5,-0.5,0.333,-0.5],[0.5,-1.0,0.65,-0.833],[0.65,-0.667,0.5,-0.5],[0.5,-0.5,0.65,-0.333],[0.65,-0.167,0.5,0.0],[0.65,-0.833,0.65,-0.667],[0.65,-0.333,0.65,-0.167]]},"9":{"a":1.0,"s":[[0.167,-1.0,0.0,-0.833],[0.0,-0.833,0.0,-0.667],[0.0,-0.667,0.167,-0.5],[0.167,0.0,0.317,0.0],[0.483,-1.0,0.167,-1.0],[0.167,-0.5,0.65,-0.5],[0.317,0.0,0.65,-0.333],[0.65,-0.833,0.483,-1.0],[0.65,-0.333,0.65,-0.833]]},"H":{"a":1.0,"s":[[0.0,0.0,0.0,-1.0],[0.0,-0.5,0.667,-0.5],[0.667,-1.0,0.667,0.0]]},"W":{"a":1.333,"s":[[0.0,-1.0,0.25,0.0],[0.25,0.0,0.5,-0.667],[0.5,-0.667,0.75,0.0],[0.75,0.0,1.0,-1.0]]},"Z":{"a":1,"s":[[0.0,-1.0,0.667,-1.0],[0.667,-1.0,0.0,0.0],[0.0,0.0,0.667,0.0]]},"Q":{"a":1,"s":[[0.0,0.0,0.667,0.0],[0.667,0.0,0.667,-1.0],[0.667,-1.0,0.0,-1.0],[0.0,-1.0,0.0,0.0],[0.333,-0.333,0.667,0.0]]},":":{"a":0.333,"s":[[0.0,0.0,0.0,-0.167],[0.0,-0.5,0.0,-0.667]]},";":{"a":0.5,"s":[[0.167,0.0,0.0,0.15],[0.167,-0.167,0.167,0.0],[0.167,-0.5,0.167,-0.667]]},"=":{"a":1,"s":[[0.0,-0.333,0.667,-0.333],[0.0,-0.667,0.667,-0.667]]},"+":{"a":1,"s":[[0.0,-0.5,0.667,-0.5],[0.333,-0.167,0.333,-0.833]]},"!":{"a":0.333,"s":[[0.0,0.0,0.0,-0.167],[0.0,-0.333,0.0,-1.0]]},"?":{"a":1,"s":[[0.0,-0.833,0.167,-1.0],[0.167,-1.0,0.5,-1.0],[0.5,-1.0,0.667,-0.833],[0.667,-0.833,0.667,-0.667],[0.667,-0.667,0.333,-0.5],[0.333,-0.5,0.333,-0.333],[0.333,0.0,0.333,-0.167]]},"'":{"a":0.333,"s":[[0.0,-0.667,0.0,-1.0]]},"\"":{"a":0.667,"s":[[0.0,-0.667,0.0,-1.0],[0.333,-0.667,0.333,-1.0]]},"_":{"a":1,"s":[[0.0,0.0,0.667,0.0]]},"%":{"a":1,"s":[[0.0,0.0,0.667,-1.0],[0.0,-1.0,0.167,-1.0],[0.167,-1.0,0.167,-0.833],[0.167,-0.833,0.0,-0.833],[0.0,-0.833,0.0,-1.0],[0.5,0.0,0.667,0.0],[0.667,0.0,0.667,-0.167],[0.667,-0.167,0.5,-0.167],[0.5,-0.167,0.5,0.0]]},"*":{"a":1,"s":[[0.0,-0.167,0.667,-0.833],[0.0,-0.833,0.667,-0.167],[0.333,-0.1,0.333,-0.9]]},"<":{"a":1,"s":[[0.667,-1.0,0.0,-0.5],[0.0,-0.5,0.667,0.0]]},">":{"a":1,"s":[[0.0,-1.0,0.667,-0.5],[0.667,-0.5,0.0,0.0]]},"#":{"a":1,"s":[[0.167,0.0,0.167,-1.0],[0.5,0.0,0.5,-1.0],[0.0,-0.333,0.667,-0.333],[0.0,-0.667,0.667,-0.667]]},"²":{"a":0.5,"s":[[0.0,-0.92,0.08,-1.0],[0.08,-1.0,0.25,-1.0],[0.25,-1.0,0.33,-0.92],[0.33,-0.92,0.33,-0.84],[0.33,-0.84,0.0,-0.6],[0.0,-0.6,0.33,-0.6]]},"Ü":{"a":1.0,"s":[[0.0,-1.0,0.0,-0.177],[0.0,-0.177,0.161,0.0],[0.161,0.0,0.5,0.0],[0.5,0.0,0.661,-0.177],[0.661,-0.177,0.661,-1.0],[0.167,-1.1,0.167,-1.2],[0.5,-1.1,0.5,-1.2]]},"È":{"a":1.0,"s":[[0.0,0.0,0.0,-0.661],[0.0,-0.661,0.661,-0.661],[0.0,-0.339,0.323,-0.339],[0.0,0.0,0.661,0.0],[0.5,-1.0,0.161,-0.839]]},"·":{"a":0.667,"s":[[0.25,-0.45,0.25,-0.55]]},"–":{"a":1.0,"s":[[0.0,-0.5,0.661,-0.5]]},"…":{"a":1,"s":[[0.0,0.0,0.0,-0.167],[0.333,0.0,0.333,-0.167],[0.667,0.0,0.667,-0.167]]}};
function STW(t,fs){var w=0;t=String(t).toUpperCase();for(var i=0;i<t.length;i++){var g=SF[t.charAt(i)];w+=g?g.a:1;}return Math.max(0,w-0.33)*fs*0.64;}
function ST(c,t,x,y,fs,al,col){t=String(t).toUpperCase();var cap=fs*0.64,w=STW(t,fs),x0=al==='center'?x-w/2:al==='right'?x-w:x,yb=y+cap/2;c.save();c.strokeStyle=col||c.fillStyle;c.fillStyle=c.strokeStyle;c.lineWidth=Math.max(0.7,cap*0.085);c.lineCap='round';c.lineJoin='round';c.setLineDash([]);c.beginPath();
  for(var i=0;i<t.length;i++){var ch=t.charAt(i),g=SF[ch];if(g){for(var j=0;j<g.s.length;j++){var q=g.s[j];c.moveTo(x0+q[0]*cap,yb+q[1]*cap);c.lineTo(x0+q[2]*cap,yb+q[3]*cap);}x0+=g.a*cap;}else{if(ch!==' '){c.font=(cap/0.72)+'px Arial,sans-serif';c.textAlign='left';c.textBaseline='alphabetic';c.fillText(ch,x0,yb);}x0+=cap;}}
  c.stroke();c.restore();}
function LY(k){return !(P.lay&&P.lay[k]===false);}
function labelText(d){return d.label||addrStr(d);}
function labelBox(d,s){var t=labelText(d);if(!t)return null;var k=symM()*s,fs=6.2*k,w=STW(t,fs*1.2)+fs*0.9,h=fs*1.5;return {t:t,fs:fs,w:w,h:h,cx:(d.x+(d.lx==null?0.9:d.lx))*s,cy:(d.y+(d.ly==null?-0.55:d.ly))*s};}
function drawExtra(c,s,k,o){
  if(LY('dim'))(P.dims||[]).forEach(function(m){var a=m.a,b=m.b,L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!(L>0))return;var ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L,t=Math.max(3,2.2*k),fs=Math.max(o.screen?9:1,6.4*k);
    c.strokeStyle='#000';c.lineWidth=Math.max(0.7,0.3*k);c.beginPath();c.moveTo(a[0]*s,a[1]*s);c.lineTo(b[0]*s,b[1]*s);[a,b].forEach(function(q){c.moveTo(q[0]*s-uy*t-ux*t,q[1]*s+ux*t-uy*t);c.lineTo(q[0]*s+uy*t+ux*t,q[1]*s-ux*t+uy*t);c.moveTo(q[0]*s-uy*t*1.4,q[1]*s+ux*t*1.4);c.lineTo(q[0]*s+uy*t*1.4,q[1]*s-ux*t*1.4);});c.stroke();
    var ang=Math.atan2(uy,ux);if(ang>Math.PI/2||ang<=-Math.PI/2)ang+=Math.PI;c.save();c.translate((a[0]+b[0])/2*s,(a[1]+b[1])/2*s);c.rotate(ang);var tx=fmt(L,2)+' M',tw=STW(tx,fs);c.fillStyle='#fff';c.fillRect(-tw/2-fs*0.2,-fs*1.25,tw+fs*0.4,fs*0.95);ST(c,tx,0,-fs*0.78,fs,'center','#000');c.restore();});
  if(LY('rev')&&!o.ori)(P.clouds||[]).forEach(function(q){var x0=Math.min(q.a[0],q.b[0])*s,y0=Math.min(q.a[1],q.b[1])*s,x1=Math.max(q.a[0],q.b[0])*s,y1=Math.max(q.a[1],q.b[1])*s,r=Math.max(4,3.2*k),P4=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
    c.strokeStyle='#ff0000';c.lineWidth=Math.max(1,0.45*k);c.beginPath();for(var i=0;i<4;i++){var p=P4[i],n=P4[(i+1)%4],len=Math.hypot(n[0]-p[0],n[1]-p[1]),nb=Math.max(1,Math.round(len/(2*r))),th=Math.atan2(n[1]-p[1],n[0]-p[0]),st=len/nb;for(var j=0;j<nb;j++){var mx=p[0]+Math.cos(th)*st*(j+0.5),my=p[1]+Math.sin(th)*st*(j+0.5);c.arc(mx,my,st/2,th+Math.PI,th+2*Math.PI);}}c.stroke();
    if(q.rev){var tr=Math.max(7,5*k),cx=x1+tr*0.4,cy=y0-tr*0.4;c.beginPath();c.moveTo(cx,cy-tr);c.lineTo(cx+tr*0.95,cy+tr*0.6);c.lineTo(cx-tr*0.95,cy+tr*0.6);c.closePath();c.fillStyle='#fff';c.fill();c.stroke();ST(c,q.rev,cx,cy+tr*0.08,tr*1.05,'center','#ff0000');}});}
var CLIPIM={},HOLE={};
function clipIm(q){var e=CLIPIM[q.id];if(!e){e=CLIPIM[q.id]={im:new Image(),ok:0};e.im.onload=function(){e.ok=1;try{draw();}catch(x){}};e.im.src=q.src;}return e.ok?e.im:null;}
function clipPre(){try{allPlans().forEach(function(pl){(pl.clips||[]).forEach(function(q){if(q.src&&!q.gone)clipIm(q);});});}catch(e){}}
function ulImg(){var u=P.underlay,H=(P.clips||[]).filter(function(q){return q.cut;});if(!H.length||!img)return img;var key=u.w+'x'+u.h+':'+u.src.length+':'+H.map(function(q){return q.cut.map(function(v){return Math.round(v/u.mpp);}).join(',');}).join(';'),e=HOLE[P.pid];if(e&&e.key===key)return e.cv;var c=ulCanvas(),x=c.getContext('2d');x.fillStyle='#fff';H.forEach(function(q){x.fillRect(Math.round(q.cut[0]/u.mpp),Math.round(q.cut[1]/u.mpp),Math.round(q.cut[2]/u.mpp),Math.round(q.cut[3]/u.mpp));});HOLE[P.pid]={key:key,cv:c};return c;}
function clipRect(a,b){var u=P.underlay;if(!u||!img){toast('Klipp fungerar på en uppladdad ritning. Lägg in en ritning först.');return;}var x0=Math.max(0,Math.min(a[0],b[0])),y0=Math.max(0,Math.min(a[1],b[1])),x1=Math.min(u.w*u.mpp,Math.max(a[0],b[0])),y1=Math.min(u.h*u.mpp,Math.max(a[1],b[1]));
  var px=Math.round(x0/u.mpp),py=Math.round(y0/u.mpp),pw=Math.round((x1-x0)/u.mpp),ph=Math.round((y1-y0)/u.mpp);if(pw<4||ph<4){toast('Rutan blev för liten. Tryck två hörn längre isär.');return;}
  var c=document.createElement('canvas');c.width=pw;c.height=ph;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,pw,ph);x.drawImage(ulImg(),px,py,pw,ph,0,0,pw,ph);
  var dd=x.getImageData(0,0,pw,ph).data,ink=0;for(var i=0;i<dd.length;i+=16)if(dd[i]+dd[i+1]+dd[i+2]<690)ink++;if(!ink){toast('Det finns inget att klippa ut i den rutan.');return;}
  var q={id:uid('k'),x:px*u.mpp,y:py*u.mpp,w:pw*u.mpp,h:ph*u.mpp,src:c.toDataURL('image/jpeg',0.92)};q.cut=[q.x,q.y,q.w,q.h];P.clips=P.clips||[];P.clips.push(q);setTool('select');sel={k:'clip',id:q.id};commit();toast('Utklippt. Dra biten dit den ska vara. Under Egenskaper kan du kopiera den, byta den mot en riktig symbol eller lägga tillbaka den.');}
function clipDrop(o){if(o.cut){o.gone=1;delete o.src;}else P.clips=P.clips.filter(function(q){return q!==o;});}
function scene(c,s,o){ /* c är redan förskjuten så att världens (0,0) ligger i origo; s = px per meter */
  var k=symM()*s,u=P.underlay,small=o.screen&&6.2*k<5.5,ks=o.screen?Math.max(k,0.55):k;
  var situ=P.kind==='situ';if(u&&!o.screen&&situ&&!P.showUL)u=null;if(!LY('ul'))u=null;
  if(u){c.fillStyle='#ffffff';c.fillRect(0,0,u.w*u.mpp*s,u.h*u.mpp*s);}
  (LY('area')||situ?P.areas:[]).forEach(function(a){c.beginPath();a.pts.forEach(function(q,i){c[i?'lineTo':'moveTo'](q[0]*s,q[1]*s);});c.closePath();c.fillStyle=situ?'#ddd09e':secMeta(a.sec).color;c.globalAlpha=u&&!situ?1:situ&&u?0.75:0.8;c.fill();c.globalAlpha=1;
    if(situ){c.strokeStyle='#000';c.lineWidth=Math.max(1,0.4*k);c.stroke();}else if(!u||o.outline){c.strokeStyle='#00000055';c.lineWidth=1;c.stroke();}});
  (P.roads||[]).forEach(function(r){c.beginPath();r.pts.forEach(function(q,i){c[i?'lineTo':'moveTo'](q[0]*s,q[1]*s);});c.strokeStyle='#d3d3d6';c.globalAlpha=u?0.8:1;c.lineWidth=(r.w||6)*s;c.lineCap='butt';c.lineJoin='round';c.stroke();c.globalAlpha=1;
    if(r.name&&r.pts.length>1){var a0=r.pts[0],a1=r.pts[r.pts.length-1],mi=Math.floor((r.pts.length-1)/2),m0=r.pts[mi],m1=r.pts[mi+1]||m0,ang=Math.atan2(a1[1]-a0[1],a1[0]-a0[0]);if(ang>Math.PI/2||ang<-Math.PI/2)ang+=Math.PI;c.save();c.translate((m0[0]+m1[0])/2*s,(m0[1]+m1[1])/2*s);c.rotate(ang);c.fillStyle='#333';ST(c,r.name,0,0,Math.max(9,Math.min((r.w||6)*s*0.5,9*k)),'center','#333');c.restore();}});
  if(u&&img){c.globalCompositeOperation='multiply';c.globalAlpha=1-Math.min(0.85,P.fade||0);c.drawImage(ulImg(),0,0,u.w*u.mpp*s,u.h*u.mpp*s);c.globalAlpha=1;c.globalCompositeOperation='source-over';}
  (P.clips||[]).forEach(function(q){if(q.gone||!q.src)return;var im=clipIm(q);if(!im)return;c.globalCompositeOperation='multiply';c.drawImage(im,q.x*s,q.y*s,q.w*s,q.h*s);c.globalCompositeOperation='source-over';});
  if(!P.hideCable&&!o.ori)P.cables.forEach(function(cb){c.beginPath();cb.pts.forEach(function(q,i){c[i?'lineTo':'moveTo'](q[0]*s,q[1]*s);});c.strokeStyle=cb.kind==='ld'?'#c800c8':'#0000ff';c.lineWidth=Math.max(1,0.5*k);c.setLineDash([5*k,3*k]);c.stroke();c.setLineDash([]);if(cb.open){var e=eolPos(cb);if(e)drawSym(c,'slut',e[0]*s,e[1]*s,ks*0.8,0);}});
  /* sektionsnummer */
  if(!situ&&LY('sec')){var SIx=o.screen?(SIC||(SIC=secInfo())):secInfo(),myNr=nrMap()[P.pid];secNrs().forEach(function(n){var ce=secCenter(n),an=secAnchor(n),r=Math.max(9,9*k);
    if(P.secPos&&P.secPos[n]){c.beginPath();c.moveTo(ce[0]*s,ce[1]*s);c.lineTo(an[0]*s,an[1]*s);c.strokeStyle='#000';c.lineWidth=Math.max(0.6,0.3*k);c.stroke();}
    c.beginPath();c.arc(ce[0]*s,ce[1]*s,r,0,7);c.fillStyle=secMeta(n).color;c.fill();c.strokeStyle='#000';c.lineWidth=Math.max(1,0.5*k);c.stroke();
    c.fillStyle='#000';c.font='900 '+(r*1.1)+'px '+FONTB;c.textAlign='center';c.textBaseline='middle';c.fillText(n,ce[0]*s,ce[1]*s+r*0.05);
    var oth=SIx[n]?SIx[n].blad.filter(function(v){return v!==myNr;}):[];if(oth.length&&6.2*k>=5.5){ST(c,'SE ÄVEN',ce[0]*s,ce[1]*s+r+3.2*k,3.4*k,'center','#000');ST(c,'BLAD '+oth.join(', '),ce[0]*s,ce[1]*s+r+7.4*k,3.4*k,'center','#000');}});}
  drawExtra(c,s,k,o);
  (LY('txt')?P.texts||[]:[]).forEach(function(t){ST(c,t.t,t.x*s,t.y*s,Math.max(o.screen?9:1,7.4*k),'left','#ff0000');});
  /* hänvisningslinjer, symboler, adressrutor */
  if(!small&&!o.ori&&LY('lab'))P.devices.forEach(function(d){var b=labelBox(d,s);if(b){c.beginPath();c.moveTo(d.x*s,d.y*s);c.lineTo(b.cx,b.cy);c.strokeStyle='#ff0000';c.lineWidth=Math.max(0.6,0.35*k);c.stroke();}});
  P.devices.forEach(function(d){if(!visDev(d,o.ori))return;var kk=k*(P.symK||1)*(d.k||1);drawSym(c,d.type,d.x*s,d.y*s,o.screen?Math.max(kk,0.45):kk,d.rot||0);});
  if(o.screen)P.devices.forEach(function(d){if(!d.ai)return;var r=Math.max(11,9.5*k);c.beginPath();c.arc(d.x*s,d.y*s,r,0,7);c.strokeStyle='#ff8a00';c.lineWidth=2;c.setLineDash([4,3]);c.stroke();c.setLineDash([]);});
  if(o.test)P.devices.forEach(function(d){if(!d.fault||d.test)return;var r=Math.max(9,8*k),px=d.x*s-r*1.25,py=d.y*s-r*1.25;c.beginPath();c.moveTo(px,py-r*0.75);c.lineTo(px+r*0.75,py+r*0.55);c.lineTo(px-r*0.75,py+r*0.55);c.closePath();c.fillStyle='#e00000';c.fill();c.fillStyle='#fff';c.font='700 '+(r*0.8)+'px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText('!',px,py+r*0.1);});
  if(o.test)P.devices.forEach(function(d){if(!d.test)return;var r=Math.max(12,10.5*k),ok=d.test.r==='ok',tc=ok?'#0e9a48':d.test.r==='ea'?'#6b7780':'#e00000';c.beginPath();c.arc(d.x*s,d.y*s,r,0,7);c.strokeStyle=tc;c.lineWidth=Math.max(2.5,1.4*k);c.stroke();
    c.beginPath();c.arc(d.x*s+r*0.75,d.y*s-r*0.75,r*0.48,0,7);c.fillStyle=tc;c.fill();c.fillStyle='#fff';c.font='700 '+(r*0.7)+'px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText(ok?'✓':d.test.r==='ea'?'–':'!',d.x*s+r*0.75,d.y*s-r*0.72);});
  if(o.test)(P.db||[]).forEach(function(q){var fs=Math.max(11,5.2*k),t=String(q.v).replace('.',',')+' dB',w=t.length*fs*0.6+fs,hh=fs*1.6,ok=q.v>=dbReq();c.beginPath();c.arc(q.x*s,q.y*s,Math.max(2.5,k),0,7);c.fillStyle=ok?'#0e9a48':'#e00000';c.fill();
    c.fillRect(q.x*s-w/2,q.y*s-hh-fs*0.4,w,hh);c.fillStyle='#fff';c.font='700 '+fs+'px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText(t,q.x*s,q.y*s-hh/2-fs*0.35);});
  if(!small&&!o.ori&&LY('lab'))P.devices.forEach(function(d){var b=labelBox(d,s);if(!b)return;var sn=secOf(d),col=sn?secMeta(sn).color:'#888';if(d.label)col='#ff0000';
    c.fillStyle='#fff';c.fillRect(b.cx-b.w/2,b.cy-b.h/2,b.w,b.h);c.strokeStyle=col==='#ffff66'?'#e6c200':col;c.lineWidth=Math.max(1,0.9*k);c.strokeRect(b.cx-b.w/2,b.cy-b.h/2,b.w,b.h);
    ST(c,b.t,b.cx,b.cy,b.fs*1.2,'center',d.label?'#d00000':'#000');
    var t2=addr2Str(d);if(t2){var w2=STW(t2,b.fs*1.2)+b.fs*0.9,x2=(d.x+(d.l2x==null?0.9:d.l2x))*s,y2=(d.y+(d.l2y==null?0.55:d.l2y))*s;c.fillStyle='#fff';c.fillRect(x2-w2/2,y2-b.h/2,w2,b.h);c.strokeRect(x2-w2/2,y2-b.h/2,w2,b.h);ST(c,t2,x2,y2,b.fs*1.2,'center','#000');}});
}
var FONTB='"Arial Black","Arial Bold",Arial,system-ui,sans-serif',FONTA='Arial,Helvetica,system-ui,sans-serif',FONT='system-ui,-apple-system,"Segoe UI",Arial,sans-serif',MONO='ui-monospace,Menlo,Consolas,"Courier New",monospace';
var PZ={k:1,x:0,y:0},pzP=new Map(),pzG=null;
function pzZoom(p,k){k=Math.max(1,Math.min(6,k));if(k<=1.001){PZ.k=1;PZ.x=0;PZ.y=0;}else{var f=k/PZ.k;PZ.x=p[0]-(p[0]-PZ.x)*f;PZ.y=p[1]-(p[1]-PZ.y)*f;PZ.k=k;}draw();}
function draw(){if(!P)return;var w=cv.width,h=cv.height,c=ctx;c.setTransform(1,0,0,1,0,0);c.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--bg');c.fillRect(0,0,w,h);
  if(sheetView!=='plan'){if(pv){var m0=12*DPR,top=(cv.clientWidth<821?60:56)*DPR,f0=Math.min((w-2*m0)/pv.width,(h-top-m0-(cv.clientWidth<821?90*DPR:0))/pv.height),pw=pv.width*f0,ph=pv.height*f0;var zx=(w-pw)/2*PZ.k+PZ.x*DPR,zy=top*PZ.k+PZ.y*DPR;c.shadowColor='rgba(0,0,0,.25)';c.shadowBlur=12*DPR;c.fillStyle='#fff';c.fillRect(zx,zy,pw*PZ.k,ph*PZ.k);c.shadowBlur=0;c.imageSmoothingQuality='high';c.drawImage(pv,zx,zy,pw*PZ.k,ph*PZ.k);}$('hintR').textContent=PZ.k>1.01?Math.round(PZ.k*100)+' %':'';return;}
  c.setTransform(DPR,0,0,DPR,view.tx*DPR,view.ty*DPR);var s=view.s,og=cmpOn&&ORIG[P.pid]&&ORIG[P.pid].im?ORIG[P.pid]:null;if(og){c.drawImage(og.im,-og.off[0]*s,-og.off[1]*s,og.w*og.mpp*s,og.h*og.mpp*s);}else{scene(c,s,{screen:1,test:svc,ori:mode==='ori',outline:tool==='area'||(sel&&sel.k==='area')});if(cover)drawCover(c,s);}
  var sc=getComputedStyle(document.documentElement).getPropertyValue('--sel').trim()||'#0b6bcb';
  /* markering */
  if(sel){c.strokeStyle=sc;c.fillStyle=sc;c.lineWidth=2;var o=get(sel);
    if(o&&sel.k==='dev'){var r=Math.max(14,11*symM()*s);c.setLineDash([4,3]);c.beginPath();c.arc(o.x*s,o.y*s,r,0,7);c.stroke();c.setLineDash([]);}
    if(o&&sel.k==='clip'){c.setLineDash([4,3]);c.strokeRect(o.x*s,o.y*s,o.w*s,o.h*s);c.setLineDash([]);}
    if(o&&sel.k==='text'){var tb=textBox(o,s);c.setLineDash([4,3]);c.strokeRect(o.x*s-4,o.y*s-tb.h/2-2,tb.w+8,tb.h+4);c.setLineDash([]);}
    if(o&&(sel.k==='area'||sel.k==='cable'||sel.k==='road')){c.beginPath();o.pts.forEach(function(q,i){c[i?'lineTo':'moveTo'](q[0]*s,q[1]*s);});if(sel.k==='area')c.closePath();c.stroke();
      o.pts.forEach(function(q){c.beginPath();c.arc(q[0]*s,q[1]*s,5,0,7);c.fill();});
      c.globalAlpha=0.45;for(var i=0;i<o.pts.length-(sel.k==='area'?0:1);i++){var a=o.pts[i],b=o.pts[(i+1)%o.pts.length];c.beginPath();c.arc((a[0]+b[0])/2*s,(a[1]+b[1])/2*s,3.5,0,7);c.fill();}c.globalAlpha=1;}}
  if(tool==='multi'){c.strokeStyle=sc;c.lineWidth=2;c.setLineDash([4,3]);var rm=Math.max(14,11*symM()*s);mDevs().forEach(function(d){c.beginPath();c.arc(d.x*s,d.y*s,rm,0,7);c.stroke();});P.areas.concat(P.cables).forEach(function(a){if(!mHas(a.id))return;c.beginPath();a.pts.forEach(function(q,i){c[i?'lineTo':'moveTo'](q[0]*s,q[1]*s);});if(a.sec!=null){c.closePath();c.fillStyle='rgba(11,107,203,.14)';c.fill();}c.lineWidth=3;c.stroke();c.lineWidth=2;});(P.texts||[]).forEach(function(t){if(!mHas(t.id))return;var tq=textBox(t,s);c.strokeRect(t.x*s-4,t.y*s-tq.h/2-2,tq.w+8,tq.h+4);});(P.clips||[]).forEach(function(q){if(mHas(q.id)&&!q.gone)c.strokeRect(q.x*s,q.y*s,q.w*s,q.h*s);});msel.forEach(function(id){if(String(id).indexOf('sec:')===0){var ce=secCenter(+String(id).slice(4));if(ce){c.beginPath();c.arc(ce[0]*s,ce[1]*s,rm,0,7);c.stroke();}}});
    if(g&&g.band&&g.moved){c.fillStyle='rgba(11,107,203,.12)';var bq=g.band;c.fillRect(bq[0][0]*s,bq[0][1]*s,(bq[1][0]-bq[0][0])*s,(bq[1][1]-bq[0][1])*s);c.strokeRect(bq[0][0]*s,bq[0][1]*s,(bq[1][0]-bq[0][0])*s,(bq[1][1]-bq[0][1])*s);}c.setLineDash([]);}
  if(draft&&hover&&draft.pts.length===1&&(tool==='clip'||tool==='erase'||tool==='crop'||tool==='cloud')){c.strokeStyle=sc;c.lineWidth=1.5;c.setLineDash([5,3]);c.strokeRect(draft.pts[0][0]*s,draft.pts[0][1]*s,(hover[0]-draft.pts[0][0])*s,(hover[1]-draft.pts[0][1])*s);c.setLineDash([]);}
  /* pågående ritning */
  if(draft&&draft.pts.length){c.strokeStyle=sc;c.lineWidth=2;c.setLineDash(draft.k==='measure'?[2,3]:[]);c.beginPath();draft.pts.forEach(function(q,i){c[i?'lineTo':'moveTo'](q[0]*s,q[1]*s);});if(hover)c.lineTo(hover[0]*s,hover[1]*s);c.stroke();c.setLineDash([]);
    c.fillStyle=sc;draft.pts.forEach(function(q){c.beginPath();c.arc(q[0]*s,q[1]*s,4,0,7);c.fill();});
    var pp=draft.pts.concat(hover?[hover]:[]);if(pp.length>1){var L=draft.k==='area'&&pp.length>2?fmt(polyArea(pp))+' m²':fmt(lineLen(pp),2)+' m',e=pp[pp.length-1];c.font='600 13px '+FONT;c.textAlign='left';c.textBaseline='bottom';var tw=c.measureText(L).width;c.fillStyle='#fff';c.fillRect(e[0]*s+8,e[1]*s-24,tw+8,18);c.fillStyle=sc;c.fillText(L,e[0]*s+12,e[1]*s-8);}}
  if(measure){c.strokeStyle=sc;c.lineWidth=2;c.setLineDash([2,3]);c.beginPath();c.moveTo(measure[0][0]*s,measure[0][1]*s);c.lineTo(measure[1][0]*s,measure[1][1]*s);c.stroke();c.setLineDash([]);
    var L2=fmt(lineLen(measure),2)+' m',mx=(measure[0][0]+measure[1][0])/2*s,my=(measure[0][1]+measure[1][1])/2*s;c.font='600 13px '+FONT;var t2=c.measureText(L2).width;c.fillStyle='#fff';c.fillRect(mx-t2/2-4,my-22,t2+8,18);c.fillStyle=sc;c.textAlign='center';c.textBaseline='bottom';c.fillText(L2,mx,my-6);}
  (function(){var cw=cv.clientWidth,chh=cv.clientHeight,nx=cw-30,ny=chh-(cw<821?215:60),a=(P.north||0)*Math.PI/180;c.save();c.setTransform(DPR,0,0,DPR,0,0);c.translate(nx,ny);c.rotate(a);c.beginPath();c.moveTo(0,-14);c.lineTo(6,0);c.lineTo(2,0);c.lineTo(2,12);c.lineTo(-2,12);c.lineTo(-2,0);c.lineTo(-6,0);c.closePath();c.fillStyle='#fff';c.fill();c.strokeStyle='#333';c.lineWidth=1.2;c.stroke();c.fillStyle='#333';c.font='700 11px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText('N',0,-21);c.restore();})();
  $('hintR').textContent=(mode==='ori'?'Orienteringsritning · ':'')+(P.calibrated?'':'Skala ej kalibrerad · ')+(mode!=='ori'&&6.2*symM()*s<5.5?'Zooma in för adresser · ':'')+'1:'+P.scaleN;
}
var cover=false;
function detR(d){var g=TYPES[d.type].g;return g==='rök'?10:g==='värme'?5:0;}
function distInfo(){var out={pairs:[],worst:[],wall:[],bad:0,rooms:0};P.areas.forEach(function(a){var ds=P.devices.filter(function(d){return detR(d)&&inPoly(d.x,d.y,a.pts);});if(!ds.length)return;out.rooms++;var seen={},bad=false;
    ds.forEach(function(d,i){var L=ds.map(function(e,j){return [Math.hypot(e.x-d.x,e.y-d.y),j];}).filter(function(q){return q[1]!==i;}).sort(function(p,q){return p[0]-q[0];}).slice(0,2);
      L.forEach(function(q,n){var e=ds[q[1]],k=Math.min(i,q[1])+'_'+Math.max(i,q[1]);if(seen[k]||(n===1&&q[0]>L[0][0]*1.6))return;seen[k]=1;var lim=detR(d)+detR(e),ok=q[0]<=lim+0.005;if(!ok)bad=true;out.pairs.push({a:d,b:e,d:q[0],lim:lim,ok:ok});});});
    var A=polyArea(a.pts),bb=bbox(a.pts),st=Math.max(0.3,Math.sqrt(A)/36),w=0,wp=null,wd=0,wl=0;for(var x=bb[0]+st/2;x<bb[2];x+=st)for(var y=bb[1]+st/2;y<bb[3];y+=st){if(!inPoly(x,y,a.pts))continue;var m=1e9,md=0,ml=0;ds.forEach(function(d){var dd=Math.hypot(d.x-x,d.y-y),r=dd/detR(d);if(r<m){m=r;md=dd;ml=detR(d);}});if(m>w){w=m;wp=[x,y];wd=md;wl=ml;}}
    if(wp){var okw=w<=1.001;if(!okw)bad=true;out.worst.push({p:wp,d:wd,lim:wl,ok:okw});}
    if(Math.min(bb[2]-bb[0],bb[3]-bb[1])>2.5)ds.forEach(function(d){var e=edgeDist(d.x,d.y,a.pts);if(e<0.5){out.wall.push({d:d,e:e});bad=true;}});
    if(bad)out.bad++;});return out;}
function distText(){var D=distInfo();if(!D.rooms)return 'Rita ytor och placera detektorer först. Avstånden räknas rum för rum.';return D.bad?D.bad+' av '+D.rooms+' rum har fel avstånd. Rött visar var.':'Avstånden stämmer i alla '+D.rooms+' rum med detektorer.';}
function drawCover(c,s){var off=drawCover.c||(drawCover.c=document.createElement('canvas'));off.width=cv.width;off.height=cv.height;var x=off.getContext('2d');x.setTransform(DPR,0,0,DPR,view.tx*DPR,view.ty*DPR);
  P.areas.forEach(function(a){var ds=P.devices.filter(function(d){var g=TYPES[d.type].g;return (g==='rök'||g==='värme')&&inPoly(d.x,d.y,a.pts);});
    x.save();x.beginPath();a.pts.forEach(function(q,i){x[i?'lineTo':'moveTo'](q[0]*s,q[1]*s);});x.closePath();x.clip();x.globalCompositeOperation='source-over';x.fillStyle='#e00000';x.fill();
    function circ(){ds.forEach(function(d){x.beginPath();x.arc(d.x*s,d.y*s,(TYPES[d.type].g==='rök'?10:5)*s,0,7);x.fill();});}
    x.globalCompositeOperation='destination-out';x.fillStyle='#000';circ();x.globalCompositeOperation='source-over';x.fillStyle='#1070ff';circ();x.restore();});
  c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=0.36;c.drawImage(off,0,0);c.restore();
  var o=sel&&sel.k==='dev'?get(sel):null;if(o&&(TYPES[o.type].g==='rök'||TYPES[o.type].g==='värme')){c.beginPath();c.arc(o.x*s,o.y*s,(TYPES[o.type].g==='rök'?10:5)*s,0,7);c.strokeStyle='#0a4fb5';c.lineWidth=1.5;c.setLineDash([6,4]);c.stroke();c.setLineDash([]);}
  var D=distInfo(),fs=12;function tag(t,X,Y,col){c.font='600 '+fs+'px '+FONT;var w=c.measureText(t).width;c.fillStyle='#fff';c.fillRect(X-w/2-4,Y-9,w+8,18);c.strokeStyle=col;c.lineWidth=1;c.strokeRect(X-w/2-4,Y-9,w+8,18);c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(t,X,Y+0.5);}
  D.pairs.forEach(function(q){var col=q.ok?'#0e7a3a':'#d00000';c.beginPath();c.moveTo(q.a.x*s,q.a.y*s);c.lineTo(q.b.x*s,q.b.y*s);c.strokeStyle=col;c.lineWidth=q.ok?1.5:2.5;c.setLineDash(q.ok?[]:[7,4]);c.stroke();c.setLineDash([]);if(q.d*s>46)tag(fmt(q.d,1)+' m'+(q.ok?'':' (max '+q.lim+')'),(q.a.x+q.b.x)/2*s,(q.a.y+q.b.y)/2*s,col);});
  D.worst.forEach(function(q){if(q.ok)return;c.beginPath();c.arc(q.p[0]*s,q.p[1]*s,6,0,7);c.fillStyle='#d00000';c.fill();tag(fmt(q.d,1)+' m till detektor, max '+q.lim,q.p[0]*s,q.p[1]*s-18,'#d00000');});
  D.wall.forEach(function(q){tag(fmt(q.e,2)+' m från vägg, minst 0,5',q.d.x*s,q.d.y*s+22,'#b26a00');});}
var SIC=null;
function secAnchor(n){var big=P.areas.filter(function(b){return b.sec===n;}).sort(function(x,y){return polyArea(y.pts)-polyArea(x.pts);})[0];if(!big)return [0,0];var ce=centroid(big.pts);if(!inPoly(ce[0],ce[1],big.pts))ce=[(big.pts[0][0]+big.pts[1][0])/2,(big.pts[0][1]+big.pts[1][1])/2+0.6];return ce;}
function secCenter(n){return (P.secPos&&P.secPos[n])||secAnchor(n);}
function textBox(t,s){var fs=Math.max(9,7.4*symM()*s);return {w:String(t.t).length*fs*0.62,h:fs*1.4};}
function get(s){if(!s)return null;var l=s.k==='dev'?P.devices:s.k==='area'?P.areas:s.k==='road'?(P.roads||[]):s.k==='text'?(P.texts||[]):s.k==='clip'?(P.clips||[]):P.cables;for(var i=0;i<l.length;i++)if(l[i].id===s.id)return l[i];return null;}

/* ---------- träff och snapp ---------- */
function hit(sx,sy){var w=S2W(sx,sy),s=view.s,tol=Math.max(16,9*symM()*s),i,d,o;
  if(sel&&(sel.k==='area'||sel.k==='cable'||sel.k==='road')&&(o=get(sel))){for(i=0;i<o.pts.length;i++)if(Math.hypot(o.pts[i][0]*s+view.tx-sx,o.pts[i][1]*s+view.ty-sy)<14)return {k:sel.k,id:o.id,v:i};
    for(i=0;i<o.pts.length-(sel.k==='area'?0:1);i++){var a=o.pts[i],b=o.pts[(i+1)%o.pts.length];if(Math.hypot((a[0]+b[0])/2*s+view.tx-sx,(a[1]+b[1])/2*s+view.ty-sy)<12)return {k:sel.k,id:o.id,mid:i};}}
  for(i=P.devices.length-1;i>=0;i--){d=P.devices[i];var b2=6.2*symM()*s<5.5||mode==='ori'?null:labelBox(d,s);if(b2&&Math.abs(b2.cx+view.tx-sx)<b2.w/2+4&&Math.abs(b2.cy+view.ty-sy)<b2.h/2+6)return {k:'dev',id:d.id,lab:1};}
  for(i=0;i<(P.texts||[]).length;i++){var tq=P.texts[i],tb2=textBox(tq,s);if(sx>tq.x*s+view.tx-6&&sx<tq.x*s+view.tx+tb2.w+6&&Math.abs(tq.y*s+view.ty-sy)<tb2.h/2+6)return {k:'text',id:tq.id};}
  if(P.kind!=='situ'&&mode!=='ori'||P.kind!=='situ'){var sn=secNrs();for(i=0;i<sn.length;i++){var cq=secCenter(sn[i]);if(Math.hypot(cq[0]*s+view.tx-sx,cq[1]*s+view.ty-sy)<Math.max(12,9*symM()*s))return {k:'sec',sec:sn[i]};}}
  var best=null,bd=tol;for(i=0;i<P.devices.length;i++){d=P.devices[i];if(!visDev(d,mode==='ori'))continue;var dd=Math.hypot(d.x*s+view.tx-sx,d.y*s+view.ty-sy);if(dd<bd){bd=dd;best={k:'dev',id:d.id};}}
  if(best)return best;
  for(i=(P.clips||[]).length-1;i>=0;i--){o=P.clips[i];if(!o.gone&&w[0]>=o.x&&w[0]<=o.x+o.w&&w[1]>=o.y&&w[1]<=o.y+o.h)return {k:'clip',id:o.id};}
  if(!P.hideCable&&mode!=='ori')for(i=0;i<P.cables.length;i++){o=P.cables[i];for(var j=1;j<o.pts.length;j++)if(segDist(w[0],w[1],o.pts[j-1],o.pts[j])*s<9)return {k:'cable',id:o.id};}
  for(i=0;i<(P.roads||[]).length;i++){o=P.roads[i];for(var j2=1;j2<o.pts.length;j2++)if(segDist(w[0],w[1],o.pts[j2-1],o.pts[j2])<(o.w||6)/2)return {k:'road',id:o.id};}
  for(i=P.areas.length-1;i>=0;i--)if(inPoly(w[0],w[1],P.areas[i].pts))return {k:'area',id:P.areas[i].id};
  return null;}
function snapPt(w,forCable){var s=view.s,best=null,bd=14/s;
  function t(q){var d=Math.hypot(q[0]-w[0],q[1]-w[1]);if(d<bd){bd=d;best=[q[0],q[1]];}}
  if(forCable)P.devices.forEach(function(d){if(d.type!=='pil')t([d.x,d.y]);});
  P.areas.forEach(function(a){a.pts.forEach(t);});
  if(best)return best;
  if(draft&&draft.pts.length){var p=draft.pts[draft.pts.length-1],dx=w[0]-p[0],dy=w[1]-p[1],ang=Math.abs(Math.atan2(dy,dx))*180/Math.PI;
    if(ang<7||ang>173)return [w[0],p[1]];if(Math.abs(ang-90)<7)return [p[0],w[1]];}
  return w;}

/* ---------- verktyg ---------- */
function toggleCable(){P.hideCable=!P.hideCable;if(P.hideCable&&sel&&sel.k==='cable')sel=null;commit();toast(P.hideCable?'Kabeln är dold, även i PDF och DXF.':'Kabeln visas igen.');}
function setTool(t){if(draft)draft=null;measure=null;chain=null;if(t!=='select')cmpOn=false;if(t!=='multi')msel=[];if(t==='chain'&&P.hideCable){P.hideCable=false;save();}if(t==='cable'&&P.hideCable){P.hideCable=false;save();}tool=t;$('pal').classList.toggle('open',t==='place');
  document.querySelectorAll('#tools .btn[data-tool]').forEach(function(b){b.classList.toggle('on',b.dataset.tool===t);});
  if(t!=='select'&&t!=='place')sel=null;refresh();}
function nextAddr(type,loop){var g=grp({type:type});if(!g)return null;var base=g===2?201:1,used={};allDevs().forEach(function(d){if(grp(d)===g&&(d.loop||1)===loop&&d.addr!=null)used[d.addr]=1;});var n=base;while(used[n])n++;return n;}
function placeAt(w){var d={id:uid('d'),type:placeType,x:w[0],y:w[1],note:''};newAddr(d);if(placeType==='pil')d.rot=0;P.devices.push(d);sel={k:'dev',id:d.id};commit();}
function finishDraft(){if(!draft)return;var d=draft;draft=null;hover=null;
  if(d.k==='area'&&d.pts.length>=3){var nr=lastSec||1;secMeta(nr);var a={id:uid('a'),sec:nr,pts:d.pts};P.areas.push(a);sel={k:'area',id:a.id};tab='prop';commit();openPanel();}
  else if(d.k==='road'&&d.pts.length>=2){ask('Vägens namn','Namnet skrivs längs vägen.','',function(v){P.roads=P.roads||[];var r={id:uid('r'),pts:d.pts,name:String(v||'').trim(),w:6};P.roads.push(r);setTool('select');sel={k:'road',id:r.id};commit();});refresh();}
  else if(d.k==='cable'&&d.pts.length>=2){var cb={id:uid('c'),loop:1,pts:d.pts};P.cables.push(cb);sel={k:'cable',id:cb.id};commit();}
  else refresh();}
var CIE=[
 {n:'Notifier ID3000',loops:8,maxUnits:198,det:99,mod:99,note:'2 till 8 slingor. 99 detektorer och 99 övriga enheter (larmknappar, moduler, larmdon) per slinga, 198 totalt. Uppgift från Notifiers produktblad.'},
 {n:'Notifier NFS2-8, konventionell',loops:8,maxUnits:32,note:'Finns med 2, 4 eller 8 sektioner, ändra antalet om du har en mindre. Högst 32 konventionella enheter per sektion. Välj också System: Konventionellt under Ritning. Uppgift från Honeywells produktsida.'},
 {n:'Schneider Esmi FX/FDP, Apollo/Essentia',maxUnits:126,note:'126 adresser per slinga med slingkort ALCB/ALC2 (ACC i FX101). Högst 4 slingkort per central. Antal slingor per kort är inte belagt, fyll i själv. Uppgift från Schneider Electric.'},
 {n:'Schneider Esmi FX/FDP, System Sensor',maxUnits:318,det:159,mod:159,note:'159 + 159 adresser per slinga med slingkort SLC. Högst 4 slingkort per central. Antal slingor per kort är inte belagt, fyll i själv. Uppgift från Schneider Electric.'},
 {n:'Consilium Terra One',loops:1,note:'En adresserbar slinga. Antal adresser på slingan är inte belagt, fyll i från databladet. Uppgift från Consiliums datablad.'}];
var lastSec=1,chain=null,msel=[],ORIG={},cmpOn=false;
function origSet(pid,canvas,mpp,off){var src=canvas.toDataURL('image/jpeg',0.6),im=new Image();ORIG[pid]={w:canvas.width,h:canvas.height,mpp:mpp,off:off||[0,0],im:null};im.onload=function(){if(ORIG[pid])ORIG[pid].im=im;};im.src=src;}
function mHas(id){return msel.indexOf(id)>=0;}
function mSnap(){var X={a:[],t:[],k:[],c:[],s:[]},sd={};P.areas.forEach(function(a){if(mHas(a.id)){X.a.push([a.id,a.pts.map(function(q){return [q[0],q[1]];})]);if(P.secPos&&P.secPos[a.sec])sd[a.sec]=1;}});(P.texts||[]).forEach(function(t){if(mHas(t.id))X.t.push([t.id,t.x,t.y]);});(P.clips||[]).forEach(function(q){if(mHas(q.id))X.k.push([q.id,q.x,q.y]);});P.cables.forEach(function(c){if(mHas(c.id))X.c.push([c.id,c.pts.map(function(q){return [q[0],q[1]];})]);});
  msel.forEach(function(id){if(String(id).indexOf('sec:')===0){var n=+String(id).slice(4),ex=P.secPos&&P.secPos[n],all=P.areas.filter(function(a){return a.sec===n;}).every(function(a){return mHas(a.id);});if(ex||!all)sd[n]=1;}});Object.keys(sd).forEach(function(n){var ce=secCenter(+n);X.s.push([+n,ce[0],ce[1]]);});return X;}
function mMove(X,dx,dy){if(!X)return;function byId(l,id){for(var i=0;i<l.length;i++)if(l[i].id===id)return l[i];return null;}
  X.a.forEach(function(q){var o=byId(P.areas,q[0]);if(o)o.pts=q[1].map(function(v){return [v[0]+dx,v[1]+dy];});});X.t.forEach(function(q){var o=byId(P.texts||[],q[0]);if(o){o.x=q[1]+dx;o.y=q[2]+dy;}});X.k.forEach(function(q){var o=byId(P.clips||[],q[0]);if(o){o.x=q[1]+dx;o.y=q[2]+dy;}});X.c.forEach(function(q){var o=byId(P.cables,q[0]);if(o)o.pts=q[1].map(function(v){return [v[0]+dx,v[1]+dy];});});
  if(X.s.length){P.secPos=P.secPos||{};X.s.forEach(function(q){P.secPos[q[0]]=[q[1]+dx,q[2]+dy];});}}
function mBand(x0,y0,x1,y1){function inb(q){return q[0]>=x0&&q[0]<=x1&&q[1]>=y0&&q[1]<=y1;}function add(id){if(!mHas(id))msel.push(id);}
  P.areas.forEach(function(a){if(a.pts.every(inb))add(a.id);});(P.texts||[]).forEach(function(t){if(inb([t.x,t.y]))add(t.id);});(P.clips||[]).forEach(function(q){if(!q.gone&&inb([q.x+q.w/2,q.y+q.h/2]))add(q.id);});if(!P.hideCable)P.cables.forEach(function(c){if(c.pts.every(inb))add(c.id);});if(P.kind!=='situ')secNrs().forEach(function(n){if(inb(secCenter(n)))add('sec:'+n);});}
function mAll(){msel=P.devices.map(function(d){return d.id;});mBand(-1e9,-1e9,1e9,1e9);refresh();toast('Allt på bladet är markerat. Dra i en symbol, yta eller text för att flytta alltihop.');}
function mDevs(){return P.devices.filter(function(d){return msel.indexOf(d.id)>=0;});}
function mFix(){P.cables=P.cables.filter(function(c){if(!c.order)return true;var hitc=c.order.some(function(id){return msel.indexOf(id)>=0;})||msel.indexOf(c.start)>=0;return hitc?rebuild(c):true;});}
function mAlign(ax){var D=mDevs();if(D.length<2){toast('Markera minst två symboler.');return;}var m=D.reduce(function(a,d){return a+d[ax];},0)/D.length;D.forEach(function(d){d[ax]=m;});mFix();commit();toast(D.length+' symboler ligger nu på samma '+(ax==='y'?'vågräta':'lodräta')+' linje.');}
function mSpread(){var D=mDevs();if(D.length<3){toast('Markera minst tre symboler.');return;}var xs=D.map(function(d){return d.x;}),ys=D.map(function(d){return d.y;}),ax=(Math.max.apply(null,xs)-Math.min.apply(null,xs))>=(Math.max.apply(null,ys)-Math.min.apply(null,ys))?'x':'y';D.sort(function(a,b){return a[ax]-b[ax];});var a0=D[0][ax],a1=D[D.length-1][ax];D.forEach(function(d,i){d[ax]=a0+(a1-a0)*i/(D.length-1);});mFix();commit();toast('Jämnt avstånd mellan '+D.length+' symboler.');}
function mCopy(){var D=mDevs();var o=Math.max(0.6,12*symM()),N=[];D.forEach(function(d){var q=JSON.parse(JSON.stringify(d));q.id=uid('d');q.x+=o;q.y+=o;delete q.addr;delete q.test;delete q.ai;P.devices.push(q);newAddr(q);N.push(q.id);});(P.clips||[]).slice().forEach(function(q){if(mHas(q.id)&&!q.gone){var k=JSON.parse(JSON.stringify(q));k.id=uid('k');k.x+=o;k.y+=o;delete k.cut;P.clips.push(k);N.push(k.id);}});(P.texts||[]).slice().forEach(function(t){if(mHas(t.id)){var k=JSON.parse(JSON.stringify(t));k.id=uid('t');k.x+=o;k.y+=o;P.texts.push(k);N.push(k.id);}});if(!N.length){toast('Ytor och kablar kopieras inte. Markera symboler, texter eller urklipp.');return;}msel=N;commit();toast(N.length+' kopior. Dra dem på plats.');}
function mDel(){var n=msel.filter(function(id){return String(id).indexOf('sec:')!==0;}).length;if(!n)return;P.devices=P.devices.filter(function(d){return msel.indexOf(d.id)<0;});P.areas=P.areas.filter(function(a){return !mHas(a.id);});P.texts=(P.texts||[]).filter(function(a){return !mHas(a.id);});(P.clips||[]).slice().forEach(function(q){if(mHas(q.id))clipDrop(q);});P.cables=P.cables.filter(function(a){return !mHas(a.id);});P.cables=P.cables.filter(function(c){if(!c.order)return true;return rebuild(c)&&c.order.length>0;});msel=[];commit();toast(n+' föremål borttagna.');}
function chainTap(d){if(!d){toast('Tryck på en symbol.');return;}
  if(!chain){if(d.type==='central'||d.type==='dosa'){chain={start:d.id,cb:null};toast('Start vald. Tryck nu på första enheten.');return;}
    if(!grp(d)){toast('Tryck på en detektor, brandknapp eller ett larmdon.');return;}
    var st=P.devices.filter(function(q){return q.type==='central';})[0]||P.devices.filter(function(q){return q.type==='dosa';})[0];chain={start:st?st.id:d.id,cb:null};
    if(!st){toast('Ingen central finns på bladet, så kabeln börjar i den här enheten. Tryck på nästa.');return;}}
  if(d.id===chain.start){toast('Där börjar kabeln redan.');return;}
  if(!grp(d)){toast('Den symbolen går inte att koppla in på kabeln.');return;}
  var kind=grp(d)===3?'ld':'',cb=null,i;
  if(chain.cb){for(i=0;i<P.cables.length;i++)if(P.cables[i].id===chain.cb)cb=P.cables[i];if(!cb)chain.cb=null;}
  if(!cb){var l=d.loop||1;P.cables=P.cables.filter(function(c){return !((c.loop||1)===l&&(c.kind||'')===kind);});cb={id:uid('c'),loop:l,pts:[],start:chain.start,order:[]};if(kind)cb.kind=kind;else if(sysConv())cb.open=true;P.cables.push(cb);chain.cb=cb.id;chain.kind=kind;}
  if(kind!==chain.kind){toast(kind?'Larmdonen ligger på egen larmdonsslinga. Dra den för sig.':'Den här kabeln är en larmdonsslinga. Tryck på larmdon.');return;}
  i=cb.order.indexOf(d.id);
  if(i>=0){if(i!==cb.order.length-1){toast('Den enheten är redan med på kabeln.');return;}cb.order.pop();}else cb.order.push(d.id);
  if(!cb.order.length){P.cables=P.cables.filter(function(c){return c!==cb;});chain.cb=null;commit();toast('Kabeln är tom. Tryck på första enheten.');return;}
  rebuild(cb);commit();toast(cb.order.length+(cb.order.length>1?' enheter':' enhet')+' på kabeln, '+fmt(lineLen(cb.pts))+' m.'+(cb.kind==='ld'||cb.open?'':' Slingan går tillbaka till starten.'));}
function tap(sx,sy){var w=S2W(sx,sy);
  if(tool==='select'&&svc&&testing){var ht=hit(sx,sy),od=ht&&ht.k==='dev'?get(ht):null;if(od&&testable(od)){setTest(od,!od.test?'ok':od.test.r==='ok'?'fel':od.test.r==='fel'?'ea':null);sel={k:'dev',id:od.id};commit();var nm0=addrStr(od)||TYPES[od.type].n;toast(!od.test?'Markeringen är borttagen.':od.test.r==='ok'?nm0+' provad utan anmärkning. Tryck igen för fel.':od.test.r==='fel'?nm0+' markerad med fel. Tryck igen för ej åtkomlig.':nm0+' markerad som ej åtkomlig.');}return;}
  if(tool==='select'){sel=hit(sx,sy);if(sel&&sel.k==='sec')sel=null;if(sel){delete sel.v;delete sel.mid;delete sel.lab;if(tab!=='prop'){tab='prop';}}refresh();return;}
  if(tool==='multi'){var hm=hit(sx,sy),hi=hm?(hm.k==='sec'?'sec:'+hm.sec:(hm.k==='dev'||hm.k==='area'||hm.k==='text'||hm.k==='clip'||hm.k==='cable')?hm.id:null):null;if(hi){var im=msel.indexOf(hi);if(im>=0)msel.splice(im,1);else msel.push(hi);}else msel=[];refresh();return;}
  if(tool==='chain'){var hc=hit(sx,sy);chainTap(hc&&hc.k==='dev'?get(hc):null);return;}
  if(tool==='place'){placeAt(w);return;}
  if(tool==='text'){ask('Text på ritningen','Texten skrivs i rött, som anmärkningarna på serviceritningen.','',function(v){v=String(v||'').trim();if(!v)return;P.texts=P.texts||[];var t={id:uid('t'),x:w[0],y:w[1],t:v};P.texts.push(t);setTool('select');sel={k:'text',id:t.id};commit();});return;}
  if(tool==='area'||tool==='cable'||tool==='road'){if(!draft)draft={k:tool,pts:[]};var p=snapPt(w,tool==='cable');
    if(tool==='area'&&draft.pts.length>=3&&Math.hypot((draft.pts[0][0]-w[0])*view.s,(draft.pts[0][1]-w[1])*view.s)<16){finishDraft();return;}
    draft.pts.push(p);refresh();return;}
  if(tool==='cloud'||tool==='crop'){if(!draft){draft={k:'measure',pts:[w]};refresh();return;}var ca=draft.pts[0];draft=null;hover=null;
    if(tool==='crop'){cropRect(ca,w);return;}
    var RVc=P.revs||[];P.clouds=P.clouds||[];P.clouds.push({id:uid('m'),a:ca,b:w,rev:RVc.length?RVc[RVc.length-1].nr:''});commit();toast(RVc.length?'Moln för revidering '+RVc[RVc.length-1].nr+' är ritat. Tryck två nya hörn för ett till.':'Molnet är ritat. Lägg till en revidering så får nästa moln dess bokstav.');return;}
  if(tool==='clip'){if(!draft){draft={k:'measure',pts:[w]};refresh();return;}var ka=draft.pts[0];draft=null;hover=null;clipRect(ka,w);return;}
  if(tool==='erase'){if(!draft){draft={k:'measure',pts:[w]};refresh();return;}var ea=draft.pts[0];draft=null;hover=null;eraseRect(ea,w);return;}
  if(tool==='rect4'){if(!draft)draft={k:'rect4',pts:[]};draft.pts.push(w);if(draft.pts.length===4){var pp=draft.pts;draft=null;hover=null;setTool('select');straighten(pp);}else refresh();return;}
  if(tool==='db'){P.db=P.db||[];var ex=null;P.db.forEach(function(q){if(Math.hypot((q.x-w[0])*view.s,(q.y-w[1])*view.s)<22)ex=q;});
    ask('Ljudnivå i dB(A)',ex?'Ändra värdet, eller lämna tomt för att ta bort mätpunkten.':'Skriv in värdet från ljudnivåmätaren på den här platsen.',ex?String(ex.v):'',function(v){var n=parseFloat(String(v).replace(',','.'));if(ex){if(n>0)ex.v=n;else P.db=P.db.filter(function(q){return q!==ex;});}else{if(!(n>0)){toast('Inget värde angavs.');return;}P.db.push({x:w[0],y:w[1],v:n,t:now()});}commit();});return;}
  if(tool==='measure'||tool==='calib'){if(!draft){draft={k:'measure',pts:[w]};measure=null;refresh();return;}
    var a=draft.pts[0];draft=null;hover=null;measure=[a,w];
    if(tool==='calib'){var cur=lineLen(measure);ask('Verkligt avstånd','Ange måttet mellan de två punkterna i meter.',fmt(cur,2),function(v){var r=parseFloat(String(v).replace(',','.'));if(!(r>0)||!(cur>0)){toast('Ogiltigt mått.');return;}scaleAll(r/cur);P.calibrated=true;measure=null;setTool('select');commit();fit();toast('Skalan är kalibrerad.');});}
    refresh();}}
function scaleAll(f){if(P.underlay)P.underlay.mpp*=f;P.areas.forEach(function(a){a.pts.forEach(function(q){q[0]*=f;q[1]*=f;});});P.cables.forEach(function(a){a.pts.forEach(function(q){q[0]*=f;q[1]*=f;});});P.devices.forEach(function(d){d.x*=f;d.y*=f;});(P.clips||[]).forEach(function(q){q.x*=f;q.y*=f;q.w*=f;q.h*=f;if(q.cut)q.cut=q.cut.map(function(v){return v*f;});});}
function delSel(){if(!sel)return;if(sel.k==='dev'){P.devices=P.devices.filter(function(d){return d.id!==sel.id;});P.cables=P.cables.filter(function(c){if(!c.order||c.order.indexOf(sel.id)<0)return true;return rebuild(c);});}if(sel.k==='area')P.areas=P.areas.filter(function(d){return d.id!==sel.id;});if(sel.k==='cable')P.cables=P.cables.filter(function(d){return d.id!==sel.id;});if(sel.k==='road')P.roads=P.roads.filter(function(d){return d.id!==sel.id;});if(sel.k==='text')P.texts=P.texts.filter(function(d){return d.id!==sel.id;});if(sel.k==='clip'){var qc=get(sel);if(qc)clipDrop(qc);}sel=null;commit();}
function renumber(byCable){var G={};P.devices.forEach(function(d){if(!hasAddr(d.type)){delete d.addr;delete d.loop;return;}var g=grp(d);if(sysConv()&&g===1)d.loop=secOf(d)||d.loop||1;if(g){d.loop=d.loop||1;var k=g+'/'+d.loop;(G[k]=G[k]||[]).push(d);}});
  Object.keys(G).forEach(function(k){var g=+k.split('/')[0],l=+k.split('/')[1],n=g===2?201:1,ord=null;
    if(byCable){var cb=P.cables.filter(function(c){return (c.loop||1)===l&&(c.kind==='ld')===(g===3)&&c.order;})[0];if(cb)ord=cb.order;}
    G[k].sort(function(a,b){if(ord){var ia=ord.indexOf(a.id),ib=ord.indexOf(b.id);if(ia<0)ia=1e6;if(ib<0)ib=1e6;if(ia!==ib)return ia-ib;}var sa=secOf(a)||999,sb=secOf(b)||999;return sa-sb||(Math.round(a.y)-Math.round(b.y))||a.x-b.x;}).forEach(function(d){d.addr=n++;});});
  commit();toast(sysConv()?(byCable?'Numren följer nu kabelordningen i varje sektion.':'Enheterna är numrerade om per sektion.'):byCable?'Adresserna följer nu kabelordningen.':'Adresserna är omnumrerade per slinga och sektion.');}
/* ---------- sök adress, ålder ---------- */
function findAddr(q){q=String(q||'').trim();if(!q)return;var m=q.match(/^[Ll]?\s*(\d{1,2})\s*[.:\/ -]\s*(\d{1,3})$/),m2=q.match(/^(\d{1,3})$/),hits=[];
  allPlans().forEach(function(pl){pl.devices.forEach(function(d){if(d.addr==null)return;if(m?((d.loop||1)===+m[1]&&d.addr===+m[2]):m2?d.addr===+m2[1]:addrStr(d).toLowerCase()===q.toLowerCase())hits.push({pid:pl.pid,id:d.id,x:d.x,y:d.y,a:addrStr(d)});});});
  if(!hits.length){toast('Hittar ingen enhet med adress '+q+'.');return;}var hgo=hits[0];sheetView='plan';activate(hgo.pid);setTool('select');sel={k:'dev',id:hgo.id};tab='prop';refresh();focusOn([hgo.x,hgo.y]);
  if(window.innerWidth<821)$('side').classList.remove('open');toast(hgo.a+' på blad '+nrMap()[hgo.pid]+(hits.length>1?'. '+hits.length+' enheter matchar, skriv slinga.adress för att välja rätt.':'.'));}
function searchRow(b){var i=h('input',{type:'search',placeholder:'t.ex. 01.012',inputmode:'decimal',autocomplete:'off',style:'flex:1;min-width:0;border:1px solid var(--line);border-radius:5px;padding:7px;background:var(--bg);font-size:16px'});i.addEventListener('keydown',function(e){if(e.key==='Enter')findAddr(i.value);});b.appendChild(h('div',{class:'row'},[h('label',{text:'Sök adress'}),i,btn('Visa',function(){findAddr(i.value);})]));}
function ageList(){var y0=new Date().getFullYear(),L=[],NMa=nrMap();allPlans().forEach(function(pl){pl.devices.forEach(function(d){var g=TYPES[d.type].g;if(g!=='rök'&&g!=='värme')return;L.push({d:d,blad:NMa[pl.pid],age:d.year?y0-d.year:null});});});return L.sort(function(a,b){return (b.age==null?-1:b.age)-(a.age==null?-1:a.age);});}

/* ---------- AI-tolkning av gammal ritning (förslag som granskas) ---------- */
var SAMPLE=null,aiBusy=null,aiCtl=null;
var AI_PROMPT='Bilden är ett utsnitt ur en svensk brandlarmsritning (service- eller orienteringsritning). Hitta varje brandlarmssymbol i utsnittet.\n\nSvara med enbart en JSON-array. Varje element har formen {"t": typ, "x": heltal 0-1000, "y": heltal 0-1000, "a": text}. x och y är symbolens mittpunkt i promille av bildens bredd respektive höjd, räknat från övre vänstra hörnet. "a" är adress- eller sektionsmärkningen som står intill symbolen, till exempel "01.012" eller "3:5", och tom sträng om ingen finns.\n\nTillåtna typer:\n"rd" rökdetektor (ofta cirkel med kryss, eller märkt RD, R, OR)\n"vd" värmedetektor (ofta kryss, eller märkt VD, V, TD)\n"knapp" brandknapp eller larmknapp (ofta fyrkant med cirkel, eller LK)\n"larmdon" siren, klocka eller summer\n"blixt" blixtljus\n"kombi" siren med blixtljus\n"central" brandlarmscentral eller centralapparat (CA, BC, CIE)\n"io" adressmodul, I/O-enhet eller styrning\n"magnet" dörrmagnet\n"nyckel" nyckelskåp\n\nOm ritningen har en symbolförklaring i utsnittet, följ den, men ta inte med symbolerna i själva förklaringen. Ta bara med symboler du är säker på. Möbler, sanitet, dörrar, mått och vanlig text är inte brandlarmssymboler. Finns inga symboler svarar du [].\n\nExempel: [{"t":"rd","x":512,"y":230,"a":"01.004"},{"t":"knapp","x":90,"y":870,"a":""}]';
function aiTiles(){var u=P.underlay,T=1100,ov=140,nx=Math.max(1,Math.ceil((u.w-ov)/(T-ov))),ny=Math.max(1,Math.ceil((u.h-ov)/(T-ov))),tw=Math.ceil((u.w+ov*(nx-1))/nx),th=Math.ceil((u.h+ov*(ny-1))/ny),out=[];
  for(var j=0;j<ny;j++)for(var i=0;i<nx;i++){var x0=Math.min(u.w-tw,Math.max(0,i*(tw-ov))),y0=Math.min(u.h-th,Math.max(0,j*(th-ov)));out.push({x0:x0,y0:y0,w:tw,h:th});}return out;}
function aiApply(list,t){var u=P.underlay,n=0;if(!Array.isArray(list))return 0;list.forEach(function(q){if(!q||!TYPES[q.t]||!(q.x>=0&&q.x<=1000&&q.y>=0&&q.y<=1000))return;var x=(t.x0+q.x/1000*t.w)*u.mpp,y=(t.y0+q.y/1000*t.h)*u.mpp,g=TYPES[q.t].g;
    if(P.devices.some(function(d){return TYPES[d.type].g===g&&Math.hypot(d.x-x,d.y-y)<0.45;}))return;
    var d={id:uid('d'),type:q.t,x:x,y:y,note:'',ai:true},a=String(q.a||'').trim().slice(0,24);if(hasAddr(q.t)){d.loop=1;var m=a.match(/^(\d{1,2})\s*[.:\/-]\s*(\d{1,3})$/);
      if(m&&!allDevs().some(function(e){return grp(e)===grp(d)&&(e.loop||1)===+m[1]&&e.addr===+m[2];})){d.loop=Math.max(1,+m[1]);d.addr=+m[2];}else newAddr(d);}
    if(a)d.note='Gammal märkning: '+a;P.devices.push(d);n++;});return n;}
function aiRead(all){all=all===true;if(!SAMPLE){toast('AI-tolkningen fungerar bara när programmet öppnas inne i Claude, inte på webbsidan. Använd PDF-inläsningen eller Skanna efter symboler här.');return;}if(!all&&(sheetView!=='plan'||!P.underlay||!img)){toast('Välj ett planblad och lägg in den gamla ritningen först.');return;}if(aiBusy)return;
  var PIDS=all?allPlans().filter(function(q){return q.underlay&&q.kind!=='situ';}).map(function(q){return q.pid;}):[P.pid];if(!PIDS.length){toast('Inget blad har någon ritning inlagd.');return;}
  var tiles=[],found=0,stop='',pi=0;aiCtl=new AbortController();aiBusy={i:0,n:1};refresh();
  (async function(){var lim=null;try{lim=await SAMPLE.limits();}catch(e){}
    if(!lim||!lim.images){stop='Den här visningen kan inte skicka bilder till Claude.';}
    else for(pi=0;pi<PIDS.length&&!stop;pi++){if(P.pid!==PIDS[pi]||sheetView!=='plan')showSheet('plan',PIDS[pi]);for(var wt=0;wt<40&&!img;wt++)await new Promise(function(r){setTimeout(r,100);});if(!img||!P.underlay)continue;tiles=aiTiles();aiBusy={i:0,n:tiles.length,b:all?(pi+1)+'/'+PIDS.length:''};
     for(var i=0;i<tiles.length&&!stop;i++){var t=tiles[i];aiBusy.i=i+1;refresh();
      var c=document.createElement('canvas');c.width=t.w;c.height=t.h;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,t.w,t.h);x.drawImage(img,t.x0,t.y0,t.w,t.h,0,0,t.w,t.h);
      var d=x.getImageData(0,0,t.w,t.h).data,dk=0;for(var k=0;k<d.length;k+=64)if(d[k]<120)dk++;if(dk<d.length/64*0.002)continue;
      var blob=await new Promise(function(r){c.toBlob(r,'image/jpeg',0.9);});
      try{var res=await SAMPLE.json(AI_PROMPT,{images:[blob],modelTier:'complex',signal:aiCtl.signal});found+=aiApply(res,t);draw();}
      catch(e){var cd=e&&e.code;if(cd==='cancelled')stop='Tolkningen stoppades.';else if(cd==='not_granted'||cd==='sampling_disabled'||cd==='not_declared'||cd==='images_unavailable')stop='Claude får inte användas i den här visningen.';else if(cd==='rate_limited')stop='Gränsen för användning är nådd just nu. Försök igen senare.';else if(cd==='session_expired')stop='Du behöver logga in igen.';}}}
    aiBusy=null;aiCtl=null;if(found)commit();else refresh();toast((stop?stop+' ':'')+(found?found+' förslag inlagda. Granska dem mot originalet och godkänn under Service.':'Inga symboler hittades.'));})();}

/* ---------- detektorbehov och automatisk placering ---------- */
function layout(pts,R,cap){var A=polyArea(pts),bb=bbox(pts),st=Math.max(0.25,Math.sqrt(A)/26),S=[],x,y;
  for(x=bb[0]+st/2;x<bb[2];x+=st)for(y=bb[1]+st/2;y<bb[3];y+=st)if(inPoly(x,y,pts))S.push([x,y,edgeDist(x,y,pts)]);
  if(!S.length){var c0=centroid(pts);return [c0];}
  var good=S.filter(function(q){return q[2]>=0.5;});if(!good.length)good=S;
  for(var k=Math.max(1,Math.ceil(A/cap));k<=60;k++){var C=[good.slice().sort(function(a,b){return b[2]-a[2];})[0].slice(0,2)];
    while(C.length<k){var far=null,fd=-1;good.forEach(function(q){var m=1e9;C.forEach(function(c){m=Math.min(m,Math.hypot(q[0]-c[0],q[1]-c[1]));});if(m>fd){fd=m;far=q;}});C.push([far[0],far[1]]);}
    for(var it=0;it<14;it++){var sum=C.map(function(){return [0,0,0];});S.forEach(function(q){var bi=0,bd=1e9;C.forEach(function(c,i){var d=Math.hypot(q[0]-c[0],q[1]-c[1]);if(d<bd){bd=d;bi=i;}});sum[bi][0]+=q[0];sum[bi][1]+=q[1];sum[bi][2]++;});
      C=C.map(function(c,i){if(!sum[i][2])return c;var mx=sum[i][0]/sum[i][2],my=sum[i][1]/sum[i][2],best=null,bd=1e9;good.forEach(function(q){var d=Math.hypot(q[0]-mx,q[1]-my);if(d<bd){bd=d;best=q;}});return [best[0],best[1]];});}
    var worst=0;S.forEach(function(q){var m=1e9;C.forEach(function(c){m=Math.min(m,Math.hypot(q[0]-c[0],q[1]-c[1]));});if(m>worst)worst=m;});
    if(worst<=R-st*0.75)return C;}
  return C;}
function needOf(a){return {rd:layout(a.pts,10,100).length,vd:layout(a.pts,5,30).length};}
function autoDetect(){var n=0,rooms=0;P.areas.forEach(function(a){var has=P.devices.some(function(d){var g=TYPES[d.type].g;return (g==='rök'||g==='värme')&&inPoly(d.x,d.y,a.pts);});if(has||polyArea(a.pts)<=1)return;rooms++;
    layout(a.pts,10,100).forEach(function(c){P.devices.push({id:uid('d'),type:'rd',x:c[0],y:c[1],note:''});newAddr(P.devices[P.devices.length-1]);n++;});});
  if(!n){toast(P.areas.length?'Alla ytor har redan detektorer.':'Rita eller skapa ytor först, så räknar programmet ut detektorerna.');return;}
  sel=null;commit();toast(n+' rökdetektorer placerade i '+rooms+' rum. Byt typ där värmedetektor passar bättre, till exempel i kök.');}

/* ---------- automatisk kabelväg ---------- */
function manh(a,b){return Math.abs(a.x-b.x)+Math.abs(a.y-b.y);}
function tour(nodes,closed){var n=nodes.length,a=[nodes[0]],rest=nodes.slice(1);
  while(rest.length){var last=a[a.length-1],bi=0,bd=1e9;rest.forEach(function(q,i){var d=manh(last,q);if(d<bd){bd=d;bi=i;}});a.push(rest.splice(bi,1)[0]);}
  var imp=true,it=0;while(imp&&it++<300){imp=false;for(var i=1;i<n-1;i++)for(var j=i+1;j<n;j++){var A=a[i-1],B=a[i],C=a[j],Dn=j+1<n?a[j+1]:(closed?a[0]:null),dl=manh(A,C)-manh(A,B)+(Dn?manh(B,Dn)-manh(C,Dn):0);
    if(dl<-1e-6){var seg=a.slice(i,j+1).reverse();for(var k=0;k<seg.length;k++)a[i+k]=seg[k];imp=true;}}}
  return a;}
function orth(a,closed){var pts=[[a[0].x,a[0].y]];function to(q){var p=pts[pts.length-1];if(Math.abs(q.x-p[0])>0.01&&Math.abs(q.y-p[1])>0.01)pts.push([q.x,p[1]]);pts.push([q.x,q.y]);}for(var i=1;i<a.length;i++)to(a[i]);if(closed)to(a[0]);return pts;}
function eolPos(c){var n=c.pts.length;if(n<2)return null;var a=c.pts[n-1],b=c.pts[n-2],l=Math.hypot(a[0]-b[0],a[1]-b[1])||1,o=7.5*symM();return [a[0]+(a[0]-b[0])/l*o,a[1]+(a[1]-b[1])/l*o];}
function devById(id){for(var i=0;i<P.devices.length;i++)if(P.devices[i].id===id)return P.devices[i];return null;}
function rebuild(c){var st=devById(c.start);if(!st||!c.order)return false;var a=[st];c.order=c.order.filter(function(id){var d=devById(id);if(d)a.push(d);return !!d;});if(a.length<2)return false;c.pts=orth(a,c.kind!=='ld'&&!c.open);return true;}
function follow(o,ox,oy){P.cables.forEach(function(c){if(c.order&&(c.start===o.id||c.order.indexOf(o.id)>=0)&&rebuild(c))return;c.pts.forEach(function(q){if(Math.hypot(q[0]-ox,q[1]-oy)<0.06){q[0]=o.x;q[1]=o.y;}});});}
function autoRoute(){var starts=P.devices.filter(function(d){return d.type==='central';});if(!starts.length)starts=P.devices.filter(function(d){return d.type==='dosa';});
  if(!starts.length){toast('Placera först en brandlarmscentral eller kopplingsdosa där slingorna ska börja.');return;}
  var st=starts[0],made=0,tot=0,G={};P.devices.forEach(function(d){var g=grp(d);if(!g)return;var k=(g===3?'ld':'')+'/'+(d.loop||1);(G[k]=G[k]||[]).push(d);});
  Object.keys(G).forEach(function(k){var kind=k.split('/')[0],l=+k.split('/')[1],closed=kind!=='ld'&&!sysConv(),a=tour([st].concat(G[k]),closed),pts=orth(a,closed);
    P.cables=P.cables.filter(function(c){return !((c.loop||1)===l&&(c.kind||'')===kind);});var cb={id:uid('c'),loop:l,pts:pts,start:st.id,order:a.slice(1).map(function(d){return d.id;})};if(kind)cb.kind=kind;else if(!closed)cb.open=true;P.cables.push(cb);made++;tot+=lineLen(pts);});
  if(!made){toast('Det finns inga adresserade enheter att dra kabel till.');return;}
  sel=null;commit();toast(made+(made>1?' kabelvägar skapade':' kabelväg skapad')+', totalt '+fmt(tot)+' m. Ångra för att gå tillbaka.');}

/* ---------- automatisk sektionering ur underlaget ---------- */
function findRooms(){var u=P.underlay,W=Math.min(1100,u.w),f=W/u.w,H=Math.round(u.h*f),m=u.mpp/f,N=W*H,i,x,y,k;
  var c=document.createElement('canvas');c.width=u.w;c.height=u.h;var g2=c.getContext('2d');g2.fillStyle='#fff';g2.fillRect(0,0,u.w,u.h);g2.drawImage(img,0,0,u.w,u.h);var d=g2.getImageData(0,0,u.w,u.h).data;
  /* mörkaste bildpunkten i varje ruta, så att tunna linjer inte försvinner vid förminskning */
  var dark=new Uint8Array(N);for(y=0;y<u.h;y++){var ty=Math.min(H-1,Math.floor(y*f));for(x=0;x<u.w;x++){i=(y*u.w+x)*4;if((d[i]*3+d[i+1]*6+d[i+2])/10<165)dark[ty*W+Math.min(W-1,Math.floor(x*f))]=1;}}
  /* förtjocka linjer så att dubbla vägglinjer och små glapp hänger ihop */
  var r1=Math.max(1,Math.round(0.03/m)),tmp=new Uint8Array(N),run;
  for(y=0;y<H;y++){run=0;for(x=-r1;x<W;x++){if(x+r1<W&&dark[y*W+x+r1])run=2*r1+1;if(x>=0){tmp[y*W+x]=run>0?1:0;}run--;}}
  for(x=0;x<W;x++){run=0;for(y=-r1;y<H;y++){if(y+r1<H&&tmp[(y+r1)*W+x])run=2*r1+1;if(y>=0){dark[y*W+x]=run>0?1:0;}run--;}}
  /* behåll bara stora sammanhängande linjestrukturer (väggar); möbler, text och symboler faller bort */
  var lab=new Int32Array(N),st=new Int32Array(N),comps=[],n=0;
  function flood(start,id,test){var sp=0,cnt=0,x0=W,y0=H,x1=0,y1=0,edge=false;st[sp++]=start;lab[start]=id;while(sp){var p=st[--sp],px=p%W,py=(p-px)/W;cnt++;if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py;if(px===0||py===0||px===W-1||py===H-1)edge=true;
      if(px>0&&!lab[p-1]&&test(p-1)){lab[p-1]=id;st[sp++]=p-1;}if(px<W-1&&!lab[p+1]&&test(p+1)){lab[p+1]=id;st[sp++]=p+1;}if(py>0&&!lab[p-W]&&test(p-W)){lab[p-W]=id;st[sp++]=p-W;}if(py<H-1&&!lab[p+W]&&test(p+W)){lab[p+W]=id;st[sp++]=p+W;}}
    return {id:id,n:cnt,x0:x0,y0:y0,x1:x1,y1:y1,edge:edge};}
  for(i=0;i<N;i++)if(dark[i]&&!lab[i])comps.push(flood(i,++n,function(q){return dark[q]===1;}));
  if(!comps.length)return [];
  var keep=comps.filter(function(q){return Math.hypot(q.x1-q.x0,q.y1-q.y0)*m>=4.5;});
  /* ritningsram med namnruta: stor, men nästan tom i mitten */
  if(keep.length>1){var fr=keep.filter(function(q){if(!(q.x1-q.x0>W*0.8&&q.y1-q.y0>H*0.8))return false;var mxx=Math.round((q.x1-q.x0)*0.15),myy=Math.round((q.y1-q.y0)*0.15),inner=0;
      for(var yy=q.y0+myy;yy<=q.y1-myy;yy++)for(var xx=q.x0+mxx;xx<=q.x1-mxx;xx++)if(lab[yy*W+xx]===q.id)inner++;return inner<q.n*0.2;});keep=keep.filter(function(q){return fr.indexOf(q)<0;});}
  var ok={};keep.forEach(function(q){ok[q.id]=1;});var wall=new Uint8Array(N);for(i=0;i<N;i++)wall[i]=lab[i]&&ok[lab[i]]?1:0;
  var dist=new Uint16Array(N),INF=60000;
  function chamfer(){for(i=0;i<N;i++)dist[i]=wall[i]?0:INF;
    for(y=0;y<H;y++)for(x=0;x<W;x++){i=y*W+x;if(!dist[i])continue;var v=dist[i];if(x>0)v=Math.min(v,dist[i-1]+3);if(y>0){v=Math.min(v,dist[i-W]+3);if(x>0)v=Math.min(v,dist[i-W-1]+4);if(x<W-1)v=Math.min(v,dist[i-W+1]+4);}dist[i]=v;}
    for(y=H-1;y>=0;y--)for(x=W-1;x>=0;x--){i=y*W+x;if(!dist[i])continue;var v2=dist[i];if(x<W-1)v2=Math.min(v2,dist[i+1]+3);if(y<H-1){v2=Math.min(v2,dist[i+W]+3);if(x<W-1)v2=Math.min(v2,dist[i+W+1]+4);if(x>0)v2=Math.min(v2,dist[i+W-1]+4);}dist[i]=v2;}}
  chamfer();
  /* utsidan: allt som nås från bildkanten utan att passera öppningar smalare än ca 2,6 m; läggs till som vägg */
  var Re=Math.max(3,Math.round(1.3/m)),q0=new Int32Array(N),dep=new Uint16Array(N),qh=0,qt=0;lab.fill(0);n=0;
  for(i=0;i<N;i++)if(dist[i]>Re*3&&!lab[i]){var co0=flood(i,++n,function(q){return dist[q]>Re*3;});if(!co0.edge){/* inre kärna, nollställs nedan */}else ok['e'+n]=1;}
  for(i=0;i<N;i++){if(lab[i]&&ok['e'+lab[i]]){q0[qt++]=i;dep[i]=1;}}
  while(qh<qt){var p=q0[qh++],px=p%W,py=(p-px)/W,dd=dep[p];if(dd>Re+3)continue;
    if(px>0&&!dep[p-1]&&!wall[p-1]){dep[p-1]=dd+1;q0[qt++]=p-1;}if(px<W-1&&!dep[p+1]&&!wall[p+1]){dep[p+1]=dd+1;q0[qt++]=p+1;}if(py>0&&!dep[p-W]&&!wall[p-W]){dep[p-W]=dd+1;q0[qt++]=p-W;}if(py<H-1&&!dep[p+W]&&!wall[p+W]){dep[p+W]=dd+1;q0[qt++]=p+W;}}
  for(i=0;i<N;i++)if(dep[i])wall[i]=1;
  chamfer();
  /* rumskärnor där det är mer än ca 0,45 m till vägg (stänger dörröppningar), som sedan växer ut till väggarna */
  var R=Math.max(2,Math.round(0.42/m))*3;lab.fill(0);var cores=[];n=0;
  for(i=0;i<N;i++)if(dist[i]>R&&!lab[i])cores.push(flood(i,++n,function(q){return dist[q]>R;}));
  qh=0;qt=0;for(i=0;i<N;i++)if(lab[i])q0[qt++]=i;
  while(qh<qt){var p2=q0[qh++],px2=p2%W,py2=(p2-px2)/W,L=lab[p2];if(px2>0&&!lab[p2-1]&&!wall[p2-1]){lab[p2-1]=L;q0[qt++]=p2-1;}if(px2<W-1&&!lab[p2+1]&&!wall[p2+1]){lab[p2+1]=L;q0[qt++]=p2+1;}if(py2>0&&!lab[p2-W]&&!wall[p2-W]){lab[p2-W]=L;q0[qt++]=p2-W;}if(py2<H-1&&!lab[p2+W]&&!wall[p2+W]){lab[p2+W]=L;q0[qt++]=p2+W;}}
  if(window.__dbg)window.__dbg={W:W,H:H,wall:Array.from(wall),dep:Array.from(dep),lab:Array.from(lab),dark:Array.from(dark)};
  var rooms=[],D8=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  cores.forEach(function(co){var id=co.id,cnt=0,ext=0,x0=W,y0=H,x1=0,y1=0,start=-1,pad=R+4;
    for(var yy=Math.max(0,co.y0-pad);yy<=Math.min(H-1,co.y1+pad);yy++)for(var xx=Math.max(0,co.x0-pad);xx<=Math.min(W-1,co.x1+pad);xx++)if(lab[yy*W+xx]===id){cnt++;if((xx>0&&dep[yy*W+xx-1])||(xx<W-1&&dep[yy*W+xx+1])||(yy>0&&dep[(yy-1)*W+xx])||(yy<H-1&&dep[(yy+1)*W+xx]))ext++;if(start<0)start=yy*W+xx;if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(yy<y0)y0=yy;if(yy>y1)y1=yy;}
    var area=cnt*m*m;if(area<1.2||start<0)return;if(x1-x0>W*0.92&&y1-y0>H*0.92)return;if(ext>0.5*Math.sqrt(cnt))return;
    /* fyll igen inbuktningar efter möbler (upp till ca 1,8 m breda) och följ sedan ytterkanten */
    var rc=Math.max(2,Math.round(0.9/m)),pd=rc+2,w=x1-x0+1+2*pd,hh=y1-y0+1+2*pd,M=new Uint8Array(w*hh),T2=new Uint8Array(w*hh),a2,b2,run2;
    for(var yy2=y0;yy2<=y1;yy2++)for(var xx2=x0;xx2<=x1;xx2++)if(lab[yy2*W+xx2]===id)M[(yy2-y0+pd)*w+xx2-x0+pd]=1;
    function boxd(src,dst,inv){for(a2=0;a2<hh;a2++){run2=0;for(b2=-rc;b2<w;b2++){if(b2+rc<w&&(src[a2*w+b2+rc]^inv))run2=2*rc+1;if(b2>=0)T2[a2*w+b2]=run2>0?1:0;run2--;}}
      for(b2=0;b2<w;b2++){run2=0;for(a2=-rc;a2<hh;a2++){if(a2+rc<hh&&T2[(a2+rc)*w+b2])run2=2*rc+1;if(a2>=0)dst[a2*w+b2]=(run2>0?1:0)^inv;run2--;}}}
    var Dm=new Uint8Array(w*hh),Cm=new Uint8Array(w*hh);boxd(M,Dm,0);boxd(Dm,Cm,1);for(a2=0;a2<w*hh;a2++)if(M[a2])Cm[a2]=1;
    start=-1;for(a2=0;a2<w*hh;a2++)if(Cm[a2]){start=a2;break;}if(start<0)return;
    var pts=[],cx=start%w,cy=(start-cx)/w,sx=cx,sy=cy,dir=5,guard=0;pts.push([cx,cy]);
    while(guard++<w*hh*4){var moved=false;for(k=0;k<8;k++){var nd=(dir+k)%8,nx=cx+D8[nd][0],ny=cy+D8[nd][1];if(nx>=0&&ny>=0&&nx<w&&ny<hh&&Cm[ny*w+nx]){cx=nx;cy=ny;pts.push([cx,cy]);dir=(nd+5)%8;moved=true;break;}}
      if(!moved)break;var L2=pts.length;if(L2>3&&pts[L2-2][0]===sx&&pts[L2-2][1]===sy&&cx===pts[1][0]&&cy===pts[1][1]){pts.pop();pts.pop();break;}}
    if(pts.length<8)return;pts=pts.map(function(q){return [q[0]+x0-pd,q[1]+y0-pd];});
    var poly=simplify(pts,Math.max(1.5,0.14/m)).map(function(q){return [(q[0]+0.5)/f*u.mpp,(q[1]+0.5)/f*u.mpp];});
    if(poly.length>=3)rooms.push({pts:poly,area:area,bb:bbox(poly)});});
  return rooms;}
function simplify(pts,tol){function dp(a,b,out){var mxd=0,mi=-1;for(var i=a+1;i<b;i++){var dd=segDist(pts[i][0],pts[i][1],pts[a],pts[b]);if(dd>mxd){mxd=dd;mi=i;}}if(mxd>tol){dp(a,mi,out);out.push(pts[mi]);dp(mi,b,out);}}
  var far=0,fi=0;for(var i=1;i<pts.length;i++){var dd=Math.hypot(pts[i][0]-pts[0][0],pts[i][1]-pts[0][1]);if(dd>far){far=dd;fi=i;}}
  var out=[pts[0]];dp(0,fi,out);out.push(pts[fi]);pts.push(pts[0]);dp(fi,pts.length-1,out);pts.pop();return out;}
function autoSection(){if(!P.underlay||!img){toast('Lägg först in en ritning som underlag under Projekt.');return;}
  toast('Analyserar ritningen …');setTimeout(function(){var rooms;try{rooms=findRooms();}catch(e){toast('Ritningen kunde inte analyseras på den här enheten.');return;}
    if(!rooms.length){toast('Hittade inga slutna rum. Rita ytorna själv med Yta, eller prova en skarpare bild.');return;}
    /* stora rum blir egna sektioner, smårum som ligger intill varandra slås ihop (högst 5 rum) */
    var groups=[],small=rooms.filter(function(r){return r.area<30;}),used=[];rooms.forEach(function(r){if(r.area>=30)groups.push([r]);});
    function near(a,b){return a.bb[0]-0.7<b.bb[2]&&b.bb[0]-0.7<a.bb[2]&&a.bb[1]-0.7<b.bb[3]&&b.bb[1]-0.7<a.bb[3];}
    small.sort(function(a,b){return b.area-a.area;}).forEach(function(r){if(used.indexOf(r)>=0)return;var gq=[r];used.push(r);for(var i=0;i<gq.length&&gq.length<5;i++)small.forEach(function(o){if(gq.length<5&&used.indexOf(o)<0&&near(gq[i],o)){gq.push(o);used.push(o);}});groups.push(gq);});
    groups.sort(function(a,b){return (Math.round(a[0].bb[1]/4)-Math.round(b[0].bb[1]/4))||a[0].bb[0]-b[0].bb[0];});
    P.areas=[];P.sections={};groups.forEach(function(gq,i){secMeta(i+1);gq.forEach(function(r){P.areas.push({id:uid('a'),sec:i+1,pts:r.pts});});});
    sel=null;tab='sek';commit();toast('Hittade '+rooms.length+' rum i '+groups.length+' sektioner'+(P.calibrated?'':' (skalan är inte kalibrerad)')+'. Tryck på en yta för att byta sektion.');},40);}
function renumberSections(){var nrs=secNrs(),first={};P.areas.forEach(function(a){var b=bbox(a.pts);if(!first[a.sec]||b[1]<first[a.sec][1]-2||(Math.abs(b[1]-first[a.sec][1])<=2&&b[0]<first[a.sec][0]))first[a.sec]=b;});
  nrs.sort(function(a,b){return (Math.round(first[a][1]/4)-Math.round(first[b][1]/4))||first[a][0]-first[b][0];});var map={},meta={};nrs.forEach(function(n,i){map[n]=i+1;meta[i+1]=secMeta(n);});
  P.areas.forEach(function(a){a.sec=map[a.sec];});P.sections=meta;commit();toast('Sektionerna är numrerade om 1–'+nrs.length+'.');}

/* ---------- pekare ---------- */
var ptrs=new Map(),g=null;
function pos(e){var r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
cv.addEventListener('pointerdown',function(e){if(sheetView!=='plan')return;cv.setPointerCapture(e.pointerId);var p=pos(e);ptrs.set(e.pointerId,p);
  if(ptrs.size===2){var a=Array.from(ptrs.values());g={pinch:1,d:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),c:[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2],v:{s:view.s,tx:view.tx,ty:view.ty}};return;}
  g={x:p[0],y:p[1],moved:false,v:{tx:view.tx,ty:view.ty},pan:e.button===1||e.button===2};
  if(tool==='multi'&&!g.pan){var hq=hit(p[0],p[1]),hid=hq?(hq.k==='sec'?'sec:'+hq.sec:hq.id):null;if(hq&&!hq.lab&&hid&&msel.indexOf(hid)>=0){g.mm={w:S2W(p[0],p[1]),o:mDevs().map(function(d){return [d.id,d.x,d.y];}),cab:JSON.stringify(P.cables),x:mSnap()};}else if(!hq||hq.k!=='dev')g.band=[S2W(p[0],p[1]),S2W(p[0],p[1])];return;}
  if(tool==='select'&&!g.pan){var h=hit(p[0],p[1]);if(h&&h.k==='sec'){g.sec=h.sec;g.p0=secCenter(h.sec).slice();g.w=S2W(p[0],p[1]);return;}if(h){g.h=h;var same=sel&&sel.id===h.id;if(!same){sel={k:h.k,id:h.id};refresh();if(h.k!=='dev'&&h.k!=='clip')g.h=null;}
      var o=get(h);if(g.h&&o){if(h.mid!=null){var q=o.pts[h.mid],r=o.pts[(h.mid+1)%o.pts.length];o.pts.splice(h.mid+1,0,[(q[0]+r[0])/2,(q[1]+r[1])/2]);g.h={k:h.k,id:h.id,v:h.mid+1};}
        g.o=JSON.stringify(o);g.cab=JSON.stringify(P.cables);g.w=S2W(p[0],p[1]);}}}});
cv.addEventListener('pointermove',function(e){var p=pos(e);if(!ptrs.has(e.pointerId)){if(draft){hover=snapPt(S2W(p[0],p[1]),draft.k==='cable');draw();}return;}ptrs.set(e.pointerId,p);
  if(g&&g.pinch&&ptrs.size>=2){var a=Array.from(ptrs.values()),d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),c=[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2],f=d/g.d;view.s=Math.max(2,Math.min(4000,g.v.s*f));var ff=view.s/g.v.s;view.tx=c[0]-(g.c[0]-g.v.tx)*ff;view.ty=c[1]-(g.c[1]-g.v.ty)*ff;draw();return;}
  if(!g||g.pinch)return;if(!g.moved&&Math.hypot(p[0]-g.x,p[1]-g.y)<5)return;g.moved=true;
  if(g.mm){var wm=S2W(p[0],p[1]),mdx=wm[0]-g.mm.w[0],mdy=wm[1]-g.mm.w[1];P.cables=JSON.parse(g.mm.cab);g.mm.o.forEach(function(q){var d=devById(q[0]);if(d){d.x=q[1]+mdx;d.y=q[2]+mdy;}});g.mm.o.forEach(function(q){var d=devById(q[0]);if(d)follow(d,q[1],q[2]);});mMove(g.mm.x,mdx,mdy);draw();return;}
  if(g.band){g.band[1]=S2W(p[0],p[1]);draw();return;}
  if(g.sec!=null){var ws=S2W(p[0],p[1]);P.secPos=P.secPos||{};P.secPos[g.sec]=[g.p0[0]+ws[0]-g.w[0],g.p0[1]+ws[1]-g.w[1]];draw();return;}
  if(g.h&&g.o){var o=get(g.h),o0=JSON.parse(g.o),w=S2W(p[0],p[1]),dx=w[0]-g.w[0],dy=w[1]-g.w[1];
    if(g.h.k==='dev'){if(g.h.lab){o.lx=(o0.lx==null?0.9:o0.lx)+dx;o.ly=(o0.ly==null?-0.55:o0.ly)+dy;}else{o.x=o0.x+dx;o.y=o0.y+dy;P.cables=JSON.parse(g.cab);follow(o,o0.x,o0.y);}}
    else if(g.h.k==='text'||g.h.k==='clip'){o.x=o0.x+dx;o.y=o0.y+dy;}
    else if(g.h.v!=null){var sp=snapPt(w,g.h.k==='cable');o.pts[g.h.v]=[sp[0],sp[1]];}
    else o.pts=o0.pts.map(function(q){return [q[0]+dx,q[1]+dy];});
    draw();return;}
  view.tx=g.v.tx+p[0]-g.x;view.ty=g.v.ty+p[1]-g.y;draw();});
function up(e){var p=ptrs.get(e.pointerId)||pos(e);ptrs.delete(e.pointerId);if(!g)return;if(g.pinch){if(ptrs.size<2)g=null;return;}
  var gg=g;g=null;if(gg.mm){if(gg.moved)commit();else tap(p[0],p[1]);return;}if(gg.band){if(gg.moved){var bx0=Math.min(gg.band[0][0],gg.band[1][0]),bx1=Math.max(gg.band[0][0],gg.band[1][0]),by0=Math.min(gg.band[0][1],gg.band[1][1]),by1=Math.max(gg.band[0][1],gg.band[1][1]);P.devices.forEach(function(d){if(d.x>=bx0&&d.x<=bx1&&d.y>=by0&&d.y<=by1&&msel.indexOf(d.id)<0)msel.push(d.id);});mBand(bx0,by0,bx1,by1);refresh();}else tap(p[0],p[1]);return;}if(gg.sec!=null){if(gg.moved)commit();else{var ar=P.areas.filter(function(a){return a.sec===gg.sec;})[0];if(ar&&tool==='select'){sel={k:'area',id:ar.id};tab='prop';refresh();}}return;}if(gg.moved){if(gg.h&&gg.o)commit();return;}if(gg.pan)return;
  if(gg.h&&gg.h.mid!=null){commit();return;}
  tap(p[0],p[1]);}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',function(e){ptrs.delete(e.pointerId);g=null;});
cv.addEventListener('pointerdown',function(e){if(sheetView==='plan')return;var p=pos(e);pzP.set(e.pointerId,p);if(pzP.size===2){var a=Array.from(pzP.values());pzG={d:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])||1,k:PZ.k};}else pzG={x:p[0],y:p[1],ox:PZ.x,oy:PZ.y};});
cv.addEventListener('pointermove',function(e){if(sheetView==='plan'||!pzP.has(e.pointerId)||!pzG)return;var p=pos(e);pzP.set(e.pointerId,p);if(pzP.size>=2&&pzG.d){var a=Array.from(pzP.values());pzZoom([(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2],pzG.k*Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])/pzG.d);pzG.k=PZ.k;pzG.d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])||1;}else if(pzG.x!=null&&PZ.k>1){PZ.x=pzG.ox+p[0]-pzG.x;PZ.y=pzG.oy+p[1]-pzG.y;draw();}});
function pzUp(e){pzP.delete(e.pointerId);pzG=null;}cv.addEventListener('pointerup',pzUp);cv.addEventListener('pointercancel',pzUp);
cv.addEventListener('dblclick',function(e){if(sheetView==='plan')return;var p=pos(e);pzZoom(p,PZ.k>1.01?1:2.5);});
cv.addEventListener('dblclick',function(){if(draft&&(draft.k==='area'||draft.k==='cable'||draft.k==='road')){draft.pts.pop();finishDraft();}});
cv.addEventListener('contextmenu',function(e){e.preventDefault();});
cv.addEventListener('wheel',function(e){e.preventDefault();if(sheetView!=='plan'){pzZoom(pos(e),PZ.k*Math.exp(-e.deltaY*0.0015));return;}var p=pos(e),f=Math.exp(-e.deltaY*0.0015),s=Math.max(2,Math.min(4000,view.s*f)),ff=s/view.s;view.tx=p[0]-(p[0]-view.tx)*ff;view.ty=p[1]-(p[1]-view.ty)*ff;view.s=s;draw();},{passive:false});
window.addEventListener('keydown',function(e){if(/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;
  if(e.key==='Escape'){if(draft){draft=null;hover=null;refresh();}else setTool('select');}
  if(e.key==='Enter'&&draft)finishDraft();
  if((e.key==='Delete'||e.key==='Backspace')&&sel){e.preventDefault();delSel();}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?doRedo():doUndo();}
  var m={v:'select',s:'place',y:'area',k:'cable',m:'measure'}[e.key.toLowerCase()];if(m&&!e.ctrlKey&&!e.metaKey)setTool(m);});
function doUndo(){if(!undo.length)return;redo.push(lastSnap);restore(undo.pop());}
function doRedo(){if(!redo.length)return;undo.push(lastSnap);restore(redo.pop());}

/* ---------- regelkontroll SBF 110:8 ---------- */
function check(){var R=[],add=function(l,t,ref,f){R.push({l:l,t:t,ref:ref,f:f});};
  if(P.kind==='situ'){add('info','Situationsplanen kontrolleras inte mot detekteringsreglerna.','');return R;}
  var dets=P.devices.filter(function(d){return TYPES[d.type].g==='rök'||TYPES[d.type].g==='värme';});
  if(!P.calibrated)add('varning','Skalan är inte kalibrerad, så alla ytor och avstånd kan vara fel.','Projekt › Kalibrera skala');
  if(!P.areas.length)add('info','Inga ytor är ritade. Rita rum och sektioner med verktyget Yta för att få yt- och avståndskontroll.','');
  P.areas.forEach(function(a){var A=polyArea(a.pts),c=centroid(a.pts),bb=bbox(a.pts),inA=dets.filter(function(d){return inPoly(d.x,d.y,a.pts);}),sm=inA.filter(function(d){return TYPES[d.type].g==='rök';}),ht=inA.filter(function(d){return TYPES[d.type].g==='värme';}),nm='Sektion '+a.sec+', yta '+fmt(A)+' m²';
    if(!inA.length){if(A<=1)add('info',nm+' saknar detektor. Utrymmen på högst 1 m² i fast inredning kan undantas.','6.5.1.5 c',c);else add('fel',nm+' saknar detektor.','6.5.1.2',c);return;}
    var cap=sm.length*100+ht.length*30;if(cap<A)add('fel',nm+' har för få detektorer: '+sm.length+' rök (100 m² var) och '+ht.length+' värme (30 m² var) täcker '+cap+' m².','6.5.2.1, 6.5.3.1',c);
    var step=Math.max(0.4,Math.sqrt(A)/28),worst=0,wp=null;for(var x=bb[0]+step/2;x<bb[2];x+=step)for(var y=bb[1]+step/2;y<bb[3];y+=step){if(!inPoly(x,y,a.pts))continue;var m=1e9;
      sm.forEach(function(d){m=Math.min(m,Math.hypot(d.x-x,d.y-y)/10);});ht.forEach(function(d){m=Math.min(m,Math.hypot(d.x-x,d.y-y)/5);});if(m>worst){worst=m;wp=[x,y];}}
    if(worst>1.001)add('fel',nm+': en del av ytan ligger längre från närmaste detektor än tillåtet (10 m för rök, 5 m för värme).','6.5.2.1, 6.5.3.1',wp);
    if(Math.min(bb[2]-bb[0],bb[3]-bb[1])>2.5)inA.forEach(function(d){var e=edgeDist(d.x,d.y,a.pts);if(e<0.5)add('varning','Detektor '+addrStr(d)+' sitter '+fmt(e,2)+' m från ytans kant. Minst 0,5 m från vägg krävs.','6.5.2.5, 6.5.3.4',[d.x,d.y]);});});
  secNrs().forEach(function(n){var A=0;P.areas.forEach(function(a){if(a.sec===n)A+=polyArea(a.pts);});var r=secRooms(n),mx=maxSecArea(r);
    if(!mx)add('fel','Sektion '+n+' omfattar '+r+' rum. Fler än 30 rum är inte tillåtet utan kompletterande larmadress eller extra indikering.','6.3.1.5, 6.3.1.6');
    else if(A>mx)add('fel','Sektion '+n+' är '+fmt(A)+' m² med '+r+' rum. Största tillåtna yta är '+mx+' m².','6.3.1.5');});
  dets.forEach(function(d){if(P.areas.length&&!secOf(d))add('varning','Detektor '+addrStr(d)+' ligger utanför alla ritade ytor och saknar sektion.','6.3.1.1',[d.x,d.y]);});
  var kn=P.devices.filter(function(d){return d.type==='knapp';});
  if(!kn.length)add('fel','Ingen brandknapp finns. En larmknapp ska alltid finnas vid centralutrustning eller brandförsvarstablå.','6.5.8.1');
  else{var far=0,fp=null;P.areas.forEach(function(a){var bb=bbox(a.pts),st=Math.max(0.5,Math.sqrt(polyArea(a.pts))/20);for(var x=bb[0]+st/2;x<bb[2];x+=st)for(var y=bb[1]+st/2;y<bb[3];y+=st){if(!inPoly(x,y,a.pts))continue;var m=1e9;kn.forEach(function(d){m=Math.min(m,Math.hypot(d.x-x,d.y-y));});if(m>far){far=m;fp=[x,y];}}});
    if(far>30)add('varning','Längsta avstånd till brandknapp är '+fmt(far)+' m fågelvägen. Gångavståndet får vara högst 30 m där alla ska kunna larma.','6.5.8.3',fp);}
  var ld=P.devices.filter(function(d){return TYPES[d.type].ld;});
  if(r7()){if(!allDevs().some(function(d){return d.type==='blixt'||d.type==='kombi';}))add('info','Inget blixtljus finns på ritningen. Minst ett rött blixtljus ska sitta utomhus vid entrén där centralutrustning eller brandförsvarstablå finns.','6.6.1');
    if(ld.length)add('info','Utrymningslarm som styrs av brandlarmet utförs enligt SBF REK Utrymningslarm. Programmet kontrollerar inte larmdonens antal och placering mot den.','6.6.4');}
  else if(ld.length<2)add('varning','Det finns '+ld.length+' akustiska larmdon. Utrymningslarm kräver minst två i byggnaden.','6.6.3.2 a');
  var loops={};P.devices.forEach(function(d){if(grp(d)&&grp(d)!==3){var l=d.loop||1;(loops[l]=loops[l]||[]).push(d);}});
  Object.keys(loops).forEach(function(l){var L=loops[l],seen={},A=0;L.forEach(function(d){if(d.addr==null)add('fel','En '+TYPES[d.type].n.toLowerCase()+' på '+LW()+' '+l+' saknar '+AW().toLowerCase()+'.','',[d.x,d.y]);else if(seen[d.addr])add('fel',AW()+' '+addrStr(d)+' används av flera enheter.','7.2.3',[d.x,d.y]);seen[d.addr]=1;});
    var n32=r7()?L.filter(function(d){var g=TYPES[d.type].g;return g==='rök'||g==='värme'||g==='knapp';}).length:L.length;
    if(r7()){if(n32>32)add('varning',LW(1)+' '+l+' har '+n32+' detektorer och larmknappar. Ett fel får slå ut högst 32'+(sysConv()?', så sektionen måste delas på flera ledningar.':', så slingan måste delas med kortslutningsisolatorer.'),'6.2.2.3');}
    else if(L.length>32)add('varning',sysConv()?'Sektionsledning '+l+' har '+L.length+' enheter. Ett fel får slå ut högst 32, så sektionen måste delas på flera ledningar.':'Slinga '+l+' har '+L.length+' enheter. Ett fel får slå ut högst 32, så slingan måste delas med kortslutningsisolatorer.','6.2.2.3');
    if(sysConv()){L.forEach(function(d){var sn=secOf(d);if(sn&&sn!==+l)add('varning',TYPES[d.type].n+' '+addrStr(d)+' ligger i sektion '+sn+' men är kopplad på sektionsledning '+l+'. Välj Numrera om allt eller ändra sektionen på enheten.','6.3.1.1',[d.x,d.y]);});
      if(L.length>10&&L.every(function(d){return d.type==='knapp';}))add('varning','Sektion '+l+' har '+L.length+' larmknappar. En sektion för enbart larmknappar får ha högst 10.','6.3.1.9');}
    var as={};L.forEach(function(d){var a=areaOf(d);if(a&&!as[a.id]){as[a.id]=1;A+=polyArea(a.pts);}});if(A>6000)add('fel',LW(1)+' '+l+' övervakar '+fmt(A,0)+' m². Högst 6 000 m² per krets.','6.2.2.1');
    var cb=P.cables.filter(function(c){return (c.loop||1)===+l&&c.kind!=='ld';});if(!cb.length)add('info',LW(1)+' '+l+' har ingen ritad kabelväg.','6.15.1');
    else L.forEach(function(d){var m=1e9;cb.forEach(function(c){for(var i=1;i<c.pts.length;i++)m=Math.min(m,segDist(d.x,d.y,c.pts[i-1],c.pts[i]));});if(m>0.4)add('info',TYPES[d.type].n+' '+addrStr(d)+(sysConv()?' ligger inte på sektionsledningens kabelväg.':' ligger inte på slingans kabelväg.'),'',[d.x,d.y]);});});
  if(sysConv()&&Object.keys(loops).length)add('info','Varje sektionsledning dras från enhet till enhet utan avgrening och avslutas med ändmotstånd i sista enheten. En avgrening blir annars inte övervakad. Motståndets värde står i centralapparatens anvisning.','Tillverkarens anvisning');
  var conv=P.devices.filter(function(d){return grp(d)===3;});
  if(conv.length){var cl={};conv.forEach(function(d){(cl[d.loop||1]=cl[d.loop||1]||[]).push(d);});
    Object.keys(cl).forEach(function(l){var cb=P.cables.filter(function(c){return c.kind==='ld'&&(c.loop||1)===+l;}),seen={};if(!cb.length)add('info','Larmdonsslinga '+l+' har ingen ritad kabelväg.','6.15.1');
      cl[l].forEach(function(d){if(seen[d.addr])add('fel','Beteckningen '+addrStr(d)+' används av flera larmdon.','',[d.x,d.y]);seen[d.addr]=1;
        if(cb.length){var m=1e9;cb.forEach(function(c){for(var i=1;i<c.pts.length;i++)m=Math.min(m,segDist(d.x,d.y,c.pts[i-1],c.pts[i]));});if(m>0.4)add('info','Larmdon '+addrStr(d)+' ligger inte på larmdonsslingans kabelväg.','',[d.x,d.y]);}});});
    if(!r7())add('info','Larmdonsslingor för utrymningslarm utan kortslutningsisolatorer ska dras med brandresistent kabel eller förläggas avskilt i EI 30. Avsluta slingan enligt tillverkarens anvisning.','6.13.1.4');}
  var nai=P.devices.filter(function(d){return d.ai;}).length;if(nai)add('varning',nai+' symboler på bladet är förslag från AI-tolkningen och är inte godkända än.','Service › Förslag från AI-tolkning');
  var ci=P.cie||{},AD=allDevs().filter(function(d){return grp(d)===1||grp(d)===2;}),LL={};AD.forEach(function(d){LL[d.loop||1]=(LL[d.loop||1]||0)+1;});
  if(+ci.loops>0&&Object.keys(LL).length>+ci.loops)add('fel',sysConv()?'Ritningen använder '+Object.keys(LL).length+' sektionsledningar, men centralapparaten har '+ci.loops+' sektioner.':'Ritningen använder '+Object.keys(LL).length+' slingor, men centralapparaten har '+ci.loops+'.','Centralapparatens datablad');
  if(!sysConv()&&(+ci.det>0||+ci.mod>0)){var DD={},MM={};AD.forEach(function(d){var g=TYPES[d.type].g,l=d.loop||1;if(g==='rök'||g==='värme')DD[l]=(DD[l]||0)+1;else MM[l]=(MM[l]||0)+1;});
    Object.keys(LL).forEach(function(l){if(+ci.det>0&&(DD[l]||0)>+ci.det)add('fel','Slinga '+l+' har '+DD[l]+' detektorer. Centralapparaten klarar '+ci.det+' per slinga.','Centralapparatens datablad');if(+ci.mod>0&&(MM[l]||0)>+ci.mod)add('fel','Slinga '+l+' har '+MM[l]+' övriga enheter (knappar, moduler, larmdon). Centralapparaten klarar '+ci.mod+' per slinga.','Centralapparatens datablad');});}
  Object.keys(LL).forEach(function(l){if(+ci.maxUnits>0&&LL[l]>+ci.maxUnits)add('fel',LW(1)+' '+l+' har '+LL[l]+' enheter. Centralapparaten klarar '+ci.maxUnits+' per '+LW()+'.','Centralapparatens datablad');
    var len=0;allPlans().forEach(function(pl){pl.cables.forEach(function(c){if((c.loop||1)===+l&&c.kind!=='ld')len+=lineLen(c.pts);});});if(+ci.maxLen>0&&len*1.2>+ci.maxLen)add('fel',LW(1)+' '+l+' är cirka '+fmt(len*1.2,0)+' m med påslag. Centralapparaten klarar '+ci.maxLen+' m.','Centralapparatens datablad');});
  var SI2=secInfo();Object.keys(SI2).forEach(function(n){if(SI2[n].blad.length>1)add('varning','Sektion '+n+' finns på blad '+SI2[n].blad.join(' och ')+'. En sektion ska normalt bara omfatta ett våningsplan.','6.3.1.7');});
  var oth={};P.plans.forEach(function(q){q.devices.forEach(function(d){if(d.addr!=null)oth[addrStr(d)]=1;});});P.devices.forEach(function(d){if(d.addr!=null&&oth[addrStr(d)])add('fel',AW()+' '+addrStr(d)+' finns också på ett annat blad.','7.2.3',[d.x,d.y]);});
  if(!R.some(function(r){return r.l==='fel'||r.l==='varning';}))add('ok','Inga fel eller varningar i de kontroller som programmet gör.','');
  return R;}

/* ---------- panel ---------- */
function openPanel(){$('side').classList.add('open');}
function openPanelWide(){if(window.innerWidth>=821){$('side').classList.remove('hide');resize();}refresh();}
function refresh(){clipPre();var NM0=nrMap();SIC=null;document.querySelectorAll('#tools [data-situ]').forEach(function(t){t.classList.toggle('hide',P.kind!=='situ');});document.querySelectorAll('#tabs [data-svc]').forEach(function(t){t.classList.toggle('hide',!svc);});if(!svc&&(tab==='chk'||tab==='svc'||tab==='auto'||tab==='bl'))tab='prop';document.querySelectorAll('#wm .btn').forEach(function(q){q.classList.toggle('on',(q.dataset.wm==='svc')===!!svc);});
  var ss=$('sheetSel'),pls=allPlans();ss.innerHTML='';[['cover','Försättsblad'],['func','Funktionsbeskrivning']].concat(pls.map(function(pl){return ['plan:'+pl.pid,bladName(pl,NM0)];})).forEach(function(o){var op=document.createElement('option');op.value=o[0];op.textContent=o[1];if(o[0]===(sheetView==='plan'?'plan:'+P.pid:sheetView))op.selected=true;ss.appendChild(op);});
  $('stage').classList.toggle('pvmode',sheetView!=='plan');pv=null;if(sheetView!=='plan'){try{pv=sheet(sheetView,170,mode==='ori');}catch(e){}}
  document.querySelectorAll('#mode .btn').forEach(function(bm){bm.classList.toggle('on',bm.dataset.mode===mode);});draw();$('bUndo').disabled=!undo.length;$('bRedo').disabled=!redo.length;
  document.querySelectorAll('#tabs button').forEach(function(b){b.setAttribute('aria-selected',b.dataset.tab===tab);});
  var c=$('ctx');c.innerHTML='';function cb(t,fn,pri){var b=document.createElement('button');b.className='btn'+(pri?' pri':'');b.textContent=t;b.onclick=fn;c.appendChild(b);}
  if(draft&&(draft.k==='area'||draft.k==='cable'||draft.k==='road')){cb('Klar',finishDraft,1);cb('Ångra punkt',function(){draft.pts.pop();if(!draft.pts.length)draft=null;refresh();});cb('Avbryt',function(){draft=null;hover=null;refresh();});}
  else if(sel&&tool==='select'){cb('Ta bort',delSel);if(sel.k==='dev'&&get(sel)&&get(sel).type==='pil')cb('Rotera',function(){var o=get(sel);o.rot=((o.rot||0)+90)%360;commit();});cb('Egenskaper',function(){tab='prop';openPanel();refresh();});}
  else if(tool==='calib')cb('Avbryt kalibrering',function(){setTool('select');});
  else if(tool==='db')cb('Avsluta ljudmätning',function(){setTool('select');},1);
  else if(tool==='rect4')cb('Avbryt uppriktning',function(){setTool('select');});
  else if(tool==='erase')cb('Klar med suddning',function(){setTool('select');},1);
  if(svc&&testing&&!draft)cb('Avsluta provning',function(){testing=false;refresh();},1);
  else if(svc&&tool==='cable')cb('Skapa bästa kabelväg',autoRoute,1);
  else if(svc&&tool==='area')cb('Sektionera automatiskt',autoSection,1);
  else if(svc&&tool==='place'&&P.areas.length)cb('Placera detektorer automatiskt',autoDetect,1);
  if(sel&&sel.k==='area'&&P.kind!=='situ'&&tool==='select'&&get(sel)){var cur=get(sel).sec,nrs=secNrs();nrs.slice(0,10).forEach(function(nn){var bb=document.createElement('button');bb.className='btn'+(nn===cur?' on':'');bb.textContent='S'+nn;bb.style.borderBottom='4px solid '+secMeta(nn).color;bb.onclick=function(){get(sel).sec=nn;lastSec=nn;commit();};c.appendChild(bb);});
    cb('Ny sektion',function(){var nn=(nrs.length?Math.max.apply(null,nrs):0)+1;secMeta(nn);get(sel).sec=nn;lastSec=nn;commit();});}
  if(!draft&&mode!=='ori'&&P.cables.length&&(tool==='cable'||tool==='select'&&!sel))cb(P.hideCable?'Visa kabel':'Dölj kabel',toggleCable);
  if(tool==='measure'){if(measure)cb('Spara måttet på ritningen',function(){P.dims=P.dims||[];P.dims.push({id:uid('m'),a:measure[0],b:measure[1]});measure=null;commit();toast('Måttet ligger nu på ritningen och följer med i PDF.');},1);if((P.dims||[]).length)cb('Ta bort senaste mått',function(){P.dims.pop();commit();});}
  if(tool==='cloud'&&(P.clouds||[]).length)cb('Ta bort senaste moln',function(){P.clouds.pop();commit();});
  if(ORIG[P.pid]&&tool==='select'&&!draft)cb(cmpOn?'Visa nya ritningen':'Visa originalet',function(){cmpOn=!cmpOn;refresh();},cmpOn?1:0);
  if(tool==='multi'&&msel.length){cb('Kopiera',mCopy,1);cb('Rada vågrätt',function(){mAlign('y');});cb('Rada lodrätt',function(){mAlign('x');});cb('Jämna avstånd',mSpread);cb('Ta bort',mDel);cb('Avmarkera',function(){msel=[];refresh();});}
  if(tool==='multi'&&!msel.length)cb('Markera allt',mAll,1);
  var H={multi:msel.length?msel.length+' markerade. Dra en av dem för att flytta alla. Tryck på en symbol, yta, text eller ett urklipp för att lägga till eller ta bort det.':'Tryck på symboler, sektionsytor, texter och urklipp för att markera dem, eller dra en ruta runt dem. Två fingrar flyttar ritningen.',clip:'Tryck på två motsatta hörn runt det du vill flytta i den uppladdade ritningen, till exempel en symbol, en adress eller en text. Biten klipps loss och går att dra.',chain:'Tryck på enheterna i den ordning kabeln ska gå: först, nästa, nästa. Tryck på den sista igen för att backa. Välj ett annat verktyg när du är klar.',select:'Tryck för att välja, dra för att flytta. Dra i tom yta för att panorera.',place:'Tryck i ritningen för att placera: '+TYPES[placeType].n+'.',area:'Tryck ut hörnen på rummet. Tryck på första punkten eller Klar för att stänga.',cable:'Tryck ut kabelvägen. Punkterna fäster på symboler. Avsluta med Klar.',measure:'Tryck på två punkter för att mäta.',erase:'Tryck på två motsatta hörn av det som ska suddas i underlaget.',cloud:'Tryck på två motsatta hörn runt det som har ändrats. Molnet ritas i rött med revideringens bokstav.',crop:'Tryck på två motsatta hörn runt den del av ritningen som ska vara kvar.',text:'Tryck där texten ska stå.',road:'Tryck ut vägens mittlinje och avsluta med Klar.',rect4:'Tryck på ritningens fyra hörn, i valfri ordning. Bilden rätas upp och beskärs till dem.',db:'Tryck där du mätte och skriv in dB(A)-värdet. Tryck på en befintlig mätpunkt för att ändra den.',calib:'Tryck på två punkter med känt avstånd, till exempel en skalstock eller en dörr.'};
  if(sheetView!=='plan'){c.innerHTML='';$('hintL').textContent='Zooma med två fingrar eller mushjulet, dra för att flytta. Dubbeltryck zoomar in och ut. Redigera innehållet under Panel › Blad.';renderTab();return;}
  if(!svc)testing=false;
  $('hintL').textContent=(svc&&testing?'Provning: tryck på en enhet för att markera den som provad. Tryck igen för fel, en tredje gång för att ta bort. ':'')+(cover?'Täckning: blått nås av en detektor i rummet (10 m rök, 5 m värme), rött nås inte. ':'')+(mode==='ori'?'Orienteringsritning: adresser, kabel och valda symboler är dolda. ':'')+(H[tool]||'');
  renderTab();}
function h(tag,attrs,kids){var e=document.createElement(tag);for(var k in attrs||{}){if(k==='on')for(var ev in attrs.on)e.addEventListener(ev,attrs.on[ev]);else if(k==='text')e.textContent=attrs[k];else if(k==='html')e.innerHTML=attrs[k];else e.setAttribute(k,attrs[k]);}(kids||[]).forEach(function(c){if(c)e.appendChild(c);});return e;}
function row(lbl,inp){var id=uid('f');inp.id=id;return h('div',{class:'row'},[h('label',{for:id,text:lbl}),inp]);}
function inp(type,val,fn,extra){var a={type:type,value:val==null?'':val};for(var k in extra||{})a[k]=extra[k];var e=h('input',a);if(type==='checkbox'){e.checked=!!val;e.addEventListener('change',function(){fn(e.checked);});}else e.addEventListener('change',function(){fn(e.value);});return e;}
function sele(opts,val,fn){var e=h('select',{},opts.map(function(o){var op=h('option',{value:o[0],text:o[1]});if(String(o[0])===String(val))op.selected=true;return op;}));e.addEventListener('change',function(){fn(e.value);});return e;}
function btn(t,fn,cls){return h('button',{class:'btn'+(cls?' '+cls:''),text:t,type:'button',on:{click:fn}});}
function focusOn(p){if(!p)return;var w=cv.clientWidth,hh=cv.clientHeight;view.s=Math.max(view.s,45);view.tx=w/2-p[0]*view.s;view.ty=hh*(w<821?0.25:0.5)-p[1]*view.s;draw();}
function renderTab(){var b=$('pbody');b.innerHTML='';var o;
  if(tab==='blad'){b.appendChild(h('h3',{text:'Blad i ritningssatsen'}));
    function line(label,on,fn,extra){var r=h('div',{class:'stack'},[btn(label,fn,on?'on':'')].concat(extra||[]));r.firstChild.style.flex='1';r.firstChild.style.textAlign='left';b.appendChild(r);}
    line('Försättsblad',sheetView==='cover',function(){showSheet('cover');});
    line('Funktionsbeskrivning',sheetView==='func',function(){showSheet('func');});
    var NMb=nrMap();allPlans().forEach(function(pl){line(bladName(pl,NMb),sheetView==='plan'&&pl.pid===P.pid,function(){showSheet('plan',pl.pid);},[btn('▲',function(){movePlan(pl.pid,-1);}),btn('▼',function(){movePlan(pl.pid,1);}),btn('Ta bort',function(){delPlan(pl.pid);})]);});
    b.appendChild(h('div',{class:'stack'},[btn('Lägg till planblad',function(){addPlan(false);},'pri'),allPlans().some(function(q){return q.kind==='situ';})?null:btn('Lägg till situationsplan',function(){addPlan(true);})]));
    if(sheetView==='plan'){b.appendChild(h('h3',{text:'Det här bladet'}));b.appendChild(row('Bladnamn',inp('text',P.sheet,function(v){P.sheet=v;commit();})));
      b.appendChild(row('Norr, grader',inp('number',P.north||0,function(v){P.north=((parseFloat(v)||0)%360+360)%360;commit();},{inputmode:'numeric',step:5})));
      b.appendChild(h('p',{class:'note',text:'Norrpilen ritas nere till vänster på bladet. 0 är rakt upp, 90 åt höger.'}));
      if(P.kind==='situ')b.appendChild(row('Visa underlag i PDF',inp('checkbox',P.showUL,function(v){P.showUL=v;commit();})));
      if(P.kind==='situ')b.appendChild(h('p',{class:'note',text:'Lägg in en karta eller flygbild som underlag och rita av byggnaden med Yta och vägarna med Väg. Underlaget är bara ritstöd och kommer inte med i PDF om du inte kryssar i rutan. Kartbilder är oftast upphovsrättsskyddade. Situationsplanen visas också som orienteringsfigur på planbladen.'}));
      b.appendChild(h('p',{class:'note',text:'Varje planblad har eget underlag, egen skala och egna ytor, symboler och kablar. Adresser och sektionsnummer är gemensamma för hela ritningssatsen. Ta bort blad går att ångra.'}));}
    if(sheetView==='cover'){var cs=coverSet();b.appendChild(h('h3',{text:'Försättsblad: rubriker'}));
      b.appendChild(row('Rubrik',inp('text',cs.title,function(v){cs.title=v;commit();},{placeholder:mode==='ori'?'ORIENTERINGSRITNINGAR BRANDLARM':'SERVICERITNINGAR BRANDLARM'})));
      b.appendChild(row('Symboltabell',inp('text',cs.hSym||'',function(v){cs.hSym=v;commit();},{placeholder:'RITNINGSSYMBOLER'})));
      b.appendChild(row('Sektionstabell',inp('text',cs.hSek||'',function(v){cs.hSek=v;commit();},{placeholder:'SEKTIONSFÖRTECKNING'})));
      b.appendChild(row('Textrad nederst',inp('text',cs.foot||'',function(v){cs.foot=v;commit();},{placeholder:'ADRESS = SLINGA.ADRESS …'})));
      var ta=h('textarea',{rows:4,style:'width:100%;border:1px solid var(--line);border-radius:5px;padding:7px;background:var(--bg);color:var(--ink);font:inherit'});ta.value=cs.notes||'';ta.addEventListener('change',function(){cs.notes=ta.value;commit();});
      b.appendChild(h('p',{class:'note',text:'Anteckningar på bladet, en rad per mening:'}));b.appendChild(ta);
      b.appendChild(h('div',{class:'stack'},[btn(P.logo?'Byt logotyp':'Lägg in logotyp',function(){$('fLogo').click();}),P.logo?btn('Ta bort logotyp',function(){delete P.logo;LOGO=null;commit();}):null]));
      b.appendChild(h('p',{class:'note',text:'Logotypen visas nere till vänster på försättsbladet.'}));
      b.appendChild(h('h3',{text:'Titelfält'}));b.appendChild(row('Objekt',inp('text',P.client,function(v){P.client=v;commit();})));b.appendChild(row('Projektnamn',inp('text',P.name,function(v){P.name=v||'Projekt';$('pname').value=P.name;commit();})));b.appendChild(row('Upprättad av',inp('text',P.by,function(v){P.by=v;commit();})));
      var SIc=secInfo(),nrc=Object.keys(SIc).map(Number).sort(function(x,y){return x-y;});if(nrc.length){b.appendChild(h('h3',{text:'Sektionernas text'}));nrc.forEach(function(n){b.appendChild(row('Sektion '+n,inp('text',secMeta(n).name,function(v){secMeta(n).name=v;commit();})));});}
      b.appendChild(h('h3',{text:'Symbolernas text'}));b.appendChild(row('Bara använda',inp('checkbox',cs.onlyUsed,function(v){cs.onlyUsed=v;commit();})));
      var ut=usedTypes();ORDER.forEach(function(k){if(cs.onlyUsed&&!ut[k])return;b.appendChild(row(TYPES[k].n,inp('text',cs.sym[k]||'',function(v){if(v)cs.sym[k]=v;else delete cs.sym[k];commit();},{placeholder:TYPES[k].n.toUpperCase()})));});
      b.appendChild(h('p',{class:'note',text:'Tomma fält använder mallens standardtext. Adresser, plan och bladnummer i sektionstabellen hämtas från ritningen.'}));}
    if(sheetView==='func'){var fs=funcSet();b.appendChild(h('h3',{text:'Larmlagring och larmöverföring'}));
      fs.over.forEach(function(r,i){b.appendChild(row('Rubrik',inp('text',r[0],function(v){r[0]=v;commit();})));b.appendChild(row('Text',inp('text',r[1],function(v){r[1]=v;commit();})));b.appendChild(h('div',{class:'stack'},[btn('Ta bort raden',function(){fs.over.splice(i,1);commit();})]));});
      b.appendChild(h('div',{class:'stack'},[btn('Lägg till rad',function(){fs.over.push(['','']);commit();})]));
      b.appendChild(h('h3',{text:'Styrmatris'}));
      var SS=styrSet(),AS=allSecs(),mt=h('table',{class:'matrix'}),hr=h('tr',{});hr.appendChild(h('th',{text:'Styrning'}));hr.appendChild(h('th',{text:'Alla'}));AS.forEach(function(n){var th=h('th',{text:'S'+n});th.style.borderBottom='4px solid '+secMeta(n).color;hr.appendChild(th);});mt.appendChild(hr);
      SS.forEach(function(q,qi){var tr=h('tr',{}),td=h('td',{}),ni=inp('text',q.n,function(v){q.n=v;commit();},{placeholder:'t.ex. Ventilation stoppar'});ni.style.minWidth='120px';td.appendChild(ni);
        var rs=sele([['AUTOMATISK','Återst. automatiskt'],['MANUELLT','Återst. manuellt'],['','–']],q.r||'',function(v){q.r=v;commit();});rs.style.marginTop='4px';td.appendChild(rs);td.appendChild(btn('Ta bort',function(){SS.splice(qi,1);commit();}));tr.appendChild(td);
        var ta=h('td',{}),ca=inp('checkbox',!q.secs,function(v){q.secs=v?null:[];commit();});ta.appendChild(ca);tr.appendChild(ta);
        AS.forEach(function(n){var tc=h('td',{}),on=!q.secs||q.secs.indexOf(n)>=0,cc=inp('checkbox',on,function(v){var cur=q.secs?q.secs.slice():AS.slice();cur=cur.filter(function(z){return z!==n;});if(v)cur.push(n);q.secs=cur.length===AS.length?null:cur;commit();});tc.appendChild(cc);tr.appendChild(tc);});mt.appendChild(tr);});
      var mw=h('div',{});mw.style.overflowX='auto';mw.appendChild(mt);b.appendChild(mw);
      b.appendChild(h('div',{class:'stack'},[btn('Lägg till styrning',function(){SS.push({id:uid('s'),n:'',secs:null,r:'AUTOMATISK'});commit();}),btn('Fyll i tabellen från matrisen',styrFill,'pri')]));
      b.appendChild(h('p',{class:'note',text:'Kryssa vilka sektioner som utlöser varje styrning. Fyll i tabellen skriver om raderna här under, en rad per styrning. Efteråt kan du ändra raderna för hand.'}));
      b.appendChild(h('h3',{text:'Funktioner som aktiveras vid brandlarm'}));
      fs.rows.forEach(function(r,i){b.appendChild(row('Inom område',inp('text',r[0],function(v){r[0]=v;commit();})));b.appendChild(row('Funktion',inp('text',r[1],function(v){r[1]=v;commit();})));b.appendChild(row('Återställning',sele([['AUTOMATISK','Automatisk'],['MANUELLT','Manuellt'],['','–']],r[2],function(v){r[2]=v;commit();})));b.appendChild(h('div',{class:'stack'},[btn('Ta bort funktionen',function(){fs.rows.splice(i,1);commit();})]));});
      b.appendChild(h('div',{class:'stack'},[btn('Lägg till funktion',function(){fs.rows.push(['','','AUTOMATISK']);commit();},'pri')]));
      b.appendChild(h('p',{class:'note',text:'Funktionsbeskrivningen ingår i serviceritningarna, inte i orienteringsritningarna.'}));}
    return;}
  if(tab==='svc'){
    searchRow(b);var TS=testStats(),rp=P.rep||(P.rep={type:'Kvartalsprov',note:''});b.appendChild(h('h3',{text:'Typ av prov'}));provRow(b);b.appendChild(h('p',{class:'note',text:provTyp()==='3'?'Årsprov: BL 401 får årskontrollens punkter 3.1–3.12 utöver månads- och kvartalspunkterna, bland annat batterimätning och fullskaleprov. Punkterna kommer från BL 401. SBF 110:8 avsnitt 11.5 beskriver bara månadskontroll och kvartalsprov.':provTyp()==='1'?'Månadskontroll: BL 401 visar punkt 1.1–1.9. Inga detektorer behöver provas.':'Kvartalsprov: BL 401 visar punkt 1.1–2.9, med larmprov av detektorer och larmknappar.'}));b.appendChild(h('h3',{text:'Provning och servicerapport'}));
    b.appendChild(h('div',{class:'stack'},[btn(testing?'Provningsläge på – tryck på enheter i ritningen':'Starta provning',function(){testing=!testing;if(testing){if(sheetView!=='plan'){testing=false;toast('Välj ett planblad först.');return;}setTool('select');if(window.innerWidth<821)$('side').classList.remove('open');}refresh();},testing?'on':'pri')]));
    b.appendChild(h('div',{class:'sum',html:'<span><strong>'+TS.done+' / '+TS.det+'</strong>Detektorer provade</span><span><strong style="color:var(--err)">'+TS.fel+'</strong>Med fel</span><span><strong>'+TS.other+'</strong>Övriga enheter</span><span><strong>'+TS.ea+'</strong>Ej åtkomliga</span>'}));
    b.appendChild(h('p',{class:'note',text:r7()?q7()+' (11.5.3 a).':'Vid kvartalsprov ska minst 2 % av detektorerna provas när anläggningen har larmadresser, här minst '+Math.max(1,Math.ceil(TS.det*0.02))+' st, och proven ska spridas över anläggningen och året (11.5.3 b).'}));

    b.appendChild(row('Tekniker',inp('text',P.by,function(v){P.by=v;commit();})));
    b.appendChild(row('Anmärkning',inp('text',rp.note,function(v){rp.note=v;commit();})));
    b.appendChild(h('div',{class:'stack'},[btn(tool==='db'?'Ljudmätning på – tryck i ritningen':'Lägg in ljudnivå (dB)',function(){if(sheetView!=='plan'){toast('Välj ett planblad först.');return;}testing=false;setTool(tool==='db'?'select':'db');if(tool==='db'&&window.innerWidth<821)$('side').classList.remove('open');},tool==='db'?'on':'')]));
    b.appendChild(row('Bakgrund dB(A)',inp('number',rp.bg||'',function(v){rp.bg=v;commit();},{min:0,inputmode:'decimal',placeholder:'normalt högsta'})));
    b.appendChild(h('p',{class:'note',text:r7()?'SBF 110:7 hänvisar till SBF REK Utrymningslarm för ljudnivån (6.6.4). Programmet använder gränsen från SBF 110:8: minst 65 dB(A) och minst 10 dB(A) över bakgrundsnivån, här minst '+dbReq()+' dB(A). Stäm av mot den rekommendation som gäller för anläggningen. Mätpunkter under gränsen visas röda.':'Utrymningslarmet ska vara minst 65 dB(A) och minst 10 dB(A) över bakgrundsnivån, här minst '+dbReq()+' dB(A) (6.6.3.6). Mätpunkter under kravet visas röda. Mät med instrument enligt SS-EN 61672-1 (6.6.3.9).'}));
    b.appendChild(h('h3',{text:'Övriga punkter vid kvartalsprov'}));rp.chk=rp.chk||{};chkL().forEach(function(q){b.appendChild(h('div',{class:'row'},[inp('checkbox',rp.chk[q[0]],function(v){rp.chk[q[0]]=v;commit();}),h('span',{text:q[1]+' ('+q[2]+')',style:'flex:1;font-size:13px'})]));});
    b.appendChild(h('h3',{text:'Rapport'}));
    b.appendChild(h('div',{class:'stack'},[btn('Servicerapport PDF',exportReport,'pri'),btn('Rapport CSV',function(){saveFile(fname()+'_servicerapport.csv','\ufeff'+reportRows().map(function(r){return r.join(';');}).join('\n')+'\n');}),btn('Avsluta och spara omgången',closeRound)]));
    var OA=openAnm();b.appendChild(h('h3',{text:'Öppna anmärkningar från tidigare besök'}));if(!OA.length)b.appendChild(h('p',{class:'note',text:'Inga öppna anmärkningar. Fel som finns kvar när en omgång avslutas hamnar här och visas med röd triangel på ritningen tills de är åtgärdade.'}));
    OA.forEach(function(q){var r=h('div',{class:'stack'},[btn(q.pos+' · kat. '+q.k+' · '+q.d+' · '+q.t,function(){if(q.dev){sheetView='plan';activate(q.pid);sel={k:'dev',id:q.dev.id};setTool('select');focusOn([q.dev.x,q.dev.y]);}}),btn('Åtgärdad',function(){if(q.dev)delete q.dev.fault;else P.openAnm=P.openAnm.filter(function(z){return z!==q.item;});commit();})]);r.firstChild.style.flex='1';r.firstChild.style.textAlign='left';r.firstChild.style.whiteSpace='normal';b.appendChild(r);});
    var RO=rotation();if(RO.length){b.appendChild(h('h3',{text:'Sektioner som står på tur'}));b.appendChild(h('table',{html:'<tr><th>Sektion</th><th>Senast provad</th><th>Detektorer ej provade 12 mån</th></tr>'+RO.map(function(q,i){return '<tr><td>'+(i<Math.max(1,Math.ceil(RO.length*0.25))&&q.un?'<b style="color:var(--accent)">'+q.n+' ←</b>':q.n)+' '+esc(secMeta(q.n).name)+'</td><td>'+(q.last||'aldrig')+'</td><td>'+q.un+'</td></tr>';}).join('')}));
      b.appendChild(h('p',{class:'note',text:'Sorterat efter vilka sektioner som provats längst tillbaka. Pilen markerar förslag för det här besöket. Samtliga sektioner ska vara provade på ett år (11.5.3).'}));}
    var AL=ageList(),life=+(P.life||0),noY=AL.filter(function(q){return q.age==null;}).length,due=life?AL.filter(function(q){return q.age!=null&&q.age>=life;}).length:0,soon=life?AL.filter(function(q){return q.age!=null&&q.age>=life-2&&q.age<life;}).length:0;
    b.appendChild(h('h3',{text:'Detektorernas ålder'}));b.appendChild(row('Bytesintervall år',inp('number',P.life||'',function(v){P.life=Math.max(0,parseInt(v)||0);commit();},{min:0,inputmode:'numeric',placeholder:'enligt tillverkaren'})));
    b.appendChild(h('div',{class:'stack'},[btn('Sätt år på alla utan år',function(){ask('Installationsår','Året sätts på de '+noY+' detektorer som saknar år, på alla blad.',String(new Date().getFullYear()),function(v){var n=parseInt(v);if(!(n>1950&&n<2200)){toast('Ogiltigt år.');return;}allPlans().forEach(function(pl){pl.devices.forEach(function(d){var g=TYPES[d.type].g;if((g==='rök'||g==='värme')&&!d.year)d.year=n;});});commit();});}),btn('Ålderslista CSV',function(){saveFile(fname()+'_detektoralder.csv','\ufeffAdress;Typ;Blad;Installerad;Ålder år;Status\n'+AL.map(function(q){return [addrStr(q.d),TYPES[q.d.type].n,q.blad,q.d.year||'',q.age==null?'':q.age,q.age==null?'År saknas':life&&q.age>=life?'Dags att byta':life&&q.age>=life-2?'Snart dags':''].join(';');}).join('\n')+'\n');})]));
    b.appendChild(h('p',{class:'note',text:AL.length+' detektorer: '+noY+' saknar installationsår'+(life?', '+due+' har nått bytesintervallet och '+soon+' når det inom två år.':'. Ange bytesintervall för att se vilka som är dags att byta.')+' Året fyller du i under Egenskaper på varje detektor.'}));
    if(life&&due+soon)b.appendChild(h('table',{html:'<tr><th>Adress</th><th>Blad</th><th>År</th><th>Ålder</th></tr>'+AL.filter(function(q){return q.age!=null&&q.age>=life-2;}).slice(0,60).map(function(q){return '<tr><td>'+esc(addrStr(q.d))+'</td><td>'+q.blad+'</td><td>'+q.d.year+'</td><td style="color:var(--'+(q.age>=life?'err':'warn')+')">'+q.age+' år</td></tr>';}).join('')}));
    var HI=P.hist||[];b.appendChild(h('h3',{text:'Tidigare provomgångar'}));if(!HI.length)b.appendChild(h('p',{class:'note',text:'Inga sparade omgångar än. Avsluta och spara omgången lägger den här och tömmer markeringarna inför nästa besök.'}));
    else{var yr=yearCover();b.appendChild(h('p',{class:'note',text:'Senaste 12 månaderna, inklusive pågående omgång: '+yr.done+' av '+yr.det+' detektorer provade'+(yr.det?' ('+Math.round(yr.done/yr.det*100)+' %)':'')+'.'}));
      b.appendChild(h('table',{html:'<tr><th>Datum</th><th>Typ</th><th>Provade</th><th>Fel</th></tr>'+HI.slice().reverse().map(function(q){return '<tr><td>'+esc(q.d)+'</td><td>'+esc(q.type)+'<br><span style="color:var(--muted)">'+esc(q.by||'')+'</span></td><td>'+q.rows.filter(function(r){return r[4]!=='Ej åtkomlig'&&r[1]!=='Ljudmätning';}).length+'</td><td>'+q.rows.filter(function(r){return r[4]==='FEL';}).length+'</td></tr>';}).join('')}));
      b.appendChild(h('div',{class:'stack'},[btn('Historik CSV',function(){var L=['Omgång;Typ;Tekniker;Adress;Enhet;Sektion;Blad;Resultat;Tid;Anmärkning'];HI.forEach(function(q){q.rows.forEach(function(r){L.push([q.d,q.type,q.by||''].concat(r).join(';'));});});saveFile(fname()+'_provhistorik.csv','\ufeff'+L.join('\n')+'\n');})]));}
    return;}
  if(tab==='bl'){var bl=blSet(),SS=blSecs(),ids=[];SS.forEach(function(q){q[1].forEach(function(it){ids.push(it[0]);});});var dn=ids.filter(function(i){return bl.chk[i]&&bl.chk[i].s;}).length;
    b.appendChild(h('h3',{text:'BL 401 – kontroll och provning av brandlarm'}));
    provRow(b);
    b.appendChild(row('Datum',inp('text',bl.datum,function(v){bl.datum=v;commit();})));b.appendChild(row('År',inp('text',bl.ar,function(v){bl.ar=v;commit();})));b.appendChild(row('Kvartal',sele([['Q1','Q1'],['Q2','Q2'],['Q3','Q3'],['Q4','Q4']],bl.kv,function(v){bl.kv=v;commit();})));
    b.appendChild(row('Tekniker',inp('text',P.by,function(v){P.by=v;commit();})));
    b.appendChild(h('div',{class:'sum',html:'<span><strong>'+dn+' / '+ids.length+'</strong>Punkter ifyllda</span><span><strong style="color:var(--err)">'+blAnm().length+'</strong>Anmärkningar</span>'}));
    b.appendChild(h('div',{class:'stack'},[btn('Sätt alla tomma punkter till OK',function(){ids.forEach(function(i){if(!bl.chk[i]||!bl.chk[i].s)bl.chk[i]={s:'ok'};});commit();})]));
    SS.forEach(function(q){b.appendChild(h('h3',{text:q[0]}));q[1].forEach(function(it){var c=bl.chk[it[0]]||{};
      var tri=h('div',{class:'stack'},[['ej','Ingår ej'],['ok','OK'],['anm','Anm.']].map(function(z){return btn(z[1],function(){var cur=bl.chk[it[0]]||{};bl.chk[it[0]]=cur.s===z[0]?{}:{s:z[0],t:cur.t,k:cur.k||'2'};commit();},c.s===z[0]?'on':'');}));
      b.appendChild(h('div',{class:'chk '+(c.s==='anm'?'fel':c.s==='ok'?'ok':'info'),style:'cursor:default;display:block'},[h('div',{},[h('b',{text:it[0]+'  ',style:'display:inline'}),h('span',{text:it[1]})]),tri]));
      if(c.s==='anm'){var pr=BLPRE[it[0]]||[];if(pr.length)b.appendChild(row('Vanliga',sele([['','Välj vanlig anmärkning …']].concat(pr.map(function(q,qi){return [String(qi),q[0]+' (kat. '+q[1]+')'];})),'',function(v){if(v==='')return;var q=pr[+v],cc=bl.chk[it[0]];cc.t=cc.t&&cc.t.trim()?cc.t.trim()+'; '+q[0]:q[0];cc.k=q[1];commit();})));b.appendChild(row('Anmärkning',inp('text',c.t||'',function(v){bl.chk[it[0]].t=v;commit();})));b.appendChild(row('Kategori',sele([['1','1 – omgående'],['2','2 – inom 3 månader'],['3','3 – inom 1 år']],c.k||'2',function(v){bl.chk[it[0]].k=v;commit();})));}
      if(it[0]==='2.4'){var tb=testedBySec(),nn=0;Object.keys(tb).forEach(function(k){nn+=tb[k].length;});b.appendChild(h('p',{class:'note',text:'Från ritningen: '+nn+' provade adresser i '+Object.keys(tb).length+' sektioner. De listas i bilagan Sektioner och detektorer.'}));b.appendChild(row('Fellarm i sektion',inp('text',bl.felSek||'',function(v){bl.felSek=v;commit();})));}
      if(it[0]==='2.7'){b.appendChild(row('Brandlarm kl',inp('text',bl.brandTid||'',function(v){bl.brandTid=v;commit();},{placeholder:'hh:mm'})));b.appendChild(row('Fellarm kl',inp('text',bl.felTid||'',function(v){bl.felTid=v;commit();},{placeholder:'hh:mm'})));}
      if(it[0]==='3.4'){[['st','Antal batterier'],['volt','Volt'],['ah','Ah'],['byte','Bytesdatum'],['ladd','Laddspänning V']].forEach(function(z){b.appendChild(row(z[1],inp('text',bl.batt[z[0]]||'',function(v){bl.batt[z[0]]=v;commit();})));});}});});
    var AN=blAnm();b.appendChild(h('h3',{text:'Anmärkningar i protokollet'}));if(!AN.length)b.appendChild(h('p',{class:'note',text:'Inga anmärkningar.'}));else b.appendChild(h('table',{html:'<tr><th>Pos</th><th>Anmärkning</th><th>Kat.</th></tr>'+AN.map(function(a){return '<tr><td>'+esc(a.pos)+'</td><td>'+esc(a.t)+'</td><td>'+esc(a.k)+'</td></tr>';}).join('')}));
    b.appendChild(h('p',{class:'note',text:'Enheter som är markerade med fel i ritningen och öppna anmärkningar från tidigare besök kommer med automatiskt.'}));
    b.appendChild(h('h3',{text:'Signatur och protokoll'}));b.appendChild(h('div',{class:'stack'},[btn(bl.sign?'Byt kundens signatur':'Kundens signatur',openSig),bl.sign?btn('Ta bort signatur',function(){delete bl.sign;delete bl.signT;SIGIMG=null;commit();}):null]));
    if(bl.sign)b.appendChild(h('img',{src:bl.sign,alt:'Kundens signatur',style:'max-width:220px;border:1px solid var(--line);border-radius:5px;background:#fff'}));
    b.appendChild(h('div',{class:'stack'},[btn('BL 401 som PDF',exportBL,'pri'),btn('Avsluta och spara omgången',closeRound)]));
    b.appendChild(h('p',{class:'note',text:'Avsluta och spara lägger provet och protokollets svar i historiken, flyttar kvarstående fel till öppna anmärkningar och tömmer formuläret inför nästa besök. Skapa PDF:en först.'}));
    return;}
  if(tab==='auto'){var R0=check(),nf=R0.filter(function(r){return r.l==='fel';}).length,nw=R0.filter(function(r){return r.l==='varning';}).length;
    b.appendChild(h('h3',{text:'Gör om en gammal ritning till mallen'}));
    b.appendChild(h('p',{class:'note',text:'Gå igenom stegen i ordning. Den gamla ritningen ligger kvar som underlag, och det du lägger ovanpå ritas i nuvarande mall. Steg 2b låter Claude läsa av symboler och adresser ur bilden som förslag. Tolkningen kan missa, hitta fel eller placera snett, så jämför alltid mot originalet.'}));
    function step(n,t,fn,pri){var r=h('div',{class:'stack'},[btn(n+'. '+t,fn,pri?'pri':'')]);r.firstChild.style.flex='1';r.firstChild.style.textAlign='left';b.appendChild(r);}
    function away(fn){return function(){if(sheetView!=='plan'){toast('Välj ett planblad först.');return;}if(window.innerWidth<821)$('side').classList.remove('open');fn();};}
    step(1,'Lägg in den gamla ritningen',function(){if(sheetView!=='plan'){toast('Välj ett planblad först.');return;}$('fImg').click();},!P.underlay);
    step(2,'Kalibrera skalan',away(function(){setTool('calib');}),P.underlay&&!P.calibrated);
    if(aiBusy)b.appendChild(h('div',{class:'stack'},[h('span',{class:'note',text:'Tolkar '+(aiBusy.b?'blad '+aiBusy.b+', ':'')+'ruta '+aiBusy.i+' av '+aiBusy.n+' …'}),btn('Stoppa',function(){if(aiCtl)aiCtl.abort();})]));
    else step('2b','Tolka gamla ritningen med AI',function(){if(window.innerWidth<821)$('side').classList.remove('open');aiRead();});
    if(!aiBusy&&allPlans().filter(function(q){return q.underlay;}).length>1)step('2b','Tolka alla blad med AI',function(){if(window.innerWidth<821)$('side').classList.remove('open');aiRead(true);});
    step('2a','Skanna underlaget efter röda symboler (utan AI)',away(scanRed));
    step('2c','Byt ut gamla symboler och adresser mot nya',away(function(){swapOld(true);}));
    var NA=P.devices.filter(function(d){return d.ai;}).length;if(NA){b.appendChild(h('p',{class:'note',text:NA+' förslag från AI-tolkningen på bladet, markerade med orange streckad ring. Flytta, byt typ eller ta bort dem som är fel innan du godkänner.'}));
      b.appendChild(h('div',{class:'stack'},[btn('Godkänn alla förslag',function(){P.devices.forEach(function(d){delete d.ai;});commit();},'pri'),btn('Ta bort alla förslag',function(){P.devices=P.devices.filter(function(d){return !d.ai;});commit();})]));}
    var sl=h('input',{type:'range',min:0,max:85,step:5,value:Math.round((P.fade||0)*100)});sl.addEventListener('input',function(){P.fade=sl.value/100;draw();});sl.addEventListener('change',function(){commit();});b.appendChild(row('3. Tona ned',sl));
    step(4,'Sektionera automatiskt',away(autoSection),P.calibrated&&!P.areas.length);
    step(5,'Placera detektorer automatiskt',away(autoDetect));
    step(6,'Skapa bästa kabelväg',away(autoRoute));
    step(7,'Adressera i kabelordning',function(){renumber(true);});
    step(8,'Kontrollera mot '+RN()+' ('+nf+' fel, '+nw+' varningar)',function(){tab='chk';refresh();});
    step(9,'Exportera serviceritningar som PDF',function(){exportPDF(false);});
    b.appendChild(h('p',{class:'note',text:'Steg 5 sätter rökdetektorer efter ytan i varje rum. Om den gamla ritningen redan visar var detektorerna sitter placerar du dem hellre själv ovanpå de gamla med Symbol, så stämmer ritningen med verkligheten.'}));
    return;}
  if(sheetView!=='plan'&&tab!=='proj'&&tab!=='sek'){b.appendChild(h('p',{class:'note',text:'Välj ett planblad för att rita. Det här bladet redigeras under fliken Blad.'}));return;}
  if(tab==='prop'){o=get(sel);
    if(!o){b.appendChild(h('p',{class:'note',text:'Välj en symbol, yta eller kabel i ritningen för att se och ändra dess egenskaper.'}));
      b.appendChild(h('h3',{text:'Kom igång'}));['1. Lägg in ritningen som underlag under Projekt (bild, foto eller PDF) och kalibrera skalan.','2. Rita rum och sektioner med Yta.','3. Placera detektorer, brandknappar och larmdon med Symbol.','4. Rita kabelvägen med Kabel.','5. Kör Kontroll och exportera under Projekt.'].forEach(function(t){b.appendChild(h('p',{class:'note',text:t}));});return;}
    if(sel.k==='dev'){b.appendChild(h('h3',{text:TYPES[o.type].n}));
      b.appendChild(row('Typ',sele(ORDER.map(function(k){return [k,TYPES[k].n];}),o.type,function(v){o.type=v;newAddr(o);commit();})));
      if(TYPES[o.type].ld&&TYPES[o.type].g==='rök'&&!sysConv())b.appendChild(row('Larmdonets adress',inp('number',o.addr2==null?'':o.addr2,function(v){if(v===''){delete o.addr2;delete o.loop2;}else{o.addr2=Math.max(1,parseInt(v)||1);o.loop2=o.loop||1;}commit();},{min:1,inputmode:'numeric',placeholder:'t.ex. 229'})));
      b.appendChild(row('Storlek %',inp('number',Math.round((o.k||1)*100),function(v){var q=Math.max(30,Math.min(300,parseInt(v)||100))/100;if(q===1)delete o.k;else o.k=q;commit();},{min:30,max:300,inputmode:'numeric'})));
      if(TYPES[o.type].a){b.appendChild(row(isConv(o)?'Larmdonsslinga':sysConv()?'Sektionsledning':'Slinga',inp('number',o.loop||1,function(v){o.loop=Math.max(1,parseInt(v)||1);commit();},{min:1,inputmode:'numeric'})));
        b.appendChild(row(isConv(o)||sysConv()?'Nummer':'Adress',inp('number',o.addr,function(v){o.addr=Math.max(1,parseInt(v)||1);commit();},{min:1,inputmode:'numeric'})));
        var sn=secOf(o);b.appendChild(row('Sektion',inp('text',sn?sn+' – '+secMeta(sn).name:'Utanför ritade ytor',function(){},{disabled:''})));}
      if(TYPES[o.type].g==='rök'||TYPES[o.type].g==='värme')b.appendChild(row('Installerad år',inp('number',o.year||'',function(v){var n=parseInt(v);if(n>1950&&n<2200)o.year=n;else delete o.year;commit();},{min:1950,max:2199,inputmode:'numeric',placeholder:'t.ex. 2015'})));
      if(o.type==='rd')b.appendChild(row('Flersensor',inp('checkbox',o.multi,function(v){o.multi=v;commit();})));
      if(o.type==='pil')b.appendChild(row('Riktning',sele([[0,'Höger'],[90,'Upp'],[180,'Vänster'],[270,'Ned']],o.rot||0,function(v){o.rot=+v;commit();})));
      if(!TYPES[o.type].a)b.appendChild(row('Text i ruta',inp('text',o.label||'',function(v){o.label=v;commit();})));
      b.appendChild(row('Anteckning',inp('text',o.note||'',function(v){o.note=v;commit();})));
      if(o.ai)b.appendChild(h('div',{class:'stack'},[btn('Godkänn förslaget',function(){delete o.ai;commit();},'pri')]));
      if(svc&&testable(o)){b.appendChild(h('h3',{text:'Provning'}));b.appendChild(row('Resultat',sele([['','Inte provad'],['ok','Provad utan anmärkning'],['fel','Provad med fel'],['ea','Ej åtkomlig']],o.test?o.test.r:'',function(v){setTest(o,v||null);commit();})));
        if(o.fault)b.appendChild(h('div',{class:'stack'},[h('span',{class:'note',text:'Öppen anmärkning sedan '+o.fault.d+' (kat. '+o.fault.k+'): '+(o.fault.n||'fel vid prov')}),btn('Åtgärdad',function(){delete o.fault;commit();},'pri')]));
        if(o.test&&o.test.r==='fel')b.appendChild(row('Kategori',sele([['1','1 – omgående'],['2','2 – inom 3 månader'],['3','3 – inom 1 år']],o.test.k||'2',function(v){o.test.k=v;commit();})));
        if(o.test){b.appendChild(row('Anmärkning',inp('text',o.test.n||'',function(v){o.test.n=v;commit();})));
          b.appendChild(h('div',{class:'stack'},[btn(o.test.photo?'Byt foto':'Lägg till foto',function(){photoFor=o.id;$('fPhoto').click();}),o.test.photo?btn('Ta bort foto',function(){delete o.test.photo;commit();}):null]));if(o.test.photo)b.appendChild(h('img',{src:o.test.photo,alt:'Foto på enheten',style:'max-width:100%;border-radius:5px'}));b.appendChild(row('Tid',inp('text',o.test.t.slice(0,16).replace('T',' '),function(){},{disabled:''})));}}}
    if(sel.k==='area'&&P.kind==='situ'){b.appendChild(h('h3',{text:'Byggnad'}));b.appendChild(row('Yta',inp('text',fmt(polyArea(o.pts),0)+' m²',function(){},{disabled:''})));b.appendChild(h('p',{class:'note',text:'Dra i hörnen för att ändra formen.'}));}
    if(sel.k==='area'&&P.kind!=='situ'){var m=secMeta(o.sec);b.appendChild(h('h3',{text:'Yta i sektion '+o.sec}));
      b.appendChild(row('Sektion nr',inp('number',o.sec,function(v){o.sec=Math.max(1,parseInt(v)||1);lastSec=o.sec;secMeta(o.sec);commit();},{min:1,inputmode:'numeric'})));
      b.appendChild(row('Namn',inp('text',m.name,function(v){m.name=v;commit();})));
      b.appendChild(row('Färg',inp('color',m.color,function(v){m.color=v;commit();})));
      b.appendChild(row('Antal rum',inp('number',secRooms(o.sec),function(v){m.rooms=Math.max(0,parseInt(v)||0);commit();},{min:0,inputmode:'numeric'})));
      b.appendChild(row('Yta',inp('text',fmt(polyArea(o.pts))+' m²',function(){},{disabled:''})));
      var nd=needOf(o),inR=P.devices.filter(function(d){return inPoly(d.x,d.y,o.pts);}),nr=inR.filter(function(d){return TYPES[d.type].g==='rök';}).length,nv=inR.filter(function(d){return TYPES[d.type].g==='värme';}).length;
      b.appendChild(row('Detektorbehov',inp('text',nd.rd+' rök eller '+nd.vd+' värme',function(){},{disabled:''})));
      b.appendChild(row('Finns nu',inp('text',nr+' rök, '+nv+' värme',function(){},{disabled:''})));
      b.appendChild(h('p',{class:'note',text:'Behovet räknas på ytan och formen: högst 100 m² och 10 m till närmaste rökdetektor, eller 30 m² och 5 m för värmedetektor (6.5.2.1, 6.5.3.1).'}));
      b.appendChild(h('p',{class:'note',text:'Dra i hörnen för att ändra formen. Dra i en liten punkt mitt på en sida för att lägga till ett hörn. Namn, färg och antal rum gäller hela sektionen.'}));}
    if(sel.k==='clip'){b.appendChild(h('h3',{text:'Urklipp'}));b.appendChild(h('p',{class:'note',text:'En bit av den uppladdade ritningen. Dra den dit den ska vara. Den följer med i PDF-utskriften men inte i DXF.'}));
      b.appendChild(row('Byt mot symbol',sele([['','Välj typ …']].concat(ORDER.map(function(k){return [k,TYPES[k].n];})),'',function(v){if(!v)return;var d={id:uid('d'),type:v,x:o.x+o.w/2,y:o.y+o.h/2,note:''};newAddr(d);if(v==='pil')d.rot=0;P.devices.push(d);clipDrop(o);sel={k:'dev',id:d.id};commit();toast('Urklippet är utbytt mot '+TYPES[v].n+'. Kontrollera adressen.');})));
      b.appendChild(btn('Kopiera',function(){var k=JSON.parse(JSON.stringify(o)),of=Math.max(0.4,o.h*0.6);k.id=uid('k');k.x+=of;k.y+=of;delete k.cut;P.clips.push(k);sel={k:'clip',id:k.id};commit();toast('Kopian ligger snett nedanför. Dra den på plats.');}));
      if(o.cut)b.appendChild(btn('Lägg tillbaka i ritningen',function(){P.clips=P.clips.filter(function(q){return q!==o;});sel=null;commit();toast('Biten ligger på sin gamla plats igen.');}));
      b.appendChild(btn('Ta bort',delSel));}
    if(sel.k==='text'){b.appendChild(h('h3',{text:'Text'}));b.appendChild(row('Text',inp('text',o.t,function(v){o.t=v||o.t;commit();})));}
    if(sel.k==='road'){b.appendChild(h('h3',{text:'Väg'}));b.appendChild(row('Namn',inp('text',o.name||'',function(v){o.name=v;commit();})));b.appendChild(row('Bredd m',inp('number',o.w||6,function(v){o.w=Math.max(1,parseFloat(v)||6);commit();},{min:1,inputmode:'decimal'})));}
    if(sel.k==='cable'){b.appendChild(h('h3',{text:'Kabel'}));
      b.appendChild(row('Typ',sele([['',sysConv()?'Sektionsledning':'Detektorslinga'],['ld','Larmdonsslinga']],o.kind||'',function(v){if(v)o.kind=v;else delete o.kind;commit();})));
      b.appendChild(row(o.kind==='ld'?'Larmdonsslinga':LW(1),inp('number',o.loop||1,function(v){o.loop=Math.max(1,parseInt(v)||1);commit();},{min:1,inputmode:'numeric'})));
      if(sysConv()&&o.kind!=='ld')b.appendChild(row('Ändmotstånd i änden',inp('checkbox',!!o.open,function(v){if(v)o.open=true;else delete o.open;commit();})));
      b.appendChild(row('Längd i plan',inp('text',fmt(lineLen(o.pts))+' m',function(){},{disabled:''})));
      b.appendChild(row('Med 20 % påslag',inp('text',fmt(lineLen(o.pts)*1.2)+' m',function(){},{disabled:''})));}
    b.appendChild(h('div',{class:'stack'},[btn('Ta bort',delSel)]));}
  if(tab==='sek'){var SI=secInfo(),rows=Object.keys(SI).map(Number).sort(function(x,y){return x-y;}).map(function(n){var q=SI[n],r=secMeta(n).rooms>0?secMeta(n).rooms:q.rooms;
      return '<tr><td><span class="sw" style="background:'+esc(secMeta(n).color)+'"></span>'+n+'</td><td>'+esc(secMeta(n).name)+'<br><span style="color:var(--muted)">'+esc(ranges(q.addr.sort()))+(q.blad.length?' · blad '+q.blad.join(', '):'')+'</span></td><td>'+fmt(q.A)+'</td><td>'+r+'</td><td>'+(maxSecArea(r)||'–')+'</td></tr>';});
    b.appendChild(h('table',{html:'<tr><th>Nr</th><th>Omfattning och adresser</th><th>m²</th><th>Rum</th><th>Max m²</th></tr>'+(rows.join('')||'<tr><td colspan="5">Inga sektioner än.</td></tr>')}));
    b.appendChild(h('p',{class:'note',text:'Max m² är största sektionsyta enligt tabell '+refT('6.3.1.5')+', kolumnen Normalt.'}));
    if(svc&&sheetView==='plan'&&P.areas.length){b.appendChild(h('h3',{text:'Rum och detektorbehov på bladet'}));
      b.appendChild(h('table',{html:'<tr><th>Sekt.</th><th>Yta m²</th><th>Behov</th><th>Finns</th></tr>'+P.areas.map(function(a){var nd=needOf(a),inR=P.devices.filter(function(d){return inPoly(d.x,d.y,a.pts);}),nr=inR.filter(function(d){return TYPES[d.type].g==='rök';}).length,nv=inR.filter(function(d){return TYPES[d.type].g==='värme';}).length,okk=nr*100+nv*30>=polyArea(a.pts)&&(nr+nv)>0;
        return '<tr><td>'+a.sec+'</td><td>'+fmt(polyArea(a.pts))+'</td><td>'+nd.rd+' rök / '+nd.vd+' värme</td><td style="color:var(--'+(okk?'ok':'err')+')">'+nr+' rök, '+nv+' värme</td></tr>';}).join('')}));
      b.appendChild(h('div',{class:'stack'},[btn('Placera detektorer automatiskt',autoDetect,'pri')]));
      b.appendChild(h('p',{class:'note',text:'Automatisk placering sätter rökdetektorer i rum som saknar detektor, jämnt fördelade och minst 0,5 m från kanten där det går.'}));}
    b.appendChild(h('div',{class:'stack'},[svc?btn('Sektionera automatiskt',autoSection,'pri'):null,btn('Numrera om sektioner',renumberSections),btn('Kopiera som text',function(){copy(listText('sek'));})]));
    b.appendChild(h('p',{class:'note',text:svc?'Automatisk sektionering letar upp slutna rum i underlaget och ersätter de ytor som finns. Tryck sedan på en yta och välj sektion med knapparna S1, S2 … ovanför ritningen, eller dra i hörnen.':'Tryck på en yta i ritningen och välj sektion med knapparna S1, S2 … ovanför ritningen. Automatiska funktioner finns i serviceläget.'}));}
  if(tab==='enh'){searchRow(b);var L=P.devices.filter(function(d){return d.addr!=null;}).sort(function(a,b){return (a.loop-b.loop)||a.addr-b.addr;});
    var t=h('table',{html:'<tr><th>'+AW()+'</th><th>Typ</th><th>Sekt.</th></tr>'});L.forEach(function(d){var tr=h('tr',{class:'pick',html:'<td>'+esc(addrStr(d))+'</td><td>'+esc(TYPES[d.type].n+(d.multi?' (flersensor)':''))+(d.note?'<br><span style="color:var(--muted)">'+esc(d.note)+'</span>':'')+'</td><td>'+(secOf(d)||'–')+'</td>'});tr.addEventListener('click',function(){sel={k:'dev',id:d.id};setTool('select');focusOn([d.x,d.y]);});t.appendChild(tr);});
    b.appendChild(t);if(!L.length)b.appendChild(h('p',{class:'note',text:'Inga adresserade enheter än.'}));
    var ML=matList();b.appendChild(h('h3',{text:'Materiallista, alla blad'}));P.art=P.art||{};
    var mtb=h('table',{html:'<tr><th>Artikel</th><th>Antal</th><th>Artikelnr</th></tr>'});ML.forEach(function(m){var tr=h('tr',{}),t3=h('td',{}),ai=inp('text',P.art[m.k]||'',function(v){P.art[m.k]=v;commit();},{placeholder:'–'});ai.style.width='92px';tr.appendChild(h('td',{text:m.n}));tr.appendChild(h('td',{text:m.q+' '+m.u}));t3.appendChild(ai);tr.appendChild(t3);mtb.appendChild(tr);});b.appendChild(mtb);
    if(!ML.length)b.appendChild(h('p',{class:'note',text:'Inget material än.'}));else b.appendChild(h('p',{class:'note',text:'Kabel är längden i plan med 20 % påslag. Höjdskillnader, slack och dragning i schakt ingår inte. Artikelnummer skriver du in själv och de följer med i CSV-filen.'}));
    b.appendChild(h('div',{class:'stack'},[svc?btn('Skapa bästa kabelväg',autoRoute,'pri'):null,svc?btn(sysConv()?'Numrera i kabelordning':'Adressera i kabelordning',function(){renumber(true);}):null,btn(sysConv()?'Numrera om allt':'Adressera om allt',function(){renumber(false);}),btn('Kopiera som text',function(){copy(listText('enh'));}),btn('Kopiera materiallistan',function(){copy(matText('\t'));})]));}
  if(tab==='chk'){b.appendChild(h('div',{class:'stack'},[btn(finalRes?'Visa bara det här bladet':'Slutkontroll av hela ritningssatsen',function(){finalRes=finalRes?null:finalCheck();refresh();},finalRes?'on':'pri'),finalRes?btn('Granskningsrapport PDF',exportFinal,'pri'):null]));
    var R=finalRes?(finalRes=finalCheck()):check(),n={fel:0,varning:0,info:0,ok:0};R.forEach(function(r){n[r.l]++;});
    b.appendChild(h('div',{class:'sum',html:'<span><strong style="color:var(--err)">'+n.fel+'</strong>Fel</span><span><strong style="color:var(--warn)">'+n.varning+'</strong>Varningar</span><span><strong>'+n.info+'</strong>Upplysningar</span>'}));
    ['fel','varning','ok','info'].forEach(function(l){R.filter(function(r){return r.l===l;}).forEach(function(r){var e=h('div',{class:'chk '+l},[h('b',{text:l}),h('div',{},[h('span',{text:(r.b?r.b+': ':'')+r.t}),r.ref?h('small',{text:refS(r.ref)}):null])]);if(r.f)e.addEventListener('click',function(){focusOn(r.f);if(window.innerWidth<821)$('side').classList.remove('open');});b.appendChild(e);});});
    b.appendChild(h('p',{class:'note',text:'Kontrollen gäller det blad som visas och räknar på ritade ytor: detektorer per yta, täckningsavstånd, avstånd till kant, sektionsstorlek, brandknappar, larmdon, slingor och adresser. Takhöjd, balkar, undertak, ventilation och brandcellsgränser kontrolleras inte. Projekteringen ska göras eller granskas av anläggarfirma eller behörig ingenjör (6.16.1).'}));}
  if(tab==='proj'){b.appendChild(row('Objektets namn',inp('text',P.name,function(v){P.name=v||'Projekt';$('pname').value=P.name;commit();})));b.appendChild(h('h3',{text:'Underlag'}));
    b.appendChild(h('div',{class:'stack'},[btn('Ladda upp serviceritning (PDF, alla blad)',function(){$('fSet').click();},'pri')]));
    b.appendChild(h('div',{class:'stack'},[btn('Lägg in bild, foto eller PDF',function(){$('fImg').click();}),btn('Räta upp foto',function(){if(!P.underlay||!img){toast('Lägg in ett foto först.');return;}if(P.areas.length||P.devices.length||P.cables.length){toast('Räta upp fotot innan du ritar på bladet. Det som redan är ritat skulle hamna fel.');return;}if(window.innerWidth<821)$('side').classList.remove('open');setTool('rect4');}),btn('Kalibrera skala',function(){if(window.innerWidth<821)$('side').classList.remove('open');setTool('calib');})]));
    b.appendChild(h('h3',{text:'Lager'}));P.lay=P.lay||{};[['ul','Underlag'],['area','Sektionsfärger'],['sec','Sektionsnummer'],['lab','Adressrutor'],['txt','Röd text'],['dim','Mått'],['rev','Revideringsmoln']].forEach(function(q){b.appendChild(row(q[1],inp('checkbox',LY(q[0]),function(v){P.lay[q[0]]=v;commit();})));});
    b.appendChild(row('Kabel',inp('checkbox',!P.hideCable,function(v){P.hideCable=!v;commit();})));
    b.appendChild(h('p',{class:'note',text:'Släckta lager döljs både på skärmen och i PDF. Lagren gäller alla blad.'}));
    if(P.underlay){b.appendChild(h('h3',{text:'Rensa underlaget'}));
      b.appendChild(h('div',{class:'stack'},[btn('Ta bort text',function(){cleanUnderlay(1.0);}),btn('Ta bort text och lös inredning',function(){cleanUnderlay(4.5);}),btn('Skanna efter symboler',scanRed),btn('Byt ut gamla symboler',function(){swapOld(false);}),btn('Byt ut gamla symboler och adresser',function(){swapOld(true);}),btn('Sudda område',function(){if(window.innerWidth<821)$('side').classList.remove('open');setTool('erase');}),btn('Vrid underlaget',ulTurn),btn('Beskär underlaget',function(){if(window.innerWidth<821)$('side').classList.remove('open');setTool('crop');}),btn('Återställ underlaget',ulRestore)]));
      b.appendChild(h('p',{class:'note',text:'Ta bort text plockar bort bokstäver, siffror och små symboler som inte sitter ihop med väggarna. Det andra valet tar även möbler och annat som står fritt. Kalibrera skalan först, eftersom storleken avgör vad som tas bort. Text som rör vid en vägglinje blir kvar; den tar du med Sudda område. Byt ut gamla symboler tar bort den gamla symbolen under varje ny symbol du har placerat, så att de nya kan flyttas utan att de gamla syns. Valet med adresser tar också bort liten text inom 1 m från symbolen. Återställning går bara innan du laddar om sidan.'}));}
    b.appendChild(h('p',{class:'note',text:'På telefon och iPad kan du fotografera ritningen direkt. Fota rakt framifrån och kalibrera sedan mot ett känt mått. Av en PDF används första sidan.'}));
    b.appendChild(h('h3',{text:'Ritning'}));
    b.appendChild(row('Ritningsskala 1:',inp('number',P.scaleN,function(v){P.scaleN=Math.max(1,parseInt(v)||100);commit();},{min:1,inputmode:'numeric'})));
    b.appendChild(row('Symbolstorlek %',inp('number',Math.round((P.symK||1)*100),function(v){P.symK=Math.max(30,Math.min(200,parseInt(v)||100))/100;commit();},{min:30,max:200,inputmode:'numeric'})));
    b.appendChild(row('Regelverk',sele([['8','SBF 110:8'],['7','SBF 110:7']],P.rules||'8',function(v){P.rules=v;commit();toast('Kontroll, hänvisningar och kvartalsprov följer nu '+RN()+'.');})));
    if(r7())b.appendChild(h('p',{class:'note',text:'SBF 110:7 utgåva 2 (oktober 2014). Sektionstabell, detektorytor och avstånd är samma som i 110:8, men avsnittsnumren skiljer. Gränsen 32 per fel räknar bara detektorer och larmknappar, utrymningslarm hänvisas till SBF REK Utrymningslarm och kvartalsprovet räknas per sektion.'}));
    b.appendChild(row('System',sele([['adr','Adresserbart'],['conv','Konventionellt']],P.sysMode||'adr',function(v){if(v===(P.sysMode||'adr'))return;setSys(v);})));
    if(!sysConv())b.appendChild(row('Adresser skrivs',sele([['','Slinga och adress, 01.061'],['n','Bara nummer, 61']],P.adrFmt||'',function(v){if(v)P.adrFmt=v;else delete P.adrFmt;commit();})));
    if(sysConv())b.appendChild(h('p',{class:'note',text:'Konventionellt: varje sektion har en egen ledning från centralen som slutar i ett ändmotstånd. Enheterna märks sektion/nummer, till exempel 3/2. Larmdonen ligger på egen larmdonsslinga och adressmoduler saknar nummer. När du byter system numreras allt om och kabelvägarna tas bort.'}));
    else b.appendChild(row('Larmdon',sele([['loop','Adresserbara på slingan'],['conv','Konventionella, egen larmdonsslinga']],P.ldMode||'loop',function(v){P.ldMode=v;P.devices.forEach(function(d){if(d.type==='larmdon'||d.type==='kombi'||d.type==='blixt')d.addr=null;});P.devices.forEach(function(d){if(d.addr===null)d.addr=nextAddr(d.type,d.loop||1);});P.cables=P.cables.filter(function(c){return v==='conv'||c.kind!=='ld';});commit();toast(v==='conv'?'Larmdonen ligger nu på egen larmdonsslinga. Skapa kabelväg på nytt.':'Larmdonen ligger nu på detektorslingan. Skapa kabelväg på nytt.');})));
    b.appendChild(row('Visa kabel',inp('checkbox',!P.hideCable,function(v){if(v===P.hideCable)toggleCable();})));
    b.appendChild(h('div',{class:'stack'},[btn('Anpassa skalan till A3',function(){P.scaleN=fitScale();commit();toast('Ritningsskalan är satt till 1:'+P.scaleN+'.');})]));
    b.appendChild(h('p',{class:'note',text:'Skalan styr symbolernas storlek. De ritas i mallens storlek på en A3-utskrift i den skalan.'}));
    b.appendChild(row('Objekt',inp('text',P.client,function(v){P.client=v;commit();})));
    b.appendChild(row('Ort',inp('text',P.ort||'',function(v){P.ort=v;commit();})));
    b.appendChild(row('Anläggningsnr',inp('text',P.anl||'',function(v){P.anl=v;commit();})));
    b.appendChild(row('Upprättad datum',inp('text',P.date||'',function(v){P.date=v;commit();},{placeholder:'dagens datum'})));
    b.appendChild(h('h3',{text:'Revideringar'}));var RV=P.revs||(P.revs=[]);
    RV.forEach(function(r,ri){b.appendChild(row('Rev '+r.nr,inp('text',r.txt||'',function(v){r.txt=v;commit();},{placeholder:'Vad som ändrats'})));b.appendChild(row('Datum och av',h('div',{class:'stack'},[inp('text',r.date||'',function(v){r.date=v;commit();}),inp('text',r.by||'',function(v){r.by=v;commit();},{placeholder:'signatur'})])));b.appendChild(h('div',{class:'stack'},[btn('Ta bort rev '+r.nr,function(){RV.splice(ri,1);commit();})]));});
    b.appendChild(h('div',{class:'stack'},[btn('Ny revidering',function(){ask('Ny revidering','Skriv kort vad som har ändrats. Bokstav, datum och signatur fylls i automatiskt.','',function(v){var nr=String.fromCharCode(65+Math.min(25,RV.length));RV.push({nr:nr,date:now().slice(0,10),by:P.by||'',txt:String(v||'').trim()});commit();toast('Revidering '+nr+' är tillagd och syns i namnrutan på alla blad.');});},'pri')]));
    b.appendChild(h('div',{class:'stack'},[btn('Rita revideringsmoln',function(){if(sheetView!=='plan'){toast('Välj ett planblad först.');return;}if(window.innerWidth<821)$('side').classList.remove('open');setTool('cloud');})]));
    if(!RV.length)b.appendChild(row('Reviderad (fri text)',inp('text',P.rev||'',function(v){P.rev=v;commit();},{placeholder:'av och datum'})));
    b.appendChild(row('Visa granskningsrad',inp('checkbox',P.noNote!==true,function(v){P.noNote=!v;commit();})));
    b.appendChild(row('Bladnamn',inp('text',P.sheet,function(v){P.sheet=v;commit();})));
    b.appendChild(row('Upprättad av',inp('text',P.by,function(v){P.by=v;commit();})));
    var ci=P.cie||(P.cie={model:'',maxUnits:'',loops:'',maxLen:''});b.appendChild(h('h3',{text:'Centralapparat'}));
    b.appendChild(row('Färdigt val',sele([['','Välj modell …']].concat(CIE.map(function(q,i){return [String(i),q.n];})),'',function(v){if(v==='')return;var q=CIE[+v];ci.model=q.n;ci.loops=q.loops||'';ci.maxUnits=q.maxUnits||'';ci.det=q.det||'';ci.mod=q.mod||'';ci.maxLen='';ci.note=q.note;commit();toast('Gränsvärden för '+q.n+' är ifyllda. Stäm av mot databladet för just din central.');})));
    b.appendChild(row('Fabrikat, modell',inp('text',ci.model,function(v){ci.model=v;commit();},{list:'cieList',placeholder:'t.ex. Schneider FX'})));
    if(ci.note)b.appendChild(h('p',{class:'note',text:ci.note}));
    if(!sysConv()){b.appendChild(row('Detektorer/slinga',inp('number',ci.det||'',function(v){ci.det=v;commit();},{min:0,inputmode:'numeric',placeholder:'max'})));b.appendChild(row('Övriga/slinga',inp('number',ci.mod||'',function(v){ci.mod=v;commit();},{min:0,inputmode:'numeric',placeholder:'max'})));}
    b.appendChild(row(sysConv()?'Enheter/sektion':'Enheter/slinga',inp('number',ci.maxUnits,function(v){ci.maxUnits=v;commit();},{min:0,inputmode:'numeric',placeholder:'max'})));
    b.appendChild(row(sysConv()?'Antal sektioner':'Antal slingor',inp('number',ci.loops,function(v){ci.loops=v;commit();},{min:0,inputmode:'numeric',placeholder:'max'})));
    b.appendChild(row(sysConv()?'Ledningslängd m':'Slinglängd m',inp('number',ci.maxLen,function(v){ci.maxLen=v;commit();},{min:0,inputmode:'numeric',placeholder:'max'})));
    b.appendChild(h('p',{class:'note',text:'Fyll i gränserna från centralapparatens datablad. Kontrollen i serviceläget varnar när en slinga har för många enheter, för lång kabel eller när slingorna inte räcker. Modellen skrivs ut på försättsbladet.'}));
    b.appendChild(h('h3',{text:'Orienteringsritning'}));var oo=oriSet();
    [['det','Detektorer (utan adress)'],['knapp','Brandknappar'],['ld','Larmdon'],['styr','Styrningar och övrigt']].forEach(function(q){b.appendChild(row(q[1],inp('checkbox',oo[q[0]],function(v){oo[q[0]]=v;commit();})));});
    b.appendChild(h('p',{class:'note',text:'Orienteringsritningen speglar samma ritning. Sektioner, central, angreppsväg och nyckelskåp visas alltid. Adresser och kabel visas aldrig. Växla vy med knapparna uppe till höger i ritytan.'}));
    b.appendChild(h('h3',{text:'Anläggarintyg'}));
    b.appendChild(h('div',{class:'stack'},[btn('Underlag till anläggarintyg (PDF)',exportIntyg,'pri'),btn('Kopiera sektionsförteckningen',function(){copy(intygSecText('\t'));}),btn('Läs in befintligt anläggarintyg (Word)',function(){$('fIntyg').click();}),btn('Fyll i Word-blanketten från ritningen',function(){$('fIntyg2').click();})]));
    var IDf=intygDiff();if(IDf){b.appendChild(h('p',{class:'note',text:'Jämförelse mot '+(P.intygRef.file||'inläst intyg')+', antal per sektion:'}));var it=h('table',{html:'<tr><th>Sekt.</th><th>Intyget mot ritningen</th></tr>'});IDf.forEach(function(q){var tr=h('tr',{html:'<td>'+q.nr+'</td><td>'+esc(q.t)+'</td>'});if(q.bad)tr.style.color='#c0392b';it.appendChild(tr);});b.appendChild(it);b.appendChild(h('div',{class:'stack'},[btn('Ta bort jämförelsen',function(){delete P.intygRef;commit();})]));}
    b.appendChild(h('p',{class:'note',text:'Underlaget räknar detektorer, larmknappar och larmdon per sektion ur ritningen och tar med styrningarna från funktionsbeskrivningen. Kopiera sektionsförteckningen ger en tabell som går att klistra in i Word. Läs in ett befintligt intyg för att hämta sektionernas omfattning och jämföra antalen. Fyll i Word-blanketten skriver ritningens sektionsförteckning i en kopia av det intyg eller den mall du väljer. Resten av blanketten lämnas orörd.'}));
    intygExtra(b);custUI(b);
    b.appendChild(h('h3',{text:'Exportera'}));
    var ex=h('div',{class:'stack'},[btn('Serviceritning PDF',function(){exportPDF(false);},'pri'),btn('Orienteringsritning PDF',function(){exportPDF(true);},'pri'),btn('DXF för bladet (zip)',exportDXF),btn('Listor CSV',exportCSV),btn('Projektfil',exportProject)]);b.appendChild(ex);
    b.appendChild(h('p',{class:'note',id:'exNote',text:DL===null?'Den här visningen kan inte spara filer. Öppna sidan i en webbläsare på dator för att exportera.':'PDF-filerna innehåller alla blad. DXF gäller det blad som visas och sparas i en zip-fil. Projektfilen innehåller underlaget och öppnas på en annan enhet med knappen nedan.'}));
    b.appendChild(h('h3',{text:'Moln'}));
    if(!CLOUD)b.appendChild(h('p',{class:'note',text:'Molnlagring är inte tillgänglig i den här visningen. Använd projektfil för att flytta projekt mellan enheter.'}));
    else{b.appendChild(h('div',{class:'stack'},[btn(cloudBusy||'Spara i molnet',cloudSave,'pri')]));
      if(cloudList&&cloudList.length){cloudList.forEach(function(q){var r=h('div',{class:'stack'},[btn(q.name+' · '+q.t,function(){cloudOpen(q);}),btn('Ta bort',function(){cloudDel(q);})]);r.firstChild.style.flex='1';r.firstChild.style.textAlign='left';r.firstChild.style.whiteSpace='normal';b.appendChild(r);});}
      else b.appendChild(h('p',{class:'note',text:cloudList?'Inga projekt i molnet än.':'Hämtar listan …'}));
      b.appendChild(h('p',{class:'note',text:'Molnet är knutet till ditt Claude-konto. Spara här och öppna på en annan enhet. Sparandet sker när du trycker, inte automatiskt, och den senast sparade versionen gäller.'}));}
    b.appendChild(h('h3',{text:'Projekt'}));
    b.appendChild(h('div',{class:'stack'},[btn('Öppna projektfil',function(){$('fProj').click();}),btn('Nytt tomt projekt',function(){loadProject(blank());toast('Nytt projekt. Lägg in ett underlag för att börja.');}),btn('Exempel: Campus Varberg',function(){loadProject(JSON.parse(JSON.stringify(DEMO)));})]));
    b.appendChild(h('p',{class:'note',text:'Projektet sparas automatiskt i den här webbläsaren. För att fortsätta på en annan enhet sparar du en projektfil och öppnar den där.'}));}
}
function ranges(a){if(sysConv()&&a.some(function(s){return s.indexOf('/')>0;})){var bq={},oq=[];a.forEach(function(s){var p=s.split(/[\/.]/);if(p[0].charAt(0)==='L')p[0]=' '+p[0];(bq[p[0]]=bq[p[0]]||[]).push(+p[1]);});Object.keys(bq).sort(function(x,y){return (parseInt(x)||1e6)-(parseInt(y)||1e6);}).forEach(function(l){var n=bq[l].sort(function(x,y){return x-y;}),ld=l.charAt(0)===' ',f=function(v){return ld?l.trim()+'.'+String(v).padStart(2,'0'):l+'/'+v;},i=0;while(i<n.length){var j=i;while(j+1<n.length&&n[j+1]===n[j]+1)j++;oq.push(i===j?f(n[i]):f(n[i])+'-'+(ld?f(n[j]):n[j]));i=j+1;}});return oq.join(', ');}
  var by={};a.forEach(function(s){var p=s.split('.');(by[p[0]]=by[p[0]]||[]).push(+p[1]);});var out=[];Object.keys(by).sort().forEach(function(l){var n=by[l].sort(function(x,y){return x-y;}),i=0;while(i<n.length){var j=i;while(j+1<n.length&&n[j+1]===n[j]+1)j++;var f=function(v){return l+'.'+String(v).padStart(l.charAt(0)==='L'?2:3,'0');};out.push(i===j?f(n[i]):f(n[i])+'-'+f(n[j]));i=j+1;}});return out.join(', ');}
function listText(k,sep){sep=sep||'\t';var L=[];
  if(k==='sek'){L.push(['Sektion','Omfattning','Adresser','Yta m2','Rum'].join(sep));secNrs().forEach(function(n){var A=0;P.areas.forEach(function(a){if(a.sec===n)A+=polyArea(a.pts);});L.push([n,secMeta(n).name,ranges(P.devices.filter(function(d){return d.addr!=null&&secOf(d)===n;}).map(addrStr)),fmt(A),secRooms(n)].join(sep));});}
  else{L.push([AW(),'Typ','Sektion','Anteckning'].join(sep));P.devices.filter(function(d){return d.addr!=null;}).sort(function(a,b){return (a.loop-b.loop)||a.addr-b.addr;}).forEach(function(d){L.push([addrStr(d),TYPES[d.type].n+(d.multi?' (flersensor)':''),secOf(d)||'',d.note||''].join(sep));});}
  return L.join('\n');}
function matList(){var cnt={},ms={},L=[];allDevs().forEach(function(d){cnt[d.type]=(cnt[d.type]||0)+1;if(d.multi)ms[d.type]=(ms[d.type]||0)+1;});
  ORDER.forEach(function(k){if(cnt[k]&&k!=='pil')L.push({k:k,n:TYPES[k].n+(ms[k]?' (varav '+ms[k]+' flersensor)':''),q:cnt[k],u:'st'});});
  var cl={det:0,ld:0},eol=0;allPlans().forEach(function(pl){pl.cables.forEach(function(c){cl[c.kind==='ld'?'ld':'det']+=lineLen(c.pts);if(c.open)eol++;});});
  if(eol)L.push({k:'_eol',n:'Ändmotstånd sektionsledning',q:eol,u:'st'});
  if(cl.det>0)L.push({k:'_kdet',n:sysConv()?'Kabel sektionsledning':'Kabel detektorslinga',q:Math.ceil(cl.det*1.2),u:'m'});
  if(cl.ld>0)L.push({k:'_kld',n:'Kabel larmdonsslinga',q:Math.ceil(cl.ld*1.2),u:'m'});return L;}
function matText(sep){P.art=P.art||{};return [['Artikel','Antal','Enhet','Artikelnr'].join(sep)].concat(matList().map(function(m){return [m.n,m.q,m.u,P.art[m.k]||''].join(sep);})).join('\n');}
function copy(t){try{navigator.clipboard.writeText(t).then(function(){toast('Kopierat.');},function(){toast('Kunde inte kopiera här.');});}catch(e){toast('Kunde inte kopiera här.');}}

/* ---------- symbolpalett ---------- */
function renderPal(){var p=$('pal');p.innerHTML='';var gr=h('div',{class:'palgrid'});(palAll?ORDER:COMMON).forEach(function(k){var c=h('canvas',{width:80,height:80});var x=c.getContext('2d');drawSym(x,k,40,40,Math.min(2.6,62/Math.max(SYM[k].w,SYM[k].h)),0);
    var bt=h('button',{class:'btn'+(k===placeType?' on':''),type:'button'},[c,h('span',{text:TYPES[k].n})]);bt.addEventListener('click',function(){placeType=k;renderPal();if(window.innerWidth<821)$('pal').classList.remove('open');refresh();});gr.appendChild(bt);});
  p.appendChild(gr);p.appendChild(h('div',{class:'stack'},[btn(palAll?'Visa bara de vanligaste':'Visa alla symboler i mallen',function(){palAll=!palAll;renderPal();})]));}

/* ---------- underlag ---------- */
var ULORIG={};
function ulCanvas(){var u=P.underlay,c=document.createElement('canvas');c.width=u.w;c.height=u.h;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,u.w,u.h);x.drawImage(img,0,0,u.w,u.h);return c;}
function ulApply(c,msg){var u=P.underlay;if(!ULORIG[P.pid])ULORIG[P.pid]=u.src;u.src=c.toDataURL('image/jpeg',0.8);loadImg(P.pid,u.src,null);save();refresh();toast(msg);}
function cleanUnderlay(maxM,near){if(!P.underlay||!img){toast('Lägg in en ritning först.');return;}var DV=near?P.devices.filter(function(q){return q.type!=='pil';}):null;if(near&&!DV.length){toast('Placera först de nya symbolerna ovanpå de gamla, för hand eller med AI-tolkningen.');return;}toast(near?'Byter ut gamla symboler …':'Rensar underlaget …');setTimeout(function(){try{var u=P.underlay,W=u.w,H=u.h,N=W*H,c=ulCanvas(),x=c.getContext('2d'),id=x.getImageData(0,0,W,H),d=id.data,dark=new Uint8Array(N),lab=new Int32Array(N),st=new Int32Array(N),i,n=0,rm=new Uint8Array(N),cnt=0;
    for(i=0;i<N;i++)dark[i]=(d[i*4]*3+d[i*4+1]*6+d[i*4+2])/10<170?1:0;
    var lim=maxM/u.mpp;
    for(i=0;i<N;i++){if(!dark[i]||lab[i])continue;n++;var sp=0,x0=W,y0=H,x1=0,y1=0,start=sp;st[sp++]=i;lab[i]=n;var qn=0;
      while(qn<sp){var p=st[qn++],px=p%W,py=(p-px)/W;if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py;
        for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;var nx=px+dx,ny=py+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;var q=ny*W+nx;if(dark[q]&&!lab[q]){lab[q]=n;st[sp++]=q;}}}
      var dg=Math.hypot(x1-x0,y1-y0),hitc=dg<lim;if(hitc&&near){hitc=false;for(var di=0;di<DV.length&&!hitc;di++){var ex=DV[di].x/u.mpp,ey=DV[di].y/u.mpp,ddx=Math.max(x0-ex,0,ex-x1),ddy=Math.max(y0-ey,0,ey-y1),dd=Math.hypot(ddx,ddy)*u.mpp;hitc=dd<near.r||(near.t&&dg*u.mpp<0.7&&dd<near.t);}}if(hitc){cnt++;for(var k=0;k<sp;k++)rm[st[k]]=1;}}
    /* vitmåla borttagna streck med en liten marginal, men rör inte kvarvarande linjer */
    for(i=0;i<N;i++){if(!rm[i])continue;var px2=i%W,py2=(i-px2)/W;for(var b=-2;b<=2;b++)for(var a=-2;a<=2;a++){var xx=px2+a,yy=py2+b;if(xx<0||yy<0||xx>=W||yy>=H)continue;var q2=yy*W+xx;if(dark[q2]&&!rm[q2])continue;d[q2*4]=d[q2*4+1]=d[q2*4+2]=255;}}
    x.putImageData(id,0,0);ulApply(c,near?(cnt?'Gamla symboler under '+DV.length+' nya är borttagna ur underlaget. Nu kan du flytta de nya fritt.':'Hittade inga gamla symboler under de nya.'):cnt?cnt+' små objekt borttagna ur underlaget. Återställ underlaget om för mycket försvann.':'Hittade inget att ta bort.');}catch(e){toast('Underlaget kunde inte rensas på den här enheten.');}},40);}
function swapOld(txt){cleanUnderlay(1.4,{r:0.3,t:txt?1.0:0});}
function eraseRect(a,b){var u=P.underlay,c=ulCanvas(),x=c.getContext('2d'),x0=Math.min(a[0],b[0])/u.mpp,y0=Math.min(a[1],b[1])/u.mpp,w=Math.abs(a[0]-b[0])/u.mpp,hh=Math.abs(a[1]-b[1])/u.mpp;x.fillStyle='#fff';x.fillRect(x0,y0,w,hh);ulApply(c,'Området är suddat. Tryck två nya hörn för att sudda mer.');}
function cropRect(a,b){var u=P.underlay;if(!u||!img){toast('Lägg in en ritning först.');return;}var x0=Math.max(0,Math.min(a[0],b[0])),y0=Math.max(0,Math.min(a[1],b[1])),x1=Math.min(u.w*u.mpp,Math.max(a[0],b[0])),y1=Math.min(u.h*u.mpp,Math.max(a[1],b[1]));
  if(x1-x0<1||y1-y0<1){toast('Rutan blev för liten. Tryck två hörn längre isär.');return;}
  var px=Math.round(x0/u.mpp),py=Math.round(y0/u.mpp),pw=Math.round((x1-x0)/u.mpp),ph=Math.round((y1-y0)/u.mpp),c=document.createElement('canvas');c.width=pw;c.height=ph;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,pw,ph);x.drawImage(ulImg(),px,py,pw,ph,0,0,pw,ph);
  if(!ULORIG[P.pid])ULORIG[P.pid]=null;delete ULORIG[P.pid];var dx=px*u.mpp,dy=py*u.mpp,mv=function(q){q[0]-=dx;q[1]-=dy;};
  P.areas.forEach(function(r){r.pts.forEach(mv);});P.cables.forEach(function(r){r.pts.forEach(mv);});(P.roads||[]).forEach(function(r){r.pts.forEach(mv);});P.devices.forEach(function(d){d.x-=dx;d.y-=dy;});(P.texts||[]).forEach(function(d){d.x-=dx;d.y-=dy;});(P.db||[]).forEach(function(d){if(d.x!=null){d.x-=dx;d.y-=dy;}});(P.dims||[]).forEach(function(d){mv(d.a);mv(d.b);});(P.clouds||[]).forEach(function(d){mv(d.a);mv(d.b);});Object.keys(P.secPos||{}).forEach(function(n){mv(P.secPos[n]);});P.clips=(P.clips||[]).filter(function(q){return !q.gone;});P.clips.forEach(function(q){q.x-=dx;q.y-=dy;delete q.cut;});
  var src=c.toDataURL('image/jpeg',0.8);P.underlay={src:src,w:pw,h:ph,mpp:u.mpp};setTool('select');loadImg(P.pid,src,fit);commit();toast('Underlaget är beskuret. Det går inte att ångra, så lägg in originalet igen om det blev fel.');}
function ulTurn(){var u=P.underlay;if(!u||!img){toast('Lägg in en ritning först.');return;}if(P.areas.length||P.devices.length||P.cables.length){toast('Vrid underlaget innan du ritar på bladet. Det som redan är ritat skulle hamna fel.');return;}
  var c=document.createElement('canvas');c.width=u.h;c.height=u.w;var x=c.getContext('2d');x.translate(u.h,0);x.rotate(Math.PI/2);x.drawImage(img,0,0,u.w,u.h);var src=c.toDataURL('image/jpeg',0.8);delete ULORIG[P.pid];P.underlay={src:src,w:u.h,h:u.w,mpp:u.mpp};loadImg(P.pid,src,fit);commit();toast('Underlaget är vridet ett kvarts varv medurs.');}
function ulRestore(){var o=ULORIG[P.pid];if(!o){toast('Det finns inget original att gå tillbaka till i den här sessionen.');return;}P.underlay.src=o;delete ULORIG[P.pid];loadImg(P.pid,o,null);save();refresh();toast('Underlaget är återställt.');}
function solve8(A,bv){var n=8,i,j,k;for(i=0;i<n;i++){var mx=i;for(j=i+1;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[mx][i]))mx=j;var t=A[i];A[i]=A[mx];A[mx]=t;var tb=bv[i];bv[i]=bv[mx];bv[mx]=tb;if(Math.abs(A[i][i])<1e-12)return null;for(j=i+1;j<n;j++){var f=A[j][i]/A[i][i];for(k=i;k<n;k++)A[j][k]-=f*A[i][k];bv[j]-=f*bv[i];}}
  var x=new Array(n);for(i=n-1;i>=0;i--){var sm=bv[i];for(j=i+1;j<n;j++)sm-=A[i][j]*x[j];x[i]=sm/A[i][i];}return x;}
function straighten(pw){var u=P.underlay,q=pw.map(function(p){return [p[0]/u.mpp,p[1]/u.mpp];}),cx=0,cy=0;q.forEach(function(p){cx+=p[0]/4;cy+=p[1]/4;});
  q.sort(function(a,b){return Math.atan2(a[1]-cy,a[0]-cx)-Math.atan2(b[1]-cy,b[0]-cx);});var st=0,bs=1e18;q.forEach(function(p,i){if(p[0]+p[1]<bs){bs=p[0]+p[1];st=i;}});q=q.slice(st).concat(q.slice(0,st)); /* TL, TR, BR, BL */
  var d=function(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);},W0=(d(q[0],q[1])+d(q[3],q[2]))/2,H0=(d(q[0],q[3])+d(q[1],q[2]))/2,k=Math.min(1,2800/Math.max(W0,H0)),W=Math.round(W0*k),H=Math.round(H0*k);if(W<50||H<50){toast('Hörnen ligger för nära varandra.');return;}
  var dst=[[0,0],[W,0],[W,H],[0,H]],A=[],bv=[];for(var i=0;i<4;i++){var X=dst[i][0],Y=dst[i][1],xs=q[i][0],ys=q[i][1];A.push([X,Y,1,0,0,0,-X*xs,-Y*xs]);bv.push(xs);A.push([0,0,0,X,Y,1,-X*ys,-Y*ys]);bv.push(ys);}
  var hm=solve8(A,bv);if(!hm){toast('Hörnen gick inte att använda. Prova igen.');return;}
  var sc=document.createElement('canvas');sc.width=u.w;sc.height=u.h;var sx=sc.getContext('2d');sx.drawImage(img,0,0,u.w,u.h);var sd=sx.getImageData(0,0,u.w,u.h).data,oc=document.createElement('canvas');oc.width=W;oc.height=H;var ox=oc.getContext('2d'),od=ox.createImageData(W,H),o=od.data;
  for(var y=0;y<H;y++)for(var x=0;x<W;x++){var w=hm[6]*x+hm[7]*y+1,px=Math.round((hm[0]*x+hm[1]*y+hm[2])/w),py=Math.round((hm[3]*x+hm[4]*y+hm[5])/w),oi=(y*W+x)*4;if(px>=0&&py>=0&&px<u.w&&py<u.h){var si=(py*u.w+px)*4;o[oi]=sd[si];o[oi+1]=sd[si+1];o[oi+2]=sd[si+2];}else{o[oi]=o[oi+1]=o[oi+2]=255;}o[oi+3]=255;}
  ox.putImageData(od,0,0);var wm=W0*u.mpp;P.underlay=null;setUnderlay(oc,W,H);P.underlay.mpp=wm/P.underlay.w;P.calibrated=false;save();refresh();toast('Fotot är uppriktat och beskuret till hörnen. Kalibrera skalan igen.');}
function setUnderlay(canvasOrImg,w,h0){var max=2800,f=Math.min(1,max/Math.max(w,h0)),c=document.createElement('canvas');c.width=Math.round(w*f);c.height=Math.round(h0*f);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(canvasOrImg,0,0,c.width,c.height);
  var src=c.toDataURL('image/jpeg',0.72),had=P.underlay,wm=had?had.w*had.mpp:c.width*0.02;P.underlay={src:src,w:c.width,h:c.height,mpp:wm/c.width};if(!had)P.calibrated=false;
  loadImg(P.pid,src,fit);save();refresh();toast(had?'Underlaget är bytt. Kontrollera skalan.':'Underlaget är inlagt. Kalibrera skalan under Projekt.');}
$('fImg').addEventListener('change',function(){var f=this.files[0];this.value='';if(!f)return;
  if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){loadPdfJs().then(function(){return f.arrayBuffer();}).then(function(buf){return window.pdfjsLib.getDocument({data:buf}).promise;}).then(function(doc){return doc.getPage(1);}).then(function(pg){var v0=pg.getViewport({scale:1}),sc=Math.min(4,2800/Math.max(v0.width,v0.height)),v=pg.getViewport({scale:sc}),c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);return pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise.then(function(){setUnderlay(c,c.width,c.height);});}).catch(function(){toast('PDF-filen kunde inte läsas. Prova att lägga in den som bild.');});return;}
  var url=URL.createObjectURL(f),im=new Image();im.onload=function(){setUnderlay(im,im.naturalWidth,im.naturalHeight);URL.revokeObjectURL(url);};im.onerror=function(){toast('Bilden kunde inte läsas.');};im.src=url;});
function pdfPage(doc,n,maxPx,rot){return doc.getPage(n).then(function(pg){var ro=((pg.rotate||0)+(rot||0))%360,v0=pg.getViewport({scale:1,rotation:ro}),sc=Math.min(4,maxPx/Math.max(v0.width,v0.height)),v=pg.getViewport({scale:sc,rotation:ro}),c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);return pg.render({canvasContext:x,viewport:v}).promise.then(function(){return {c:c,wpt:v0.width,hpt:v0.height,pg:pg,v:v};});});}
function setOpen(f){toast('Läser serviceritningen …');loadPdfJs().then(function(){return f.arrayBuffer();}).then(function(buf){return window.pdfjsLib.getDocument({data:buf}).promise;}).then(function(doc){var N=Math.min(doc.numPages,60),th=[],i=1;
    function nx(){if(i>N)return Promise.resolve();return pdfPage(doc,i,260,0).then(function(r){th.push(r.c);i++;return nx();});}
    return nx().then(function(){var por=th.filter(function(c){return c.height>c.width;}).length>th.length/2;if(!por){setPick(doc,th,String(f.name||'Serviceritning').replace(/\.pdf$/i,''),0);return;}return setTurn(doc,N,90).then(function(t2){setPick(doc,t2,String(f.name||'Serviceritning').replace(/\.pdf$/i,''),90);});});}).catch(function(){toast('PDF-filen kunde inte läsas. Prova att lägga in bladen som bilder.');});}
function setTurn(doc,N,rot){var th=[],i=1;function nx(){if(i>N)return Promise.resolve(th);return pdfPage(doc,i,260,rot).then(function(r){th.push(r.c);i++;return nx();});}return nx();}
function setPick(doc,th,name,rot){rot=rot||0;var hb=$('homeB');hb.innerHTML='';$('home').classList.add('open');hb.appendChild(h('h3',{text:'PDF:en har '+doc.numPages+(doc.numPages===1?' sida':' sidor')+(doc.numPages>th.length?', de första '+th.length+' visas':'')}));
  hb.appendChild(h('p',{class:'note',text:'Alla sidor läggs in som egna blad. Kryssa ur de sidor du inte vill ha med, till exempel det gamla försättsbladet och funktionsbeskrivningen, som programmet ändå skapar på nytt.'}));
  hb.appendChild(h('div',{class:'stack'},[btn('Markera alla',function(){pick=pick.map(function(){return true;});boxes.forEach(function(q){q.checked=true;});}),btn('Avmarkera alla',function(){pick=pick.map(function(){return false;});boxes.forEach(function(q){q.checked=false;});})]));
  var pick=th.map(function(){return true;}),boxes=[],vOn=inp('checkbox',true,function(){}),vCrop=inp('checkbox',true,function(){}),sc=inp('number',100,function(){},{min:1,inputmode:'numeric'});
  th.forEach(function(c,i){var cbx=inp('checkbox',pick[i],function(v){pick[i]=v;}),lab=(boxes.push(cbx),0),lab=h('label',{});lab.style.cssText='display:flex;gap:10px;align-items:center;margin:8px 0;border:1px solid var(--line);border-radius:6px;padding:8px';c.style.cssText='width:120px;height:auto;border:1px solid var(--line);background:#fff';cbx.style.cssText='width:26px;height:26px;flex:none';lab.appendChild(cbx);lab.appendChild(c);lab.appendChild(h('span',{text:'Sida '+(i+1)}));hb.appendChild(lab);});
  hb.appendChild(row('Skala på bladen 1:',sc));
  hb.appendChild(row('Läs ut sektioner, symboler och adresser',vOn));hb.appendChild(row('Beskär till byggnaden',vCrop));
  hb.appendChild(h('p',{class:'note',text:'Utläsningen fungerar på PDF:er som är ritade i CAD, inte på inskannade ritningar. Sektionsytor, symboler och adresser blir då riktiga objekt som går att ändra, och underlaget blir bara byggnaden. Namnruta, bladnamn och funktionsbeskrivning läses också in. Det gamla försättsbladet och funktionsbeskrivningen blir då inte egna ritblad, eftersom programmet skapar dem på nytt.'}));
  hb.appendChild(h('div',{class:'stack'},[btn('Vrid bladen ett kvarts varv',function(){setTurn(doc,th.length,(rot+90)%360).then(function(t2){setPick(doc,t2,name,(rot+90)%360);});})]));
  hb.appendChild(h('div',{class:'stack'},[btn('Skapa objekt av bladen',function(){var L=[];pick.forEach(function(v,i){if(v)L.push(i+1);});if(!L.length){toast('Kryssa minst ett blad.');return;}var Ns=Math.max(1,parseInt(sc.value)||100);hb.innerHTML='';hb.appendChild(h('p',{class:'note',text:'Lägger in '+L.length+' blad …'}));
    var d=blank();d.name=name.slice(0,60);d.cid=uid('o');loadProject(d);var k=0;
    LT=[];LTN=[];var LEG={},CMAP={},ST={a:0,d:0,ad:0,v:0},useV=vOn.checked,useC=vCrop.checked;
    function fin(){if(ST.pl){var onlyN=!ST.dot;if(onlyN)P.adrFmt='n';[P].concat(P.plans).forEach(function(pl){(pl.devices||[]).forEach(function(d){if(d.pl){if(!onlyN)d.label=d.pl;delete d.pl;}});});}cmpOn=false;setTool('select');var first=P.order[0];if(P.pid!==first)showSheet('plan',first);$('pname').value=P.name;commit();fit();$('home').classList.remove('open');tab=ST.v?'sek':'proj';refresh();
      toast(ST.v?nb+' ritblad inlagda. Utläst ur PDF:en: '+ST.a+' sektionsytor, '+ST.d+' symboler, varav '+ST.ad+' med avläst adress'+(ST.na?' och '+ST.na+' utan (de får ingen påhittad adress, fyll i dem själv)':'')+(ST.cb?', '+ST.cb+' kabelvägar':'')+(ST.pl?', '+ST.pl+' av adresserna är lösa nummer intill symbolen (lästa som slinga 1)':'')+(ST.r?', '+ST.r+' okända figurer med adressruta medtagna som osäkra':'')+(ST.l?', '+ST.l+' symboler lärda från ritningens symbolförklaring på sida '+ST.lp:'')+(TI?', namnrutan':'')+(ST.f?' och funktionsbeskrivningen':'')+'.'+(ST.l?'':' Ingen symbolförklaring hittades i PDF:en, så de inbyggda symbolerna användes.')+(ST.nf?' '+ST.nf+' adressrutor fick ingen symbol, titta efter dem i originalet.':'')+' Tryck Granska inläsningen för att gå igenom de osäkra symbolerna en i taget mot originalet.':nb+' blad är inlagda som underlag. Beskär bort ram och namnruta under Projekt, Rensa underlaget. Sedan kan du tolka symbolerna med AI i Serviceläge och byta ut de gamla.');}
    function raster(r){var src=r.c.toDataURL('image/jpeg',L.length>8?0.62:0.72);P.underlay={src:src,w:r.c.width,h:r.c.height,mpp:(r.wpt/72*0.0254*Ns)/r.c.width};loadImg(P.pid,src,null);}
    var nb=0,TI=null;
    function mk(){if(nb>0)addPlan(false);nb++;P.sheet='SIDA '+L[k];P.scaleN=Ns;P.calibrated=true;}
    function one(){if(k>=L.length){fin();return;}
      return pdfPage(doc,L[k],L.length>8?2200:2800,rot).then(function(r){var mpp=(r.wpt/72*0.0254*Ns)/r.c.width,pmm=r.c.width/(r.wpt/72*25.4),W=r.c.width,H=r.c.height;
        if(!useV){mk();raster(r);return vecTexts(r.pg,r.v).then(function(tx){var ms=vecScale(tx);if(ms>0){P.underlay.mpp=ms;P.scaleN=Math.max(1,Math.round(ms*pmm*1000));}k++;return one();});}
        return Promise.all([vecRead(r.pg,r.v),vecTexts(r.pg,r.v)]).then(function(rr){var items=rr[0],tx=rr[1],V=null,ms=vecScale(tx),nm='',fn=null;
          try{nm=vecSheetName(tx,W,H);}catch(e){}
          if(!TI){try{var t0=vecTitle(items,W,H);if(t0.client){TI=t0;P.client=t0.client;P.name=(t0.client+(t0.ort?', '+t0.ort:'')).slice(0,60);if(t0.ort)P.ort=t0.ort;if(t0.anl)P.anl=t0.anl;if(t0.by)P.by=t0.by;if(t0.date)P.date=t0.date;if(t0.rev)P.rev=t0.rev;}}catch(e){}}
          try{fn=vecFunc(tx,W,H);}catch(e){}
          if(fn&&fn.rows.length){P.func=fn;ST.f=1;k++;return one();}
          if(/RITNINGSSYMBOL|SYMBOLF.RKLARING|TECKENF.RKLARING/i.test(nm)||(k===0&&ST.lp===L[k]&&ST.l>=4)){ST.c=1;k++;return one();}
          mk();if(nm)P.sheet=nm;if(ms>0){mpp=ms;P.scaleN=Math.max(1,Math.round(ms*pmm*1000));}
          try{V=vecPlan(items,W,H,pmm,mpp,LEG,useC,tx,CMAP);}catch(e){V=null;try{console.warn("vecPlan",e&&e.message,e&&e.stack);}catch(x){}}
          if(!V||!V.areas.length){raster(r);if(ms>0)P.underlay.mpp=ms;if(/SITUATION/i.test(nm)){P.kind='situ';P.showUL=true;}k++;return one();}
          var src=V.cv.toDataURL('image/jpeg',0.8);P.underlay={src:src,w:V.cv.width,h:V.cv.height,mpp:mpp};loadImg(P.pid,src,null);origSet(P.pid,r.c,mpp,V.off);
          V.areas.forEach(function(a){var sm=secMeta(a.sec);sm.color=a._c;if(a._n)sm.name=a._n;delete a._c;delete a._n;});P.areas=V.areas;P.devices=V.devs;P.secPos=V.secPos||{};P.symK=V.symK||1;
          P.devices.forEach(function(d){if(d.addr!=null){ST.ad++;if(d.pl)ST.pl=(ST.pl||0)+1;else ST.dot=(ST.dot||0)+1;}else if(hasAddr(d.type)){d.loop=1;d.q=1;ST.na=(ST.na||0)+1;}});P.cables=V.cables||[];P.freeBox=V.freeBox||[];ST.cb=(ST.cb||0)+P.cables.length;ST.r=(ST.r||0)+(V.nRes||0);ST.nf=(ST.nf||0)+(V.nFree||0);ST.a+=V.areas.length;ST.d+=V.devs.length;ST.v++;k++;return one();});});}
    function pre(n){if(!useV||n>Math.min(doc.numPages,60)||ST.l>=4)return Promise.resolve();hb.firstChild.textContent='Letar efter symbolförklaringen, sida '+n+' …';
      return doc.getPage(n).then(function(pg){var ro=((pg.rotate||0)+(rot||0))%360,v0=pg.getViewport({scale:1,rotation:ro}),sc=Math.min(4,2200/Math.max(v0.width,v0.height)),v=pg.getViewport({scale:sc,rotation:ro}),pm=v.width/(v0.width/72*25.4);
        return Promise.all([vecRead(pg,v),vecTexts(pg,v)]).then(function(rr){var nl=0;try{nl=vecLearn(rr[0],v.width,v.height,pm,rr[1]);}catch(e){}if(nl){ST.l=(ST.l||0)+nl;if(!ST.lp)ST.lp=n;}});}).catch(function(){}).then(function(){return pre(n+1);});}
    function start(){return pre(1).then(function(){hb.firstChild.textContent='Lägger in '+L.length+' blad …';return one();});}
    start().catch(function(){toast('Ett blad kunde inte läggas in.');$('home').classList.remove('open');});},'pri'),btn('Avbryt',function(){homeOpen();})]));}
var pdfP=null;function loadPdfJs(){if(pdfP)return pdfP;function ld(u){return new Promise(function(ok,no){var s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
  var b='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';pdfP=ld(b+'pdf.worker.min.js').then(function(){return ld(b+'pdf.min.js');});pdfP.catch(function(){pdfP=null;});return pdfP;}
$('fSet').addEventListener('change',function(){var f=this.files[0];this.value='';if(f)setOpen(f);});
$('fIntyg2').addEventListener('change',function(){var f=this.files[0];this.value='';if(f)intygFill(f);});$('fBak').addEventListener('change',function(){var f=this.files[0];this.value='';if(f)backupRead(f);});
$('fIntyg').addEventListener('change',function(){var f=this.files[0];this.value='';if(f)intygRead(f);});
$('fLogo').addEventListener('change',function(){var f=this.files[0];this.value='';if(!f)return;var url=URL.createObjectURL(f),im=new Image();im.onload=function(){var k=Math.min(1,500/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);P.logo=c.toDataURL('image/jpeg',0.85);loadLogo();commit();};im.onerror=function(){toast('Bilden kunde inte läsas.');};im.src=url;});
var photoFor=null;$('fPhoto').addEventListener('change',function(){var f=this.files[0];this.value='';if(!f||!photoFor)return;var url=URL.createObjectURL(f),im=new Image();im.onload=function(){var k=Math.min(1,900/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);var d=devById(photoFor);if(d&&d.test){d.test.photo=c.toDataURL('image/jpeg',0.6);commit();toast('Fotot är sparat på enheten och kommer med i servicerapporten.');}};im.onerror=function(){toast('Bilden kunde inte läsas.');};im.src=url;});
$('fProj').addEventListener('change',function(){var f=this.files[0];this.value='';if(!f)return;f.text().then(function(t){var p=JSON.parse(t);if(!p||!p.devices||!p.areas)throw 0;loadProject(p);toast('Projektet är öppnat.');}).catch(function(){toast('Filen är inte en giltig projektfil.');});});

/* ---------- export ---------- */
var DL;  /* undefined = okänt, null = saknas */
var WEBDL={web:1,save:function(o){return new Promise(function(ok,no){try{var ty=/\.pdf$/i.test(o.filename)?'application/pdf':/\.zip$/i.test(o.filename)?'application/zip':/\.json$/i.test(o.filename)?'application/json':'text/plain;charset=utf-8',b=o.data instanceof Blob?o.data:new Blob([o.data],{type:ty}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=o.filename;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove();},4000);ok({status:'saved'});}catch(e){no({code:'unavailable'});}});}};
function saveFile(name,data){if(!DL){toast('Den här visningen kan inte spara filer.');return;}DL.save({filename:name,data:data}).then(function(){toast('Sparad: '+name);},function(e){var c=e&&e.code;toast(c==='declined'?'Sparandet avbröts.':c==='host_unavailable'||c==='unavailable'?'Filer kan inte sparas här. Öppna sidan i en webbläsare på dator.':'Kunde inte spara filen ('+(c||'okänt fel')+').');});}
function fname(){return (P.name||'brandlarm').replace(/[^\wåäöÅÄÖéÉ\- ]+/g,'').trim().replace(/\s+/g,'_').slice(0,60)||'brandlarm';}
function exportProject(){saveFile(fname()+'_projekt.json',JSON.stringify(P));}
function exportCSV(){saveFile(fname()+'_listor.csv','﻿'+'SEKTIONSFÖRTECKNING\n'+listText('sek',';')+'\n\nENHETER\n'+listText('enh',';')+'\n\nMATERIALLISTA\n'+matText(';')+'\n');}
var STD=[20,25,50,75,100,125,150,200,250,300,325,400,500,750,1000];
function fitScale(){var b=extent(),w=(b[2]-b[0])*1000,hh=(b[3]-b[1])*1000;for(var i=0;i<STD.length;i++)if(w/STD[i]<=380&&hh/STD[i]<=225)return STD[i];return 1000;}
function sheet(kind,dpi,ori,nr,test){if(kind==='cover')kind='legend';var mm=dpi/25.4,c=document.createElement('canvas');c.width=Math.round(420*mm);c.height=Math.round(297*mm);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
  function T(s,X,Y,size,o){o=o||{};if(o.mono&&!o.base){ST(x,s,X*mm,Y*mm,size*mm*1.08,o.a||'left',o.c||'#000');return;}x.font=(o.b?'900 ':'')+size*mm+'px '+(o.b?FONTB:FONTA);x.fillStyle=o.c||'#000';x.textAlign=o.a||'left';x.textBaseline=o.base||'middle';x.fillText(s,X*mm,Y*mm);}
  function Rr(X,Y,W,H,f,st){if(f){x.fillStyle=f;x.fillRect(X*mm,Y*mm,W*mm,H*mm);}if(st){x.strokeStyle=st;x.lineWidth=0.25*mm;x.strokeRect(X*mm,Y*mm,W*mm,H*mm);}}
  Rr(6,6,408,285,null,'#000');
  var situS=kind==='plan'&&P.kind==='situ',banner=kind==='plan'?(P.sheet||'PLAN').toUpperCase():kind==='func'?'FUNKTIONSBESKRIVNING':'RITNINGSSYMBOLER';
  T((P.client||P.name||'').toUpperCase().slice(0,44),283,254,3.6,{a:'right',mono:1});T(String(P.ort||'').toUpperCase().slice(0,44),283,259.5,3.6,{a:'right',mono:1});T(String(P.anl||P.name||'').toUpperCase().slice(0,50),283,265,3.6,{a:'right',mono:1});
  T('UPPRÄTTAD '+(P.by?'AV '+P.by.toUpperCase()+' ':'')+(P.date||now().slice(0,10)),283,277,2,{a:'right',mono:1});var RVs=P.revs||[],rvL=RVs[RVs.length-1];if(rvL)T('REV '+rvL.nr+' '+(rvL.by?'AV '+String(rvL.by).toUpperCase()+' ':'')+(rvL.date||''),283,280.5,2,{a:'right',mono:1});else if(P.rev)T('REVIDERAD '+String(P.rev).toUpperCase().slice(0,60),283,280.5,2,{a:'right',mono:1});
  if(P.noNote!==true)T('ENLIGT '+RN().toUpperCase()+'. SKA GRANSKAS AV ANLÄGGARFIRMA ELLER BEHÖRIG INGENJÖR.',283,286,1.8,{a:'right',mono:1});
  T(test?'SERVICERAPPORT, PROVADE ENHETER':ori?'ORIENTERINGSRITNING'+(kind==='plan'?'':'AR'):'SERVICERITNING'+(kind==='plan'?'':'AR'),290,262,3.8,{c:'#ff0000',mono:1});Rr(290,267,kind==='plan'&&!situS?100:124,24,'#ff0000');T(banner.slice(0,26),296,279.5,6,{b:1,c:'#fff'});
  if(kind==='plan'){if(!situS){Rr(390,267,24,24,'#555');T(String(nr||nrMap()[P.pid]),402,279.5,6,{b:1,c:'#fff',a:'center'});}
    var N=P.scaleN,b=extent(),fw=(b[2]-b[0])*1000/N,fh=(b[3]-b[1])*1000/N;if(fw>400||fh>245){N=fitScale();fw=(b[2]-b[0])*1000/N;fh=(b[3]-b[1])*1000/N;}
    var s=1000/N*mm,ox=(6+(408-fw)/2)*mm-b[0]*s,oy=(10+(245-fh)/2)*mm-b[1]*s;x.save();x.beginPath();x.rect(6.5*mm,6.5*mm,407*mm,252*mm);x.clip();x.translate(ox,oy);scene(x,s,{ori:ori,test:test});x.restore();
    /* styrningar och adressmoduler: lista uppe till vänster */
    var IO=ori?[]:P.devices.filter(function(d){return d.type==='io'&&d.note;});IO.slice(0,14).forEach(function(d,i){drawSym(x,'io',14*mm,(13+i*5.2)*mm,dpi/72*0.7,0);T(addrStr(d)+'  '+String(d.note).toUpperCase().slice(0,48),19,13+i*5.2,2.6,{mono:1,c:'#ff0000'});});
    /* orienteringsfigur från situationsplanen */
    var sp=allPlans().filter(function(q){return q.kind==='situ';})[0];if(sp&&!situS&&sp.areas.length){var bb=[1e9,1e9,-1e9,-1e9];sp.areas.forEach(function(a){a.pts.forEach(function(q){bb[0]=Math.min(bb[0],q[0]);bb[1]=Math.min(bb[1],q[1]);bb[2]=Math.max(bb[2],q[0]);bb[3]=Math.max(bb[3],q[1]);});});
      var kw=40,kh=28,ks=Math.min(kw/(bb[2]-bb[0]),kh/(bb[3]-bb[1]))*0.82,kx=172+kw/2-(bb[0]+bb[2])/2*ks,ky=262+kh/2-(bb[1]+bb[3])/2*ks;x.save();x.beginPath();x.rect(171*mm,261*mm,(kw+2)*mm,(kh+1.5)*mm);x.clip();
      (sp.roads||[]).forEach(function(r){x.beginPath();r.pts.forEach(function(q,i){x[i?'lineTo':'moveTo']((kx+q[0]*ks)*mm,(ky+q[1]*ks)*mm);});x.strokeStyle='#d3d3d6';x.lineWidth=Math.max(0.6,(r.w||6)*ks)*mm;x.stroke();});
      sp.areas.forEach(function(a){x.beginPath();a.pts.forEach(function(q,i){x[i?'lineTo':'moveTo']((kx+q[0]*ks)*mm,(ky+q[1]*ks)*mm);});x.closePath();x.fillStyle='#00e000';x.fill();x.strokeStyle='#000';x.lineWidth=0.2*mm;x.stroke();});
      sp.devices.forEach(function(d){if(d.type==='central'){x.fillStyle='#ff0000';x.fillRect((kx+d.x*ks-1.2)*mm,(ky+d.y*ks-0.8)*mm,2.4*mm,1.6*mm);}});x.restore();}
    Rr(6,267,150,24,'#d9d9d9');
    (function(){var cxn=13*mm,cyn=279*mm,a=(P.north||0)*Math.PI/180;x.save();x.translate(cxn,cyn);x.rotate(a);x.beginPath();x.moveTo(0,-7*mm);x.lineTo(2.6*mm,-1*mm);x.lineTo(0.9*mm,-1*mm);x.lineTo(0.9*mm,6*mm);x.lineTo(-0.9*mm,6*mm);x.lineTo(-0.9*mm,-1*mm);x.lineTo(-2.6*mm,-1*mm);x.closePath();x.fillStyle='#fff';x.fill();x.strokeStyle='#000';x.lineWidth=0.3*mm;x.stroke();ST(x,'N',0,-9.2*mm,3.2*mm,'center','#000');x.restore();})();
    var step=N<=50?2:N<=150?5:N<=400?10:50,x0=28;if(N>400)step=N<=800?20:50;for(var i=0;i<3;i++){var xx=x0+i*step*1000/N;x.fillStyle='#000';x.fillRect(xx*mm,278*mm,0.3*mm,5*mm);T(i*step+'M',xx,274,4,{b:1,a:'center'});}
    x.fillRect(x0*mm,282.7*mm,2*step*1000/N*mm,0.3*mm);x.fillRect(x0*mm,281.2*mm,step*1000/N*mm,1.5*mm);T('SKALA 1:'+N+' (A3)',x0,288,2.4,{mono:1});}
  else if(kind==='func'){var fs=funcSet(),yy0=34;T('LARMLAGRING OCH LARMÖVERFÖRING',22,26,5);
    fs.over.forEach(function(r,i){Rr(22,yy0+i*8,70,8,null,'#000');Rr(92,yy0+i*8,180,8,null,'#000');T(String(r[0]).toUpperCase().slice(0,38),24,yy0+i*8+4,2.8);T(String(r[1]).toUpperCase().slice(0,95),94,yy0+i*8+4,2.8);});
    var y2=yy0+fs.over.length*8+16;T('FUNKTIONER SOM AKTIVERAS VID BRANDLARM',22,y2-6,5);Rr(22,y2,300,12,'#555','#000');T('BRANDLARM INOM OMRÅDE',24,y2+6,2.8,{c:'#fff'});T('LARMSIGNALER OCH STYRFUNKTIONER',84,y2+6,2.8,{c:'#fff'});T('ÅTERSTÄLLNING',262,y2+6,2.8,{c:'#fff'});
    fs.rows.slice(0,18).forEach(function(r,i){var ry=y2+12+i*10;Rr(22,ry,60,10,null,'#000');Rr(82,ry,178,10,null,'#000');Rr(260,ry,62,10,null,'#000');T(String(r[0]).toUpperCase().slice(0,32),24,ry+5,2.6);T(String(r[1]).toUpperCase().slice(0,96),84,ry+5,2.6);T(String(r[2]||'–').toUpperCase(),291,ry+5,2.6,{a:'center'});});}
  else{T((coverSet().title||(ori?'ORIENTERINGSRITNINGAR BRANDLARM':'SERVICERITNINGAR BRANDLARM')).toUpperCase().slice(0,44),210,26,15,{b:1,a:'center'});T((coverSet().hSym||'RITNINGSSYMBOLER').toUpperCase().slice(0,40),22,48,4.4,{mono:1});
    var y=52,rh=9.3;Rr(22,y,110,rh,'#ff0000','#000');T('SYMBOL',24.5,y+rh/2,3,{mono:1,c:'#7a0000'});T('NAMN',42.5,y+rh/2,3,{mono:1,c:'#7a0000'});
    var utS=coverSet().onlyUsed?usedTypes():null;ORDER.filter(function(k){return visDev({type:k},ori)&&(!utS||utS[k]);}).forEach(function(k,i){var yy=y+rh*(i+1);Rr(22,yy,18,rh,null,'#000');Rr(40,yy,92,rh,null,'#000');drawSym(x,k,31*mm,(yy+rh/2)*mm,dpi/72,0);T(symName(k).toUpperCase().slice(0,44),42.5,yy+rh/2,2.7,{mono:1});});
    T((coverSet().hSek||'SEKTIONSFÖRTECKNING').toUpperCase().slice(0,60),146,48,4.4,{mono:1});var cw=ori?[22,204,18,14]:[22,108,96,18,14],hd=ori?['SEKTION','OMFATTNING','PLAN','BLAD']:['SEKTION','OMFATTNING',sysConv()?'ENHETER':'ADRESSER','PLAN','BLAD'],cx=146;Rr(146,52,258,11,'#ff0000','#000');hd.forEach(function(t,i){T(t,cx+2.5,57.5,3,{mono:1,c:'#7a0000'});cx+=cw[i];});
    function wrap(t,n){var w=t.split(' '),L=[''];w.forEach(function(q){if((L[L.length-1]+' '+q).trim().length>n)L.push(q);else L[L.length-1]=(L[L.length-1]+' '+q).trim();});return L.slice(0,3);}
    var SI=secInfo(),NR=Object.keys(SI).map(Number).sort(function(p1,p2){return p1-p2;}).slice(0,14);
    NR.forEach(function(n,i){var yy=63+i*12,cx2=146,q=SI[n];cw.forEach(function(w){Rr(cx2,yy,w,12,null,'#000');cx2+=w;});Rr(148,yy+3.8,5,4.4,secMeta(n).color,'#000');T(String(n),158,yy+6,3.2,{mono:1});
      wrap(secMeta(n).name.toUpperCase(),ori?100:52).forEach(function(l,j,a){T(l,170.5,yy+6+(j-(a.length-1)/2)*3.2,2.5,{mono:1});});
      if(!ori)wrap(ranges(q.addr.sort()),46).forEach(function(l,j,a){T(l,278.5,yy+6+(j-(a.length-1)/2)*3.2,2.5,{mono:1});});
      T(q.plans.length>1?'FLERA':String(q.plans[0]||'').replace(/\s*\(.*$/,'').toUpperCase().slice(0,10),374.5,yy+6,2.3,{mono:1});T(q.blad.join(','),392.5,yy+6,2.5,{mono:1});});
    if(RVs.length){var ry0=241.5;Rr(22,ry0,110,4,'#ff0000','#000');[['REV',23.5],['DATUM',34],['AV',55],['ÄNDRING',72]].forEach(function(q){T(q[0],q[1],ry0+2,1.9,{mono:1,c:'#7a0000'});});
      RVs.slice(-4).forEach(function(r,i){var yy=ry0+4+i*4;Rr(22,yy,110,4,null,'#000');T(r.nr,23.5,yy+2,1.9,{mono:1});T(r.date||'',34,yy+2,1.9,{mono:1});T(String(r.by||'').slice(0,12),55,yy+2,1.9,{mono:1});T(String(r.txt||'').slice(0,44),72,yy+2,1.9,{mono:1});});}
    if(LOGO)try{var lh=20*mm,lw=LOGO.naturalWidth/LOGO.naturalHeight*lh;x.drawImage(LOGO,22*mm,265*mm,Math.min(lw,70*mm),lw>70*mm?70*mm/lw*lh:lh);}catch(e){}
    if(P.cie&&P.cie.model)T('CENTRALAPPARAT: '+String(P.cie.model).toUpperCase().slice(0,80),146,242,2.6,{mono:1});
    String(coverSet().notes||'').split('\n').filter(function(l){return l.trim();}).slice(0,5).forEach(function(l,i){T(l.toUpperCase().slice(0,150),146,214+i*4.5,2.3,{mono:1});});
    T(coverSet().foot?String(coverSet().foot).toUpperCase().slice(0,150):ori?'SEKTIONER VISAS MED FÄRG OCH NUMMER. ADRESSER, KABEL OCH STYRNINGAR FINNS PÅ SERVICERITNINGEN.':sysConv()?'KONVENTIONELLT SYSTEM. MÄRKNING = SEKTION/NUMMER.'+(P.hideCable?'':' BLÅ STRECKAD LINJE = SEKTIONSLEDNING MED ÄNDMOTSTÅND, LILA = LARMDONSSLINGA. PRINCIPIELLA KABELVÄGAR.'):'ADRESS = SLINGA.ADRESS.'+(P.hideCable?'':' BLÅ STRECKAD LINJE = SLINGA, LILA = LARMDONSSLINGA. PRINCIPIELLA KABELVÄGAR.'),146,248,2.3,{mono:1});}
  return c;}
function b64bytes(u){var s=atob(u.split(',')[1]),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a;}
function makePDF(canvases){var enc=new TextEncoder(),parts=[],off=0,xref=[];function put(d){if(typeof d==='string')d=enc.encode(d);parts.push(d);off+=d.length;}function obj(n,body,stream){xref[n]=off;put(n+' 0 obj\n'+body+'\n');if(stream){put('stream\n');put(stream);put('\nendstream\n');}put('endobj\n');}
  put('%PDF-1.4\n%\xff\xff\xff\xff\n');var n=canvases.length,kids=[];for(var i=0;i<n;i++)kids.push((3+i*3)+' 0 R');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+n+' >>');
  canvases.forEach(function(c,i){var j=c.j||b64bytes(c.toDataURL('image/jpeg',0.88)),p=3+i*3,pw=c.pw||1190.55,ph=c.ph||841.89,cs='q '+pw+' 0 0 '+ph+' 0 0 cm /Im0 Do Q';
    obj(p,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pw+' '+ph+'] /Resources << /XObject << /Im0 '+(p+1)+' 0 R >> >> /Contents '+(p+2)+' 0 R >>');
    obj(p+1,'<< /Type /XObject /Subtype /Image /Width '+c.width+' /Height '+c.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+j.length+' >>',j);
    obj(p+2,'<< /Length '+cs.length+' >>',cs);});
  var xo=off,tot=3+n*3;put('xref\n0 '+tot+'\n0000000000 65535 f \n');for(var k=1;k<tot;k++)put(String(xref[k]).padStart(10,'0')+' 00000 n \n');put('trailer\n<< /Size '+tot+' /Root 1 0 R >>\nstartxref\n'+xo+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});}
var CHK=[['c','Funktionsprov av larmdon och styrningar inom provade sektioner','11.5.3 c'],['d','Larm- och felsignalöverföring till larmcentral','11.5.3 d'],['e','Centralutrustningens och brandförsvarstablåns indikeringar och funktioner','11.5.3 e'],['f','Indikeringar och funktioner på övriga tablåer','11.5.3 f'],['g','Batterier och strömförsörjning','11.5.3 g'],['j','Provet noterat i kontrolljournalen','11.5.3']];
var CHK7=[['c','Funktionsprov av larmdon och styrningar inom provade sektioner','11.5.3 b'],['d','Larm- och felsignalöverföring till larmcentral','11.5.3 c'],['f','Indikeringar och funktioner på larmlagringstablå','11.5.3 d'],['g','Batterier och strömförsörjning','11.5.3 e'],['j','Provet noterat i kontrolljournalen','11.5.3']];
function q7(short){var ns=Object.keys(secInfo()).length,nd=testStats().det;return (short?'Krav vid kvartalsprov: ':'Vid kvartalsprov ska ')+'minst en detektor per sektion i minst 25 % av sektionerna'+(short?'':' provas')+', här minst '+Math.max(1,Math.ceil(ns*0.25))+' sektioner. På ett år minst 5 % av detektorerna, här '+Math.max(1,Math.ceil(nd*0.05))+' st, och alla sektioner';}
function closeRound(){var rows=reportRows().slice(1);if(!rows.length&&!Object.keys(blSet().chk).length){toast('Det finns inget att spara i den här omgången.');return;}P.hist=P.hist||[];P.hist.push({d:now().slice(0,10),type:(P.rep&&P.rep.type)||'',by:P.by||'',note:(P.rep&&P.rep.note)||'',chk:JSON.parse(JSON.stringify((P.rep&&P.rep.chk)||{})),rows:rows});
  var bq=blSet(),dd=now().slice(0,10);P.hist[P.hist.length-1].bl={typ:bq.typ,chk:JSON.parse(JSON.stringify(bq.chk))};P.openAnm=P.openAnm||[];blSecs().forEach(function(q){q[1].forEach(function(it){var c=bq.chk[it[0]];if(c&&c.s==='anm')P.openAnm.push({pos:it[0],t:c.t||it[1],k:c.k||'2',d:dd});});});
  allPlans().forEach(function(pl){pl.devices.forEach(function(d){if(d.test&&d.test.r==='fel')d.fault={n:d.test.n||'',k:d.test.k||'2',d:dd};delete d.test;});pl.db=[];});P.db=[];if(P.rep){P.rep.chk={};P.rep.note='';}bq.chk={};bq.brandTid='';bq.felTid='';bq.felSek='';delete bq.sign;delete bq.signT;bq.datum='';SIGIMG=null;testing=false;commit();toast('Omgången är sparad i historiken och markeringarna är tömda. Går att ångra.');}
function yearCover(){var lim=new Date(Date.now()-365*864e5).toISOString().slice(0,10),ok={},det=0;(P.hist||[]).forEach(function(q){if(q.d>=lim)q.rows.forEach(function(r){if(r[0]!=='–'&&r[4]!=='Ej åtkomlig')ok[r[0]]=1;});});
  allDevs().forEach(function(d){var g=TYPES[d.type].g;if(g!=='rök'&&g!=='värme')return;det++;if(d.test&&d.test.r!=='ea')ok[addrStr(d)]=1;});var done=0;allDevs().forEach(function(d){var g=TYPES[d.type].g;if((g==='rök'||g==='värme')&&ok[addrStr(d)])done++;});return {det:det,done:done};}
function testStats(){var o={det:0,done:0,fel:0,other:0,ea:0};allDevs().forEach(function(d){var g=TYPES[d.type].g,isD=g==='rök'||g==='värme';if(isD)o.det++;if(d.test){if(d.test.r==='ea'){o.ea++;return;}if(isD)o.done++;else o.other++;if(d.test.r==='fel')o.fel++;}});return o;}
function reportRows(){var R=[['Adress','Typ','Sektion','Blad','Resultat','Tid','Anmärkning']],NMr=nrMap();allPlans().forEach(function(pl){var i=NMr[pl.pid]-1;pl.devices.forEach(function(d){if(!d.test)return;var sn='';for(var j=0;j<pl.areas.length;j++)if(inPoly(d.x,d.y,pl.areas[j].pts)){sn=pl.areas[j].sec;break;}
    R.push([addrStr(d)||'–',TYPES[d.type].n+(d.multi?' (flersensor)':''),sn,i+1,d.test.r==='ok'?'Utan anmärkning':d.test.r==='ea'?'Ej åtkomlig':'FEL',d.test.t.slice(0,16).replace('T',' '),d.test.n||'']);});});
  allPlans().forEach(function(pl){var i=NMr[pl.pid]-1;(pl.db||[]).forEach(function(q){var sn='';for(var j=0;j<pl.areas.length;j++)if(inPoly(q.x,q.y,pl.areas[j].pts)){sn=pl.areas[j].sec;break;}R.push(['–','Ljudmätning',sn,i+1,String(q.v).replace('.',',')+' dB(A)',String(q.t||'').slice(0,16),q.v>=dbReq()?'':'Under kravet '+dbReq()+' dB(A)']);});});
  return [R[0]].concat(R.slice(1).sort(function(a,b){return a[5]<b[5]?-1:1;}));}
function reportPages(dpi){var mm=dpi/25.4,rows=reportRows().slice(1),TS=testStats(),pages=[],per=34,first=15,np=Math.max(1,1+Math.ceil(Math.max(0,rows.length-first)/per));
  for(var pn=0;pn<np;pn++){var c=document.createElement('canvas');c.width=Math.round(210*mm);c.height=Math.round(297*mm);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
    var T=function(t,X,Y,size,o){o=o||{};x.font=(o.b?'700 ':'')+size*mm+'px '+FONT;x.fillStyle=o.c||'#000';x.textAlign=o.a||'left';x.textBaseline='middle';x.fillText(String(t),X*mm,Y*mm);};
    x.fillStyle='#ff0000';x.fillRect(0,0,c.width,22*mm);T('SERVICERAPPORT BRANDLARM',15,11,7,{b:1,c:'#fff'});T('Sida '+(pn+1)+' av '+np,195,11,3,{c:'#fff',a:'right'});
    var y=32;
    if(pn===0){[['Objekt',P.client||P.name],['Projekt',P.name],['Centralapparat',(P.cie&&P.cie.model)||'–'],['Typ av prov',(P.rep&&P.rep.type)||'–'],['Tekniker',P.by||'–'],['Datum',now().slice(0,10)]].forEach(function(r,i){T(r[0],15,y+i*6,3.2,{c:'#555'});T(String(r[1]).slice(0,80),55,y+i*6,3.2,{b:1});});y+=42;
      T('Sammanfattning',15,y,4.2,{b:1});y+=7;T('Detektorer provade: '+TS.done+' av '+TS.det+(TS.det?' ('+Math.round(TS.done/TS.det*100)+' %)':''),15,y,3.2);y+=5.5;T('Övriga enheter provade: '+TS.other,15,y,3.2);y+=5.5;T('Enheter med fel: '+TS.fel,15,y,3.2,{c:TS.fel?'#d00000':'#000',b:!!TS.fel});y+=5.5;T('Ej åtkomliga enheter: '+TS.ea,15,y,3.2);y+=5.5;
      T(r7()?q7(1)+' (SBF 110:7 avsnitt 11.5.3 a).':'Krav vid kvartalsprov med larmadresser: minst 2 % av detektorerna, här minst '+Math.max(1,Math.ceil(TS.det*0.02))+' st (SBF 110:8 avsnitt 11.5.3 b).',15,y,2.7,{c:'#555'});y+=5.5;
      if(P.rep&&P.rep.note){T('Anmärkning: '+String(P.rep.note).slice(0,110),15,y,3.2);y+=5.5;}y+=3;
      T('Övriga punkter vid kvartalsprov',15,y,3.6,{b:1});y+=6;chkL().forEach(function(q){var on=P.rep&&P.rep.chk&&P.rep.chk[q[0]];x.strokeStyle='#000';x.lineWidth=0.3*mm;x.strokeRect(15*mm,(y-1.7)*mm,3.4*mm,3.4*mm);if(on)T('✓',16.7,y,3.4,{b:1,a:'center',c:'#0e9a48'});T(q[1],21,y,2.8);T(q[2],195,y,2.4,{c:'#777',a:'right'});y+=5;});y+=5;}
    var cols=[15,37,92,108,120,148,176],hd=['Adress','Typ','Sekt.','Blad','Resultat','Tid','Anmärkning'];x.fillStyle='#e6e6e6';x.fillRect(13*mm,(y-3.5)*mm,184*mm,7*mm);hd.forEach(function(t,i){T(t,cols[i],y,2.9,{b:1});});y+=7;
    rows.slice(pn?first+(pn-1)*per:0,pn?first+pn*per:first).forEach(function(r){r.forEach(function(v,i){T(String(v).slice(0,i===1?30:i===6?24:18),cols[i],y,2.8,{c:(i===4&&v==='FEL')||(i===6&&/^Under kravet/.test(v))?'#d00000':'#000',b:i===4&&v==='FEL'});});x.fillStyle='#ccc';x.fillRect(13*mm,(y+3.4)*mm,184*mm,0.2*mm);y+=6.8;});
    if(!rows.length)T('Inga enheter är markerade som provade.',15,y,3.2,{c:'#555'});
    if(pn===np-1){if(SIGIMG)try{x.drawImage(SIGIMG,115*mm,253*mm,60*mm,22*mm);}catch(e){}T('Underskrift tekniker',15,280,2.8,{c:'#555'});x.fillStyle='#000';x.fillRect(15*mm,276*mm,70*mm,0.25*mm);T('Underskrift anläggningsskötare',115,280,2.8,{c:'#555'});x.fillRect(115*mm,276*mm,70*mm,0.25*mm);}
    var j=jpg(c);j.pw=595.28;j.ph=841.89;pages.push(j);}
  return pages;}
function photoPages(dpi,done){var L=[];allDevs().forEach(function(d){if(d.test&&d.test.photo)L.push(d);});if(!L.length){done([]);return;}var ims=[],left=L.length;L.forEach(function(d,i){var im=new Image();im.onload=im.onerror=function(){ims[i]=im;if(--left===0)build();};im.src=d.test.photo;});
  function build(){var mm=dpi/25.4,pages=[];for(var p0=0;p0<L.length;p0+=6){var c=document.createElement('canvas');c.width=Math.round(210*mm);c.height=Math.round(297*mm);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#ff0000';x.fillRect(0,0,c.width,22*mm);x.fillStyle='#fff';x.font='700 '+6*mm+'px '+FONT;x.textBaseline='middle';x.fillText('SERVICERAPPORT, FOTON',15*mm,11*mm);
      L.slice(p0,p0+6).forEach(function(d,i){var im=ims[p0+i],cx=15+(i%2)*93,cy=30+Math.floor(i/2)*86,bw=87,bh=70;if(im&&im.naturalWidth){var f=Math.min(bw*mm/im.naturalWidth,bh*mm/im.naturalHeight);x.drawImage(im,cx*mm,cy*mm,im.naturalWidth*f,im.naturalHeight*f);}x.fillStyle='#000';x.font='700 '+3*mm+'px '+FONT;x.fillText((addrStr(d)||TYPES[d.type].n)+' · '+TYPES[d.type].n,cx*mm,(cy+bh+4)*mm);x.font=2.7*mm+'px '+FONT;x.fillStyle='#555';x.fillText(String(d.test.n||'').slice(0,60),cx*mm,(cy+bh+8.5)*mm);});
      var j=jpg(c);j.pw=595.28;j.ph=841.89;pages.push(j);}done(pages);}}
function exportReport(){toast('Skapar servicerapport …');setTimeout(function(){photoPages(150,function(ph){try{var pages=reportPages(150).concat(ph),cur=P.pid;var NMx=nrMap();P.order.slice().forEach(function(pid){activate(pid);if(P.devices.some(function(d){return d.test;})||(P.db||[]).length)pages.push(jpg(sheet('plan',150,false,NMx[pid],true)));});activate(cur);saveFile(fname()+'_servicerapport.pdf',makePDF(pages));}catch(e){toast('Rapporten kunde inte skapas på den här enheten.');}refresh();});},30);}
var finalRes=null;
function finalCheck(){var out=[],seen={},cur=P.pid,push=function(l,t,ref,b){var k=l+t;if(seen[k])return;seen[k]=1;out.push({l:l,t:t,ref:ref||'',b:b||'Hela satsen'});};
  var NMf=nrMap();P.order.slice().forEach(function(pid){if(!NMf[pid])return;activate(pid);check().forEach(function(r){if(r.l!=='ok')push(r.l,r.t,r.ref,/blad|Centralapparaten|slingor/.test(r.t)&&!r.f?'Hela satsen':'Blad '+NMf[pid]);});});activate(cur);
  if(!P.client)push('varning','Objekt är inte ifyllt i titelfältet.','Projekt › Ritning');if(!P.by)push('info','Upprättad av är inte ifyllt.','Projekt › Ritning');
  if(!P.cie||!P.cie.model)push('info','Centralapparat är inte vald.','Projekt › Centralapparat');
  funcSet().over.forEach(function(r){if(!String(r[1]).trim())push('varning','Funktionsbeskrivningen saknar uppgift: '+String(r[0]).replace(/:$/,'').toLowerCase()+'.','Blad › Funktionsbeskrivning');});
  var SI=secInfo();Object.keys(SI).forEach(function(n){if(secMeta(n).name==='Sektion '+n)push('info','Sektion '+n+' har inget eget namn i sektionsförteckningen.','Tryck på en yta › Namn');});
  var by={};allDevs().forEach(function(d){if(grp(d)===1&&d.addr!=null)(by[d.loop||1]=by[d.loop||1]||[]).push(d.addr);});Object.keys(by).forEach(function(l){var a=by[l].sort(function(x,y){return x-y;}),miss=[];for(var v=a[0];v<a[a.length-1];v++)if(a.indexOf(v)<0)miss.push(sysConv()?l+'/'+v:String(l).padStart(2,'0')+'.'+String(v).padStart(3,'0'));if(miss.length)push('info',(sysConv()?'Luckor i numreringen på sektionsledning ':'Luckor i detektoradresserna på slinga ')+l+': '+ranges(miss)+'.','');});
  if(!out.some(function(r){return r.l==='fel'||r.l==='varning';}))push('ok','Inga fel eller varningar i hela ritningssatsen.','');
  return out;}
function exportFinal(){var R=finalRes||finalCheck(),mm=150/25.4,ord={fel:0,varning:1,info:2,ok:3},lines=[];R.slice().sort(function(a,b){return ord[a.l]-ord[b.l];}).forEach(function(r){var w=String(r.t).split(' '),L=[''];w.forEach(function(q){if((L[L.length-1]+' '+q).length>78)L.push(q);else L[L.length-1]=(L[L.length-1]+' '+q).trim();});L.forEach(function(t,i){lines.push({l:i?'':r.l,b:i?'':r.b,t:t,ref:i===L.length-1?r.ref:''});});});
  var per=36,np=Math.max(1,Math.ceil(lines.length/per)),pages=[];
  for(var pn=0;pn<np;pn++){var c=document.createElement('canvas');c.width=Math.round(210*mm);c.height=Math.round(297*mm);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
    var T=function(t,X,Y,size,o){o=o||{};x.font=(o.b?'700 ':'')+size*mm+'px '+FONT;x.fillStyle=o.c||'#000';x.textAlign=o.a||'left';x.textBaseline='middle';x.fillText(String(t),X*mm,Y*mm);};
    x.fillStyle='#ff0000';x.fillRect(0,0,c.width,22*mm);T('GRANSKNINGSRAPPORT BRANDLARMSRITNING',15,11,6,{b:1,c:'#fff'});T('Sida '+(pn+1)+' av '+np,195,11,3,{c:'#fff',a:'right'});
    T((P.client||P.name)+' · '+now().slice(0,10)+' · kontroll mot '+RN()+' utförd av programmet, ersätter inte granskning enligt 6.16.1',15,29,2.6,{c:'#555'});
    var y=38;lines.slice(pn*per,(pn+1)*per).forEach(function(r){if(r.l)T(r.l.toUpperCase(),15,y,2.7,{b:1,c:r.l==='fel'?'#d00000':r.l==='varning'?'#b26a00':r.l==='ok'?'#0e9a48':'#555'});if(r.b)T(r.b,35,y,2.7,{c:'#555'});T(r.t,60,y,3);if(r.ref)T(refS(r.ref),60,y+3.6,2.3,{c:'#777'});y+=r.ref?8.6:5.2;});
    var j=jpg(c);j.pw=595.28;j.ph=841.89;pages.push(j);}
  saveFile(fname()+'_granskningsrapport.pdf',makePDF(pages));}
function jpg(c){return {width:c.width,height:c.height,j:b64bytes(c.toDataURL('image/jpeg',0.88))};}
function buildSet(ori,dpi){var pages=[jpg(sheet('cover',dpi,ori))],cur=P.pid,NM=nrMap();if(!ori)pages.push(jpg(sheet('func',dpi,false)));P.order.slice().forEach(function(pid){activate(pid);pages.push(jpg(sheet('plan',dpi,ori,NM[pid])));});activate(cur);return pages;}
function exportPDF(ori){ori=ori===true;toast('Skapar PDF …');setTimeout(function(){try{saveFile(fname()+(ori?'_orienteringsritningar.pdf':'_serviceritningar.pdf'),makePDF(buildSet(ori,150)));}catch(e){toast('PDF kunde inte skapas på den här enheten.');}refresh();},30);}
function makeDXF(){var o=[],k=symM()*1000,A=function(){for(var i=0;i<arguments.length;i+=2)o.push(arguments[i],arguments[i+1]);},X=function(v){return (v*1000).toFixed(1);},Y=function(v){return (-v*1000).toFixed(1);},asc=function(s){return String(s).replace(/[åä]/g,'a').replace(/[ÅÄ]/g,'A').replace(/ö/g,'o').replace(/Ö/g,'O').replace(/é/g,'e').replace(/É/g,'E').replace(/[^\x20-\x7e]/g,'');};
  var layers=[['BL-MATT',7],['BL-REV',1],['PLAN',7],['BL-SYMBOL',1],['BL-ADRESS',7],['BL-HANVISNING',1],['BL-KABEL',5],['BL-KABEL-LARMDON',6],['BL-SEKTIONSNR',7]];secNrs().forEach(function(n,i){layers.push(['BL-SEKTION-'+n,[3,2,6,30,4,8,40,134,11,191][i%10]]);});
  A(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'TABLES',0,'TABLE',2,'LTYPE',70,2,0,'LTYPE',2,'CONTINUOUS',70,0,3,'Solid',72,65,73,0,40,0.0,0,'LTYPE',2,'DASHED',70,0,3,'Dashed',72,65,73,2,40,500.0,49,300.0,49,-200.0,0,'ENDTAB',0,'TABLE',2,'LAYER',70,layers.length);
  layers.forEach(function(l){A(0,'LAYER',2,l[0],70,0,62,l[1],6,l[0].indexOf('BL-KABEL')===0?'DASHED':'CONTINUOUS');});A(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'BLOCKS');
  function poly(layer,pts,closed,col,tx){A(0,'POLYLINE',8,layer,66,1,70,closed?1:0);if(col)A(62,col);pts.forEach(function(q){A(0,'VERTEX',8,layer,10,tx?tx(q)[0]:X(q[0]),20,tx?tx(q)[1]:Y(q[1]));});A(0,'SEQEND',8,layer);}
  ORDER.forEach(function(t){A(0,'BLOCK',8,'0',2,'BL_'+t.toUpperCase(),70,0,10,0,20,0,3,'BL_'+t.toUpperCase());SYM[t].d.forEach(function(p){var pts=[];for(var i=0;i<p.p.length;i+=2)pts.push([p.p[i]*k,-p.p[i+1]*k]);var tx=function(q){return [q[0].toFixed(1),q[1].toFixed(1)];};
      if(p.f==='w')return;if(p.f){var u=pts.filter(function(q,i){return !i||q[0]!==pts[0][0]||q[1]!==pts[0][1]||i<pts.length-1;});if(u.length>1&&u[u.length-1][0]===u[0][0]&&u[u.length-1][1]===u[0][1])u.pop();
        if(u.length===3||u.length===4){var s4=u.length===3?[u[0],u[1],u[2],u[2]]:[u[0],u[1],u[3],u[2]];A(0,'SOLID',8,'0',62,1);s4.forEach(function(q,i){A(10+i,q[0].toFixed(1),20+i,q[1].toFixed(1));});}else poly('0',pts,true,1,tx);}
      else poly('0',pts,false,p.s==='r'?1:7,tx);});A(0,'ENDBLK',8,'0');});
  A(0,'ENDSEC',0,'SECTION',2,'ENTITIES');
  P.areas.forEach(function(a){poly('BL-SEKTION-'+a.sec,a.pts,true);});
  var done={};P.areas.forEach(function(a){if(done[a.sec])return;done[a.sec]=1;var c=centroid(a.pts);A(0,'CIRCLE',8,'BL-SEKTIONSNR',10,X(c[0]),20,Y(c[1]),40,(9*k).toFixed(1),0,'TEXT',8,'BL-SEKTIONSNR',10,X(c[0]),20,Y(c[1]),40,(9*k).toFixed(1),1,String(a.sec),72,1,73,2,11,X(c[0]),21,Y(c[1]));});
  if(!P.hideCable)P.cables.forEach(function(c){poly(c.kind==='ld'?'BL-KABEL-LARMDON':'BL-KABEL',c.pts,false);if(c.open){var e=eolPos(c);if(e)A(0,'INSERT',8,'BL-SYMBOL',2,'BL_SLUT',10,X(e[0]),20,Y(e[1]),50,0);}});
  (P.dims||[]).forEach(function(m){poly('BL-MATT',[m.a,m.b],false);});(P.clouds||[]).forEach(function(q){poly('BL-REV',[[q.a[0],q.a[1]],[q.b[0],q.a[1]],[q.b[0],q.b[1]],[q.a[0],q.b[1]]],true);});
  P.devices.forEach(function(d){A(0,'INSERT',8,'BL-SYMBOL',2,'BL_'+d.type.toUpperCase(),10,X(d.x),20,Y(d.y),41,(P.symK||1)*(d.k||1),42,(P.symK||1)*(d.k||1),50,d.rot||0);var t=labelText(d);if(!t)return;var lx=d.x+(d.lx==null?0.9:d.lx),ly=d.y+(d.ly==null?-0.55:d.ly),hh=4.2*k,w=t.length*hh*0.95+hh;
    A(0,'LINE',8,'BL-HANVISNING',10,X(d.x),20,Y(d.y),11,X(lx),21,Y(ly));poly('BL-ADRESS',[[lx-w/2000,ly-hh*0.9/1000],[lx+w/2000,ly-hh*0.9/1000],[lx+w/2000,ly+hh*0.9/1000],[lx-w/2000,ly+hh*0.9/1000]],true);
    A(0,'TEXT',8,'BL-ADRESS',10,X(lx),20,Y(ly),40,hh.toFixed(1),1,asc(t),72,1,73,2,11,X(lx),21,Y(ly));});
  A(0,'ENDSEC',0,'EOF');return o.join('\r\n')+'\r\n';}
function crc32(a){var t=crc32.t;if(!t){t=crc32.t=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}}var r=0xFFFFFFFF;for(var i=0;i<a.length;i++)r=t[(r^a[i])&255]^(r>>>8);return (r^0xFFFFFFFF)>>>0;}
function makeZip(name,text){var enc=new TextEncoder(),d=enc.encode(text),nm=enc.encode(name),crc=crc32(d),lh=new DataView(new ArrayBuffer(30)),ch=new DataView(new ArrayBuffer(46)),eo=new DataView(new ArrayBuffer(22));
  lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);lh.setUint32(14,crc,true);lh.setUint32(18,d.length,true);lh.setUint32(22,d.length,true);lh.setUint16(26,nm.length,true);
  ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint32(16,crc,true);ch.setUint32(20,d.length,true);ch.setUint32(24,d.length,true);ch.setUint16(28,nm.length,true);ch.setUint32(42,0,true);
  var cdo=30+nm.length+d.length;eo.setUint32(0,0x06054b50,true);eo.setUint16(8,1,true);eo.setUint16(10,1,true);eo.setUint32(12,46+nm.length,true);eo.setUint32(16,cdo,true);
  return new Blob([lh.buffer,nm,d,ch.buffer,nm,eo.buffer],{type:'application/zip'});}
function exportDXF(){var n=fname()+(P.kind==='situ'?'_situationsplan':'_blad'+nrMap()[P.pid]);if(DL&&DL.web)saveFile(n+'.dxf',makeDXF());else saveFile(n+'_dxf.zip',makeZip(n+'.dxf',makeDXF()));}

/* ---------- moln: samma projekt på flera enheter ---------- */
var CLOUD=null,cloudList=null,cloudBusy='';
function cloudCol(){return CLOUD.db.collection('data/users/'+CLOUD.uid);}
function cloudErr(e){cloudBusy='';var c=e&&e.code;toast(c==='quota_exceeded'?'Molnlagringen är full. Ta bort gamla projekt i listan.':c==='not_granted'||c==='revoked'?'Molnlagring är inte tillåten i den här visningen.':'Molnet svarade inte. Försök igen om en stund.');refresh();}
function cloudLoadList(){if(!CLOUD)return;cloudCol().doc('index').get().then(function(sn){var d=sn.exists?sn.data():null;cloudList=(d&&Array.isArray(d.projects))?d.projects.slice():[];if(tab==='proj')refresh();},function(){cloudList=[];});}
async function cloudSave(){if(!CLOUD||cloudBusy)return;cloudBusy='Sparar i molnet …';refresh();try{if(!P.cid)P.cid=uid('c');var str=JSON.stringify(P),N=Math.ceil(str.length/180000),col=cloudCol();
    for(var i=0;i<N;i++)await col.doc(P.cid+'_'+i).set({s:str.slice(i*180000,(i+1)*180000)});
    var sn=await col.doc('index').get(),list=(sn.exists&&Array.isArray(sn.data().projects))?sn.data().projects.slice():[],old=list.filter(function(q){return q.id===P.cid;})[0];
    list=list.filter(function(q){return q.id!==P.cid;});list.unshift({id:P.cid,name:P.name,t:now().slice(0,16),n:N});await col.doc('index').set({projects:list});
    if(old&&old.n>N)for(var j=N;j<old.n;j++)await col.doc(P.cid+'_'+j).delete();
    cloudList=list;cloudBusy='';save();refresh();toast('Sparat i molnet. Öppna det på en annan enhet under Projekt › Moln.');}catch(e){cloudErr(e);}}
async function cloudOpen(q){if(!CLOUD||cloudBusy)return;cloudBusy='Hämtar från molnet …';refresh();try{var col=cloudCol(),str='';for(var i=0;i<q.n;i++){var sn=await col.doc(q.id+'_'+i).get();if(!sn.exists)throw {code:'missing'};str+=sn.data().s;}cloudBusy='';loadProject(JSON.parse(str));toast('Projektet är hämtat från molnet.');}catch(e){if(e&&e.code==='missing'){cloudBusy='';toast('Projektet i molnet är ofullständigt och gick inte att öppna.');refresh();}else cloudErr(e);}}
async function cloudDel(q){if(!CLOUD||cloudBusy)return;cloudBusy='Tar bort …';refresh();try{var col=cloudCol();for(var i=0;i<q.n;i++)await col.doc(q.id+'_'+i).delete();cloudList=(cloudList||[]).filter(function(x){return x.id!==q.id;});await col.doc('index').set({projects:cloudList});cloudBusy='';refresh();toast('Borttaget ur molnet.');}catch(e){cloudErr(e);}}

/* ---------- BL 401, anmärkningar, rotation, signatur ---------- */
var BLM=[['1.1','Meddelat anläggningsskötare att kontroll/prov kommer utföras.'],['1.2','Kontroll av åtkomst till centraler och tablåer.'],['1.3','Kontroll av centralutrustning enligt skötselinstruktioner.'],['1.4','Kontroll av tid & datum.'],['1.5','Okulär kontroll av strömförsörjning och batterier i centralutrustningen.'],['1.6','Kontrollera att inga adresser, sektioner eller funktioner i centralutrustningen är frånkopplade.'],['1.7','Kontroll att OR/SR-pärmar samt anläggningsskötarskylt finns på avsedd plats.'],['1.8','Kontrolljournal finns på plats och är rätt ifylld. (Månadsprover, bortkopplingar, fel/brandlarm och övriga händelser är antecknade).'],['1.9','Notera att månadskontrollen är utförd i kontrolljournalen.']];
var BLK=[['2.1','Kontakta berörd larmmottagare att prov kommer att genomföras.'],['2.2','Kontrollera samtliga i systemet ingående paneler och tablåer enligt tillverkarens skötselanvisningar.'],['2.3','Kontrollera att anläggarintyg, funktionsbeskrivning och ritningar stämmer överens med utförd anläggning.'],['2.4','Larmprov av detektorer och larmknappar inkl. stickprov av fellarm. (Se bilaga: Sektioner & detektorer)'],['2.5','Funktionskontroll av larmdon inom avprovad sektion(er).'],['2.6','Funktionskontroll av styrningar inom avprovad sektion.'],['2.7','Funktionskontroll av larmöverföring till larmmottagare.'],['2.8','Kontrolljournal finns på plats och är rätt ifylld. (Månadsprover, bortkopplingar, fel/brandlarm och övriga händelser är antecknade).'],['2.9','Notera att kvartalskontrollen är utförd i kontrolljournalen.']];
var BLA=[['3.1','Kontroll att månads-/kvartalskontroller är utförda samt att detta är noterat i kontrolljournalen.'],['3.2','Kontroll att årlig revisionsbesiktning är utförd och protokollet är tillgängligt samt att det är noterat i kontrolljournalen.'],['3.3','Kontroll av anläggarintyg, funktionsbeskrivning och att OR/SR stämmer överens med utförd anläggning och finns på anvisad plats.'],['3.4','Kontroll av strömförsörjning, batterier samt laddningsspänning.'],['3.5','Fullskaleprov/belastningstest utförs i ca 5 min (alla larmdon, styrningar, paneler, tablåer m.m.).'],['3.6','Kontrollera eventuella branddörrar och rökluckor mekaniskt (om dessa ingår i brandlarmsystemet).'],['3.7','Kontroll av händelseregister och ev. genomgång av händelser med anläggningsskötare.'],['3.8','Kontroll av nedsmutsningsgrad och om behov av detektorbyte föreligger (digitalt och okulärt om möjligt).'],['3.9','Mätning, rengöring och justering av specialdetektorer.'],['3.10','Kontroll att detektorer har bytts ut enligt uppgjord periodisk underhållsplan.'],['3.11','Övriga ingående komponenter i brandanläggningen är kontrollerade och/eller avprovade. (Notera vad och funktion i anmärkningar.)'],['3.12','Notera årskontrollen i kontrolljournalen.']];
var BLKAT={'1':'Äventyrar anläggningens funktion, åtgärdas omgående','2':'Delar fungerar ej som avsett, åtgärdas inom 3 månader','3':'Mindre brist, åtgärdas inom 1 år'},BLTYP={'1':'Månadskontroll','2':'Kvartalsprov','3':'Årskontroll'};
var BLPRE={"1.1":[["Anläggningsskötare gick ej att nå, kontroll utförd enligt avtal","3"],["Ny anläggningsskötare ej utsedd/anmäld","3"],["Kontaktuppgifter till anläggningsskötare inaktuella","3"]],"1.2":[["Central blockerad av upplag/material","2"],["Nyckel/kod till centralutrymme saknades vid besök","3"],["Skåpdörr till central skadad/låser ej","3"]],"1.3":[["Kvarstående felindikering i central","2"],["Display/summer i central defekt","2"],["Skötselinstruktion saknas vid centralen","3"]],"1.4":[["Tid/datum felaktigt, justerat vid besök","3"],["Klockan driftar, internt RTC-batteri misstänkt","3"]],"1.5":[["Batterier har passerat rekommenderat bytesintervall","2"],["Korrosion på batteripoler","2"],["Batterier bulnade, byte krävs omgående","1"],["Nätaggregat indikerar fel","2"]],"1.6":[["Adress/sektion frånkopplad utan notering i journal","1"],["Larmdon frånkopplade, återställda vid besök","2"],["Styrning frånkopplad sedan tidigare arbete","2"]],"1.7":[["OR/SR-pärm saknas på avsedd plats","3"],["Anläggningsskötarskylt saknas eller inaktuell","3"],["Ritningar i pärm är ej senaste revision","3"]],"1.8":[["Kontrolljournal ej korrekt ifylld","3"],["Månadsprov saknas i journalen","3"],["Journal saknas, ny utlämnad vid besök","3"]],"1.9":[["Notering ej möjlig, journal saknas på plats","3"]],"2.1":[["Larmcentral svarade ej vid provanmälan","2"],["Fel referens-/objektsnummer registrerat hos LC","2"]],"2.2":[["Brandförsvarstablå, lampa/segment defekt","2"],["Parallelltablå visar ej korrekt status","2"]],"2.3":[["OR/SR-ritning stämmer ej med anläggningen","2"],["Anläggarintyg saknas eller inaktuellt","3"],["Lokalförändring ej uppdaterad i dokumentationen","2"]],"2.4":[["Detektor svarar ej på provgas, byte krävs","2"],["Detektor nedsmutsad, rengöring/byte","3"],["Larmknapp defekt","2"],["Fel adresstext i display vid utlöst detektor","3"]],"2.5":[["Larmdon ej hörbart i alla utrymmen","2"],["Larmdon defekt, byte krävs","2"],["Ljudnivå under krav i del av lokalen","2"]],"2.6":[["Dörrstängning aktiverades ej vid prov","2"],["Ventilationsstopp fungerade ej","2"],["Styrrelä defekt","2"]],"2.7":[["Brandlarm nådde ej larmcentral","1"],["Fellarm nådde ej larmcentral","1"],["Fördröjd överföring, larmsändare kontrolleras","2"]],"2.8":[["Kontrolljournal ej korrekt ifylld","3"],["Frånkopplingar ej noterade i journal","3"]],"2.9":[["Notering ej möjlig, journal saknas på plats","3"]],"3.1":[["Månadskontroller ej utförda enligt intervall","2"],["Kvartalsprov saknas för föregående period","2"]],"3.2":[["Årlig revisionsbesiktning ej utförd","2"],["Besiktningsprotokoll ej tillgängligt på plats","3"]],"3.3":[["OR/SR stämmer ej med utförd anläggning","2"],["Funktionsbeskrivning saknas på anvisad plats","3"]],"3.4":[["Laddningsspänning utanför riktvärde","2"],["Batterikapacitet under krav vid belastning","1"],["Batteribyte utfört vid besök","3"]],"3.5":[["Belastningsprov ej godkänt, reservkraft","1"],["Del av larmdon föll ur vid fullskaleprov","2"]],"3.6":[["Branddörr stänger ej helt","2"],["Röklucka öppnar ej vid prov","2"],["Magnetuppställning släpper ej","2"]],"3.7":[["Återkommande fellarm i händelselogg, bör utredas","3"],["Onormalt antal frånkopplingar i loggen","3"]],"3.8":[["Förhöjd nedsmutsningsgrad, byte planeras","3"],["Detektorbyte krävs omgående p.g.a. nedsmutsning","2"]],"3.9":[["Aspirerande system (ASD), flödesfel","2"],["ASD-filter igensatt, rengjort/bytt","3"],["Linjedetektor feljusterad, injusterad","3"]],"3.10":[["Detektorbyten ej utförda enligt underhållsplan","2"],["Periodisk underhållsplan saknas","3"]],"3.11":[["Övrig komponent defekt, se beskrivning","2"]],"3.12":[["Notering ej möjlig, journal saknas på plats","3"]]};
function provTyp(v){var b=blSet(),rp=P.rep||(P.rep={type:'Kvartalsprov',note:''});if(v){b.typ=v;rp.type={'1':'Månadskontroll','2':'Kvartalsprov','3':'Årsprov'}[v];commit();}return b.typ;}
function provRow(b){var t=provTyp(),g=h('div',{class:'stack'},[['1','Månadskontroll'],['2','Kvartalsprov'],['3','Årsprov']].map(function(z){var q=btn(z[1],function(){provTyp(z[0]);toast(z[1]+' valt. BL 401 visar nu '+(z[0]==='1'?'punkt 1.1–1.9.':z[0]==='2'?'punkt 1.1–2.9.':'alla punkter, 1.1–3.12.'));},t===z[0]?'on':'');q.style.flex='1';return q;}));b.appendChild(g);}
function blSet(){var b=P.bl||(P.bl={typ:'2',chk:{},batt:{}});b.chk=b.chk||{};b.batt=b.batt||{};if(!b.datum)b.datum=now().slice(0,10);if(!b.ar)b.ar=String(new Date().getFullYear());if(!b.kv)b.kv='Q'+(Math.floor(new Date().getMonth()/3)+1);return b;}
function blSecs(){var b=blSet(),S=[['Månadskontroll',BLM]];if(b.typ!=='1')S.push(['Kvartalsprov (inkl. månadsprov)',BLK]);if(b.typ==='3')S.push(['Årskontroll (inkl. månads- och kvartalskontroller)',BLA]);return S;}
function blAnm(){var b=blSet(),A=[];blSecs().forEach(function(q){q[1].forEach(function(it){var c=b.chk[it[0]];if(c&&c.s==='anm')A.push({pos:it[0],t:c.t||'',k:c.k||'2'});});});
  allDevs().forEach(function(d){if(d.test&&d.test.r==='fel')A.push({pos:addrStr(d)||TYPES[d.type].n,t:TYPES[d.type].n+': '+(d.test.n||'fel vid prov'),k:d.test.k||'2'});});
  openAnm().forEach(function(q){A.push({pos:q.pos,t:'Kvarstår sedan '+q.d+': '+q.t,k:q.k});});return A;}
function openAnm(){var L=[];allPlans().forEach(function(pl){pl.devices.forEach(function(d){if(d.fault)L.push({pos:addrStr(d)||TYPES[d.type].n,t:d.fault.n||'fel vid prov',k:d.fault.k||'2',d:d.fault.d,dev:d,pid:pl.pid});});});(P.openAnm||[]).forEach(function(q){L.push({pos:q.pos,t:q.t,k:q.k,d:q.d,item:q});});return L;}
function testedBySec(){var M={},NM=nrMap();allPlans().forEach(function(pl){if(!NM[pl.pid])return;pl.devices.forEach(function(d){if(!d.test||d.test.r==='ea'||d.addr==null)return;var sn='–';for(var j=0;j<pl.areas.length;j++)if(inPoly(d.x,d.y,pl.areas[j].pts)){sn=pl.areas[j].sec;break;}(M[sn]=M[sn]||[]).push(addrStr(d));});});return M;}
function rotation(){var SI=secInfo(),last={},lim=new Date(Date.now()-365*864e5).toISOString().slice(0,10),okA={};(P.hist||[]).forEach(function(q){q.rows.forEach(function(r){if(r[0]==='–'||r[4]==='Ej åtkomlig')return;if(r[2]!==''&&(!last[r[2]]||q.d>last[r[2]]))last[r[2]]=q.d;if(q.d>=lim)okA[r[0]]=1;});});
  var tb=testedBySec();Object.keys(tb).forEach(function(n){last[n]=now().slice(0,10);tb[n].forEach(function(a){okA[a]=1;});});
  var un={},NM=nrMap();allPlans().forEach(function(pl){if(!NM[pl.pid])return;pl.devices.forEach(function(d){var g=TYPES[d.type].g;if((g!=='rök'&&g!=='värme')||okA[addrStr(d)])return;for(var j=0;j<pl.areas.length;j++)if(inPoly(d.x,d.y,pl.areas[j].pts)){un[pl.areas[j].sec]=(un[pl.areas[j].sec]||0)+1;break;}});});
  return Object.keys(SI).map(Number).sort(function(a,b){var la=last[a]||'',lb=last[b]||'';return la<lb?-1:la>lb?1:a-b;}).map(function(n){return {n:n,last:last[n]||'',un:un[n]||0};});}
var SIGIMG=null;function loadSig(){SIGIMG=null;var b=P.bl;if(b&&b.sign){var im=new Image();im.onload=function(){SIGIMG=im;};im.src=b.sign;}}
function openSig(){var c=$('sigC'),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.strokeStyle='#111';x.lineWidth=2.2;x.lineCap='round';$('sig').classList.add('open');openSig.used=false;}
(function(){var c=$('sigC'),x=c.getContext('2d'),dn=false;function pt(e){var r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height];}
  c.addEventListener('pointerdown',function(e){c.setPointerCapture(e.pointerId);dn=true;var p=pt(e);x.beginPath();x.moveTo(p[0],p[1]);});
  c.addEventListener('pointermove',function(e){if(!dn)return;var p=pt(e);x.lineTo(p[0],p[1]);x.stroke();openSig.used=true;});
  c.addEventListener('pointerup',function(){dn=false;});c.addEventListener('pointercancel',function(){dn=false;});
  $('sigOk').addEventListener('click',function(){$('sig').classList.remove('open');if(!openSig.used)return;var b=blSet();b.sign=c.toDataURL('image/png');b.signT=now().slice(0,16);loadSig();commit();toast('Signaturen är sparad och kommer med i BL 401 och servicerapporten.');});
  $('sigClr').addEventListener('click',function(){openSig();});$('sigNo').addEventListener('click',function(){$('sig').classList.remove('open');});})();
function blPages(dpi){var mm=dpi/25.4,b=blSet(),rows=[],pages=[],wrap=function(t,n){var w=String(t).split(' '),L=[''];w.forEach(function(q){if((L[L.length-1]+' '+q).trim().length>n)L.push(q);else L[L.length-1]=(L[L.length-1]+' '+q).trim();});return L;};
  function R(hh,fn){rows.push({h:hh,fn:fn});}
  function H(t){R(9,function(T,y){T(t,15,y+5,3.8,{b:1});});}
  [['Objekt',P.client||P.name],['Ort',P.ort||'–'],['Anläggningsnr',P.anl||'–'],['Centralapparat',(P.cie&&P.cie.model)||'–'],['Typ av kontroll',BLTYP[b.typ]],['År / kvartal',b.ar+' / '+b.kv],['Datum',b.datum],['Tekniker',P.by||'–']].forEach(function(r,i){if(i%2===0)R(6,function(T,y){T(r[0],15,y+3,3,{c:'#555'});T(String(r[1]).slice(0,42),45,y+3,3,{b:1});});else{var pr=rows[rows.length-1],f0=pr.fn;pr.fn=function(T,y,x,mm2){f0(T,y,x,mm2);T(r[0],110,y+3,3,{c:'#555'});T(String(r[1]).slice(0,40),140,y+3,3,{b:1});};}});
  blSecs().forEach(function(q){H(q[0]);R(6,function(T,y,x,m2){x.fillStyle='#e6e6e6';x.fillRect(13*m2,y*m2,184*m2,6*m2);T('Pos',15,y+3,2.7,{b:1});T('Kontrollpunkt',27,y+3,2.7,{b:1});T('Ingår ej',158,y+3,2.5,{b:1,a:'center'});T('OK',174,y+3,2.5,{b:1,a:'center'});T('Anm.',189,y+3,2.5,{b:1,a:'center'});});
    q[1].forEach(function(it){var L=wrap(it[1],78),c=b.chk[it[0]]||{},ex=[];
      if(it[0]==='2.4'){var tb=testedBySec(),n=0;Object.keys(tb).forEach(function(k){n+=tb[k].length;});ex.push('Provade enligt ritningen: '+n+' adresser i '+Object.keys(tb).length+' sektioner. Fellarm provat i sektion: '+(b.felSek||'–'));}
      if(it[0]==='2.7')ex.push('Brandlarm mottaget kl: '+(b.brandTid||'–')+'    Fellarm mottaget kl: '+(b.felTid||'–'));
      if(it[0]==='3.4')ex.push('Batterier: '+(b.batt.st||'–')+' st, '+(b.batt.volt||'–')+' V, '+(b.batt.ah||'–')+' Ah. Bytta: '+(b.batt.byte||'–')+'. Laddningsspänning: '+(b.batt.ladd||'–')+' V');
      R(L.length*4+ex.length*4+2.5,function(T,y,x,m2){T(it[0],15,y+2.8,2.8,{b:1});L.forEach(function(l,i){T(l,27,y+2.8+i*4,2.8);});ex.forEach(function(l,i){T(l,27,y+2.8+(L.length+i)*4,2.6,{c:'#0b4f8a'});});
        [['ej',158],['ok',174],['anm',189]].forEach(function(z){x.strokeStyle='#000';x.lineWidth=0.25*m2;x.strokeRect((z[1]-1.7)*m2,(y+1.1)*m2,3.4*m2,3.4*m2);if(c.s===z[0])T('X',z[1],y+2.9,3.2,{b:1,a:'center',c:z[0]==='anm'?'#d00000':'#000'});});
        x.fillStyle='#ccc';x.fillRect(13*m2,(y+L.length*4+ex.length*4+2.2)*m2,184*m2,0.2*m2);});});});
  var A=blAnm();H('Anmärkningar');if(!A.length)R(6,function(T,y){T('Inga anmärkningar.',15,y+3,2.8,{c:'#555'});});
  A.forEach(function(a){var L=wrap(a.t,84);R(L.length*4+2.5,function(T,y,x,m2){T(String(a.pos).slice(0,10),15,y+2.8,2.8,{b:1});L.forEach(function(l,i){T(l,35,y+2.8+i*4,2.8);});T('Kat. '+a.k,195,y+2.8,2.8,{b:1,a:'right',c:a.k==='1'?'#d00000':'#000'});x.fillStyle='#ccc';x.fillRect(13*m2,(y+L.length*4+2.2)*m2,184*m2,0.2*m2);});});
  R(15,function(T,y){['1','2','3'].forEach(function(k,i){T('Kategori '+k+': '+BLKAT[k]+'.',15,y+3+i*4,2.5,{c:'#555'});});});
  if(b.typ!=='1'){H('Bilaga: sektioner och detektorer');var tb2=testedBySec(),ks=Object.keys(tb2).sort(function(a,b2){return (+a||999)-(+b2||999);});if(!ks.length)R(6,function(T,y){T('Inga provade adresser är markerade i ritningen.',15,y+3,2.8,{c:'#555'});});
    ks.forEach(function(k){var L=wrap(ranges(tb2[k].sort()),86);R(L.length*4+2.5,function(T,y,x,m2){T('Sek '+k,15,y+2.8,2.8,{b:1});L.forEach(function(l,i){T(l,35,y+2.8+i*4,2.8);});T(b.kv,195,y+2.8,2.8,{a:'right'});x.fillStyle='#ccc';x.fillRect(13*m2,(y+L.length*4+2.2)*m2,184*m2,0.2*m2);});});}
  R(34,function(T,y,x,m2){if(SIGIMG)try{x.drawImage(SIGIMG,115*m2,(y+2)*m2,60*m2,22*m2);}catch(e){}x.fillStyle='#000';x.fillRect(15*m2,(y+25)*m2,70*m2,0.25*m2);x.fillRect(115*m2,(y+25)*m2,70*m2,0.25*m2);T('Tekniker: '+(P.by||''),15,y+29,2.7,{c:'#555'});T('Anläggningsskötare / kund'+(b.signT&&SIGIMG?', signerat '+b.signT:''),115,y+29,2.7,{c:'#555'});});
  var i=0,pn=0;while(i<rows.length){var c=document.createElement('canvas');c.width=Math.round(210*mm);c.height=Math.round(297*mm);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
    var T=function(t,X,Y,size,o){o=o||{};x.font=(o.b?'700 ':'')+size*mm+'px '+FONT;x.fillStyle=o.c||'#000';x.textAlign=o.a||'left';x.textBaseline='middle';x.fillText(String(t),X*mm,Y*mm);};
    x.fillStyle='#ff0000';x.fillRect(0,0,c.width,20*mm);T('BL 401  KONTROLL OCH PROVNING AV BRANDLARM',15,10,5.2,{b:1,c:'#fff'});T(BLTYP[b.typ]+' · sida '+(pn+1),195,10,3,{c:'#fff',a:'right'});
    var y=26;while(i<rows.length&&y+rows[i].h<=284){rows[i].fn(T,y,x,mm);y+=rows[i].h;i++;}
    if(y===26){rows[i].fn(T,y,x,mm);i++;}
    var j=jpg(c);j.pw=595.28;j.ph=841.89;pages.push(j);pn++;}
  return pages;}
function exportBL(){toast('Skapar BL 401 …');setTimeout(function(){try{saveFile(fname()+'_BL401_'+BLTYP[blSet().typ].toLowerCase()+'.pdf',makePDF(blPages(150)));}catch(e){toast('BL 401 kunde inte skapas på den här enheten.');}},30);}

/* ---------- objektlista (lokalt i webbläsaren) ---------- */
var IDB=null;function idbOpen(){return new Promise(function(res){try{var r=indexedDB.open('blcad',1);r.onupgradeneeded=function(){r.result.createObjectStore('p');};r.onsuccess=function(){IDB=r.result;res(IDB);};r.onerror=function(){res(null);};}catch(e){res(null);}});}
function idbDo(mode,fn){return new Promise(function(res){if(!IDB){res(null);return;}try{var tx=IDB.transaction('p',mode),st=tx.objectStore('p'),rq=fn(st);tx.oncomplete=function(){res(rq?rq.result:null);};tx.onerror=tx.onabort=function(){res(null);};}catch(e){res(null);}});}
var localList=[],putT=null;
function localSave(){if(!IDB||!P)return;if(!P.cid)P.cid=uid('c');clearTimeout(putT);putT=setTimeout(function(){var id=P.cid,str=JSON.stringify(P),meta={id:id,name:P.name,t:now().slice(0,16),ort:P.ort||'',next:nextDue()};idbDo('readwrite',function(st){st.put(str,'p:'+id);localList=[meta].concat(localList.filter(function(q){return q.id!==id;}));st.put(JSON.stringify(localList),'index');});},1200);}
function homeOpen(){var hb=$('homeB');hb.innerHTML='';$('home').classList.add('open');
  hb.appendChild(h('div',{class:'stack'},[btn('Fortsätt med '+(P.name||'senaste objektet'),function(){$('home').classList.remove('open');},'pri')]));
  hb.appendChild(h('h3',{text:'Objekt på den här enheten'}));
  var others=localList.filter(function(q){return q.id!==P.cid;});if(!others.length)hb.appendChild(h('p',{class:'note',text:'Inga andra objekt sparade här än. Varje objekt du arbetar med sparas automatiskt i listan.'}));
  others.forEach(function(q){var r=h('div',{class:'stack'},[btn(q.name+(q.ort?', '+q.ort:'')+' · '+q.t+(q.next?(q.next<now().slice(0,10)?' · ⚠ prov skulle gjorts '+q.next:' · nästa prov '+q.next):''),function(){idbDo('readonly',function(st){return st.get('p:'+q.id);}).then(function(str){if(!str){toast('Objektet kunde inte läsas.');return;}loadProject(JSON.parse(str));$('home').classList.remove('open');});}),btn('Ta bort',function(){idbDo('readwrite',function(st){st.delete('p:'+q.id);localList=localList.filter(function(x){return x.id!==q.id;});st.put(JSON.stringify(localList),'index');}).then(homeOpen);})]);r.firstChild.style.flex='1';r.firstChild.style.textAlign='left';r.firstChild.style.whiteSpace='normal';hb.appendChild(r);});
  if(CLOUD&&cloudList&&cloudList.length){hb.appendChild(h('h3',{text:'Objekt i molnet'}));cloudList.forEach(function(q){var r=h('div',{class:'stack'},[btn(q.name+' · '+q.t,function(){$('home').classList.remove('open');cloudOpen(q);})]);r.firstChild.style.flex='1';r.firstChild.style.textAlign='left';r.firstChild.style.whiteSpace='normal';hb.appendChild(r);});}
  hb.appendChild(h('h3',{text:'Nytt'}));hb.appendChild(h('div',{class:'stack'},[btn('Nytt objekt',function(){loadProject(blank());$('home').classList.remove('open');tab='proj';openPanel();refresh();toast('Nytt objekt. Fyll i namn och lägg in underlag under Projekt.');}),btn('Ladda upp serviceritning (PDF)',function(){$('fSet').click();},'pri'),btn('Öppna projektfil',function(){$('home').classList.remove('open');$('fProj').click();}),btn('Exempel: Campus Varberg',function(){var d=JSON.parse(JSON.stringify(DEMO));d.cid='demo';loadProject(d);$('home').classList.remove('open');})]));}

/* ---------- start ---------- */
$('bCover').addEventListener('click',function(){cover=!cover;this.classList.toggle('on',cover);if(cover)toast(distText());refresh();});
document.querySelectorAll('#tools .btn[data-tool]').forEach(function(b){b.addEventListener('click',function(){if(b.dataset.tool==='place'&&tool==='place'){$('pal').classList.toggle('open');return;}setTool(b.dataset.tool);});});
document.querySelectorAll('#tabs button').forEach(function(b){b.addEventListener('click',function(){tab=b.dataset.tab;refresh();});});
$('bPanel').addEventListener('click',function(){var s=$('side');if(window.innerWidth<821)s.classList.toggle('open');else{s.classList.toggle('hide');resize();}});
document.querySelectorAll('#mode .btn').forEach(function(bm){bm.addEventListener('click',function(){mode=bm.dataset.mode;if(mode==='ori'&&sel&&sel.k!=='area')sel=null;refresh();});});
$('sheetSel').addEventListener('change',function(){var v=this.value;if(v.indexOf('plan:')===0)showSheet('plan',v.slice(5));else{showSheet(v);tab='blad';openPanelWide();}});
function setWm(v){if(!!svc===v)return;svc=v;try{localStorage.setItem('blcad.svc',svc?'1':'0');}catch(e){}if(svc){tab='svc';openPanel();if(window.innerWidth>=821)$('side').classList.remove('hide');resize();toast('Serviceläge: provning, BL 401, kontroll och automatiska ritverktyg finns i panelen.');}else toast('Ritläge.');refresh();}
document.querySelectorAll('#wm .btn').forEach(function(q){q.addEventListener('click',function(){setWm(q.dataset.wm==='svc');});});
$('bFit2').addEventListener('click',function(){if(sheetView==='plan')fit();else pzZoom([0,0],1);});
var FOLD={'Underlag':1,'Exportera':1};
function fold(b){var kids=[].slice.call(b.children),open=true;kids.forEach(function(e){if(e.tagName==='H3'){var k=e.textContent;open=!!FOLD[k];e.className='fold';e.textContent=(open?'▾ ':'▸ ')+k;e.setAttribute('role','button');e.setAttribute('aria-expanded',open?'true':'false');e.addEventListener('click',function(){FOLD[k]=!FOLD[k];var st=b.scrollTop;refresh();b.scrollTop=st;});}else if(!open)e.classList.add('hide');});}
var refresh0=refresh;refresh=function(){refresh0();if(tab==='proj')fold($('pbody'));};
$('bUndo').addEventListener('click',doUndo);$('bRedo').addEventListener('click',doRedo);$('bFit').addEventListener('click',function(){if(sheetView==='plan')fit();else pzZoom([0,0],1);});
$('pname').addEventListener('change',function(){P.name=this.value||'Projekt';commit();});
window.addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe($('stage'));
var saved=null;try{saved=JSON.parse(localStorage.getItem('blcad.v1'));}catch(e){}
renderPal();resize();loadProject(saved&&saved.devices?saved:(function(){var d=JSON.parse(JSON.stringify(DEMO));d.cid='demo';return d;})());setTool('select');
idbOpen().then(function(){return idbDo('readonly',function(st){return st.get('index');});}).then(function(str){try{localList=JSON.parse(str)||[];}catch(e){localList=[];}localSave();if(localList.filter(function(q){return q.id!==P.cid;}).length&&!window.__noHome)homeOpen();});
$('bHome').addEventListener('click',homeOpen);tab=svc?'svc':'prop';refresh();
if(window.claude&&window.claude.use){Promise.all([window.claude.use('db'),window.claude.use('user')]).then(function(r){if(!r[0]||!r[1])return;return r[1].id().then(function(id){if(!id)return;CLOUD={db:r[0],uid:id};cloudLoadList();if(tab==='proj')refresh();});}).catch(function(){});window.claude.use('sample').then(function(q){SAMPLE=q;},function(){});window.claude.use('downloads').then(function(d){DL=d||WEBDL;if(tab==='proj')refresh();},function(){DL=WEBDL;});}else DL=WEBDL;
window.__bl={orig:function(){return ORIG;},LT:function(){return LT.map(function(t){return [t.k,!!t.std];});},clipRect:clipRect,mAll:mAll,mSnap:mSnap,mMove:mMove,sel:function(a){if(a!==undefined)sel=a;return sel;},delSel:delSel,LTN:function(){return LTN;},distInfo:distInfo,intyg:{data:intygData,diff:intygDiff,pages:intygPages,text:intygSecText},cmp:function(v){cmpOn=v;refresh();},vec:{underlay:vecUnderlay,title:vecTitle,secTable:vecSecTable,sheetName:vecSheetName,func:vecFunc,lines:vecLines,texts:vecTexts,scale:vecScale,read:vecRead,plan:vecPlan,legend:vecLegend,analyze:vecAnalyze,readSegs:readSegs},aiRead:aiRead,aiBusy:function(){return aiBusy;},cropRect:cropRect,setOpen:setOpen,view:function(){return view;},msel:function(a){if(a)msel=a;return msel;},mAlign:mAlign,mSpread:mSpread,mCopy:mCopy,mDel:mDel,styrSet:styrSet,styrFill:styrFill,matList:matList,chainTap:chainTap,setTool:setTool,ulSet:function(src){P.underlay.src=src;loadImg(P.pid,src,null);},swapOld:swapOld,P_set:function(k,v){P[k]=v;},setSys:setSys,renumber:renumber,cleanUnderlay:cleanUnderlay,blPages:blPages,rotation:rotation,homeOpen:homeOpen,findAddr:findAddr,straighten:straighten,cloudSave:cloudSave,finalCheck:finalCheck,aiTiles:aiTiles,aiRead:aiRead,reportPages:reportPages,reportRows:reportRows,autoDetect:autoDetect,buildSet:buildSet,addPlan:addPlan,showSheet:showSheet,autoSection:autoSection,findRooms:findRooms,autoRoute:autoRoute,check:check,makeDXF:makeDXF,makePDF:makePDF,sheet:sheet,makeZip:makeZip,P:function(){return P;}};
})();
