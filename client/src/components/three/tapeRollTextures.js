import {
  CanvasTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace
} from 'three';

/**
 * Deterministic pseudo-random generator for reproducible procedural textures.
 */
function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

/**
 * Parse a 6-digit hex color string into RGB components (0-255).
 */
export function parseHexToRgb(hex, fallbackHex = '#0B4F9C') {
  const safe =
    typeof hex === 'string' && /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex.slice(1) : fallbackHex.slice(1);
  return {
    r: Number.parseInt(safe.slice(0, 2), 16),
    g: Number.parseInt(safe.slice(2, 4), 16),
    b: Number.parseInt(safe.slice(4, 6), 16)
  };
}

function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('')}`;
}

function shadeHex(hex, amount) {
  const { r, g, b } = parseHexToRgb(hex);
  const mix = amount >= 0 ? 255 : 0;
  const t = Math.abs(amount);
  return rgbToHex(r + (mix - r) * t, g + (mix - g) * t, b + (mix - b) * t);
}

/**
 * Pick high-contrast ink color for any arbitrary custom product finish.
 */
export function getContrastInkColor(hex) {
  const { r, g, b } = parseHexToRgb(hex);
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const lum = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return lum > 0.42 ? '#082F5E' : '#FFFFFF';
}

export const TAPE_FINISH_PRESETS = [
  {
    id: 'slate-blue',
    label: 'Corporate Blue',
    swatch: '#0B4F9C',
    colorHex: '#0B4F9C',
    opacity: 1,
    kind: 'gloss-film',
    inkColor: '#FFFFFF',
    accentLineColor: 'rgba(255,255,255,0.42)',
    edgeLayerBase: '#0A498F',
    edgeLayerLight: '#2A72C4',
    edgeLayerDark: '#062C58',
    roughness: 0.2,
    metalness: 0.05,
    clearcoat: 0.95,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.05
  },
  {
    id: 'amber-tan',
    label: 'Kraft / Tan',
    swatch: '#B47B44',
    colorHex: '#B6804B',
    opacity: 1,
    kind: 'kraft',
    inkColor: '#1E140D',
    accentLineColor: 'rgba(30,20,13,0.34)',
    edgeLayerBase: '#A6713E',
    edgeLayerLight: '#CE9B66',
    edgeLayerDark: '#704923',
    roughness: 0.72,
    metalness: 0.0,
    clearcoat: 0.08,
    clearcoatRoughness: 0.62,
    envMapIntensity: 0.72
  },
  {
    id: 'clear-film',
    label: 'Clear Film',
    swatch: '#DCEBFB',
    colorHex: '#DCEBFB',
    opacity: 0.36,
    kind: 'clear',
    inkColor: '#083A75',
    inkHaloColor: 'rgba(255,255,255,0.92)',
    accentLineColor: 'rgba(8,58,117,0.48)',
    edgeLayerBase: '#D5E2ED',
    edgeLayerLight: '#F3F8FD',
    edgeLayerDark: '#9EB2C4',
    roughness: 0.12,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35
  },
  {
    id: 'metallic-silver',
    label: 'Metallic Foil',
    swatch: '#A8B3C2',
    colorHex: '#B3BDCB',
    opacity: 1,
    kind: 'metallic',
    inkColor: '#082F5E',
    accentLineColor: 'rgba(8,47,94,0.35)',
    edgeLayerBase: '#98A3B3',
    edgeLayerLight: '#DCE3EC',
    edgeLayerDark: '#647082',
    roughness: 0.24,
    metalness: 0.88,
    clearcoat: 0.62,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.25
  }
];

/**
 * Build a preset-compatible finish descriptor for an arbitrary product hex color.
 */
export function buildCustomFinish(colorHex, opacity = 0.94) {
  const safeOpacity = Number.isFinite(Number(opacity))
    ? Math.max(0.25, Math.min(1, Number(opacity)))
    : 0.94;
  const isClear = safeOpacity < 0.78;
  return {
    id: 'configured',
    label: 'Configured Finish',
    swatch: colorHex,
    colorHex,
    opacity: isClear ? safeOpacity : 1,
    kind: isClear ? 'clear' : 'gloss-film',
    inkColor: isClear ? '#083A75' : getContrastInkColor(colorHex),
    inkHaloColor: isClear ? 'rgba(255,255,255,0.9)' : undefined,
    accentLineColor:
      isClear || getContrastInkColor(colorHex) !== '#FFFFFF'
        ? 'rgba(8,47,94,0.38)'
        : 'rgba(255,255,255,0.42)',
    edgeLayerBase: colorHex,
    edgeLayerLight: shadeHex(colorHex, 0.22),
    edgeLayerDark: shadeHex(colorHex, -0.34),
    roughness: isClear ? 0.14 : 0.22,
    metalness: isClear ? 0.03 : 0.06,
    clearcoat: isClear ? 1.0 : 0.9,
    clearcoatRoughness: isClear ? 0.06 : 0.12,
    envMapIntensity: isClear ? 1.3 : 1.0
  };
}

/**
 * Helper to draw bold tracked uppercase text centered at (cx, cy).
 */
function drawTrackedText(ctx, text, cx, cy, trackingPx, mode = 'fill') {
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth = widths.reduce((sum, w) => sum + w, 0) + trackingPx * (chars.length - 1);
  let cursorX = cx - totalWidth / 2;

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  for (let i = 0; i < chars.length; i += 1) {
    if (mode === 'stroke') {
      ctx.strokeText(chars[i], cursorX, cy);
    } else {
      ctx.fillText(chars[i], cursorX, cy);
    }
    cursorX += widths[i] + trackingPx;
  }
  return totalWidth;
}

/**
 * Create the crisp cylindrical outer-wall textures for a tape finish:
 * - map (color / optional alpha for clear film)
 * - inkMap (separate fully opaque branding layer for clear film)
 * - roughnessMap (glossier film, slightly satin flexo ink)
 * - bumpMap (subtle substrate grain + faint ink relief + start seam)
 *
 * Canvas is 4096 x 512 (ratio 8:1), matched to cylinder geometry so text is never stretched.
 */
export function createOuterTapeTextures(finish, maxAnisotropy = 4) {
  const width = 4096;
  const height = 512;
  const repeats = 4; // 90 deg spacing: full BLUEMOON TAPES always visible from any angle
  const tileWidth = width / repeats;
  const rand = createSeededRandom(finish.id === 'amber-tan' ? 4109 : 7321);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d');

  const isClear = finish.kind === 'clear';
  const baseRoughGray =
    finish.kind === 'kraft' ? 192 : finish.kind === 'metallic' ? 68 : isClear ? 34 : 52;
  rCtx.fillStyle = `rgb(${baseRoughGray},${baseRoughGray},${baseRoughGray})`;
  rCtx.fillRect(0, 0, width, height);

  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, width, height);

  // 1. Paint physical substrate
  if (finish.kind === 'kraft') {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, shadeHex(finish.colorHex, -0.07));
    grad.addColorStop(0.22, shadeHex(finish.colorHex, 0.04));
    grad.addColorStop(0.55, finish.colorHex);
    grad.addColorStop(0.84, shadeHex(finish.colorHex, -0.03));
    grad.addColorStop(1, shadeHex(finish.colorHex, -0.1));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle horizontal crepe / kraft paper fibers
    for (let i = 0; i < 1600; i += 1) {
      const x = rand() * width;
      const y = rand() * height;
      const len = 18 + rand() * 88;
      const alpha = 0.05 + rand() * 0.1;
      const dark = rand() > 0.35;
      ctx.strokeStyle = dark ? `rgba(74, 44, 18, ${alpha})` : `rgba(244, 214, 174, ${alpha * 0.9})`;
      ctx.lineWidth = 0.8 + rand() * 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + (rand() - 0.5) * 3.5);
      ctx.stroke();

      const bVal = dark ? 112 : 144;
      bCtx.strokeStyle = `rgba(${bVal},${bVal},${bVal},0.35)`;
      bCtx.lineWidth = 1.2;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x + len, y);
      bCtx.stroke();
    }

    // Tiny natural cellulose flecks
    for (let i = 0; i < 900; i += 1) {
      const x = rand() * width;
      const y = rand() * height;
      const w = 1.5 + rand() * 4.5;
      const h = 1 + rand() * 2;
      ctx.fillStyle =
        rand() > 0.3 ? 'rgba(68, 39, 15, 0.22)' : 'rgba(232, 198, 155, 0.2)';
      ctx.fillRect(x, y, w, h);
    }
  } else if (finish.kind === 'metallic') {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#8D99A8');
    grad.addColorStop(0.18, '#C8D1DC');
    grad.addColorStop(0.45, '#AEB8C6');
    grad.addColorStop(0.72, '#D3DCE6');
    grad.addColorStop(1, '#8490A0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Fine brushed aluminum horizontal grain
    for (let i = 0; i < 1200; i += 1) {
      const y = rand() * height;
      const x = rand() * width;
      const len = 80 + rand() * 340;
      const bright = rand() > 0.5;
      const alpha = 0.04 + rand() * 0.09;
      ctx.strokeStyle = bright ? `rgba(255,255,255,${alpha})` : `rgba(60,72,88,${alpha})`;
      ctx.lineWidth = 0.7 + rand() * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();

      const rv = bright ? 50 : 88;
      rCtx.strokeStyle = `rgba(${rv},${rv},${rv},0.28)`;
      rCtx.lineWidth = 1;
      rCtx.beginPath();
      rCtx.moveTo(x, y);
      rCtx.lineTo(x + len, y);
      rCtx.stroke();

      const bv = bright ? 136 : 120;
      bCtx.strokeStyle = `rgba(${bv},${bv},${bv},0.25)`;
      bCtx.lineWidth = 0.8;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x + len, y);
      bCtx.stroke();
    }
  } else if (isClear) {
    // Semi-transparent glossy crystal BOPP film base
    ctx.clearRect(0, 0, width, height);
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, 'rgba(220, 234, 248, 0.58)');
    grad.addColorStop(0.14, 'rgba(242, 248, 255, 0.38)');
    grad.addColorStop(0.5, 'rgba(228, 240, 252, 0.28)');
    grad.addColorStop(0.86, 'rgba(242, 248, 255, 0.38)');
    grad.addColorStop(1, 'rgba(210, 226, 242, 0.58)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle film winding micro-lines catching light
    for (let i = 0; i < 240; i += 1) {
      const y = rand() * height;
      ctx.strokeStyle =
        rand() > 0.45 ? 'rgba(255, 255, 255, 0.14)' : 'rgba(140, 175, 208, 0.08)';
      ctx.lineWidth = 0.8 + rand() * 1.2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Fine frosted inner lip sheen lines along top & bottom edges of clear roll
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(0, 0, width, 10);
    ctx.fillRect(0, height - 10, width, 10);
  } else {
    // Glossy corporate / custom colored BOPP film
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, shadeHex(finish.colorHex, -0.14));
    grad.addColorStop(0.08, shadeHex(finish.colorHex, -0.02));
    grad.addColorStop(0.35, shadeHex(finish.colorHex, 0.08));
    grad.addColorStop(0.68, finish.colorHex);
    grad.addColorStop(0.92, shadeHex(finish.colorHex, -0.04));
    grad.addColorStop(1, shadeHex(finish.colorHex, -0.16));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Ultra-subtle extruded BOPP micro-striations
    for (let i = 0; i < 420; i += 1) {
      const y = rand() * height;
      ctx.strokeStyle =
        rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.035)';
      ctx.lineWidth = 0.8 + rand() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  // Subtle vertical overlap seam where the outermost tape layer starts (u = 0 / seam)
  ctx.fillStyle = isClear ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.16)';
  ctx.fillRect(0, 0, 5, height);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(5, 0, 3, height);
  bCtx.fillStyle = 'rgb(168,168,168)';
  bCtx.fillRect(0, 0, 4, height);
  bCtx.fillStyle = 'rgb(98,98,98)';
  bCtx.fillRect(4, 0, 4, height);

  // Edge ambient darkening on opaque films for cylindrical depth
  if (!isClear) {
    const topEdge = ctx.createLinearGradient(0, 0, 0, 26);
    topEdge.addColorStop(0, 'rgba(0,0,0,0.22)');
    topEdge.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topEdge;
    ctx.fillRect(0, 0, width, 26);

    const botEdge = ctx.createLinearGradient(0, height - 26, 0, height);
    botEdge.addColorStop(0, 'rgba(0,0,0,0)');
    botEdge.addColorStop(1, 'rgba(0,0,0,0.24)');
    ctx.fillStyle = botEdge;
    ctx.fillRect(0, height - 26, width, 26);
  }

  // 2. Branding layer (baked directly into opaque canvas, OR separate crisp opaque layer for Clear Film)
  let inkCanvas = null;
  if (isClear) {
    inkCanvas = document.createElement('canvas');
    inkCanvas.width = width;
    inkCanvas.height = height;
  }
  const tCtx = inkCanvas ? inkCanvas.getContext('2d') : ctx;

  // Fine industrial flexo framing pinstripes
  const stripeTopY = 66;
  const stripeBotY = height - 66;
  const stripeThickness = 4;

  const drawBrandingMarks = (targetCtx, isBump = false, isRough = false) => {
    const fillCol = isBump
      ? 'rgb(154,154,154)'
      : isRough
        ? 'rgb(96,96,96)'
        : finish.inkColor;
    const lineCol = isBump
      ? 'rgb(144,144,144)'
      : isRough
        ? 'rgb(96,96,96)'
        : finish.accentLineColor;

    // Pinstripes framing the printed band
    targetCtx.fillStyle = lineCol;
    targetCtx.fillRect(0, stripeTopY, width, stripeThickness);
    targetCtx.fillRect(0, stripeBotY - stripeThickness, width, stripeThickness);

    if (isClear && !isBump && !isRough && finish.inkHaloColor) {
      targetCtx.save();
      targetCtx.strokeStyle = finish.inkHaloColor;
      targetCtx.lineWidth = 10;
      targetCtx.lineJoin = 'round';
      targetCtx.miterLimit = 2;
      targetCtx.font = '800 88px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
      for (let i = 0; i < repeats; i += 1) {
        const cx = i * tileWidth + tileWidth * 0.5;
        drawTrackedText(targetCtx, 'BLUEMOON TAPES', cx, height * 0.5, 4, 'stroke');
      }
      targetCtx.restore();
    }

    targetCtx.fillStyle = fillCol;
    targetCtx.font = '800 88px "Segoe UI", "Helvetica Neue", Arial, sans-serif';

    for (let i = 0; i < repeats; i += 1) {
      const cx = i * tileWidth + tileWidth * 0.5;
      drawTrackedText(targetCtx, 'BLUEMOON TAPES', cx, height * 0.5, 4, 'fill');

      // Subtle minimal diamond divider between repeats (no extra text)
      const dx = i * tileWidth;
      const dy = height * 0.5;
      const r = 10;
      targetCtx.beginPath();
      targetCtx.moveTo(dx, dy - r);
      targetCtx.lineTo(dx + r, dy);
      targetCtx.lineTo(dx, dy + r);
      targetCtx.lineTo(dx - r, dy);
      targetCtx.closePath();
      targetCtx.fill();

      // Mirror divider at right boundary so wrap at u=0 / u=1 is seamless
      if (i === repeats - 1) {
        targetCtx.beginPath();
        targetCtx.moveTo(width, dy - r);
        targetCtx.lineTo(width + r, dy);
        targetCtx.lineTo(width, dy + r);
        targetCtx.lineTo(width - r, dy);
        targetCtx.closePath();
        targetCtx.fill();
      }
    }
  };

  drawBrandingMarks(tCtx, false, false);
  drawBrandingMarks(bCtx, true, false);
  if (finish.kind !== 'kraft') {
    drawBrandingMarks(rCtx, false, true);
  }

  const configureTex = (canvas, isColor = false) => {
    const tex = new CanvasTexture(canvas);
    tex.wrapS = RepeatWrapping;
    tex.wrapT = RepeatWrapping;
    tex.anisotropy = maxAnisotropy;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.magFilter = LinearFilter;
    if (isColor) {
      tex.colorSpace = SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: configureTex(colorCanvas, true),
    inkMap: inkCanvas ? configureTex(inkCanvas, true) : null,
    roughnessMap: configureTex(roughCanvas, false),
    bumpMap: configureTex(bumpCanvas, false)
  };
}

/**
 * Create planar concentric wound-layer textures for the flat top and bottom annular
 * faces of the tape roll (hundreds of tightly wound layers + radial AO + bump rings).
 */
export function createWoundLayersTextures(finish, innerNormRatio, maxAnisotropy = 4) {
  const size = 1024;
  const half = size / 2;
  const rand = createSeededRandom(finish.id === 'amber-tan' ? 9923 : 5113);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  const isClear = finish.kind === 'clear';
  const baseColor = finish.edgeLayerBase || finish.colorHex;
  const lightColor = finish.edgeLayerLight || shadeHex(baseColor, 0.22);
  const darkColor = finish.edgeLayerDark || shadeHex(baseColor, -0.32);

  // Fill background
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);
  const baseR = finish.kind === 'kraft' ? 195 : isClear ? 72 : 84;
  rCtx.fillStyle = `rgb(${baseR},${baseR},${baseR})`;
  rCtx.fillRect(0, 0, size, size);

  const innerPx = innerNormRatio * half;
  const outerPx = half;
  const ringSpan = outerPx - innerPx;

  // Draw dense concentric wound layers from inside out
  const numLayers = 148;
  for (let i = 0; i < numLayers; i += 1) {
    const t = i / numLayers;
    const radius = innerPx + t * ringSpan;
    const widthPx = (ringSpan / numLayers) * 1.15;
    const jitter = (rand() - 0.5) * 0.55;
    const isTensionBand = Math.sin(t * 26) > 0.65 || Math.sin(t * 61 + 1.4) > 0.72;

    if (isTensionBand) {
      ctx.strokeStyle = rand() > 0.42 ? lightColor : darkColor;
      ctx.globalAlpha = finish.kind === 'kraft' ? 0.34 : isClear ? 0.42 : 0.28;
    } else if (jitter > 0) {
      ctx.strokeStyle = lightColor;
      ctx.globalAlpha = 0.08 + jitter * 0.32;
    } else {
      ctx.strokeStyle = darkColor;
      ctx.globalAlpha = 0.08 + Math.abs(jitter) * 0.36;
    }

    ctx.lineWidth = widthPx;
    ctx.beginPath();
    ctx.arc(half, half, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Fine concentric ridge in bump map
    const bShade = Math.round(128 + (jitter * 75 + (isTensionBand ? 24 : -14)));
    bCtx.strokeStyle = `rgb(${bShade},${bShade},${bShade})`;
    bCtx.lineWidth = Math.max(1.2, widthPx * 0.85);
    bCtx.beginPath();
    bCtx.arc(half, half, radius, 0, Math.PI * 2);
    bCtx.stroke();

    // Alternating roughness micro-bands so light shimmers across wound rings
    const rShade = Math.max(
      28,
      Math.min(235, Math.round(baseR + (isTensionBand ? -28 : jitter * 48)))
    );
    rCtx.strokeStyle = `rgb(${rShade},${rShade},${rShade})`;
    rCtx.lineWidth = Math.max(1.2, widthPx * 0.9);
    rCtx.beginPath();
    rCtx.arc(half, half, radius, 0, Math.PI * 2);
    rCtx.stroke();
  }
  ctx.globalAlpha = 1;

  // Radial sheen / winding pressure modulation around the circumference
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2 + 0.35;
    const x1 = half + Math.cos(angle) * outerPx;
    const y1 = half + Math.sin(angle) * outerPx;
    const x2 = half - Math.cos(angle) * outerPx;
    const y2 = half - Math.sin(angle) * outerPx;
    const sheen = ctx.createLinearGradient(x1, y1, x2, y2);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.42, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.5, isClear ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)');
    sheen.addColorStop(0.58, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.arc(half, half, outerPx, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ambient occlusion darkening right where tape meets cardboard core & slight outer rim lip
  const aoGrad = ctx.createRadialGradient(half, half, innerPx, half, half, outerPx);
  aoGrad.addColorStop(0, isClear ? 'rgba(92, 65, 38, 0.38)' : 'rgba(0,0,0,0.44)');
  aoGrad.addColorStop(0.08, isClear ? 'rgba(92, 65, 38, 0.14)' : 'rgba(0,0,0,0.16)');
  aoGrad.addColorStop(0.24, 'rgba(0,0,0,0)');
  aoGrad.addColorStop(0.92, 'rgba(0,0,0,0)');
  aoGrad.addColorStop(1, isClear ? 'rgba(180,205,228,0.26)' : 'rgba(0,0,0,0.22)');
  ctx.fillStyle = aoGrad;
  ctx.fillRect(0, 0, size, size);

  const configure = (canvas, isColor = false) => {
    const tex = new CanvasTexture(canvas);
    tex.anisotropy = maxAnisotropy;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.magFilter = LinearFilter;
    if (isColor) {
      tex.colorSpace = SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: configure(colorCanvas, true),
    bumpMap: configure(bumpCanvas, false),
    roughnessMap: configure(roughCanvas, false)
  };
}

/**
 * Create realistic kraft cardboard core textures:
 * - innerWall: diagonal spiral-wound paper seams + fiber grain + bore ambient occlusion
 * - rimMap: laminated fibrous kraft cardboard edge rings
 */
export function createCardboardCoreTextures(coreColorHex = '#A87E54', maxAnisotropy = 4) {
  const rand = createSeededRandom(3107);
  const w = 1024;
  const h = 512;

  const innerCanvas = document.createElement('canvas');
  innerCanvas.width = w;
  innerCanvas.height = h;
  const ctx = innerCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d');

  // Base cardboard fill with bore AO (darker in center, lighter near top/bottom openings)
  const aoGrad = ctx.createLinearGradient(0, 0, 0, h);
  aoGrad.addColorStop(0, shadeHex(coreColorHex, 0.14));
  aoGrad.addColorStop(0.18, coreColorHex);
  aoGrad.addColorStop(0.5, shadeHex(coreColorHex, -0.26));
  aoGrad.addColorStop(0.82, coreColorHex);
  aoGrad.addColorStop(1, shadeHex(coreColorHex, 0.12));
  ctx.fillStyle = aoGrad;
  ctx.fillRect(0, 0, w, h);

  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, w, h);

  // Subtle paper fiber noise across bore
  for (let i = 0; i < 1800; i += 1) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 8 + rand() * 34;
    const ang = (rand() - 0.5) * 0.45;
    const dark = rand() > 0.36;
    ctx.strokeStyle = dark ? 'rgba(62, 38, 18, 0.16)' : 'rgba(232, 200, 162, 0.12)';
    ctx.lineWidth = 0.8 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();

    const bv = dark ? 114 : 142;
    bCtx.strokeStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bCtx.lineWidth = 1.1;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bCtx.stroke();
  }

  // Recycled cardboard speckles
  for (let i = 0; i < 1100; i += 1) {
    ctx.fillStyle =
      rand() > 0.25 ? 'rgba(64, 39, 17, 0.24)' : 'rgba(240, 210, 172, 0.2)';
    ctx.fillRect(rand() * w, rand() * h, 1.5 + rand() * 3.5, 1 + rand() * 2);
  }

  // Authentic spiral-wound cardboard seams wrapping diagonally down the tube
  const numSeams = 3;
  const seamStep = w / numSeams;
  for (let s = -1; s <= numSeams + 1; s += 1) {
    const startX = s * seamStep;
    const endX = startX + w * 0.46;

    ctx.strokeStyle = 'rgba(54, 31, 13, 0.42)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.lineTo(endX, h);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(230, 198, 160, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX + 3.5, 0);
    ctx.lineTo(endX + 3.5, h);
    ctx.stroke();

    // Seam groove in bump map
    bCtx.strokeStyle = 'rgb(76,76,76)';
    bCtx.lineWidth = 4.5;
    bCtx.beginPath();
    bCtx.moveTo(startX, 0);
    bCtx.lineTo(endX, h);
    bCtx.stroke();
  }

  // Planar laminated cardboard rim texture
  const rimSize = 512;
  const rimHalf = rimSize / 2;
  const rimCanvas = document.createElement('canvas');
  rimCanvas.width = rimSize;
  rimCanvas.height = rimSize;
  const rc = rimCanvas.getContext('2d');

  rc.fillStyle = shadeHex(coreColorHex, 0.08);
  rc.fillRect(0, 0, rimSize, rimSize);

  // Compressed kraft plies (concentric paper rings)
  for (let i = 0; i < 42; i += 1) {
    const r = rimHalf * 0.72 + (i / 42) * (rimHalf * 0.28);
    rc.strokeStyle = i % 3 === 0 ? shadeHex(coreColorHex, -0.22) : shadeHex(coreColorHex, 0.16);
    rc.globalAlpha = 0.22 + rand() * 0.22;
    rc.lineWidth = 2.2;
    rc.beginPath();
    rc.arc(rimHalf, rimHalf, r, 0, Math.PI * 2);
    rc.stroke();
  }
  rc.globalAlpha = 1;

  for (let i = 0; i < 700; i += 1) {
    const ang = rand() * Math.PI * 2;
    const rad = rimHalf * (0.76 + rand() * 0.24);
    rc.fillStyle =
      rand() > 0.4 ? 'rgba(72, 44, 20, 0.26)' : 'rgba(242, 214, 178, 0.22)';
    rc.fillRect(rimHalf + Math.cos(ang) * rad, rimHalf + Math.sin(ang) * rad, 2.2, 1.8);
  }

  const configure = (canvas, isColor = false, repeat = false) => {
    const tex = new CanvasTexture(canvas);
    if (repeat) {
      tex.wrapS = RepeatWrapping;
      tex.wrapT = RepeatWrapping;
    }
    tex.anisotropy = maxAnisotropy;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.magFilter = LinearFilter;
    if (isColor) {
      tex.colorSpace = SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  };

  return {
    innerMap: configure(innerCanvas, true, true),
    innerBumpMap: configure(bumpCanvas, false, true),
    rimMap: configure(rimCanvas, true, false)
  };
}

/**
 * Create a soft elliptical studio contact shadow texture.
 */
export function createStudioShadowTexture() {
  const size = 512;
  const half = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(half, half, 12, half, half, half);
  grad.addColorStop(0, 'rgba(15, 38, 70, 0.28)');
  grad.addColorStop(0.32, 'rgba(15, 38, 70, 0.16)');
  grad.addColorStop(0.62, 'rgba(15, 38, 70, 0.06)');
  grad.addColorStop(1, 'rgba(15, 38, 70, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
