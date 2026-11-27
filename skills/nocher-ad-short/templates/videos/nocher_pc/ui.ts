// Canvas2D textures for the set: the giant phone screen (before = message chaos, after = clean NoOcher schedule)
// and the big blurred Nocher screens behind the characters. Only real Nocher features and copy are shown.
import * as THREE from "three";

const F = "MontserratX, sans-serif";
type G = CanvasRenderingContext2D;
const mk = (w: number, h: number): [HTMLCanvasElement, G] => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!];
};
const rr = (g: G, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const txt = (g: G, s: string, x: number, y: number, px: number, w: number, col: string, align: CanvasTextAlign = "left") => {
  g.font = `${w} ${px}px ${F}`; g.fillStyle = col; g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, x, y);
};
const tex = (c: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  return t;
};

/** the real app icon (me/app_icon_main.png): black rounded square, two white pills, the left one higher */
export const drawLogo = (g: G, x: number, y: number, s: number) => {
  g.fillStyle = "#111111"; rr(g, x, y, s, s, s * 0.24); g.fill();
  g.fillStyle = "#ffffff";
  const w = s * 0.125, h = s * 0.3;
  rr(g, x + s * 0.35, y + s * 0.33, w, h, w / 2); g.fill();
  rr(g, x + s * 0.555, y + s * 0.41, w, h, w / 2); g.fill();
};

/** phone screen: Nocher sports-court search for Saturday (the same all film) */
export const screenBefore = () => {
  const [c, g] = mk(1000, 2080);
  g.fillStyle = "#f6f6f7"; g.fillRect(0, 0, 1000, 2080);
  drawLogo(g, 70, 90, 120);
  txt(g, "PC төв", 220, 150, 64, 800, "#0a0a0a");
  txt(g, "Баасан · VIP өрөө", 70, 320, 52, 700, "#0a0a0a");
  ["18:00", "19:00", "20:00", "21:00"].forEach((t, i) => {
    const y = 420 + i * 300;
    g.fillStyle = "#ffffff"; rr(g, 50, y, 900, 250, 48); g.fill(); g.strokeStyle = "#e4e4e7"; g.lineWidth = 4; g.stroke();
    txt(g, "VIP өрөө", 100, y + 85, 56, 800, "#0a0a0a"); txt(g, `Баасан ${t} сул`, 100, y + 170, 44, 500, "#5f6370");
    g.fillStyle = "#0a0a0a"; rr(g, 640, y + 85, 260, 80, 40); g.fill(); txt(g, "Захиалах", 770, y + 126, 36, 700, "#ffffff", "center");
  });
  return tex(c);
};
export const screenAfter = screenBefore;

/** booking card: what Nocher booked ("Бямба, 14:00, 10 хүн") */
export const cardFront = () => {
  const [c, g] = mk(1000, 640);
  g.fillStyle = "#ffffff"; rr(g, 0, 0, 1000, 640, 70); g.fill();
  drawLogo(g, 60, 55, 90); txt(g, "PC төв · VIP", 175, 100, 50, 800, "#0a0a0a");
  txt(g, "20:00", 60, 300, 190, 800, "#0a0a0a");
  txt(g, "Баасан · 5 хүн", 60, 450, 56, 600, "#5f6370");
  g.fillStyle = "#0a0a0a"; rr(g, 60, 510, 420, 90, 45); g.fill(); txt(g, "Баталгаажсан", 270, 556, 44, 700, "#ffffff", "center");
  return tex(c);
};
export const cardBack = cardFront;
export const clockTex = cardFront;

/** group-chat bubble: avatar dot + text; returns the texture and its aspect (w/h) */
export const bubbleTex = (text: string, hue: string): { t: THREE.Texture; aspect: number } => {
  const [m, mg] = mk(10, 10); void m;
  mg.font = `700 64px ${F}`; const tw = mg.measureText(text).width;
  const w = Math.ceil(tw + 230), h = 150;
  const [c, g] = mk(w, h);
  g.fillStyle = "#ffffff"; rr(g, 0, 0, w, h, 75); g.fill();
  g.fillStyle = hue; g.beginPath(); g.arc(75, 75, 42, 0, Math.PI * 2); g.fill();
  txt(g, text, 140, 78, 64, 700, "#0a0a0a");
  return { t: tex(c), aspect: w / h };
};

/** court floor: warm maple boards + white lines (court is 9 x 16 world units, texture 900 x 1600) */
export const courtFloorTex = () => {
  const [c, g] = mk(1800, 3200);
  for (let i = 0; i < 90; i++) {
    const l = 0.42 + 0.06 * Math.sin(i * 12.9898) * Math.sin(i * 4.1);
    g.fillStyle = `hsl(28, 48%, ${Math.round(l * 100)}%)`; g.fillRect(i * 20, 0, 20, 3200);
  }
  g.strokeStyle = "rgba(255,255,255,0.92)"; g.lineWidth = 12;
  g.strokeRect(60, 60, 1680, 3080);                        // boundary
  g.beginPath(); g.moveTo(60, 1600); g.lineTo(1740, 1600); g.stroke();   // half-court line
  g.beginPath(); g.arc(900, 1600, 220, 0, Math.PI * 2); g.stroke();      // centre circle
  for (const [y, dir] of [[60, 1], [3140, -1]] as const) {
    g.fillStyle = "rgba(170,70,40,0.55)"; g.fillRect(660, dir > 0 ? y : y - 690, 480, 690);   // paint
    g.strokeRect(660, dir > 0 ? y : y - 690, 480, 690);
    g.beginPath(); g.arc(900, y + dir * 690, 220, 0, Math.PI * 2); g.stroke();                // free-throw circle
    g.beginPath(); g.ellipse(900, y + dir * 80, 760, 820, 0, dir > 0 ? 0 : Math.PI, dir > 0 ? Math.PI : Math.PI * 2); g.stroke(); // 3-pt arc
  }
  const t = tex(c); t.anisotropy = 16; return t;
};

/** basketball: orange with black seams */
export const ballTex = () => {
  const [c, g] = mk(512, 256);
  g.fillStyle = "#d8641e"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#1a0d06"; g.lineWidth = 7;
  g.beginPath(); g.moveTo(0, 128); g.lineTo(512, 128); g.stroke();
  for (const x of [128, 384]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  for (const x of [0, 256, 512]) { g.beginPath(); g.ellipse(x, 128, 70, 128, 0, 0, Math.PI * 2); g.stroke(); }
  return tex(c);
};

/** three big dark Nocher screens for the background (always blurred) */
export const panels = () => {
  const out: THREE.Texture[] = [];
  const head = (g: G, title: string, sub: string) => {
    g.fillStyle = "#121624"; rr(g, 0, 0, 1000, 1600, 70); g.fill();
    g.strokeStyle = "#2a3350"; g.lineWidth = 8; g.stroke();
    drawLogo(g, 60, 60, 90);
    txt(g, title, 180, 105, 52, 800, "#ffffff");
    txt(g, sub, 60, 230, 36, 500, "#8a93b0");
  };
  {
    const [c, g] = mk(1000, 1600); head(g, "Захиалгууд", "Баасан");
    ["18:00", "19:00", "20:00", "21:00", "22:00"].forEach((t, i) => {
      const y = 300 + i * 250;
      g.fillStyle = "#1c2236"; rr(g, 50, y, 900, 200, 40); g.fill();
      txt(g, t, 100, y + 75, 60, 800, "#ffffff"); txt(g, "VIP өрөө · 5 суудал", 100, y + 145, 36, 500, "#8a93b0");
    });
    out.push(tex(c));
  }
  {
    const [c, g] = mk(1000, 1600); head(g, "Чат", "PC төвтэйгээ шууд");
    const b: [string, boolean][] = [["Сайн байна уу", false], ["Сайн, 20:00 сул байна", true], ["Захиалчихлаа!", false], ["Баасан уулзъя", true]];
    b.forEach(([s, me], i) => {
      const y = 320 + i * 260, w = 640, x = me ? 310 : 50;
      g.fillStyle = me ? "#ffffff" : "#232a42"; rr(g, x, y, w, 170, 60); g.fill();
      txt(g, s, x + 50, y + 85, 42, 600, me ? "#0a0a0a" : "#ffffff");
    });
    out.push(tex(c));
  }
  {
    const [c, g] = mk(1000, 1600); head(g, "PC төв", "Онлайн захиалга");
    g.fillStyle = "#ffffff"; rr(g, 50, 300, 560, 90, 45); g.fill(); txt(g, "Баасан 20:00 сул", 90, 346, 40, 700, "#0a0a0a");
    ["VIP өрөө", "Энгийн заал", "Стрим өрөө", "Багцууд"].forEach((s, i) => {
      const y = 470 + i * 240;
      g.fillStyle = "#1c2236"; rr(g, 50, y, 900, 190, 40); g.fill();
      txt(g, s, 100, y + 95, 52, 700, "#ffffff");
      g.fillStyle = "#ffffff"; rr(g, 700, y + 55, 200, 80, 40); g.fill(); txt(g, "Захиалах", 800, y + 96, 32, 700, "#0a0a0a", "center");
    });
    out.push(tex(c));
  }
  return out;
};

/** monitor: game lobby waiting for players, 2 of 5 */
export const lobbyTex = () => {
  const [c, g] = mk(580, 340);
  const gr = g.createLinearGradient(0, 0, 580, 340); gr.addColorStop(0, "#1b1340"); gr.addColorStop(1, "#0b2a3d"); g.fillStyle = gr; g.fillRect(0, 0, 580, 340);
  txt(g, "Лобби", 290, 70, 44, 800, "#ffffff", "center");
  for (let k = 0; k < 5; k++) { g.fillStyle = k < 2 ? "#3fd28a" : "#2c3348"; rr(g, 60 + k * 96, 120, 76, 76, 16); g.fill(); }
  txt(g, "2 / 5", 290, 250, 64, 800, "#ffd166", "center");
  txt(g, "Тоглогч хүлээж байна...", 290, 305, 26, 600, "#9aa3bd", "center");
  return tex(c);
};
/** neon "VIP" sign */
export const vipSignTex = () => {
  const [c, g] = mk(650, 260);
  g.shadowColor = "#b46bff"; g.shadowBlur = 40; txt(g, "VIP", 325, 135, 190, 800, "#f3e8ff", "center");
  g.shadowBlur = 0; return tex(c);
};
