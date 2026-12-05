import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        cx=await b.new_context(viewport={'width':1280,'height':900},accept_downloads=True)
        pg=await cx.new_page(); pg.on('pageerror',lambda e:print('PAGEERR',e))
        await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(1500)
        await pg.evaluate("document.querySelector('[data-tab=proj]').click()"); await pg.wait_for_timeout(300)
        await pg.click('#pbody h3:has-text("Anläggarintyg")')
        for t in ['Serviceritning PDF','DXF för bladet','Underlag till anläggarintyg (PDF)']:
            try:
                async with pg.expect_download(timeout=20000) as d:
                    await pg.click('#pbody >> text='+t)
                dl=await d.value; path=await dl.path(); import os; print(t,'->',dl.suggested_filename,os.path.getsize(path))
            except Exception as e: print(t,'FEL',str(e)[:120])
        await b.close()
asyncio.run(main())
