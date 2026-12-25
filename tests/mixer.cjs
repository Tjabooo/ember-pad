// Run with Playwright available on NODE_PATH. All requests are intercepted.
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const assert = require('node:assert/strict');
const pw = require('playwright');
const read = file => readFileSync(resolve(__dirname, '../src', file), 'utf8');
const html = read('page.html').replace('/* mixer styles */', () => read('mixer.css')).replace('/* mixer functions */', () => read('mixer.js'));
async function run() {
  const engine = process.env.ENGINE || 'chromium';
  const browser = await pw[engine].launch(engine === 'chromium' ? {
    executablePath: process.env.CHROMIUM, args: ['--mute-audio', '--disable-gpu']
  } : { env: { ...process.env, PULSE_SERVER: 'unix:/nonexistent' } });
  try {
    const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true });
    const errors = [], actions = [];
    page.on('pageerror', e => { errors.push(String(e)); console.error(e.message); });
    page.setDefaultTimeout(3500);
    const state = {
      palette: process.env.PALETTE ? JSON.parse(readFileSync(process.env.PALETTE)) : { name: 'Test', colors: { bg: '#160b14' } },
      discord: { ok: true, voice: true, streaming: true, screen: 'DP-3' },
      vpn: { state: 'connected', city: 'Stockholm' }, clip: { replay: true }, scenes:['game','chatting'],
      vols: { game: {pct:95}, comms:{pct:80}, media:{pct:50}, fx:{pct:0, muted:true} }
    };
    const people = ['Alex','Robin','Sam','Jules'].map((name,i)=>({name,id:String(i+1),volume:[85,120,0,100][i],speaking:i===0}));
    const call = {ok:true, maxVolume:400, people, voice:{name:'Lounge',server:'Friends',id:'1'}};
    const apps = ['Discord','Lilin','T3 Code','Vivaldi','Spotify','Terminal','Game'].map((name,i) =>
      ({name, id:name.toLowerCase().replace(/ /g,''), count:[1,1,0,3,1,0,1][i], playing:i===0 || i===3, pct:[85,95,null,73,30,null,100][i], muted:i===4}));
    await page.route('**/*', route => {
      const url = new URL(route.request().url()).pathname;
      if (url === '/') return route.fulfill({ contentType: 'text/html', body: html });
      if (url.startsWith('/font/') && process.env.FONT_DIR) return route.fulfill({path:resolve(process.env.FONT_DIR, 'JetBrainsMonoNerdFont-'+(url.includes('bold')?'Bold':'Regular')+'.ttf')});
      if (url === '/api/act') { actions.push(route.request().postDataJSON()); return route.fulfill({json:{ok:true}}); }
      const result = {'/api/state':{...state,now:Date.now()},'/api/people':call,'/api/apps':{apps},'/api/discord':{ok:true, people:[],guilds:[]},'/api/deck':[],'/api/clips':[]}[url];
      return result ? route.fulfill({json:result}) : route.abort();
    });
    const tap = selector => page.locator(selector).first().tap();
    const shot = async name => {
      if (process.env.SHOTS) await page.screenshot({path:resolve(process.env.SHOTS,engine+'-'+name+'.png')});
    };
    const wait = selector => page.waitForSelector(selector);
    // WebKit on iOS 9 can resolve percentage heights in stretched columns
    // to zero. Exercise that failure mode as well as today's layout engine.
    async function checkBoard(legacy = false) {
      const collisions = await page.evaluate(legacy => {
        const get = selector => document.querySelector(selector);
        const box = el => el.getBoundingClientRect();
        const errors = [];
        const temporary = [];
        const board = get('main:not(.hide)');
        if (legacy) {
          for (const rule of get('#styles').sheet.cssRules) {
            if (!rule.style?.height?.endsWith('%')) continue;
            for (const el of board.querySelectorAll(rule.selectorText)) {
              if (!el.parentElement.matches('.col')) continue;
              temporary.push([el,el.style.height]);
              el.style.height='0px';
            }
          }
        }
        const rows = (parent, children) => {
          let previous = box(parent).top;
          for (const el of children) {
            const r = box(el);
            const min = el.matches('.cap,.pv') ? 20 : 44;
            if (r.height < min || r.top < previous-1 || r.bottom > box(parent).bottom+1)
              errors.push([el.id || el.className, Math.round(r.top), Math.round(r.height)]);
            previous = r.bottom;
          }
        };
        for (const parent of board.querySelectorAll('.keys,.console,.strip'))
          rows(parent, parent.children);
        for (const el of document.querySelectorAll('.pad,.key,#vpn,.strip-head,.balance,.cut')) {
          if (!box(el).width) continue;
          for (const c of el.children) {
            const r = box(c);
            if (r.width && (r.top < box(el).top-1 || r.bottom > box(el).bottom+1))
              errors.push([el.id || el.className,'clipped',c.id || c.tagName]);
          }
        }
        for (const el of board.querySelectorAll('.strip')) {
          const handle = box(el.querySelector('.handle'));
          if (handle.top < box(el.querySelector('.pv')).bottom || handle.bottom+4 > box(el.querySelector('.cut')).top)
            errors.push('handle overlaps controls');
        }
        for (const [el,height] of temporary) el.style.height=height;
        return errors;
      }, legacy);
      assert.deepEqual(collisions, [], 'Overlapping or collapsed rows '+JSON.stringify(collisions));
    }
    await page.addInitScript(() => Object.defineProperty(navigator,'standalone',{value:true}));
    await page.goto('http://deck.invalid/');
    await wait('.fader');
    assert.equal(await page.locator('.pv').nth(2).innerText(),'0%');
    await page.evaluate(()=>document.fonts.ready);
    await checkBoard(true);
    await checkBoard();
    await shot('mixer');
    for (const [selector, action] of [['#mute','dmute'],['#share','dstream'],['#cam','camera'],['#deaf','deafen'],
      ['#vpn','vpn'],['#save','clip'],['[data-act="lilin"]','lilin'],['[data-act="t3"]','t3'],['.cut','dlmute']]) {
      await tap(selector);
      await page.waitForTimeout(35);
      assert.equal(actions.at(-1)?.id,action);
    }
    // Mute follows the desktop mic, with Discord open, deafened or closed.
    const discord = state.discord;
    for (const [mic, extra, lit, text] of [[false,{},false,'MIC ON'],[true,{},true,'MUTED'],[false,{mute:true},true,'IN DISCORD'],
      [false,{mute:true,deaf:true},false,'MIC ON'],[true,{ok:false},true,'MUTED'],[null,{ok:false},false,'NO MIC']]) {
      state.mic = {muted:mic}; state.discord = {...discord,...extra};
      await page.waitForFunction(([lit,text]) => { const el=document.querySelector('#mute');
        return el.lastChild.textContent===text && el.classList.contains('active')===lit; }, [lit,text]);
      assert.equal(await page.locator('#mute.unavailable').count(), mic===null ? 1 : 0);
    }
    state.mic = {muted:false}; state.discord = discord;
    await page.waitForFunction(() => document.querySelector('#mute').lastChild.textContent==='MIC ON');
    await tap('.fader');
    await page.waitForTimeout(80);
    assert.equal(actions.at(-1).id,'dvol'); assert.equal(actions.at(-1).arg.id,'1');
    assert.ok(Math.abs(actions.at(-1).arg.vol-200)<=2);
    // Drag through a state refresh and release at the top. No live desktop requests.
    const dragToTop = (selector, delay) => page.locator(selector).first().evaluate(async (el,delay) => {
      const r=el.getBoundingClientRect();
      function finger(type, y) {
        const e = new Event(type, {bubbles:true, cancelable:true});
        Object.defineProperty(e, 'changedTouches', {value:[{clientX:r.left+12,clientY:y}]});
        el.dispatchEvent(e);
      }
      finger('touchstart',r.bottom);
      await new Promise(resolve=>setTimeout(resolve,delay));
      if (!el.isConnected) throw new Error('Refresh replaced held fader');
      finger('touchmove',r.top+20);
      finger('touchend',r.top);
    }, delay);
    await dragToTop('.fader',1100);
    await page.waitForTimeout(100);
    assert.deepEqual(actions.at(-1),{id:'dvol',arg:{id:'1',vol:400}});
    await tap('.who'); await wait('#pmenu.show'); await tap('[data-act="pm-close"]');
    await tap('#balance'); await page.waitForTimeout(50);
    assert.deepEqual(actions.at(-1),{id:'balance',arg:0});
    people.push({id:'5',name:'A very long name to test clipping',volume:200});
    await tap('[data-act="next-page"]'); await wait('.fader[data-user="5"]');
    // A watched screen share has its own fader, separate from the same person's voice.
    call.streams = [{id:'2',name:'Robin',volume:106,localMute:false}];
    // Streams sit on the first page, so the last person moves along on this one.
    await wait('.fader[data-user="4"]');
    assert.equal(await page.locator('#page-num').innerText(),'2/2');
    await tap('[data-act="next-page"]');
    await page.waitForFunction(()=>document.querySelector('#strips .fader').hasAttribute('data-stream'));
    assert.equal(await page.locator('#strips .pv').first().innerText(),'106%');
    await checkBoard(true);
    await shot('watching');
    await tap('#strips .cut'); await page.waitForTimeout(50);
    assert.deepEqual(actions.at(-1),{id:'dslmute',arg:'2'});
    await dragToTop('.fader[data-stream="2"]',1100); await page.waitForTimeout(100);
    assert.deepEqual(actions.at(-1),{id:'dsvol',arg:{id:'2',vol:400}});
    assert.equal(await page.locator('.fader[data-user="2"]').locator('xpath=..').locator('.pv').innerText(),'120%');
    call.streams = [];
    await page.waitForFunction(()=>!document.querySelector('[data-stream]'));
    people.length = 0; call.voice = null; state.discord.voice = false; state.discord.streaming = false;
    await wait('.fader[data-bus="game"]');
    await checkBoard(true);
    await shot('solo');
    await tap('[data-tab="apps"]'); await wait('.fader[data-app="discord"]');
    await checkBoard(true);
    await shot('apps');
    assert.equal(await page.locator('#app-list .strip').count(),6);
    assert.equal(await page.locator('#app-list .pv').nth(2).innerText(),'—');
    assert.equal(await page.locator('#app-page-num').innerText(),'1/2');
    await tap('#app-list .cut'); await page.waitForTimeout(50);
    assert.deepEqual(actions.at(-1),{id:'app-audio',arg:{app:'discord',mute:true}});
    await tap('#app-list .cut.muted'); await page.waitForTimeout(50);
    assert.deepEqual(actions.at(-1),{id:'app-audio',arg:{app:'spotify',mute:false}});
    await tap('.fader[data-app="vivaldi"]'); await page.waitForTimeout(80);
    assert.deepEqual(actions.at(-1),{id:'app-audio',arg:{app:'vivaldi',pct:50}});
    await dragToTop('.fader[data-app="t3code"]',1600);
    await page.waitForTimeout(80);
    assert.deepEqual(actions.at(-1),{id:'app-audio',arg:{app:'t3code',pct:100}});
    for (const [width,height] of [[1024,640],[768,1024],[1024,768]]) {
      await page.setViewportSize({width,height});
      await checkBoard(true);
      assert.deepEqual(await page.locator('#app-list .strip').evaluateAll(strips => strips.filter(el =>
        el.scrollWidth > el.clientWidth+1 || el.getBoundingClientRect().right > innerWidth
      ).map(el => el.innerText)),[]);
    }
    await tap('[data-act="next-apps"]'); await wait('.fader[data-app="game"]');
    await tap('[data-act="prev-apps"]'); await wait('.fader[data-app="discord"]');
    await tap('[data-act="next-apps"]');
    apps.pop();
    await wait('.fader[data-app="discord"]');
    assert.equal(await page.locator('#app-pages').isVisible(),false);
    apps.length = 0;
    await wait('#app-list .empty');
    state.palette={name:'Light',colors:{bg:'#eeeeee'}};
    await page.waitForFunction(()=>getComputedStyle(document.body).backgroundColor==='rgb(238, 238, 238)');
    for (const id of ['discord','game','clips','deck','system','stream','control']) {
      await tap('[data-tab="'+id+'"]'); await wait('main#'+id);
      assert.deepEqual(await page.evaluate(() => {
        const bad = [];
        for (const el of document.querySelectorAll('header > *, .logo, main:not(.hide) > .col:not(.scroll) > *')) {
          const r = el.getBoundingClientRect(), parent = el.parentElement.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          if (r.top < Math.max(20,parent.top)-1 || r.bottom > parent.bottom+1 ||
              (el.matches('.btn,.btnrow,.hold') && r.height < 44)) bad.push(el.id || el.className);
        }
        return bad;
      }), [], id);
    }
    for (const [width,height] of [[1024,748],[1024,704],[1024,680],[1024,640],[768,1024]]) {
      await page.setViewportSize({width,height});
      await checkBoard(true);
      assert.deepEqual(await page.evaluate(()=>Array.from(document.querySelectorAll('.key,.pad,.cut,.tab,.balance')).filter(e => {
        const r=e.getBoundingClientRect();return r.width && (r.left<0 || r.right>innerWidth+1 || r.bottom>innerHeight+1 || r.height<44 || e.scrollWidth>e.clientWidth+1);
      }).map(e=>e.className)),[]);
    }
    assert.deepEqual(errors,[]);
    console.log(engine, 'OK: touch, paging, solo, app controls, PATTERN, navigation, tablet sizes');
  } finally { await browser.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
