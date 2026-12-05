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
        print('toast',await pg.inner_text('#toast'))
        print(await E("JSON.stringify(window.__bl.LTN())")); print(await E("(function(){var P=window.__bl.P();return JSON.stringify({name:P.name,client:P.client,ort:P.ort,anl:P.anl,by:P.by,date:P.date,rev:P.rev,func:P.func.rows.length+'/'+P.func.over.length,order:P.order.length})})()"))
        order=json.loads(await E("JSON.stringify(window.__bl.P().order)"))
        for i,pid in enumerate(order):
            await E("window.__bl.showSheet('plan','%s')"%pid); await pg.wait_for_timeout(600)
            print(i,await E("(function(){var P=window.__bl.P(),t={};P.devices.forEach(d=>t[d.type]=(t[d.type]||0)+1);return JSON.stringify({sheet:P.sheet,kind:P.kind,scale:P.scaleN,areas:P.areas.length,n:P.devices.length,types:t})})()"))
            url=await E("window.__bl.sheet('plan',200,false,%d).toDataURL('image/jpeg',0.9)"%(i+1)); open('tests/out/x%d.jpg'%i,'wb').write(base64.b64decode(url.split(',')[1]))
        for kind in ('cover','func'):
            url=await E("window.__bl.sheet('%s',110,false,1).toDataURL('image/jpeg',0.9)"%kind); open('tests/out/x_%s.jpg'%kind,'wb').write(base64.b64decode(url.split(',')[1]))
        await b.close()
asyncio.run(main())
