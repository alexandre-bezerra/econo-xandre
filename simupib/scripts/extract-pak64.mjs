import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const PAK_DIR = 'C:\\ProgramData\\simutrans\\pak';
const OUT_DIR = path.resolve('public/pak64');
fs.mkdirSync(OUT_DIR, { recursive: true });

// ============================================================================
// 1. ZERO-DEPENDENCY PNG ENCODER (RGBA8888 -> PNG via zlib)
// ============================================================================
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}
function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter None
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ============================================================================
// 2. SIMUTRANS .PAK BINARY PARSER & IMG v3 RLE DECODER
// ============================================================================
// Simutrans special color palettes (simgraph16.cc)
// 0..7 = primary player color (8 shades), 8..15 = secondary player color (8 shades)
// 16..30 = special day/night windows, lights, signals
const SPECIAL_FIXED = [
  [0x57, 0x65, 0x6f], // 16: dark window
  [0x7f, 0x9b, 0xf1], // 17: blue sky reflection
  [0xff, 0xff, 0x53], // 18: bright yellow light
  [0xff, 0x21, 0x1d], // 19: red light
  [0x01, 0xdd, 0x01], // 20: green light
  [0x6b, 0x6b, 0x6b], // 21: dark gray
  [0x9b, 0x9b, 0x9b], // 22: med gray
  [0xb3, 0xb3, 0xb3], // 23: light gray
  [0xc9, 0xc9, 0xc9], // 24: very light gray
  [0xd3, 0xc3, 0x80], // 25: warm beige
  [0xdf, 0xd3, 0xa3], // 26: cream
  [0xe7, 0xe1, 0xc5], // 27: pale cream
  [0xef, 0xec, 0xe1], // 28: off white
  [0xe3, 0xe3, 0xff], // 29: icy glass
  [0xc1, 0xb1, 0xd1], // 30: lavender glass
];

function makeColorRamp(r, g, b) {
  // 8 shades from dark (0) to bright highlight (7), matching Simutrans player color ramps
  const factors = [0.22, 0.34, 0.48, 0.62, 0.78, 0.94, 1.12, 1.32];
  return factors.map((f) => [
    Math.min(255, Math.round(r * f + (f > 1 ? (f - 1) * 140 : 0))),
    Math.min(255, Math.round(g * f + (f > 1 ? (f - 1) * 140 : 0))),
    Math.min(255, Math.round(b * f + (f > 1 ? (f - 1) * 140 : 0))),
  ]);
}

const DEFAULT_PRIMARY = makeColorRamp(32, 118, 210); // Classic Simutrans Blue
const DEFAULT_SECONDARY = makeColorRamp(235, 195, 45); // Warm Yellow accent

const COMPANY_PALETTES = {
  blue: { primary: makeColorRamp(24, 130, 224), secondary: makeColorRamp(235, 240, 248) },
  orange: { primary: makeColorRamp(232, 106, 28), secondary: makeColorRamp(250, 225, 170) },
  green: { primary: makeColorRamp(24, 168, 108), secondary: makeColorRamp(220, 248, 232) },
  purple: { primary: makeColorRamp(156, 76, 230), secondary: makeColorRamp(242, 226, 255) },
  red: { primary: makeColorRamp(214, 48, 64), secondary: makeColorRamp(255, 232, 196) },
};

function parsePak(fileName) {
  const fp = path.join(PAK_DIR, fileName);
  if (!fs.existsSync(fp)) {
    throw new Error(`Missing pak file: ${fp}`);
  }
  const buf = fs.readFileSync(fp);
  const eof = buf.indexOf(0x1a);
  if (eof < 0) throw new Error(`Invalid pak header in ${fileName}`);
  let pos = eof + 1;
  pos += 4; // compiler version

  function readNode() {
    if (pos + 8 > buf.length) return null;
    const type = buf.slice(pos, pos + 4).toString('latin1');
    const nchildren = buf.readUInt16LE(pos + 4);
    let size = buf.readUInt16LE(pos + 6);
    pos += 8;
    if (size === 0xffff) {
      size = buf.readUInt32LE(pos);
      pos += 4;
    }
    const data = buf.slice(pos, pos + size);
    pos += size;
    const children = [];
    for (let i = 0; i < nchildren; i++) {
      const ch = readNode();
      if (ch) children.push(ch);
    }
    return { type, data, children };
  }
  return readNode();
}

/**
 * Decodes a single Simutrans IMG\0 node into a 64x64 (or larger if needed) RGBA buffer
 * preserving exact Simutrans (x, y) placement within the 64x64 tile box!
 */
function decodeImgNode(imgNode, palette = null) {
  const d = imgNode.data;
  if (!d || d.length < 10) return null;
  const ox = d.readUInt16LE(0);
  const oy = d.readUInt16LE(2);
  const w = d.readUInt16LE(4);
  const ver = d[6];
  const h = d.readUInt16LE(7);
  if (w === 0 || h === 0) return null;
  if (ver !== 3) {
    // Handle older img version if encountered
    return null;
  }

  const rgba = Buffer.alloc(w * h * 4, 0);
  const prim = palette?.primary ?? DEFAULT_PRIMARY;
  const sec = palette?.secondary ?? DEFAULT_SECONDARY;

  let ptr = 10;
  for (let row = 0; row < h; row++) {
    let col = 0;
    while (ptr + 2 <= d.length) {
      const clearRun = d.readUInt16LE(ptr);
      ptr += 2;
      if (clearRun === 0 && col > 0) break;
      col += clearRun;
      if (ptr + 2 > d.length) break;
      const colorRun = d.readUInt16LE(ptr);
      ptr += 2;
      if (clearRun === 0 && colorRun === 0) break;

      for (let i = 0; i < colorRun && ptr + 2 <= d.length; i++) {
        const pix = d.readUInt16LE(ptr);
        ptr += 2;
        if (col >= 0 && col < w) {
          let r, g, b;
          if (pix >= 0x8000) {
            const sp = pix & 0x7fff;
            if (sp < 8) {
              [r, g, b] = prim[sp];
            } else if (sp < 16) {
              [r, g, b] = sec[sp - 8];
            } else if (sp - 16 < SPECIAL_FIXED.length) {
              [r, g, b] = SPECIAL_FIXED[sp - 16];
            } else {
              r = g = b = 180;
            }
          } else {
            // Simutrans RGB555
            const r5 = (pix >> 10) & 0x1f;
            const g5 = (pix >> 5) & 0x1f;
            const b5 = pix & 0x1f;
            r = (r5 << 3) | (r5 >> 2);
            g = (g5 << 3) | (g5 >> 2);
            b = (b5 << 3) | (b5 >> 2);
          }
          const idx = (row * w + col) * 4;
          rgba[idx] = r;
          rgba[idx + 1] = g;
          rgba[idx + 2] = b;
          rgba[idx + 3] = 255;
        }
        col++;
      }

      // Check row terminator 0x0000
      if (ptr + 2 <= d.length && d.readUInt16LE(ptr) === 0) {
        ptr += 2;
        break;
      }
    }
  }

  return { ox, oy, w, h, rgba };
}

/**
 * Composites a decoded sprite into a fixed 64xH cell (aligned to bottom of cell at y=cellH).
 * In pak64, a standard tile is 64x64 with its bottom-most diamond tip at y=63.
 * Tall buildings can have multi-level vertical slices stacked upward (y - 64).
 */
function blitToCell(cellBuf, cellW, cellH, img, dyShift = 0) {
  if (!img) return;
  for (let y = 0; y < img.h; y++) {
    const ty = img.oy + y + dyShift;
    if (ty < 0 || ty >= cellH) continue;
    for (let x = 0; x < img.w; x++) {
      const tx = img.ox + x;
      if (tx < 0 || tx >= cellW) continue;
      const si = (y * img.w + x) * 4;
      const a = img.rgba[si + 3];
      if (a === 0) continue;
      const di = (ty * cellW + tx) * 4;
      cellBuf[di] = img.rgba[si];
      cellBuf[di + 1] = img.rgba[si + 1];
      cellBuf[di + 2] = img.rgba[si + 2];
      cellBuf[di + 3] = a;
    }
  }
}

/**
 * Simple shelf-packing Sprite Atlas builder!
 */
class SpriteAtlas {
  constructor(name, width = 1024) {
    this.name = name;
    this.width = width;
    this.entries = {};
    this.items = [];
    this.curX = 0;
    this.curY = 0;
    this.rowH = 0;
  }

  addBuffer(key, w, h, rgba, ox = 0, oy = 0) {
    if (this.curX + w > this.width) {
      this.curX = 0;
      this.curY += this.rowH;
      this.rowH = 0;
    }
    const x = this.curX;
    const y = this.curY;
    this.curX += w;
    if (h > this.rowH) this.rowH = h;
    this.items.push({ x, y, w, h, rgba });
    this.entries[key] = { x, y, w, h, ox, oy };
  }

  addImg(key, img) {
    if (!img) return;
    this.addBuffer(key, img.w, img.h, img.rgba, img.ox, img.oy);
  }

  save() {
    const totalH = Math.max(64, this.curY + this.rowH);
    const buf = Buffer.alloc(this.width * totalH * 4, 0);
    for (const it of this.items) {
      for (let row = 0; row < it.h; row++) {
        const srcOff = row * it.w * 4;
        const dstOff = ((it.y + row) * this.width + it.x) * 4;
        it.rgba.copy(buf, dstOff, srcOff, srcOff + it.w * 4);
      }
    }
    const png = encodePNG(this.width, totalH, buf);
    fs.writeFileSync(path.join(OUT_DIR, `${this.name}.png`), png);
    console.log(`Saved ${this.name}.png (${this.width}x${totalH}, ${Object.keys(this.entries).length} sprites)`);
    return {
      file: `pak64/${this.name}.png`,
      width: this.width,
      height: totalH,
      sprites: this.entries,
    };
  }
}

// ============================================================================
// 3. EXTRACT GROUND: COMPOSITED SLOPED SIMUTRANS TERRAIN + WATER + BORDERS!
// ============================================================================
function extractGrounds() {
  const atlas = new SpriteAtlas('ground', 1024);

  const climatePak = parsePak('ground.ClimateTexture.pak');
  const climateImg2 = climatePak.children[0].children.find((c) => c.type === 'IMG2');
  // Climates in pak64: 0=water/shore, 1=desert, 2=tropic, 3=mediterran, 4=temperate(lush grass), 5=tundra(highland), 6=rocky, 7=arctic
  const climates = {};
  const climateIndices = {
    shore: 1,
    grass: 4,
    meadow: 3,
    highland: 5,
    rock: 6,
  };
  for (const [name, idx] of Object.entries(climateIndices)) {
    const imgNode = climateImg2.children[idx]?.children[0];
    if (imgNode) climates[name] = decodeImgNode(imgNode);
  }

  const lightPak = parsePak('ground.LightTexture.pak');
  const lightImg2 = lightPak.children[0].children.find((c) => c.type === 'IMG2');

  // Extract ALL 16 single-height slopes (sw, se, ne, nw in {0, 1}) using Simutrans ternary index!
  // Simutrans hang_t ternary index: sw*1 + se*3 + ne*9 + nw*27
  const slopeIndices = [];
  for (let mask = 0; mask < 16; mask++) {
    const sw = (mask >> 0) & 1;
    const se = (mask >> 1) & 1;
    const ne = (mask >> 2) & 1;
    const nw = (mask >> 3) & 1;
    // Normalize so min corner is 0
    const m = Math.min(sw, se, ne, nw);
    const ternary = (sw - m) + (se - m) * 3 + (ne - m) * 9 + (nw - m) * 27;
    slopeIndices.push({ mask, ternary });
  }

  // Composite each climate texture with each slope's official LightTexture!
  for (const [cName, tex] of Object.entries(climates)) {
    if (!tex) continue;
    for (const { mask, ternary } of slopeIndices) {
      const lightNode = lightImg2.children[ternary]?.children[0];
      const light = lightNode ? decodeImgNode(lightNode) : null;
      if (!light) continue;

      const out = Buffer.alloc(light.w * light.h * 4, 0);
      for (let y = 0; y < light.h; y++) {
        for (let x = 0; x < light.w; x++) {
          const li = (y * light.w + x) * 4;
          if (light.rgba[li + 3] === 0) continue;
          // LightTexture brightness centered around ~128 (Simutrans multiply-2x shading!)
          const lum = light.rgba[li] / 128.0;
          const tx = (light.ox + x) % tex.w;
          const ty = (light.oy + y) % tex.h;
          const ti = (ty * tex.w + tx) * 4;
          out[li] = Math.min(255, Math.round(tex.rgba[ti] * lum));
          out[li + 1] = Math.min(255, Math.round(tex.rgba[ti + 1] * lum));
          out[li + 2] = Math.min(255, Math.round(tex.rgba[ti + 2] * lum));
          out[li + 3] = 255;
        }
      }
      atlas.addBuffer(`tile_${cName}_s${mask}`, light.w, light.h, out, light.ox, light.oy);
    }
  }

  // Extract animated Water frames!
  const waterPak = parsePak('ground.Water.pak');
  const waterImg2 = waterPak.children[0].children.find((c) => c.type === 'IMG2');
  // Use depth row 0 (shallow) and depth row 2 (deep) across animation frames
  for (let depthIdx = 0; depthIdx < 2; depthIdx++) {
    const img1 = waterImg2.children[depthIdx === 0 ? 0 : 2];
    if (!img1) continue;
    for (let f = 0; f < Math.min(4, img1.children.length); f++) {
      const img = decodeImgNode(img1.children[f]);
      atlas.addImg(`water_d${depthIdx}_f${f}`, img);
    }
  }

  // Extract Borders (earth cliff edges around map boundary)
  const bordersPak = parsePak('ground.Borders.pak');
  const bordersImg2 = bordersPak.children[0].children.find((c) => c.type === 'IMG2');
  if (bordersImg2) {
    for (let i = 0; i < Math.min(6, bordersImg2.children.length); i++) {
      const img = decodeImgNode(bordersImg2.children[i]?.children[0]);
      if (img) atlas.addImg(`border_${i}`, img);
    }
  }

  return atlas.save();
}

// ============================================================================
// 4. EXTRACT WAYS (ROADS, HIGHWAYS, RAILS, CATENARY, BRIDGES, SIGNALS)
// ============================================================================
function extractWays() {
  const atlas = new SpriteAtlas('ways', 1024);

  const waySpecs = [
    { key: 'cobble', file: 'way.cobblestone_road.pak' },
    { key: 'city_road', file: 'way.city_road.pak' },
    { key: 'highway', file: 'way.asphalt_road.pak' },
    { key: 'rail_wood', file: 'way.wooden_sleeper_track.pak' },
    { key: 'rail_concrete', file: 'way.concrete_sleeper_track.pak' },
  ];

  for (const spec of waySpecs) {
    const root = parsePak(spec.file);
    const wayNode = root.children[0];
    const img1s = wayNode.children.filter((c) => c.type === 'IMG1');
    // img1s[0] = 16 flat RIBI images (0..15)
    // img1s[1] = slope images (N, S, E, W ramps)
    const flatList = img1s[0];
    if (flatList) {
      for (let r = 0; r < Math.min(16, flatList.children.length); r++) {
        const img = decodeImgNode(flatList.children[r]);
        if (img) atlas.addImg(`${spec.key}_r${r}`, img);
      }
    }
    const slopeList = img1s[1];
    if (slopeList) {
      // Indices 0..3 are the 4 single-height slope directions:
      // Let's extract 0..3 (or 0..7) so sloped roads & tracks sit flush on hills!
      for (let s = 0; s < Math.min(4, slopeList.children.length); s++) {
        const img = decodeImgNode(slopeList.children[s]);
        if (img) atlas.addImg(`${spec.key}_slope${s}`, img);
      }
    }
  }

  // Overhead Railway Catenary (HighSpeedOverheadpower)
  {
    const root = parsePak('way-object.HighSpeedOverheadpower.pak');
    const wyob = root.children[0];
    const img1s = wyob.children.filter((c) => c.type === 'IMG1');
    // img1s[0] = 16 flat RIBI catenary images (back/front)
    if (img1s[0]) {
      for (let r = 0; r < Math.min(16, img1s[0].children.length); r++) {
        const img = decodeImgNode(img1s[0].children[r]);
        if (img) atlas.addImg(`catenary_r${r}`, img);
      }
    }
    if (img1s[2]) {
      for (let s = 0; s < Math.min(4, img1s[2].children.length); s++) {
        const img = decodeImgNode(img1s[2].children[s]);
        if (img) atlas.addImg(`catenary_slope${s}`, img);
      }
    }
  }

  // Bridges (ModernRoad, ClassicRoad, SteelRail)
  const bridgeSpecs = [
    { key: 'bridge_road', file: 'bridge.ModernRoad.pak' },
    { key: 'bridge_classic_road', file: 'bridge.ClassicRoad.pak' },
    { key: 'bridge_rail', file: 'bridge.SteelRail.pak' },
  ];
  for (const bs of bridgeSpecs) {
    const root = parsePak(bs.file);
    const brdg = root.children[0];
    const img1s = brdg.children.filter((c) => c.type === 'IMG1');
    // img1s[0] = back images: 0=NS, 1=EW, 2..5=start ramps, 6..7=pillars
    // img1s[1] = front images: 0=NS, 1=EW
    if (img1s[0]) {
      for (const idx of [0, 1, 2, 3, 4, 5, 6, 7]) {
        const img = decodeImgNode(img1s[0].children[idx]);
        if (img) atlas.addImg(`${bs.key}_b${idx}`, img);
      }
    }
    if (img1s[1]) {
      for (const idx of [0, 1]) {
        const img = decodeImgNode(img1s[1].children[idx]);
        if (img) atlas.addImg(`${bs.key}_f${idx}`, img);
      }
    }
  }

  // Railway Signals & Urban Traffic Lights & Toll Gate!
  {
    const sigRoot = parsePak('roadsign.Signals.pak');
    const sigImg1 = sigRoot.children[0].children.find((c) => c.type === 'IMG1');
    if (sigImg1) {
      // 0..3 = red (4 directions), 4..7 = green (4 directions)
      for (let i = 0; i < Math.min(8, sigImg1.children.length); i++) {
        const img = decodeImgNode(sigImg1.children[i]);
        if (img) atlas.addImg(`signal_${i}`, img);
      }
    }

    const tlRoot = parsePak('roadsign.traffic_light.pak');
    const tlImg1 = tlRoot.children[0].children.find((c) => c.type === 'IMG1');
    if (tlImg1) {
      for (let i = 0; i < Math.min(8, tlImg1.children.length); i++) {
        const img = decodeImgNode(tlImg1.children[i]);
        if (img) atlas.addImg(`tlight_${i}`, img);
      }
    }

    const gateRoot = parsePak('roadsign.Roadgate.pak');
    const gateImg1 = gateRoot.children[0].children.find((c) => c.type === 'IMG1');
    if (gateImg1) {
      for (let i = 0; i < Math.min(4, gateImg1.children.length); i++) {
        const img = decodeImgNode(gateImg1.children[i]);
        if (img) atlas.addImg(`tollgate_${i}`, img);
      }
    }

    // Authentic Road x Rail Level Crossing!
    const crossRoot = parsePak('crossing.rail-road-crossing_new.pak');
    const crossImg1s = crossRoot.children[0].children.filter((c) => c.type === 'IMG1');
    // 0,1 = open NS/EW back; 2,3 = open NS/EW front; 4,5 = closed NS/EW back; 6,7 = closed NS/EW front
    for (let i = 0; i < Math.min(8, crossImg1s.length); i++) {
      const img = decodeImgNode(crossImg1s[i]?.children?.[0]);
      if (img) atlas.addImg(`crossing_${i}`, img);
    }

    // Authentic High-Voltage Powerlines (16 RIBI + 4 slopes) & PowerBridge!
    const plRoot = parsePak('way.Powerline.pak');
    const plImg1s = plRoot.children[0].children.filter((c) => c.type === 'IMG1');
    if (plImg1s[0]) {
      for (let r = 0; r < Math.min(16, plImg1s[0].children.length); r++) {
        const img = decodeImgNode(plImg1s[0].children[r]);
        if (img) atlas.addImg(`powerline_r${r}`, img);
      }
    }
    if (plImg1s[1]) {
      for (let s = 0; s < Math.min(4, plImg1s[1].children.length); s++) {
        const img = decodeImgNode(plImg1s[1].children[s]);
        if (img) atlas.addImg(`powerline_slope${s}`, img);
      }
    }
    const pbRoot = parsePak('bridge.PowerBridge.pak');
    const pbImg1s = pbRoot.children[0].children.filter((c) => c.type === 'IMG1');
    if (pbImg1s[0]) {
      for (const idx of [0, 1]) {
        const img = decodeImgNode(pbImg1s[0].children[idx]);
        if (img) atlas.addImg(`powerbridge_${idx}`, img);
      }
    }
  }

  return atlas.save();
}

// ============================================================================
// 5. EXTRACT BUILDINGS, STATIONS, FACTORIES & TREES
// ============================================================================
/**
 * Extracts a single-tile BUIL node (combining stacked vertical slices + back/front layers if needed)
 * into one crisp RGBA sprite with accurate (ox, oy) relative to standard 64x64 ground tile!
 */
function decodeBuildingTile(tileNode, palette = null) {
  // TILE has 4 IMG2 children: [0]=back(summer), [1]=front(summer), [2]=back(winter), [3]=front(winter)
  // Each IMG2 has vertical slices (IMG1 -> IMG\0), slice 0 at ground, slice 1 at y-64, etc.
  const backImg2 = tileNode.children[0];
  const frontImg2 = tileNode.children[1];
  const layers = [];
  const collect = (img2) => {
    if (!img2 || img2.type !== 'IMG2') return;
    for (let z = 0; z < img2.children.length; z++) {
      const img1 = img2.children[z];
      const imgNode = img1?.children?.[0];
      if (!imgNode) continue;
      const dec = decodeImgNode(imgNode, palette);
      if (dec) layers.push({ dec, z });
    }
  };
  collect(backImg2);
  collect(frontImg2);
  if (layers.length === 0) return null;

  // Compute combined bounding box in 64x64-relative coordinates (y can be negative for tall skyscrapers!)
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const { dec, z } of layers) {
    const x0 = dec.ox;
    const y0 = dec.oy - z * 64;
    if (x0 < minX) minX = x0;
    if (y0 < minY) minY = y0;
    if (x0 + dec.w > maxX) maxX = x0 + dec.w;
    if (y0 + dec.h > maxY) maxY = y0 + dec.h;
  }

  const w = maxX - minX;
  const h = maxY - minY;
  const rgba = Buffer.alloc(w * h * 4, 0);

  for (const { dec, z } of layers) {
    const dx = dec.ox - minX;
    const dy = dec.oy - z * 64 - minY;
    for (let y = 0; y < dec.h; y++) {
      for (let x = 0; x < dec.w; x++) {
        const si = (y * dec.w + x) * 4;
        if (dec.rgba[si + 3] === 0) continue;
        const di = ((dy + y) * w + (dx + x)) * 4;
        rgba[di] = dec.rgba[si];
        rgba[di + 1] = dec.rgba[si + 1];
        rgba[di + 2] = dec.rgba[si + 2];
        rgba[di + 3] = 255;
      }
    }
  }

  return { ox: minX, oy: minY, w, h, rgba };
}

function extractBuildingFile(fileName, tileIndex = 0, palette = null) {
  const root = parsePak(fileName);
  let buil = root.children[0];
  if (buil.type === 'FACT') {
    buil = buil.children.find((c) => c.type === 'BUIL');
  }
  if (!buil) return null;
  const tiles = buil.children.filter((c) => c.type === 'TILE');
  if (tiles.length === 0) return null;
  const tNode = tiles[Math.min(tileIndex, tiles.length - 1)];
  return decodeBuildingTile(tNode, palette);
}

/**
 * Extracts a multi-tile factory (like 2x2 Stahlwerk) by compositing its 2x2 tiles
 * OR extracting its flagship tile neatly centered for crisp 1-tile or 2x2 placement!
 * Even better: let's extract ALL tiles of each factory so our renderer can draw a real
 * multi-tile-looking detailed complex!
 */
function extractFactoryComposite(fileName) {
  const root = parsePak(fileName);
  const fact = root.children[0];
  const buil = fact.type === 'FACT' ? fact.children.find((c) => c.type === 'BUIL') : fact;
  if (!buil) return null;
  const tiles = buil.children.filter((c) => c.type === 'TILE');
  // Choose the richest (largest) tile of the factory if multi-tile, so it fits cleanly on 1 tile without clipping roads!
  let best = null;
  let bestArea = 0;
  for (const t of tiles) {
    const dec = decodeBuildingTile(t);
    if (dec && dec.w * dec.h > bestArea) {
      best = dec;
      bestArea = dec.w * dec.h;
    }
  }
  return best;
}

/**
 * Extracts separate BACK and FRONT layers of a station/platform tile so vehicles
 * pass cleanly BETWEEN the back platform and front shelter/canopy!
 */
function extractStationLayers(fileName, tileIndex = 0) {
  const root = parsePak(fileName);
  const buil = root.children[0];
  const tiles = buil.children.filter((c) => c.type === 'TILE');
  const tNode = tiles[Math.min(tileIndex, tiles.length - 1)];
  if (!tNode) return { back: null, front: null };
  const decodeImg2 = (img2) => {
    if (!img2 || img2.type !== 'IMG2' || !img2.children[0]?.children?.[0]) return null;
    return decodeImgNode(img2.children[0].children[0]);
  };
  return {
    back: decodeImg2(tNode.children[0]),
    front: decodeImg2(tNode.children[1]),
  };
}

function extractBuildingsAndTrees() {
  const atlas = new SpriteAtlas('buildings', 1024);

  // Real Through-Track Railway Platforms + Bus Stops + Freight Bays (separate BACK & FRONT layers!)
  for (let d = 0; d < 2; d++) {
    const bus = extractStationLayers('building.BusStop.pak', d);
    if (bus.back) atlas.addImg(`st_bus_${d}_b`, bus.back);
    if (bus.front) atlas.addImg(`st_bus_${d}_f`, bus.front);

    const railClassic = extractStationLayers('building.TrainStop.pak', d);
    if (railClassic.back) atlas.addImg(`st_rail_classic_${d}_b`, railClassic.back);
    if (railClassic.front) atlas.addImg(`st_rail_classic_${d}_f`, railClassic.front);

    const railModern = extractStationLayers('building.PSHall1TrainStop.pak', d);
    if (railModern.back) atlas.addImg(`st_rail_modern_${d}_b`, railModern.back);
    if (railModern.front) atlas.addImg(`st_rail_modern_${d}_f`, railModern.front);
  }
  for (let d = 0; d < 4; d++) {
    const fr = extractStationLayers('building.CarStop.pak', d);
    if (fr.back) atlas.addImg(`st_freight_${d}_b`, fr.back);
    if (fr.front) atlas.addImg(`st_freight_${d}_f`, fr.front);
  }

  // Customs / International Border Gateway Landmark
  const customs = extractBuildingFile('building.Control_StationBlg.pak', 0);
  if (customs) atlas.addImg('border_customs', customs);

  // Water Treatment Plant (ETA), Water Tower, River Port & Civic Agencies (Police, Fire, IBAMA, Sewage ETE)
  const waterPlant = extractBuildingFile('building.Fluid_StationBlg.pak', 0);
  if (waterPlant) atlas.addImg('water_plant', waterPlant);
  const waterTower = extractBuildingFile('building.TowerMoistboy.pak', 0);
  if (waterTower) atlas.addImg('water_tower', waterTower);

  const riverPort = extractBuildingFile('building.LakeShipStop.pak', 0) || extractBuildingFile('building.ShipStop.pak', 0);
  if (riverPort) atlas.addImg('st_port', riverPort);

  const policeBldg = extractBuildingFile('building.OldTownhall.pak', 0, COMPANY_PALETTES.blue);
  if (policeBldg) atlas.addImg('civic_police', policeBldg);
  const fireBldg = extractBuildingFile('building.PostOffice.pak', 0, COMPANY_PALETTES.red);
  if (fireBldg) atlas.addImg('civic_fire', fireBldg);
  const ibamaBldg = extractBuildingFile('building.IND_01_03.pak', 0, COMPANY_PALETTES.green);
  if (ibamaBldg) atlas.addImg('civic_ibama', ibamaBldg);
  const sewageBldg = extractBuildingFile('factory.Incinerator.pak', 0, COMPANY_PALETTES.purple);
  if (sewageBldg) atlas.addImg('civic_sewage', sewageBldg);

  // Power Plants (Thermal Coal TILE[0] full 64x64 plant, Solar PV, and 6-frame animated Wind Turbine!)
  const coalPlant = extractBuildingFile('factory.Kohlekraftwerk.pak', 0);
  if (coalPlant) atlas.addImg('power_coal', coalPlant);
  const solarPlant = extractFactoryComposite('factory.PVkraftwerk.pak');
  if (solarPlant) atlas.addImg('power_solar', solarPlant);
  {
    const windRoot = parsePak('factory.Windkraftwerk.pak');
    const windBuil = windRoot.children[0].children.find((c) => c.type === 'BUIL');
    const windTile = windBuil?.children?.find((c) => c.type === 'TILE');
    const windImg1 = windTile?.children?.[0]?.children?.[0];
    if (windImg1) {
      for (let f = 0; f < Math.min(6, windImg1.children.length); f++) {
        const img = decodeImgNode(windImg1.children[f]);
        if (img) atlas.addImg(`power_wind_f${f}`, img);
      }
    }
  }

  // Town Halls across Eras! (1960s -> 2020s) — complete 1x1 iconic civic headquarters
  const townHalls = [
    ['hall_era0', 'building.1headquarter.pak'],
    ['hall_era1', 'building.2headquarter.pak'],
    ['hall_era2', 'building.3headquarter.pak'],
    ['hall_era3', 'building.5headquarter.pak'],
  ];
  for (const [key, fn] of townHalls) {
    const img = extractBuildingFile(fn, 0);
    if (img) atlas.addImg(key, img);
  }

  // Residential buildings across levels & eras (low houses -> apartments -> modern high-rises)
  const resFiles = [
    // Level 1 houses (classic & suburban)
    ['res_l1_0', 'building.RES_00_01.pak'],
    ['res_l1_1', 'building.RES_00_02.pak'],
    ['res_l1_2', 'building.RES_00_03.pak'],
    ['res_l1_3', 'building.RES_00_06.pak'],
    ['res_l1_4', 'building.RES_00_08.pak'],
    ['res_l1_5', 'building.RES_00_12.pak'],
    // Level 2 mid-rise apartments
    ['res_l2_0', 'building.RES_01_01.pak'],
    ['res_l2_1', 'building.RES_01_02.pak'],
    ['res_l2_2', 'building.RES_01_05.pak'],
    ['res_l2_3', 'building.RES_01_08.pak'],
    ['res_l2_4', 'building.RES_02_01.pak'],
    ['res_l2_5', 'building.RES_02_05.pak'],
    // Level 3 high-density towers
    ['res_l3_0', 'building.RES_03_01.pak'],
    ['res_l3_1', 'building.RES_03_03.pak'],
    ['res_l3_2', 'building.RES_04_01.pak'],
    ['res_l3_3', 'building.RES_04_02.pak'],
  ];
  for (const [key, fn] of resFiles) {
    if (!fs.existsSync(path.join(PAK_DIR, fn))) continue;
    const img = extractBuildingFile(fn, 0);
    if (img) atlas.addImg(key, img);
  }

  // Commercial shops & office skyscrapers across levels & eras
  const comFiles = [
    ['com_l1_0', 'building.COM_00_01.pak'],
    ['com_l1_1', 'building.COM_00_03.pak'],
    ['com_l1_2', 'building.COM_00_05.pak'],
    ['com_l1_3', 'building.COM_00_08.pak'],
    ['com_l2_0', 'building.COM_01_01.pak'],
    ['com_l2_1', 'building.COM_01_04.pak'],
    ['com_l2_2', 'building.COM_01_09.pak'],
    ['com_l2_3', 'building.COM_02_02.pak'],
    ['com_l3_0', 'building.COM_03_14.pak'],
    ['com_l3_1', 'building.COM_03_17.pak'],
    ['com_l3_2', 'building.COM_04_13.pak'],
    ['com_l3_3', 'building.COM_04_15.pak'],
  ];
  for (const [key, fn] of comFiles) {
    if (!fs.existsSync(path.join(PAK_DIR, fn))) continue;
    const img = extractBuildingFile(fn, 0);
    if (img) atlas.addImg(key, img);
  }

  // Authentic pak64 Industries (complete 1x1 silhouettes)!
  const industryFiles = [
    ['ind_farm', 'building.Windmill.pak'],
    ['ind_mill', 'building.IND_00_01.pak'],
    ['ind_mine', 'factory.Kohlegrube.pak'],
    ['ind_steelworks', 'factory.Stahlwerk.pak'],
    ['ind_factory', 'factory.Autohersteller.pak'],
    ['ind_lumber', 'factory.Nutzwald.pak'],
    ['ind_market', 'building.BigPostOffice.pak'],
  ];
  for (const [key, fn] of industryFiles) {
    if (!fs.existsSync(path.join(PAK_DIR, fn))) continue;
    const img = extractFactoryComposite(fn);
    if (img) atlas.addImg(key, img);
  }

  // Authentic pak64 Trees (adult summer stage = IMG2[3] or [4], season 0)
  const treeFiles = [
    ['tree_0', 'tree.Ahorn-1.pak'],
    ['tree_1', 'tree.Birke-1.pak'],
    ['tree_2', 'tree.Buche-1.pak'],
    ['tree_3', 'tree.Kiefer_1.pak'],
    ['tree_4', 'tree.Kiefer_2.pak'],
    ['tree_5', 'tree.Kiefer_3.pak'],
  ];
  for (const [key, fn] of treeFiles) {
    if (!fs.existsSync(path.join(PAK_DIR, fn))) continue;
    const root = parsePak(fn);
    const treeNode = root.children[0];
    const img2 = treeNode.children.find((c) => c.type === 'IMG2');
    const stageIdx = Math.min(3, img2.children.length - 1);
    const imgNode = img2.children[stageIdx]?.children[0];
    const img = decodeImgNode(imgNode);
    if (img) atlas.addImg(key, img);
  }

  return atlas.save();
}

// ============================================================================
// 6. EXTRACT HISTORICAL VEHICLES ACROSS ERAS (1960s -> 2020s) IN 8 DIRECTIONS!
// ============================================================================
function extractVehicles() {
  const atlas = new SpriteAtlas('vehicles', 1024);

  // Each vehicle has 8 directional sprites (or 4 symmetric ones duplicated to 8)
  // Simutrans 8-direction index order in IMG1:
  // 0: S, 1: W, 2: SW, 3: SE, 4: N, 5: E, 6: NE, 7: NW
  const vehicleSpecs = [
    // BUSES across eras (complete self-contained buses)
    { key: 'bus_1960', file: 'vehicle.Buessig.pak', palette: COMPANY_PALETTES.blue },
    { key: 'bus_1980', file: 'vehicle.setra_S10.pak', palette: COMPANY_PALETTES.blue },
    { key: 'bus_2000', file: 'vehicle.Bus.pak', palette: COMPANY_PALETTES.purple },
    { key: 'bus_2015', file: 'vehicle.Doubledeck_city_bus.pak', palette: COMPANY_PALETTES.blue },

    // TRUCKS across eras (complete cab + cargo body!)
    { key: 'truck_1960', file: 'vehicle.Holztransporter.pak', palette: COMPANY_PALETTES.orange },
    { key: 'truck_1980', file: 'vehicle.Stahltransporter.pak', palette: COMPANY_PALETTES.orange },
    { key: 'truck_2000', file: 'vehicle.Papiertransporter.pak', palette: COMPANY_PALETTES.orange },
    { key: 'truck_2015', file: 'vehicle.Kunststofftransporter.pak', palette: COMPANY_PALETTES.red },

    // PASSENGER TRAINS across eras (front + car)
    { key: 'ptrain_1960_loco', file: 'vehicle.1Diesellokomotive.pak', palette: COMPANY_PALETTES.green },
    { key: 'ptrain_1960_car', file: 'vehicle.Passagierwagen.pak', palette: COMPANY_PALETTES.green },
    { key: 'ptrain_1980_loco', file: 'vehicle.Br614front.pak', palette: COMPANY_PALETTES.green },
    { key: 'ptrain_1980_car', file: 'vehicle.Br614car.pak', palette: COMPANY_PALETTES.green },
    { key: 'ptrain_2000_loco', file: 'vehicle.X2000front.pak', palette: COMPANY_PALETTES.blue },
    { key: 'ptrain_2000_car', file: 'vehicle.X2000car.pak', palette: COMPANY_PALETTES.blue },
    { key: 'ptrain_2015_loco', file: 'vehicle.ICE3_front.pak', palette: COMPANY_PALETTES.red },
    { key: 'ptrain_2015_car', file: 'vehicle.ICE3_car.pak', palette: COMPANY_PALETTES.red },

    // FREIGHT TRAINS across eras (loco + wagon)
    { key: 'ftrain_1960_loco', file: 'vehicle.BR01.pak', palette: COMPANY_PALETTES.red },
    { key: 'ftrain_1960_car', file: 'vehicle.Holzwagen.pak', palette: COMPANY_PALETTES.orange },
    { key: 'ftrain_1980_loco', file: 'vehicle.Br234.pak', palette: COMPANY_PALETTES.green },
    { key: 'ftrain_1980_car', file: 'vehicle.Stahlwagen.pak', palette: COMPANY_PALETTES.orange },
    { key: 'ftrain_2000_loco', file: 'vehicle.SD40-2-front.pak', palette: COMPANY_PALETTES.green },
    { key: 'ftrain_2000_car', file: 'vehicle.Boxcar.pak', palette: COMPANY_PALETTES.orange },
    { key: 'ftrain_2015_loco', file: 'vehicle.2Ellok.pak', palette: COMPANY_PALETTES.blue },
    { key: 'ftrain_2015_car', file: 'vehicle.Hochbordwagen.pak', palette: COMPANY_PALETTES.orange },

    // RIVER FERRIES & CARGO SHIPS across eras (8-directional!)
    { key: 'ferry_1960', file: 'vehicle.SlowFerry.pak', palette: COMPANY_PALETTES.blue },
    { key: 'ferry_1980', file: 'vehicle.SlowFerry.pak', palette: COMPANY_PALETTES.green },
    { key: 'ferry_2000', file: 'vehicle.FastFerry.pak', palette: COMPANY_PALETTES.blue },
    { key: 'ferry_2015', file: 'vehicle.FastFerry.pak', palette: COMPANY_PALETTES.purple },
    { key: 'ship_1960', file: 'vehicle.Tugboat.pak', palette: COMPANY_PALETTES.orange },
    { key: 'ship_1980', file: 'vehicle.EnCo_Bulk_Ship.pak', palette: COMPANY_PALETTES.orange },
    { key: 'ship_2000', file: 'vehicle.EnCo_Container_Ship.pak', palette: COMPANY_PALETTES.blue },
    { key: 'ship_2015', file: 'vehicle.EnCo_Container_Ship.pak', palette: COMPANY_PALETTES.green },
  ];

  for (const vs of vehicleSpecs) {
    const fp = path.join(PAK_DIR, vs.file);
    if (!fs.existsSync(fp)) {
      console.warn('Skipping missing vehicle:', vs.file);
      continue;
    }
    const root = parsePak(vs.file);
    const vhcl = root.children[0];
    const img1 = vhcl.children.find((c) => c.type === 'IMG1');
    if (!img1 || img1.children.length === 0) continue;

    const count = img1.children.length;
    for (let d = 0; d < 8; d++) {
      const srcIdx = count >= 8 ? d : d % count;
      const img = decodeImgNode(img1.children[srcIdx], vs.palette);
      if (img) atlas.addImg(`${vs.key}_d${d}`, img);
    }
  }

  return atlas.save();
}

const manifest = {
  tileWidth: 64,
  tileHeight: 32,
  elevationStep: 16, // Official pak64 height step!
  atlases: {
    ground: extractGrounds(),
    ways: extractWays(),
    buildings: extractBuildingsAndTrees(),
    vehicles: extractVehicles(),
  },
};

fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log('\nExtraction complete! Manifest written to public/pak64/manifest.json');
