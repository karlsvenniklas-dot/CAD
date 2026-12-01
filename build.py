h=open('src/head.html').read(); js=open('src/app.js').read(); mk='/* ---------- start ---------- */'; assert js.count(mk)==1; js=js.replace(mk,open('src/vec.js').read()+'\n'+open('src/intyg.js').read()+'\n'+open('src/extra.js').read()+'\n'+mk)
sym=open('symbols.json').read(); demo=open('demo.json').read().replace('<','\\u003c')
open('index.html','w').write(h+'<script>var SYM='+sym+';var DEMO='+demo+';</script>\n<script>\n'+js+'\n</script>\n</body>\n</html>\n')
