import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for nm,w,h in [('d',1280,800),('t',820,1100),('m',390,780)]:
            pg=await (await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1)).new_page(); pg.on('pageerror',lambda e:print('PAGEERR',e))
            await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(1500)
            await pg.screenshot(path='/tmp/s_%s_home.png'%nm)
            if await pg.is_visible('#home.open'):
                try: await pg.click('#home >> text=Demo',timeout=1500)
                except Exception as e:
                    try: await pg.click('#home >> text=Stäng',timeout=1500)
                    except Exception: print('no close')
            await pg.wait_for_timeout(800)
            await pg.screenshot(path='/tmp/s_%s_main.png'%nm)
            if nm=='m':
                await pg.click('#bPanel'); await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/s_m_panel.png')
        await b.close()
asyncio.run(main())
