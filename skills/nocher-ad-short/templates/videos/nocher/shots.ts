// Timeline (voice-driven, from noocher-ad/voice/build_timeline.py) -> shots, cameras, expressions per frame.
import * as THREE from "three";
import TL from "./timeline.json";
import type { MascotExpr, OwnerExpr } from "./cast";

export type Line = { i: number; who: "O" | "N"; cap: string; a: number; b: number; shot: string; oe: OwnerExpr; ne: MascotExpr; env: number[] };
export const LINES = TL.lines as Line[];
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
  O_TURN: { tgt: H.clone().add(v(0, -0.03, 0)), yaw: 14, dist: 1.6, dh: 0.02, fov: 28, blur: 14 },
  O_AWE:  { tgt: H.clone().add(v(0, 0.04, 0)), yaw: 30, dist: 1.75, dh: -0.42, fov: 34, push: 0.12, blur: 13 },
  N_ECU:  { tgt: M.clone().add(v(0, 0.02, 0)), yaw: -27, dist: 2.2, dh: 0.03, fov: 30, blur: 13 },
  N_TILT: { tgt: M.clone().add(v(0, 0.02, 0)), yaw: -20, dist: 2.2, dh: -0.05, fov: 28, roll: 7, blur: 14 },
  N_FULL: { tgt: M.clone().add(v(0, -0.14, 0)), yaw: -36, dist: 2.9, dh: 0.15, fov: 30, focus: M, blur: 10 },
  N_GUILT:{ tgt: M.clone().add(v(0, 0.03, 0)), yaw: -30, dist: 2.5, dh: 0.0, fov: 30, push: 0.28, blur: 14 },
  WIDE:   { tgt: v(0, 0.42, 0.9), yaw: 0, dist: 3.9, dh: 0.8, fov: 46, blur: 4 },
  HERO:   { tgt: v(0, 0.15, -0.3), yaw: 0, dist: 3.5, dh: 2.3, fov: 46, push: 0.1, focus: v(0, 0.3, 0.9), blur: 3 },
};

type Seg = { a: number; b: number; shot: string; line: Line };
export const SEGS: Seg[] = (() => {
  const s: Seg[] = [];
  LINES.forEach((l, k) => {
    const a = k === 0 ? 0 : l.a - 3;
    const b = k + 1 < LINES.length ? LINES[k + 1].a - 3 : PULL[0];
    if (k === 12) { s.push({ a, b: WIDE[0], shot: l.shot, line: l }); s.push({ a: WIDE[0], b, shot: "WIDE", line: l }); }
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
    const w = CAMS.WIDE, p0 = place(w, 0), t = ss((f - PULL[0]) / 70);
    const p1 = v(0, 6.2, 6.4), l1 = v(0, 0, -1.1);
    return { pos: p0.lerp(p1, t), look: w.tgt.clone().lerp(l1, t), fov: 46, roll: 0, focus: w.tgt.clone().lerp(l1, t), blur: 4 * (1 - t) };
  }
  const c = CAMS[s.shot];
  // "Тийм ээ!" gets a 6-frame decaying flip-shake on its first word
  let roll = c.roll ?? 0;
  if (s.shot === "O_YES") { const d = f - s.line.a; if (d >= 0 && d < 7) roll += (d % 2 ? -1 : 1) * 1.6 * (1 - d / 7); }
  return { pos: place(c, k), look: c.tgt.clone(), fov: c.fov, roll: D(roll), focus: (c.focus ?? c.tgt).clone(), blur: c.blur };
};

/** who is talking at f and how open the mouth is */
export const talkAt = (f: number) => {
  const l = LINES.find((x) => f >= x.a && f < x.b);
  if (!l) return { who: null as null | "O" | "N", amt: 0 };
  return { who: l.who, amt: l.env[Math.min(l.env.length - 1, f - l.a)] ?? 0 };
};

/** deterministic blinks: every 55-110 frames, 4 frames long */
export const blinkAt = (f: number, seed: number) => {
  let t = 12 + seed * 17;
  while (t + 4 < f) t += 55 + ((t * 7919 + seed * 104729) % 56);
  const d = f - t;
  return d >= 0 && d < 4 ? [0.5, 1, 1, 0.5][d] : 0;
};

/** the phone screen switches to the clean NoOcher schedule on the reveal line ("Хүн бүр сул цагаа...") */
export const REVEAL = LINES[15].a - 3;
