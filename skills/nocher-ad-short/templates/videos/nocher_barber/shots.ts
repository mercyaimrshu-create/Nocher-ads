// Timeline (voice-driven, from noocher-ad/barber/voice/build_timeline.py) -> shots, cameras, expressions per frame.
import * as THREE from "three";
import TL from "./timeline.json";
import type { MascotExpr, OwnerExpr } from "../nocher/cast";

export type Who = "O" | "N" | "F" | "-";
export type Line = { i: number; who: Who; cap: string; a: number; b: number; shot: string; oe: OwnerExpr; ne: MascotExpr; fe: string; env: number[] };
export const LINES = TL.lines as unknown as Line[];
export const TOTAL: number = TL.total;
export const WIDE = TL.wide as [number, number];
export const PULL = TL.pull as [number, number];
export const CARD = TL.card as [number, number];

// world layout
export const OWNER_POS = new THREE.Vector3(-0.72, 0, 0.9), OWNER_YAW = 0.55;
export const MASCOT_POS = new THREE.Vector3(0.74, 0, 0.9), MASCOT_YAW = -0.55;
const H = new THREE.Vector3(-0.72, 0.71, 0.9);   // owner head centre
const M = new THREE.Vector3(0.74, 0.5, 0.9);     // mascot face centre
const O = OWNER_POS;
// court (scene B): both stand at the centre circle, turned a little toward each other
export const GUY_B = new THREE.Vector3(-0.36, 0, 0.5), GUY_B_YAW = 0.32;
export const FRIEND_B = new THREE.Vector3(0.36, 0, 0.5), FRIEND_B_YAW = -0.32;
/** barbershop layout (scene B) */
export const CHAIR_SEAT = 0.55, BARBER_POS = new THREE.Vector3(0.55, 0, -0.25), BARBER_YAW = 0.6, BARBER_S = 1.12;
export const CUBE_POS = new THREE.Vector3(0.95, 0.86, 0.3), CUBE_YAW = -0.6;
const GH = new THREE.Vector3(0, CHAIR_SEAT + 0.71, 0);                       // guy head centre
const BH = new THREE.Vector3(0.55, 1.17 * 1.12 + 0.02, -0.25);              // barber head centre
const CUBE = new THREE.Vector3(0.95, 0.86 + 0.15, 0.3);                      // cube face
const HB = new THREE.Vector3(-0.36, 1.17, 0.5), HF = new THREE.Vector3(0.36, 1.17, 0.5);
/** the lone ball: starts high when the court appears and bounces itself to a stop (same law in the mix) */
export const BALL_X = 1.15, BALL_Z = -0.7, BALL_R = 0.13;
export const ballHeight = (sec: number) => {
  let t = sec, T = 0.82, H = 1.15;
  while (T > 0.1) { if (t < T) { const u = t / T; return BALL_R + 4 * H * u * (1 - u); } t -= T; T *= 0.82; H *= 0.82 * 0.82; }
  return BALL_R;
};

type Cam = { tgt: THREE.Vector3; yaw: number; dist: number; dh: number; fov: number; roll?: number; push?: number; focus?: THREE.Vector3; blur: number };
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const D = (deg: number) => (deg * Math.PI) / 180;
const CAMS: Record<string, Cam> = {
  O_CU:   { tgt: H.clone().add(v(0, -0.04, 0)), yaw: 40, dist: 1.9, dh: 0.03, fov: 30, blur: 13 },
  O_CU2:  { tgt: H.clone().add(v(0, -0.03, 0)), yaw: 30, dist: 1.5, dh: 0.0, fov: 28, roll: -3, blur: 14 },
  O_MS:   { tgt: O.clone().add(v(0, 0.45, 0.1)), yaw: 26, dist: 3.1, dh: 0.1, fov: 30, focus: H, blur: 10 },
  O_LOW:  { tgt: H.clone(), yaw: 46, dist: 1.9, dh: -0.38, fov: 32, blur: 12 },
  O_HAND: { tgt: H.clone().add(v(0.12, -0.14, 0.05)), yaw: 52, dist: 2.3, dh: 0.02, fov: 32, focus: H, blur: 12 },
  O_YES:  { tgt: O.clone().add(v(0, 0.58, 0)), yaw: 34, dist: 2.9, dh: -0.12, fov: 33, focus: H, blur: 10 },
  O_TURN: { tgt: H.clone().add(v(0, -0.03, 0)), yaw: 14, dist: 1.85, dh: 0.02, fov: 28, blur: 14 },
  O_AWE:  { tgt: H.clone().add(v(0, 0.04, 0)), yaw: 30, dist: 1.75, dh: -0.42, fov: 34, push: 0.12, blur: 13 },
  N_ECU:  { tgt: M.clone().add(v(0, 0.02, 0)), yaw: -27, dist: 2.2, dh: 0.03, fov: 30, blur: 13 },
  N_TILT: { tgt: M.clone().add(v(0, 0.02, 0)), yaw: -20, dist: 2.2, dh: -0.05, fov: 28, roll: 7, blur: 14 },
  N_FULL: { tgt: M.clone().add(v(0, -0.14, 0)), yaw: -36, dist: 2.9, dh: 0.15, fov: 30, focus: M, blur: 10 },
  N_GUILT:{ tgt: M.clone().add(v(0, 0.03, 0)), yaw: -30, dist: 2.5, dh: 0.0, fov: 30, push: 0.28, blur: 14 },
  WIDE:   { tgt: v(0, 0.42, 0.9), yaw: 0, dist: 3.9, dh: 0.8, fov: 46, blur: 4 },
  BUB:    { tgt: H.clone().add(v(0.04, 0.1, 0)), yaw: 22, dist: 3.6, dh: 0.1, fov: 34, push: 0.05, focus: H, blur: 8 },
  COURT_WIDE: { tgt: v(0.2, 0.5, -0.4), yaw: 24, dist: 8.5, dh: 4.6, fov: 42, push: 0.04, focus: v(0, 0.6, 0.5), blur: 0 },
  BALL:   { tgt: v(1.1, 0.45, -0.7), yaw: 22, dist: 2.0, dh: -0.1, fov: 32, push: 0.06, focus: v(1.15, 0.3, -0.7), blur: 10 },
  C_TWO:  { tgt: v(0, 1.05, 0.5), yaw: 0, dist: 3.3, dh: 0.1, fov: 34, push: 0.04, focus: v(0, 1.05, 0.5), blur: 7 },
  C_GUY:  { tgt: HB.clone().add(v(0, -0.06, 0)), yaw: 26, dist: 1.9, dh: 0.0, fov: 30, focus: HB, blur: 12 },
  C_FRIEND: { tgt: HF.clone().add(v(0, -0.06, 0)), yaw: -26, dist: 1.9, dh: 0.0, fov: 30, focus: HF, blur: 12 },
  // scene B: barbershop. Guy in the chair at the origin facing +z, barber standing behind his left shoulder,
  // the Nocher cube on the side counter to the guy's left (+x)
  B_WIDE:   { tgt: v(0.15, 1.0, 0), yaw: 24, dist: 4.3, dh: 0.55, fov: 42, push: 0.06, focus: v(0, 1.15, 0), blur: 4 },
  B_GUY:    { tgt: GH.clone().add(v(0, -0.05, 0)), yaw: 8, dist: 1.9, dh: 0.0, fov: 30, focus: GH, blur: 12 },
  B_BARBER: { tgt: BH.clone().add(v(0, -0.05, 0)), yaw: 6, dist: 1.8, dh: -0.04, fov: 30, focus: BH, blur: 12 },
  B_CHOP:   { tgt: v(0.1, 1.32, 0), yaw: 12, dist: 1.6, dh: 0.05, fov: 34, push: 0.1, focus: v(0.1, 1.28, -0.1), blur: 9 },
  B_REVEAL: { tgt: GH.clone().add(v(0, 0.02, 0)), yaw: 0, dist: 1.5, dh: 0.0, fov: 28, push: 0.16, focus: GH, blur: 14 },
  B_PROUD:  { tgt: v(0.38, 1.18, -0.15), yaw: 24, dist: 2.4, dh: -0.05, fov: 32, push: 0.05, focus: BH, blur: 10 },
  B_GUY2:   { tgt: GH.clone().add(v(0.02, -0.04, 0)), yaw: 20, dist: 1.65, dh: 0.0, fov: 30, focus: GH, blur: 13 },
  B_MASCOT: { tgt: CUBE.clone(), yaw: -34, dist: 1.05, dh: 0.05, fov: 30, push: 0.08, focus: CUBE, blur: 13 },
  CARD:   { tgt: v(0, 0.72, 0.55), yaw: 0, dist: 2.9, dh: 0.2, fov: 30, push: 0.06, focus: v(0, 0.95, 0.55), blur: 7 },
  HERO:   { tgt: v(0, 0.15, -0.3), yaw: 0, dist: 3.5, dh: 2.3, fov: 46, push: 0.1, focus: v(0, 0.3, 0.9), blur: 3 },
};

type Seg = { a: number; b: number; shot: string; line: Line };
export const SEGS: Seg[] = (() => {
  const s: Seg[] = [];
  // a line starts its shot 3 frames before its voice; after a long silence (> 0.8 s) the cut comes early, so the
  // silence plays on the listener's face (the 1 s stare before "Үгүй.")
  const start = (k: number) => {
    if (k === 0) return 0;
    const l = LINES[k], p = LINES[k - 1];
    return l.a - p.b > 24 ? p.b + 6 : l.a - 3;
  };
  LINES.forEach((l, k) => {
    const a = start(k);
    const b = k + 1 < LINES.length ? start(k + 1) : PULL[0];
    const sp = (l as Line & { split?: [number, string] }).split;
    if (sp) { s.push({ a, b: l.a + sp[0] - 3, shot: l.shot, line: l }); s.push({ a: l.a + sp[0] - 3, b, shot: sp[1], line: l }); }
    else s.push({ a, b, shot: l.shot, line: l });
  });
  s.push({ a: PULL[0], b: TOTAL, shot: "PULL", line: LINES[LINES.length - 1] });
  return s;
})();
export const segAt = (f: number) => SEGS.find((s) => f >= s.a && f < s.b) ?? SEGS[SEGS.length - 1];

const ss = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (t * 6 - 15) + 10); };
const place = (c: Cam, k: number) => {
  const dist = c.dist * (1 - (c.push ?? 0.05) * k);
  const pos = c.tgt.clone().add(v(Math.sin(D(c.yaw)) * dist, c.dh, Math.cos(D(c.yaw)) * dist));
  return pos;
};
export type CamState = { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number; focus: THREE.Vector3; blur: number };
export const camAt = (f: number): CamState => {
  const s = segAt(f);
  const k = (f - s.a) / Math.max(1, s.b - s.a);
  if (s.shot === "PULL") {
    const w = CAMS.B_WIDE, p0 = place(w, 1), t = ss((f - PULL[0]) / 70);
    const p1 = v(0, 4.2, 6.0), l1 = v(0, 0.5, 0);
    return { pos: p0.lerp(p1, t), look: w.tgt.clone().lerp(l1, t), fov: 46, roll: 0, focus: w.tgt.clone().lerp(l1, t), blur: 4 * (1 - t) };
  }
  const c = CAMS[s.shot];
  // "Тийм ээ!" gets a 6-frame decaying flip-shake on its first word
  let roll = c.roll ?? 0;
  if (s.shot === "O_YES") { const d = f - s.line.a; if (d >= 0 && d < 7) roll += (d % 2 ? -1 : 1) * 1.6 * (1 - d / 7); }
  if (s.shot === "B_CHOP") roll += 0.9 * Math.sin(f * 2.7) + 0.6 * Math.sin(f * 4.1);
  return { pos: place(c, k), look: c.tgt.clone(), fov: c.fov, roll: D(roll), focus: (c.focus ?? c.tgt).clone(), blur: c.blur };
};

/** who is talking at f and how open the mouth is */
export const talkAt = (f: number) => {
  const l = LINES.find((x) => f >= x.a && f < x.b && x.who !== "-");
  if (!l) return { who: null as null | Who, amt: 0 };
  return { who: l.who, amt: l.env[Math.min(l.env.length - 1, f - l.a)] ?? 0 };
};

/** deterministic blinks: every 55-110 frames, 4 frames long */
export const blinkAt = (f: number, seed: number) => {
  let t = 12 + seed * 17;
  while (t + 4 < f) t += 55 + ((t * 7919 + seed * 104729) % 56);
  const d = f - t;
  return d >= 0 && d < 4 ? [0.5, 1, 1, 0.5][d] : 0;
};

/** the phone screen switches to the clean NoOcher schedule on the reveal line ("Очер байхгүй. Маргааш 11:00...") */
export const REVEAL: number = (TL as { reveal_f: number }).reveal_f;

/** the booking card pops in on "Захиалагдсан байна" and flips on "Найз охин" */
export const CARD_IN: number = (TL as { card_in: number }).card_in;
export const FLIP: number = (TL as { flip: number }).flip;
export const CARD_POS = new THREE.Vector3(0, 0.95, 0.55);

export const SCENE_B: number = (TL as { scene_b: number }).scene_b;
export const BUB_A: number[] = (TL as unknown as { bub_a: number[] }).bub_a;
export const BUB_B: number[] = (TL as unknown as { bub_b: number[] }).bub_b;
export const TITLE: [number, number] = (TL as unknown as { title: [number, number] }).title;

/** clipper run [start, end); the botched haircut shows from RUIN (the reveal cut) on */
export const CHOP = (TL as unknown as { chop: [number, number] }).chop;
export const RUIN: number = (TL as unknown as { ruin: number }).ruin;
export const TAPS: number[] = (TL as unknown as { taps: number[] }).taps;
