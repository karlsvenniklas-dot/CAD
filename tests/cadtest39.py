import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await (await b.new_context(viewport={'width':1280,'height':850})).new_page(); pg.on('pageerror',lambda e:print('PAGEERR',e))
        await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(1500)
        await pg.click('#bCover'); await pg.wait_for_timeout(300); print(await pg.inner_text('#toast'))
        await pg.screenshot(path='tests/out/z1.png')
        await pg.evaluate("(function(){var P=window.__bl.P(),r=P.devices.filter(d=>d.type==='rd');P.devices=P.devices.filter(d=>d!==r[1]&&d!==r[2]);r[0].x=1.0;r[0].y=3.2;})()")
        await pg.click('#bCover'); await pg.click('#bCover'); await pg.wait_for_timeout(300); print(await pg.inner_text('#toast'))
        print(await pg.evaluate("(function(){var D=window.__bl.distInfo();return JSON.stringify({pairs:D.pairs.map(q=>[+q.d.toFixed(1),q.lim,q.ok]),worst:D.worst.map(q=>[+q.d.toFixed(1),q.lim,q.ok]),wall:D.wall.length,bad:D.bad,rooms:D.rooms})})()"))
        await pg.evaluate("document.getElementById('toast').style.display='none'"); await pg.screenshot(path='tests/out/z2.png')
        await b.close()
asyncio.run(main())
