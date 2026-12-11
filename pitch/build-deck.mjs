// Builds pitch/SukiPass-pitch.pptx, the HackPitch deck: 7 slides that bookend the live demo, then a
// backup section of screenshots for each demo beat. Run it with `npm run pitch`.
//
// Look: the Selyo brand kit (brand/README.md). Cream paper, ink navy text and outlines, hard ink
// "sticker" shadows, mango only on SukiPass's own accents, and each Business's color on its Card.
// Fonts: Fredoka and Quicksand, from pitch/fonts. Install them on any PC that opens the .pptx.
import pptxgen from "pptxgenjs";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "SukiPass-pitch.pptx");
const asset = (file) => join(HERE, "assets", file);
const shot = (file) => join(HERE, "screenshots", file);

// jszip comes with pptxgenjs. Load it from beside pptxgenjs to write the theme colors after.
const require = createRequire(import.meta.url);
const JSZip = require(require.resolve("jszip", { paths: [dirname(require.resolve("pptxgenjs"))] }));

const THEME = {
  name: "SukiPass Selyo",
  headFontFace: "Fredoka",
  bodyFontFace: "Quicksand Medium",
  colors: {
    dk1: "1E2347", // ink navy
    lt1: "FFFFFF", // white
    dk2: "5E6283", // dusk
    lt2: "FFF6E5", // cream
    accent1: "FFB12B", // mango
    accent2: "2BB3C0", // dagat
    accent3: "C8323C", // Gupit Kanto red
    accent4: "6B4226", // Kapé Tayo coffee
    accent5: "A68BD8", // Tsaa Mo taro
    accent6: "232326", // Tinta charcoal
    hlink: "1E2347",
    folHlink: "5E6283",
  },
};

// Static font files, so bold always means a real Bold file: "Fredoka" and "Quicksand" are installed
// as their Bold files only. Fredoka has no ₱, so every ₱ is set in Quicksand.
const F = {
  head: "Fredoka", // always bold: true
  semi: "Fredoka SemiBold",
  body: "Quicksand Medium",
  bold: "Quicksand", // always bold: true
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 × 7.5 in
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "SukiPass: digital stamp cards for Philippine shops";
pres.subject = "HackPitch deck";
pres.author = "SukiPass";
pres.company = "SukiPass";

const C = pres.SchemeColor;
const S = pres.ShapeType;
const INK = C.text1;
const DUSK = C.text2;
const WHITE = C.background1;
const CREAM = C.background2;
const MANGO = C.accent1;
const RED = C.accent3;
const COFFEE = C.accent4;
const TARO = C.accent5;
const CHARCOAL = C.accent6;
const HEX = THEME.colors; // for options that take hex only (shadows)

// Hard, unblurred sticker shadows. pptxgenjs rewrites option objects, so each call gets a fresh one.
const sticker = (offset = 3) => ({ type: "outer", blur: 0, offset, angle: 90, color: HEX.dk1, opacity: 1 });
const stickerLg = (color = HEX.dk1) => ({ type: "outer", blur: 0, offset: 5, angle: 45, color, opacity: 1 });

// ---------------------------------------------------------------------------------------------
// Layouts

const TITLE = "SukiPass Title";
const SECTION = "SukiPass Section";
const CONTENT = "SukiPass Content";

pres.defineSlideMaster({
  title: TITLE,
  background: { color: INK },
  objects: [
    {
      placeholder: {
        options: { name: "title", type: "title", x: 0.8, y: 2.8, w: 6.4, h: 1.35, fontFace: F.head, bold: true, fontSize: 80, color: CREAM, align: "left", valign: "middle", margin: 0 },
        text: "",
      },
    },
    {
      placeholder: {
        options: { name: "body", type: "body", x: 0.8, y: 4.3, w: 6.4, h: 0.55, fontFace: F.body, fontSize: 24, color: CREAM, align: "left", valign: "top", margin: 0 },
        text: "",
      },
    },
  ],
});

pres.defineSlideMaster({
  title: SECTION,
  background: { color: INK },
  objects: [
    {
      placeholder: {
        options: { name: "title", type: "title", x: 0.8, y: 0.8, w: 11.73, h: 1.15, fontFace: F.head, bold: true, fontSize: 54, color: CREAM, align: "left", valign: "middle", margin: 0 },
        text: "",
      },
    },
    {
      placeholder: {
        options: { name: "body", type: "body", x: 0.8, y: 2.0, w: 11.73, h: 0.7, fontFace: F.body, fontSize: 22, color: CREAM, align: "left", valign: "top", margin: 0 },
        text: "",
      },
    },
  ],
});

pres.defineSlideMaster({
  title: CONTENT,
  background: { color: CREAM },
  slideNumber: { x: 12.23, y: 7.0, w: 0.5, h: 0.3, fontFace: F.body, fontSize: 11, color: DUSK, align: "right" },
  objects: [
    {
      placeholder: {
        options: { name: "title", type: "title", x: 0.6, y: 0.4, w: 12.13, h: 0.9, fontFace: F.head, bold: true, fontSize: 36, color: INK, align: "left", valign: "middle", margin: 0 },
        text: "",
      },
    },
  ],
});

// ---------------------------------------------------------------------------------------------
// Building blocks

const text = (slide, value, opts) =>
  slide.addText(value, { isTextBox: true, margin: 0, fontFace: F.body, fontSize: 16, color: INK, valign: "top", ...opts });

const title = (slide, value) => slide.addText(value, { placeholder: "title" });
const body = (slide, value) => slide.addText(value, { placeholder: "body", bullet: false });

/** An icon in a mango sticker circle: the deck's one repeated motif. */
function iconCircle(slide, file, x, y, size, name) {
  slide.addShape(S.ellipse, { x, y, w: size, h: size, fill: { color: MANGO }, line: { color: INK, width: 2 }, shadow: sticker(2.5), objectName: `${name} circle` });
  const pad = size * 0.22;
  slide.addImage({ path: asset(file), x: x + pad, y: y + pad, w: size - 2 * pad, h: size - 2 * pad, altText: name, objectName: `${name} icon` });
}

/** A white sticker panel: ink outline and a hard ink shadow. */
function panel(slide, x, y, w, h, name, fill = WHITE, shadow = stickerLg()) {
  slide.addShape(S.roundRect, { x, y, w, h, rectRadius: 0.2, fill: { color: fill }, line: { color: INK, width: 2 }, shadow, objectName: name });
}

/** A phone: an ink bezel around a screenshot with rounded corners (780 × 1688 px). */
function phone(slide, file, { x, y, h, angle = 0, alt, name }) {
  const screenH = h - 0.24;
  const screenW = (screenH * 780) / 1688;
  const w = screenW + 0.24;
  slide.addShape(S.roundRect, { x, y, w, h, rectRadius: 0.12 + (screenW * 84) / 780, fill: { color: INK }, line: { color: INK, width: 1 }, rotate: angle, shadow: stickerLg(), objectName: `${name} phone` });
  slide.addImage({ path: shot(file), x: x + 0.12, y: y + 0.12, w: screenW, h: screenH, rotate: angle, altText: alt, objectName: name });
  return w;
}

/** A laptop screen: an ink frame around a 16:10 screenshot. `x` and `y` are the frame's corner. */
function laptop(slide, file, { x, y, w, alt, name }) {
  const imageW = w - 0.2;
  const imageH = (imageW * 10) / 16;
  slide.addShape(S.roundRect, { x, y, w, h: imageH + 0.2, rectRadius: 0.14, fill: { color: INK }, line: { color: INK, width: 1 }, shadow: stickerLg(), objectName: `${name} frame` });
  slide.addImage({ path: shot(file), x: x + 0.1, y: y + 0.1, w: imageW, h: imageH, altText: alt, objectName: name });
  return imageH + 0.2;
}

const caption = (slide, value, x, y, w, align = "left") =>
  text(slide, value, { x, y, w, h: 0.4, fontSize: 13, color: DUSK, align });

/**
 * Places a child of a rotated group: (u, v) is its corner and (bw, bh) its size inside an unrotated
 * w × h box centered on (cx, cy). Returns the slide position that keeps it in place once the whole
 * box turns by `angle` degrees.
 */
function rotatedBox(cx, cy, w, h, angle) {
  const rad = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(rad), Math.sin(rad)];
  return (u, v, bw, bh) => {
    const dx = u + bw / 2 - w / 2;
    const dy = v + bh / 2 - h / 2;
    return { x: cx + dx * cos - dy * sin - bw / 2, y: cy + dx * sin + dy * cos - bh / 2, w: bw, h: bh, rotate: angle };
  };
}

/** A Business's Card as the Wallet draws it: its color edge to edge, logo badge, Stamps and Points. */
function brandCard(slide, card) {
  const { cx, cy, w, h, angle, color, fg, logo, name, type, goal, stamps, fill, pts, check, ready } = card;
  const at = rotatedBox(cx, cy, w, h, angle);
  slide.addShape(S.roundRect, { ...at(0, 0, w, h), rectRadius: 0.22, fill: { color }, line: { color: INK, width: 2 }, shadow: sticker(4), objectName: `${name} Card` });
  slide.addShape(S.ellipse, { ...at(0.22, 0.2, 0.56, 0.56), fill: { color: WHITE }, line: { color: INK, width: 1.5 } });
  slide.addImage({ path: asset(logo), ...at(0.29, 0.27, 0.42, 0.42), altText: `${name} logo` });
  text(slide, name, { ...at(0.9, 0.17, w - 1.1, 0.36), fontFace: F.head, bold: true, fontSize: 17, color: fg, valign: "middle" });
  text(slide, type, { ...at(0.9, 0.5, w - 1.1, 0.24), fontSize: 10, color: fg, valign: "middle" });
  if (goal) {
    text(slide, goal, { ...at(0.24, 0.9, 2, 0.24), fontFace: F.semi, fontSize: 11, color: fg, valign: "middle" });
    text(slide, `${stamps}/${fill}`, { ...at(w - 1.24, 0.9, 1, 0.24), fontFace: F.semi, fontSize: 11, color: fg, align: "right", valign: "middle" });
    const size = 0.34;
    const step = (w - 0.48 - size) / 4;
    for (let i = 0; i < fill; i++) {
      const u = 0.24 + (i % 5) * step;
      const v = 1.22 + Math.floor(i / 5) * 0.44;
      if (i < stamps) {
        // A filled Stamp: a solid circle in the text color, with a check in the Card's color.
        slide.addShape(S.ellipse, { ...at(u, v, size, size), fill: { color: fg }, line: { color: fg, width: 1 } });
        slide.addImage({ path: asset(check), ...at(u + 0.075, v + 0.075, size - 0.15, size - 0.15), altText: "Stamp" });
      } else {
        slide.addShape(S.ellipse, { ...at(u, v, size, size), fill: { type: "none" }, line: { color: fg, width: 1.25, dashType: "sysDash" } });
        if (i === fill - 1) {
          const gift = fg === WHITE ? "gift-white.png" : "gift-ink.png";
          slide.addImage({ path: asset(gift), ...at(u + 0.085, v + 0.085, size - 0.17, size - 0.17), altText: "Reward" });
        }
      }
    }
  }
  if (pts !== undefined) {
    const big = goal ? 26 : 44;
    const v = goal ? h - 0.62 : 1.05;
    text(
      slide,
      [
        { text: String(pts), options: { fontFace: F.head, bold: true, fontSize: big } },
        { text: " pts", options: { fontFace: F.bold, bold: true, fontSize: goal ? 11 : 16 } },
      ],
      { ...at(0.24, v, 2.4, goal ? 0.45 : 0.8), color: fg, valign: "bottom" },
    );
  }
  if (ready) {
    const tag = at(w - 1.2, 0.72, 0.98, 0.34);
    slide.addText("READY", { ...tag, rotate: angle + 8, isTextBox: true, margin: 0, shape: S.roundRect, rectRadius: 0.08, fill: { color: MANGO }, line: { color: INK, width: 1.5 }, fontFace: F.head, bold: true, fontSize: 13, color: INK, align: "center", valign: "middle" });
  }
}

/** A paper stamp card, drawn a little crooked, for the problem slide. */
function paperCard(slide, card) {
  const { cx, cy, angle, name, color, stamped, stain } = card;
  const [w, h] = [3.3, 2.05];
  const at = rotatedBox(cx, cy, w, h, angle);
  slide.addShape(S.roundRect, { ...at(0, 0, w, h), rectRadius: 0.06, fill: { color: WHITE }, line: { color: INK, width: 1.75 }, shadow: sticker(3), objectName: `${name} paper card` });
  text(slide, name, { ...at(0.22, 0.16, w - 0.44, 0.36), fontFace: F.head, bold: true, fontSize: 16, valign: "middle" });
  text(slide, "STAMP CARD", { ...at(0.22, 0.52, w - 0.44, 0.22), fontFace: F.bold, bold: true, fontSize: 9, color: DUSK, charSpacing: 3, valign: "middle" });
  const size = 0.36;
  const step = (w - 0.44 - size) / 4;
  for (let i = 0; i < 10; i++) {
    const u = 0.22 + (i % 5) * step;
    const v = 0.9 + Math.floor(i / 5) * 0.52;
    if (i < stamped) {
      slide.addShape(S.ellipse, { ...at(u, v, size, size), fill: { color, transparency: 10 }, line: { color, width: 1.5 } });
      slide.addShape(S.ellipse, { ...at(u + 0.07, v + 0.07, size - 0.14, size - 0.14), fill: { type: "none" }, line: { color: WHITE, width: 1 } });
    } else {
      slide.addShape(S.ellipse, { ...at(u, v, size, size), fill: { type: "none" }, line: { color: INK, width: 1, dashType: "sysDot" } });
    }
  }
  if (stain) {
    // A coffee-cup ring: the "they get wet" part.
    slide.addShape(S.ellipse, { ...at(0.55, 0.85, 1.05, 1.05), fill: { type: "none" }, line: { color: "B58A63", width: 5 } });
  }
}

// Three equal columns across the content area, 0.3 in apart.
const COL_W = (12.133 - 2 * 0.3) / 3;
const COL_X = [0.6, 0.6 + COL_W + 0.3, 0.6 + 2 * (COL_W + 0.3)];

// ---------------------------------------------------------------------------------------------
// Opening

pres.addSection({ title: "Opening" });

{
  const slide = pres.addSlide({ masterName: TITLE, sectionTitle: "Opening" });
  slide.addText("HackPitch", { x: 0.8, y: 0.6, w: 1.75, h: 0.46, isTextBox: true, margin: 0, shape: S.roundRect, rectRadius: 0.23, fill: { type: "none" }, line: { color: CREAM, width: 1.5 }, fontFace: F.semi, fontSize: 16, color: CREAM, align: "center", valign: "middle", objectName: "Event" });
  slide.addImage({ path: asset("sukipass-mark.png"), x: 0.8, y: 1.45, w: 1.3, h: 1.3, altText: "SukiPass mark: a smiling postage stamp", objectName: "Mark" });
  title(slide, [
    { text: "Suki", options: { color: CREAM } },
    { text: "Pass", options: { color: MANGO } },
  ]);
  body(slide, "Digital stamp cards for Philippine shops");
  text(slide, "Bawat balik, may stamp.", { x: 0.8, y: 5.0, w: 6.4, h: 0.6, fontFace: F.semi, fontSize: 28, color: MANGO, objectName: "Tagline" });
  brandCard(slide, { cx: 9.55, cy: 2.55, w: 3.7, h: 2.75, angle: -8, color: TARO, fg: INK, logo: "logo-tsaa-mo.png", name: "Tsaa Mo", type: "Milk tea", goal: "Sip Suki", stamps: 5, fill: 8, check: "check-taro.png" });
  brandCard(slide, { cx: 10.75, cy: 3.4, w: 3.7, h: 2.75, angle: 6, color: CHARCOAL, fg: WHITE, logo: "logo-tinta.png", name: "Tinta Ink Studio", type: "Tattoo studio", ready: true });
  brandCard(slide, { cx: 9.95, cy: 4.65, w: 3.7, h: 2.75, angle: -2, color: RED, fg: WHITE, logo: "logo-gupit-kanto.png", name: "Gupit Kanto", type: "Barbershop", goal: "Suki Cuts", stamps: 9, fill: 10, pts: 35, check: "check-red.png" });
  slide.addNotes(
    [
      "[About 5 s. On the projector while people settle.]",
      "",
      "Hi! This is SukiPass: digital stamp cards for Philippine shops.",
    ].join("\n"),
  );
}

{
  const slide = pres.addSlide({ masterName: CONTENT, sectionTitle: "Opening" });
  title(slide, "A drawer full of paper stamp cards");
  const rows = [
    ["icon-drop.png", "They get lost and wet", "Lost in a pocket, or ruined by the rain."],
    ["icon-question.png", "Nobody remembers", "Which shop was I one stamp away at?"],
    ["icon-eye-slash.png", "The shop learns nothing", "No idea who keeps coming back, or how often."],
  ];
  rows.forEach(([icon, head, line], i) => {
    const y = 1.85 + i * 1.6;
    iconCircle(slide, icon, 0.6, y, 0.85, head);
    text(slide, head, { x: 1.75, y: y - 0.02, w: 5.0, h: 0.45, fontFace: F.head, bold: true, fontSize: 22, valign: "middle" });
    text(slide, line, { x: 1.75, y: y + 0.45, w: 5.0, h: 0.7, fontSize: 16, color: DUSK });
  });
  paperCard(slide, { cx: 9.0, cy: 2.8, angle: -11, name: "Tsaa Mo", color: TARO, stamped: 3 });
  paperCard(slide, { cx: 10.85, cy: 3.05, angle: 9, name: "Gupit Kanto", color: RED, stamped: 6 });
  paperCard(slide, { cx: 9.4, cy: 4.75, angle: 5, name: "Kapé Tayo", color: COFFEE, stamped: 2, stain: true });
  paperCard(slide, { cx: 10.9, cy: 5.25, angle: -7, name: "Tinta Ink Studio", color: CHARCOAL, stamped: 4 });
  slide.addNotes(
    [
      "[About 12 s.]",
      "",
      "Every suki in the Philippines has a drawer full of paper stamp cards. They get lost, they get wet, and nobody remembers which shop they're one stamp away at. And the shop learns nothing about who keeps coming back.",
    ].join("\n"),
  );
}

{
  const slide = pres.addSlide({ masterName: CONTENT, sectionTitle: "Opening" });
  title(slide, "Small shops run the Philippines");
  const DTI = "DTI, 2024 Philippine MSME Statistics (PSA 2024 List of Establishments)";
  const stats = [
    {
      icon: "icon-storefront.png",
      big: "1.24M",
      line: [
        { text: "MSMEs: ", options: { fontFace: F.bold, bold: true } },
        { text: "99.63% of all Philippine businesses. 9 in 10 are micro shops with 1 to 9 workers." },
      ],
      source: DTI,
    },
    {
      icon: "icon-fork-knife.png",
      big: "190K+",
      line: [
        { text: "serve food or lodging ", options: { fontFace: F.bold, bold: true } },
        { text: "(15.41% of MSMEs). Cafés and milk tea shops are where we start." },
      ],
      source: `${DTI}. 15.41% × 1,236,908 MSMEs.`,
    },
    {
      icon: "icon-phone.png",
      big: "72%",
      line: [
        { text: "of payments to shops ", options: { fontFace: F.bold, bold: true } },
        { text: "were digital in 2025, up from 13% in 2018. Regulars already pay by phone." },
      ],
      source: "BSP, 2025 Report on E-payments Measurement, p. 4",
    },
  ];
  stats.forEach((s, i) => {
    const x = COL_X[i];
    const [y, h] = [1.65, 4.85];
    panel(slide, x, y, COL_W, h, `Stat ${i + 1}`);
    iconCircle(slide, s.icon, x + 0.35, y + 0.35, 0.75, `Stat ${i + 1}`);
    text(slide, s.big, { x: x + 0.35, y: y + 1.25, w: COL_W - 0.7, h: 1.05, fontFace: F.head, bold: true, fontSize: 60, valign: "middle", objectName: `Stat ${i + 1} figure` });
    text(slide, s.line, { x: x + 0.35, y: y + 2.4, w: COL_W - 0.7, h: 1.35, fontSize: 17 });
    text(slide, s.source, { x: x + 0.35, y: y + h - 0.95, w: COL_W - 0.7, h: 0.7, fontSize: 11, color: DUSK, valign: "bottom", objectName: `Stat ${i + 1} source` });
  });
  slide.addNotes(
    [
      "[About 13 s.]",
      "",
      "And this isn't a niche. The Philippines has 1.24 million MSMEs: 99.63% of all businesses, and nine in ten are micro shops. About 190,000 of them serve food or lodging, and cafés and milk tea shops are where we start. Their regulars are ready: in 2025, 72% of payments to shops were already digital.",
      "",
      "Sources (full links in pitch/SOURCES.md):",
      "- DTI, 2024 Philippine MSME Statistics, from the PSA 2024 List of Establishments: https://www.dti.gov.ph/dti-knowledge-hub/dti-statistics/dti-msme-statistics/ . 1,236,908 MSMEs of 1,241,476 businesses (99.63%); micro 1,125,476 (90.66%); Accommodation and Food Service 15.41% of MSMEs.",
      "- 190K+ is our arithmetic: 15.41% × 1,236,908 = about 190,600.",
      "- BSP, 2025 Report on E-payments Measurement, printed p. 4 (PDF p. 8): digital share of merchant payment volume rose from 12.74% in 2018 to 72.13% in 2025. https://www.bsp.gov.ph/PaymentAndSettlement/2025_Report_on_E-payments_Measurement.pdf",
    ].join("\n"),
  );
}

{
  const slide = pres.addSlide({ masterName: CONTENT, sectionTitle: "Opening" });
  title(slide, "One Wallet. Every shop's own Card");
  const steps = [
    ["Set up your Card", "Add your logo and color, then pick a ready-made Program for your kind of shop."],
    ["Put up your Join QR", "Your suki scan it with their phone camera. There's no app to download."],
    ["Give Stamps at the counter", "Scan their Card QR to give Stamps and Points. Rewards unlock right on their phone."],
  ];
  steps.forEach(([head, line], i) => {
    const y = 1.85 + i * 1.6;
    slide.addText(String(i + 1), { x: 0.6, y, w: 0.75, h: 0.75, isTextBox: true, margin: 0, shape: S.ellipse, fill: { color: MANGO }, line: { color: INK, width: 2 }, shadow: sticker(2.5), fontFace: F.head, bold: true, fontSize: 24, color: INK, align: "center", valign: "middle", objectName: `Step ${i + 1}` });
    text(slide, head, { x: 1.65, y: y - 0.04, w: 5.6, h: 0.45, fontFace: F.head, bold: true, fontSize: 22, valign: "middle" });
    text(slide, line, { x: 1.65, y: y + 0.43, w: 5.6, h: 0.75, fontSize: 16, color: DUSK });
  });
  phone(slide, "phone-stamps-landed.png", { x: 10.0, y: 1.75, h: 4.9, angle: 6, alt: "Kapé Tayo's Card on Bea's phone right after a Give: Salamat, suki! +1 Balik-Balik, +2 Latte Lover, +12 pts", name: "Stamps landed" });
  phone(slide, "phone-wallet.png", { x: 7.6, y: 1.55, h: 5.25, angle: -3, alt: "Bea's Wallet: her Gupit Kanto Card at 9 of 10 Stamps, with Isang stamp na lang!", name: "Wallet" });
  slide.addNotes(
    [
      "[About 10 s. Then walk to the laptop.]",
      "",
      "SukiPass puts each shop's own card on its regulars' phones, with no app to download. One Wallet, and every shop keeps its own brand. The shop sets up its Card, puts up a Join QR, and gives Stamps at the counter.",
      "",
      "Let me show you. I just opened a café, Kapé Tayo.",
      "",
      "[Next slide: Live demo. Leave it on the projector for the whole demo.]",
    ].join("\n"),
  );
}

// ---------------------------------------------------------------------------------------------
// Live demo

pres.addSection({ title: "Live demo" });

{
  const slide = pres.addSlide({ masterName: SECTION, sectionTitle: "Live demo" });
  title(slide, "Live demo");
  body(slide, "Gather round the laptop and the phone. Watch for three things:");
  const watch = [
    ["icon-storefront.png", "A shop goes live in a minute", "Kapé Tayo signs up, picks its color and gets a ready-made Program."],
    ["icon-camera.png", "A regular joins with the camera", "No app store, no download. The Card drops into Bea's Wallet."],
    ["icon-lightning.png", "Stamps land live", "The counter confirms, and her phone fills in by itself."],
  ];
  const tileW = 3.7;
  const gap = (11.73 - 3 * tileW) / 2;
  watch.forEach(([icon, head, line], i) => {
    const x = 0.8 + i * (tileW + gap);
    const y = 3.05;
    panel(slide, x, y, tileW, 3.2, `Watch ${i + 1}`, CREAM, stickerLg(HEX.accent1));
    iconCircle(slide, icon, x + 0.35, y + 0.35, 0.8, `Watch ${i + 1}`);
    text(slide, head, { x: x + 0.35, y: y + 1.35, w: tileW - 0.7, h: 0.8, fontFace: F.head, bold: true, fontSize: 21 });
    text(slide, line, { x: x + 0.35, y: y + 2.15, w: tileW - 0.7, h: 0.9, fontSize: 15, color: DUSK });
  });
  slide.addNotes(
    [
      "[Leave this up for the whole demo: 0:40 to 4:20. The demo script is DEMO-DAY.md section 4.]",
      "",
      "Beat 1 (0:40-0:50), laptop tab 1: the landing page. \"Let me show you. I just opened a café, Kapé Tayo.\" Click Simulan na.",
      "Beat 2 (0:50-1:50), laptop tab 1: onboard Kapé Tayo, then Show your Join QR.",
      "Beat 3 (1:50-2:20), phone: the camera opens the Join QR, then Add to Wallet.",
      "Beat 4 (2:20-3:10), laptop tab 1 + phone: Counter mode, Iced Latte ×2 + Ensaymada, Confirm. Stamps land.",
      "Beat 5 (3:10-4:00), laptop tab 2 + phone: Gupit Kanto, Haircut, Confirm. Libreng gupit! Then Redeem.",
      "Beat 6 (4:00-4:20), laptop tab 2: the dashboard. Then come back to the projector: next slide is pricing.",
      "",
      "IF THE DEMO DIES: type 9 and press Enter for the backup screenshots (slides 9-13). Afterwards, type 6 and press Enter for pricing.",
    ].join("\n"),
  );
}

// ---------------------------------------------------------------------------------------------
// Close

pres.addSection({ title: "Close" });

{
  const slide = pres.addSlide({ masterName: CONTENT, sectionTitle: "Close" });
  title(slide, "Pay as your suki grow");
  const tiers = [
    { name: "Libre", line: "For your first suki", price: "0", members: "Up to 50 Members" },
    { name: "Negosyo", line: "About ₱10 a day", price: "299", members: "Up to 500 Members", popular: true },
    { name: "Asenso", line: "For shops that keep growing", price: "799", members: "Unlimited Members", soon: "Soon: multiple branches and Staff accounts" },
  ];
  tiers.forEach((t, i) => {
    const x = COL_X[i];
    const [y, h] = [1.75, 3.75];
    panel(slide, x, y, COL_W, h, `${t.name} tier`);
    text(slide, t.name, { x: x + 0.35, y: y + 0.38, w: COL_W - 0.7, h: 0.5, fontFace: F.head, bold: true, fontSize: 28, valign: "middle" });
    // "₱10" here is Quicksand (the body font), which has the ₱ glyph.
    text(slide, t.line, { x: x + 0.35, y: y + 0.92, w: COL_W - 0.7, h: 0.35, fontSize: 15, color: DUSK, valign: "middle" });
    text(
      slide,
      [
        { text: "₱", options: { fontFace: F.bold, bold: true, fontSize: 40, charSpacing: 3 } },
        { text: t.price, options: { fontFace: F.head, bold: true, fontSize: 54 } },
        { text: " / month", options: { fontFace: F.bold, bold: true, fontSize: 15, color: DUSK } },
      ],
      { x: x + 0.35, y: y + 1.4, w: COL_W - 0.7, h: 0.95, valign: "middle", objectName: `${t.name} price` },
    );
    text(slide, t.members, { x: x + 0.35, y: y + 2.5, w: COL_W - 0.7, h: 0.4, fontFace: F.semi, fontSize: 19, valign: "middle" });
    if (t.soon) text(slide, t.soon, { x: x + 0.35, y: y + 3.0, w: COL_W - 0.7, h: 0.6, fontSize: 14, color: DUSK });
    if (t.popular) {
      slide.addText("Most popular", { x: x + COL_W / 2 - 0.85, y: y - 0.24, w: 1.7, h: 0.46, rotate: -2, isTextBox: true, margin: 0, shape: S.roundRect, rectRadius: 0.23, fill: { color: MANGO }, line: { color: INK, width: 2 }, shadow: sticker(2), fontFace: F.head, bold: true, fontSize: 14, color: INK, align: "center", valign: "middle", objectName: "Most popular" });
    }
  });
  slide.addImage({ path: asset("icon-check-ink.png"), x: 0.6, y: 5.96, w: 0.38, h: 0.38, altText: "Included", objectName: "Every tier check" });
  text(
    slide,
    [
      { text: "Every tier gets the whole product: ", options: { fontFace: F.bold, bold: true } },
      { text: "Stamp goals and Points · Join QR · Counter mode · Dashboard" },
    ],
    { x: 1.1, y: 5.92, w: 11.6, h: 0.46, fontSize: 17, valign: "middle", objectName: "Every tier" },
  );
  slide.addNotes(
    [
      "[About 15 s. Back at the projector after the dashboard.]",
      "",
      "It's free for a shop's first 50 suki, and ₱299 a month, about ₱10 a day, for up to 500. Every tier gets the whole product.",
    ].join("\n"),
  );
}

{
  const slide = pres.addSlide({ masterName: SECTION, sectionTitle: "Close" });
  title(slide, "Bawat balik, may stamp.");
  body(slide, "Every visit counts.");
  text(slide, "What's next", { x: 0.8, y: 3.4, w: 5, h: 0.4, fontFace: F.semi, fontSize: 20, color: MANGO, valign: "middle" });
  const next = [
    ["icon-buildings.png", "Multiple branches", "One Business, every branch's counter"],
    ["icon-users.png", "Staff accounts", "Each cashier signs in to Counter mode"],
  ];
  const tileW = 3.7;
  const gap = (11.73 - 3 * tileW) / 2;
  next.forEach(([icon, head, line], i) => {
    const x = 0.8 + i * (tileW + gap);
    const y = 4.0;
    panel(slide, x, y, tileW, 1.6, head, CREAM, stickerLg(HEX.accent1));
    iconCircle(slide, icon, x + 0.3, y + 0.42, 0.75, head);
    text(slide, head, { x: x + 1.25, y: y + 0.3, w: tileW - 1.5, h: 0.45, fontFace: F.head, bold: true, fontSize: 19, valign: "middle" });
    text(slide, line, { x: x + 1.25, y: y + 0.78, w: tileW - 1.5, h: 0.6, fontSize: 14, color: DUSK });
  });
  const x = 0.8 + 2 * (tileW + gap);
  text(slide, "Thank you!", { x, y: 4.0, w: tileW, h: 0.75, fontFace: F.head, bold: true, fontSize: 44, color: CREAM, valign: "middle" });
  slide.addImage({ path: asset("sukipass-mark.png"), x, y: 4.9, w: 0.7, h: 0.7, altText: "SukiPass mark", objectName: "Mark" });
  text(
    slide,
    [
      { text: "Suki", options: { color: CREAM } },
      { text: "Pass", options: { color: MANGO } },
    ],
    { x: x + 0.85, y: 4.9, w: tileW - 0.85, h: 0.7, fontFace: F.head, bold: true, fontSize: 34, valign: "middle", objectName: "Wordmark" },
  );
  slide.addNotes(
    [
      "[About 15 s.]",
      "",
      "Bawat balik, may stamp. Every visit counts. Next up are multiple branches and Staff accounts. That's SukiPass. Thank you!",
      "",
      "[Stop here. The slides after this are the backup section.]",
    ].join("\n"),
  );
}

// ---------------------------------------------------------------------------------------------
// Backup

pres.addSection({ title: "Backup" });

const BEATS = [
  [9, "Beat 2", "A shop sets up in a minute"],
  [10, "Beat 3", "A regular joins with no app"],
  [11, "Beat 4", "Stamps land the moment the counter confirms"],
  [12, "Beat 5", "The 10th Stamp unlocks a Reward"],
  [13, "Beat 6", "The owner sees who comes back"],
];

{
  const slide = pres.addSlide({ masterName: SECTION, sectionTitle: "Backup" });
  title(slide, "Backup: the demo, beat by beat");
  body(slide, "Only if the live demo stalls. Narrate these, then type 6 and press Enter for pricing.");
  BEATS.forEach(([n, beat, head], i) => {
    const y = 3.0 + i * 0.66;
    slide.addText(String(n), { x: 0.8, y, w: 0.52, h: 0.48, isTextBox: true, margin: 0, shape: S.roundRect, rectRadius: 0.12, fill: { type: "none" }, line: { color: CREAM, width: 1.5 }, fontFace: F.head, bold: true, fontSize: 18, color: CREAM, align: "center", valign: "middle" });
    text(slide, [
      { text: `${beat}  `, options: { fontFace: F.semi, color: MANGO } },
      { text: head, options: { fontFace: F.body, color: CREAM } },
    ], { x: 1.55, y, w: 10.5, h: 0.48, fontSize: 20, valign: "middle" });
  });
  slide.addNotes("Backup section. Only use it if the live demo fails. Click through slides 9 to 13, then type 6 and press Enter for pricing.");
}

/** A backup slide: the beat's title, a small "Backup · Beat N" label, then its screenshots. */
function beatSlide(index, notes) {
  const [n, beat, head] = BEATS[index];
  const slide = pres.addSlide({ masterName: CONTENT, sectionTitle: "Backup" });
  title(slide, head);
  text(slide, `BACKUP · ${beat.toUpperCase()} · SLIDE ${n}`, { x: 0.6, y: 1.3, w: 6, h: 0.28, fontFace: F.bold, bold: true, fontSize: 11, color: DUSK, charSpacing: 2, valign: "middle" });
  slide.addNotes(notes);
  return slide;
}

/** A laptop screenshot on the left and two phones on the right, each with a caption. */
function laptopAndPhones(slide, laptopShot, phones) {
  const phoneH = 4.6;
  const phoneW = ((phoneH - 0.24) * 780) / 1688 + 0.24;
  const px = [12.733 - 2 * phoneW - 0.3, 12.733 - phoneW];
  const y = 1.7;
  const frameH = ((6.7 - 0.2) * 10) / 16 + 0.2;
  laptop(slide, laptopShot.file, { x: 0.6, y: y + (phoneH - frameH) / 2, w: 6.7, alt: laptopShot.alt, name: "Laptop" });
  caption(slide, laptopShot.caption, 0.6, y + phoneH + 0.18, 6.7);
  phones.forEach((p, i) => {
    phone(slide, p.file, { x: px[i], y, h: phoneH, alt: p.alt, name: `Phone ${i + 1}` });
    caption(slide, p.caption, px[i], y + phoneH + 0.18, phoneW, "center");
  });
}

{
  const slide = beatSlide(
    0,
    [
      "My logo, my color: this is exactly what my customers will see. I pick what kind of shop I am, and I get a ready-made loyalty program. Balik-Balik gives a stamp every visit, Latte Lover gives a stamp for every iced latte, and there are points on everything. I can tweak it, but it already works.",
    ].join("\n"),
  );
  const w = (12.133 - 0.3) / 2;
  const frameH = laptop(slide, "laptop-onboarding-color.jpg", { x: 0.6, y: 1.85, w, alt: "Onboarding, Color step: Coffee picked, and the Card preview turns coffee brown", name: "Color step" });
  laptop(slide, "laptop-onboarding-program.jpg", { x: 0.6 + w + 0.3, y: 1.85, w, alt: "Onboarding, Program step: the ready-made Cafe Program with Items, prices and Points", name: "Program step" });
  caption(slide, "Pick a color: the Card preview changes as you click", 0.6, 1.85 + frameH + 0.2, w);
  caption(slide, "A ready-made Cafe Program: Items, Stamp goals and Points Rewards", 0.6 + w + 0.3, 1.85 + frameH + 0.2, w);
}

{
  const slide = beatSlide(
    1,
    "Bea is one of my regulars. She just points her phone camera, with no app store and no download. She already uses SukiPass at her barber and her milk tea place, so Kapé Tayo's card drops right into the same Wallet. One Wallet, and every shop keeps its own brand.",
  );
  laptopAndPhones(slide, { file: "laptop-join-qr.jpg", alt: "Kapé Tayo's Join QR on the laptop, in its coffee brown, with its link underneath", caption: "Kapé Tayo's Join QR, in its own brand" }, [
    { file: "phone-join.png", alt: "Kapé Tayo's Business page on the phone, with Add to Wallet", caption: "Add to Wallet" },
    { file: "phone-wallet-added.png", alt: "Bea's Wallet with the new Kapé Tayo Card and the toast Added to your Wallet", caption: "In her Wallet" },
  ]);
}

{
  const slide = beatSlide(
    2,
    "At the counter, my staff scan Bea's card with any laptop webcam. Two iced lattes and an ensaymada. The stamps land the moment I confirm. Nobody taps anything on her phone.",
  );
  laptopAndPhones(slide, { file: "laptop-counter-give.jpg", alt: "Counter mode at Kapé Tayo: Iced Latte ×2 and Ensaymada picked, total +1 Balik-Balik · +2 Latte Lover · +12 pts", caption: "Counter mode: +1 Balik-Balik · +2 Latte Lover · +12 pts" }, [
    { file: "phone-card-qr.png", alt: "Bea's Card QR with her code 123 456, waiting for the counter", caption: "Card QR open" },
    { file: "phone-stamps-landed.png", alt: "Salamat, suki! The Stamps landed and Points rolled to 12", caption: "Salamat, suki!" },
  ]);
}

{
  const slide = beatSlide(
    3,
    "Bea's also a regular at Gupit Kanto, the barbershop down the street. Nine out of ten stamps. One more haircut... Libreng gupit! Her tenth stamp just unlocked a free haircut. Redeemed: the card resets, and she's already working toward the next one.",
  );
  laptopAndPhones(slide, { file: "laptop-gupit-redeem.jpg", alt: "Gupit Kanto's Counter mode: Bea at 10 of 10 Suki Cuts, with Libreng gupit and ₱50 off picked to Redeem", caption: "Redeem: Libreng gupit and ₱50 off" }, [
    { file: "phone-reward-ready.png", alt: "Libreng gupit! Reward ready, full screen in Gupit Kanto red, with a READY stamp", caption: "Reward ready" },
    { file: "phone-redeemed.png", alt: "REDEEMED slams over the Reward ready screen", caption: "REDEEMED" },
  ]);
}

{
  const slide = beatSlide(
    4,
    "And the owner finally sees who comes back: Members, Visits this week and Rewards redeemed. Bea's haircut from ten seconds ago is right at the top.\n\n[Then type 6 and press Enter for pricing.]",
  );
  const frameH = laptop(slide, "laptop-dashboard.jpg", { x: 0.6, y: 1.8, w: 7.7, alt: "Gupit Kanto's dashboard: 25 Members, 41 Visits, Stamps and Points given and Rewards redeemed for the last 7 days, Visits per day for 4 weeks, and Bea's Redeem and Visit at the top of the feed", name: "Dashboard" });
  const facts = [
    ["icon-users.png", "Who comes back", "Members, Visits, Stamps, Points and Rewards: last 7 days"],
    ["icon-storefront.png", "Four weeks at a glance", "Visits per day, with the last week marked"],
    ["icon-lightning.png", "Live from the counter", "Bea's Haircut and Redeem top the feed"],
  ];
  facts.forEach(([icon, head, line], i) => {
    const y = 1.85 + i * ((frameH - 0.4) / 3 + 0.05);
    iconCircle(slide, icon, 8.75, y, 0.7, head);
    text(slide, head, { x: 9.65, y: y - 0.02, w: 3.08, h: 0.4, fontFace: F.head, bold: true, fontSize: 18, valign: "middle" });
    text(slide, line, { x: 9.65, y: y + 0.4, w: 3.08, h: 0.8, fontSize: 14, color: DUSK });
  });
}

// ---------------------------------------------------------------------------------------------
// Write, then put the theme's own colors in (pptxgenjs writes Office's palette).

await pres.writeFile({ fileName: OUT });
await applyTheme(OUT, THEME);
console.log(`Wrote ${OUT}`);

async function applyTheme(file, theme) {
  const slots = ["dk1", "lt1", "dk2", "lt2", "accent1", "accent2", "accent3", "accent4", "accent5", "accent6", "hlink", "folHlink"];
  const zip = await JSZip.loadAsync(readFileSync(file));
  const part = "ppt/theme/theme1.xml";
  const scheme = `<a:clrScheme name="${theme.name}">${slots.map((k) => `<a:${k}><a:srgbClr val="${theme.colors[k]}"/></a:${k}>`).join("")}</a:clrScheme>`;
  const xml = (await zip.file(part).async("string"))
    .replace(/<a:clrScheme\b[\s\S]*?<\/a:clrScheme>/, () => scheme)
    .replace(/(<a:(?:theme|fontScheme)\b[^>]*?\bname=")[^"]*"/g, (_, head) => `${head}${theme.name}"`);
  if (!xml.includes(scheme)) throw new Error(`${part} has no color scheme to replace`);
  zip.file(part, xml);
  for (const name of Object.keys(zip.files)) {
    if (zip.files[name].dir) {
      delete zip.files[name]; // Folder entries are not parts.
      continue;
    }
    if (!name.endsWith(".xml")) continue;
    const bad = (await zip.file(name).async("string")).match(/<a:srgbClr val="((?![0-9A-Fa-f]{6}")[^"]*)"/);
    if (bad) throw new Error(`${name} has a color "${bad[1]}" that is not hex: a scheme color went to a hex-only option`);
  }
  writeFileSync(file, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}
