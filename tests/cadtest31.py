import asyncio,glob,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        cx=await b.new_context(viewport={'width':390,'height':780},device_scale_factor=2,has_touch=True,is_mobile=True)
        pg=await cx.new_page(); pg.on('pageerror',lambda e:print('PAGEERR',e))
        await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(1500)
        E=pg.evaluate
        await pg.screenshot(path='tests/out/ph1.png')
        print('tools',await E("(function(){var t=document.getElementById('tools').getBoundingClientRect(),m=document.getElementById('mode').getBoundingClientRect();return JSON.stringify({tools:[t.left,t.top,t.right,t.bottom],mode:[m.left,m.top,m.right,m.bottom],h:innerHeight,btns:[].map.call(document.querySelectorAll('#tools .btn:not(.hide)'),function(b){var r=b.getBoundingClientRect();return b.textContent+':'+Math.round(r.top)+'-'+Math.round(r.bottom);})})})()"))
        await pg.tap('[data-tool=multi]'); await pg.wait_for_timeout(200); await pg.screenshot(path='tests/out/ph2.png')
        await pg.tap('#bPanel'); await pg.wait_for_timeout(300)
        await E("document.querySelector('[data-tab=proj]').click()"); await pg.wait_for_timeout(300); await pg.screenshot(path='tests/out/ph3.png')
        await E("document.querySelector('#side').classList.remove('open')")
        await pg.tap('#bHome'); await pg.wait_for_timeout(300); await pg.screenshot(path='tests/out/ph4.png')
        f=glob.glob('tests/private/*.pdf')[0]
        await pg.set_input_files('#fSet',f)
        await pg.wait_for_selector('#homeB >> text=PDF:en har',timeout=30000); await pg.screenshot(path='tests/out/ph5.png')
        await E("document.querySelector('#home .ovb').scrollTop=99999"); await pg.wait_for_timeout(200); await pg.screenshot(path='tests/out/ph6.png')
        await pg.tap('#homeB >> text=Skapa objekt av bladen')
        for i in range(90):
            await pg.wait_for_timeout(500)
            if not await pg.is_visible('#home.open'): break
        print('toast',await pg.inner_text('#toast'))
        await E("document.querySelector('#side').classList.remove('open')"); await pg.wait_for_timeout(300)
        order=json.loads(await E("JSON.stringify(window.__bl.P().order)"))
        await E("window.__bl.showSheet('plan','%s')"%order[2]); await pg.wait_for_timeout(800); await pg.screenshot(path='tests/out/ph7.png')
        await b.close()
asyncio.run(main())
