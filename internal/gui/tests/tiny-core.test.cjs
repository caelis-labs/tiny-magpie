const assert = require('node:assert/strict');
const {test} = require('node:test');
const { pageFor } = require('./fixtures/browser.cjs');
const {fixture} = require('./fixtures/caller-keys.cjs');

for (const engine of ['chromium', 'webkit']) {
 for (const width of [440,360]) {
  test(`${engine} ${width}: tray retains available allowances and readable timing`,async t=>{
   const page=await pageFor(t, engine, {viewport:{width,height:800},reducedMotion:'reduce'});
   let available=false;
   const base=fixture('zh','light',[],{web:false,usageTiming:{decode_ms:1000,decode_out:592,timed:1,ttft_ms:164}});
   await page.route('**/*',route=>new URL(route.request().url()).pathname==='/api/usage/quotas'
    ?route.fulfill({json:available?[{provider:'codex',name:'ChatGPT fixture',user:'fixture@example.test',windows:[{name:'5 hours',used:28,resetsAt:new Date(Date.now()+3600000).toISOString()}]}]:[]})
    :base(route));
   await page.goto('http://magpie.test/?mode=panel');
   await page.waitForFunction(()=>Array.isArray(quotas));
   const quotaTab=page.locator('#ptabs [data-ptab=usage]');
   assert.equal(await quotaTab.isVisible(),false,'upstream hides allowances only while no card is available');
   assert.equal(await page.locator('body').getAttribute('data-ptab'),'agents','empty allowances must fall back to Agents');
   await page.locator('#agents').waitFor({state:'visible'});
   available=true;
   await page.evaluate(()=>loadQuotas());
   await quotaTab.waitFor({state:'visible'});await quotaTab.click();
   await page.locator('#panelQuota .pq-card').first().waitFor({state:'visible'});
   assert.equal(await page.locator('#ptabs [data-ptab=agents]').isVisible(),true);
   assert.ok((await page.locator('#panelQuota').textContent()).includes('ChatGPT fixture'));
   const agentsTab=page.locator('#ptabs [data-ptab=agents]');
   await agentsTab.click();
   assert.equal(await agentsTab.getAttribute('aria-selected'),'true');
   await page.locator('#agents').waitFor({state:'visible'});
   assert.equal(await page.locator('#panelQuota').isVisible(),false);
   await page.reload();
   await page.waitForFunction(()=>Array.isArray(quotas));
   assert.equal(await agentsTab.getAttribute('aria-selected'),'true','remembered Agents tab must survive reload');
   await page.locator('#agents').waitFor({state:'visible'});
   await page.locator('#ptabs [data-ptab=stats]').click();
   await page.waitForFunction(()=>document.querySelector('#panelUsage .pu-tot')?.textContent.includes('592'));
   assert.equal(await page.locator('.pu-tot .blk').count(),6);
   assert.ok(await page.locator('.pu-tot .v').evaluateAll(xs=>xs.every(e=>e.scrollWidth<=e.clientWidth+1)),'tray totals must not overflow their cards');
  });
 }
 for (const locale of ['en','zh','zh-TW','ja','de']) for (const width of (locale === 'en' ? [1100,440] : [440])) {
  test(`${engine} ${locale} ${width}: explicit classification and retrieval APIs`, async t=>{
   const page=await pageFor(t, engine, {viewport:{width,height:820},reducedMotion:'reduce'});
   page.setDefaultTimeout(10000);
   await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{value:'MacIntel'}));
   const errors=[],writes=[];page.on('pageerror',e=>errors.push(e.message));
   const base=fixture(locale,'light',writes,{web:false});
   await page.route('**/*',async route=>{
    if(new URL(route.request().url()).pathname==='/api/providers')return route.fulfill({json:{presets:[],excluded:[],plugins:[],providers:[
     {id:'typesafe',name:'TypeSafe Jev',icon:'generic',key:{set:true},ready:true,decide:'http://fixture/v1',models:[{id:'jev-latest',name:'Jev',on:true}],agents:[]},
     {id:'relay',name:'Relay',icon:'generic',key:{set:true},ready:true,chat:'http://fixture/v1',models:[{id:'chat',name:'Chat',on:true}],retrievals:[{id:'vector',name:'Vector',kind:'embedding'},{id:'rank',name:'Rank',kind:'rerank'}],agents:[]}
    ],gateway:{running:true,mine:true,url:'http://127.0.0.1:3999',calls:[],groups:[]}}});
    return base(route);
   });
   await page.goto('http://magpie.test/?view=gateway&lang=curl');
   if (await page.locator('#foldConnect').getAttribute('aria-expanded') === 'false') await page.locator('#foldConnect').click();
   await page.locator('#connect').waitFor({state:'visible'});
   for (const [name,path,id] of [['System One','systemone','typesafe/jev-latest'],['Embedding','embeddings','relay/vector'],['Rerank','rerank','relay/rank']]) {
    await page.locator('#connect .opt').filter({hasText:new RegExp('^'+name+'$')}).click();
    await page.waitForFunction(({path,id})=>document.querySelector('#connect').textContent.includes('/v1/'+path)&&document.querySelector('#connect').textContent.includes(id),{path,id});
    assert.ok(await page.locator('#connect .hint').allTextContents().then(xs=>xs.some(x=>x.includes('/v1/'+path))), 'endpoint hint must match selected API');
   }
   assert.ok(await page.locator('#view-gateway').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'gateway overflows horizontally');
   await page.locator('#nav [data-view=plugins]').click();
   await page.locator('#view-plugins').waitFor({state:'visible'});
   assert.equal(await page.getByText('Built-in',{exact:true}).count(),0);
   await page.locator('#nav [data-view=routing]').click();
   await page.locator('.rt-gsec').waitFor({state:'visible'});
   const groupTop=await page.locator('.rt-gsec').boundingBox();
   assert.ok(groupTop.y<350,'groups must be reachable before the live diagram');
   await page.locator('.rt-gnew').click();
   const advanced=page.locator('.tiny-group-advanced');
   assert.equal(await advanced.getAttribute('open'),null);
   assert.equal(await advanced.locator('.inner').isVisible(),false);
   await advanced.locator('summary').click();
   await advanced.locator('.inner').waitFor({state:'visible'});
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
  });
 }
 for (const theme of ['light','dark']) {
  test(`${engine} ${theme}: tray bird stays small at 150 percent`,async t=>{
   const page=await pageFor(t, engine, {viewport:{width:440,height:720},reducedMotion:'reduce'});
   await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{value:'MacIntel'}));
   await page.route('**/*',fixture('zh',theme,[],{web:false}));
   await page.goto('http://magpie.test/?mode=panel');
   await page.locator('.brand .logo svg').waitFor({state:'visible'});
   await page.evaluate(()=>document.documentElement.style.zoom='1.5');
   const bird=await page.locator('.brand .logo svg').boundingBox();
   assert.ok(bird.width<=28&&bird.height<=28,JSON.stringify(bird));
   const header=await page.locator('.top').boundingBox();
   assert.ok(bird.y>=header.y&&bird.y+bird.height<=header.y+header.height+1,'bird escapes titlebar');
  });
 }
}

for (const engine of ['chromium', 'webkit']) {
  test(`${engine}: caption buttons belong only to the Windows desktop window`, async t => {
    const page = await pageFor(t, engine, {viewport: {width: 800, height: 720}});
    let web = false;
    await page.addInitScript(() => Object.defineProperty(navigator, 'platform', {value: new URLSearchParams(location.search).get('platform')}));
    const desktop = fixture('zh', 'light', [], {web: false});
    const browserPage = fixture('zh', 'light', [], {web: true});
    await page.route('**/*', route => (web ? browserPage : desktop)(route));
    for (const [platform, mode, browser, visible] of [
      ['MacIntel', 'panel', false, false],
      ['Win32', 'panel', false, false],
      ['Win32', 'window', true, false],
      ['Win32', 'window', false, true],
    ]) {
      web = browser;
      await page.goto('http://magpie.test/?mode=' + mode + '&platform=' + platform);
      const caption = page.locator('#wincap');
      assert.equal(await caption.isVisible(), visible, platform + ' ' + mode + ' web=' + web);
      if (visible) {
        const bounds = await caption.boundingBox();
        assert.equal(bounds.y, 0);
        assert.equal(bounds.x + bounds.width, 800);
        assert.equal(await caption.locator('button:visible').count(), 3);
      }
    }
  });
}

for (const engine of ['chromium', 'webkit']) {
  test(`${engine}: a saved provider opens in the reduced editor`, async t => {
    const page = await pageFor(t, engine, {viewport: {width: 920, height: 800}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', fixture('en', 'light', [], {web: true}));
    await page.goto('http://magpie.test/?view=providers&edit=relay');
    await page.locator('#modal .editor').waitFor({timeout: 6000});
    assert.deepEqual(errors, []);
  });

  test(`${engine}: previewing a pasted routing group waits for an explicit import`, async t => {
    const page = await pageFor(t, engine, {viewport: {width: 920, height: 800}});
    page.setDefaultTimeout(6000);
    const base = fixture('en', 'light', [], {web: true});
    const actions = [];
    const text = JSON.stringify({magpie: 'routing-group', version: 1, group: {id: 'portable', name: 'Portable', members: ['source/m']}});
    await page.route('**/*', route => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/api/groups/preview' || path === '/api/groups/import') {
        const body = route.request().postDataJSON();
        actions.push({path, text: body.text});
        return route.fulfill({json: path.endsWith('/preview')
          ? {text: body.text, plan: {name: 'Portable', members: [{shared: 'source/m', here: 'relay/m', same: ['relay/m']}]}}
          : {groups: [], models: [], imported: {id: 'portable', name: 'Portable'}}});
      }
      return base(route);
    });
    await page.goto('http://magpie.test/?view=routing');
    await page.locator('.rt-gimportbtn').click();
    await page.locator('.rt-gimport-text').fill(text);
    await page.locator('.rt-gimport-go').click();
    await page.locator('.rt-gimp-m[data-shared="source/m"]').waitFor();
    assert.deepEqual(actions, [{path: '/api/groups/preview', text}]);
    await page.locator('.rt-gimport-go').click();
    await page.locator('.rt-gimport-done').waitFor();
    assert.deepEqual(actions, [{path: '/api/groups/preview', text}, {path: '/api/groups/import', text}]);
  });
}

test('chromium: a settings refresh keeps the Passkey remove button and its result', async t => {
  const page = await pageFor(t, 'chromium', {viewport: {width: 500, height: 850}});
  page.setDefaultTimeout(6000);
  const base = fixture('en', 'light', [], {web: true});
  const saved = {id: 'fixture-id', name: 'Fixture', added: new Date().toISOString()};
  let keys = [saved], delay = false;
  let gotRead, resume;
  const reading = new Promise(resolve => { gotRead = resolve; });
  const wait = new Promise(resolve => { resume = resolve; });
  await page.route('**/*', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/passkeys') {
      const passkeys = keys;
      if (delay) { gotRead(); await wait; }
      return route.fulfill({json: {passkeys}});
    }
    if (path === '/api/passkeys/remove') {
      assert.equal(route.request().postDataJSON().id, saved.id);
      keys = [];
      return route.fulfill({json: {passkeys: keys}});
    }
    return base(route);
  });
  try {
    await page.goto('http://localhost/?view=settings');
    await page.locator('#setTab-network').click();
    const remove = page.locator('.passkey-remove');
    await remove.waitFor();
    delay = true;
    assert.equal(await remove.evaluate(button => { window.renderPasskeys(); return button.isConnected; }), true);
    await reading;
    await remove.click();
    await remove.waitFor({state: 'detached'});
    const reply = page.waitForResponse(r => new URL(r.url()).pathname === '/api/passkeys');
    resume();
    await (await reply).finished();
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    assert.equal(await remove.count(), 0);
  } finally { resume(); }
});

for (const engine of ['chromium', 'webkit']) {
  test(`${engine}: tray highlight stays behind the selected label on the first layout frame`, async t => {
    const page = await pageFor(t, engine, {viewport: {width: 360, height: 480}, deviceScaleFactor: 2});
    const base = fixture('zh', 'light', [], {web: false});
    let release;
    const quotasReady = new Promise(resolve => { release = resolve; });
    await page.route('**/*', async route => {
      if (new URL(route.request().url()).pathname !== '/api/usage/quotas') return base(route);
      await quotasReady;
      return route.fulfill({json: []});
    });
    try {
      await page.goto('http://magpie.test/?mode=panel');
      await page.locator('#ptabs [data-ptab=usage][aria-selected=true]').waitFor();
      await page.evaluate(() => {
        const tabs = document.querySelector('#ptabs');
        function geometry() {
          const active = tabs.querySelector('button.on');
          const background = tabs.querySelector('.thumb') || active;
          const card = background.getBoundingClientRect();
          const label = active.querySelector('span').getBoundingClientRect();
          const count = active.querySelector('em');
          const right = count?.textContent ? count.getBoundingClientRect().right : label.right;
          return {offset: (card.left + card.right - label.left - right) / 2, fill: getComputedStyle(background).backgroundColor};
        }
        const observer = new MutationObserver(() => {
          if (tabs.querySelector('[data-ptab=agents]').getAttribute('aria-selected') !== 'true') return;
          observer.disconnect();
          window.firstTrayFallback = geometry();
        });
        observer.observe(tabs, {attributes: true, subtree: true});
        window.trayGeometry = geometry;
      });
      release();
      await page.waitForFunction(() => window.firstTrayFallback, null, {timeout: 6000});
      const boxes = await page.evaluate(() => {
        const results = [window.firstTrayFallback];
        document.querySelector('#ptabs [data-ptab=stats]').click();
        results.push(window.trayGeometry());
        document.querySelector('#ptabN').textContent = '14';
        document.querySelector('#ptabs [data-ptab=agents]').click();
        results.push(window.trayGeometry());
        return results;
      });
      for (const box of boxes) {
        assert.ok(Math.abs(box.offset) <= 1, 'highlight center is ' + box.offset + ' CSS px from selected text');
        assert.notEqual(box.fill, 'rgba(0, 0, 0, 0)');
      }
    } finally { release(); }
  });
}
