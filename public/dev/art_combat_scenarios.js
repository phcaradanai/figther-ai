// ============================================================================
// Named Combat & Golden Scene Test Scenarios for /dev/art-combat-lab.html
//
// Keeps existing Sky Temple duel scenarios (hit, block, miss, attack2_hit)
// and adds Golden Glade diorama showcase, duel, and playable sandbox.
// ============================================================================

export const DUEL_CAMERA = Object.freeze({
  mapId: 'sky_temple',
  fov: 22,
  pitch: 0.62,
  camDist: 41,
  target: [0, 0.35, 0]
});

export const SCENARIO_ORDER = [
  'golden_duel',
  'golden_playable',
  'golden_showcase',
  'hit',
  'block',
  'miss',
  'attack2_hit'
];

const KNIGHT_START = Object.freeze({
  x: 0.62,
  y: 0,
  z: -0.62,
  facing: (3 * Math.PI) / 4 // 135 deg: faces screen-left so left-arm blue shield faces camera
});

export const SCENARIOS = {
  golden_duel: {
    id: 'golden_duel',
    mapId: 'golden_glade',
    label: 'Golden Glade · Duel',
    desc: 'Golden Scene ทุ่งแสงทอง: Knight vs Ninja ประลองกลางลานศิลาและทุ่งหญ้า (ท่ายืน, พุ่งฟัน, สัมผัสเป้า)',
    length: 1.25,
    standTime: 0.15,
    swingAt: 0.30,
    contactAt: 0.42,
    inspectContactTime: 0.44,
    knightStart: { x: 0.85, y: 0, z: -0.85, facing: (3 * Math.PI) / 4 },
    ninjaStart: { x: -0.85, y: 0, z: 0.85, facing: -Math.PI / 4 },
    outcome: 'hit',
    ninjaGuarding: false,
    damage: 11,
    knockback: 3.5 * 0.85,
    lunge: 2.4,
    stunSec: 0.38,
    knightHitStopMs: 70,
    ninjaHitStopMs: 75
  },

  golden_playable: {
    id: 'golden_playable',
    mapId: 'golden_glade',
    playable: true,
    label: 'Golden Glade · Playable',
    desc: 'โหมดบังคับเล่นจริงใน Golden Scene: WASD เดิน · J ฟันคอมโบ · K กระโดด · L ป้องกัน ทดสอบเงา การเคลื่อนไหว และการอ่านซิลูเอต',
    length: 1.25,
    standTime: 0.0,
    swingAt: 99,
    contactAt: 99,
    inspectContactTime: 0.0,
    knightStart: { x: 1.2, y: 0, z: -1.2, facing: (3 * Math.PI) / 4 },
    ninjaStart: { x: -1.6, y: 0, z: 1.6, facing: -Math.PI / 4 },
    outcome: 'playable',
    ninjaGuarding: false,
    damage: 11,
    knockback: 3.5 * 0.85,
    lunge: 2.4,
    stunSec: 0.38,
    knightHitStopMs: 70,
    ninjaHitStopMs: 75
  },

  golden_showcase: {
    id: 'golden_showcase',
    mapId: 'golden_glade',
    showcaseWalk: true,
    label: 'Golden Glade · Walk',
    desc: 'Golden Scene เดินสำรวจและหมุนตรวจวัสดุ: ทดสอบการแยกผิวโลหะ/ผ้า/หนัง/ผิวหนัง กับแสงแดดและเงาเย็น',
    length: 2.4,
    standTime: 0.40,
    swingAt: 99,
    contactAt: 99,
    inspectContactTime: 1.20,
    knightStart: { x: 0.7, y: 0, z: -0.7, facing: (3 * Math.PI) / 4 },
    ninjaStart: { x: -1.25, y: 0, z: 1.25, facing: -Math.PI / 4 },
    outcome: 'none',
    ninjaGuarding: false
  },

  hit: {
    id: 'hit',
    mapId: 'sky_temple',
    label: 'โดน · Hit',
    desc: 'Knight ฟันท่าแรก (attack1) ระยะ 1.75u เข้าตัว Ninja เต็มเป้า (ดาเมจ 11, hit-stop, กระเด็น)',
    length: 1.25,
    standTime: 0.15,
    swingAt: 0.30,
    contactAt: 0.42,
    inspectContactTime: 0.44,
    knightStart: KNIGHT_START,
    ninjaStart: {
      x: -0.62,
      y: 0,
      z: 0.62,
      facing: -Math.PI / 4
    },
    outcome: 'hit',
    ninjaGuarding: false,
    damage: 11,
    knockback: 3.5 * 0.85,
    lunge: 2.4,
    stunSec: 0.38,
    knightHitStopMs: 70,
    ninjaHitStopMs: 75
  },

  block: {
    id: 'block',
    mapId: 'sky_temple',
    label: 'บล็อก · Block',
    desc: 'Knight ฟันท่าแรกใส่ Ninja ที่ตั้งรับ (guard) ระยะ 1.75u: ลดดาเมจเหลือ chip 2, วงบล็อกสีฟ้า, ถอยเล็กน้อย',
    length: 1.25,
    standTime: 0.15,
    swingAt: 0.30,
    contactAt: 0.42,
    inspectContactTime: 0.44,
    knightStart: KNIGHT_START,
    ninjaStart: {
      x: -0.62,
      y: 0,
      z: 0.62,
      facing: -Math.PI / 4
    },
    outcome: 'block',
    ninjaGuarding: true,
    chipDamage: 2,
    knockback: 3.5 * 0.85,
    blockPush: 3.5 * 0.85 * 0.35,
    lunge: 2.4,
    knightHitStopMs: 90,
    ninjaHitStopMs: 60
  },

  miss: {
    id: 'miss',
    mapId: 'sky_temple',
    label: 'พลาด · Miss',
    desc: 'Knight ฟันท่าแรกนอกระยะ 3.14u (> 2.3u) วืดไม่โดน Ninja: มีเฉพาะแนวฟัน, ไม่มีแฟลชโดนหรือ hit-stop',
    length: 1.25,
    standTime: 0.15,
    swingAt: 0.30,
    contactAt: 0.42,
    inspectContactTime: 0.44,
    knightStart: KNIGHT_START,
    ninjaStart: {
      x: -1.60,
      y: 0,
      z: 1.60,
      facing: -Math.PI / 4
    },
    outcome: 'miss',
    ninjaGuarding: false,
    lunge: 2.4
  },

  attack2_hit: {
    id: 'attack2_hit',
    mapId: 'sky_temple',
    label: 'ฟันสวน · attack2',
    desc: 'เทียบ attack2 เดิม (A/B) กับฉบับแก้ attack2_ik_r2 (C): สัมผัสเป้า 0.40s (clip 0.100s) และคืนท่า 0.67s (clip 0.367s)',
    comboStep: 2,
    swingDuration: 0.42,
    length: 1.25,
    standTime: 0.15,
    swingAt: 0.30,
    contactAt: 0.40,
    inspectContactTime: 0.40,
    inspectRecoveryTime: 0.667,
    knightStart: KNIGHT_START,
    ninjaStart: {
      x: -0.62,
      y: 0,
      z: 0.62,
      facing: -Math.PI / 4
    },
    outcome: 'hit',
    ninjaGuarding: false,
    damage: 11,
    knockback: 3.5 * 0.85,
    lunge: 2.4,
    stunSec: 0.38,
    knightHitStopMs: 70,
    ninjaHitStopMs: 75
  }
};
