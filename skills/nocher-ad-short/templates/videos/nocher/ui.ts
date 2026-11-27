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

/** phone screen BEFORE: messages from everywhere, all asking for 3 o'clock */
export const screenBefore = () => {
  const [c, g] = mk(1000, 2080);
  g.fillStyle = "#0c0e14"; g.fillRect(0, 0, 1000, 2080);
  txt(g, "Мессежүүд", 70, 150, 68, 800, "#ffffff");
  txt(g, "Уншаагүй", 70, 225, 38, 500, "#8a90a6");
  const msgs: [string, string, number][] = [
    ["Instagram", "3 цагт орж болох уу?", -3],
    ["Facebook", "Сайн уу, 3 цагт сул уу?", 2.5],
    ["Утас", "Дүү чинь 3 цагт очно", -2],
    ["Дэвтэр", "15:00 ... 15:00 ... 15:00?", 3],
    ["Instagram", "3 цагт ирлээ шүү", -1.5],
    ["Facebook", "Хариулаач ээ", 2],
  ];
  msgs.forEach(([src, body, rot], i) => {
    g.save();
    g.translate(500, 420 + i * 270); g.rotate((rot * Math.PI) / 180);
    g.fillStyle = "#1b2030"; rr(g, -440, -105, 880, 210, 44); g.fill();
    g.strokeStyle = "#2c3348"; g.lineWidth = 4; g.stroke();
    txt(g, src, -380, -45, 38, 700, "#9aa3bd");
    txt(g, body, -380, 30, 50, 600, "#ffffff");
    g.fillStyle = "#ff4d4d"; g.beginPath(); g.arc(370, -45, 22, 0, Math.PI * 2); g.fill();
    g.restore();
  });
  return tex(c);
};

/** phone screen AFTER: NoOcher owner schedule, four bookings, no overlaps (the cousin is the 17:00 haircut) */
export const screenAfter = () => {
  const [c, g] = mk(1000, 2080);
  g.fillStyle = "#f6f6f7"; g.fillRect(0, 0, 1000, 2080);
  drawLogo(g, 70, 90, 120);
  txt(g, "Захиалгууд", 220, 150, 64, 800, "#0a0a0a");
  txt(g, "Бямба · Өнөөдөр", 70, 320, 52, 700, "#0a0a0a");
  txt(g, "Давхцал байхгүй", 70, 390, 38, 500, "#5f6370");
  const rows: [string, string][] = [["15:00", "Үс засалт"], ["15:45", "Үс засалт"], ["16:30", "Хумс"], ["17:00", "Үс засалт"]];
  rows.forEach(([t, s], i) => {
    const y = 500 + i * 300;
    g.fillStyle = "#ffffff"; rr(g, 50, y, 900, 250, 48); g.fill();
    g.strokeStyle = "#e4e4e7"; g.lineWidth = 4; g.stroke();
    txt(g, t, 100, y + 90, 76, 800, "#0a0a0a");
    txt(g, s, 100, y + 175, 44, 500, "#5f6370");
    g.fillStyle = "#0a0a0a"; rr(g, 560, y + 90, 340, 80, 40); g.fill();
    txt(g, "Баталгаажсан", 730, y + 131, 34, 700, "#ffffff", "center");
  });
  return tex(c);
};

/** three big dark NoOcher screens for the background (they sit far behind and are always blurred) */
export const panels = () => {
  const out: THREE.Texture[] = [];
  const head = (g: G, title: string, sub: string) => {
    g.fillStyle = "#121624"; rr(g, 0, 0, 1000, 1600, 70); g.fill();
    g.strokeStyle = "#2a3350"; g.lineWidth = 8; g.stroke();
    drawLogo(g, 60, 60, 90);
    txt(g, title, 180, 105, 52, 800, "#ffffff");
    txt(g, sub, 60, 230, 36, 500, "#8a93b0");
  };
  { // bookings with "Шинэ" badges
    const [c, g] = mk(1000, 1600); head(g, "Захиалгууд", "Шинэ захиалга ирлээ");
    ["10:00", "11:30", "13:00", "15:00", "16:30"].forEach((t, i) => {
      const y = 300 + i * 250;
      g.fillStyle = "#1c2236"; rr(g, 50, y, 900, 200, 40); g.fill();
      txt(g, t, 100, y + 75, 60, 800, "#ffffff"); txt(g, "Үс засалт", 100, y + 145, 36, 500, "#8a93b0");
      if (i % 2 === 0) { g.fillStyle = "#4d86ff"; rr(g, 720, y + 40, 180, 70, 35); g.fill(); txt(g, "Шинэ", 810, y + 76, 34, 700, "#ffffff", "center"); }
    });
    out.push(tex(c));
  }
  { // chat
    const [c, g] = mk(1000, 1600); head(g, "Чат", "Үйлчлүүлэгчтэйгээ шууд");
    const b: [string, boolean][] = [["Сайн байна уу", false], ["Сайн, 15:00 сул байна", true], ["Захиалчихлаа!", false], ["Баярлалаа, уулзъя", true]];
    b.forEach(([s, me], i) => {
      const y = 320 + i * 260, w = 640, x = me ? 310 : 50;
      g.fillStyle = me ? "#ffffff" : "#232a42"; rr(g, x, y, w, 170, 60); g.fill();
      txt(g, s, x + 50, y + 85, 42, 600, me ? "#0a0a0a" : "#ffffff");
    });
    out.push(tex(c));
  }
  { // business page
    const [c, g] = mk(1000, 1600); head(g, "Таны салон", "Онлайн захиалга");
    g.fillStyle = "#ffffff"; rr(g, 50, 300, 560, 90, 45); g.fill(); txt(g, "Өнөөдөр 15:00 сул", 90, 346, 40, 700, "#0a0a0a");
    ["Үс засалт", "Хумс", "Сормуус", "Хөмсөг"].forEach((s, i) => {
      const y = 470 + i * 240;
      g.fillStyle = "#1c2236"; rr(g, 50, y, 900, 190, 40); g.fill();
      txt(g, s, 100, y + 95, 52, 700, "#ffffff");
      g.fillStyle = "#ffffff"; rr(g, 700, y + 55, 200, 80, 40); g.fill(); txt(g, "Захиалах", 800, y + 96, 32, 700, "#0a0a0a", "center");
    });
    out.push(tex(c));
  }
  return out;
};
