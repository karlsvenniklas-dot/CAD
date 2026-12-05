import asyncio,glob,json,os
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        cx=await b.new_context(viewport={'width':1300,'height':900},accept_downloads=True)
        pg=await cx.new_page(); pg.on('pageerror',lambda e:print('PAGEERR',e))
        await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(1500)
        E=pg.evaluate
        async def dl(fn):
            async with pg.expect_download(timeout=30000) as d: await fn()
            x=await d.value; path='tests/out/dl_'+x.suggested_filename; await x.save_as(path); return path
        # egen symbol
        await E("document.querySelector('[data-tab=proj]').click()"); await pg.click('#pbody h3:has-text("Egna symboler")')
        await pg.fill('#pbody .row:has(label:text-is("Bokstäver")) input','ASD'); await pg.keyboard.press('Tab')
        await pg.fill('#pbody .row:has(label:text-is("Namn")) input','Aspirerande detektor'); await pg.keyboard.press('Tab')
        await pg.select_option('#pbody .row:has(label:text-is("Räknas som")) select','rök')
        await pg.click('#pbody >> text=Lägg till symbolen'); await pg.wait_for_timeout(300); print(await pg.inner_text('#toast'))
        k=await E("window.__bl.P().custom[0].k"); 
        await E("(function(k){var P=window.__bl.P();P.devices.push({id:'zz1',type:k,x:6,y:8,note:'',loop:1,addr:77});})('%s')"%k)
        await E("document.querySelector('[data-tab=prop]').click()"); await pg.wait_for_timeout(300); await pg.screenshot(path='tests/out/e1.png')
        print('intyg rök',await E("window.__bl.intyg.data().tot.rok"), 'check ok', await E("window.__bl.check().length>0"))
        await E("document.querySelector('[data-tab=proj]').click()")
        print('pdf',os.path.getsize(await dl(lambda: pg.click('#pbody >> text=Serviceritning PDF'))))
        # kopiera blad
        await E("document.querySelector('[data-tab=blad]').click()"); await pg.click('#pbody >> text=Kopiera det här bladet'); await pg.wait_for_timeout(500)
        print('blad',await E("window.__bl.P().order.length"),await E("window.__bl.P().sheet"),await E("window.__bl.P().devices.length"),'dubbla adresser',await E("window.__bl.check().filter(r=>/annat blad|flera enheter/.test(r.t)).length"))
        # provläge + avsluta omgång
        await pg.click('[data-wm=svc]'); await pg.wait_for_timeout(300)
        await pg.click('#pbody >> text=Larmcentralen meddelad'); await pg.wait_for_timeout(200); print('banner',await pg.is_visible('#prov'),(await pg.inner_text('#prov'))[:40])
        await E("(function(){var P=window.__bl.P();P.devices[3].test={r:'ok',t:'2026-12-01 10:00:00',n:''};})()")
        await E("document.querySelector('[data-tab=bl]').click()"); await pg.wait_for_timeout(200)
        await pg.click('#pbody >> text=Avsluta och spara omgången'); await pg.wait_for_timeout(400); print(await pg.inner_text('#toast')); print('next',await E("JSON.stringify(window.__bl.P().next)"))
        await pg.click('#prov >> text=Larmet åter i drift'); await pg.wait_for_timeout(200); print('banner av',not await pg.is_visible('#prov'))
        # säkerhetskopia
        await pg.wait_for_timeout(1500); await pg.click('#bHome'); await pg.wait_for_timeout(300)
        bp=await dl(lambda: pg.click('#homeB >> text=Spara alla objekt i en fil')); bk=json.load(open(bp)); print('backup objekt',len(bk['objects']))
        await pg.set_input_files('#fBak',bp); await pg.wait_for_timeout(800); print(await pg.inner_text('#toast'))
        # PDF-inläsning: granskning och kablar
        await pg.set_input_files('#fSet',glob.glob('tests/private/*.pdf')[0])
        await pg.wait_for_selector('#homeB >> text=PDF:en har',timeout=30000); await pg.click('#homeB >> text=Skapa objekt av bladen')
        for i in range(80):
            await pg.wait_for_timeout(500)
            if not await pg.is_visible('#home.open'): break
        print((await pg.inner_text('#toast'))[:230])
        print('cables',await E("JSON.stringify(window.__bl.P().plans.concat([window.__bl.P()]).map(q=>(q.cables||[]).map(c=>c.pts.length)))"))
        await pg.click('#ctx >> text=Granska inläsningen'); await pg.wait_for_timeout(500); await pg.screenshot(path='tests/out/e2.png')
        n0=await pg.inner_text('#ctx'); await pg.click('#pbody >> text=Stämmer, nästa'); await pg.wait_for_timeout(400); print(n0.strip().split('\n')[-1],'->',(await pg.inner_text('#ctx')).strip().split('\n')[-1])
        # Word
        await pg.set_input_files('#fIntyg',glob.glob('tests/private/*.docx')[0]); await pg.wait_for_timeout(2000)
        wp=await dl(lambda: pg.set_input_files('#fIntyg2',glob.glob('tests/private/*.docx')[0])); print('docx',wp,os.path.getsize(wp))
        await E("document.querySelector('[data-tab=proj]').click()")
        print('dxf',os.path.getsize(await dl(lambda: pg.click('#pbody >> text=DXF för bladet'))))
        await b.close()
asyncio.run(main())
