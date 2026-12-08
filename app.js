import { ROLES, getRecommendedPreset } from './roles.js';
import { audioSettings, playSFX, speakModerator } from './audio.js';
import {
  initSync,
  getOrCreatePlayerId,
  createRoom,
  joinRoom,
  updateRoom,
  setRoomPath,
  disconnectRoom
} from './game-sync.js';

const myId = getOrCreatePlayerId();
let currentRoomCode = null;
let currentRoom = null;
let rolePeeked = false;
let selectedNightTarget = null;
let cupidSelection = [];
let selectedHunterTarget = null;
let lastSpokenKey = '';
let dayTimerInterval = null;

function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  const colors = {
    info: 'bg-slate-800 border-slate-700 text-slate-100',
    warn: 'bg-amber-950/95 border-amber-600/60 text-amber-100',
    error: 'bg-red-950/95 border-red-600/60 text-red-100',
    success: 'bg-emerald-950/95 border-emerald-600/60 text-emerald-100'
  };
  el.className = `pointer-events-auto px-4 py-3 rounded-xl border text-xs font-medium shadow-xl transition-all ${colors[type] || colors.info}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 300);
  }, 3200);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function isHost() {
  return currentRoom && currentRoom.hostId === myId;
}

function getPlayersArray() {
  if (!currentRoom || !currentRoom.players) return [];
  return Object.values(currentRoom.players).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
}

function showView(viewId) {
  ['home', 'lobby', 'reveal', 'night', 'day', 'gameover'].forEach(v => {
    document.getElementById(`view-${v}`).classList.toggle('hidden', v !== viewId);
  });
  document.body.classList.remove('night-theme', 'day-theme');
  document.body.classList.add(viewId === 'day' ? 'day-theme' : 'night-theme');

  const leaveBtn = document.getElementById('btn-leave-room');
  leaveBtn.classList.toggle('hidden', viewId === 'home');
  leaveBtn.classList.toggle('flex', viewId !== 'home');
  if (window.lucide) lucide.createIcons();
}

function updateAudioButtons() {
  const ttsBtn = document.getElementById('btn-toggle-tts');
  ttsBtn.className = `flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
    audioSettings.ttsEnabled ? 'bg-indigo-600/30 border-indigo-500/40 text-indigo-200' : 'bg-slate-900 border-slate-700 text-slate-500'
  }`;
  const sfxBtn = document.getElementById('btn-toggle-sfx');
  sfxBtn.className = `flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
    audioSettings.sfxEnabled ? 'bg-amber-500/20 border-amber-500/40 text-amber-200' : 'bg-slate-900 border-slate-700 text-slate-500'
  }`;
}

function handleRoomUpdate(room) {
  currentRoom = room;
  document.getElementById('header-subtitle').textContent = `ห้อง ${room.code} • ${isHost() ? 'หัวหน้าห้อง (กรรมการ)' : 'ผู้เล่น'}`;

  if (room.phase === 'lobby') {
    showView('lobby');
    renderLobby();
  } else if (room.phase === 'reveal') {
    showView('reveal');
    renderReveal();
  } else if (room.phase === 'night') {
    showView('night');
    renderNight();
  } else if (room.phase === 'day') {
    showView('day');
    renderDay();
  } else if (room.phase === 'gameover') {
    showView('gameover');
    renderGameOver();
  }
}

// ==================== LOBBY ====================
function renderLobby() {
  const players = getPlayersArray();
  document.getElementById('lobby-room-code').textContent = currentRoom.code;
  document.getElementById('lobby-player-count').textContent = `${players.length} คน`;

  const list = document.getElementById('lobby-player-list');
  list.innerHTML = players.map((p, idx) => `
    <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs">
      <div class="flex items-center gap-2">
        <span class="text-amber-400 font-bold">${idx + 1}.</span>
        <span class="font-semibold text-white">${p.name}</span>
        ${p.id === myId ? '<span class="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px]">คุณ</span>' : ''}
      </div>
      ${p.isHost ? '<span class="px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 text-[10px] font-semibold">หัวหน้าห้อง</span>' : '<span class="text-emerald-400 text-[10px]">พร้อม</span>'}
    </div>
  `).join('');

  const roleCounts = currentRoom.roleCounts || {};
  const totalRoles = Object.values(roleCounts).reduce((a, b) => a + b, 0);
  const host = isHost();

  const presetBtn = document.getElementById('btn-lobby-preset');
  presetBtn.classList.toggle('hidden', !host);
  presetBtn.classList.toggle('flex', host);

  document.getElementById('lobby-host-actions').classList.toggle('hidden', !host);
  document.getElementById('lobby-guest-wait').classList.toggle('hidden', host);

  document.getElementById('lobby-role-balance').innerHTML = `
    <span class="font-bold ${totalRoles === players.length ? 'text-emerald-400' : 'text-amber-400'}">
      จัดบทบาทแล้ว ${totalRoles} / ${players.length} คน
    </span>
    <span class="text-slate-400">${host ? 'ปรับจำนวนบทบาทได้ด้านล่าง' : 'หัวหน้าห้องกำลังจัดบทบาท'}</span>
  `;

  const grid = document.getElementById('lobby-role-grid');
  grid.innerHTML = '';
  Object.values(ROLES).forEach(r => {
    const count = roleCounts[r.id] || 0;
    const card = document.createElement('div');
    card.className = `p-3 rounded-xl border flex items-center justify-between gap-2 ${
      count > 0 ? 'bg-slate-900/95 border-slate-600' : 'bg-slate-900/40 border-slate-800 opacity-70'
    }`;
    card.innerHTML = `
      <div class="flex items-center gap-2">
        <div class="w-8 h-8 rounded-lg ${r.bg} border flex items-center justify-center shrink-0">
          <i data-lucide="${r.icon}" class="w-4 h-4 ${r.color}"></i>
        </div>
        <div>
          <div class="text-xs font-bold text-white">${r.name}</div>
          <div class="text-[10px] text-slate-400">${r.teamLabel}</div>
        </div>
      </div>
      ${host ? `
        <div class="flex items-center gap-1">
          <button type="button" data-role-dec="${r.id}" class="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold">-</button>
          <span class="w-5 text-center text-xs font-bold">${count}</span>
          <button type="button" data-role-inc="${r.id}" class="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold">+</button>
        </div>
      ` : `<span class="text-xs font-bold text-amber-300 px-2">x${count}</span>`}
    `;
    grid.appendChild(card);
  });

  if (window.lucide) lucide.createIcons();
}

// ==================== REVEAL ====================
function renderReveal() {
  const players = getPlayersArray();
  const me = players.find(p => p.id === myId);
  if (!me || !me.roleId) return;
  const r = ROLES[me.roleId];

  const details = document.getElementById('my-role-details');
  details.classList.toggle('hidden', !rolePeeked);

  const iconWrap = document.getElementById('my-role-icon-wrap');
  iconWrap.className = `w-20 h-20 mx-auto rounded-2xl border flex items-center justify-center shadow-lg ${r.bg}`;
  iconWrap.innerHTML = `<i data-lucide="${r.icon}" class="w-10 h-10 ${r.color}"></i>`;

  document.getElementById('my-role-team').className = `inline-block px-3 py-0.5 rounded-full text-xs font-bold ${r.badge}`;
  document.getElementById('my-role-team').textContent = r.teamLabel;
  document.getElementById('my-role-name').textContent = r.name;
  document.getElementById('my-role-desc').textContent = r.desc;

  const alliesEl = document.getElementById('my-role-allies');
  if (r.team === 'wolf') {
    const allies = players.filter(p => p.id !== myId && p.roleId && ROLES[p.roleId].team === 'wolf');
    if (allies.length > 0) {
      alliesEl.classList.remove('hidden');
      alliesEl.innerHTML = `<strong>เพื่อนร่วมฝูงหมาป่า:</strong> ${allies.map(a => a.name).join(', ')}`;
    } else {
      alliesEl.classList.add('hidden');
    }
  } else {
    alliesEl.classList.add('hidden');
  }

  const readyBtn = document.getElementById('btn-mark-ready');
  readyBtn.textContent = me.ready ? '✓ คุณกดพร้อมแล้ว' : 'ฉันจำบทบาทแล้ว (พร้อมเล่น)';
  readyBtn.disabled = !!me.ready;
  readyBtn.className = `w-full py-3.5 rounded-2xl font-bold text-sm transition ${
    me.ready ? 'bg-slate-800 text-emerald-400 border border-emerald-500/40' : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
  }`;

  const hostPanel = document.getElementById('reveal-host-panel');
  hostPanel.classList.toggle('hidden', !isHost());
  if (isHost()) {
    const readyCount = players.filter(p => p.ready).length;
    document.getElementById('reveal-ready-count').textContent = `พร้อมแล้ว ${readyCount} / ${players.length} คน`;
  }
  if (window.lucide) lucide.createIcons();
}

// ==================== NIGHT PHASE ====================
function getNightStepMeta(step) {
  const map = {
    cupid: { title: 'กามเทพ', script: `คืนที่ ${currentRoom.dayNumber} ทุกคนหลับตาลง... กามเทพจงลืมตาขึ้น เลือกคู่รัก 2 คน`, instruction: 'เลือกผู้เล่น 2 คนที่จะเป็นคู่รักกัน' },
    wolves: { title: 'ฝูงหมาป่า', script: `คืนที่ ${currentRoom.dayNumber} ทุกคนหลับตาลง... หมาป่าจงลืมตาขึ้น และเลือกเหยื่อในคืนนี้`, instruction: 'เลือกผู้เล่น 1 คนที่ต้องการสังหาร' },
    bodyguard: { title: 'ผู้พิทักษ์', script: 'หมาป่าหลับตาลง... ผู้พิทักษ์จงลืมตาขึ้น เลือกปกป้องผู้เล่น 1 คน', instruction: 'เลือกผู้เล่น 1 คนเพื่อปกป้อง (ห้ามซ้ำคืนก่อน)' },
    seer: { title: 'ผู้หยั่งรู้', script: 'ผู้พิทักษ์หลับตาลง... ผู้หยั่งรู้จงลืมตาขึ้น เลือกตรวจสอบผู้เล่น 1 คน', instruction: 'เลือกผู้เล่น 1 คนเพื่อสแกนหาหมาป่า' },
    witch: { title: 'แม่มด', script: 'ผู้หยั่งรู้หลับตาลง... แม่มดจงลืมตาขึ้น และเลือกใช้ยาวิเศษ', instruction: 'เลือกใช้ยาชุบชีวิต หรือยาพิษ' }
  };
  return map[step] || { title: step, script: '', instruction: '' };
}

function isMyNightTurn(step, me) {
  if (!me || !me.alive) return false;
  if (step === 'wolves') return ROLES[me.roleId]?.team === 'wolf';
  return me.roleId === step;
}

function renderNight() {
  const queue = currentRoom.nightQueue || [];
  const idx = currentRoom.nightStepIdx || 0;
  const step = queue[idx];

  document.getElementById('night-title').textContent = `คืนที่ ${currentRoom.dayNumber} — ยามค่ำคืนอันมืดมิด`;
  document.getElementById('night-step-badge').textContent = step ? `คิว ${idx + 1} / ${queue.length}` : 'กำลังสรุปผล';

  if (!step) return;
  const meta = getNightStepMeta(step);
  document.getElementById('night-moderator-script').textContent = meta.script;

  const speakKey = `night_${currentRoom.dayNumber}_${idx}_${step}`;
  if (isHost() && lastSpokenKey !== speakKey) {
    lastSpokenKey = speakKey;
    if (idx === 0) playSFX('howl');
    speakModerator(meta.script);
  }

  const players = getPlayersArray();
  const me = players.find(p => p.id === myId);
  const myTurn = isMyNightTurn(step, me);

  document.getElementById('night-host-controls').classList.toggle('hidden', !isHost());
  document.getElementById('night-wait-card').classList.toggle('hidden', myTurn);
  document.getElementById('night-active-card').classList.toggle('hidden', !myTurn);

  if (!myTurn) {
    document.getElementById('night-wait-title').textContent = me && !me.alive ? 'คุณเสียชีวิตแล้ว' : 'หลับตาลง...';
    document.getElementById('night-wait-desc').textContent = `กำลังรอ ${meta.title} ตัดสินใจบนมือถือของตัวเอง`;
    return;
  }

  // Render active skill UI on the active player's phone
  selectedNightTarget = null;
  cupidSelection = [];
  document.getElementById('night-active-role').textContent = meta.title;
  document.getElementById('night-active-instruction').textContent = meta.instruction;
  document.getElementById('night-seer-result').classList.add('hidden');
  document.getElementById('btn-night-submit').disabled = step !== 'witch';

  const specialBox = document.getElementById('night-special-box');
  specialBox.classList.add('hidden');
  specialBox.innerHTML = '';

  const actions = currentRoom.nightActions || {};
  if (step === 'wolves' && me.roleId === 'alpha_wolf' && !currentRoom.alphaUsed) {
    specialBox.classList.remove('hidden');
    specialBox.innerHTML = `
      <label class="flex items-center justify-between gap-2 cursor-pointer text-xs">
        <span class="text-rose-300 font-bold">อัลฟ่าหมาป่า: เปลี่ยนเหยื่อเป็นหมาป่าแทนการฆ่า (1 ครั้ง/เกม)</span>
        <input id="chk-alpha-infect" type="checkbox" class="w-4 h-4 accent-rose-500" />
      </label>
    `;
  }

  if (step === 'witch') {
    specialBox.classList.remove('hidden');
    const victim = players.find(p => p.id === actions.wolfTargetId);
    const isProtected = victim && actions.protectedId === victim.id;
    let html = '';
    if (victim && !isProtected && !actions.alphaInfect) {
      html += `<div class="text-xs text-red-300">คืนนี้ <strong>${victim.name}</strong> กำลังจะถูกหมาป่าสังหาร!</div>`;
      if (currentRoom.witchHealLeft !== false) {
        html += `<label class="flex items-center justify-between p-2 rounded-xl bg-emerald-950/50 border border-emerald-700/50 cursor-pointer text-xs">
          <span class="text-emerald-200 font-semibold">ใช้ยาชุบชีวิตช่วย ${victim.name}</span>
          <input id="chk-witch-heal" type="checkbox" class="w-4 h-4 accent-emerald-500" />
        </label>`;
      }
    } else {
      html += `<div class="text-xs text-emerald-300">คืนนี้ไม่มีใครถูกหมาป่าสังหารสำเร็จ</div>`;
    }
    if (currentRoom.witchPoisonLeft !== false) {
      html += `<div class="text-xs text-purple-300">ยาพิษ: เลือกเป้าหมายด้านล่างหากต้องการวางยาพิษ</div>`;
    }
    specialBox.innerHTML = html;
  }

  const grid = document.getElementById('night-target-grid');
  grid.innerHTML = '';
  players.filter(p => p.alive).forEach(p => {
    const disabled =
      (step === 'bodyguard' && p.id === currentRoom.lastProtectedId) ||
      (step === 'wolves' && ROLES[p.roleId].team === 'wolf') ||
      (step === 'witch' && currentRoom.witchPoisonLeft === false);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.disabled = disabled;
    btn.dataset.targetId = p.id;
    btn.className = `night-target-btn p-3 rounded-xl border text-left text-xs font-bold transition ${
      disabled ? 'bg-slate-900/30 border-slate-800 text-slate-600' : 'bg-slate-900 border-slate-700 hover:border-amber-400 text-white'
    }`;
    btn.textContent = p.name;
    btn.addEventListener('click', () => handleNightSelect(step, p.id));
    grid.appendChild(btn);
  });
}

function handleNightSelect(step, targetId) {
  if (step === 'cupid') {
    const i = cupidSelection.indexOf(targetId);
    if (i >= 0) cupidSelection.splice(i, 1);
    else if (cupidSelection.length < 2) cupidSelection.push(targetId);
    else { cupidSelection.shift(); cupidSelection.push(targetId); }

    document.querySelectorAll('.night-target-btn').forEach(b => {
      const active = cupidSelection.includes(b.dataset.targetId);
      b.classList.toggle('border-pink-500', active);
      b.classList.toggle('bg-pink-950/50', active);
    });
    document.getElementById('btn-night-submit').disabled = cupidSelection.length !== 2;
    return;
  }

  selectedNightTarget = selectedNightTarget === targetId && step === 'witch' ? null : targetId;
  document.querySelectorAll('.night-target-btn').forEach(b => {
    const active = b.dataset.targetId === selectedNightTarget;
    b.classList.toggle('border-amber-400', active);
    b.classList.toggle('bg-amber-950/40', active);
  });

  if (step === 'seer' && selectedNightTarget) {
    const target = getPlayersArray().find(p => p.id === selectedNightTarget);
    const isWolf = ROLES[target.roleId].team === 'wolf';
    const box = document.getElementById('night-seer-result');
    box.classList.remove('hidden');
    box.className = `p-4 rounded-2xl text-center border text-sm font-bold ${
      isWolf ? 'bg-red-950/60 border-red-500 text-red-200' : 'bg-sky-950/60 border-sky-500 text-sky-200'
    }`;
    box.textContent = `${target.name}: ${isWolf ? 'เป็นฝ่ายหมาป่า!' : 'ไม่พบเชื้อหมาป่า'}`;
  }

  if (step !== 'witch') {
    document.getElementById('btn-night-submit').disabled = !selectedNightTarget;
  }
}

async function submitNightAction(skipped = false) {
  const queue = currentRoom.nightQueue || [];
  const idx = currentRoom.nightStepIdx || 0;
  const step = queue[idx];
  const actions = { ...(currentRoom.nightActions || {}) };
  const patch = {};

  if (!skipped) {
    if (step === 'cupid' && cupidSelection.length === 2) {
      actions.cupidPair = cupidSelection;
    } else if (step === 'wolves' && selectedNightTarget) {
      actions.wolfTargetId = selectedNightTarget;
      const chk = document.getElementById('chk-alpha-infect');
      if (chk && chk.checked) actions.alphaInfect = true;
    } else if (step === 'bodyguard' && selectedNightTarget) {
      actions.protectedId = selectedNightTarget;
      patch.lastProtectedId = selectedNightTarget;
    } else if (step === 'witch') {
      const healChk = document.getElementById('chk-witch-heal');
      if (healChk && healChk.checked) {
        actions.witchSaved = true;
        patch.witchHealLeft = false;
      }
      if (selectedNightTarget) {
        actions.witchPoisonId = selectedNightTarget;
        patch.witchPoisonLeft = false;
      }
    }
  }

  patch.nightActions = actions;
  if (idx + 1 < queue.length) {
    patch.nightStepIdx = idx + 1;
    await updateRoom(currentRoomCode, patch);
  } else {
    await updateRoom(currentRoomCode, patch);
    await resolveNightToDay(actions);
  }
}

async function resolveNightToDay(actions) {
  const playersMap = { ...currentRoom.players };
  const logs = [...(currentRoom.logs || [])];
  const dayNum = currentRoom.dayNumber || 1;
  let alphaUsed = !!currentRoom.alphaUsed;

  if (actions.cupidPair && actions.cupidPair.length === 2) {
    const [a, b] = actions.cupidPair;
    if (playersMap[a] && playersMap[b]) {
      playersMap[a].loverId = b;
      playersMap[b].loverId = a;
      logs.push(`คืนที่ ${dayNum}: กามเทพจับคู่รักให้ ${playersMap[a].name} และ ${playersMap[b].name}`);
    }
  }

  const deaths = [];
  if (actions.wolfTargetId && playersMap[actions.wolfTargetId]) {
    const victim = playersMap[actions.wolfTargetId];
    const protectedByBG = actions.protectedId === victim.id;
    if (actions.alphaInfect && !protectedByBG) {
      victim.roleId = 'werewolf';
      alphaUsed = true;
      logs.push(`คืนที่ ${dayNum}: อัลฟ่าหมาป่าเปลี่ยน ${victim.name} เป็นหมาป่า!`);
    } else if (!protectedByBG && !actions.witchSaved) {
      deaths.push(victim.id);
    }
  }
  if (actions.witchPoisonId && playersMap[actions.witchPoisonId] && !deaths.includes(actions.witchPoisonId)) {
    deaths.push(actions.witchPoisonId);
  }

  const reportLines = [];
  let pendingHunterId = null;

  function killById(pid, reason) {
    const p = playersMap[pid];
    if (!p || !p.alive) return;
    p.alive = false;
    reportLines.push(`${p.name} ${reason}`);
    logs.push(`คืนที่ ${dayNum}: ${p.name} (${ROLES[p.roleId].name}) ${reason}`);
    if (p.roleId === 'hunter') pendingHunterId = p.id;
    if (p.loverId && playersMap[p.loverId] && playersMap[p.loverId].alive) {
      killById(p.loverId, `ตรอมใจตายตามคู่รัก (${p.name})`);
    }
  }

  deaths.forEach(id => killById(id, 'เสียชีวิตในตอนกลางคืน'));

  await updateRoom(currentRoomCode, {
    phase: 'day',
    players: playersMap,
    alphaUsed,
    logs,
    dayReport: reportLines.length ? reportLines : ['คืนที่สงบสุข ไม่มีผู้ใดเสียชีวิต'],
    votes: {},
    pendingHunterId: pendingHunterId || null,
    timerEndsAt: null,
    timerRemaining: currentRoom.dayDuration || 120
  });
}

// ==================== DAY PHASE ====================
function renderDay() {
  const players = getPlayersArray();
  const me = players.find(p => p.id === myId);
  document.getElementById('day-title').textContent = `เช้าวันที่ ${currentRoom.dayNumber}`;

  const report = currentRoom.dayReport || [];
  document.getElementById('day-report-box').innerHTML = report.map(line =>
    `<div class="font-semibold ${line.includes('สงบสุข') ? 'text-emerald-300' : 'text-red-300'}">• ${line}</div>`
  ).join('');

  const speakKey = `day_${currentRoom.dayNumber}`;
  if (isHost() && lastSpokenKey !== speakKey) {
    lastSpokenKey = speakKey;
    const anyDead = !report[0]?.includes('สงบสุข');
    playSFX(anyDead ? 'death' : 'dawn');
    speakModerator(`รุ่งอรุณวันที่ ${currentRoom.dayNumber} มาถึงแล้ว... ${report.join(' และ ')}`);
  }

  // Hunter modal for the dead Hunter's device only!
  if (currentRoom.pendingHunterId === myId) {
    openHunterModal();
  } else {
    document.getElementById('modal-hunter').classList.add('hidden');
  }

  // Timer sync
  document.getElementById('btn-host-timer-toggle').classList.toggle('hidden', !isHost());
  if (dayTimerInterval) clearInterval(dayTimerInterval);
  const updateTimerText = () => {
    let sec = currentRoom.timerRemaining ?? 120;
    if (currentRoom.timerEndsAt) {
      sec = Math.max(0, Math.ceil((currentRoom.timerEndsAt - Date.now()) / 1000));
    }
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    document.getElementById('day-timer-display').textContent = `${m}:${s}`;
  };
  updateTimerText();
  if (currentRoom.timerEndsAt) {
    dayTimerInterval = setInterval(updateTimerText, 500);
  }

  // Vote counts
  const votes = currentRoom.votes || {};
  const tally = {};
  Object.values(votes).forEach(targetId => {
    if (targetId && targetId !== 'SKIP') tally[targetId] = (tally[targetId] || 0) + 1;
  });
  const myVote = votes[myId];

  const grid = document.getElementById('day-voting-grid');
  grid.innerHTML = '';
  players.forEach(p => {
    const count = tally[p.id] || 0;
    const isSelected = myVote === p.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.disabled = !p.alive || !me?.alive;
    btn.className = `p-3.5 rounded-xl border flex items-center justify-between text-left transition ${
      !p.alive
        ? 'bg-slate-950/60 border-slate-800/60 opacity-45'
        : isSelected
        ? 'bg-red-950/60 border-red-500 text-white'
        : 'bg-slate-900/90 border-slate-700 hover:border-amber-400 text-white'
    }`;
    btn.innerHTML = `
      <div>
        <div class="font-bold text-sm">${p.name}</div>
        <div class="text-[11px] text-slate-400">${p.alive ? (isSelected ? 'คุณโหวตคนนี้' : 'แตะเพื่อโหวต') : `เสียชีวิต (${ROLES[p.roleId].name})`}</div>
      </div>
      <span class="px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300 font-extrabold text-xs">${count} เสียง</span>
    `;
    btn.addEventListener('click', () => setRoomPath(currentRoomCode, `votes/${myId}`, p.id));
    grid.appendChild(btn);
  });

  // Host controls
  const hostControls = document.getElementById('day-host-controls');
  hostControls.classList.toggle('hidden', !isHost());
  if (isHost()) {
    let maxV = 0;
    let leaders = [];
    players.filter(p => p.alive).forEach(p => {
      const c = tally[p.id] || 0;
      if (c > maxV) { maxV = c; leaders = [p]; }
      else if (c > 0 && c === maxV) leaders.push(p);
    });
    const execBtn = document.getElementById('btn-host-execute');
    const summary = document.getElementById('day-vote-summary');
    if (maxV === 0) {
      summary.textContent = 'ยังไม่มีคะแนนโหวต';
      execBtn.disabled = true;
    } else if (leaders.length > 1) {
      summary.textContent = `คะแนนเสมอกัน: ${leaders.map(l => l.name).join(', ')}`;
      execBtn.disabled = true;
    } else {
      summary.textContent = `คะแนนสูงสุด: ${leaders[0].name} (${maxV} เสียง)`;
      execBtn.disabled = false;
    }
  }
}

function openHunterModal() {
  selectedHunterTarget = null;
  document.getElementById('btn-hunter-shoot').disabled = true;
  const grid = document.getElementById('hunter-target-grid');
  grid.innerHTML = '';
  getPlayersArray().filter(p => p.alive).forEach(p => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'p-3 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white text-left';
    btn.textContent = p.name;
    btn.addEventListener('click', () => {
      selectedHunterTarget = p.id;
      document.querySelectorAll('#hunter-target-grid button').forEach(b => b.classList.remove('border-amber-400', 'bg-amber-950/50'));
      btn.classList.add('border-amber-400', 'bg-amber-950/50');
      document.getElementById('btn-hunter-shoot').disabled = false;
    });
    grid.appendChild(btn);
  });
  document.getElementById('modal-hunter').classList.remove('hidden');
}

async function checkWinAndProceed(nextPhaseFn) {
  const players = getPlayersArray();
  const alive = players.filter(p => p.alive);
  const wolves = alive.filter(p => ROLES[p.roleId].team === 'wolf');
  const nonWolves = alive.filter(p => ROLES[p.roleId].team !== 'wolf');

  if (wolves.length === 0) {
    await updateRoom(currentRoomCode, {
      phase: 'gameover',
      winnerTeam: 'village',
      winnerTitle: 'ฝ่ายชาวบ้านเป็นฝ่ายชนะ!',
      winnerSubtitle: 'หมาป่าทั้งหมดถูกกำจัดออกจากหมู่บ้านแล้ว'
    });
    return;
  }
  if (wolves.length >= nonWolves.length) {
    await updateRoom(currentRoomCode, {
      phase: 'gameover',
      winnerTeam: 'wolf',
      winnerTitle: 'ฝ่ายหมาป่าเป็นฝ่ายชนะ!',
      winnerSubtitle: 'ฝูงหมาป่ามีจำนวนมากพอที่จะยึดครองหมู่บ้านได้แล้ว'
    });
    return;
  }
  if (nextPhaseFn) await nextPhaseFn();
}

async function startNextNight() {
  const nextDay = (currentRoom.dayNumber || 1) + 1;
  const aliveRoles = new Set(getPlayersArray().filter(p => p.alive).map(p => p.roleId));
  const queue = [];
  if (aliveRoles.has('werewolf') || aliveRoles.has('alpha_wolf')) queue.push('wolves');
  if (aliveRoles.has('bodyguard')) queue.push('bodyguard');
  if (aliveRoles.has('seer')) queue.push('seer');
  if (aliveRoles.has('witch') && (currentRoom.witchHealLeft !== false || currentRoom.witchPoisonLeft !== false)) queue.push('witch');

  await updateRoom(currentRoomCode, {
    phase: 'night',
    dayNumber: nextDay,
    nightQueue: queue,
    nightStepIdx: 0,
    nightActions: {}
  });
}

function renderGameOver() {
  document.getElementById('gameover-title').textContent = currentRoom.winnerTitle || 'จบเกม!';
  document.getElementById('gameover-subtitle').textContent = currentRoom.winnerSubtitle || '';
  document.getElementById('btn-host-play-again').classList.toggle('hidden', !isHost());

  if (currentRoom.winnerTeam !== 'wolf' && window.confetti) {
    confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
  }

  document.getElementById('gameover-roles-list').innerHTML = getPlayersArray().map(p => {
    const r = ROLES[p.roleId] || ROLES.villager;
    return `<div class="flex justify-between p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs">
      <span class="font-bold text-white">${p.name}</span>
      <span class="${r.color} font-semibold">${r.name} (${p.alive ? 'รอด' : 'ตาย'})</span>
    </div>`;
  }).join('');

  document.getElementById('gameover-log-list').innerHTML = (currentRoom.logs || []).map(l =>
    `<div class="p-2 rounded-lg bg-slate-900/60 border border-slate-800/70">• ${l}</div>`
  ).join('');
}

// ==================== INIT & EVENT LISTENERS ====================
window.addEventListener('DOMContentLoaded', () => {
  const configured = initSync();
  const badge = document.getElementById('firebase-status-badge');
  if (configured) {
    badge.textContent = 'พร้อมออนไลน์ (Firebase)';
    badge.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
  } else {
    badge.textContent = 'รอตั้งค่า Firebase';
    badge.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30';
    document.getElementById('firebase-warning-box').classList.remove('hidden');
  }

  // Auto-fill room code from URL ?room=XXXX
  const params = new URLSearchParams(window.location.search);
  const roomParam = params.get('room');
  if (roomParam) {
    document.getElementById('input-room-code').value = roomParam.toUpperCase();
  }

  updateAudioButtons();

  // Guide modal
  document.getElementById('guide-content').innerHTML = Object.values(ROLES).map(r => `
    <div class="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
      <div class="flex items-center justify-between">
        <span class="font-bold text-sm text-white">${r.name} (${r.en})</span>
        <span class="text-[10px] px-2 py-0.5 rounded-full ${r.badge}">${r.teamLabel}</span>
      </div>
      <p class="text-xs text-slate-400">${r.desc}</p>
    </div>
  `).join('');

  if (window.lucide) lucide.createIcons();

  document.getElementById('btn-toggle-tts').addEventListener('click', () => {
    audioSettings.ttsEnabled = !audioSettings.ttsEnabled;
    if (!audioSettings.ttsEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    updateAudioButtons();
  });
  document.getElementById('btn-toggle-sfx').addEventListener('click', () => {
    audioSettings.sfxEnabled = !audioSettings.sfxEnabled;
    updateAudioButtons();
  });
  document.getElementById('btn-open-guide').addEventListener('click', () => document.getElementById('modal-guide').classList.remove('hidden'));
  document.getElementById('btn-close-guide').addEventListener('click', () => document.getElementById('modal-guide').classList.add('hidden'));

  // Create & Join Room
  document.getElementById('form-create-room').addEventListener('submit', async e => {
    e.preventDefault();
    const name = document.getElementById('input-host-name').value.trim();
    if (!name) return;
    try {
      currentRoomCode = await createRoom(name, myId, handleRoomUpdate);
      showToast(`สร้างห้อง ${currentRoomCode} สำเร็จ!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('form-join-room').addEventListener('submit', async e => {
    e.preventDefault();
    const name = document.getElementById('input-join-name').value.trim();
    const code = document.getElementById('input-room-code').value.trim();
    if (!name || !code) return;
    try {
      currentRoomCode = await joinRoom(code, name, myId, handleRoomUpdate);
      showToast(`เข้าร่วมห้อง ${currentRoomCode} สำเร็จ!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('btn-leave-room').addEventListener('click', () => {
    disconnectRoom();
    currentRoomCode = null;
    currentRoom = null;
    showView('home');
  });

  // Copy Invite Link
  document.getElementById('btn-copy-invite').addEventListener('click', () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${currentRoomCode}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => showToast('คัดลอกลิงก์ชวนเพื่อนแล้ว!', 'success'));
    } else {
      showToast(`รหัสห้อง: ${currentRoomCode}`, 'info');
    }
  });

  // Lobby role +/- & preset
  document.getElementById('lobby-role-grid').addEventListener('click', async e => {
    if (!isHost()) return;
    const inc = e.target.closest('[data-role-inc]');
    const dec = e.target.closest('[data-role-dec]');
    if (!inc && !dec) return;
    const roleCounts = { ...(currentRoom.roleCounts || {}) };
    if (inc) roleCounts[inc.dataset.roleInc] = (roleCounts[inc.dataset.roleInc] || 0) + 1;
    if (dec) roleCounts[dec.dataset.roleDec] = Math.max(0, (roleCounts[dec.dataset.roleDec] || 0) - 1);
    await updateRoom(currentRoomCode, { roleCounts });
  });

  document.getElementById('btn-lobby-preset').addEventListener('click', async () => {
    if (!isHost()) return;
    const players = getPlayersArray();
    await updateRoom(currentRoomCode, { roleCounts: getRecommendedPreset(Math.max(5, players.length)) });
    showToast('จัดบทบาทแนะนำให้แล้ว!', 'success');
  });

  document.getElementById('btn-lobby-start').addEventListener('click', async () => {
    if (!isHost()) return;
    const players = getPlayersArray();
    if (players.length < 5) {
      showToast('ต้องมีผู้เล่นอย่างน้อย 5 คนจึงจะเริ่มได้', 'warn');
      return;
    }
    const roleCounts = currentRoom.roleCounts || {};
    const totalRoles = Object.values(roleCounts).reduce((a, b) => a + b, 0);
    if (totalRoles !== players.length) {
      showToast(`จำนวนบทบาท (${totalRoles}) ต้องเท่ากับผู้เล่น (${players.length})`, 'warn');
      return;
    }
    const deck = [];
    Object.entries(roleCounts).forEach(([id, c]) => { for (let i = 0; i < c; i++) deck.push(id); });
    const shuffled = shuffle(deck);
    const playersMap = { ...currentRoom.players };
    players.forEach((p, idx) => {
      playersMap[p.id] = { ...p, roleId: shuffled[idx], alive: true, ready: false, loverId: null };
    });

    rolePeeked = false;
    await updateRoom(currentRoomCode, {
      phase: 'reveal',
      dayNumber: 1,
      players: playersMap,
      logs: [`เริ่มเกมด้วยผู้เล่น ${players.length} คน`],
      alphaUsed: false,
      witchHealLeft: true,
      witchPoisonLeft: true,
      lastProtectedId: null
    });
  });

  // Reveal
  document.getElementById('btn-peek-role').addEventListener('click', () => {
    rolePeeked = !rolePeeked;
    playSFX('chime');
    renderReveal();
  });
  document.getElementById('btn-mark-ready').addEventListener('click', () => {
    setRoomPath(currentRoomCode, `players/${myId}/ready`, true);
  });
  document.getElementById('btn-enter-night1').addEventListener('click', async () => {
    if (!isHost()) return;
    const aliveRoles = new Set(getPlayersArray().map(p => p.roleId));
    const queue = [];
    if (aliveRoles.has('cupid')) queue.push('cupid');
    if (aliveRoles.has('werewolf') || aliveRoles.has('alpha_wolf')) queue.push('wolves');
    if (aliveRoles.has('bodyguard')) queue.push('bodyguard');
    if (aliveRoles.has('seer')) queue.push('seer');
    if (aliveRoles.has('witch')) queue.push('witch');
    await updateRoom(currentRoomCode, { phase: 'night', nightQueue: queue, nightStepIdx: 0, nightActions: {} });
  });

  // Night
  document.getElementById('btn-night-submit').addEventListener('click', () => submitNightAction(false));
  document.getElementById('btn-night-skip').addEventListener('click', () => submitNightAction(true));
  document.getElementById('btn-host-next-night').addEventListener('click', () => submitNightAction(true));

  // Day
  document.getElementById('btn-host-timer-toggle').addEventListener('click', async () => {
    if (!isHost()) return;
    if (currentRoom.timerEndsAt) {
      const rem = Math.max(0, Math.ceil((currentRoom.timerEndsAt - Date.now()) / 1000));
      await updateRoom(currentRoomCode, { timerEndsAt: null, timerRemaining: rem });
    } else {
      const rem = currentRoom.timerRemaining ?? 120;
      await updateRoom(currentRoomCode, { timerEndsAt: Date.now() + rem * 1000 });
    }
  });

  document.getElementById('btn-vote-skip').addEventListener('click', () => {
    setRoomPath(currentRoomCode, `votes/${myId}`, 'SKIP');
  });

  document.getElementById('btn-host-skip-day').addEventListener('click', async () => {
    if (!isHost()) return;
    await checkWinAndProceed(startNextNight);
  });

  document.getElementById('btn-host-execute').addEventListener('click', async () => {
    if (!isHost()) return;
    const votes = currentRoom.votes || {};
    const tally = {};
    Object.values(votes).forEach(t => { if (t && t !== 'SKIP') tally[t] = (tally[t] || 0) + 1; });
    let maxV = 0, target = null;
    getPlayersArray().filter(p => p.alive).forEach(p => {
      if ((tally[p.id] || 0) > maxV) { maxV = tally[p.id]; target = p; }
    });
    if (!target) return;

    const playersMap = { ...currentRoom.players };
    const logs = [...(currentRoom.logs || [])];
    playersMap[target.id].alive = false;
    logs.push(`วันที่ ${currentRoom.dayNumber}: ชาวบ้านโหวตประหาร ${target.name} (${ROLES[target.roleId].name})`);
    playSFX('death');
    speakModerator(`ชาวบ้านมีมติโหวตประหาร ${target.name}`);

    if (target.roleId === 'jester') {
      await updateRoom(currentRoomCode, {
        phase: 'gameover',
        players: playersMap,
        logs,
        winnerTeam: 'jester',
        winnerTitle: `${target.name} (ตัวตลก) ชนะเกม!`,
        winnerSubtitle: 'ชาวบ้านหลงกลโหวตประหารตัวตลกในตอนกลางวัน'
      });
      return;
    }

    if (target.loverId && playersMap[target.loverId]?.alive) {
      playersMap[target.loverId].alive = false;
      logs.push(`วันที่ ${currentRoom.dayNumber}: ${playersMap[target.loverId].name} ตรอมใจตายตามคู่รัก`);
    }

    await updateRoom(currentRoomCode, { players: playersMap, logs });
    await checkWinAndProceed(startNextNight);
  });

  // Hunter modal
  document.getElementById('btn-hunter-skip').addEventListener('click', () => {
    setRoomPath(currentRoomCode, 'pendingHunterId', null);
  });
  document.getElementById('btn-hunter-shoot').addEventListener('click', async () => {
    if (!selectedHunterTarget) return;
    const playersMap = { ...currentRoom.players };
    const logs = [...(currentRoom.logs || [])];
    const victim = playersMap[selectedHunterTarget];
    if (victim) {
      victim.alive = false;
      logs.push(`นายพรานยิงปืนสั่งลาสังหาร ${victim.name}`);
    }
    await updateRoom(currentRoomCode, { players: playersMap, logs, pendingHunterId: null });
  });

  // Play again
  document.getElementById('btn-host-play-again').addEventListener('click', async () => {
    if (!isHost()) return;
    await updateRoom(currentRoomCode, { phase: 'lobby' });
  });
});
