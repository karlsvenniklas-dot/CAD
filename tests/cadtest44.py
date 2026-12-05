import asyncio,glob,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await (await b.new_context(viewport={'width':1400,'height':900})).new_page(); pg.on('pageerror',lambda e:print('PAGEERR',e))
        await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(1500)
        E=pg.evaluate
        await pg.click('#bHome'); await pg.set_input_files('#fSet',glob.glob('tests/private/*.pdf')[0])
        await pg.wait_for_selector('#homeB >> text=PDF:en har',timeout=30000)
        await pg.click('#homeB >> text=Skapa objekt av bladen')
        for i in range(80):
            await pg.wait_for_timeout(500)
            if not await pg.is_visible('#home.open'): break
        order=json.loads(await E("JSON.stringify(window.__bl.P().order)"))
        await E("window.__bl.showSheet('plan','%s')"%order[2]); await pg.wait_for_timeout(900)
        # välj en symbol, ta bort den ur tolkningen så att den bara finns i underlaget? underlaget är rensat från tolkade symboler, så klipp en bit vägg i stället
        d=json.loads(await E("(function(){var P=window.__bl.P(),v=window.__bl.view(),d=P.devices[10];return JSON.stringify({x:d.x*v.s+v.tx,y:d.y*v.s+v.ty,s:v.s,n:P.devices.length,a:P.areas.length})})()"))
        r=await pg.eval_on_selector('#cv','e=>{var r=e.getBoundingClientRect();return [r.left,r.top]}')
        X=r[0]+d['x'];Y=r[1]+d['y']
        await pg.click('#tools >> text=Klipp'); 
        await pg.mouse.click(X-40,Y-40); await pg.mouse.move(X+10,Y+10); await pg.wait_for_timeout(200); await pg.mouse.click(X+45,Y+45); await pg.wait_for_timeout(500)
        print('toast',(await pg.inner_text('#toast'))[:60])
        c=json.loads(await E("JSON.stringify((window.__bl.P().clips||[]).map(q=>({x:q.x,y:q.y,w:q.w,h:q.h,cut:!!q.cut,len:q.src.length})))")); print('clips',c)
        print('sel',await E("JSON.stringify(window.__bl.sel())"))
        await pg.screenshot(path='/tmp/k1.png')
        # dra urklippet
        await pg.mouse.move(X+30,Y+32); await pg.mouse.down(); await pg.mouse.move(X+60,Y+50,steps=5); await pg.mouse.move(X+150,Y+92,steps=5); await pg.mouse.up(); await pg.wait_for_timeout(300)
        c2=json.loads(await E("JSON.stringify((window.__bl.P().clips||[]).map(q=>({x:q.x,y:q.y})))")); print('flyttad', round((c2[0]['x']-c[0]['x'])*d['s']), round((c2[0]['y']-c[0]['y'])*d['s']))
        await pg.screenshot(path='/tmp/k2.png')
        # utskrift innehåller urklippet
        print('sheet', await E("(function(){try{var c=window.__bl.sheet('plan',60);return c.width+'x'+c.height}catch(e){return 'ERR '+e.message}})()"))
        # panel
        print('panel', (await pg.inner_text('#panelB'))[:200].replace('\n',' | ') if await pg.query_selector('#panelB') else 'ingen panel-id')
        # ångra två gånger -> inget urklipp
        await E("window.__bl.undo&&window.__bl.undo()")
        # flera: markera allt och dra
        await pg.click('#tools >> text=Flera'); await pg.click('text=Markera allt'); await pg.wait_for_timeout(300)
        print('msel', await E("window.__bl.msel().length"))
        b0=json.loads(await E("(function(){var P=window.__bl.P();return JSON.stringify({d:[P.devices[10].x,P.devices[10].y],a:P.areas[0].pts[0],k:[P.clips[0].x,P.clips[0].y],t:(P.texts||[]).length,sp:P.secPos})})()"))
        await pg.mouse.move(X,Y); await pg.mouse.down(); await pg.mouse.move(X-30,Y-20,steps=4); await pg.mouse.move(X-80,Y-40,steps=4); await pg.mouse.up(); await pg.wait_for_timeout(300)
        b1=json.loads(await E("(function(){var P=window.__bl.P();return JSON.stringify({d:[P.devices[10].x,P.devices[10].y],a:P.areas[0].pts[0],k:[P.clips[0].x,P.clips[0].y],sp:P.secPos})})()"))
        f=lambda k:[round((b1[k][i]-b0[k][i])*d['s']) for i in (0,1)]
        print('alla flyttade px: dev',f('d'),'yta',f('a'),'klipp',f('k'))
        ks=list((b0['sp'] or {}).keys())[:1]
        if ks: print('sektionsmarkör',[round((b1['sp'][ks[0]][i]-b0['sp'][ks[0]][i])*d['s']) for i in (0,1)])
        await pg.screenshot(path='/tmp/k3.png')
        await pg.keyboard.press('Control+z'); await pg.wait_for_timeout(300)
        b2=json.loads(await E("(function(){var P=window.__bl.P();return JSON.stringify({d:[P.devices[10].x,P.devices[10].y]})})()")); print('ångra ok', abs(b2['d'][0]-b0['d'][0])<1e-6)
        await pg.keyboard.press('Control+z'); await pg.keyboard.press('Control+z'); await pg.wait_for_timeout(300)
        print('klipp efter ångra', await E("(window.__bl.P().clips||[]).length"))
        await b.close()
asyncio.run(main())
