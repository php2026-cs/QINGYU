(() => {
  const $ = id => document.getElementById(id);
  const toast = text => window.dispatchEvent(new CustomEvent('qingyu:notice', {detail:text}));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // A manual pause always takes precedence over auto-resume after recording or review.
  const audio = $('bgm-audio'), toggle = $('bgm-toggle'), volume = $('volume');
  const review = $('audio-playback'), settings = $('volume-toggle'), panel = $('volume-panel');
  let wanted = false, recording = false;
  function syncMusic() {
    const busy = recording || !review.paused;
    toggle.setAttribute('aria-pressed', wanted);
    toggle.title = wanted ? '暂停潮汐' : '播放潮汐';
    toggle.setAttribute('aria-label', toggle.title);
    toggle.classList.toggle('playing', wanted && !busy);
    $('music-state').textContent = wanted ? busy ? '自动暂停' : '播放中' : '已暂停';
    if (!wanted || busy) { audio.pause(); return; }
    audio.play().catch(error => {
      if (error.name === 'AbortError') return;
      wanted = false;
      syncMusic();
      toast('音乐暂时无法播放，请稍后再试。');
    });
  }
  toggle.onclick = () => { wanted = !wanted; syncMusic(); };
  window.addEventListener('qingyu:voice-start', () => { recording = true; review.pause(); syncMusic(); });
  window.addEventListener('qingyu:voice-end', () => { recording = false; syncMusic(); });
  review.addEventListener('play', syncMusic);
  review.addEventListener('pause', syncMusic);
  volume.oninput = () => {
    audio.volume = Number(volume.value) / 100;
    panel.querySelector('output').value = `${volume.value}%`;
  };
  volume.oninput();
  function setPanel(open) {
    panel.hidden = !open;
    settings.setAttribute('aria-expanded', open);
  }
  settings.onclick = () => setPanel(panel.hidden);
  document.addEventListener('click', e => { if (!e.target.closest('.player')) setPanel(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden) { setPanel(false); settings.focus(); }
  });

  const light = document.querySelector('.beacon');
  light.onclick = () => {
    const on = light.getAttribute('aria-pressed') !== 'true';
    light.setAttribute('aria-pressed', on);
    light.title = on ? '熄灭灯塔' : '点亮灯塔';
    light.setAttribute('aria-label', light.title);
    if (on) toast('灯亮了。愿你今天也有一处小小的港湾。');
  };
  const shimmer = document.querySelector('.shimmers');
  for (let i = 0; i < 13; i++) {
    const star = document.createElement('span');
    star.style.cssText = `left:${48 + i * 2.3}%;top:${64 + (i * 11) % 34}%;animation-delay:-${i * .57}s`;
    shimmer.append(star);
  }

  const pad = value => String(value).padStart(2,'0');
  const keyFor = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const today = () => keyFor(new Date());
  const prettyDate = date => date.toLocaleDateString('zh-CN', {month:'long',day:'numeric',weekday:'long'});
  const moods = ['开心','愉快','平静','低落','烦躁'];
  const entry = $('entry'), calendar = $('calendar'), note = $('mood-note');
  let selected, day, month, fromCalendar;
  const storageKey = date => `qingyu.bay.weather.v1.${date}`;
  function getEntry(date) {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey(date)));
      if (data && Number.isInteger(data.mood) && moods[data.mood] && typeof data.note === 'string') return data;
    } catch { /* Private browsing may disable storage. Saving displays an explicit error. */ }
    return null;
  }
  function select(index, container) {
    [...container.children].forEach((btn,i) => btn.setAttribute('aria-pressed', i === index));
  }
  function showToday() {
    const date = new Date(), saved = getEntry(today());
    $('date').textContent = prettyDate(date).replace('星期', '  星期');
    $('date').dateTime = today();
    const hour = date.getHours();
    $('greeting').textContent = `${hour < 6 ? '夜深了' : hour < 12 ? '上午好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好'}，欢迎来到晴屿`;
    $('record-label').textContent = saved ? '更新心情' : '记录心情';
    select(saved?.mood, $('weather'));
  }
  for (const container of [$('weather'),$('entry-weather')]) {
    moods.forEach((name,i) => {
      const btn = document.createElement('button');
      btn.className = 'mood';
      btn.innerHTML = `<img src="./public/mood${i}.svg?v=sun1" alt="">${name}`;
      btn.onclick = () => {
        if (container === $('weather')) openEntry(today(),i);
        else {
          selected = i;
          select(i,container);
          $('entry-error').textContent = '';
        }
      };
      container.append(btn);
    });
  }
  showToday();
  const refresh = () => {
    showToday();
    if (calendar.open) drawMonth();
  };
  window.addEventListener('storage', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  setInterval(() => { if ($('date').dateTime !== today()) refresh(); }, 60000);

  function openEntry(date, mood) {
    day = date;
    fromCalendar = calendar.open;
    const saved = getEntry(day);
    selected = mood ?? saved?.mood;
    note.value = saved?.note || '';
    $('entry-date').textContent = prettyDate(new Date(`${day}T12:00:00`));
    $('entry-title').textContent = saved ? '编辑心情' : '记录心情';
    $('remove-mood').hidden = !saved;
    $('remove-mood').textContent = '删除记录';
    $('entry-error').textContent = '';
    select(selected,$('entry-weather'));
    if (fromCalendar) calendar.close();
    entry.showModal();
  }
  function cancelRemoval() { $('remove-mood').textContent = '删除记录'; }
  note.addEventListener('input', cancelRemoval);
  $('entry-weather').addEventListener('click', cancelRemoval);
  entry.addEventListener('close', () => {
    note.value = '';
    if (fromCalendar && !calendar.open) {
      drawMonth();
      calendar.showModal();
    }
    fromCalendar = false;
  });
  function saveEntry(remove) {
    if (!remove && selected == null) {
      $('entry-error').textContent = '请先选择一种心情。';
      $('entry-weather').firstElementChild.focus();
      return;
    }
    try {
      if (remove) localStorage.removeItem(storageKey(day));
      else localStorage.setItem(storageKey(day), JSON.stringify({mood:selected,note:note.value.trim()}));
    } catch {
      $('entry-error').textContent = '无法访问浏览器存储，操作未完成。请检查浏览器设置。';
      return;
    }
    if (!fromCalendar) toast(remove ? '已删除这条记录' : '已记入心情日历，随时可以回来看看。');
    entry.close();
    showToday();
  }
  $('save-mood').onclick = () => saveEntry(false);
  $('remove-mood').onclick = e => {
    if (e.currentTarget.textContent === '确认删除') saveEntry(true);
    else e.currentTarget.textContent = '确认删除';
  };
  function drawMonth() {
    const year = month.getFullYear(), m = month.getMonth();
    $('month').textContent = `${year} 年 ${m+1} 月`;
    $('later').disabled = keyFor(new Date(year,m+1,1)) > today();
    const days = $('month-days');
    days.replaceChildren();
    for (const label of '一二三四五六日') {
      const cell = document.createElement('span');
      cell.textContent = label;
      days.append(cell);
    }
    let count = 0;
    const end = new Date(year,m+1,0).getDate();
    for (let d = 1; d <= end; d++) {
      const date = keyFor(new Date(year,m,d)), item = getEntry(date);
      const btn = document.createElement('button');
      if (d === 1) btn.style.gridColumnStart = (month.getDay()+6)%7 + 1;
      if (date === today()) btn.setAttribute('aria-current','date');
      btn.disabled = date > today();
      btn.setAttribute('aria-label',date + (item ? ' '+ moods[item.mood] : ''));
      btn.textContent = d;
      if (item) {
        count++;
        const img = new Image();
        img.src = `./public/mood${item.mood}.svg?v=sun1`;
        img.alt = moods[item.mood];
        btn.append(img);
      }
      btn.onclick = () => openEntry(date);
      days.append(btn);
    }
    $('summary').textContent = count ? `这个月，你记录了 ${count} 天心情。` : '这个月还没有记录。';
  }
  $('earlier').onclick = () => { month.setMonth(month.getMonth()-1); drawMonth(); };
  $('later').onclick = () => { month.setMonth(month.getMonth()+1); drawMonth(); };

  // Use elapsed time, so background tab throttling doesn't change the cadence.
  const startBtn = $('start-time'), breathing = $('breathing');
  let elapsed = 0, started, frame;
  function drawBreath() {
    const seconds = elapsed/1000, step = seconds%10;
    const remaining = Math.ceil(60-seconds);
    $('remaining').textContent = remaining === 60 ? '01:00' : '00:'+pad(remaining);
    const phase = !remaining ? '练习完成' : !frame ? elapsed ? '已暂停' : '准备好了吗' : step < 4 ? '轻轻吸气' : '慢慢呼气';
    if (phase !== $('phase').textContent) $('phase').textContent = phase;
    const progress = step < 4 ? step/4 : (10-step)/6;
    $('orb').style.transform = `scale(${reduced.matches ? .8 : .78 - .22*Math.cos(Math.PI*progress)})`;
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    startBtn.textContent = elapsed >= 60000 ? '再来一次' : elapsed ? '继续练习' : '开始练习';
    drawBreath();
  }
  function tick() {
    elapsed = Math.min(60000,performance.now()-started);
    if (elapsed >= 60000) return pause();
    drawBreath();
    frame = requestAnimationFrame(tick);
  }
  startBtn.onclick = () => {
    if (frame) return pause();
    if (elapsed >= 60000) elapsed = 0;
    started = performance.now()-elapsed;
    startBtn.textContent = '暂停';
    frame = requestAnimationFrame(tick);
  };
  $('reset-time').onclick = () => { elapsed = 0; pause(); };
  breathing.addEventListener('close', () => $('reset-time').click());
  document.addEventListener('visibilitychange', () => { if (document.hidden && frame) pause(); });

  const field = $('bubble-field');
  function refill() {
    field.replaceChildren();
    const total = 16;
    let popped = 0;
    $('bubble-status').textContent = '还有 16 个泡泡';
    for (let i = 0; i < total; i++) {
      const btn = document.createElement('button');
      btn.className = 'bubble';
      btn.setAttribute('aria-label',`戳破泡泡 ${i+1}`);
      btn.style.cssText = `left:${12+i%4*25+Math.random()*5-2}%;top:${12+Math.floor(i/4)*25+Math.random()*5-2}%;--size:${14+Math.random()*6}%;--h:${Math.random()*98+289};animation-delay:-${Math.random()*4}s`;
      let drag, moved;
      btn.onpointerdown = e => {
        if (!e.isPrimary || e.button !== 0) return;
        moved = false;
        drag = {x:e.clientX,y:e.clientY,left:btn.offsetLeft,top:btn.offsetTop};
        btn.setPointerCapture(e.pointerId);
      };
      function move(x,y) {
        const limit = (v,max) => Math.max(11,Math.min(89,v/max*100))+'%';
        btn.style.left = limit(x,field.clientWidth);
        btn.style.top = limit(y,field.clientHeight);
      }
      btn.onpointermove = e => {
        if (!drag || !btn.hasPointerCapture(e.pointerId)) return;
        const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
        if (Math.hypot(dx,dy)>5) moved = true;
        if (moved) move(drag.left+dx,drag.top+dy);
      };
      btn.onlostpointercapture = () => { drag = null; };
      btn.onkeydown = e => {
        const shift = {ArrowRight:[12,0],ArrowLeft:[-12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];
        if (shift) { e.preventDefault(); move(btn.offsetLeft+shift[0],btn.offsetTop+shift[1]); }
      };
      btn.onclick = e => {
        if (moved && e.detail) return;
        popped++;
        btn.disabled = true;
        btn.classList.add('popped');
        setTimeout(() => btn.remove(),340);
        if (popped === total) $('refresh-foam').focus();
        else if (e.detail === 0) field.querySelector(':enabled').focus({preventScroll:true});
        $('bubble-status').textContent = popped === total ? '全部戳破啦！' : `还有 ${total-popped} 个泡泡`;
      };
      field.append(btn);
    }
  }
  $('refresh-foam').onclick = refill;
  document.querySelectorAll('[data-open]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.open;
      if (document.body.dataset.page === 'interview') window.qingyuMedia?.stop();
      if ($('lounge').open) $('lounge').close();
      if (id === 'entry') return openEntry(today());
      if (id === 'calendar') {
        month = new Date();
        month.setDate(1);
        drawMonth();
      }
      if (id === 'seafoam') refill();
      $(id).showModal();
    };
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    dialog.onclick = event => {
      if (event.target !== dialog) return;
      const b = dialog.getBoundingClientRect();
      if (event.clientX < b.left || event.clientY < b.top || event.clientX > b.right || event.clientY > b.bottom) dialog.close();
    };
  });
  window.addEventListener('hashchange', () => {
    fromCalendar = false;
    document.querySelector('dialog[open]')?.close();
  });
})();
