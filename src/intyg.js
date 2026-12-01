/* ---------- underlag till anläggarintyg, hämtat ur ritningen ---------- */
function secNameOf(n){var m=P.sections[String(n)],nm=m&&m.name||'';return /^Sektion \d+$/.test(nm)?'':nm;}
function intygData(){var S={},M={},LD={},PL=allPlans(),none={rok:0,fler:0,varme:0,knapp:0};
  function sec(n){return S[n]||(S[n]={nr:n,rok:0,fler:0,varme:0,knapp:0});}
  PL.forEach(function(pl){if(pl.kind==='situ')return;pl.areas.forEach(function(a){sec(a.sec);});
    pl.devices.forEach(function(d){var t=TYPES[d.type];if(!t||d.type==='pil')return;M[d.type]=(M[d.type]||0)+1;var n=secIn(d,pl.areas),q=n?sec(n):none;
      if(t.g==='rök'){if(d.multi)q.fler++;else q.rok++;}else if(t.g==='värme')q.varme++;else if(d.type==='knapp')q.knapp++;
      if(t.g==='larmdon'||t.ld){var L=LD[d.type]||(LD[d.type]={k:d.type,n:0,secs:{}});L.n++;if(n)L.secs[n]=1;}});});
  var secs=Object.keys(S).map(Number).sort(function(a,b){return a-b;}).map(function(n){S[n].name=secNameOf(n);return S[n];});
  var tot={rok:0,fler:0,varme:0,knapp:0};secs.forEach(function(q){tot.rok+=q.rok;tot.fler+=q.fler;tot.varme+=q.varme;tot.knapp+=q.knapp;});
  return {secs:secs,tot:tot,none:none,mat:M,ld:Object.keys(LD).map(function(k){var L=LD[k];return {k:k,n:L.n,secs:Object.keys(L.secs).map(Number).sort(function(a,b){return a-b;})};}),
    aku:(M.larmdon||0)+(M.srd||0),opt:M.blixt||0,kom:(M.kombi||0)+(M.sld||0)};}
function intygSecText(sep){var D=intygData();return [['Sektionsnummer','Sektionens omfattning','Rökdetektorer','Flersensordetektorer','Aspirationsrökdetektorer','Flamdetektorer','Värmedetektorer','Övrigt','Larmknappar'].join(sep)].concat(D.secs.map(function(q){return [q.nr,q.name,q.rok||'',q.fler||'',"","",q.varme||'',"",q.knapp||''].join(sep);})).concat([['','Antal sektioner: '+D.secs.length,D.tot.rok||'',D.tot.fler||'','','',D.tot.varme||'','',D.tot.knapp||''].join(sep)]).join('\n');}
function intygPages(dpi){var D=intygData(),mm=dpi/25.4,pages=[],c,x,y,pn=0,fs=funcSet();
  function T(t,X,Y,size,o){o=o||{};x.font=(o.b?'700 ':'')+size*mm+'px '+FONTA;x.fillStyle=o.c||'#000';x.textAlign=o.a||'left';x.textBaseline='middle';x.fillText(String(t),X*mm,Y*mm);}
  function R(X,Y,W,H,f){if(f){x.fillStyle=f;x.fillRect(X*mm,Y*mm,W*mm,H*mm);}x.strokeStyle='#000';x.lineWidth=0.25*mm;x.strokeRect(X*mm,Y*mm,W*mm,H*mm);}
  function page(){if(c)fin();c=document.createElement('canvas');c.width=Math.round(210*mm);c.height=Math.round(297*mm);x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);pn++;
    x.fillStyle='#ff0000';x.fillRect(0,0,c.width,20*mm);T('UNDERLAG TILL ANLÄGGARINTYG',15,10,5.6,{b:1,c:'#fff'});T('Sida '+pn,195,10,3,{c:'#fff',a:'right'});
    T((P.client||P.name||'')+(P.ort?', '+P.ort:'')+(P.anl?' · '+P.anl:'')+' · '+now().slice(0,10),15,26,2.7,{c:'#444'});
    T('Hämtat ur ritningen i Brandlarm CAD. Det här är ett underlag och inte ett anläggarintyg. Uppgifterna ska kontrolleras av anläggarfirman.',15,30.5,2.3,{c:'#777'});y=40;}
  function fin(){var j=jpg(c);j.pw=595.28;j.ph=841.89;pages.push(j);}
  function need(h){if(y+h>282)page();}
  function head(t){need(14);T(t,15,y,4,{b:1});y+=6;}
  function table(cols,rows,rh){rh=rh||6;var X=15;need(rh*2);cols.forEach(function(q){R(X,y,q[1],rh,'#e6e6e6');T(q[0],X+1.5,y+rh/2,2.3,{b:1});X+=q[1];});y+=rh;
    rows.forEach(function(r){if(y+rh>285){page();X=15;cols.forEach(function(q){R(X,y,q[1],rh,'#e6e6e6');T(q[0],X+1.5,y+rh/2,2.3,{b:1});X+=q[1];});y+=rh;}X=15;cols.forEach(function(q,i){R(X,y,q[1],rh);var v=r[i]==null?'':String(r[i]);x.font=(r.b?'700 ':'')+2.5*mm+'px '+FONTA;if(x.measureText(v).width>(q[1]-3)*mm){while(v.length>1&&x.measureText(v+'…').width>(q[1]-3)*mm)v=v.slice(0,-1);v+='…';}T(v,q[2]?X+q[1]/2:X+1.5,y+rh/2,2.5,{a:q[2]?'center':'left',b:r.b});X+=q[1];});y+=rh;});y+=6;}
  page();
  head('1. Allmänt');table([['Uppgift',60],['Ur ritningen',120]],[['Anläggningens namn',P.client||P.name||''],['Ort',P.ort||''],['Anläggningsnummer',P.anl||''],['Utförd enligt regelverk',RN()],['Centralapparat',(P.cie&&P.cie.model)||''],['System',sysConv()?'Konventionellt':'Adresserbart'],['Ritningen upprättad av',(P.by||'')+(P.date?' '+P.date:'')],['Senaste revidering',(P.revs&&P.revs.length?('Rev '+P.revs[P.revs.length-1].nr+' '+(P.revs[P.revs.length-1].date||'')):(P.rev||''))]]);
  var XR=[];IXF.forEach(function(q){var v=(P.ix||{})[q[0]];if(v)XR.push([q[1],v]);});var BC=battCalc();if(BC)XR.push(['Batteribehov',fmt(BC.need,1)+' Ah ('+BC.tr+' h + '+BC.tl+' min, faktor '+BC.k+')'+(BC.res!=null?', installerat '+BC.ah+' Ah ger ca '+fmt(Math.max(0,BC.res),0)+' h':'')]);if(XR.length){head('Uppgifter utöver ritningen');table([['Uppgift',60],['Ifyllt i programmet',120]],XR);}
  head('Bilaga 1. Materielspecifikation, antal ur ritningen');
  var MR=[];ORDER.forEach(function(k){if(D.mat[k]&&k!=='pil')MR.push([symName(k),D.mat[k]]);});
  table([['Symbol på ritningen',120],['Antal',30,1]],MR);
  table([['Sammanställning för intygets rader',120],['Antal',30,1]],[['Rökdetektorer',D.tot.rok+D.none.rok],['Flersensordetektorer',D.tot.fler+D.none.fler],['Värmedetektorer',D.tot.varme+D.none.varme],['Larmknappar',D.tot.knapp+D.none.knapp],['Larmdon akustiska (larmdon och sockelsirén)',D.aku],['Larmdon optiska (blixtljus)',D.opt],['Larmdon kombinerade (kombi och sockelsirén/larmdon)',D.kom]]);
  page();head('Bilaga 2. Sektionsförteckning');
  var SR=D.secs.map(function(q){return [q.nr,q.name,q.rok||'',q.fler||'',q.varme||'',q.knapp||''];});var tr=['','Antal sektioner: '+D.secs.length,D.tot.rok||'',D.tot.fler||'',D.tot.varme||'',D.tot.knapp||''];tr.b=1;SR.push(tr);
  table([['Nr',12,1],['Sektionens omfattning',88],['Rök',20,1],['Flersensor',22,1],['Värme',20,1],['Knappar',18,1]],SR);
  var nn=D.none.rok+D.none.fler+D.none.varme+D.none.knapp;if(nn){need(8);T('Utanför sektionsytorna ligger '+nn+' detektorer eller knappar. De är inte med i tabellen.',15,y,2.6,{c:'#b26a00'});y+=8;}
  if(D.secs.some(function(q){return !q.name;})){need(8);T('Sektioner utan omfattning saknar namn i ritningen. Fyll i dem under fliken Sektioner.',15,y,2.6,{c:'#b26a00'});y+=8;}
  page();head('Bilaga 3. Funktioner och styrningar vid brandlarm');
  table([['Funktion / styrning',90],['Styrs av',55],['Återställning',35]],fs.rows.map(function(r){return [r[1],r[0],r[2]||''];}));
  head('Larmöverföring');table([['Uppgift',70],['Ur funktionsbeskrivningen',110]],fs.over.map(function(r){return [r[0],r[1]];}));
  head('Larmsignaler som aktiveras vid brandlarm');
  table([['Typ av larmdon på ritningen',80],['Antal',20,1],['Sektioner',80]],D.ld.sort(function(a,b){return ORDER.indexOf(a.k)-ORDER.indexOf(b.k);}).map(function(L){return [symName(L.k),L.n,L.secs.join(', ')];}));
  fin();return pages;}
function exportIntyg(){toast('Skapar underlag …');setTimeout(function(){try{saveFile(fname()+'_underlag_anlaggarintyg.pdf',makePDF(intygPages(150)));}catch(e){toast('Underlaget kunde inte skapas på den här enheten.');}},30);}
/* läs ett befintligt anläggarintyg i Word: sektionernas omfattning och antal */
function zipEntry(buf,name){var dv=new DataView(buf),n=buf.byteLength,i,eo=-1;for(i=n-22;i>=Math.max(0,n-70000);i--)if(dv.getUint32(i,true)===0x06054b50){eo=i;break;}if(eo<0)return Promise.reject(new Error('zip'));
  var cnt=dv.getUint16(eo+10,true),off=dv.getUint32(eo+16,true),td=new TextDecoder();
  for(i=0;i<cnt;i++){if(dv.getUint32(off,true)!==0x02014b50)break;var meth=dv.getUint16(off+10,true),cs=dv.getUint32(off+20,true),nl=dv.getUint16(off+28,true),el=dv.getUint16(off+30,true),cl=dv.getUint16(off+32,true),lo=dv.getUint32(off+42,true),nm=td.decode(new Uint8Array(buf,off+46,nl));
    if(nm===name){var lnl=dv.getUint16(lo+26,true),lel=dv.getUint16(lo+28,true),data=new Uint8Array(buf,lo+30+lnl+lel,cs);if(meth===0)return Promise.resolve(td.decode(data));
      if(typeof DecompressionStream==='undefined')return Promise.reject(new Error('inflate'));return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function(b){return td.decode(b);});}
    off+=46+nl+el+cl;}
  return Promise.reject(new Error('saknas'));}
function docxTables(xml){var doc=new DOMParser().parseFromString(xml,'application/xml'),out=[],T=doc.getElementsByTagName('w:tbl');
  function kids(e,nm){var r=[];for(var c=e.firstChild;c;c=c.nextSibling)if(c.nodeName===nm)r.push(c);return r;}
  function txt(tc){var ps=kids(tc,'w:p'),o=[];ps.forEach(function(p){var t='',ts=p.getElementsByTagName('w:t');for(var i=0;i<ts.length;i++)t+=ts[i].textContent;if(t.trim())o.push(t.trim());});return o.join(' ');}
  for(var i=0;i<T.length;i++){var rows=[];kids(T[i],'w:tr').forEach(function(tr){var g=0,cells=[];kids(tr,'w:tc').forEach(function(tc){var pr=kids(tc,'w:tcPr')[0],sp=1;if(pr){var gs=pr.getElementsByTagName('w:gridSpan')[0];if(gs)sp=parseInt(gs.getAttribute('w:val'))||1;}cells.push({g:g,sp:sp,t:txt(tc)});g+=sp;});rows.push(cells);});out.push(rows);}
  return out;}
function intygRead(f){f.arrayBuffer().then(function(buf){return zipEntry(buf,'word/document.xml');}).then(function(xml){var TB=docxTables(xml),st=null;TB.forEach(function(rows){if(rows.length>2&&rows[0][0]&&/^Sektions/i.test(rows[0][0].t)&&rows[0].length>4)st=rows;});
    if(!st){toast('Hittade ingen sektionsförteckning i dokumentet.');return;}
    var col={};st[0].forEach(function(c){var t=c.t.toLowerCase().replace(/[­-]/g,'');if(/omfattning/.test(t))col.name=c.g;else if(/flersensor/.test(t))col.fler=c.g;else if(/aspiration/.test(t)){}else if(/^rök/.test(t))col.rok=c.g;else if(/värme/.test(t))col.varme=c.g;else if(/larmknapp/.test(t))col.knapp=c.g;});
    function at(r,g){if(g==null)return '';for(var i=0;i<r.length;i++)if(g>=r[i].g&&g<r[i].g+r[i].sp)return r[i].t;return '';}
    var ref={},n=0,nm=0;st.slice(1).forEach(function(r){var nr=parseInt(r[0]&&r[0].t,10);if(!(nr>0)||String(nr)!==String(r[0].t).trim())return;var q={name:at(r,col.name),rok:parseInt(at(r,col.rok))||0,fler:parseInt(at(r,col.fler))||0,varme:parseInt(at(r,col.varme))||0,knapp:parseInt(at(r,col.knapp))||0};ref[nr]=q;n++;
      if(q.name){var sm=secMeta(nr);if(!sm.name||/^Sektion \d+$/.test(sm.name)){sm.name=q.name.slice(0,90);nm++;}}});
    if(!n){toast('Sektionsförteckningen i dokumentet är tom.');return;}
    P.intygRef={file:String(f.name||'').slice(0,80),secs:ref};commit();toast(n+' sektioner lästa ur anläggarintyget. '+nm+' sektioner fick sitt namn därifrån. Jämförelsen mot ritningen står under Anläggarintyg.');
  }).catch(function(e){toast(e&&e.message==='inflate'?'Den här webbläsaren kan inte packa upp Word-filer.':'Filen kunde inte läsas som ett Word-dokument (.docx).');});}
function intygDiff(){var R=P.intygRef;if(!R)return null;var D=intygData(),by={},out=[];D.secs.forEach(function(q){by[q.nr]=q;});
  var all={};Object.keys(R.secs).forEach(function(k){all[k]=1;});Object.keys(by).forEach(function(k){all[k]=1;});
  Object.keys(all).map(Number).sort(function(a,b){return a-b;}).forEach(function(n){var a=R.secs[n],b=by[n];if(!a){out.push({nr:n,t:'finns på ritningen men inte i intyget',bad:1});return;}if(!b){out.push({nr:n,t:'finns i intyget men har ingen yta på ritningen',bad:1});return;}
    var d=[];[['rok','rök'],['fler','flersensor'],['varme','värme'],['knapp','knappar']].forEach(function(k){if((a[k[0]]||0)!==(b[k[0]]||0))d.push(k[1]+': intyget '+(a[k[0]]||0)+', ritningen '+(b[k[0]]||0));});
    out.push({nr:n,t:d.length?d.join(' · '):'stämmer',bad:d.length?1:0});});return out;}
