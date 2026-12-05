import asyncio,glob,json,base64
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await (await b.new_context(viewport={'width':1500,'height':950})).new_page(); pg.on('pageerror',lambda e:print('PAGEERR',e))
        await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(1500)
        E=pg.evaluate
        f=glob.glob('tests/private/*.pdf')[0]
        await pg.click('#bHome'); await pg.set_input_files('#fSet',f)
        await pg.wait_for_selector('#homeB >> text=PDF:en har',timeout=25000)
        await pg.click('#homeB >> text=Skapa objekt av bladen')
        for i in range(80):
            await pg.wait_for_timeout(500)
            if not await pg.is_visible('#home.open'): break
        d=glob.glob('tests/private/*.docx')[0]
        await pg.set_input_files('#fIntyg',d); await pg.wait_for_timeout(2500)
        print('toast',await pg.inner_text('#toast'))
        print(await E("JSON.stringify(window.__bl.intyg.diff(),null,0)"))
        D=json.loads(await E("JSON.stringify(window.__bl.intyg.data())"))
        print('tot',D['tot'],'none',D['none'],'aku',D['aku'],'opt',D['opt'],'kom',D['kom']); print(D['ld'])
        print([ (q['nr'],q['name'][:30]) for q in D['secs']])
        pages=await E("window.__bl.intyg.pages(110).length"); print('sidor',pages)
        for i in range(pages):
            url=await E("(function(i){var pg=window.__bl.intyg.pages(110)[i],b=pg.j,s='';for(var k=0;k<b.length;k++)s+=String.fromCharCode(b[k]);return btoa(s);})(%d)"%i)
            open('tests/out/ai%d.jpg'%i,'wb').write(base64.b64decode(url))
        print(await E("window.__bl.intyg.text(' | ')"))
        await E("document.querySelector('[data-tab=proj]').click()"); await pg.wait_for_timeout(300)
        await E("(function(){var e=[].filter.call(document.querySelectorAll('#pbody h3'),function(q){return /Anläggarintyg/.test(q.textContent);})[0];if(e)e.scrollIntoView();})()"); await pg.wait_for_timeout(200); await pg.screenshot(path='tests/out/ai_ui.png')
        await b.close()
asyncio.run(main())
