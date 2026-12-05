import asyncio,glob,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await (await b.new_context(viewport={'width':1280,'height':800})).new_page(); pg.on('pageerror',lambda e:print('PAGEERR',e)); pg.on('console',lambda m:print('CON',m.text[:400]) if m.type=='warning' else None)
        await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(1500)
        E=pg.evaluate
        await pg.click('#bHome'); await pg.set_input_files('#fSet','/tmp/los.pdf')
        await pg.wait_for_selector('#homeB >> text=PDF:en har',timeout=30000)
        await pg.click('#homeB >> text=Skapa objekt av bladen')
        for i in range(60):
            await pg.wait_for_timeout(400)
            if not await pg.is_visible('#home.open'): break
        await pg.wait_for_timeout(600)
        print('toast',(await pg.inner_text('#toast'))[:330])
        print(await E("(function(){var P=window.__bl.P();return JSON.stringify({fmt:P.adrFmt,areas:P.areas.length,devs:P.devices.map(function(d){return [d.type,d.loop,d.addr,d.label||'',d.q||0,Math.round(d.x),Math.round(d.y)]})})})()"))
        await pg.screenshot(path='/tmp/los1.png')
        # flytta första detektorn
        d=json.loads(await E("(function(){var P=window.__bl.P(),v=window.__bl.view(),d=P.devices.filter(function(q){return q.type==='rd'})[0];return JSON.stringify({x:d.x*v.s+v.tx,y:d.y*v.s+v.ty})})()"))
        r=await pg.eval_on_selector('#cv','e=>{var r=e.getBoundingClientRect();return [r.left,r.top]}')
        X=r[0]+d['x'];Y=r[1]+d['y']
        await pg.mouse.click(X,Y); await pg.mouse.move(X,Y); await pg.mouse.down(); await pg.mouse.move(X+40,Y+30,steps=4); await pg.mouse.move(X+90,Y+70,steps=4); await pg.mouse.up(); await pg.wait_for_timeout(400)
        await pg.mouse.click(X+300,Y+250)
        await pg.screenshot(path='/tmp/los2.png')
        await b.close()
asyncio.run(main())
