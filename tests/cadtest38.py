import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        cx=await b.new_context(viewport={'width':390,'height':780},has_touch=True,is_mobile=True,device_scale_factor=2,accept_downloads=True); pg=await cx.new_page(); pg.on('pageerror',lambda e:print('PAGEERR',e))
        await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(1500)
        await pg.tap('[data-wm=svc]'); await pg.wait_for_timeout(400)
        await pg.tap('#pbody >> text=Årsprov'); await pg.wait_for_timeout(300); print(await pg.inner_text('#toast'))
        await pg.screenshot(path='tests/out/y1.png')
        await pg.evaluate("document.querySelector('[data-tab=bl]').click()"); await pg.wait_for_timeout(300)
        print('3.12 syns',await pg.locator('#pbody >> text=3.12').count()>0, 'typ',await pg.evaluate("window.__bl.P().bl.typ+' '+window.__bl.P().rep.type"))
        row=pg.locator('#pbody .chk',has_text='3.4').first
        await row.locator('button',has_text='Anm.').tap(); await pg.wait_for_timeout(300)
        await pg.select_option('#pbody .row:has(label:text-is("Vanliga")) select','1'); await pg.wait_for_timeout(300)
        print(await pg.evaluate("JSON.stringify(window.__bl.P().bl.chk['3.4'])"))
        await pg.evaluate("document.querySelector('#pbody .row:has(select) ').scrollIntoView()"); await pg.screenshot(path='tests/out/y2.png')
        await pg.tap('#pbody >> text=Kvartalsprov'); await pg.wait_for_timeout(300)
        print('3.12 syns efter kvartal',await pg.locator('#pbody >> text=3.12').count()>0)
        await pg.tap('#pbody >> text=Årsprov')
        async with pg.expect_download(timeout=20000) as d:
            await pg.evaluate("[].filter.call(document.querySelectorAll('#pbody button'),b=>b.textContent==='BL 401 som PDF')[0].click()")
        dl=await d.value; print(dl.suggested_filename)
        await b.close()
asyncio.run(main())
