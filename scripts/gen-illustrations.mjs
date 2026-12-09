// Sinh ảnh minh họa SVG cho các sản phẩm chưa có ảnh chụp thật.
// Chạy một lần: node scripts/gen-illustrations.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const out = join(process.cwd(), "public/images/products");
mkdirSync(out, { recursive: true });

const bg = (id, a, b) => `
  <defs>
    <linearGradient id="bg${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/>
    </linearGradient>
    <radialGradient id="sh${id}" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#0b1c30" stop-opacity="0.22"/><stop offset="1" stop-color="#0b1c30" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="600" height="600" fill="url(#bg${id})"/>
  <circle cx="470" cy="120" r="140" fill="#ffffff" opacity="0.35"/>
  <circle cx="110" cy="520" r="110" fill="#ffffff" opacity="0.25"/>`;

function mouse(id, body, accent, bgA, bgB) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">${bg(id, bgA, bgB)}
  <ellipse cx="300" cy="500" rx="150" ry="26" fill="url(#sh${id})"/>
  <g transform="rotate(-14 300 300)">
    <path d="M300 110c-78 0-128 52-134 132l-8 120c-6 92 52 150 142 150s148-58 142-150l-8-120c-6-80-56-132-134-132z" fill="${body}" stroke="#0b1c30" stroke-opacity="0.12" stroke-width="3"/>
    <path d="M300 112v150" stroke="#0b1c30" stroke-opacity="0.18" stroke-width="4"/>
    <path d="M168 262h264" stroke="#0b1c30" stroke-opacity="0.08" stroke-width="3"/>
    <rect x="288" y="150" width="24" height="58" rx="12" fill="${accent}"/>
    <path d="M190 330c20 40 60 64 110 64s90-24 110-64" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="6" stroke-linecap="round"/>
    <rect x="270" y="420" width="60" height="10" rx="5" fill="${accent}" opacity="0.8"/>
  </g></svg>`;
}

function keyboard(id, body, keys, accent, bgA, bgB) {
  let k = "";
  const rows = [14, 14, 13, 12, 9];
  let y = 0;
  rows.forEach((n, r) => {
    const w = 380 / 14.6;
    let x = r === 4 ? 0 : 0;
    for (let i = 0; i < n; i++) {
      let kw = w - 4;
      if (r === 4 && i === 3) kw = w * 5 - 4;
      const isAccent = (r === 0 && i === 0) || (r === 3 && i === n - 1) || (r === 2 && i === n - 1);
      k += `<rect x="${(x + 6).toFixed(1)}" y="${y + 6}" width="${kw.toFixed(1)}" height="${(w - 4).toFixed(1)}" rx="5" fill="${isAccent ? accent : keys}" stroke="#0b1c30" stroke-opacity="0.08"/>`;
      x += kw + 4;
    }
    y += w;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">${bg(id, bgA, bgB)}
  <ellipse cx="300" cy="440" rx="250" ry="30" fill="url(#sh${id})"/>
  <g transform="translate(95 170) skewX(-8) rotate(-4)">
    <rect x="-10" y="-10" width="420" height="160" rx="18" fill="${body}" stroke="#0b1c30" stroke-opacity="0.12" stroke-width="3"/>
    <g transform="translate(4 2) scale(0.98 0.98)">${k}</g>
    <circle cx="392" cy="8" r="9" fill="${accent}"/>
  </g></svg>`;
}

function headset(id, body, cushion, accent, bgA, bgB) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">${bg(id, bgA, bgB)}
  <ellipse cx="300" cy="520" rx="170" ry="24" fill="url(#sh${id})"/>
  <path d="M140 330c0-120 70-210 160-210s160 90 160 210" fill="none" stroke="${body}" stroke-width="34" stroke-linecap="round"/>
  <path d="M160 320c0-108 62-188 140-188s140 80 140 188" fill="none" stroke="${cushion}" stroke-width="14" stroke-linecap="round" opacity="0.9"/>
  <rect x="96" y="290" width="104" height="170" rx="46" fill="${body}" stroke="#0b1c30" stroke-opacity="0.15" stroke-width="3"/>
  <rect x="180" y="300" width="34" height="150" rx="16" fill="${cushion}"/>
  <rect x="400" y="290" width="104" height="170" rx="46" fill="${body}" stroke="#0b1c30" stroke-opacity="0.15" stroke-width="3"/>
  <rect x="386" y="300" width="34" height="150" rx="16" fill="${cushion}"/>
  <circle cx="148" cy="375" r="22" fill="${accent}" opacity="0.85"/>
  <circle cx="452" cy="375" r="22" fill="${accent}" opacity="0.85"/>
  <path d="M130 440c-10 40 10 70 60 78" fill="none" stroke="${body}" stroke-width="10" stroke-linecap="round"/>
  <circle cx="196" cy="518" r="12" fill="${accent}"/></svg>`;
}

function monitor(id, frame, screenA, screenB, bgA, bgB) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">${bg(id, bgA, bgB)}
  <defs><linearGradient id="sc${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${screenA}"/><stop offset="1" stop-color="${screenB}"/></linearGradient></defs>
  <ellipse cx="300" cy="500" rx="150" ry="20" fill="url(#sh${id})"/>
  <rect x="270" y="380" width="60" height="100" rx="8" fill="${frame}" opacity="0.85"/>
  <rect x="200" y="470" width="200" height="22" rx="11" fill="${frame}"/>
  <rect x="70" y="120" width="460" height="280" rx="14" fill="${frame}"/>
  <rect x="82" y="132" width="436" height="246" rx="6" fill="url(#sc${id})"/>
  <path d="M82 330c90-60 170-20 240-70s130-40 196-10v128H82z" fill="#ffffff" opacity="0.12"/>
  <circle cx="420" cy="200" r="40" fill="#ffffff" opacity="0.18"/>
  <rect x="285" y="386" width="30" height="4" rx="2" fill="#ffffff" opacity="0.6"/></svg>`;
}

const files = {
  "mouse-black.svg": mouse(1, "#1f2937", "#38bdf8", "#e5eeff", "#cfe0ff"),
  "mouse-white.svg": mouse(2, "#f8fafc", "#006194", "#eef2f7", "#dbe6f5"),
  "mouse-pink.svg": mouse(3, "#fbcfe8", "#be185d", "#fdf2f8", "#fce7f3"),
  "mouse-green.svg": mouse(4, "#14532d", "#4ade80", "#ecfdf5", "#d1fae5"),
  "mouse-grey.svg": mouse(5, "#9ca3af", "#111827", "#f3f4f6", "#e5e7eb"),
  "keyboard-white.svg": keyboard(6, "#e2e8f0", "#f8fafc", "#006194", "#eff4ff", "#dbe6ff"),
  "keyboard-black.svg": keyboard(7, "#111827", "#374151", "#f97316", "#e5e7eb", "#d1d5db"),
  "keyboard-retro.svg": keyboard(8, "#d6cfc2", "#f5f0e6", "#b45309", "#fdf8ef", "#f3ead8"),
  "keyboard-blue.svg": keyboard(9, "#1e3a8a", "#cbd5e1", "#38bdf8", "#e0f2fe", "#bae6fd"),
  "keyboard-grey.svg": keyboard(10, "#4b5563", "#9ca3af", "#ef4444", "#f1f5f9", "#e2e8f0"),
  "headset-silver.svg": headset(11, "#cbd5e1", "#334155", "#006194", "#eff4ff", "#dbe6ff"),
  "headset-black.svg": headset(12, "#1f2937", "#4b5563", "#ef4444", "#e5e7eb", "#d1d5db"),
  "headset-white.svg": headset(13, "#f1f5f9", "#94a3b8", "#0ea5e9", "#f8fafc", "#e2e8f0"),
  "headset-red.svg": headset(14, "#7f1d1d", "#1f2937", "#f87171", "#fef2f2", "#fee2e2"),
  "monitor-blue.svg": monitor(15, "#1f2937", "#0ea5e9", "#1e3a8a", "#eff4ff", "#dbe6ff"),
  "monitor-purple.svg": monitor(16, "#111827", "#a855f7", "#1e1b4b", "#f5f3ff", "#ede9fe"),
  "monitor-teal.svg": monitor(17, "#334155", "#14b8a6", "#0f172a", "#ecfeff", "#cffafe"),
  "monitor-orange.svg": monitor(18, "#0f172a", "#fb923c", "#7c2d12", "#fff7ed", "#ffedd5"),
  "monitor-white.svg": monitor(19, "#e2e8f0", "#60a5fa", "#0f172a", "#f8fafc", "#e2e8f0"),
};

for (const [name, svg] of Object.entries(files)) writeFileSync(join(out, name), svg.trim() + "\n");
console.log("Generated", Object.keys(files).length, "illustrations");
