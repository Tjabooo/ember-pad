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
    const call = {ok:true, people, voice:{name:'Lounge',server:'Friends',id:'1'}};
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
    await page.goto('http://deck.invalid/');
    await wait('.fader');
    assert.equal(await page.locator('.pv').nth(2).innerText(),'0%');
    await page.evaluate(()=>document.fonts.ready);
    await shot('mixer');
    for (const [selector, action] of [['#mute','dmute'],['#share','dstream'],['#cam','camera'],['#deaf','deafen'],
      ['#vpn','vpn'],['#save','clip'],['[data-act="lilin"]','lilin'],['[data-act="t3"]','t3'],['.cut','dlmute']]) {
      await tap(selector);
      await page.waitForTimeout(35);
      assert.equal(actions.at(-1)?.id,action);
    }
    await tap('.fader');
    await page.waitForTimeout(80);
    assert.equal(actions.at(-1).id,'dvol'); assert.equal(actions.at(-1).arg.id,'1');
    assert.ok(Math.abs(actions.at(-1).arg.vol-100)<=1);
    // Drag through a state refresh and release at the top. No live desktop requests.
    await page.locator('.fader').first().evaluate(async el => {
      const r=el.getBoundingClientRect();
      function finger(type, y) {
        const e = new Event(type, {bubbles:true, cancelable:true});
        Object.defineProperty(e, 'changedTouches', {value:[{clientX:r.left+12,clientY:y}]});
        el.dispatchEvent(e);
      }
      finger('touchstart',r.bottom);
      await new Promise(resolve=>setTimeout(resolve,1100));
      if (!el.isConnected) throw new Error('Refresh replaced held fader');
      finger('touchmove',r.top+20);
      finger('touchend',r.top);
    });
    await page.waitForTimeout(100);
    assert.deepEqual(actions.at(-1),{id:'dvol',arg:{id:'1',vol:200}});
    await tap('.who'); await wait('#pmenu.show'); await tap('[data-act="pm-close"]');
    await tap('#balance'); await page.waitForTimeout(50);
    assert.deepEqual(actions.at(-1),{id:'balance',arg:0});
    people.push({id:'5',name:'A very long name to test clipping',volume:200});
    await tap('[data-act="next-page"]'); await wait('.fader[data-user="5"]');
    people.length = 0; call.voice = null; state.discord.voice = false; state.discord.streaming = false;
    await wait('.fader[data-bus="game"]');
    await shot('solo');
    await tap('[data-tab="apps"]'); await wait('.app-row');
    await shot('apps');
    await tap('.app-row .btn'); await page.waitForTimeout(50);
    assert.deepEqual(actions.at(-1),{id:'app-audio',arg:{app:'discord',mute:true}});
    await tap('.sl[data-app="vivaldi"]'); await page.waitForTimeout(80);
    assert.deepEqual(actions.at(-1),{id:'app-audio',arg:{app:'vivaldi',pct:50}});
    state.palette={name:'Light',colors:{bg:'#eeeeee'}};
    await page.waitForFunction(()=>getComputedStyle(document.body).backgroundColor==='rgb(238, 238, 238)');
    for (const id of ['discord','game','clips','deck','system','stream','control']) {
      await tap('[data-tab="'+id+'"]'); await wait('main#'+id);
    }
    for (const [width,height] of [[1024,680],[768,1024]]) {
      await page.setViewportSize({width,height});
      assert.deepEqual(await page.evaluate(()=>Array.from(document.querySelectorAll('.key,.pad,.cut,.tab,.balance,.app-head')).filter(e => {
        const r=e.getBoundingClientRect();return r.width && (r.left<0 || r.right>innerWidth+1 || r.bottom>innerHeight+1 || r.height<44 || e.scrollWidth>e.clientWidth+1);
      }).map(e=>e.className)),[]);
    }
    assert.deepEqual(errors,[]);
    console.log(engine, 'OK: touch, paging, solo, app controls, PATTERN, navigation, tablet sizes');
  } finally { await browser.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
