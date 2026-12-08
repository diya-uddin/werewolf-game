export const ROLES = {
  werewolf: {
    id: 'werewolf',
    name: 'หมาป่า',
    en: 'Werewolf',
    team: 'wolf',
    teamLabel: 'ฝ่ายหมาป่า',
    icon: 'flame',
    color: 'text-red-400',
    bg: 'bg-red-500/20 border-red-500/40',
    badge: 'bg-red-500/20 text-red-300 border border-red-500/30',
    desc: 'ตื่นในตอนกลางคืนพร้อมฝูงหมาป่า เพื่อเลือกสังหารผู้เล่น 1 คน ชนะเมื่อจำนวนหมาป่าเท่ากับหรือมากกว่าผู้เล่นที่เหลือ'
  },
  alpha_wolf: {
    id: 'alpha_wolf',
    name: 'อัลฟ่าหมาป่า',
    en: 'Alpha Wolf',
    team: 'wolf',
    teamLabel: 'ฝ่ายหมาป่า',
    icon: 'crown',
    color: 'text-rose-400',
    bg: 'bg-rose-600/20 border-rose-500/50',
    badge: 'bg-rose-500/20 text-rose-300 border border-rose-500/30',
    desc: 'จ่าฝูงหมาป่า! 1 ครั้งต่อเกม สามารถเลือก "เปลี่ยนเหยื่อให้กลายเป็นหมาป่า" แทนการสังหารในคืนนั้นได้'
  },
  seer: {
    id: 'seer',
    name: 'ผู้หยั่งรู้',
    en: 'Seer',
    team: 'village',
    teamLabel: 'ฝ่ายชาวบ้าน',
    icon: 'eye',
    color: 'text-sky-400',
    bg: 'bg-sky-500/20 border-sky-500/40',
    badge: 'bg-sky-500/20 text-sky-300 border border-sky-500/30',
    desc: 'ทุกคืนสามารถเลือกตรวจสอบผู้เล่น 1 คน เพื่อรู้ว่าคนคนนั้นเป็น "ฝ่ายหมาป่า" หรือ "ฝ่ายชาวบ้าน"'
  },
  bodyguard: {
    id: 'bodyguard',
    name: 'ผู้พิทักษ์',
    en: 'Bodyguard',
    team: 'village',
    teamLabel: 'ฝ่ายชาวบ้าน',
    icon: 'shield',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/20 border-emerald-500/40',
    badge: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
    desc: 'ทุกคืนสามารถเลือกปกป้องผู้เล่น 1 คน (รวมถึงตัวเอง) ไม่ให้ถูกหมาป่าสังหาร ห้ามปกป้องคนเดิม 2 คืนติดกัน'
  },
  witch: {
    id: 'witch',
    name: 'แม่มด',
    en: 'Witch',
    team: 'village',
    teamLabel: 'ฝ่ายชาวบ้าน',
    icon: 'flask-conical',
    color: 'text-purple-400',
    bg: 'bg-purple-500/20 border-purple-500/40',
    badge: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
    desc: 'มียา 2 ขวดตลอดเกม: ยาชุบชีวิต (ช่วยเหยื่อที่ถูกหมาป่ากัดคืนนั้น) และยาพิษ (สังหารใครก็ได้ 1 คน)'
  },
  hunter: {
    id: 'hunter',
    name: 'นายพราน',
    en: 'Hunter',
    team: 'village',
    teamLabel: 'ฝ่ายชาวบ้าน',
    icon: 'crosshair',
    color: 'text-amber-400',
    bg: 'bg-amber-500/20 border-amber-500/40',
    badge: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
    desc: 'หากถูกหมาป่าสังหารหรือถูกชาวบ้านโหวตออก สามารถยิงปืนเลือกผู้เล่นอีก 1 คนให้ตายตามไปได้ทันที!'
  },
  cupid: {
    id: 'cupid',
    name: 'กามเทพ',
    en: 'Cupid',
    team: 'village',
    teamLabel: 'ฝ่ายชาวบ้าน',
    icon: 'heart',
    color: 'text-pink-400',
    bg: 'bg-pink-500/20 border-pink-500/40',
    badge: 'bg-pink-500/20 text-pink-300 border border-pink-500/30',
    desc: 'เฉพาะคืนแรก: เลือกผู้เล่น 2 คนเป็น "คู่รัก" หากคนหนึ่งตาย อีกคนจะตรอมใจตายตามทันที'
  },
  jester: {
    id: 'jester',
    name: 'ตัวตลก',
    en: 'Jester',
    team: 'neutral',
    teamLabel: 'ฝ่ายอิสระ',
    icon: 'smile',
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/20 border-yellow-500/40',
    badge: 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30',
    desc: 'เป้าหมายเดียวคือปั่นประสาทให้ชาวบ้าน "โหวตประหารตัวเองในตอนกลางวัน" หากทำสำเร็จ จะชนะเกมทันที!'
  },
  villager: {
    id: 'villager',
    name: 'ชาวบ้าน',
    en: 'Villager',
    team: 'village',
    teamLabel: 'ฝ่ายชาวบ้าน',
    icon: 'user',
    color: 'text-slate-300',
    bg: 'bg-slate-600/20 border-slate-500/40',
    badge: 'bg-slate-700/60 text-slate-300 border border-slate-600',
    desc: 'ไม่มีสกิลตอนกลางคืน ใช้การสังเกต จับพิรุธ และพลังเสียงโหวตในตอนกลางวันเพื่อกำจัดหมาป่า'
  }
};

export function getRecommendedPreset(n) {
  const p = {
    werewolf: 1, alpha_wolf: 0, seer: 1, bodyguard: 1,
    witch: 0, hunter: 0, cupid: 0, jester: 0, villager: 0
  };
  if (n <= 5) {
    p.werewolf = 1; p.seer = 1; p.bodyguard = 1;
  } else if (n <= 7) {
    p.werewolf = 2; p.seer = 1; p.bodyguard = 1; p.witch = 1;
  } else if (n <= 9) {
    p.werewolf = 2; p.seer = 1; p.bodyguard = 1; p.witch = 1; p.hunter = 1;
  } else if (n <= 11) {
    p.werewolf = 2; p.alpha_wolf = 1; p.seer = 1; p.bodyguard = 1; p.witch = 1; p.hunter = 1; p.jester = 1;
  } else {
    p.werewolf = 2; p.alpha_wolf = 1; p.seer = 1; p.bodyguard = 1; p.witch = 1; p.hunter = 1; p.cupid = 1; p.jester = 1;
  }
  const used = Object.values(p).reduce((a, b) => a + b, 0);
  p.villager = Math.max(0, n - used);
  return p;
}
