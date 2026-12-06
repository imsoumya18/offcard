// The top of offcard's site is a desktop, and scrolling plays a backup on it: a card goes in, the
// panel drops from the menu bar, a day is tagged, Back Up copies while Finder fills, the check says
// it's safe, then the same on Windows. Everything on screen is a pure function of how far you've
// scrolled (u, 0 to 100), so scrolling back rewinds it. The panel pictures are offcard's own,
// rendered from the app.
"use strict";

const $ = id => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (u, a, b) => clamp((u - a) / (b - a));
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const out = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, x) => a + (b - a) * x;
const phone = () => matchMedia("(max-width: 820px)").matches;

// ---- the pictures, decoded ahead so scrubbing never flickers
const frame = (dir, name) => `assets/${dir}/${name}.webp`;
const MAC = { ready: frame("mac", "ready"), tagged: frame("mac", "tagged"), safe: frame("mac", "safe"),
  type: [...Array(9)].map((_, i) => frame("mac", "type-" + i)), copy: [...Array(31)].map((_, i) => frame("mac", "copy-" + String(i).padStart(2, "0"))) };
const WIN = { ready: frame("win", "ready"), safe: frame("win", "safe"),
  hdr: [frame("win", "hdr-list"), frame("win", "hdr-merging"), frame("win", "hdr-done")], copy: [...Array(16)].map((_, i) => frame("win", "copy-" + String(i).padStart(2, "0"))) };
const all = [MAC.ready, MAC.tagged, MAC.safe, ...MAC.type, ...MAC.copy, WIN.ready, WIN.safe, ...WIN.copy, ...WIN.hdr];
all.forEach(src => { const im = new Image(); im.src = src; im.decode?.().catch(() => {}); });
function show(img, src) { if (img.dataset.src !== src) { img.dataset.src = src; img.src = src; } }

// ---- the menu bar and tray icon: three chevrons, a dot for a new card, a ring while copying
function trayIcon(dot, ring) {
  const chev = [[3, .45], [8.5, .72], [14, 1]].map(([x, o]) => `<path d="M${x} 2.5 ${x + 4} 7l-4 4.5" stroke-opacity="${o}"/>`).join("");
  if (ring !== null) {
    return `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="9" r="7" stroke-opacity=".28"/><circle cx="9" cy="9" r="7" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 * (1 - Math.max(.03, ring))}" transform="rotate(-90 9 9)"/><path d="M7.6 6 10.6 9 7.6 12" stroke-linejoin="round"/></svg>`;
  }
  return `<svg width="22" height="14" viewBox="0 0 22 14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${chev}${dot ? `<circle cx="20" cy="2.6" r="2.4" fill="currentColor" stroke="none"/>` : ""}</svg>`;
}
let iconKey = "";
function setIcon(el, dot, ring, on) {
  const key = `${el.id}${dot}${ring === null ? "n" : Math.round(ring * 20)}${on}`;
  if (iconKey.includes(key)) return;
  iconKey = iconKey.split("|").filter(k => !k.startsWith(el.id)).concat(key).join("|");
  el.innerHTML = trayIcon(dot, ring);
  el.classList.toggle("on", on);
}

// ---- Finder and File Explorer, filling as the backup runs
const NAMES = [...Array(16)].map((_, i) => `DSC${String(i + 1).padStart(5, "0")}.ARW`);
const blue = `<svg width="17" height="14" viewBox="0 0 24 20"><path d="M1 3.5C1 2 2 1 3.5 1h5.8l2.2 2.3h9c1.5 0 2.5 1 2.5 2.5v10.7c0 1.5-1 2.5-2.5 2.5h-17C2 19 1 18 1 16.5Z" fill="#5aa9e6"/></svg>`;
const yellow = blue.replace("#5aa9e6", "#f4c542");
const doc = `<svg width="12" height="15" viewBox="0 0 18 22"><path d="M2 1h9l5 5v15H2Z" fill="#d8d8dc"/><path d="M11 1v5h5" fill="#a9a9ae"/></svg>`;
const r = (icon, text, cls = "", file = false) => `<div class="row ${cls}" ${file ? "data-file" : ""}>${icon}<span>${text}</span></div>`;
$("finder").innerHTML = `<div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span style="margin-left:10px">Photos</span></div>
  <div class="cols"><div class="col" style="width:13%">${r(blue, "2025")}${r(blue, "2026", "sel")}</div><div class="col" style="width:19%">${r(blue, "8. August")}${r(blue, "9. September")}${r(blue, "10. October", "sel")}</div>
  <div class="col" style="width:25%">${r(blue, "16Oct26")}${r(blue, "18Oct26")}${r(blue, "19Oct26")}${r(blue, "24Oct26 - Birthday", "sel")}</div><div class="col" style="width:13%">${r(blue, "Photos", "sel")}${r(blue, "Videos")}</div>
  <div class="col" style="flex:1">${NAMES.map(n => r(doc, n, "", true)).join("")}</div></div>
  <div class="path">Samsung T7 › Sony Backup › 2026 › 10. October › 24Oct26 - Birthday › Photos</div>`;
$("explorer").innerHTML = `<div class="title"><span>Photos</span><svg width="96" height="12" viewBox="0 0 96 12" fill="none" stroke="#d0d0d4" stroke-width="1.1"><path d="M4 6h10"/><rect x="42" y="1.5" width="9" height="9" rx="1"/><path d="M81 1.5l9 9M90 1.5l-9 9"/></svg></div>
  <div class="crumb"><span>Samsung T7 (E:)</span><em>›</em><span>Sony Backup</span><em>›</em><span>2026</span><em>›</em><span>10. October</span><em>›</em><span>24Oct26 - Birthday</span><em>›</em><span>Photos</span></div>
  <div class="body"><div class="nav">${["Samsung T7 (E:)", "Sony Backup", "2026", "10. October", "24Oct26 - Birthday", "Photos", "Videos"].map((n, i) => `<div class="row ${i === 5 ? "sel" : ""}" style="padding-left:${6 + Math.min(i, 5) * 9}px">${yellow}<span>${n}</span></div>`).join("")}</div>
  <div class="list"><div class="h"><span>Name</span><span>Date modified</span><span>Type</span></div>${NAMES.slice(0, 10).map((n, i) => `<div class="f" data-file><span>${doc}${n}</span><span>24-10-2026 6:${String(10 + i * 3).padStart(2, "0")} PM</span><span>ARW File</span></div>`).join("")}</div></div>
  <div class="status">142 items</div>`;
function fill(win, p) { win.querySelectorAll("[data-file]").forEach((el, i, all) => el.style.opacity = clamp((p * all.length - i) * 3)); }

// ---- the story's steps: where each begins, in u, and what it says
const STEPS = [
  [8, "About to format your Sony card?", ""],
  [16, "offcard shows what isn't backed up yet.", "It matches the card against your backup by content, so nothing is copied twice, even renamed files."],
  [26, "Name the day. Its folder follows.", "Every day gets its own folder. Tag it Birthday and it becomes 24Oct26 - Birthday."],
  [40, "Copies only what's new.", "Or only photos, only videos, or files you pick. The card is only ever read."],
  [58, "Then it checks every byte.", "Each file on the card is compared with its copy before it says Safe to format."],
  [70, "The same panel on Windows.", "In the tray, by the clock. On Linux, it opens in your browser."],
  [87.5, "Bracketed? Merge them into HDR.", "Pick the bracketed sets and click Merge. Each becomes one HDR photo, saved next to the originals."],
  [96, "", ""],
];
$("steps").innerHTML = STEPS.slice(0, -1).map(() => "<i><b></b></i>").join("");
const bars = [...$("steps").querySelectorAll("b")];

// A caption fades up over half a second when its step begins, on a timer rather than tied to
// scrolling, so stopping partway never leaves it half drawn.
let shown = -1, swap = 0;
function caption(u) {
  let k = -1;
  STEPS.forEach(([at], i) => { if (u >= at) k = i; });
  if (k >= 0 && !STEPS[k][1]) k = -1;
  if (k === shown) return;
  shown = k;
  const el = $("caption"), was = el.classList.contains("in");
  el.classList.remove("in");
  clearTimeout(swap);
  if (k < 0) return;
  swap = setTimeout(() => {
    $("captionTitle").textContent = STEPS[k][1];
    $("captionSub").textContent = STEPS[k][2];
    void el.offsetWidth;
    el.classList.add("in");
  }, was ? 220 : 0);   // let the old caption fade out first
}

// The panel's buttons, in the panel's own points (360 wide), for the cursor.
const ADD_TAG = [295, 125], BACK_UP = [160, 182], MERGE = [180, 257];

function render(u) {
  const w = innerWidth, h = innerHeight, small = phone();
  // the hero leaves
  const hero = $("hero"), ho = seg(u, 3, 7);
  hero.style.opacity = 1 - ho;
  hero.style.transform = `translateY(${-ho * 30}px)`;
  hero.style.pointerEvents = ho > .5 ? "none" : "";

  // the card: slides in from the bottom edge, then flies into the menu bar icon
  const cin = out(seg(u, 7.5, 12)), cgo = ease(seg(u, 13.5, 16));
  const card = $("card");
  const cw = small ? 120 : 150;
  const iconRect = $("trayicon").getBoundingClientRect();
  const x0 = w / 2 - cw / 2, y0 = lerp(h + 20, h / 2 - cw * .4, cin);
  const x1 = iconRect.left + iconRect.width / 2 - cw / 2, y1 = iconRect.top - cw * .55;
  card.style.width = cw + "px";
  card.style.left = card.style.top = "0px";
  card.style.transform = `translate(${lerp(x0, x1, cgo)}px, ${lerp(y0, y1, cgo)}px) scale(${lerp(1, .1, cgo)}) rotate(${lerp(-8, 0, cin)}deg)`;
  card.style.opacity = u < 7.5 ? 0 : 1 - seg(u, 15.4, 16);

  // the Mac panel: drops from the icon at 16, through tagging, copying and the check
  const mp = $("macPanel"), min = out(seg(u, 16, 18)), mout = seg(u, 68, 70);
  mp.style.opacity = min * (1 - mout);
  mp.style.transform = small ? `translateY(${(1 - min) * 20}px)` : `translateY(${(1 - min) * -10}px) scale(${lerp(.97, 1, min)})`;
  let mac = MAC.ready;
  if (u >= 28 && u < 33) mac = MAC.type[clamp(Math.floor(seg(u, 28.4, 32.6) * 9), 0, 8)];
  else if (u >= 33 && u < 42.5) mac = MAC.tagged;
  else if (u >= 42.5 && u < 56) mac = MAC.copy[clamp(Math.floor(seg(u, 42.5, 55.5) * 31), 0, 30)];
  else if (u >= 56) mac = MAC.safe;
  show($("macImg"), mac);

  // the menu bar: icon dot once the card is in, ring while copying; slides away for Windows
  const copyP = u >= 42.5 && u < 56 ? seg(u, 42.5, 55.5) : null;
  setIcon($("trayicon"), u >= 15.5 && u < 56 && copyP === null, copyP, u >= 16 && u < 70);
  $("menubar").classList.toggle("away", u >= 69 && u < 97);

  // Finder, filling while it copies, staying through the check
  const fd = $("finder"), fa = out(seg(u, 43, 45)) * (1 - seg(u, 67, 69));
  fd.style.opacity = fa; fd.style.transform = `translateY(${(1 - fa) * 20}px)`;
  fill(fd, seg(u, 43.5, 55.5));

  // Windows: the wallpaper shifts, the taskbar rises, the panel opens above the tray
  document.documentElement.style.setProperty("--win", seg(u, 69, 72) * (1 - seg(u, 96, 99)));
  const tb = out(seg(u, 70, 72)) * (1 - seg(u, 96, 98.5));
  $("taskbar").style.transform = `translateY(${(1 - tb) * 100}%)`;
  const wp = $("winPanel"), wa = out(seg(u, 73, 75)) * (1 - seg(u, 95, 97));
  wp.style.opacity = wa;
  wp.style.transform = `translateY(${(1 - wa) * 14}px)`;
  // backing up (77.5), safe (84), then the panel's own HDR Merge page (88): the list, Merge, done
  let win = WIN.ready;
  if (u >= 77.5 && u < 84) win = WIN.copy[clamp(Math.floor(seg(u, 77.5, 83.8) * 16), 0, 15)];
  else if (u >= 84 && u < 88) win = WIN.safe;
  else if (u >= 88) win = WIN.hdr[u < 91.8 ? 0 : u < 93.6 ? 1 : 2];
  show($("winImg"), win);
  const wcopy = u >= 77.5 && u < 84 ? seg(u, 77.5, 83.8) : null;
  setIcon($("tasktray"), u >= 72 && u < 77.5, wcopy, u >= 73 && u < 95);
  const ex = $("explorer"), ea = out(seg(u, 78, 80)) * (1 - seg(u, 86, 88));
  ex.style.opacity = ea; ex.style.transform = `translateY(${(1 - ea) * 20}px)`;
  fill(ex, seg(u, 78.5, 83.8));

  idle(u, small);

  // the launch video's touches: a camera push-in on the folder while the day is tagged, a glint on
  // its new name, a press on Back Up, a pop on the menu bar dot, and its ending
  const cam = $("cam");
  const z = small ? 0 : ease(seg(u, 25.5, 28.5)) * (1 - ease(seg(u, 36.5, 39.5)));
  if (z > 0) {
    const s = lerp(1, 1.22, z);
    const fx = w - 14 - 180, fy = 36 + 291 * .42;   // the folder line, where the panel sits unzoomed
    const tx = lerp(0, w * .62 - fx * s, z), ty = lerp(0, h * .46 - fy * s, z);
    cam.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
  } else cam.style.transform = "none";
  $("glint").style.opacity = Math.sin(seg(u, 33.2, 37) * Math.PI) * .9;
  $("macPress").style.opacity = .22 * Math.sin(seg(u, 41.6, 42.6) * Math.PI);
  $("winPress").style.opacity = .22 * Math.sin(seg(u, 76.9, 77.7) * Math.PI);
  $("winPress").style.top = u >= 88 ? "241px" : "";      // Merge, on the HDR page
  $("winPress").style.right = u >= 88 ? "16px" : "";
  if (u >= 88) $("winPress").style.opacity = .22 * Math.sin(seg(u, 91.4, 92.2) * Math.PI);
  const dp = seg(u, 15.5, 16.8), dot = $("trayicon").querySelector("circle[fill]");
  if (dot) dot.style.transform = `scale(${dp < 1 ? 1 + .7 * Math.sin(dp * Math.PI) : 1})`, dot.style.transformOrigin = "20px 2.6px";
  const oa = out(seg(u, 96, 98.5)), oz = seg(u, 99.3, 100);
  const outro = $("outro");
  outro.style.opacity = oa * (1 - oz);
  outro.style.transform = `translateY(${(1 - oa) * 26}px) scale(${lerp(.94, 1, oa)})`;

  // the cursor: + Add tag, then Back Up, on the Mac; Back Up on Windows
  cursor(u, small);
  caption(u);
  STEPS.slice(0, -1).forEach(([at], i) => { bars[i].style.width = seg(u, at, STEPS[i + 1]?.[0] ?? 95) * 100 + "%"; });
  $("steps").style.opacity = seg(u, 7, 9) * (1 - seg(u, 95, 96.5));
}

// While the headline is up, offcard is already at work behind it: the panel open under the menu
// bar, backing a card up on a loop while Finder fills. It fades as soon as you start scrolling.
const LOOP = 12;   // seconds: ready, copying, safe to format
let idleOn = false;
function idle(u, small) {
  const a = 1 - seg(u, 2.5, 6.5);
  const fd = $("finder"), mp = $("macPanel");
  fd.classList.toggle("idle", u < 7);
  idleOn = a > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (a <= 0) return;
  const t = idleOn ? (performance.now() / 1000) % LOOP : 0;
  const copying = t >= 1.5 && t < 8.5, p = seg(t, 1.5, 8.5);
  mp.style.opacity = a;
  mp.style.transform = small ? "translateY(72px) scale(.86)" : "none";   // on a phone: below the headline
  show($("macImg"), t < 1.5 ? MAC.ready : copying ? MAC.copy[clamp(Math.floor(p * 31), 0, 30)] : MAC.safe);
  setIcon($("trayicon"), false, copying ? p : null, true);
  const fa = a * out(seg(t, 1.6, 2.2)) * (1 - seg(t, 11.4, 12));
  fd.style.opacity = fa;
  fd.style.transform = `translateY(${(1 - fa) * 12}px)`;
  fill(fd, copying ? p : t < 1.5 ? 0 : 1);
}
function loop() { if (idleOn) render(progress()); requestAnimationFrame(loop); }
requestAnimationFrame(loop);

function at(panel, [px, py]) {
  const rect = panel.getBoundingClientRect();
  return [rect.left + px * rect.width / 360, rect.top + py * rect.height / (rect.height ? rect.height * 360 / rect.width : 291)];
}
function cursor(u, small) {
  const c = $("cursor");
  if (small) { c.style.opacity = 0; return; }
  const mp = $("macPanel"), wp = $("winPanel");
  let x, y, show = 0, press = 1;
  if (u >= 24 && u < 47) {
    const tag = at(mp, ADD_TAG), back = at(mp, BACK_UP);
    const a = ease(seg(u, 24.5, 27.5)), b = ease(seg(u, 38, 41.5)), cOut = ease(seg(u, 43.5, 46.5));
    x = lerp(lerp(lerp(innerWidth * .55, tag[0], a), back[0], b), innerWidth + 40, cOut);
    y = lerp(lerp(lerp(innerHeight * .8, tag[1], a), back[1], b), innerHeight * .9, cOut);
    show = seg(u, 24, 25) * (1 - seg(u, 45.5, 47));
    press = (u > 27.6 && u < 28.3) || (u > 41.6 && u < 42.4) ? .85 : 1;
  } else if (u >= 74 && u < 81) {
    const back = at(wp, BACK_UP);
    const a = ease(seg(u, 74.3, 76.8)), cOut = ease(seg(u, 78.2, 80.5));
    x = lerp(lerp(innerWidth * .6, back[0], a), innerWidth + 40, cOut);
    y = lerp(lerp(innerHeight * .55, back[1], a), innerHeight * .4, cOut);
    show = seg(u, 74, 75) * (1 - seg(u, 79.5, 81));
    press = u > 76.9 && u < 77.6 ? .85 : 1;
  } else if (u >= 89 && u < 94.5) {
    const merge = at(wp, MERGE);
    const a = ease(seg(u, 89.3, 91.3)), cOut = ease(seg(u, 92.4, 94.3));
    x = lerp(lerp(innerWidth * .62, merge[0], a), innerWidth + 40, cOut);
    y = lerp(lerp(innerHeight * .5, merge[1], a), innerHeight * .5, cOut);
    show = seg(u, 89, 89.8) * (1 - seg(u, 93.6, 94.5));
    press = u > 91.4 && u < 92 ? .85 : 1;
  }
  c.style.opacity = show;
  if (show > 0) c.style.transform = `translate(${x - 3}px, ${y - 3}px) scale(${press})`;
}

// ---- scroll drives the story
const story = document.querySelector(".story");
let queued = false;
function progress() {
  const span = story.offsetHeight - innerHeight;
  return clamp(-story.getBoundingClientRect().top / span) * 100;
}
function tick() { queued = false; render(progress()); }
addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(tick); } }, { passive: true });
addEventListener("resize", tick);
tick();

// ---- the clocks, as on a real desktop
function clocks() {
  const d = new Date();
  $("clock").textContent = d.toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short" }) + "  " +
    d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  $("tclock").innerHTML = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) + "<br>" + d.toLocaleDateString();
}
clocks(); setInterval(clocks, 20000);

// ---- install: the right line for this computer, and copying it
const LINES = {
  mac: ["curl -fsSL https://raw.githubusercontent.com/imsoumya18/offcard/main/install.sh | bash", "Paste into Terminal. macOS 14 or later, Apple silicon or Intel."],
  win: ["irm https://raw.githubusercontent.com/imsoumya18/offcard/main/install.ps1 | iex", "Paste into PowerShell. Windows 10 or 11, 64-bit."],
};
function showOS(os) {
  document.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("on", b.dataset.os === os));
  $("line").textContent = LINES[os][0];
  $("where").textContent = LINES[os][1];
}
document.querySelector(".tabs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) showOS(b.dataset.os); });
if (/Windows/.test(navigator.userAgent)) showOS("win");
$("copy").addEventListener("click", async e => {
  try { await navigator.clipboard.writeText($("line").textContent); e.target.textContent = "Copied"; }
  catch { e.target.textContent = "Select and copy"; }
  setTimeout(() => e.target.textContent = "Copy", 1600);
});

// ---- the newest version, from GitHub; the page still reads right if this fails
fetch("https://api.github.com/repos/imsoumya18/offcard/releases/latest")
  .then(r => r.ok ? r.json() : null)
  .then(j => { if (j?.tag_name) document.querySelectorAll(".version").forEach(el => el.textContent = j.tag_name); })
  .catch(() => {});

// ---- "See how it works": jump to where the card goes in
document.querySelectorAll("[data-jump]").forEach(a => a.addEventListener("click", e => {
  e.preventDefault();
  const span = story.offsetHeight - innerHeight;
  scrollTo({ top: story.offsetTop + span * a.dataset.jump / 100, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}));
