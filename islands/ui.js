const icons = {
  sound: "M4 9h4l5-4v14l-5-4H4z M17 8q4 4 0 8 M20 5q6 7 0 14",
  mute: "M3 9h4l5-4v14l-5-4H3z M16 9l6 6 M22 9l-6 6",
  moon: "M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z M18 3v5m-2.5-2.5h5",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  heart: "M12 21 4 13C-3 5 7 0 12 7 17 0 27 5 20 13Z",
  settings: "M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  star: "M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3ZM19 2v6m-3-3h6",
  arrow: "M3 12h17m-6-6 6 6-6 6",
  pan: "M3 12h18M12 3v18M6 9l-3 3 3 3M18 9l3 3-3 3M9 6l3-3 3 3M9 18l3 3 3-3",
  reset: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M16 8l-2 6-6 2 2-6z",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  rotate: "M20 9c-3-4-17-4-18 3s18 8 20 1M20 5v5h-5",
  wheel: "M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0z M12 6v4",
  back: "M20 12H4m6-6-6 6 6 6",
  bolt: "M13 2 4 14h7l-1 8L21 9h-9z",
};
const icon = (k) => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[k]}"/></svg>`;
function setIcon(id, k, txt = "") {
  let el = $("#" + id);
  el.innerHTML = icon(k) + txt;
  if (el.title) el.setAttribute("aria-label", el.title);
}
for (let k of ["settings", "pan", "reset", "minus", "plus"]) setIcon(k, k);
setIcon("sound", "mute");
setIcon("light", "moon");
setIcon("help", "heart", "寻求支持");
setIcon("start", "star", "开始心理测评" + icon("arrow"));
setIcon("fast", "bolt", "快速测评");
setIcon("hint1", "rotate", "拖动旋转");
setIcon("hint2", "pan", "右键平移");
setIcon("hint3", "wheel", "滚轮缩放");
const labels = names.map((s, i) => {
  let l = document.createElement("button");
  l.className = "label";
  l.innerText = s;
  l.onclick = () => inspect(i);
  $("#labels").append(l);
  return l;
});
let answers = [],
  panel = $("#panel"),
  dlg = $("#dialog");
requestAnimationFrame(frame);
const prompts = [
    "做事提不起兴趣或乐趣",
    "心情低落、沮丧或绝望",
    "入睡困难、睡不安稳或睡太多",
    "疲倦或没有活力",
    "胃口差或吃太多",
    "觉得自己很糟、失败或让家人失望",
    "注意力难以集中",
    "动作或说话迟缓，或烦躁不安",
    "有不如死掉或用某种方式伤害自己的念头",
  ],
  opts = ["完全没有", "有几天", "一半以上时间", "几乎每天"],
  topics = ["兴趣", "心情", "睡眠", "精力", "饮食", "自我评价", "注意力", "动作与说话", "个人安全"],
  chat = [
    "最近吃饭时，你的胃口怎么样？",
    "这几天身体感觉怎么样？有过什么喜欢的活动吗？",
    "昨晚睡得怎么样？醒来时有什么感觉？",
    "最近和身边的人相处时，有哪个瞬间让你印象深刻？",
    "最近记事情还顺利吗？有什么小事想说说？",
    "读书、工作或看电影时，你能专注多久？",
    "一天当中，什么时候最容易觉得累？",
    "这段时间，有没有出现过不想活下去的想法？可以跳过这个问题。",
    "过去两周，有哪种心情经常来找你？",
    "最近有什么事让你感到压力？",
    "遇到不顺心的事，你通常会怎样和自己说话？",
    "最近说话或做事的节奏，和往常有什么不同？",
  ],
  notes = [
    "出发前，在这座拱门下认识同行的小晴。",
    "沿着花园回顾过去两周。每次作答，都有一朵花开放。",
    "找张安静的桌子，聊聊最近的生活。",
    "沿着月门，回想身体、睡眠和日常相处。",
    "在星轨下聊聊精力、情绪和压力。",
    "在塔下读一封来信，带走一个小小的行动计划。",
  ];
let quick = false,
  q = 0,
  summary = "",
  replies = [],
  follow = [],
  extras = {},
  online = false,
  sid = "",
  useVideo = false,
  report = null,
  busy = false,
  runId = 0,
  flagged = false,
  sound = null,
  gain = null,
  playing = false,
  clip = null,
  record = null,
  stream = null,
  clipUrl = "",
  speechKind = "",
  recordTimer;
const api = window.qingyuApi,
  esc = (t) =>
    String(t ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    ),
  click = (s, fn) => {
    $(s).onclick = fn;
  },
  show = (s, b) => ($(s).hidden = !b),
  btn = (id, t, c = "main") => `<button id="${id}" class="${c}">${t}</button>`,
  hide = () => {
    panel.hidden = true;
    $("#mini").hidden = true;
  },
  put = (html) => {
    panel.innerHTML = `<div class="flow">${html}</div>`;
    panel.hidden = false;
    panel.scrollTop = 0;
    $("#mini").hidden = true;
  },
  modal = (title, html) => {
    dlg.innerHTML = `<div class="flow"><div class="between"><h1>${title}</h1>${btn("close", "关闭", "text")}</div>${html}</div>`;
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    click("#close", () => dlg.close());
  },
  supportInfo = `<p>如果你担心自己现在会受到伤害，请尽快联系当地紧急救援服务，或前往最近的急诊。尽量去有他人陪伴的安全地点。</p><p>可以把这句话发给信任的人：</p><div class="note">“我现在有点难熬，你能打个电话给我，或者来陪我一会儿吗？”</div><p>也可以联系当地心理援助服务、医院心理科或学校心理中心。晴屿不能实时监护你的安全，也不能替代专业评估。</p>`;
function support() {
  if (record) stopRecording();
  modal(
    "先照顾自己的安全",
    supportInfo + btn("ok", "回到刚才的位置") + (!wide ? btn("leave", "结束本次体验", "text") : ""),
  );
  click("#ok", () => dlg.close());
  if (!wide) click("#leave", leave);
}
function alarm(s) {
  if (/自杀|轻生|自伤|伤害自己|不想活|想死|结束生命|活不下去|不想醒来|不想再活/.test(s) && !flagged) {
    flagged = true;
    support();
    return true;
  }
  return false;
}
click("#help", support);
click("#light", () => {
  night = 1 - night;
  document.body.classList.toggle("night", !!night);
  setIcon("light", night ? "sun" : "moon");
});
function volume() {
  if (gain)
    gain.gain.setTargetAtTime(playing && !record && !document.hidden ? 0.062 : 0, sound.currentTime, 0.12);
}
function tone(f, d = 3) {
  if (!playing) return;
  let t = sound.currentTime,
    o = sound.createOscillator(),
    v = sound.createGain();
  o.frequency.value = f;
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(0.56, t + 0.09);
  v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(v).connect(gain);
  o.start();
  o.stop(t + d + 0.1);
}
click("#sound", () => {
  if (!sound) {
    sound = new AudioContext();
    gain = sound.createGain();
    gain.gain.value = 0;
    gain.connect(sound.destination);
    let n = 0;
    setInterval(() => {
      if (playing && !document.hidden && !record) {
        let f = [
          293.66, 440, 587.33, 493.88, 369.99, 329.63, 246.94, 440, 392, 493.88, 659.25, 587.33, 440,
          369.99, 329.63, 220,
        ][n++ % 16];
        tone(f, 4);
        if (n % 4 === 1) tone(f / 2, 6);
      }
    }, 1400);
  }
  sound.resume();
  playing = !playing;
  volume();
  tone(587);
  setIcon("sound", playing ? "sound" : "mute");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && record) stopRecording();
  volume();
});
click("#pan", () => $("#pan").classList.toggle("on"));
click("#plus", () => zoom(0.84));
click("#minus", () => zoom(1.2));
click("#reset", () => {
  home();
  hide();
  show("#dock", true);
  show("#left", true);
});
function inspect(i) {
  preview = i;
  orbit = {
    yaw: 0.2,
    pitch: 0.37,
    zoom: Math.max(19, 23 / cam.aspect) / baseDist,
    x: points[i].x,
    z: points[i].z,
  };
  show("#left", false);
  show("#dock", false);
  put(
    `<div class="tag">群岛漫游　0${i + 1} / 06</div><h1>${names[i]}</h1><p>${notes[i]}</p><div class="between">${btn("exitView", "返回全图", "text")}${btn("tour", "开始心理测评")}</div>`,
  );
  click("#exitView", () => $("#reset").click());
  click("#tour", () => consent(false));
}
click("#settings", () => {
  modal(
    "体验设置",
    `<div class="group"><label for="skyType">岛上的天气</label><select id="skyType"><option value="clear">晴空</option><option value="rain">细雨</option><option value="mist">薄雾</option></select></div><label><input id="hand" type="checkbox" ${manual ? "checked" : ""}> 手动步行，按住 W、↑ 或屏幕按钮前进</label><label><input id="still" type="checkbox" ${reduce ? "checked" : ""}> 减少镜头运动，直接到达下一座岛</label><hr><p class="muted">全景中拖动旋转，按右键或 Shift 拖动平移，滚轮缩放。触屏双指可平移与缩放。点岛名近看，罗盘回到全景。旅途中拖动可以环顾四周。</p><p class="muted">当前为${online ? "原项目服务" : "本地"}模式。数据处理方式在开始时选择。画面、行走速度和天气均不参与评分。</p>${btn("save", "完成")}`,
  );
  $("#skyType").value = weather;
  click("#save", () => {
    weather = $("#skyType").value;
    manual = $("#hand").checked;
    reduce = $("#still").checked;
    dlg.close();
    if (walk) {
      showRoad();
      if (reduce) finishWalk();
    }
  });
});
click("#start", () => consent(false));
click("#fast", () => consent(true));
function consent(short) {
  let available = Boolean(api);
  modal(
    short ? "快速测评" : "初遇码头",
    `<p>${short ? "直接回答 9 道问题，查看自评原始分。" : "你好，我是小晴。我们会走过五座桥，回顾最近两周的感受。你可以随时停下。"}</p>
 <div class="note">${short ? "PHQ-9 自评 · 不含访谈" : "9 道自评 → 自由倾诉 → 12 次短交流 → 灯塔来信"}<br>仅供自我觉察，不能用于诊断。</div>
 <p class="muted">此公开版仅在本地处理。回答与录音仅在当前页面临时保留，刷新或结束后清除。可跳过提问，未答满 9 题不计总分。主动下载的文件由你保管。</p>
 ${available && !short ? `<label><input type="checkbox" id="net"> 使用本站的晴屿 AI 后端</label><div id="privacy" hidden class="group"><p class="warn">问卷、文字和主动提交的录音录像会上传到本服务器，文本可能发往 DeepSeek。服务端可能留存文件，退出无法撤回。确认信任该服务器后再启用。</p><label><input id="video" type="checkbox"> 允许访谈时选择录像</label></div>` : ""}
 ${btn("go", short ? "开始答题" : "和小晴出发")}<small id="err" role="status"></small>`,
  );
  if ($("#net")) $("#net").onchange = (e) => show("#privacy", e.target.checked);
  click("#go", async () => {
    let net = !!$("#net")?.checked,
      video = !!$("#video")?.checked && net,
      go = $("#go");
    go.disabled = true;
    if (net) {
      try {
        let session = await limit(api.createSession(video), 10000);
        if (!dlg.open || go !== $("#go")) return;
        if (!session.session_id) throw Error("服务不可用");
        sid = session.session_id;
      } catch {
        if (go === $("#go")) {
          $("#err").innerText = "未连接到原项目服务，请检查后端或取消勾选后离线体验。";
          go.disabled = false;
        }
        return;
      }
    }
    online = net;
    useVideo = video;
    quick = short;
    dlg.close();
    hide();
    home();
    wide = false;
    stage = 0;
    tone(392);
    for (let s of ["#dock", "#left", "#right", ".brand"]) show(s, false);
    show("#back", true);
    setIcon("back", "back", "暂停");
    if (short) {
      stage = 1;
      hero.position.copy(points[1]);
      hero.position.z += 0.87;
      arrive();
    } else travel(1);
  });
}
function showRoad() {
  hide();
  show("#road", true);
  $("#meter").style.width = walk.t * 100 + "%";
  $("#dest").textContent = "前往" + names[walk.to];
  $("#auto").innerText = manual ? "切换自动" : "切换手动";
  show("#hold", manual);
  $("#directions").innerText = manual ? "沿桥前进 · 可按 W 或 ↑" : "小晴正在带路 · 拖动环顾四周";
}
click("#auto", () => {
  manual = !manual;
  showRoad();
});
click("#skip", finishWalk);
$("#hold").onpointerdown = (e) => {
  held = true;
  e.target.setPointerCapture(e.pointerId);
};
for (let ev of ["pointerup", "pointercancel", "lostpointercapture"])
  $("#hold").addEventListener(ev, () => (held = false));
click("#back", () => {
  if (record) stopRecording();
  modal(
    "休息一会儿",
    `<p>你可以留在这里，或结束体验并清除当前页面的回答。${online ? "已提交到服务器的数据不会被清除。" : ""}</p>${btn("again", "继续旅程")}${btn("clear", "结束并回到全图", "text")}`,
  );
  click("#again", () => dlg.close());
  click("#clear", leave);
});
function leave() {
  runId++;
  disposeClip();
  dlg.close();
  wide = true;
  walk = null;
  home();
  stage = 0;
  hero.position.copy(points[0]);
  hero.position.z += 0.52;
  hero.rotation.y = 0;
  hide();
  panel.inert = false;
  panel.innerHTML = "";
  dlg.innerHTML = "";
  show("#road", false);
  show("#back", false);
  for (let s of ["#left", "#right", "#dock", ".brand"]) show(s, true);
  answers = [];
  q = 0;
  summary = "";
  replies = [];
  extras = {};
  follow = [];
  online = false;
  sid = "";
  report = null;
  flagged = false;
  busy = false;
  keys.clear();
}
function arrive() {
  show("#road", false);
  tone(523);
  dragYaw = 0;
  if (stage === 1) garden(0);
  if (stage === 2) conversation(-1);
  if (stage === 3) conversation(0);
  if (stage === 4) conversation(6);
  if (stage === 5) letter();
}
function topLine(title) {
  return `<div class="between"><span class="tag">${title}</span>${btn("look", "看看四周", "text")}</div>`;
}
function look() {
  click("#look", () => {
    if (record) stopRecording();
    panel.hidden = true;
    show("#mini", true);
    $("#resume").innerText = "返回" + names[stage];
  });
}
click("#resume", () => {
  show("#mini", false);
  panel.hidden = false;
  dragYaw = 0;
  followPitch = 0.18;
});
function garden(i) {
  q = i;
  put(`${topLine("心情花园　·　" + (i + 1) + " / 9")}<div class="track"><i style="width:${((i + 1) / 9) * 100}%"></i></div><div class="group"><small>过去两周，有多少时候受到以下问题的困扰？</small><h2>${prompts[i]}</h2></div>
 <div class="group">${opts.map((o, n) => `<button class="opt ${answers[i] === n ? "selected" : ""}" data-v="${n}"><i></i>${o}</button>`).join("")}</div>
 <div class="between">${i > 0 ? btn("prev", "上一题", "text") : "<small>请选择最符合的频率</small>"}${btn("pass", "暂时跳过", "text")}</div>`);
  look();
  if (i > 0) click("#prev", () => garden(i - 1));
  function choose(n) {
    answers[i] = n;
    tone(440 * 2 ** (i / 12), 1.3);
    if (i < 8) garden(i + 1);
    else {
      gardenEnd();
      if (n > 0) {
        flagged = true;
        support();
      }
    }
  }
  panel.querySelectorAll(".opt").forEach((b) => (b.onclick = () => choose(+b.dataset.v)));
  click("#pass", () => choose(null));
}
function gardenEnd() {
  let missing = answers.indexOf(null);
  put(
    `${topLine("心情花园")}<h1>${missing < 0 ? "九朵花都开了" : "在这里停一停"}</h1><p>${missing < 0 ? "谢谢你认真听了听自己的感受。" : `还有 ${answers.filter((n) => n == null).length} 道题未回答。可以补答，也可以不计分继续。${online ? "继续后将转为离线模式。" : ""}`}</p>${btn("next", quick ? "查看自评" : "去云间咖啡馆")}${btn("edit", missing < 0 ? "检查回答" : "从未答题开始", "text")}`,
  );
  look();
  click("#edit", () => garden(Math.max(0, missing)));
  click("#next", async () => {
    if (missing >= 0) online = false;
    if (quick) {
      letter();
      return;
    }
    if (online) {
      let res = await task("正在提交问卷", () => api.submitQuestionnaire(sid, answers));
      if (!res) return;
      follow = res.followup_q || [];
    }
    travel(2);
  });
}
async function limit(job, ms) {
  let timer;
  try {
    return await Promise.race([
      job,
      new Promise((_, rej) => (timer = setTimeout(() => rej(new Error("服务响应超时")), ms))),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
async function task(txt, fn, ms = 90000) {
  let id = runId;
  if (busy) return;
  busy = true;
  let msg = document.createElement("p");
  msg.className = "muted";
  msg.innerText = txt;
  panel.firstElementChild.prepend(msg);
  panel.inert = true;
  try {
    let res = await limit(fn(), ms);
    if (id === runId) return res;
  } catch (err) {
    if (id !== runId) return;
    modal(
      "云端暂时没有回应",
      `<p>可以返回重试，或继续使用本地问卷和来信。已经发送的内容无法撤回。</p>${btn("offline", "切换为离线模式")}${btn("retry", "返回重试", "text")}`,
    );
    click("#retry", () => dlg.close());
    click("#offline", () => {
      online = false;
      dlg.close();
      if (stage === 5) letter();
      else if (stage >= 2) conversation(q);
      else gardenEnd();
    });
  } finally {
    if (id === runId) {
      busy = false;
      msg.remove();
      panel.inert = false;
    }
  }
}

function disposeClip() {
  clearTimeout(recordTimer);
  if (record) {
    record.onstop = null;
    if (record.state !== "inactive") record.stop();
    record = null;
  }
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  if (clipUrl) URL.revokeObjectURL(clipUrl);
  clipUrl = "";
  clip = null;
  volume();
}
function stopRecording() {
  if (record?.state === "recording") record.stop();
  stream?.getTracks().forEach((t) => t.stop());
}
async function startRecording(video) {
  let box = $("#media"),
    key = runId;
  if (record) {
    stopRecording();
    return;
  }
  disposeClip();
  box.innerText = "请在浏览器中允许访问设备…";
  try {
    let input = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: video ? { width: 480, height: 360 } : false,
    });
    if (key !== runId || box !== $("#media") || panel.hidden || dlg.open || record) {
      input.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = input;
    record = new MediaRecorder(input);
    let chunks = [],
      local = record;
    speechKind = video ? "video" : "audio";
    record.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    record.onstop = () => {
      if (record !== local) return;
      clip = new Blob(chunks, { type: local.mimeType });
      clipUrl = URL.createObjectURL(clip);
      record = null;
      volume();
      box.innerHTML = `<${speechKind} controls playsinline src="${clipUrl}"></${speechKind}><div class="between"><small>${online ? "继续时上传并转写" : "仅供自己回放，不参与分析"}</small>${btn("del", "删掉这段", "text")}</div>`;
      click("#del", () => {
        disposeClip();
        box.innerHTML = "";
      });
    };
    box.innerHTML = `${video ? "<video muted playsinline autoplay></video>" : ""}<div class="between"><small>正在录制，最长 2 分钟</small>${btn("stop", "停止录制", "pill")}</div>`;
    if (video) box.querySelector("video").srcObject = input;
    click("#stop", stopRecording);
    volume();
    record.start();
    recordTimer = setTimeout(stopRecording, 120000);
  } catch {
    disposeClip();
    box.innerText = "无法录制，请检查权限，或使用文字。";
  }
}
addEventListener("pagehide", disposeClip);
async function conversation(n) {
  q = n;
  let first = n === -1,
    extra = n >= 12,
    idx = extra ? follow[n - 12] : n + 1;
  let question = first ? "最近两周过得怎么样？从今天的一件小事开始也可以。" : chat[n];
  let label = first
    ? "云间咖啡馆　·　自由倾诉"
    : extra
      ? "星轨天台　·　补充交流"
      : names[stage] + "　·　" + (n + 1) + " / 12";
  if (!first && online) {
    put(`<h2>${names[stage]}</h2><p>小晴正在准备问题…</p>`);
    let res = await task("正在连接晴屿", () =>
      extra ? api.getFollowup(sid, idx) : api.getQuestion(sid, idx),
    );
    if (!res) return;
    question = res.question_text || res.followup_text || chat[n];
  }
  if (!online && extra) {
    travel(5);
    return;
  }
  let next = first
    ? "去回忆森林"
    : n === 5
      ? "去星轨天台"
      : (n === 11 && !follow.length) || (extra && n === 11 + follow.length)
        ? "去灯塔"
        : "继续";
  put(
    `${topLine(label)}<h2>${esc(question)}</h2><textarea id="words" maxlength="1600" autocomplete="off" aria-label="回答" placeholder="写下想说的话，也可以跳过…"></textarea><div class="line">${btn("rec", "录音", "pill")}${!first && !extra && (useVideo || !online) ? btn("cam", "录像", "pill") : ""}<small>${online ? "继续时上传" : "仅本页回放"}</small></div><div id="media" class="group"></div><small id="status">${online ? "联网访谈 · " + (extra ? "补充回答" : "提交时可附录音") : "离线 · 固定问题，录音录像换题即清除"}</small><div class="between">${btn("pass", "跳过", "text")}${btn("next", next + icon("arrow"))}</div>`,
  );
  look();
  click("#rec", () => startRecording(false));
  if ($("#cam")) click("#cam", () => startRecording(true));
  $("#words").oninput = (e) => {
    if (alarm(e.target.value)) e.target.blur();
  };
  async function send(skip) {
    if (record) {
      stopRecording();
      $("#status").innerText = "录制已结束，请确认后继续。";
      return;
    }
    let text = skip ? "" : $("#words").value.trim(),
      data = skip ? null : clip;
    if (!skip && !text && !data) {
      $("#status").innerText = "可以写下回答，或点「跳过」继续。";
      return;
    }
    if (!skip && alarm(text)) return;
    if (online && !skip) {
      let session = sid,
        epoch = runId;
      let res = await task("正在提交本次回答…", async () => {
        if (first) {
          let f = new FormData();
          if (data) f.append("audio", data, "voice.webm");
          f.append("text", text);
          let s = await api.submitSummary(session, f);
          return { text: s.transcript || text };
        }
        if (data) {
          let parsed = extra
            ? await api.transcribeFollowup(session, idx, data)
            : await api.transcribe(session, idx, data, "replace");
          if (epoch !== runId) return;
          if (speechKind === "video") await api.uploadVideo(session, idx, data);
          text = [text, parsed.transcript].filter(Boolean).join("\n");
        }
        if (epoch !== runId) return;
        if (extra) await api.submitFollowupAnswer(session, idx, text);
        else await api.submitAnswer(session, idx, text);
        return { text };
      });
      if (!res) return;
      text = res.text;
      alarm(text);
    }
    disposeClip();
    if (first) summary = text;
    else if (extra) extras[idx] = text;
    else replies[n] = text;
    if (first) travel(3);
    else if (n === 5) travel(4);
    else if (n >= 11 && (!online || n >= 11 + follow.length)) travel(5);
    else conversation(n + 1);
  }
  click("#pass", () => send(true));
  click("#next", () => send(false));
}
function letter() {
  let sum =
    answers.length === 9 && answers.every((n) => n != null) ? answers.reduce((a, b) => a + b, 0) : null;
  let chosen = answers
    .map((s, i) => ({ s, i }))
    .filter((v) => v.s > 0 && v.i !== 8)
    .sort((a, b) => b.s - a.s);
  let ideas = [
    "给今天留十分钟，做一件以前喜欢的小事。",
    "试着约一位信任的人散步，和对方聊聊近况。",
    "今晚给自己留出一小段不看屏幕的时间。",
    "下一件事只做五分钟，之后停下来休息一下。",
    "给下一餐留出一段安静的时间。",
    "试试用安慰朋友的语气，给自己写一句话。",
    "把眼前的任务拆成小步，先做其中的一步。",
    "把今天的安排放慢一点，给自己留一段空白。",
  ];
  let msg =
    flagged || answers[8] > 0
      ? "如果此刻有伤害自己的想法，请尽快让一位信任的人知道，并联系专业人员评估安全状况。"
      : chosen.length
        ? "你提到了" +
          chosen
            .slice(0, 2)
            .map((v) => topics[v.i])
            .join("和") +
          "方面的困扰。" +
          ideas[chosen[0].i]
        : "也许可以记住今天一个舒服的瞬间，想想以后怎样再给自己这样的时间。";
  let opening = quick ? "谢谢你花时间回顾过去两周。" : "从花园走到灯塔，谢谢你愿意一路和我同行。";
  let raw = sum == null ? "有题目未回答，不计算总分" : "PHQ-9 原始分　" + sum + " / 27";
  let words =
    "亲爱的旅行者，\n\n" + opening + msg + "\n\n如果这些感受持续或影响日常生活，建议向专业人员寻求帮助。";
  put(`${topLine(quick ? "快速测评" : "晴屿灯塔")}<h1>来自晴屿的一封信</h1><p class="letter">${esc(words)}</p>${flagged ? btn("safety", "查看安全支持", "pill") : ""}
 <details class="note"><summary>${raw}</summary><div class="group">${answers.map((a, i) => `<div class="between"><span>${topics[i]}</span>${a == null ? "未答" : opts[a]}</div>`).join("")}<small>每题按所选频率计 0–3 分，原始分仅用于自我回顾，不能诊断，也不能单凭总分判断安全。</small></div></details>
 <small>以上为本地规则生成的来信。${!online ? "没有使用 AI 或音视频分析。" : ""}</small><div id="model"></div>
 ${!quick ? `<details><summary>回看倾诉与交流</summary><div class="group">${[summary, ...replies, ...Object.values(extras)].map((t, i) => (t ? `<div class="note letter">${i === 0 ? "自由倾诉" : "交流 " + i}　${esc(t)}</div>` : "")).join("") || "本次没有保留文字。"}</div></details>` : ""}
 <div class="line">${btn("download", "保存来信", "pill")}${quick ? "" : btn("card", "纪念明信片", "pill")}${btn("near", "现实中的下一步", "pill")}</div>${btn("done", "结束并返回全图")}`);
  look();
  if ($("#safety")) click("#safety", support);
  click("#done", leave);
  click("#download", () => {
    let a = document.createElement("a");
    a.download = "来自晴屿的一封信.txt";
    a.href = URL.createObjectURL(
      new Blob(["\ufeff" + words + "\n\n" + raw + "\n仅供自我回顾，非诊断。"], {
        type: "text/plain;charset=utf-8",
      }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  });
  click("#near", nearby);
  if ($("#card")) click("#card", postcard);
  if (online && !quick) {
    let node = $("#model");
    node.innerHTML = `<div class="group">${btn("analyze", "生成云端研究报告", "pill")}<small>可选，可能需要 1–4 分钟。缺少的模态和跳过的问题会影响结果。</small></div>`;
    click("#analyze", async () => {
      let id = runId;
      node.innerHTML = "<p>模型分析中，可以看看四周，或直接结束体验。</p>";
      try {
        let r = await limit(api.getReport(sid), 270000);
        if (id !== runId) return;
        report = r;
        node.innerHTML = `<details class="note"><summary>研究版融合分　${esc(r.phq)} / 27</summary><p>原问卷占 70%，模型估计占 30%。此分数非量表原始分，未经本版本临床验证。AI 内容可能出错。</p><p class="letter">${esc(r.report)}</p></details>`;
        if (r.crisis && !flagged) {
          flagged = true;
          support();
        }
      } catch {
        node.innerText = "未能生成云端报告，本地来信仍可阅读。";
      }
    });
  }
}
function nearby() {
  let care = flagged || report?.referral_tier === 3;
  modal(
    "现实中的下一步",
    `<p>${care ? "先找一个可以陪伴你的人，或联系当地医院和心理服务。" : "选一个容易做到的小行动。比如约朋友去附近的公园坐坐，或去图书馆选一本感兴趣的书。"}</p>${btn("assist", "寻求支持", "pill")}
 ${online ? `<p class="muted">可选。只发送你填写的城市与类别，由原服务器向高德查询。</p><input type="text" id="city" placeholder="输入城市" maxlength="32"><select id="category"><option value="hospital">医院</option>${care ? "" : '<option value="book">书店</option><option value="coffee">咖啡馆</option><option value="spot">公园与景点</option>'}</select>${btn("find", "查找地点")}<div id="places"></div>` : "<small>离线体验不会获取你的位置。</small>"}`,
  );
  click("#assist", support);
  if (online)
    click("#find", async () => {
      let out = $("#places"),
        city = $("#city").value.trim();
      if (!city) {
        out.innerText = "请填写城市";
        return;
      }
      out.innerText = "查询中…";
      try {
        let r = await limit(
          api.getResources(sid, {
            city,
            category: $("#category").value,
            tier: care ? 3 : report?.referral_tier || 1,
          }),
          20000,
        );
        out.innerText =
          Object.values(r.resources)
            .flat()
            .filter((i) => i?.name)
            .slice(0, 6)
            .map((i) => i.name + "　" + (i.address || ""))
            .join("\n") || "暂无结果";
      } catch {
        out.innerText = "未能查询，请检查地图服务。";
      }
    });
}

function postcard() {
  modal(
    "把晴屿带回去",
    `<canvas id="souvenir" width="1280" height="940" style="width:100%;border-radius:15px"></canvas><input type="text" maxlength="21" id="motto" placeholder="给未来的自己写一句话"><small>明信片只含岛屿风景、日期和这句留言，不含测评内容。</small>${btn("getCard", "保存明信片")}`,
  );
  dragYaw = 0;
  clearView();
  const out = $("#souvenir"),
    ctx = out.getContext("2d"),
    w = 1280,
    h = 740;
  if (renderer) {
    let res = renderer.getSize(new T.Vector2()),
      ratio = renderer.getPixelRatio(),
      camera = cam.clone(),
      aspect = daySky.uniforms.aspect.value;
    camera.position.copy(spherical(61, -0.033, 0.53));
    camera.aspect = w / h;
    camera.lookAt(0, -0.12, 0);
    camera.updateProjectionMatrix();
    daySky.uniforms.aspect.value = w / h;
    let near = scene.fog.near,
      far = scene.fog.far;
    scene.fog.near = 67;
    scene.fog.far = 105;
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    renderer.render(scene, camera);
    ctx.drawImage(canvas, 0, 0, w, h);
    renderer.setPixelRatio(ratio);
    renderer.setSize(res.x, res.y, false);
    scene.fog.near = near;
    scene.fog.far = far;
    daySky.uniforms.aspect.value = aspect;
  } else {
    ctx.fillStyle = "#efd1ca";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#57394d";
    ctx.font = "50px serif";
    ctx.fillText("晴 屿　·　岛屿之旅", 390, 370);
  }
  function draw() {
    ctx.fillStyle = "#fff8ec";
    ctx.fillRect(0, h, w, 200);
    ctx.fillStyle = "#71425c";
    ctx.font = "40px serif";
    ctx.fillText($("#motto").value.trim() || "愿你总能找到一处，可以安心停靠的地方。", 53, 833, 1160);
    ctx.font = "25px serif";
    ctx.fillText("晴屿   /   Q I N G Y U", 55, 893);
    ctx.fillText(new Date().toLocaleDateString("zh-CN"), 1060, 894);
  }
  draw();
  $("#motto").oninput = draw;
  click("#getCard", () => {
    let a = document.createElement("a");
    a.download = "晴屿明信片.png";
    a.href = out.toDataURL("image/png");
    a.click();
  });
}
