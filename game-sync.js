import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getDatabase, ref, set, get, update, onValue } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';

let db = null;
let unsubscribeRoom = null;

export function initSync() {
  if (!isFirebaseConfigured()) {
    return false;
  }
  const app = initializeApp(firebaseConfig);
  db = getDatabase(app);
  return true;
}

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function getOrCreatePlayerId() {
  let id = null;
  try { id = localStorage.getItem('ww_player_id'); } catch (e) {}
  if (!id) {
    id = 'p_' + Math.random().toString(36).slice(2, 10);
    try { localStorage.setItem('ww_player_id', id); } catch (e) {}
  }
  return id;
}

export async function createRoom(hostName, playerId, onRoomUpdate) {
  if (!db) throw new Error('ยังไม่ได้ตั้งค่า Firebase Config ในไฟล์ js/firebase-config.js');
  const code = generateRoomCode();
  const roomRef = ref(db, `rooms/${code}`);

  const initialData = {
    code,
    hostId: playerId,
    phase: 'lobby',
    dayNumber: 1,
    dayDuration: 120,
    createdAt: Date.now(),
    roleCounts: {
      werewolf: 1,
      alpha_wolf: 0,
      seer: 1,
      bodyguard: 1,
      witch: 1,
      hunter: 0,
      cupid: 0,
      jester: 0,
      villager: 1
    },
    players: {
      [playerId]: {
        id: playerId,
        name: hostName,
        isHost: true,
        alive: true,
        ready: false,
        roleId: null,
        loverId: null,
        joinedAt: Date.now()
      }
    },
    nightQueue: [],
    nightStepIdx: 0,
    nightActions: {},
    votes: {},
    logs: []
  };

  await set(roomRef, initialData);
  subscribeRoom(code, onRoomUpdate);
  return code;
}

export async function joinRoom(rawCode, playerName, playerId, onRoomUpdate) {
  if (!db) throw new Error('ยังไม่ได้ตั้งค่า Firebase Config ในไฟล์ js/firebase-config.js');
  const code = rawCode.trim().toUpperCase();
  const roomRef = ref(db, `rooms/${code}`);
  const snap = await get(roomRef);

  if (!snap.exists()) {
    throw new Error(`ไม่พบห้องรหัส "${code}" กรุณาตรวจสอบรหัสอีกครั้ง`);
  }

  const room = snap.val();
  const existing = room.players && room.players[playerId];

  if (!existing && room.phase !== 'lobby') {
    throw new Error('ห้องนี้เริ่มเกมไปแล้ว ไม่สามารถเข้าร่วมกลางคันได้');
  }

  if (!existing) {
    await set(ref(db, `rooms/${code}/players/${playerId}`), {
      id: playerId,
      name: playerName,
      isHost: false,
      alive: true,
      ready: false,
      roleId: null,
      loverId: null,
      joinedAt: Date.now()
    });
  } else if (existing.name !== playerName && room.phase === 'lobby') {
    await update(ref(db, `rooms/${code}/players/${playerId}`), { name: playerName });
  }

  subscribeRoom(code, onRoomUpdate);
  return code;
}

export function subscribeRoom(code, callback) {
  if (unsubscribeRoom) unsubscribeRoom();
  const roomRef = ref(db, `rooms/${code}`);
  unsubscribeRoom = onValue(roomRef, snapshot => {
    if (snapshot.exists()) {
      callback(snapshot.val());
    }
  });
}

export async function updateRoom(code, patch) {
  if (!db) return;
  await update(ref(db, `rooms/${code}`), patch);
}

export async function setRoomPath(code, subPath, value) {
  if (!db) return;
  await set(ref(db, `rooms/${code}/${subPath}`), value);
}

export function disconnectRoom() {
  if (unsubscribeRoom) {
    unsubscribeRoom();
    unsubscribeRoom = null;
  }
}
