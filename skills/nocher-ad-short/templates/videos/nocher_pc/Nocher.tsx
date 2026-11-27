// "VIP өрөө" (PC gaming VIP room): Nocher ad, copied from ../nocher_court. Scene A = phone world (booking for 5),
// hard cut to scene B = a VIP room with 5 PCs: the guy + one friend, three empty chairs, lobby screens "2/5",
// the little cube sitting in an empty chair for "Би апп.".
// salon counter, big Nocher screens and vanity-mirror bulbs behind), posed per frame from the voice timeline.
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
import { cardFront, lobbyTex, panels, screenAfter, screenBefore, vipSignTex } from "./ui";
import {
  FLIP, CARD, CARD_IN, CARD_POS, LINES, SCENE_B, TITLE, MASCOT_POS, MASCOT_YAW, OWNER_POS, OWNER_YAW, REVEAL, TOTAL, blinkAt, camAt, segAt, talkAt,
} from "./shots";

export const PC_FRAMES = TOTAL;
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
  guyB = new Owner();   // seated in a gaming chair (seated pose)
  friend = new Owner({ hoodie: true, shortHair: true, skin: "#e3b896", hair: "#2a201b", cloth: "#5d6577", clothDark: "#3f4555" });
  mascotB = new Mascot();
  leds: THREE.MeshStandardMaterial[] = [];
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
    // ---------------- scene B: VIP gaming room, 5 stations in a row, chairs swivelled toward the camera ----------------
    const c = this.court; c.visible = false;
    c.add(new THREE.HemisphereLight("#7a70c8", "#1c1530", 1.1));
    const fillV = new THREE.DirectionalLight("#b9c4ff", 1.1); fillV.position.set(-1.5, 2.5, 5); c.add(fillV);
    const keyV = new THREE.SpotLight("#e8dcff", 40, 14, 0.8, 0.7, 1.5); keyV.position.set(0.3, 4.5, 3.2); keyV.target.position.set(-0.4, 0.6, 0);
    keyV.castShadow = true; keyV.shadow.mapSize.set(2048, 2048); keyV.shadow.bias = -0.0004; c.add(keyV, keyV.target);
    const floorV = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: "#14121c", roughness: 0.4, metalness: 0.2 }));
    floorV.rotation.x = -Math.PI / 2; floorV.receiveShadow = true; c.add(floorV);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshStandardMaterial({ color: "#191628", roughness: 0.8 })); wall.position.set(0, 3, -1.6); c.add(wall);
    // RGB LED strips along the wall + VIP neon sign
    for (const [y, col] of [[0.25, "#8a4dff"], [2.35, "#21d4ff"]] as const) {
      const m = new THREE.MeshStandardMaterial({ color: "#000", emissive: col, emissiveIntensity: 3.2 }); this.leds.push(m);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(9, 0.035, 0.02), m); strip.position.set(0, y, -1.58); c.add(strip);
    }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.52), new THREE.MeshBasicMaterial({ map: vipSignTex(), transparent: true, toneMapped: false })); sign.position.set(0, 2.35, -1.57); c.add(sign);
    // 5 stations: desk + monitor (lobby 2/5) + gaming chair; x = -1.6 .. 1.6
    const deskM = new THREE.MeshStandardMaterial({ color: "#1d1a26", roughness: 0.5, metalness: 0.3 });
    const chairM = new THREE.MeshStandardMaterial({ color: "#2a2338", roughness: 0.45 }), chairAccent = new THREE.MeshStandardMaterial({ color: "#7b3cff", roughness: 0.4, emissive: "#3b1580", emissiveIntensity: 0.4 });
    const lobby = lobbyTex();
    const XS = [-1.6, -0.8, 0, 0.8, 1.6];
    XS.forEach((x) => {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.05, 0.5), deskM); desk.position.set(x, 0.72, -0.95); desk.castShadow = desk.receiveShadow = true; c.add(desk);
      for (const lx of [-0.32, 0.32]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.44), deskM); lg.position.set(x + lx, 0.36, -0.95); c.add(lg); }
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.03), deskM); mon.position.set(x, 1.5, -1.16); c.add(mon);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.38), new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: lobby, emissiveIntensity: 1.0 })); scr.position.set(x, 1.5, -1.144); c.add(scr);
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.75, 0.05), deskM); stand.position.set(x, 1.1, -1.2); c.add(stand);
      // gaming chair, swivelled to face the camera (+z), in front of its desk
      const g = new THREE.Group(); g.position.set(x, 0, -0.35);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.46), chairM); seat.position.y = 0.44; g.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.78, 0.08), chairM); back.position.set(0, 0.86, -0.22); g.add(back);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.085), chairAccent); stripe.position.set(0, 0.88, -0.215); g.add(stripe);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.38, 8), deskM); post.position.y = 0.21; g.add(post);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 5), deskM); base.position.y = 0.02; g.add(base);
      g.traverse((o) => { (o as THREE.Mesh).castShadow = true; }); c.add(g);
    });
    // the two who came (stations 2 and 3), seated on the chairs; the cube sits in the empty chair at station 4
    this.guyB.root.position.set(-0.8, 0.48, -0.42); this.guyB.root.rotation.y = 0.12; c.add(this.guyB.root);
    this.friend.root.position.set(0, 0.48, -0.42); this.friend.root.rotation.y = -0.12; c.add(this.friend.root);
    this.mascotB.root.scale.setScalar(0.42); this.mascotB.root.position.set(0.8, 0.48, -0.36); this.mascotB.root.rotation.y = -0.25; c.add(this.mascotB.root);
  }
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
      const both = talk.who === "B";
      this.guyB.pose(l.oe, talk.who === "O" || both ? talk.amt : 0, 0.25, blinkAt(f, 3), t);
      const fe = (l.fe === "awkward" ? "worried" : l.fe) as Parameters<Owner["pose"]>[0];
      this.friend.pose(fe, talk.who === "F" || both ? talk.amt : 0, seg.shot === "R_MASCOT" ? -0.5 : -0.25, blinkAt(f, 4), t + 2);
      this.mascotB.pose(l.ne, talk.who === "N" ? talk.amt : 0, blinkAt(f, 5), t, 0);
      this.leds.forEach((m, k) => { m.emissiveIntensity = 2.8 + 0.6 * Math.sin(t * 1.3 + k * 2); });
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
  useLayoutEffect(() => { hold.current = delayRender(`pc frame ${f}`); return () => { if (hold.current !== null) continueRender(hold.current); hold.current = null; }; }, [f]);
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
    <div style={{ position: "absolute", left: 0, right: 0, top: 1420, textAlign: "center", opacity: o, fontFamily: "MontserratX, sans-serif",
      fontWeight: 800, fontSize: 104, color: "#ffffff", letterSpacing: "-0.01em", textShadow: "0 6px 24px rgba(0,0,0,0.55)" }}>Баасан, 20:00</div>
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

export const NocherPC: React.FC = () => {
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
      <Audio src={staticFile("nocher/pc_mix.wav")} />
    </AbsoluteFill>
  );
};
