import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await (await b.new_context(viewport={'width':1280,'height':850})).new_page(); pg.on('pageerror',lambda e:print('PAGEERR',e))
        await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(1500)
        await pg.select_option('#sheetSel','cover'); await pg.wait_for_timeout(500)
        await pg.mouse.move(300,300)
        for i in range(5): await pg.mouse.wheel(0,-300)
        await pg.wait_for_timeout(200); print('zoom',await pg.inner_text('#hintR'))
        await pg.mouse.down(); await pg.mouse.move(420,380,steps=4); await pg.mouse.up(); await pg.wait_for_timeout(200)
        await pg.screenshot(path='tests/out/pz1.png')
        await pg.click('#bFit'); await pg.wait_for_timeout(200); print('efter visa allt',repr(await pg.inner_text('#hintR')))
        await pg.mouse.dblclick(400,400); await pg.wait_for_timeout(200); print('dubbel',await pg.inner_text('#hintR'))
        await pg.select_option('#sheetSel','func'); await pg.wait_for_timeout(400); print('func',repr(await pg.inner_text('#hintR')))
        await b.close()
asyncio.run(main())
