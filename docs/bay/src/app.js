(() => {
  const pages = [...document.querySelectorAll('.page')];
  const nav = document.querySelector('.top-nav');
  const menu = document.querySelector('.menu-toggle');
  const reflection = document.querySelector('#reflection');
  const tabs = [...document.querySelectorAll('.modality-tab')];

  const api = () => window.qingyuApi;
  const media = () => window.qingyuMedia;

  // 全局会话状态
  const state = {
    sessionId: null,
    phqScores: [],
    items: [],       // 问答队列：{type:'interview', q} 或 {type:'followup', afterQ}
    itemIndex: 0,
    activeTab: 'voice',
    questionAudio: null,
    report: null,
    geo: null,
    // 本题录音的转写状态（换题 / 重新录制时重置）
    voice: { first: true, uploadedBlob: null, task: null, seconds: 0 },
  };

  // PHQ-9 题目与选项（与后端一致）
  const PHQ9 = [
    '做事提不起兴趣或乐趣',
    '心情低落、沮丧或绝望',
    '入睡困难、睡不安稳或睡太多',
    '疲倦或没有活力',
    '胃口差或吃太多',
    '觉得自己很糟、失败或让家人失望',
    '注意力难以集中',
    '动作或说话迟缓，或烦躁不安',
    '有不如死掉或用某种方式伤害自己的念头',
  ];
  const PHQ_OPTIONS = ['完全没有', '有几天', '一半以上时间', '几乎每天'];

  let toastTimer;
  let currentTransition;
  let transitionVersion = 0;
  let renderedRoute = '';
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.page h1, #how h2').forEach(heading => { heading.tabIndex = -1; });

  function transition(update) {
    const version = ++transitionVersion;
    currentTransition?.skipTransition();
    const apply = () => { if (version === transitionVersion) update(); };
    if (!document.startViewTransition || reducedMotion()) { apply(); return Promise.resolve(); }
    try {
      const view = document.startViewTransition(apply);
      currentTransition = view;
      view.ready.catch(() => {});
      view.finished.catch(() => {}).finally(() => { if (currentTransition === view) currentTransition = null; });
      return view.updateCallbackDone.catch(() => {});
    } catch { apply(); return Promise.resolve(); }
  }

  function closeMenu() { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }

  const assessment = ['consent', 'questionnaire', 'interview', 'prep', 'progress', 'result'];
  let reportRequest = 0;
  window.addEventListener('qingyu:notice', event => toast(event.detail));

  function showPage(requested, updateHash = true, moveFocus = true) {
    if (requested === 'progress' && state.report) requested = 'result';
    if ((requested === 'result' && !state.report)
        || (requested === 'questionnaire' && !state.phqScores.length)
        || (['interview','prep','progress'].includes(requested) && !state.items.length)) {
      requested = 'consent';
      history.replaceState(null, '', '#consent');
    }
    const id = requested === 'privacy' ? 'privacy-detail' : requested === 'how' ? 'home' : requested;
    const target = document.getElementById(id);
    if (!target?.classList.contains('page')) return;
    const anchor = requested === 'how' ? document.querySelector('#how') : null;
    if (id !== 'interview') media()?.stop();
    if (id === 'interview' && !currentItem() && state.items.length) {
      reportRequest++;
      state.itemIndex = state.items.length - 1;
      loadItem();
    }
    closeMenu();
    if (id === 'support') {
      const back = document.getElementById('support-back');
      const previous = document.body.dataset.page;
      const returnTo = assessment.includes(previous) ? previous : 'home';
      back.href = '#' + returnTo;
      back.dataset.page = returnTo;
      back.textContent = returnTo === 'home' ? '← 返回首页' : returnTo === 'result' ? '← 返回评估结果' : '← 返回测评';
    }
    if (updateHash) {
      const hash = `#${requested === 'privacy-detail' ? 'privacy' : requested}`;
      if (location.hash !== hash) history.pushState({ page: id }, '', hash);
    }
    renderedRoute = location.hash;
    const update = () => {
      pages.forEach(page => {
        const active = page === target;
        page.classList.toggle('active', active);
        page.setAttribute('aria-hidden', String(!active));
      });
      document.body.dataset.page = id;
      const activeTab = assessment.includes(id) ? 'consent' : requested;
      nav.querySelectorAll('[data-page]').forEach(link => {
        if (link.dataset.page === activeTab) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    };
    const ready = target.classList.contains('active')
      ? (currentTransition?.skipTransition(), ++transitionVersion, update(), Promise.resolve())
      : transition(update);
    const routeVersion = transitionVersion;
    ready.then(() => {
      if (routeVersion !== transitionVersion || !target.classList.contains('active')) return;
      const heading = anchor?.querySelector('h2') || target.querySelector('h1');
      if (moveFocus) heading?.focus({ preventScroll: true });
      if (anchor) anchor.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth', block: 'start' });
      else window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-page], button[data-page]');
    if (link) { event.preventDefault(); showPage(link.dataset.page); }
    const switcher = event.target.closest('[data-switch-tab]');
    if (switcher) selectTab(switcher.dataset.switchTab, true);
    if (!event.target.closest('.topbar') || event.target.closest('[data-open]')) closeMenu();
  });
  const syncRoute = () => { if (location.hash !== renderedRoute) showPage(location.hash.slice(1) || 'home', false); };
  window.addEventListener('popstate', syncRoute);
  window.addEventListener('hashchange', syncRoute);
  menu.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menu.focus(); }
  });

  function toast(message) {
    const element = document.querySelector('#toast');
    element.textContent = message; element.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => element.classList.remove('show'), 3600);
  }

  function setStatus(text) {
    const el = document.querySelector('#progress-status');
    if (el) el.textContent = text;
  }

  function setRecordStatus(text) {
    const el = document.querySelector('#record-status');
    if (el) el.textContent = text;
  }

  function selectTab(key, moveFocus = false) {
    const tab = tabs.find(t => t.dataset.tab === key);
    if (!tab) return;
    if (key === 'write' && state.activeTab === 'voice') media()?.stopVoice();
    state.activeTab = key;
    tabs.forEach(item => {
      const selected = item === tab;
      item.classList.toggle('selected', selected);
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
    });
    document.querySelectorAll('.tab-panel').forEach(panel => {
      const selected = panel.id === `panel-${key}`;
      panel.hidden = !selected; panel.classList.toggle('active', selected);
    });
    if (moveFocus) tab.focus({ preventScroll: true });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab.dataset.tab));
    tab.addEventListener('keydown', event => {
      const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : undefined;
      if (next !== undefined) { event.preventDefault(); selectTab(tabs[next].dataset.tab, true); }
    });
  });

  function updateCharCount() {
    document.querySelector('#char-count').textContent = `${reflection.value.length} / 800`;
  }
  reflection.addEventListener('input', updateCharCount);

  // ============ 1. 阅读说明 → 本页填写问卷，提交时才连接测评服务 ============
  const continueConsent = document.querySelector('#continue-consent');
  continueConsent.addEventListener('click', () => {
    const agree = document.querySelector('#agree');
    if (!agree.checked) {
      document.querySelector('#consent-error').textContent = '请先勾选已了解说明，再决定是否继续。';
      agree.focus();
      return;
    }
    document.querySelector('#consent-error').textContent = '';
    if (!state.phqScores.length || state.report) {
      clearAll();
      agree.checked = true;
      renderPHQ();
    }
    showPage('questionnaire');
  });
  document.querySelector('#agree').addEventListener('change', () => { document.querySelector('#consent-error').textContent = ''; });

  // ============ 2. 渲染 PHQ-9 问卷 ============
  const survey = document.querySelector('#questionnaire');
  const dots = document.querySelector('#phq-dots');
  const mode = document.querySelector('#phq-mode');
  const nextQuestion = document.querySelector('#phq-next');
  const prevQuestion = document.querySelector('#phq-prev');
  let currentPHQ = 0;
  function displayQuestion(index, overview=false, moveFocus=true) {
    const cards=survey.querySelectorAll('.phq-item');
    if (!cards[index]) return;
    const backwards=index<currentPHQ;
    currentPHQ=index;
    survey.classList.toggle('overview',overview);
    mode.querySelector('span').textContent=overview ? '逐题作答' : '查看全部';
    survey.querySelector('#phq-error').textContent='';
    cards.forEach((card,i)=>{
      card.hidden=!overview && i!==index;
      if (i===index && !overview) dots.children[i].setAttribute('aria-current','step');
      else dots.children[i].removeAttribute('aria-current');
    });
    survey.querySelector('.phq-pager').hidden=overview;
    prevQuestion.disabled=index===0;
    nextQuestion.textContent=index===cards.length-1 ? '核对答案 →' : '下一题 →';
    survey.querySelector('#submit-phq').hidden=!overview;
    survey.dataset.current=index;
    if (!moveFocus) return;
    if (!overview && !reducedMotion()) {
      cards[index].animate?.([
        {opacity:.1,transform:`perspective(850px) translateX(${backwards?-34:34}px) rotateY(${backwards?-10:10}deg)`},
        {opacity:1,transform:'none'}
      ],{duration:370,easing:'cubic-bezier(.2,.78,.16,1)'});
    }
    cards[index].querySelector('.phq-question').focus({preventScroll:true});
    if (overview) cards[index].scrollIntoView({block:'center',behavior:reducedMotion()?'instant':'smooth'});
    else if (window.scrollY>survey.offsetTop) survey.scrollIntoView({behavior:'instant'});
  }
  mode.onclick=()=>displayQuestion(currentPHQ,!survey.classList.contains('overview'));
  prevQuestion.onclick=()=>displayQuestion(currentPHQ-1);
  nextQuestion.onclick=()=>{
    if (state.phqScores[currentPHQ]===-1) {
      document.getElementById('phq-error').textContent='请选择与你最近两周情况最接近的一项。';
      survey.querySelector('.phq-item:not([hidden]) input').focus();
      return;
    }
    if(currentPHQ===PHQ9.length-1) {
      const missing=state.phqScores.indexOf(-1);
      displayQuestion(missing<0 ? 0 : missing,true);
    } else displayQuestion(currentPHQ+1);
  };
  function renderPHQ() {
    const list = document.querySelector('#phq-list');
    list.innerHTML = '';
    state.phqScores = new Array(9).fill(-1);
    dots.replaceChildren();
    const update = () => {
      const completed = state.phqScores.filter(score => score >= 0).length;
      document.querySelector('#phq-count').textContent = `已答 ${completed} / 9 题`;
      document.querySelector('#phq-error').textContent = '';
    };
    update();
    PHQ9.forEach((text, i) => {
      const step=document.createElement('button');
      step.textContent=i+1;
      step.setAttribute('aria-label',`第 ${i+1} 题，未答`);
      step.onclick=()=>displayQuestion(i);
      dots.append(step);
      const item = document.createElement('div');
      item.className = 'phq-item';
      const q = document.createElement('p');
      q.className = 'phq-question';
      q.id = `question-${i}`;
      q.tabIndex=-1;
      item.setAttribute('role', 'radiogroup');
      item.setAttribute('aria-labelledby', q.id);
      q.innerHTML = `<span>${String(i+1).padStart(2,'0')}</span>${text}`;
      item.appendChild(q);
      const opts = document.createElement('div');
      opts.className = 'phq-options';
      PHQ_OPTIONS.forEach((opt, val) => {
        const label = document.createElement('label');
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = `phq-${i}`;
        radio.value = String(val);
        radio.addEventListener('change', () => {
          if (document.querySelector('#phq-error').textContent) document.querySelector('#toast').classList.remove('show');
          state.phqScores[i] = val;
          currentPHQ=i;
          dots.children[i].classList.add('done');
          step.setAttribute('aria-label',`第 ${i+1} 题，已答`);
          update();
        });
        label.appendChild(radio);
        const figure=document.createElement('span');
        figure.className='frequency';
        figure.setAttribute('aria-hidden','true');
        figure.innerHTML='<i></i>'.repeat(4);
        label.append(figure,document.createTextNode(opt));
        opts.appendChild(label);
      });
      item.appendChild(opts);
      list.appendChild(item);
    });
    displayQuestion(0,false,false);
  }

  // The public preview has no backend. Do not retain questionnaire data.
  document.querySelector('#submit-phq').addEventListener('click', () => {
    clearAll();showPage('home');toast('本次预览已结束，已清除问卷选择。');
  });
  // ============ 4. 加载当前问答项 ============
  const retryQuestion = document.getElementById('retry-question');
  retryQuestion.addEventListener('click', loadItem);
  async function loadItem() {
    const item = state.items[state.itemIndex];
    if (!item) { enterReport(); return; }
    const dimEl = document.querySelector('#interview-dimension');
    const titleEl = document.querySelector('#interview-title');
    const prevBtn = document.querySelector('#prev-question');
    const countEl = document.querySelector('#interview-count');
    const total = state.items.length;
    const controls = document.querySelector('.interview-right');
    const prompt = document.querySelector('.interview-question');
    prompt.dataset.stage=item.type;
    prompt.setAttribute('aria-busy','true');
    prompt.dataset.question=state.itemIndex;
    const answerLabel=document.getElementById('submit-answer');
    const action=item.type==='summary'?'准备访谈 →':state.itemIndex===total-1?'生成报告 →':'提交本题 →';
    answerLabel.dataset.action=action;
    controls.inert = true;
    retryQuestion.hidden = true;

    titleEl.textContent = '正在准备问题…';
    titleEl.setAttribute('aria-live','polite');
    document.getElementById('interview-question-text').textContent = '';
    document.getElementById('voice-hint').textContent = item.type === 'summary'
      ? '结束录音后可以回听，提交时会上传并转写。重新录制会替换上一段。'
      : '结束录音后会自动上传转写，你可以修改文字后再提交。';
    document.querySelector('.camera-live').hidden = item.type !== 'interview';
    if (item.type !== 'interview') media()?.discard('camera');
    if (interviewActive()) window.scrollTo({top:0,behavior:'instant'});
    resetAnswer();
    answerLabel.textContent=action;
    reflection.value = item.text || '';
    updateCharCount();
    prevBtn.disabled = state.itemIndex === 0;
    setProgress('一对一访谈', '5 / 7', '71%');

    try {
      if (item.type === 'summary') {
        dimEl.textContent = '自我综述';
        countEl.textContent = '先说说最近的状态';
        titleEl.textContent = '最近两周，你过得怎么样？';
        document.getElementById('interview-question-text').textContent = '可以聊聊睡眠、学习或生活里的小事。用一两分钟说出来，或直接写下来，我们会据此准备访谈问题。';
        setProgress('自我综述', '3 / 7', '43%');
      } else if (item.type === 'interview') {
        dimEl.textContent = '一对一访谈';
        countEl.textContent = `访谈 第 ${itemIndexAmong('interview')} / 12 题`;
        const res = await api().getQuestion(state.sessionId, item.q);
        if (item !== currentItem()) return;
        dimEl.textContent = `第 ${item.q} 题 · ${res.dimension}`;
        titleEl.textContent = res.question_text;
      } else {
        dimEl.textContent = '补充问题';
        countEl.textContent = `补充提问 ${itemIndexAmong('followup')} / ${total-13}`;
        const res = await api().getFollowup(state.sessionId, item.afterQ);
        if (item !== currentItem()) return;
        dimEl.textContent = `追问（第 ${item.afterQ} 题后）`;
        titleEl.textContent = res.followup_text;
      }
      controls.inert = false;
      prompt.setAttribute('aria-busy','false');
      if (!reducedMotion()) titleEl.animate?.([{opacity:.2,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'});
    } catch (e) {
      if (item !== currentItem()) return;
      prompt.setAttribute('aria-busy','false');
      controls.inert = false;
      titleEl.textContent = '问题加载失败';
      retryQuestion.hidden = false;
      toast(e.message);
    }
  }

  // 动态改访谈页的进度条（综述 3/7、访谈 5/7）
  function setProgress(label, count, width) {
    const fp = document.querySelector('#interview .flow-progress');
    if (!fp) return;
    const spans = fp.querySelectorAll('span');
    if (spans[0]) spans[0].textContent = label;
    if (spans[1]) spans[1].textContent = count;
    const bar = fp.querySelector('.progress-track i');
    if (bar) bar.style.width = width;
  }

  function itemIndexAmong(type) {
    let n = 0;
    for (let i = 0; i <= state.itemIndex; i++) {
      if (state.items[i].type === type) n += 1;
    }
    return n;
  }

  function resetAnswer() {
    reflection.value = '';
    updateCharCount();
    resetVoiceState();
    media()?.discard('voice');
    selectTab(state.activeTab);
  }

  // ---- 录音 / 转写状态 ----
  function resetVoiceState() {
    state.voice = { first: true, uploadedBlob: null, task: null, seconds: 0 };
    markTranscribing(false);
    const preview = document.querySelector('#transcript-preview');
    if (preview) preview.hidden = true;
    const text = document.querySelector('#transcript-text');
    if (text) text.textContent = '';
  }

  function currentItem() {
    return state.items[state.itemIndex];
  }

  const interviewActive = () => document.querySelector('#interview')?.classList.contains('active');

  // 两段语音的文本接起来：前一段没标点就补一个句号，避免糊在一起
  function joinSpeech(previous, next) {
    const a = (previous || '').trim();
    const b = (next || '').trim();
    if (!a) return b;
    if (!b) return a;
    return /[。！？，；、.!?,;]$/.test(a) ? a + b : `${a}。${b}`;
  }

  function showTranscriptPreview() {
    const preview = document.querySelector('#transcript-preview');
    const text = document.querySelector('#transcript-text');
    const meta = document.querySelector('#transcript-meta');
    if (!preview || !text) return;
    const value = reflection.value.trim();
    text.textContent = value.length > 140 ? `${value.slice(0, 140)}…` : value;
    if (meta) meta.textContent = state.voice.seconds ? `（本题共 ${state.voice.seconds} 秒）` : '';
    preview.hidden = !value;
  }

  // 把一段转写结果写进文字框：replace 覆盖，append 接在后面（用户手打的内容保留）
  function applyTranscript(segmentText) {
    const text = (segmentText || '').trim();
    if (!text) { showTranscriptPreview(); return; }
    if (!reflection.value.trim()) {
      reflection.value = text;
    } else {
      reflection.value = joinSpeech(reflection.value, text);
    }
    updateCharCount();
    showTranscriptPreview();
  }

  function markTranscribing(active) {
    const btn = document.querySelector('#submit-answer');
    if (!btn) return;
    btn.dataset.transcribing = active ? '1' : '';
    document.getElementById('record-btn').disabled = active;
    document.getElementById('rerecord-btn').disabled = active;
    if (active) { btn.dataset.label = btn.innerHTML; btn.innerHTML = '正在转写…'; }
    else if (btn.dataset.label) { btn.innerHTML = btn.dataset.label; btn.dataset.label = ''; }
  }

  // 上传一段录音并转写。mode：replace=覆盖本题音频（重新录制/重答），append=接在后面
  async function uploadSegment(item, blob, mode) {
    const voice = state.voice;
    markTranscribing(true);
    setRecordStatus('正在把这段录音转成文字…');
    try {
      const res = item.type === 'interview'
        ? await api().transcribe(state.sessionId, item.q, blob, mode)
        : await api().transcribeFollowup(state.sessionId, item.afterQ, blob);
      if (state.voice !== voice) return false;
      state.voice.uploadedBlob = blob;
      state.voice.first = false;
      state.voice.seconds = res.total_seconds || res.segment_seconds || 0;
      applyTranscript(res.transcript);
      const seconds = res.total_seconds ? `（本题共 ${res.total_seconds} 秒）` : '';
      setRecordStatus(`已转成文字${seconds}，可以修改、再说一段，或直接提交。`);
      return true;
    } catch (e) {
      if (state.voice !== voice) return false;
      setRecordStatus(`这段录音没能转成文字：${e.message}。可以再说一段，或切换「写下来」自己输入。`);
      return false;
    } finally {
      if (state.voice === voice) markTranscribing(false);
    }
  }

  // 录音一结束就自动转写（不等用户点提交）
  window.addEventListener('qingyu:voice-ready', event => {
    const blob = event.detail?.blob;
    if (!blob || !blob.size || !state.sessionId || !interviewActive()) return;
    const item = currentItem();
    if (!item) return;
    if (item.type === 'summary') {
      setRecordStatus('录音已完成，可以回听，提交后转写。');
      document.getElementById('record-btn').innerHTML = '<span class="record-dot" aria-hidden="true"></span>重新录音';
      return;
    }
    const mode = state.voice.first ? 'replace' : 'append';
    const voice = state.voice;
    voice.task = uploadSegment(item, blob, mode).finally(() => { voice.task = null; });
  });

  // 「重录本题」：清掉本题已转写的文字，新的一段会覆盖服务端音频
  document.querySelector('#rerecord-btn')?.addEventListener('click', () => {
    if (currentItem()?.type === 'summary') return;
    const stale = media()?.getAudioBlob();
    reflection.value = '';
    updateCharCount();
    resetVoiceState();
    state.voice.uploadedBlob = stale || null;   // 旧音频不再重复上传
    if (!stale) { /* 没有旧音频，按全新一题处理 */ }
    setRecordStatus('正在重新录制本题，这次的内容会覆盖上一次。');
  });

  // ============ 5. 提交当前回答 ============
  document.querySelector('#submit-answer').addEventListener('click', async () => {
    const item = currentItem();
    if (!item) return;
    if (!retryQuestion.hidden) { retryQuestion.focus(); return; }
    const btn = document.querySelector('#submit-answer');
    if (document.getElementById('record-btn').classList.contains('recording')) {
      toast('请先结束录音，再提交本题。');
      return;
    }
    const originalLabel = btn.dataset.label || btn.innerHTML;
    btn.disabled = true;
    try {
      await media()?.stopVoice();
      if (item !== currentItem()) return;
      // 0) 自我综述：文字 + 录音一并提交到 /summary（由后端转写），不走单元转写流程
      if (item.type === 'summary') {
        const stext = reflection.value.trim();
        const sblob = media()?.getAudioBlob();
        if (!stext && (!sblob || !sblob.size)) {
          toast('请录一段音或写点文字再提交');
          return;
        }
        btn.innerHTML = '正在提交…';
        const form = new FormData();
        form.append('text', stext);
        if (sblob && sblob.size > 0) form.append('audio', sblob, 'summary.webm');
        await api().submitSummary(state.sessionId, form);
        if (!interviewActive() || item !== currentItem()) return;
        item.text = stext;
        await enterPrep();
        return;
      }
      // 1) 先等正在进行的自动转写完成，避免同一段音频被重复上传
      if (state.voice.task) {
        btn.innerHTML = '正在转写…';
        await state.voice.task;
        if (item !== currentItem()) return;
      }
      // 2) 还有录音没转写（自动转写失败、或刚录完就点了提交）→ 现在补上，绝不静默丢音频
      const blob = media()?.getAudioBlob();
      if (blob && blob !== state.voice.uploadedBlob) {
        const ok = await uploadSegment(item, blob, state.voice.first ? 'replace' : 'append');
        if (!ok && !reflection.value.trim()) {
          toast('这段录音没能转成文字，请再说一次，或切换到「写下来」自己输入');
          return;
        }
      }

      const text = reflection.value.trim();
      if (!text) { toast('请先录音等转写完成，或切换到「写下来」用文字回答'); return; }

      btn.innerHTML = '正在提交…';
      if (item.type === 'interview') {
        // 上传视频（视觉模态，若有）：截取本题回答期间的录像，摄像头保持开启继续录下一题
        const videoBlob = await media()?.takeVideoSnapshot();
        if (videoBlob && videoBlob.size > 0) {
          try { await api().uploadVideo(state.sessionId, item.q, videoBlob); } catch (err) { toast('视频上传失败：' + err.message); }
        }
        await api().submitAnswer(state.sessionId, item.q, text);
      } else {
        await api().submitFollowupAnswer(state.sessionId, item.afterQ, text);
      }
      if (!interviewActive() || item !== currentItem()) return;
      item.text = text;
      state.itemIndex += 1;
      loadItem();
    } catch (e) {
      toast(e.message);
    } finally {
      btn.disabled = false;
      btn.innerHTML = btn.dataset.action || originalLabel;
    }
  });

  document.querySelector('#prev-question').addEventListener('click', () => {
    if (state.itemIndex > 0 && !document.getElementById('submit-answer').disabled) {
      if (document.getElementById('record-btn').classList.contains('recording') || state.voice.task) {
        toast('请先结束录音并等转写完成，再返回上一题。');
        return;
      }
      currentItem().text=reflection.value;
      state.itemIndex -= 1;
      loadItem();
    }
  });

  // ============ 自我综述 → 生成专属问卷 → 进入访谈 ============
  async function enterPrep() {
    const prepText = document.querySelector('#prep .progress-card>p');
    prepText.textContent='我们正在根据你的自述准备问题。请保持页面打开，稍等片刻。';
    document.getElementById('prep').dataset.phase='loading';
    document.getElementById('prep-title').textContent = '稍等片刻，正在准备访谈问题';
    showPage('prep');
    const statusEl = document.querySelector('#prep-status');
    const enterBtn = document.querySelector('#enter-interview');
    const backBtn = document.querySelector('#back-to-summary');
    if (enterBtn) enterBtn.hidden = true;
    if (backBtn) backBtn.hidden = true;
    if (statusEl) statusEl.textContent = '正在生成专属问题…';
    try {
      await api().prepareQuestions(state.sessionId);
      document.getElementById('prep').dataset.phase='ready';
      prepText.textContent='接下来有 12 道访谈题，之后可能会有补充提问。你可以随时在语音和文字之间切换。';
      document.getElementById('prep-title').textContent = '准备好了，开始聊聊吧';
      if (statusEl) statusEl.textContent = '访谈问题已准备好。';
      if (enterBtn) enterBtn.hidden = false;
    } catch (e) {
      document.getElementById('prep').dataset.phase='error';
      document.getElementById('prep-title').textContent='可以在访谈时逐题准备';
      prepText.textContent='也可以先回到自述，检查或补充刚才的内容。';
      if (statusEl) statusEl.textContent = '未能提前生成问题，仍可进入访谈。';
      if (enterBtn) enterBtn.hidden = false;
      if (backBtn) backBtn.hidden = false;
    }
  }

  document.querySelector('#enter-interview')?.addEventListener('click', () => {
    state.itemIndex = 1;
    showPage('interview');
    loadItem();
  });

  document.querySelector('#back-to-summary')?.addEventListener('click', () => {
    state.itemIndex = 0;
    showPage('interview');
    loadItem();                    // itemIndex 仍指向综述项
  });

  // ============ 6. 生成报告 → 结果页 ============
  function enterReport() {
    state.report = null;
    document.getElementById('progress').dataset.phase='loading';
    document.getElementById('progress-title').textContent='正在整理你的评估报告';
    showPage('progress');
    setStatus('正在分析…');
    generateReport();
  }
  async function generateReport() {
    const request = ++reportRequest;
    try {
      const res = await api().getReport(state.sessionId);
      if (request !== reportRequest) return;
      state.report = res;
      renderResult(res);
      setStatus('分析完成');
      if (location.hash === '#progress') showPage('result');
    } catch (e) {
      if (request !== reportRequest) return;
      // 失败时不再亮出「查看评估报告」——没有结果可看，点进去只会看到空页面。
      document.getElementById('progress').dataset.phase='error';
      document.getElementById('progress-title').textContent='这次报告暂时没有生成';
      setStatus('可以返回访谈，检查最后一题并重新提交。');
      toast(e.message);
    }
  }

  // 再次回答时忽略上一轮的报告。
  document.querySelector('#cancel-progress')?.addEventListener('click', () => {
    showPage('interview');
  });

  function riskIndex(phq) {
    if (phq >= 20) return 4;
    if (phq >= 15) return 3;
    if (phq >= 10) return 2;
    if (phq >= 5) return 1;
    return 0;
  }

  // ---- 报告 Markdown → HTML：只处理大模型实际会输出的几种标记 ----
  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[ch]));
  }

  function mdInline(text) {
    return escapeHtml(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  function renderReportMarkdown(raw) {
    const lines = String(raw || '').replace(/\r/g, '').split('\n');
    const html = [];
    let para = [];
    let items = [];
    let listTag = '';
    const flushPara = () => {
      if (para.length) { html.push(`<p>${mdInline(para.join(''))}</p>`); para = []; }
    };
    const flushList = () => {
      if (items.length) {
        html.push(`<${listTag}>${items.map(item => `<li>${mdInline(item)}</li>`).join('')}</${listTag}>`);
        items = [];
        listTag = '';
      }
    };
    for (const rawLine of lines) {
      const line = rawLine.trim();
      // 空行、分隔线：收束当前块
      if (!line || /^[-*_]{3,}$/.test(line)) { flushPara(); flushList(); continue; }
      // # / ## 标题
      const heading = line.match(/^(#{1,4})\s+(.+)$/);
      if (heading) {
        flushPara(); flushList();
        // 报告自带的一级标题（如「心理健康筛查解读报告」）与卡片标题重复，跳过
        if (heading[1].length === 1 && /报告/.test(heading[2])) continue;
        html.push(`<h3 class="rp-h${heading[1].length >= 3 ? ' rp-sub' : ''}">${mdInline(heading[2])}</h3>`);
        continue;
      }
      // 整行加粗 / 整行加粗加冒号：当作小标题
      const boldOnly = line.match(/^\*\*(.+?)\*\*\s*[：:]?$/);
      if (boldOnly) { flushPara(); flushList(); html.push(`<h3 class="rp-h">${mdInline(boldOnly[1])}</h3>`); continue; }
      // 有序列表 1. / 1、/ 1)
      const ordered = line.match(/^\d+[.、)]\s*(.+)$/);
      if (ordered) {
        flushPara();
        if (listTag !== 'ol') { flushList(); listTag = 'ol'; }
        items.push(ordered[1]);
        continue;
      }
      // 无序列表 - / * / •
      const bullet = line.match(/^[-*•]\s+(.+)$/);
      if (bullet) {
        flushPara();
        if (listTag !== 'ul') { flushList(); listTag = 'ul'; }
        items.push(bullet[1]);
        continue;
      }
      flushList();
      para.push(line);
    }
    flushPara(); flushList();
    return html.join('');
  }

  // ---- 三级干预：档位名称与「今天就能做」的具体小行动 ----
  const TIER_INFO = {
    1: {
      name: '保持观察，自我调适',
      careTitle: '今天，为自己留出 10 分钟',
      acts: [
        '先喝一杯温水，安静坐 5 分钟，留意身体哪里最紧。',
        '出门走一小段路，让眼睛看看远处。',
        '睡前把手机放到够不到的地方，比昨晚早睡半小时。',
        '给一个信任的人发条消息，说说今天过得怎么样。',
      ],
    },
    2: {
      name: '建议预约专业咨询',
      careTitle: '这周，为自己安排一次专业支持',
      acts: [
        '给学校心理中心发一条预约消息，只说「我想聊聊近况」也可以。',
        '把最困扰你的那件事写下来，超过三行就算完成。',
        '找一个人说说话——朋友、家人或辅导员都行。',
        '今天按时吃一顿热饭，尽量坐下来吃。',
      ],
    },
    3: {
      name: '请尽快寻求专业帮助',
      careTitle: '现在，先让身边的人知道',
      acts: [
        '现在就联系一个能陪着你的人，把此刻的感受告诉他。',
        '拨打心理援助热线 12356，把感受讲给专业的人听。',
        '如果出现伤害自己的念头，请立刻前往就近医院急诊或拨打 120。',
        '把可能用来自伤的东西交给身边的人暂时保管。',
      ],
    },
  };
  const TIER_CN = { 1: '一级', 2: '二级', 3: '三级' };
  const MODALITY_LABEL = { text: '文字内容', audio: '语音语气', vision: '面部表情' };

  function renderAttribution(attribution) {
    const box = document.querySelector('#attr-list');
    if (!box) return;
    const modality = (attribution && attribution.modality) || {};
    const keys = ['text', 'audio', 'vision'].filter(key => key in modality);
    if (!keys.length) {
      box.innerHTML = '<p class="attr-empty">本次未取到信号归因数据，报告正文仍可参考。</p>';
      return;
    }
    const maxAbs = Math.max(...keys.map(key => Math.abs(Number(modality[key]) || 0)), 0.01);
    box.innerHTML = keys.map(key => {
      const value = Number(modality[key]) || 0;
      const width = Math.max(4, Math.min(48, Math.abs(value) / maxAbs * 48));
      const positive = value >= 0;
      return '<div class="attr-row">'
        + `<span class="attr-name">${MODALITY_LABEL[key]}</span>`
        + '<div class="attr-track"><i class="attr-axis" aria-hidden="true"></i>'
        + `<i class="attr-bar ${positive ? 'pos' : 'neg'}" style="${positive ? 'left:50%' : 'right:50%'};width:${width}%"></i></div>`
        + `<span class="attr-val">${positive ? '+' : '−'}${Math.abs(value).toFixed(2)}</span>`
        + '</div>';
    }).join('');
  }

  function renderResult(res) {
    if (!res) return;
    const risk = res.risk_level || '暂未提供';
    document.querySelector('.result-banner').dataset.risk = risk;
    const riskMap = { '低': '低风险', '中': '中风险', '高': '高风险' };
    document.querySelector('#result-risk-level').textContent = riskMap[risk] || risk;
    document.querySelector('#result-risk-pill').textContent = `综合评估：${riskMap[risk] || risk}`;
    // 文案跟着等级走，不再只看 crisis，避免「高风险」旁边写「仅作筛查参考」
    const tierNo = Number(res.referral_tier);
    document.querySelector('#result-risk-title').textContent = tierNo >= 3 ? '请务必及时寻求帮助' : '这是你的评估报告';
    const report = res.report || '';
    document.querySelector('#result-report').innerHTML = renderReportMarkdown(report)
      || '<p>报告内容暂时为空，可以重新体验一次。</p>';
    document.querySelector('#result-model-tag').textContent = '多模态评估';
    // 顶部提示与等级保持一致
    const riskNoteMap = {
      '高': '检测到需要关注的信号，请优先联系专业人员',
      '中': '发现一些值得留意的信号，建议关注',
      '低': '仅作筛查参考，不构成医学诊断',
    };
    document.querySelector('#result-risk-note').textContent = riskNoteMap[risk] || riskNoteMap['低'];

    // 三级干预：档位 + 下一步建议 + 今日小行动
    const tier = [1, 2, 3].includes(Number(res.referral_tier)) ? Number(res.referral_tier) : 1;
    const info = TIER_INFO[tier];
    const pill = document.querySelector('#tier-pill');
    if (pill) { pill.textContent = TIER_CN[tier]; pill.dataset.tier = String(tier); }
    document.querySelector('#tier-name').textContent = info.name;
    document.querySelector('#referral-text').textContent = res.referral || info.name;
    document.querySelector('#care-title').textContent = info.careTitle;
    document.querySelector('#care-list').innerHTML = info.acts.map(act => `<li>${escapeHtml(act)}</li>`).join('');

    // 判断依据：模态级消融贡献
    renderAttribution(res.attribution);

    // 风险等级表高亮：点明用户所在档
    const raw = res.phq_questionnaire ?? state.phqScores.reduce((sum, score) => sum + score, 0);
    const idx = riskIndex(Number(raw));
    document.querySelector('#questionnaire-score').textContent = `${raw} / 27 分`;
    document.querySelectorAll('.risk-row').forEach((row, i) => row.classList.toggle('active', i === idx));

    // 等级被危机信号上调时（分数低但风险高），必须解释一句，否则看起来像 bug
    const levelNote = document.querySelector('#risk-level-note');
    if (levelNote) {
      const note = String(res.level_note || '').trim();
      levelNote.textContent = note;
      levelNote.hidden = !note;
    }
  }

  // ============ 附近资源推荐（猜你喜欢） ============
  const nearbyCats = document.querySelector('#nearby-cats');
  const nearbyResult = document.querySelector('#nearby-result');
  const nearbyHint = document.querySelector('#nearby-hint');

  const CAT_LABEL = {
    hospital: '附近医院',
    food: '附近小吃',
    coffee: '咖啡厅',
    spot: '附近景点',
    book: '书店',
    route: '放松路线',
  };

  // Q 版路线图：SVG 实时绘制（圆润曲线 + emoji + 小树云朵装饰）
  function routeSvg(route) {
    const pts = (route || []).slice(0, 3);
    if (!pts.length) return '';
    const W = 360, H = 220;
    const pos = [
      { x: 62, y: 148 },
      { x: 182, y: 88 },
      { x: 300, y: 140 },
    ];
    // 圆润曲线（三次贝塞尔）
    let path = '';
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pos[i], b = pos[i + 1];
      const dx = b.x - a.x;
      const c1 = { x: a.x + dx * 0.45, y: a.y - 62 };
      const c2 = { x: a.x + dx * 0.62, y: b.y - 50 };
      path += `<path d="M${a.x},${a.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${b.x},${b.y}" fill="none" stroke="#9DB89A" stroke-width="3.2" stroke-dasharray="8 7" stroke-linecap="round"/>`;
    }
    // 装饰：远山、海、道路、房子、树、云、草
    const deco = ''
      // 远处山
      + `<path d="M0,108 Q45,68 95,104 Q140,62 200,106 Q250,70 300,104 Q335,88 360,108 L360,150 L0,150 Z" fill="#DDE9D6" opacity=".75"/>`
      // 海（左下角蓝色 + 波浪）
      + `<path d="M0,184 Q32,172 64,184 Q96,196 128,184 L128,220 L0,220 Z" fill="#BFD9E8" opacity=".9"/>`
      + `<path d="M10,192 Q30,186 50,192 M70,196 Q90,190 110,196" stroke="#A8C8DC" stroke-width="2" fill="none" stroke-linecap="round"/>`
      // 道路（底部）
      + `<path d="M0,206 Q180,196 360,204" stroke="#D8CFC0" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>`
      // 房子（右下角）
      + `<g transform="translate(316,156)"><rect x="0" y="8" width="18" height="14" fill="#F3E6CE"/><path d="M-2,8 L9,0 L20,8 Z" fill="#C98A6A"/><rect x="7" y="14" width="4" height="8" fill="#B98A6A"/><rect x="3" y="11" width="4" height="4" fill="#B98A6A"/></g>`
      + `<g opacity=".95">`
      + `<g transform="translate(34,108)"><path d="M0,0 L9,-24 L18,0 Z" fill="#A8C4A0"/><rect x="6.5" y="0" width="5" height="11" rx="1.5" fill="#C9A87C"/></g>`
      + `<g transform="translate(70,140)"><path d="M0,0 L7,-18 L14,0 Z" fill="#B6CDAE"/><rect x="5" y="0" width="4" height="8" rx="1" fill="#C9A87C"/></g>`
      + `<g transform="translate(250,38)"><circle cx="0" cy="0" r="9" fill="#FFFFFF" opacity=".85"/><circle cx="11" cy="-4" r="11" fill="#FFFFFF" opacity=".85"/><circle cx="22" cy="0" r="8" fill="#FFFFFF" opacity=".85"/></g>`
      + `<path d="M48,198 q5,-12 10,0" stroke="#A8C4A0" stroke-width="2" fill="none" stroke-linecap="round"/>`
      + `<path d="M280,196 q5,-10 10,0" stroke="#A8C4A0" stroke-width="2" fill="none" stroke-linecap="round"/>`
      + `</g>`;
    // 节点：emoji + 地点名
    let nodes = '';
    pts.forEach((p, i) => {
      const c = pos[i];
      const isStart = i === 0, isEnd = i === pts.length - 1;
      const fill = isStart ? '#F2C4B0' : isEnd ? '#B6CDAE' : '#F0DCA8';
      const emoji = isStart ? '🏠' : isEnd ? '🏁' : '🌳';
      const label = isStart ? '起点' : isEnd ? '终点' : '';
      const name = escapeHtml(String(p.name || '').slice(0, 9));
      nodes += `<g>`
        + `<circle cx="${c.x}" cy="${c.y}" r="16" fill="${fill}" stroke="#fff" stroke-width="3"/>`
        + `<text x="${c.x}" y="${c.y + 5.5}" text-anchor="middle" font-size="15">${emoji}</text>`
        + `<text x="${c.x}" y="${c.y + 34}" text-anchor="middle" font-size="9.5" fill="#5F6B5A">${name}</text>`
        + (label ? `<text x="${c.x}" y="${c.y - 25}" text-anchor="middle" font-size="10" font-weight="700" fill="#7A8B7D">${label}</text>` : '')
        + `</g>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="放松路线示意图" style="display:block;border-radius:16px">`
      + `<defs><linearGradient id="rm-bg" x1="0" y1="0" x2="0" y2="1">`
      + `<stop offset="0" stop-color="#F7F3E8"/><stop offset="1" stop-color="#E6EFE0"/>`
      + `</linearGradient></defs>`
      + `<rect width="${W}" height="${H}" rx="16" fill="url(#rm-bg)"/>`
      + deco + path + nodes
      + `</svg>`;
  }

  function weatherIcon(wx) {
    if (!wx) return '🌤';
    if (wx.includes('雨')) return '🌧';
    if (wx.includes('雪')) return '🌨';
    if (wx.includes('雷')) return '⛈';
    if (wx.includes('云') || wx.includes('阴')) return '☁️';
    if (wx.includes('晴')) return '☀️';
    if (wx.includes('雾') || wx.includes('霾')) return '🌫';
    return '🌤';
  }

  function renderNearby(res) {
    if (!nearbyResult) return;
    const r = res.resources || {};
    const catLabel = CAT_LABEL[res.category] || '推荐结果';
    const cache = [];
    let html = '';
    if (res.hotline) {
      html += `<div class="nearby-hotline">心理援助热线 <a href="tel:${escapeHtml(res.hotline)}">${escapeHtml(res.hotline)}</a></div>`;
    }
    if (res.weather && res.weather.city) {
      html += `<div class="nearby-weather"><span class="nw-icon">${weatherIcon(res.weather.weather)}</span><span class="nw-main">${escapeHtml(res.weather.weather)} ${escapeHtml(res.weather.temperature)}°</span><span class="nw-advice">${escapeHtml(res.weather.advice || '')}</span></div>`;
    }
    if (res.note) html += `<p class="nearby-note">${escapeHtml(res.note)}</p>`;
    if (res.category === 'route' && Array.isArray(r.routes) && r.routes.length) {
      html += `<div class="route-grid">`;
      r.routes.forEach((route, i) => {
        const pts = route.points || [];
        const first = pts[0] || {};
        const nav = first.map_url || first.nav_url || '#';
        const names = pts.map(p => escapeHtml(String(p.name || '').slice(0, 6))).join(' → ');
        html += `<a class="route-card" href="${escapeHtml(nav)}" target="_blank" rel="noopener">`
          + `<div class="route-card-map">${routeSvg(pts)}</div>`
          + `<div class="route-card-title"><b>路线 ${i + 1}</b><span>${names}</span></div>`
          + `</a>`;
      });
      html += `</div>`;
    }
    if (Array.isArray(r.hobbies) && r.hobbies.length) {
      html += `<p class="nearby-note">你提到喜欢：${r.hobbies.map(escapeHtml).join('、')}，为你找了相关去处。</p>`;
    }
    const groups = [
      ['items', catLabel],
      ['hospitals', '附近医院'],
      ['counseling', '心理相关'],
      ['quiet', '安静去处'],
      ['spots', '附近景点'],
      ['books', '书店'],
      ['food', '美食'],
      ['hobby_spots', '爱好相关'],
    ];
    for (const [key, label] of groups) {
      const list = r[key];
      if (!Array.isArray(list) || !list.length) continue;
      html += `<div class="nearby-group"><h3>${label}</h3><ul>`;
      for (const item of list) {
        const idx = cache.length;
        cache.push(item);
        const dist = item.distance ? `（约 ${item.distance} 米）` : '';
        const rating = item.rating ? `<span class="nearby-rating">⭐ ${escapeHtml(String(item.rating))}</span>` : '';
        const cost = item.cost ? `<span class="nearby-cost">人均 ¥${escapeHtml(String(item.cost))}</span>` : '';
        html += `<li><a href="#" data-poi="${idx}"><b>${escapeHtml(item.name || '')}</b><span class="nearby-meta">${escapeHtml(item.address || '')}${dist}</span>${rating}${cost}</a></li>`;
      }
      html += '</ul></div>';
    }
    state.poiCache = cache;
    state.poiWeather = res.weather || null;
    nearbyResult.innerHTML = html || '<p class="nearby-empty">附近暂时没有找到合适的结果。</p>';
    nearbyResult.hidden = false;
  }

  // ---- POI 详情弹窗：照片 + 评分 + 导航 + 详情链接 + 天气出行建议 ----
  const poiModal = document.querySelector('#poi-modal');
  const poiClose = document.querySelector('#poi-close');

  function openPoi(item) {
    if (!poiModal) return;
    const photos = (item.photos || []).filter(Boolean);
    const photosHtml = photos.length
      ? photos.map(u => `<img src="${escapeHtml(u)}" alt="" onerror="this.style.display='none'">`).join('')
      : `<div class="poi-noimg">📍</div>`;
    document.querySelector('#poi-photos').innerHTML = photosHtml;
    document.querySelector('#poi-name').textContent = item.name || '';
    let meta = [];
    if (item.rating) meta.push(`⭐ ${item.rating}`);
    if (item.cost) meta.push(`人均 ¥${item.cost}`);
    if (item.distance) meta.push(`约 ${item.distance} 米`);
    document.querySelector('#poi-meta').textContent = meta.join(' · ');
    document.querySelector('#poi-addr').textContent = item.address || '';
    let actions = '';
    if (item.nav_url) actions += `<a class="poi-btn poi-primary" href="${escapeHtml(item.nav_url)}" target="_blank" rel="noopener">🚶 去这里 · 导航</a>`;
    if (item.detail_url) actions += `<a class="poi-btn" href="${escapeHtml(item.detail_url)}" target="_blank" rel="noopener">🔍 搜索评价</a>`;
    if (item.tel) actions += `<a class="poi-btn" href="tel:${escapeHtml(item.tel)}">📞 ${escapeHtml(item.tel)}</a>`;
    document.querySelector('#poi-actions').innerHTML = actions;
    poiModal.hidden = false;
  }

  nearbyResult?.addEventListener('click', e => {
    const a = e.target.closest('a[data-poi]');
    if (!a) return;
    e.preventDefault();
    const idx = Number(a.dataset.poi);
    const item = (state.poiCache || [])[idx];
    if (item) openPoi(item);
  });

  poiClose?.addEventListener('click', () => { if (poiModal) poiModal.hidden = true; });
  poiModal?.addEventListener('click', e => { if (e.target === poiModal) poiModal.hidden = true; });

  // ---- 定位授权弹窗：用户明确同意后才请求浏览器定位 ----
  const geoModal = document.querySelector('#geo-modal');
  const geoAllow = document.querySelector('#geo-allow');
  const geoDeny = document.querySelector('#geo-deny');

  let pendingCat = null;

  function showDenied(msg) {
    if (nearbyResult) {
      nearbyResult.innerHTML = `<p class="nearby-note">${escapeHtml(msg)}</p>`;
      nearbyResult.hidden = false;
    }
  }

  async function fetchCat(cat, coords) {
    const tier = Number(state.report?.referral_tier) || 1;
    const res = await api().getResources(state.sessionId, {
      tier,
      category: cat,
      lng: coords?.lng,
      lat: coords?.lat,
    });
    renderNearby(res);
  }

  function doLocate(cat) {
    if (!navigator.geolocation) {
      toast('当前浏览器不支持定位');
      showDenied('当前浏览器不支持定位，无法获得位置相关的建议；报告中的内容仍可参考。');
      return;
    }
    if (nearbyHint) nearbyHint.textContent = '正在定位…';
    navigator.geolocation.getCurrentPosition(
      async pos => {
        try {
          state.geo = { lng: pos.coords.longitude, lat: pos.coords.latitude };
          await fetchCat(cat, state.geo);
        } catch (e) {
          toast('获取附近资源失败：' + e.message);
        } finally {
          if (nearbyHint) nearbyHint.textContent = '选一个方向，我们帮你找附近的选择。';
        }
      },
      err => {
        showDenied('未开启定位权限，无法获得位置相关的针对性建议；报告中的建议仍可参考。');
        toast('定位未开启：' + (err.message || '已取消'));
        if (nearbyHint) nearbyHint.textContent = '选一个方向，我们帮你找附近的选择。';
      },
      { timeout: 10000, maximumAge: 600000 }
    );
  }

  async function pickCat(cat) {
    if (!state.sessionId || !state.report) { toast('请先完成一次筛查'); return; }
    if (state.geo) {
      try {
        await fetchCat(cat, state.geo);
      } catch (e) {
        toast('获取失败：' + e.message);
      }
      return;
    }
    pendingCat = cat;
    if (geoModal) { geoModal.hidden = false; return; }
    doLocate(cat);
  }

  nearbyCats?.addEventListener('click', e => {
    const btn = e.target.closest('.nearby-cat');
    if (!btn) return;
    pickCat(btn.dataset.cat);
  });

  geoAllow?.addEventListener('click', () => {
    if (geoModal) geoModal.hidden = true;
    doLocate(pendingCat || 'hospital');
  });

  geoDeny?.addEventListener('click', () => {
    if (geoModal) geoModal.hidden = true;
    showDenied('你选择了暂不开启定位，无法获得位置相关的针对性建议；报告中的建议仍可参考。');
  });

  geoModal?.addEventListener('click', e => {
    if (e.target === geoModal) geoModal.hidden = true;
  });

  // ============ 7. 重新体验 / 清除 ============
  document.querySelector('#restart').addEventListener('click', () => { clearAll(); showPage('consent'); });
  document.querySelector('#clear-data').addEventListener('click', () => { clearAll(); showPage('home'); toast('已清除本页测评内容，服务器上的提交不受影响。'); });
  function clearAll() {
    reportRequest++;
    state.sessionId = null;
    state.phqScores = [];
    state.items = [];
    state.itemIndex = 0;
    state.report = null;
    state.activeTab = 'voice';
    state.geo = null;
    state.poiCache = [];
    nearbyResult.hidden = true;
    nearbyResult.replaceChildren();
    document.getElementById('result-report').replaceChildren();
    document.getElementById('phq-list').replaceChildren();
    resetVoiceState();
    reflection.value = '';
    updateCharCount();
    document.querySelector('#agree').checked = false;
    media()?.clear();
  }

  showPage(location.hash.slice(1) || 'home', false, false);
})();
