import asyncio,glob,json,base64
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await (await b.new_context(viewport={'width':1400,'height':900})).new_page(); pg.on('pageerror',lambda e:print('PAGEERR',e))
        await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(1500)
        E=pg.evaluate
        await pg.click('#bHome'); await pg.set_input_files('#fSet',glob.glob('tests/private/*.pdf')[0])
        await pg.wait_for_selector('#homeB >> text=PDF:en har',timeout=30000)
        await pg.click('#homeB >> text=Skapa objekt av bladen')
        for i in range(80):
            await pg.wait_for_timeout(500)
            if not await pg.is_visible('#home.open'): break
        r=json.loads(await E("""(function(){var D=window.__bl.allDevs?window.__bl.allDevs():null;var P=window.__bl.P(),all=[];[P].concat(P.plans).forEach(function(pl){(pl.devices||[]).forEach(function(d){all.push({s:pl.sheet,t:d.type,a:d.addr!=null?(d.loop+'.'+d.addr):null,a2:d.addr2!=null?(d.loop2+'.'+d.addr2):null,q:d.q||0,n:d.note||'',x:d.x,y:d.y});});});return JSON.stringify(all);})()"""))
        seen={}
        for d in r:
            for a in (d['a'],d['a2']):
                if a: seen.setdefault(a,[]).append(d['t'])
        print('dubbletter',{k:v for k,v in seen.items() if len(v)>1})
        print('utan adress',[(d['t'],d['s'][:6],d['n'][:40]) for d in r if not d['a'] and d['t'] in('rd','srd','sld','vd','kvd','knapp','larmdon','kombi','blixt','io')])
        print('med 2 adresser',[(d['t'],d['a'],d['a2']) for d in r if d['a2']])
        print('flaggade',sum(1 for d in r if d['q']), 'noter',set(d['n'][:50] for d in r if d['n']))
        await b.close()
asyncio.run(main())
