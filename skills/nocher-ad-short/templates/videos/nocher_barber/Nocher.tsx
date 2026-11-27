// "Үсчин" (barber): Nocher ad (copied from ../nocher_date). Scene A = the phone world: the guy has a date in an hour,
// Nocher finds a barber with no queue at 18:00, booked in three taps (card pops). Hard cut to scene B = a barbershop:
// "just a light trim", clipper run, mirror-front reveal of the botched haircut, the proud barber ("my first customer!"),
// the Nocher cube on the counter: "I said no queue. I didn't say skilled."
// Post: lens blur (thin-lens DOF, reused from haircut) -> bloom (emissives) -> neutral tone map. MSAA 4.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Img, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { LensBlur } from "../haircut/lensblur";
import { ownerLogo, Owner, Mascot } from "../nocher/cast";
import { cardFront, panels, screenAfter, screenBefore } from "./ui";
import {
  FLIP, CARD, CARD_IN, CARD_POS, LINES, SCENE_B, TITLE, CHOP, RUIN, CHAIR_SEAT, BARBER_POS, BARBER_YAW, BARBER_S, CUBE_POS, CUBE_YAW, MASCOT_POS, MASCOT_YAW, OWNER_POS, OWNER_YAW, REVEAL, TOTAL, blinkAt, camAt, segAt, talkAt,
} from "./shots";

export const BARBER_FRAMES = TOTAL;
const FPS = 30;

// deterministic pseudo-random
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

class World {
  root = new THREE.Group();
  owner = new Owner();
  mascot = new Mascot();
  screen: THREE.MeshStandardMaterial;
  before: THREE.Texture; after: THREE.Texture;
  screenLight = new THREE.PointLight("#6f7dff", 2.0, 4, 1.5);
  blueLight = new THREE.PointLight("#cfdcff", 0, 2.5, 1.5);
  dust: THREE.Mesh[] = [];
  card = new THREE.Group();
  cardSpin = new THREE.Group();
  phone = new THREE.Group();
  court = new THREE.Group();
  guyT = new Owner();          // the same guy, seated in the barber chair
  barber = new Owner({ standing: true, shortHair: true, branded: false, skin: "#e0b38f", hair: "#3a2a20", cloth: "#2b2d33", clothDark: "#1c1d22" });
  mascotT = new Mascot();      // small, on the counter
  clipper = new THREE.Group();
  shards: THREE.Mesh[] = [];
  constructor() {
    this.root.add(this.phone, this.court);
    const r = this.phone;
    r.add(new THREE.HemisphereLight("#6a72b8", "#2a1a24", 1.1));
    const key = new THREE.DirectionalLight("#ffd2b4", 3.0);
    key.position.set(0.6, 3.4, 4.6); key.target.position.set(0, 0.4, 0.8);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
    const sc = key.shadow.camera as THREE.OrthographicCamera; sc.left = -3; sc.right = 3; sc.top = 3; sc.bottom = -3; sc.near = 0.5; sc.far = 12;
    r.add(key, key.target);
    const rim = new THREE.DirectionalLight("#8a98ff", 2.2); rim.position.set(2.5, 2.2, -3.5); r.add(rim);
    const warm = new THREE.PointLight("#ff9a55", 4, 6, 1.6); warm.position.set(-2.0, 1.3, 2.0); r.add(warm);
    this.screenLight.position.set(0, 0.35, 0.2); r.add(this.screenLight);
    this.blueLight.position.set(0.74, 0.6, 1.5); r.add(this.blueLight);
    // counter + giant phone
    const counter = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: "#2a1d22", roughness: 0.55 }));
    counter.rotation.x = -Math.PI / 2; counter.position.y = -0.13; counter.receiveShadow = true; r.add(counter);
    const phone = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.13, 5.3, 3, 0.06), new THREE.MeshStandardMaterial({ color: "#0b0b0e", roughness: 0.3, metalness: 0.4 }));
    phone.position.set(0, -0.065, -1.0); phone.receiveShadow = true; r.add(phone);
    this.before = screenBefore(); this.after = screenAfter();
    this.screen = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: this.before, emissiveIntensity: 0.75, roughness: 0.25 });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.99), this.screen);
    scr.rotation.x = -Math.PI / 2; scr.position.set(0, 0.002, -1.0); scr.receiveShadow = true; r.add(scr);
    // big Nocher screens behind
    panels().forEach((t, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 4.0), new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.55 }));
      m.position.set((i - 1) * 2.8, 2.0, -4.6 - Math.abs(i - 1) * 0.3); m.rotation.y = -(i - 1) * 0.22; r.add(m);
      const m2 = m.clone(); m2.position.set((i - 1) * 2.8 + (i - 1 || 1) * 1.3, 2.4, -8.5); m2.scale.setScalar(1.2); r.add(m2);
    });
    // vanity mirror bulbs (salon) on both sides, they turn into bokeh
    const bulb = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffd7a0", emissiveIntensity: 3.2 });
    const bg = new THREE.SphereGeometry(0.07, 10, 8);
    for (const sx of [-1, 1]) {
      const cx = sx * 3.7, cz = -3.0;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.6, 0.05), new THREE.MeshStandardMaterial({ color: "#151826", roughness: 0.15, metalness: 0.6 }));
      frame.position.set(cx, 1.5, cz - 0.06); frame.rotation.y = -sx * 0.5; r.add(frame);
      for (let k = 0; k < 6; k++) for (const side of [-1, 1]) {
        const b = new THREE.Mesh(bg, bulb); const lx = side * 0.92, ly = 0.35 + k * 0.45;
        b.position.set(cx + Math.cos(sx * 0.5) * lx, ly, cz + Math.sin(sx * 0.5) * lx); r.add(b);
      }
      for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(bg, bulb); const lx = -0.6 + k * 0.4; b.position.set(cx + Math.cos(sx * 0.5) * lx, 2.95, cz + Math.sin(sx * 0.5) * lx); r.add(b); }
    }
    // floating dust
    const dm = new THREE.MeshBasicMaterial({ color: "#ffd9b0" }), dg = new THREE.SphereGeometry(0.006, 6, 4);
    for (let i = 0; i < 70; i++) { const d = new THREE.Mesh(dg, dm); this.dust.push(d); r.add(d); }
    // booking card: two faces back to back, flips around Y
    const face = (t: THREE.Texture, back: boolean) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.5), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: new THREE.Color(0.93, 0.93, 0.93) }));
      if (back) m.rotation.y = Math.PI; return m;
    };
    this.cardSpin.add(face(cardFront(), false));
    this.card.add(this.cardSpin); this.card.position.copy(CARD_POS); r.add(this.card);
    // cast
    this.owner.root.position.copy(OWNER_POS); this.owner.root.rotation.y = OWNER_YAW; r.add(this.owner.root);
    this.mascot.root.position.copy(MASCOT_POS); this.mascot.root.rotation.y = MASCOT_YAW; r.add(this.mascot.root);
    // ---------------- scene B: barbershop (guy in the chair facing +z, barber behind, cube on the side counter) ----------------
    const c = this.court; c.visible = false;
    c.add(new THREE.HemisphereLight("#e8eeff", "#3a2e2a", 0.9));
    const keyB = new THREE.SpotLight("#fff1dc", 26, 12, 0.65, 0.6, 1.5); keyB.position.set(0.9, 4.0, 2.4); keyB.target.position.set(0, 1.0, 0);
    keyB.castShadow = true; keyB.shadow.mapSize.set(2048, 2048); keyB.shadow.bias = -0.0004; c.add(keyB, keyB.target);
    const rimB = new THREE.DirectionalLight("#9fc4ff", 1.6); rimB.position.set(-2.5, 2.5, -3); c.add(rimB);
    // checkered floor
    const fc = document.createElement("canvas"); fc.width = fc.height = 512; const fg = fc.getContext("2d")!;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { fg.fillStyle = (i + j) % 2 ? "#1c1c20" : "#e9e6e0"; fg.fillRect(i * 64, j * 64, 64, 64); }
    const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(6, 6);
    const floorB = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.35 }));
    floorB.rotation.x = -Math.PI / 2; floorB.receiveShadow = true; c.add(floorB);
    // back wall (behind the barber): teal tiles, a long mirror strip with bulbs, shelves of bottles
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ color: "#2f5d5a", roughness: 0.8 }));
    wall.position.set(0, 3, -2.2); wall.receiveShadow = true; c.add(wall);
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.3), new THREE.MeshStandardMaterial({ color: "#9fb3c4", roughness: 0.05, metalness: 0.9 }));
    mirror.position.set(0, 1.75, -2.18); c.add(mirror);
    const bulbB = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffe2b0", emissiveIntensity: 3.0 }), bgB = new THREE.SphereGeometry(0.055, 10, 8);
    for (let k = 0; k < 14; k++) { const bb = new THREE.Mesh(bgB, bulbB); bb.position.set(-2.0 + k * 0.31, 2.5, -2.12); c.add(bb); }
    const shelfM = new THREE.MeshStandardMaterial({ color: "#5a3a26", roughness: 0.6 });
    const sh = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.05, 0.25), shelfM); sh.position.set(0, 1.0, -2.07); c.add(sh);
    const botCols = ["#3c8dde", "#e24a4a", "#f2c14e", "#5bbf72", "#b07ad8"];
    for (let k = 0; k < 16; k++) { const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.16 + rnd(k) * 0.08, 8), new THREE.MeshStandardMaterial({ color: botCols[k % 5], roughness: 0.25 })); bt.position.set(-1.9 + k * 0.25, 1.1, -2.05); c.add(bt); }
    // barber pole (red/white/blue stripes, slowly turning)
    const pc = document.createElement("canvas"); pc.width = 128; pc.height = 512; const pg = pc.getContext("2d")!;
    pg.fillStyle = "#ffffff"; pg.fillRect(0, 0, 128, 512);
    for (let k = -4; k < 12; k++) { pg.fillStyle = k % 2 ? "#d42a2a" : "#2a4fd4"; pg.beginPath(); pg.moveTo(0, k * 64); pg.lineTo(128, k * 64 - 64); pg.lineTo(128, k * 64 - 40); pg.lineTo(0, k * 64 + 24); pg.fill(); }
    this.poleTex = new THREE.CanvasTexture(pc); this.poleTex.colorSpace = THREE.SRGBColorSpace; this.poleTex.wrapT = THREE.RepeatWrapping;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 20), new THREE.MeshStandardMaterial({ map: this.poleTex, emissive: "#ffffff", emissiveMap: this.poleTex, emissiveIntensity: 0.6 }));
    pole.position.set(-1.6, 1.7, -1.9); c.add(pole);
    // barber chair: chrome base, red leather seat + back, footrest
    const chrome = new THREE.MeshStandardMaterial({ color: "#c9ccd2", roughness: 0.2, metalness: 0.9 }), leather = new THREE.MeshStandardMaterial({ color: "#8e1f24", roughness: 0.45 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.05, 20), chrome); base.position.y = 0.025; c.add(base);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 12), chrome); post.position.y = 0.25; c.add(post);
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.12, 0.56, 2, 0.04), leather); seat.position.y = CHAIR_SEAT - 0.06; c.add(seat);
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.75, 0.1, 2, 0.04), leather); back.position.set(0, CHAIR_SEAT + 0.36, -0.27); back.rotation.x = -0.08; c.add(back);
    for (const sx of [-1, 1]) { const arm = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.06, 0.5, 2, 0.02), chrome); arm.position.set(sx * 0.31, CHAIR_SEAT + 0.2, 0); c.add(arm); }
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.18), chrome); foot.position.set(0, 0.22, 0.6); c.add(foot);
    [base, post, seat, back, foot].forEach((m) => { m.castShadow = m.receiveShadow = true; });
    // the guy in the chair, wrapped in a striped cape
    this.guyT.root.position.set(0, CHAIR_SEAT, 0); c.add(this.guyT.root);
    const cc = document.createElement("canvas"); cc.width = 256; cc.height = 64; const cg = cc.getContext("2d")!;
    for (let k = 0; k < 16; k++) { cg.fillStyle = k % 2 ? "#f4f4f6" : "#1d2a44"; cg.fillRect(k * 16, 0, 16, 64); }
    const capeT = new THREE.CanvasTexture(cc); capeT.colorSpace = THREE.SRGBColorSpace;
    const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.46, 0.78, 16, 1, true), new THREE.MeshStandardMaterial({ map: capeT, roughness: 0.7, side: THREE.DoubleSide, flatShading: true }));
    cape.position.set(0, CHAIR_SEAT + 0.12, 0.04); cape.castShadow = true; c.add(cape);
    // the barber, a head taller, clippers in his right hand
    this.barber.root.position.copy(BARBER_POS); this.barber.root.rotation.y = BARBER_YAW; this.barber.root.scale.setScalar(BARBER_S); c.add(this.barber.root);
    const clipBody = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.16, 0.045, 2, 0.015), new THREE.MeshStandardMaterial({ color: "#16171b", roughness: 0.35, metalness: 0.3 }));
    const clipHead = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.05), chrome); clipHead.position.y = -0.09;
    this.clipper.add(clipBody, clipHead); this.clipper.position.set(0, -0.26, 0.02); this.clipper.rotation.x = Math.PI; this.barber.armR.el.add(this.clipper);
    // side counter (guy's left) with the little Nocher cube on it
    const wood = new THREE.MeshStandardMaterial({ color: "#6b4630", roughness: 0.5 });
    const desk = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.86, 0.9), wood); desk.position.set(1.05, 0.43, 0.2); desk.castShadow = desk.receiveShadow = true; c.add(desk);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.03, 0.94), new THREE.MeshStandardMaterial({ color: "#f0ede8", roughness: 0.3 })); top.position.set(1.05, 0.875, 0.2); top.receiveShadow = true; c.add(top);
    const comb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.01, 0.03), new THREE.MeshStandardMaterial({ color: "#222" })); comb.position.set(1.1, 0.895, -0.05); comb.rotation.y = 0.4; c.add(comb);
    this.mascotT.root.scale.setScalar(0.3); this.mascotT.root.position.copy(CUBE_POS); this.mascotT.root.rotation.y = CUBE_YAW; c.add(this.mascotT.root);
    // hair shards that fly during the clipper run
    const shardM = new THREE.MeshStandardMaterial({ color: "#1d1b22", flatShading: true, roughness: 0.4 }), shardG = new THREE.TetrahedronGeometry(0.022, 0);
    for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(shardG, shardM); m.visible = false; this.shards.push(m); c.add(m); }
  }
  poleTex!: THREE.Texture;
  update(f: number) {
    const t = f / FPS, seg = segAt(f), l = seg.line, talk = talkAt(f);
    // owner head: looks at the mascot, turns to camera on "...Юу гэнээ?"
    let yaw = 0.3;
    if (seg.shot === "O_TURN") yaw = interpolate(f - seg.a, [2, 10], [0.3, -0.3], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    if (seg.shot === "O_AWE") yaw = 0.35;
    const frozen = (l as { frozen?: boolean }).frozen === true;
    this.owner.pose(l.oe, talk.who === "O" ? talk.amt : 0, yaw, frozen ? 0 : blinkAt(f, 1), frozen ? seg.a / FPS : t);
    const glow = interpolate(f, [REVEAL, REVEAL + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    this.mascot.pose(l.ne, talk.who === "N" ? talk.amt : 0, blinkAt(f, 2), t, glow);
    this.blueLight.intensity = glow * 2.4;
    const after = f >= REVEAL;
    this.screen.emissiveMap = after ? this.after : this.before;
    this.screen.emissiveIntensity = after ? 0.62 : 0.75;
    this.screenLight.color.set(after ? "#e8eeff" : "#6f7dff"); this.screenLight.intensity = after ? 2.6 : 1.8;
    // card: pops in, bobs, flips on "Найз охин"
    const pop = interpolate(f, [CARD_IN, CARD_IN + 9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => 1 - Math.pow(1 - x, 3) * (1 - 2.2 * x * (1 - x)) });
    this.card.scale.setScalar(Math.max(0.0001, pop));
    this.card.visible = f >= CARD_IN;
    this.card.position.y = CARD_POS.y + 0.02 * Math.sin(t * 1.6);
    const fl = interpolate(f, [FLIP, FLIP + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => x * x * (3 - 2 * x) });
    this.cardSpin.rotation.y = fl * Math.PI;
    this.cardSpin.position.z = 0.08 * Math.sin(fl * Math.PI);
    // ---- scene switch + court
    const B = f >= SCENE_B;
    this.phone.visible = !B; this.court.visible = B;
    if (B) {
      const ruined = f >= RUIN, chopping = f >= CHOP[0] && f < CHOP[1];
      this.guyT.setRuined(ruined);
      // the guy faces the camera (the mirror); on "...Ноочер." he turns slowly to the cube on the counter
      const turn = seg.shot === "B_GUY2" || seg.shot === "B_MASCOT" || seg.shot === "PULL" ? interpolate(f - (seg.shot === "B_GUY2" ? seg.a : 0), [4, 26], [0, 0.55], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
      const gExpr = chopping ? "worried" : l.oe;
      this.guyT.pose(gExpr, talk.who === "O" ? talk.amt : 0, seg.shot === "B_MASCOT" || seg.shot === "PULL" ? 0.55 : turn, ruined && seg.shot === "B_REVEAL" ? 0 : blinkAt(f, 3), t);
      // arms hidden under the cape
      for (const arm of [this.guyT.armL, this.guyT.armR]) arm.sh.visible = false;
      // barber: calm, then the clipper run (arm on the guy's head, buzzing), then proud with the clippers up
      const bExpr = seg.shot === "B_PROUD" || f >= RUIN ? "joy" : "calm";
      this.barber.pose(bExpr, talk.who === "F" ? talk.amt : 0, bExpr === "joy" ? 0.05 : -0.6, blinkAt(f, 4), t);
      if (chopping) this.barber.head.rotation.x += 0.22;
      if (chopping) {
        const k = f - CHOP[0];
        this.barber.armR.sh.rotation.set(-1.95 + 0.18 * Math.sin(k * 0.9), 0, -0.45 + 0.2 * Math.sin(k * 0.37)); this.barber.armR.el.rotation.x = -0.7;
        this.barber.armL.sh.rotation.set(-1.5, 0, -0.1); this.barber.armL.el.rotation.x = -0.8;
        this.clipper.position.x = 0.004 * Math.sin(f * 9);        // buzz
      } else if (bExpr === "joy") {
        this.barber.armR.sh.rotation.set(-2.7, 0, -0.2); this.barber.armR.el.rotation.x = -0.4;   // clippers raised, proud
      } else {
        this.barber.armR.sh.rotation.set(-0.9, 0, -0.15); this.barber.armR.el.rotation.x = -1.1;  // clippers ready at the chest
      }
      this.mascotT.pose(l.ne, talk.who === "N" ? talk.amt : 0, blinkAt(f, 5), t, 0);
      this.poleTex.offset.y = (t * 0.35) % 1;
      // hair shards: each born at the guy's head during the run, flies out and falls
      this.shards.forEach((m, i) => {
        const born = CHOP[0] + 4 + (i % 30) * 1.6 + Math.floor(i / 30) * 0.8, age = (f - born) / FPS;
        m.visible = age >= 0 && age < 1.4 && f < CHOP[1] + 30;
        if (!m.visible) return;
        const dx = (rnd(i) - 0.5) * 1.6, dz = rnd(i + 5) * 0.9 - 0.1, vy = 0.6 + rnd(i + 9) * 1.2;
        m.position.set(0.02 + (rnd(i + 3) - 0.5) * 0.2 + dx * age, CHAIR_SEAT + 0.92 + vy * age - 4.9 * age * age, dz * age);
        m.rotation.set(age * 9 + i, age * 7, 0);
      });
    }
    this.dust.forEach((d, i) => {
      const x = (rnd(i) - 0.5) * 5, z = (rnd(i + 99) - 0.5) * 5 - 0.5, y = 0.2 + ((rnd(i + 7) * 3 + t * (0.03 + rnd(i + 3) * 0.04)) % 2.8);
      d.position.set(x + 0.1 * Math.sin(t * 0.5 + i), y, z);
    });
  }
}

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.65, luminanceThreshold: 0.9, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: 0.65 });
  const mip = b.mipmapBlurPass; const set = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => set(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3();
const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene, gl, advance } = useThree();
  const world = useMemo(() => new World(), []);
  const lens = useMemo(() => new LensBlur({ maxCoC: 30, nearScale: 1.2 }), []);
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    const cam = camera as THREE.PerspectiveCamera;
    c.addPass(new RenderPass(scene, cam));
    c.addPass(new EffectPass(cam, lens.pre));
    c.addPass(new EffectPass(cam, lens.main));
    c.addPass(new EffectPass(cam, makeBloom(), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL })));
    const v = new THREE.Vector2(); gl.getSize(v); c.setSize(v.x, v.y);
    return c;
  }, [gl, scene, camera, lens]);
  useEffect(() => {
    gl.autoClear = false; gl.toneMapping = THREE.NoToneMapping;
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
    scene.background = new THREE.Color("#0a0c16"); scene.fog = new THREE.Fog("#0a0c16", 9, 22);
    return () => composer.dispose();
  }, [gl, scene, composer]);
  const sz = useMemo(() => new THREE.Vector2(), []);
  useFrame((_, delta) => {
    gl.getSize(sz);
    if (composer.inputBuffer.width !== Math.round(sz.x * gl.getPixelRatio())) composer.setSize(sz.x, sz.y);
    composer.render(delta);
  }, 1);
  const hold = useRef<number | null>(null);
  useLayoutEffect(() => { hold.current = delayRender(`date frame ${f}`); return () => { if (hold.current !== null) continueRender(hold.current); hold.current = null; }; }, [f]);
  useEffect(() => { advance(performance.now()); if (hold.current !== null) { continueRender(hold.current); hold.current = null; } }, [f, advance, composer]);

  world.update(f);
  const c = camAt(f), cam = camera as THREE.PerspectiveCamera;
  cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.rotateZ(c.roll);
  cam.fov = c.fov; cam.near = 0.05; cam.far = 60; cam.updateProjectionMatrix();
  cam.getWorldDirection(fwd);
  lens.focus = Math.max(0.2, c.focus.clone().sub(cam.position).dot(fwd));
  lens.cInf = c.blur;
  return <primitive object={world.root} dispose={null} />;
};

const useFonts = () => {
  const [ok, setOk] = useState(false);
  const [h] = useState(() => delayRender("nocher fonts"));
  useEffect(() => {
    const ff = new FontFace("MontserratX", `url(${staticFile("nocher/Montserrat.ttf")})`, { weight: "100 900" });
    ff.load().then((x) => { document.fonts.add(x); setOk(true); continueRender(h); }).catch(() => { setOk(true); continueRender(h); });
  }, [h]);
  return ok;
};

const Caption: React.FC = () => {
  const f = useCurrentFrame();
  const k = LINES.findIndex((l, i) => f >= l.a - 2 && f < Math.min(l.b + 10, (LINES[i + 1]?.a ?? 1e9) - 3));
  if (k < 0 || !LINES[k].cap) return null;
  const l = LINES[k], pop = interpolate(f - (l.a - 2), [0, 4], [0.92, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{
      position: "absolute", left: 70, right: 70, top: 1190, textAlign: "center", transform: `scale(${pop})`,
      fontFamily: "MontserratX, sans-serif", fontWeight: 800, fontSize: 66, lineHeight: 1.18, color: l.who === "N" ? "#dfe8ff" : "#ffffff",
      WebkitTextStroke: "10px #000", paintOrder: "stroke fill", textShadow: "0 4px 0 #000, 0 8px 18px rgba(0,0,0,0.45)",
    }}>{l.cap}</div>
  );
};

const Title: React.FC = () => {
  const f = useCurrentFrame();
  if (f < TITLE[0] || f >= TITLE[1]) return null;
  const o = interpolate(f, [TITLE[0], TITLE[0] + 4, TITLE[1] - 10, TITLE[1]], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 360, textAlign: "center", opacity: o, fontFamily: "MontserratX, sans-serif",
      fontWeight: 800, fontSize: 104, color: "#ffffff", letterSpacing: "-0.01em", textShadow: "0 6px 24px rgba(0,0,0,0.55)" }}>Баасан, 18:00</div>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  if (f < CARD[0]) return null;
  const d = f - CARD[0];
  const bg = interpolate(d, [0, 10], [0, 0.86], { extrapolateRight: "clamp" });
  const up = (o: number) => ({ opacity: interpolate(d, [o, o + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), transform: `translateY(${interpolate(d, [o, o + 10], [26, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)` });
  return (
    <AbsoluteFill style={{ background: `rgba(5,5,8,${bg})`, alignItems: "center", justifyContent: "center", fontFamily: "MontserratX, sans-serif", color: "#fff" }}>
      <Img src={staticFile("nocher/logo_white.png")} style={{ width: 640, ...up(3) }} />
      <div style={{ fontSize: 56, fontWeight: 600, marginTop: 30, color: "#e6e6ea", ...up(9) }}>Очергүй захиалга</div>
      <div style={{ fontSize: 44, fontWeight: 500, marginTop: 40, color: "#9aa0b2", ...up(15) }}>nocher.mn</div>
      <div style={{ fontSize: 50, fontWeight: 800, marginTop: 56, padding: "16px 44px", borderRadius: 60, background: "#ffffff", color: "#0a0a0a", ...up(21) }}>Тун удахгүй</div>
    </AbsoluteFill>
  );
};


/** hold rendering until the jacket logo texture is loaded */
export const useOwnerLogo = () => {
  const [h] = React.useState(() => delayRender("owner logo"));
  const [ok, setOk] = React.useState(false);
  React.useEffect(() => { const done = () => { setOk(true); continueRender(h); }; ownerLogo().then(done, done); }, [h]);
  return ok;
};

export const NocherBarber: React.FC = () => {
  const logo = useOwnerLogo();
  const fonts = useFonts();
  return (
    <AbsoluteFill style={{ background: "#0a0c16" }}>
      {fonts && logo && (
        <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 30, near: 0.05, far: 60 }}>
          <Inner />
        </ThreeCanvas>
      )}
      <Title />
      <Caption />
      <EndCard />
      <Audio src={staticFile("nocher/barber_mix.wav")} />
    </AbsoluteFill>
  );
};
