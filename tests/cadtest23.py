import asyncio,base64
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        cx=await b.new_context(viewport={'width':1280,'height':800})
        pg=await cx.new_page(); pg.on('pageerror',lambda e:print('PAGEERR',e))
        await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(1500)
        E=pg.evaluate
        # flera: riktig musdragning (ruta) över övre vänstra delen
        await pg.click('[data-tool=multi]')
        await pg.mouse.move(150,230); await pg.mouse.down(); await pg.mouse.move(400,380,steps=5); await pg.mouse.move(560,520,steps=5); await pg.mouse.up(); await pg.wait_for_timeout(200)
        print('markerade',await E("window.__bl.msel().length"), await pg.inner_text('#ctx'))
        await pg.screenshot(path='tests/out/m1.png')
        before=await E("JSON.stringify(window.__bl.P().devices.filter(d=>window.__bl.msel().indexOf(d.id)>=0).map(d=>[d.id,+d.x.toFixed(2),+d.y.toFixed(2)]))")
        print(before)
        # dra en markerad: hitta skärmposition via första markerade
        pos=await E("(function(){var d=window.__bl.P().devices.filter(d=>window.__bl.msel().indexOf(d.id)>=0)[0];var r=document.getElementById('cv').getBoundingClientRect();var v=window.__bl.view?window.__bl.view():null;return v?[r.left+d.x*v.s+v.tx,r.top+d.y*v.s+v.ty]:null})()")
        print('pos',pos)
        if pos:
            await pg.mouse.move(pos[0],pos[1]); await pg.mouse.down(); await pg.mouse.move(pos[0]+40,pos[1]+20,steps=5); await pg.mouse.up(); await pg.wait_for_timeout(200)
            print(await E("JSON.stringify(window.__bl.P().devices.filter(d=>window.__bl.msel().indexOf(d.id)>=0).map(d=>[d.id,+d.x.toFixed(2),+d.y.toFixed(2)]))"))
        await pg.click('#ctx >> text=Rada vågrätt'); print(await pg.inner_text('#toast'))
        await pg.click('#ctx >> text=Jämna avstånd'); print(await pg.inner_text('#toast'))
        n0=await E("window.__bl.P().devices.length")
        await pg.click('#ctx >> text=Kopiera'); print(await pg.inner_text('#toast'), n0, await E("window.__bl.P().devices.length"), await E("JSON.stringify(window.__bl.P().devices.slice(-3).map(d=>d.type+' '+d.loop+'.'+d.addr))"))
        await pg.click('#ctx >> text=Ta bort'); print(await pg.inner_text('#toast'), await E("window.__bl.P().devices.length"))
        for i in range(4): await pg.click('#bUndo')
        print('efter ångra',await E("window.__bl.P().devices.length"))
        # styrmatris, revidering, material
        print(await E("JSON.stringify(window.__bl.styrSet())"))
        await E("(function(){var S=window.__bl.styrSet();S.push({id:'x',n:'Ventilation stoppar',secs:[2,3],r:'MANUELLT'});window.__bl.styrFill();})()")
        print(await E("JSON.stringify(window.__bl.P().func.rows)"))
        await E("window.__bl.P().revs=[{nr:'A',date:'2026-11-02',by:'NK',txt:'Ny detektor i skrum'},{nr:'B',date:'2026-12-01',by:'NK',txt:'Sektion 4 utökad'}]")
        print(await E("JSON.stringify(window.__bl.matList())"))
        for kind,nm in (('cover','m2'),('func','m3')):
            url=await E("window.__bl.sheet('%s',110,false,1).toDataURL('image/jpeg',0.85)"%kind)
            open('tests/out/%s.jpg'%nm,'wb').write(base64.b64decode(url.split(',')[1]))
        await pg.select_option('#sheetSel','func'); await pg.wait_for_timeout(400); await pg.screenshot(path='tests/out/m4.png')
        await b.close()
asyncio.run(main())
