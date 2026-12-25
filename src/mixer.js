  // Original stroke icons use currentColor to follow PATTERN, including on iOS 9.
  var strokes = {
    terminal: 'M4 5l7 7-7 7 M13 19h8',
    spotify: 'M3 7q10-3.5 18 1 M4 12q9-3 16 1 M5 17q8-2.5 14 1',
    browser: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M3 12h18 M12 3q-8 9 0 18 8-9 0-18',
    apps: 'M4 3h16q1 0 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1z M3 9h18 M8 13v4m4-5v6m4-5v4',
    mix: 'M5 3v6m0 5v7 M12 3v10m0 5v3 M19 3v3m0 5v10 M2.5 11.5h5m2 4h5m2-7h5',
    game: 'M8 6h8c3 0 4 2 5 6l1 5q0 5-4 2l-3-3H9l-3 3q-4 3-4-2l1-5q1-6 5-6 M6 11h4m-2-2v4 M15 12h.2m2-2h.2',
    clip: 'M2.5 9h19v10a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z M2.5 9l-1-4L20 1.5l1 4z M7 4l3 3.5 M14 3l3 3',
    grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    reset: 'M3 11a9 9 0 1 1 2 7 M3 4v7h7',
    music: 'M9 17V5l11-2v12 M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0 M20 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
    wave: 'M3 10v4m4.5-8v12M12 3v18m4.5-14v10M21 10v4',
    mic: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3 M9 22h6',
    head: 'M3 16v-4a9 9 0 0 1 18 0v4 M3 15q0-2 2-2h2q1 0 1 1v6q0 1-1 1H5q-2 0-2-2z M21 15q0-2-2-2h-2q-1 0-1 1v6q0 1 1 1h2q2 0 2-2z',
    cam: 'M4 5h10q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2z M16 10l5.5-3.5v11L16 14',
    share: 'M8 17H4q-2 0-2-2V5q0-2 2-2h16q2 0 2 2v10q0 2-2 2h-4 M12 19V8 M8 12l4-4 4 4 M7 22h10',
    vpn: 'M12 2C10 4 6 5 3.8 5.3v6C4 17 7 20 12 22c5-2 8-5 8.2-10.7v-6C18 5 14 4 12 2z M8.7 12l2.4 2.4 4.5-5',
    sound: 'M3 9h4l5-4v14l-5-4H3z M16 8.5a5 5 0 0 1 0 7 M19 5a9.5 9.5 0 0 1 0 14'
  };
  var marks = {
    lilin: '<path transform="scale(.0234375)" d="M168 176H292V788H168Z M128 176H332V206H128Z M291 758H418L488 648V788H291Z M488 176H518V788H488Z M488 176H632L848 852H704Z M818 176H848V852H818Z M788 176H878V206H788Z M458 176H498V206H458Z M128 836h300v52H128z M452 836h52v52h-52z"/>',
    t3: '<path d="M1 5H13V8H9V20H5.4V8H1Z M14 5H23V8L19 11Q23 11 23 15C23 20 17 21 13 19L13 16Q20 18 19.5 15Q19.5 13 15 13V11L18.5 8H14Z"/>',
    discord: '<path fill-rule="evenodd" d="M5 4Q8 3 9 3L10 5Q12 4.5 14 5L15 3Q18 3.5 19 4Q23 10 23 17Q21 19 17 20L15.5 17.6Q17.5 17 18 16L17 15.5Q12 18.5 7 15.5L6 16Q7 17 8.5 17.6L7 20Q3 19 1 17Q1 10 5 4Z M6 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M14 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0"/>',
    more: '<circle cx="4" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="20" cy="12" r="2"/>'
  };
  function icon(name) {
    var path = strokes[name] || '';
    if (name === 'silent') path = 'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6';
    return '<svg class="symbol" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
      (marks[name] || '<path stroke="currentColor" fill="none" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" d="' + path + '"/>') + '</svg>';
  }
  var icons = document.querySelectorAll('[data-icon]');
  for (var ii = 0; ii < icons.length; ii++) icons[ii].innerHTML = icon(icons[ii].getAttribute('data-icon'));

  // Keep the original stylesheet as a template. Safari 9.0 can't resolve CSS variables.
  var template = $('styles').textContent, lastPalette = '';
  var ember = {
    bg: '#120d0a', panel: '#1b1410', raised: '#231a14', line: '#3a2c22', fg: '#d8cbbf',
    subtext: '#b2a397', dim: '#7a675a', faint: '#4a3a30', accent: '#ff8c1a', accent2: '#f5a524',
    alert: '#e5484d', ok: '#a3d977', info: '#8fb3d9', soft: '#ffc27a', deep: '#ff4d1f',
    on_accent: '#120d0a', shadow: '#0c0907'
  };
  function applyPalette(p) {
    var c = (p && p.colors) || {}, signature = JSON.stringify(c);
    var name = (p && p.name) || 'Ember';
    if ($('palette').lastChild.textContent !== name) $('palette').lastChild.textContent = name;
    if (signature === lastPalette) return;
    lastPalette = signature;
    $('styles').textContent = template.replace(/var\(--([a-z0-9_]+)\)/g, function (_, key) {
      return /^#[0-9a-f]{6}$/i.test(c[key]) ? c[key] : ember[key];
    });
  }
  applyPalette(null);

  function pad(id, active, status, disabled) {
    var el = $(id);
    el.className = 'pad col grow' + (active ? ' active' : '') + (disabled ? ' unavailable' : '') + (press && press.el === el ? ' down' : '');
    el.lastChild.textContent = status;
  }
  function renderControl() {
    var d = S.discord || {}, v = S.vpn || {}, clip = S.clip || {}, off = !d.ok, noCall = off || !d.voice;
    var why = off ? 'OFFLINE' : 'NO CALL', saved = clip.saved_at && snow() - clip.saved_at < 2500;
    $('signal').className = off ? 'offline' : '';
    pad('share', d.streaming, noCall ? why : (d.streaming ? (d.screen || 'SCREEN') + ' / LIVE' : 'OFF'), noCall);
    pad('cam', d.video, noCall ? why : (d.video ? 'ON' : 'OFF'), noCall);
    // The desktop mic, plus Discord's own mute (deafening sets that one too).
    var mic = S.mic ? S.mic.muted : null, noMic = typeof mic !== 'boolean', dmute = !off && d.mute && !d.deaf;
    pad('mute', mic || dmute, mic ? 'MUTED' : dmute ? 'IN DISCORD' : noMic ? 'NO MIC' : 'MIC ON', noMic && off);
    pad('deaf', d.deaf, off ? why : (d.deaf ? 'DEAFENED' : 'SOUND ON'), off);
    $('vpn').className = 'flex ' + (v.blocked ? 'blocked' : (v.state || ''));
    $('vpn-state').textContent = v.blocked ? 'BLOCKED' : v.state === 'connected' ? 'ON' : v.state === 'disconnected' ? 'OFF' : '…';
    $('city').textContent = v.competitive ? 'Competitive' : v.city || v.state || 'Unavailable';
    $('save').className = 'key grow' + (saved ? ' saved' : !clip.replay ? ' unavailable' : '');
    $('save').lastChild.textContent = saved ? 'Saving…' : clip.replay ? 'Save clip' : 'Replay off';
    if (!sliding) paintBalance(Date.now() < mixUntil ? pendingMix : (S.mix || 0));
    renderCall();
  }

  var pageIndex = 0, lastChannel = '', mixUntil = 0, pendingMix = 0, busVol = {};
  var tickPath = '';
  for (var ti = 0; ti <= 20; ti++) {
    var len = ti % 5 === 0 ? 12 : 6;
    tickPath += 'M19 ' + ti * 5 + 'h-' + len + 'M43 ' + ti * 5 + 'h' + len;
  }
  function paintBalance(value) {
    var pct = (value + 100) / 2 + '%';
    $('balance').querySelector('.fl').style.width = pct;
    $('balance').querySelector('.kn').style.left = pct;
  }
  // Discord's own maximum for people and streams (400% with VolumeBooster at 2x).
  function callMax() { return P && P.maxVolume || 200; }
  function paintStrip(strip, value) {
    var slider = strip.querySelector('.fader'), max = slider.hasAttribute('data-user') || slider.hasAttribute('data-stream') ? callMax() : 100;
    // Silent windows have no measured volume yet. Show the default position
    // with an unset readout until the user chooses a level or playback starts.
    var pct = value === null && slider.hasAttribute('data-app') ? 100 : Math.max(0, Math.min(100, value * 100 / max));
    strip.querySelector('.level').style.height = pct + '%';
    strip.querySelector('.handle').style.top = (100 - pct) + '%';
    strip.querySelector('.pv').textContent = value === null ? '—' : value + '%';
  }
  function appMark(app) {
    var icons = { t3code: 't3', lilin: 'lilin', discord: 'discord', spotify: 'spotify',
      vivaldi: 'browser', firefox: 'browser', chromium: 'browser', terminal: 'terminal',
      alacritty: 'terminal', kitty: 'terminal', foot: 'terminal', cs2: 'game' };
    return Object.prototype.hasOwnProperty.call(icons, app.id) ? icon(icons[app.id]) : esc(initials(app.name));
  }
  function stripHTML(item, kind) {
    var id = esc(item.id), person = kind === 'user';
    var top = person ? avatar(item) : '<div class="bus-icon">' + (kind === 'app' ? appMark(item) : icon(item.icon)) + '</div>';
    var action = person ? 'dlmute' : kind === 'stream' ? 'dslmute' : kind === 'app' ? 'app-audio' : 'vol';
    return '<div class="strip col grow"><div class="who"' + (person ? ' data-person="' + id + '"' : '') + '>' + top +
      '<div class="who-name">' + esc(item.name) + '</div>' + (kind === 'app' ? '<div class="app-state"></div>' : '') +
      '</div><div class="pv"></div><div class="grow fader" data-sl="vertical" data-' + kind + '="' + id + '">' +
      '<svg class="ticks" viewBox="0 0 62 100" preserveAspectRatio="none"><path fill="none" stroke="currentColor" stroke-width=".65" d="' + tickPath + '"/></svg>' +
      '<div class="rail"><div class="level"></div></div><div class="handle"></div></div>' +
      '<div class="cut" data-act="' + action + '"></div></div>';
  }
  function renderStrips(cols, visible, kind) {
    // Update levels and mute state without replacing a fader or reloading avatars.
    var key = JSON.stringify([kind, visible.map(function (p) { return [p.id, p.name, p.avatar, p.kind]; })]);
    if (sig[cols.id] !== key) {
      cols.innerHTML = visible.map(function (p) { return stripHTML(p, p.kind || kind); }).join('');
      sig[cols.id] = key;
    }
    var isApp = kind === 'app', levels = isApp ? appVol : kind === 'bus' ? busVol : pmVol;
    for (var i = 0; i < visible.length; i++) {
      var u = visible[i], strip = cols.children[i], av = strip.querySelector('.av'), cut = strip.querySelector('.cut');
      var pending = levels[u.kind === 'stream' ? 'stream:' + u.id : u.id], muted = isApp ? u.muted : u.localMute;
      var value = isApp ? u.pct : u.volume;
      paintStrip(strip, pending && Date.now() - pending.at < 1800 ? pending.vol : value);
      if (av) av.className = 'av' + (u.speaking ? ' speak' : '');
      if (isApp) {
        strip.className = 'strip col grow' + (muted ? ' muted' : '');
        strip.querySelector('.bus-icon').className = 'bus-icon' + (u.playing && !muted ? ' playing' : '');
        var status = u.pending ? 'Preset' : u.playing ? 'Playing' : u.count ? 'Paused' : 'No audio yet';
        if (muted) status = u.pending ? 'Mute queued' : 'Muted';
        if (u.count > 1) status += ' · ' + u.count + ' streams';
        strip.querySelector('.app-state').textContent = u.mixed ? 'Partly muted' : status;
      }
      var arg = isApp ? {app:u.id, mute:!muted} : kind === 'bus' ? {bus:u.id, mute:true} : u.id;
      cut.setAttribute('data-arg', JSON.stringify(arg));
      cut.className = 'cut' + (muted ? ' muted' : '');
      cut.setAttribute('aria-label', (muted ? 'Unmute ' : 'Mute ') + u.name + (u.kind === 'stream' ? ' (screen share)' : ''));
      var sound = muted ? 'silent' : 'sound';
      if (cut._icon !== sound) { cut._icon = sound; cut.innerHTML = icon(sound); }
    }
  }
  // Screen shares you're watching come first: their sound is separate from the person's voice.
  function callStrips() {
    var streams = (P && P.streams || []).map(function (s) {
      return { kind: 'stream', id: s.id, name: s.name, icon: 'share', volume: s.volume, localMute: s.localMute };
    });
    return streams.concat(P && P.people || []);
  }
  function renderCall() {
    if (!S || TAB !== 'control' || sliding || (press && press.el && within(press.el, $('strips')))) return;
    var voice = S.discord && S.discord.voice && P && P.voice;
    var list = voice ? callStrips() : [], buses = !list.length, cols = $('strips');
    if (lastChannel !== (voice && voice.id)) { pageIndex = 0; lastChannel = voice && voice.id; }
    if (buses) {
      list = [['game','Game','game'], ['comms','Voice','head'], ['media','Media','music'], ['fx','FX','wave']].map(function (b) {
        var state = (S.vols || {})[b[0]] || {};
        return { id: b[0], name: b[1], icon: b[2], volume: state.pct == null ? null : state.pct, localMute: state.muted };
      });
    }
    var pages = Math.ceil(list.length / 4);
    pageIndex = Math.max(0, Math.min(pageIndex, pages - 1));
    $('channel').textContent = buses ? 'Desktop audio' : voice && voice.name || 'Voice call';
    $('server').textContent = pages > 1 ? '' : buses ? (voice ? 'Solo in ' + (voice.name || 'call') : 'No call') : (voice && voice.server || '');
    $('pages').style.display = pages > 1 ? 'block' : 'none';
    $('page-num').textContent = (pageIndex + 1) + '/' + pages;
    renderStrips(cols, list.slice(pageIndex * 4, pageIndex * 4 + 4), buses ? 'bus' : 'user');
  }

  // At most one request in flight per control. Always deliver the final position last.
  var changes = {};
  function sendLevel(key, id, arg) {
    if (changes[key]) { changes[key].next = arg; return; }
    var current = changes[key] = {};
    xhr('POST', '/api/act', { id: id, arg: arg }, function (v) {
      delete changes[key];
      if (current.next !== undefined) sendLevel(key, id, current.next);
      else if (!v || v.ok === false) {
        if (key === 'balance') mixUntil = 0;
        if (id === 'app-audio') delete appVol[arg.app];
        delete pmVol[key]; delete busVol[key];
        toast(v && v.err || 'The desktop did not answer');
      } else if (id === 'app-audio') setTimeout(pollApps, 100);
    });
  }

  var appVol = Object.create(null), appsBusy = false, apps = [], appPage = 0, appsPerPage = 6;
  function renderApps(message) {
    var pages = Math.ceil(apps.length / appsPerPage), playing = 0;
    for (var i = 0; i < apps.length; i++) if (apps[i].playing) playing++;
    appPage = Math.max(0, Math.min(appPage, pages - 1));
    $('app-pages').style.display = pages > 1 ? 'block' : 'none';
    $('app-page-num').textContent = (appPage + 1) + '/' + pages;
    $('app-summary').textContent = apps.length ? playing + ' playing / ' + apps.length + (apps.length === 1 ? ' app' : ' apps') : '';
    if (!apps.length) {
      setHTML('app-list', 'app-list', '<div class="empty">' + esc(message || 'No open apps or playback streams.') + '</div>');
      return;
    }
    var start = appPage * appsPerPage;
    renderStrips($('app-list'), apps.slice(start, start + appsPerPage), 'app');
  }
  function pollApps() {
    if (appsBusy || document.hidden || TAB !== 'apps' || sliding) return;
    appsBusy = true;
    xhr('GET', '/api/apps', null, function (result) {
      appsBusy = false;
      if (TAB !== 'apps' || sliding || press) return;
      apps = result && result.apps || [];
      renderApps(result ? result.err : 'Waiting for the desktop…');
    });
  }
