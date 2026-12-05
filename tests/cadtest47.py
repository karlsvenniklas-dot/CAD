import asyncio,glob,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for nm,w,h in [('m',390,780),('d',1280,800)]:
            pg=await (await b.new_context(viewport={'width':w,'height':h})).new_page(); pg.on('pageerror',lambda e:print('PAGEERR',e))
            await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(1500)
            E=pg.evaluate
            if not await pg.is_visible('#home.open'): await pg.click('#bHome')
            await pg.set_input_files('#fSet',glob.glob('tests/private/*.pdf')[0])
            await pg.wait_for_selector('#homeB >> text=PDF:en har',timeout=30000)
            await pg.screenshot(path='/tmp/i_%s_pick.png'%nm)
            await pg.click('#homeB >> text=Skapa objekt av bladen')
            for i in range(80):
                await pg.wait_for_timeout(500)
                if not await pg.is_visible('#home.open'): break
            await pg.wait_for_timeout(800)
            await pg.screenshot(path='/tmp/i_%s_0.png'%nm)
            order=json.loads(await E("JSON.stringify(window.__bl.P().order)"))
            for k,pid in enumerate(order):
                await E("window.__bl.showSheet('plan','%s')"%pid); await pg.wait_for_timeout(700)
                print(nm,k,await E("(function(){var P=window.__bl.P(),u=P.underlay,v=window.__bl.view();return JSON.stringify({sheet:P.sheet,ul:u?[u.w,u.h,Math.round(u.w*u.mpp),Math.round(u.h*u.mpp)]:null,scale:P.scaleN,s:Math.round(v.s*100)/100})})()"))
                await pg.screenshot(path='/tmp/i_%s_%d.png'%(nm,k+1))
        await b.close()
asyncio.run(main())
