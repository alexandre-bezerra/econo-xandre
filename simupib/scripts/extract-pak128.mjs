import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const PAK128_DIR = 'C:\\ProgramData\\simutrans\\pak128.Britain';
const PAK64_DIR = 'C:\\ProgramData\\simutrans\\pak';
const SOUND_SRC_DIR = 'C:\\ProgramData\\simutrans\\pak\\sound';
const OUT_DIR = path.resolve('public/pak128');
const SOUND_OUT_DIR = path.resolve('public/sounds');
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(SOUND_OUT_DIR, { recursive: true });

// ============================================================================
// 1. ZERO-DEPENDENCY PNG ENCODER
// ============================================================================
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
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
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 7 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', compressed), pngChunk('IEND', Buffer.alloc(0))]);
}

// ============================================================================
// 2. SIMUTRANS .PAK BINARY PARSER + DAY & NIGHT EMISSIVE DECODER
// ============================================================================
const SPECIAL_DAY = [
  [0x57, 0x65, 0x6f], // 16: dark window (day)
  [0x7f, 0x9b, 0xf1], // 17: blue glass (day)
  [0xff, 0xff, 0x53], // 18: yellow headlight
  [0xff, 0x21, 0x1d], // 19: red taillight / signal
  [0x01, 0xdd, 0x01], // 20: green signal
  [0x6b, 0x6b, 0x6b], // 21
  [0x9b, 0x9b, 0x9b], // 22
  [0xb3, 0xb3, 0xb3], // 23
  [0xc9, 0xc9, 0xc9], // 24
  [0xd3, 0xc3, 0x80], // 25
  [0xdf, 0xd3, 0xa3], // 26
  [0xe7, 0xe1, 0xc5], // 27
  [0xef, 0xec, 0xe1], // 28
  [0xe3, 0xe3, 0xff], // 29
  [0xc1, 0xb1, 0xd1], // 30
];

// Official Simutrans night-glow emissive colors for special indices 16..30!
const SPECIAL_NIGHT_EMISSIVE = {
  16: [255, 224, 102], // warm lit home/office window
  17: [147, 210, 255], // cool cyan commercial window
  18: [255, 248, 130], // bright yellow headlight / lamp
  19: [255, 65, 54],   // glowing red brake / signal
  20: [52, 245, 96],   // glowing green signal
  25: [255, 214, 105], // warm amber facade light
  26: [255, 228, 145], // cream lit window
  27: [255, 238, 175],
  28: [255, 246, 210],
  29: [195, 228, 255],
};

function makeColorRamp(r, g, b) {
  const factors = [0.22, 0.34, 0.48, 0.62, 0.78, 0.94, 1.12, 1.32];
  return factors.map((f) => [
    Math.min(255, Math.round(r * f + (f > 1 ? (f - 1) * 140 : 0))),
    Math.min(255, Math.round(g * f + (f > 1 ? (f - 1) * 140 : 0))),
    Math.min(255, Math.round(b * f + (f > 1 ? (f - 1) * 140 : 0))),
  ]);
}

const DEFAULT_PRIMARY = makeColorRamp(28, 122, 214);
const DEFAULT_SECONDARY = makeColorRamp(238, 198, 52);

const PALETTES = {
  blue: { primary: makeColorRamp(24, 130, 224), secondary: makeColorRamp(235, 242, 250) },
  orange: { primary: makeColorRamp(232, 106, 28), secondary: makeColorRamp(250, 225, 170) },
  green: { primary: makeColorRamp(22, 168, 104), secondary: makeColorRamp(220, 248, 232) },
  purple: { primary: makeColorRamp(156, 76, 230), secondary: makeColorRamp(242, 226, 255) },
  red: { primary: makeColorRamp(214, 48, 64), secondary: makeColorRamp(255, 232, 196) },
};

function parsePak(fileName, baseDir = PAK128_DIR) {
  const fp = path.join(baseDir, fileName);
  if (!fs.existsSync(fp)) return null;
  const buf = fs.readFileSync(fp);
  const eof = buf.indexOf(0x1a);
  if (eof < 0) return null;
  let pos = eof + 5;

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

function decodeImgNode(imgNode, palette = null, wantNight = false) {
  if (!imgNode || !imgNode.data || imgNode.data.length < 10) return null;
  const d = imgNode.data;
  const ox = d.readUInt16LE(0);
  const oy = d.readUInt16LE(2);
  const w = d.readUInt16LE(4);
  const ver = d[6];
  const h = d.readUInt16LE(7);
  if (w === 0 || h === 0 || ver !== 3) return null;

  const rgba = Buffer.alloc(w * h * 4, 0);
  const nightRgba = wantNight ? Buffer.alloc(w * h * 4, 0) : null;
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
          const idx = (row * w + col) * 4;
          if (pix >= 0x8000) {
            const sp = pix & 0x7fff;
            if (sp < 8) [r, g, b] = prim[sp];
            else if (sp < 16) [r, g, b] = sec[sp - 8];
            else if (sp - 16 < SPECIAL_DAY.length) {
              [r, g, b] = SPECIAL_DAY[sp - 16];
              if (nightRgba && SPECIAL_NIGHT_EMISSIVE[sp]) {
                const [nr, ng, nb] = SPECIAL_NIGHT_EMISSIVE[sp];
                nightRgba[idx] = nr;
                nightRgba[idx + 1] = ng;
                nightRgba[idx + 2] = nb;
                nightRgba[idx + 3] = 255;
              }
            } else {
              r = g = b = 180;
            }
          } else {
            const r5 = (pix >> 10) & 0x1f;
            const g5 = (pix >> 5) & 0x1f;
            const b5 = pix & 0x1f;
            r = (r5 << 3) | (r5 >> 2);
            g = (g5 << 3) | (g5 >> 2);
            b = (b5 << 3) | (b5 >> 2);
          }
          rgba[idx] = r;
          rgba[idx + 1] = g;
          rgba[idx + 2] = b;
          rgba[idx + 3] = 255;
        }
        col++;
      }

      if (ptr + 2 <= d.length && d.readUInt16LE(ptr) === 0) {
        ptr += 2;
        break;
      }
    }
  }
  return { ox, oy, w, h, rgba, nightRgba };
}

function upscale2x(img) {
  if (!img) return null;
  const w = img.w * 2;
  const h = img.h * 2;
  const rgba = Buffer.alloc(w * h * 4, 0);
  const nightRgba = img.nightRgba ? Buffer.alloc(w * h * 4, 0) : null;
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      const si = (y * img.w + x) * 4;
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const di = ((y * 2 + dy) * w + (x * 2 + dx)) * 4;
          img.rgba.copy(rgba, di, si, si + 4);
          if (nightRgba && img.nightRgba) img.nightRgba.copy(nightRgba, di, si, si + 4);
        }
      }
    }
  }
  return { ox: img.ox * 2, oy: img.oy * 2, w, h, rgba, nightRgba };
}

class DualAtlas {
  constructor(name, width = 2048, hasNight = false) {
    this.name = name;
    this.width = width;
    this.hasNight = hasNight;
    this.entries = {};
    this.items = [];
    this.curX = 0;
    this.curY = 0;
    this.rowH = 0;
  }

  addBuffer(key, w, h, rgba, ox = 0, oy = 0, nightRgba = null) {
    if (this.curX + w > this.width) {
      this.curX = 0;
      this.curY += this.rowH;
      this.rowH = 0;
    }
    const x = this.curX;
    const y = this.curY;
    this.curX += w;
    if (h > this.rowH) this.rowH = h;
    this.items.push({ x, y, w, h, rgba, nightRgba });
    this.entries[key] = { x, y, w, h, ox, oy };
  }

  addImg(key, img) {
    if (!img) return;
    this.addBuffer(key, img.w, img.h, img.rgba, img.ox, img.oy, img.nightRgba);
  }

  save() {
    const totalH = Math.max(128, this.curY + this.rowH);
    const dayBuf = Buffer.alloc(this.width * totalH * 4, 0);
    const nightBuf = this.hasNight ? Buffer.alloc(this.width * totalH * 4, 0) : null;

    for (const it of this.items) {
      for (let row = 0; row < it.h; row++) {
        const srcOff = row * it.w * 4;
        const dstOff = ((it.y + row) * this.width + it.x) * 4;
        it.rgba.copy(dayBuf, dstOff, srcOff, srcOff + it.w * 4);
        if (nightBuf && it.nightRgba) {
          it.nightRgba.copy(nightBuf, dstOff, srcOff, srcOff + it.w * 4);
        }
      }
    }

    const dayPng = encodePNG(this.width, totalH, dayBuf);
    fs.writeFileSync(path.join(OUT_DIR, `${this.name}.png`), dayPng);
    let nightFile = null;
    if (nightBuf) {
      const nightPng = encodePNG(this.width, totalH, nightBuf);
      fs.writeFileSync(path.join(OUT_DIR, `${this.name}_night.png`), nightPng);
      nightFile = `pak128/${this.name}_night.png`;
    }
    console.log(
      `Saved ${this.name}.png (${this.width}x${totalH}, ${(dayPng.length / 1024).toFixed(0)} KB, ${Object.keys(this.entries).length} sprites)`
    );
    return {
      file: `pak128/${this.name}.png`,
      nightFile,
      width: this.width,
      height: totalH,
      sprites: this.entries,
    };
  }
}

// ============================================================================
// 3. EXTRACT HD GROUND (128x64 SLOPED TERRAIN + ANIMATED WATER)
// ============================================================================
function extractGrounds() {
  const atlas = new DualAtlas('ground', 2048, false);
  const climatePak = parsePak('ground.ClimateTexture.pak');
  const climateImg2 = climatePak.children[0].children.find((c) => c.type === 'IMG2');
  const climates = {};
  const climateIndices = { shore: 1, grass: 4, meadow: 3, highland: 5, rock: 6 };
  for (const [name, idx] of Object.entries(climateIndices)) {
    const imgNode = climateImg2.children[idx]?.children[0];
    if (imgNode) climates[name] = decodeImgNode(imgNode);
  }

  const lightPak = parsePak('ground.LightTexture.pak');
  const lightImg2 = lightPak.children[0].children.find((c) => c.type === 'IMG2');

  const slopeIndices = [];
  for (let mask = 0; mask < 16; mask++) {
    const sw = (mask >> 0) & 1;
    const se = (mask >> 1) & 1;
    const ne = (mask >> 2) & 1;
    const nw = (mask >> 3) & 1;
    const m = Math.min(sw, se, ne, nw);
    const ternary = sw - m + (se - m) * 3 + (ne - m) * 9 + (nw - m) * 27;
    slopeIndices.push({ mask, ternary });
  }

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

  const waterPak = parsePak('ground.Water.pak');
  const waterImg2 = waterPak.children[0].children.find((c) => c.type === 'IMG2');
  const baseWater = waterImg2?.children[0]?.children[0]
    ? decodeImgNode(waterImg2.children[0].children[0])
    : null;
  if (baseWater) {
    // Generate 4 smooth, cohesive animated HD water frames for shallow (d0) & deep (d1) water
    // using pak128's exact isometric diamond alpha mask + gentle wave shimmer
    for (let depthIdx = 0; depthIdx < 2; depthIdx++) {
      const baseR = depthIdx === 0 ? 34 : 24;
      const baseG = depthIdx === 0 ? 98 : 78;
      const baseB = depthIdx === 0 ? 148 : 126;
      for (let f = 0; f < 4; f++) {
        const out = Buffer.alloc(baseWater.w * baseWater.h * 4, 0);
        const phase = (f / 4) * Math.PI * 2;
        for (let y = 0; y < baseWater.h; y++) {
          for (let x = 0; x < baseWater.w; x++) {
            const i = (y * baseWater.w + x) * 4;
            if (baseWater.rgba[i + 3] === 0) continue;
            // Blend original texture variation with cohesive river blue + animated wave shimmer
            const texVar = (baseWater.rgba[i + 2] - 110) * 0.16;
            const wave =
              Math.sin(x * 0.22 + y * 0.35 + phase) * 7 +
              Math.sin(x * 0.45 - y * 0.18 + phase * 2) * 4;
            const sparkle = wave > 8.5 ? 16 : 0;
            out[i] = Math.max(0, Math.min(255, Math.round(baseR + texVar + wave * 0.6 + sparkle)));
            out[i + 1] = Math.max(0, Math.min(255, Math.round(baseG + texVar + wave * 0.9 + sparkle)));
            out[i + 2] = Math.max(0, Math.min(255, Math.round(baseB + texVar + wave * 1.1 + sparkle)));
            out[i + 3] = 255;
          }
        }
        atlas.addBuffer(`water_d${depthIdx}_f${f}`, baseWater.w, baseWater.h, out, baseWater.ox, baseWater.oy);
      }
    }
  }

  return atlas.save();
}

// ============================================================================
// 4. EXTRACT HD WAYS, BRIDGES, TUNNELS, RUNWAYS, CATENARY, SIGNALS, POWERLINES
// ============================================================================
function extractWays() {
  const atlas = new DualAtlas('ways', 2048, true);

  const waySpecs = [
    { key: 'dirt_road', file: 'way.dirt_road.pak' },
    { key: 'cobble', file: 'way.cobblestone_road.pak' },
    { key: 'city_road', file: 'way.city_road.pak' },
    { key: 'highway', file: 'way.tarmac_road.pak' },
    { key: 'concrete_road', file: 'way.concrete_road.pak' },
    { key: 'rail_wood', file: 'way.wssr.pak' },
    { key: 'rail_concrete', file: 'way.cssr.pak' },
    { key: 'rail_hs', file: 'way.tgv.pak' },
    { key: 'runway', file: 'way.runway.pak' },
    { key: 'powerline', file: 'way.Powerline.pak' },
  ];

  for (const spec of waySpecs) {
    const root = parsePak(spec.file);
    if (!root) {
      console.warn('Missing way:', spec.file);
      continue;
    }
    const img1s = root.children[0].children.filter((c) => c.type === 'IMG1');
    if (img1s[0]) {
      for (let r = 0; r < Math.min(16, img1s[0].children.length); r++) {
        atlas.addImg(`${spec.key}_r${r}`, decodeImgNode(img1s[0].children[r], null, true));
      }
    }
    if (img1s[1]) {
      for (let s = 0; s < Math.min(4, img1s[1].children.length); s++) {
        atlas.addImg(`${spec.key}_slope${s}`, decodeImgNode(img1s[1].children[s], null, true));
      }
    }
  }

  // Overhead Catenary (ACHighSpeedCatenary)
  {
    const root = parsePak('way-object.ACHighSpeedCatenary.pak');
    if (root) {
      const img1s = root.children[0].children.filter((c) => c.type === 'IMG1');
      if (img1s[0]) {
        for (let r = 0; r < Math.min(16, img1s[0].children.length); r++) {
          atlas.addImg(`catenary_r${r}`, decodeImgNode(img1s[0].children[r]));
        }
      }
      if (img1s[2]) {
        for (let s = 0; s < Math.min(4, img1s[2].children.length); s++) {
          atlas.addImg(`catenary_slope${s}`, decodeImgNode(img1s[2].children[s]));
        }
      }
    }
  }

  // Bridges (Multiple selectable Road & Rail Bridge styles + PowerBridge)
  const bridgeSpecs = [
    { key: 'bridge_road_wood', file: 'bridge.WoodTrestleRoad.pak' },
    { key: 'bridge_road_brick', file: 'bridge.BrickViaductRoad.pak' },
    { key: 'bridge_road_concrete', file: 'bridge.ConcreteBeamRoad.pak' },
    { key: 'bridge_road_truss', file: 'bridge.ConcreteSteelTrussRoad.pak' },
    { key: 'bridge_road', file: 'bridge.ConcreteBeamRoad.pak' },
    { key: 'bridge_classic_road', file: 'bridge.MasonryViaductRoad.pak' },
    { key: 'bridge_rail_brick', file: 'bridge.BrickViaduct.pak' },
    { key: 'bridge_rail_steel', file: 'bridge.SteelTruss.pak' },
    { key: 'bridge_rail_hs', file: 'bridge.ConcreteViaductHS.pak' },
    { key: 'bridge_rail', file: 'bridge.SteelTruss.pak' },
  ];
  for (const bs of bridgeSpecs) {
    const root = parsePak(bs.file);
    if (!root) {
      console.warn('Missing bridge:', bs.file);
      continue;
    }
    const img1s = root.children[0].children.filter((c) => c.type === 'IMG1');
    if (img1s[0]) {
      for (const idx of [0, 1]) atlas.addImg(`${bs.key}_b${idx}`, decodeImgNode(img1s[0].children[idx]));
    }
    if (img1s[1]) {
      for (const idx of [0, 1]) atlas.addImg(`${bs.key}_f${idx}`, decodeImgNode(img1s[1].children[idx]));
    }
  }
  {
    const pbRoot = parsePak('bridge.PowerBridge.pak');
    if (pbRoot) {
      const img1s = pbRoot.children[0].children.filter((c) => c.type === 'IMG1');
      if (img1s[0]) {
        for (const idx of [0, 1]) atlas.addImg(`powerbridge_${idx}`, decodeImgNode(img1s[0].children[idx]));
      }
    }
  }

  // TUNNEL PORTALS (Multiple Road & Rail styles — BACK + FRONT arch layers!)
  const tunnelSpecs = [
    { key: 'tunnel_road_stone', file: 'tunnel.RoadTunnelStone.pak' },
    { key: 'tunnel_road_brick', file: 'tunnel.RoadTunnelBrick.pak' },
    { key: 'tunnel_road_concrete', file: 'tunnel.RoadTunnelConcrete.pak' },
    { key: 'tunnel_rail_stone', file: 'tunnel.RailTunnelStone.pak' },
    { key: 'tunnel_rail_concrete', file: 'tunnel.RailTunnelConcrete.pak' },
    { key: 'tunnel_road', file: 'tunnel.RoadTunnelBrick.pak' },
    { key: 'tunnel_rail', file: 'tunnel.RailTunnelConcrete.pak' },
  ];
  for (const ts of tunnelSpecs) {
    const root = parsePak(ts.file);
    if (!root) {
      console.warn('Missing tunnel:', ts.file);
      continue;
    }
    const img1s = root.children[0].children.filter((c) => c.type === 'IMG1');
    for (let d = 0; d < 4; d++) {
      if (img1s[0]?.children[d]) atlas.addImg(`${ts.key}_b${d}`, decodeImgNode(img1s[0].children[d]));
      if (img1s[1]?.children[d]) atlas.addImg(`${ts.key}_f${d}`, decodeImgNode(img1s[1].children[d]));
    }
  }

  // Signals, Traffic Lights, Crossings
  {
    const sigRoot = parsePak('roadsign.two-aspect-colour-light-choose.pak') || parsePak('roadsign.ATC_signal.pak');
    const sigImg1 = sigRoot?.children[0]?.children.find((c) => c.type === 'IMG1');
    if (sigImg1) {
      for (let i = 0; i < Math.min(8, sigImg1.children.length); i++) {
        atlas.addImg(`signal_${i}`, decodeImgNode(sigImg1.children[i], null, true));
      }
    }
    const tlRoot = parsePak('roadsign.traffic_light.pak');
    const tlImg1 = tlRoot?.children[0]?.children.find((c) => c.type === 'IMG1');
    if (tlImg1) {
      for (let i = 0; i < Math.min(4, tlImg1.children.length); i++) {
        atlas.addImg(`tlight_${i}`, decodeImgNode(tlImg1.children[i], null, true));
      }
    }
    const gateRoot = parsePak('roadsign.Railgate.pak');
    const gateImg1 = gateRoot?.children[0]?.children.find((c) => c.type === 'IMG1');
    if (gateImg1) {
      for (let i = 0; i < Math.min(4, gateImg1.children.length); i++) {
        atlas.addImg(`tollgate_${i}`, decodeImgNode(gateImg1.children[i], null, true));
      }
    }
    const crossRoot = parsePak('crossing.CrossingAshpaltGated.pak') || parsePak('crossing.CrossingAFB.pak');
    const crossImg1s = crossRoot?.children[0]?.children.filter((c) => c.type === 'IMG1') ?? [];
    for (let i = 0; i < Math.min(8, crossImg1s.length); i++) {
      atlas.addImg(`crossing_${i}`, decodeImgNode(crossImg1s[i]?.children?.[0], null, true));
    }
  }

  return atlas.save();
}

// ============================================================================
// 5. EXTRACT HD BUILDINGS, MULTI-TILE 2x2 FACTORIES, AIRPORTS, STATIONS & TREES
// ============================================================================
function decodeBuildingTile(tileNode, palette = null, wantNight = true) {
  const backImg2 = tileNode.children[0];
  const frontImg2 = tileNode.children[1];
  const layers = [];
  const collect = (img2) => {
    if (!img2 || img2.type !== 'IMG2') return;
    for (let z = 0; z < img2.children.length; z++) {
      const imgNode = img2.children[z]?.children?.[0];
      if (!imgNode) continue;
      const dec = decodeImgNode(imgNode, palette, wantNight);
      if (dec) layers.push({ dec, z });
    }
  };
  collect(backImg2);
  collect(frontImg2);
  if (layers.length === 0) return null;

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const { dec, z } of layers) {
    const x0 = dec.ox;
    const y0 = dec.oy - z * 128;
    if (x0 < minX) minX = x0;
    if (y0 < minY) minY = y0;
    if (x0 + dec.w > maxX) maxX = x0 + dec.w;
    if (y0 + dec.h > maxY) maxY = y0 + dec.h;
  }
  const w = maxX - minX;
  const h = maxY - minY;
  const rgba = Buffer.alloc(w * h * 4, 0);
  const nightRgba = wantNight ? Buffer.alloc(w * h * 4, 0) : null;

  for (const { dec, z } of layers) {
    const dx = dec.ox - minX;
    const dy = dec.oy - z * 128 - minY;
    for (let y = 0; y < dec.h; y++) {
      for (let x = 0; x < dec.w; x++) {
        const si = (y * dec.w + x) * 4;
        if (dec.rgba[si + 3] === 0) continue;
        const di = ((dy + y) * w + (dx + x)) * 4;
        rgba[di] = dec.rgba[si];
        rgba[di + 1] = dec.rgba[si + 1];
        rgba[di + 2] = dec.rgba[si + 2];
        rgba[di + 3] = 255;
        if (nightRgba && dec.nightRgba && dec.nightRgba[si + 3] > 0) {
          nightRgba[di] = dec.nightRgba[si];
          nightRgba[di + 1] = dec.nightRgba[si + 1];
          nightRgba[di + 2] = dec.nightRgba[si + 2];
          nightRgba[di + 3] = 255;
        }
      }
    }
  }
  return { ox: minX, oy: minY, w, h, rgba, nightRgba };
}

function extractStationLayers(fileName, tileIndex = 0) {
  const root = parsePak(fileName);
  if (!root) return { back: null, front: null };
  const tiles = root.children[0].children.filter((c) => c.type === 'TILE');
  const tNode = tiles[Math.min(tileIndex, tiles.length - 1)];
  if (!tNode) return { back: null, front: null };
  const decLayer = (img2) => {
    if (!img2 || img2.type !== 'IMG2' || !img2.children[0]?.children?.[0]) return null;
    return decodeImgNode(img2.children[0].children[0], null, true);
  };
  return { back: decLayer(tNode.children[0]), front: decLayer(tNode.children[1]) };
}

function extractBuildingFile(fileName, tileIndex = 0, palette = null, baseDir = PAK128_DIR) {
  const root = parsePak(fileName, baseDir);
  if (!root) return null;
  let buil = root.children[0];
  if (buil.type === 'FACT') buil = buil.children.find((c) => c.type === 'BUIL');
  if (!buil) return null;
  const tiles = buil.children.filter((c) => c.type === 'TILE');
  if (tiles.length === 0) return null;
  return decodeBuildingTile(tiles[Math.min(tileIndex, tiles.length - 1)], palette, true);
}

/**
 * Extracts a real multi-tile (w x h) sub-grid of tiles from a pak128.Britain factory!
 * In Simutrans BUIL, layout 0 stores tiles in row-major order: index = dy * sizeX + dx.
 */
function extractMultiTileFactory(atlas, keyPrefix, fileName, wantW, wantH) {
  const root = parsePak(fileName);
  if (!root) {
    console.warn('Missing factory:', fileName);
    return;
  }
  let buil = root.children[0];
  if (buil.type === 'FACT') buil = buil.children.find((c) => c.type === 'BUIL');
  const sizeX = buil.data[10] || 1;
  const sizeY = buil.data[12] || 1;
  const tiles = buil.children.filter((c) => c.type === 'TILE');

  for (let dy = 0; dy < wantH; dy++) {
    for (let dx = 0; dx < wantW; dx++) {
      const sx = Math.min(dx, sizeX - 1);
      const sy = Math.min(dy, sizeY - 1);
      const idx = sy * sizeX + sx;
      const tNode = tiles[Math.min(idx, tiles.length - 1)];
      const dec = decodeBuildingTile(tNode, null, true);
      if (dec) atlas.addImg(`${keyPrefix}_${dx}_${dy}`, dec);
    }
  }
}

function extractBuildingsAndTrees() {
  const atlas = new DualAtlas('buildings', 2048, true);

  // Stations (2-layer BACK + FRONT, multiple architectural styles!)
  for (let d = 0; d < 2; d++) {
    const busOld = extractStationLayers('building.OldBusShelter.pak', d);
    if (busOld.back) atlas.addImg(`st_bus_old_${d}_b`, busOld.back);
    if (busOld.front) atlas.addImg(`st_bus_old_${d}_f`, busOld.front);

    const bus = extractStationLayers('building.BusStop.pak', d);
    if (bus.back) atlas.addImg(`st_bus_${d}_b`, bus.back);
    if (bus.front) atlas.addImg(`st_bus_${d}_f`, bus.front);

    const busModern = extractStationLayers('building.ModernBusTerminal.pak', d);
    if (busModern.back) atlas.addImg(`st_bus_modern_${d}_b`, busModern.back);
    if (busModern.front) atlas.addImg(`st_bus_modern_${d}_f`, busModern.front);

    const railWood = extractStationLayers('building.WoodenPlatformTrainStop.pak', d);
    if (railWood.back) atlas.addImg(`st_rail_wood_${d}_b`, railWood.back);
    if (railWood.front) atlas.addImg(`st_rail_wood_${d}_f`, railWood.front);

    const railClassic = extractStationLayers('building.BrickPlatformOverallTrainStop.pak', d);
    if (railClassic.back) atlas.addImg(`st_rail_classic_${d}_b`, railClassic.back);
    if (railClassic.front) atlas.addImg(`st_rail_classic_${d}_f`, railClassic.front);

    const railModern = extractStationLayers('building.ConcretePlatformOverallTrainStop.pak', d);
    if (railModern.back) atlas.addImg(`st_rail_modern_${d}_b`, railModern.back);
    if (railModern.front) atlas.addImg(`st_rail_modern_${d}_f`, railModern.front);
  }
  for (let d = 0; d < 4; d++) {
    const frSmall = extractStationLayers('building.TruckStopSmall1920.pak', d);
    if (frSmall.back) atlas.addImg(`st_freight_small_${d}_b`, frSmall.back);
    if (frSmall.front) atlas.addImg(`st_freight_small_${d}_f`, frSmall.front);

    const fr = extractStationLayers('building.GoodsShedModern.pak', d % 2);
    if (fr.back) atlas.addImg(`st_freight_${d}_b`, fr.back);
    if (fr.front) atlas.addImg(`st_freight_${d}_f`, fr.front);

    const frLarge = extractStationLayers('building.TruckStopLarge1969.pak', d);
    if (frLarge.back) atlas.addImg(`st_freight_large_${d}_b`, frLarge.back);
    if (frLarge.front) atlas.addImg(`st_freight_large_${d}_f`, frLarge.front);
  }

  // River Port & Airport Buildings!
  atlas.addImg('st_port', extractBuildingFile('building.HarbourPassengerModern.pak', 0) || extractBuildingFile('building.ModernGoodsHarbour.pak', 0));
  atlas.addImg('airport_terminal', extractBuildingFile('building.TerminalModernBuilding.pak', 0));
  atlas.addImg('airport_tower', extractBuildingFile('building.DecoTerminalBuildingTower.pak', 0));
  atlas.addImg('airport_hangar', extractBuildingFile('building.AirHangarModern.pak', 0));

  // Customs Border + Water Plant + Civic Agencies (Police, Fire, IBAMA, Sewage ETE)
  atlas.addImg('border_customs', extractBuildingFile('building.DecoStationBuildingEntrance.pak', 0));
  atlas.addImg('water_plant', extractBuildingFile('building.FluidStorageStation.pak', 0));
  atlas.addImg('water_tower', extractBuildingFile('building.ConcreteStationBuildingSmall.pak', 0, PALETTES.blue));

  atlas.addImg('civic_police', extractBuildingFile('building.1950sStationBuilding.pak', 0, PALETTES.blue));
  atlas.addImg('civic_fire', extractBuildingFile('building.StationWoodBuilding.pak', 0, PALETTES.red));
  atlas.addImg('civic_ibama', extractBuildingFile('building.CountryStationBuilding.pak', 0, PALETTES.green));
  atlas.addImg('civic_sewage', extractBuildingFile('building.ModernStationBuilding.pak', 0, PALETTES.purple));

  // Power Plants: HD Coal & Gas Power Stations + 2x HD-upscaled 6-frame spinning Wind Turbine & Solar PV!
  atlas.addImg('power_coal', extractBuildingFile('factory.CoalPowerStation1970kraftwerk.pak', 0));
  atlas.addImg('power_gas', extractBuildingFile('factory.GasPowerStation1995kraftwerk.pak', 0));
  {
    const solar64 = extractBuildingFile('factory.PVkraftwerk.pak', 0, null, PAK64_DIR);
    if (solar64) atlas.addImg('power_solar', upscale2x(solar64));
    const windRoot = parsePak('factory.Windkraftwerk.pak', PAK64_DIR);
    const windBuil = windRoot?.children[0]?.children.find((c) => c.type === 'BUIL');
    const windImg1 = windBuil?.children.find((c) => c.type === 'TILE')?.children?.[0]?.children?.[0];
    if (windImg1) {
      for (let f = 0; f < Math.min(6, windImg1.children.length); f++) {
        atlas.addImg(`power_wind_f${f}`, upscale2x(decodeImgNode(windImg1.children[f], null, true)));
      }
    }
  }

  // Town Halls across Eras (complete 1x1 landmark buildings!)
  atlas.addImg('hall_era0', extractBuildingFile('building.ParishChurchAllSaints.pak', 0) || extractBuildingFile('building.1950sTerminalBuilding.pak', 0));
  atlas.addImg('hall_era1', extractBuildingFile('building.1950sTerminalBuilding.pak', 0));
  atlas.addImg('hall_era2', extractBuildingFile('building.DecoTerminalBuildingEntrance.pak', 0));
  atlas.addImg('hall_era3', extractBuildingFile('building.TerminalModernBuildingEntrance.pak', 0));

  // HD Residential Buildings across Levels & Eras (houses -> mid-rise -> high-rise towers!)
  const resFiles = [
    ['res_l1_0', 'building.RES_A_1900_00_08.pak'],
    ['res_l1_1', 'building.RES_A_1890_02_04.pak'],
    ['res_l1_2', 'building.RES_DB_1970_00_04A.pak'],
    ['res_l1_3', 'building.RES_DB_1970_00_04B.pak'],
    ['res_l1_4', 'building.RES_A_1870_00_12.pak'],
    ['res_l1_5', 'building.RES_A_1880_00_15.pak'],
    ['res_l2_0', 'building.RES_A_1950_00_24.pak'],
    ['res_l2_1', 'building.RES_A_1950_00_28.pak'],
    ['res_l2_2', 'building.RES_A_1950_02_24.pak'],
    ['res_l2_3', 'building.RES_A_1950_02_28.pak'],
    ['res_l3_0', 'building.RES_A_1950_03_24.pak'],
    ['res_l3_1', 'building.RES_A_1950_03_28.pak'],
    ['res_l3_2', 'building.RES_A_1950_03_32.pak'],
    ['res_l3_3', 'building.RES_A_1950_03_36.pak'],
  ];
  for (const [key, fn] of resFiles) atlas.addImg(key, extractBuildingFile(fn, 0));

  // HD Commercial & Modern Skyscrapers!
  const comFiles = [
    ['com_l1_0', 'building.COM_KG_1960_00_08.pak'],
    ['com_l1_1', 'building.COM_KG_1970_00_08.pak'],
    ['com_l1_2', 'building.COM_WL_1950_01_10.pak'],
    ['com_l1_3', 'building.COM_KG_1970_01_14.pak'],
    ['com_l2_0', 'building.COM_KG_1970_02_14.pak'],
    ['com_l2_1', 'building.COM_KG_1970_03_14.pak'],
    ['com_l2_2', 'building.COM_WL_1950_02_15.pak'],
    ['com_l2_3', 'building.COM_KG_1980_00_16.pak'],
    ['com_l3_0', 'building.COM_KG_1970_04_20.pak'],
    ['com_l3_1', 'building.COM_KG_1970_05_35.pak'],
    ['com_l3_2', 'building.COM_KG_1970_06_50.pak'],
    ['com_l3_3', 'building.COM_JH_1970_00_50.pak'],
  ];
  for (const [key, fn] of comFiles) atlas.addImg(key, extractBuildingFile(fn, 0));

  // REAL MULTI-TILE 2x2 (and 1x2) HD FACTORIES!
  extractMultiTileFactory(atlas, 'ind_farm', 'factory.ArableFarm1975.pak', 2, 1);
  extractMultiTileFactory(atlas, 'ind_mill', 'factory.GrainMill1975.pak', 2, 1);
  extractMultiTileFactory(atlas, 'ind_lumber', 'factory.ForestSawmill1970.pak', 2, 2);
  extractMultiTileFactory(atlas, 'ind_mine', 'factory.IronOreMine1970.pak', 2, 2);
  extractMultiTileFactory(atlas, 'ind_steelworks', 'factory.SteelMill1950.pak', 2, 2);
  extractMultiTileFactory(atlas, 'ind_factory', 'factory.CarFactory1980.pak', 2, 2);
  // Urban market stays crisp 1x1 so it fits neatly inside cities!
  atlas.addImg('ind_market_0_0', extractBuildingFile('factory.Supermarket1980.pak', 0) || extractBuildingFile('factory.Market1945.pak', 0));

  // HD Trees (English Oak & Norway Spruce!)
  const treeFiles = [
    ['tree_0', 'tree.EnglishOak.pak'],
    ['tree_1', 'tree.NorwaySpruce.pak'],
  ];
  for (const [key, fn] of treeFiles) {
    const root = parsePak(fn);
    const img2 = root?.children[0]?.children.find((c) => c.type === 'IMG2');
    if (!img2) continue;
    const stageIdx = Math.min(3, img2.children.length - 1);
    const imgNode = img2.children[stageIdx]?.children[0];
    atlas.addImg(key, decodeImgNode(imgNode));
  }

  return atlas.save();
}

// ============================================================================
// 6. EXTRACT HD VEHICLES (BUSES, TRUCKS, TRAINS, SHIPS, AIRPLANES & CITY CARS!)
// ============================================================================
function extractVehicles() {
  const atlas = new DualAtlas('vehicles', 2048, true);

  const specs = [
    // BUSES across eras
    { key: 'bus_1960', file: 'vehicle.AECRegentST.pak', palette: PALETTES.red },
    { key: 'bus_1980', file: 'vehicle.LeylandAtlantean.pak', palette: PALETTES.blue },
    { key: 'bus_2000', file: 'vehicle.DennisDart.pak', palette: PALETTES.purple },
    { key: 'bus_2015', file: 'vehicle.DennisEnviro400.pak', palette: PALETTES.blue },

    // TRUCKS across eras
    { key: 'truck_1960', file: 'vehicle.LeylandCometBulk.pak', palette: PALETTES.orange },
    { key: 'truck_1980', file: 'vehicle.LeylandDAF65Bulk.pak', palette: PALETTES.orange },
    { key: 'truck_2000', file: 'vehicle.DAFLFPiece.pak', palette: PALETTES.blue },
    { key: 'truck_2015', file: 'vehicle.DAFCFRigidBulk.pak', palette: PALETTES.red },

    // PASSENGER TRAINS across eras (iconic British rail!)
    { key: 'ptrain_1960_loco', file: 'vehicle.BR-Class37(Rail-Blue).pak', palette: PALETTES.blue },
    { key: 'ptrain_1960_car', file: 'vehicle.BR-Mk1-TO(Blue-Grey).pak', palette: PALETTES.blue },
    { key: 'ptrain_1980_loco', file: 'vehicle.BR-Class43(Intercity).pak', palette: PALETTES.red },
    { key: 'ptrain_1980_car', file: 'vehicle.BR-Mk2-TO(Intercity).pak', palette: PALETTES.red },
    { key: 'ptrain_2000_loco', file: 'vehicle.BR-390FrontCab(Virgin).pak', palette: PALETTES.red },
    { key: 'ptrain_2000_car', file: 'vehicle.BR-390Coach(Virgin).pak', palette: PALETTES.red },
    { key: 'ptrain_2015_loco', file: 'vehicle.BR-395Front(SE).pak', palette: PALETTES.blue },
    { key: 'ptrain_2015_car', file: 'vehicle.BR-395Middle(SE).pak', palette: PALETTES.blue },

    // FREIGHT TRAINS across eras
    { key: 'ftrain_1960_loco', file: 'vehicle.BR-Class37(Rail-Blue).pak', palette: PALETTES.green },
    { key: 'ftrain_1960_car', file: 'vehicle.FR-bogie-van-fitted.pak', palette: PALETTES.orange },
    { key: 'ftrain_1980_loco', file: 'vehicle.BR-Class47(Rail-Blue).pak', palette: PALETTES.green },
    { key: 'ftrain_1980_car', file: 'vehicle.FR-bogie-van-fitted.pak', palette: PALETTES.orange },
    { key: 'ftrain_2000_loco', file: 'vehicle.BR-Class66(EWS).pak', palette: PALETTES.red },
    { key: 'ftrain_2000_car', file: 'vehicle.FR-bogie-van-fitted.pak', palette: PALETTES.orange },
    { key: 'ftrain_2015_loco', file: 'vehicle.BR-Class66(EWS).pak', palette: PALETTES.blue },
    { key: 'ftrain_2015_car', file: 'vehicle.FR-bogie-van-fitted.pak', palette: PALETTES.orange },

    // RIVER SHIPS & FERRIES
    { key: 'ferry_1960', file: 'vehicle.ChannelScrewSteamship.pak', palette: PALETTES.blue },
    { key: 'ferry_1980', file: 'vehicle.ChannelScrewSteamship.pak', palette: PALETTES.green },
    { key: 'ferry_2000', file: 'vehicle.ChannelScrewSteamship.pak', palette: PALETTES.blue },
    { key: 'ferry_2015', file: 'vehicle.ChannelScrewSteamship.pak', palette: PALETTES.purple },
    { key: 'ship_1960', file: 'vehicle.DieselBargeBulk.pak', palette: PALETTES.orange },
    { key: 'ship_1980', file: 'vehicle.DieselBargePiece.pak', palette: PALETTES.orange },
    { key: 'ship_2000', file: 'vehicle.DieselBargeBulk.pak', palette: PALETTES.blue },
    { key: 'ship_2015', file: 'vehicle.DieselBargePiece.pak', palette: PALETTES.green },

    // AIRPLANES across eras (707 -> 747 -> CONCORDE -> Airbus A320!)
    { key: 'plane_1960', file: 'vehicle.Boeing_707_420(BOAC).pak', palette: PALETTES.blue },
    { key: 'plane_1980', file: 'vehicle.Boeing_747_100(BOAC).pak', palette: PALETTES.blue },
    { key: 'plane_2000', file: 'vehicle.Aerospatiale_BAC_Concorde(BritishAirWays).pak', palette: PALETTES.red },
    { key: 'plane_2015', file: 'vehicle.AirbusA320(Thomson).pak', palette: PALETTES.blue },

    // CIVILIAN CITY CARS (Tráfego Civil!)
    { key: 'car_0', file: 'citycar.BMCMini(Red).pak', palette: PALETTES.red },
    { key: 'car_1', file: 'citycar.BMCMini(Blue).pak', palette: PALETTES.blue },
    { key: 'car_2', file: 'citycar.AustinMetro(Yellow).pak', palette: PALETTES.orange },
    { key: 'car_3', file: 'citycar.Volvo-240-Estate(Blue).pak', palette: PALETTES.blue },
    { key: 'car_4', file: 'citycar.RangeRover(Silver).pak', palette: PALETTES.blue },
    { key: 'car_5', file: 'citycar.Volvo-V70-Police.pak', palette: PALETTES.blue },
  ];

  for (const vs of specs) {
    const root = parsePak(vs.file);
    if (!root) {
      console.warn('Skipping missing vehicle:', vs.file);
      continue;
    }
    const img1 = root.children[0].children.find((c) => c.type === 'IMG1');
    if (!img1 || img1.children.length === 0) continue;
    const count = img1.children.length;
    for (let d = 0; d < 8; d++) {
      const srcIdx = count >= 8 ? d : d % count;
      atlas.addImg(`${vs.key}_d${d}`, decodeImgNode(img1.children[srcIdx], vs.palette, true));
    }
  }

  return atlas.save();
}

// ============================================================================
// 7. COPY ORIGINAL SIMUTRANS SOUND EFFECTS (.wav)
// ============================================================================
const SOUND_FILES = [
  'click.wav',
  'jackhammer.wav',
  'explosion.wav',
  'cash.wav',
  'bus.wav',
  'truck.wav',
  'diesel.wav',
  'boat-horn.wav',
  'comet-jet.wav',
  'crossing.wav',
  'gavel.wav',
];
let copiedSounds = 0;
for (const sf of SOUND_FILES) {
  const src = path.join(SOUND_SRC_DIR, sf);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(SOUND_OUT_DIR, sf));
    copiedSounds++;
  }
}
console.log(`Copied ${copiedSounds} original Simutrans sound effects to public/sounds/`);

const manifest = {
  packName: 'pak128.Britain',
  tileWidth: 128,
  tileHeight: 64,
  elevationStep: 16,
  atlases: {
    ground: extractGrounds(),
    ways: extractWays(),
    buildings: extractBuildingsAndTrees(),
    vehicles: extractVehicles(),
  },
};

fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log('\npak128.Britain HD extraction complete! Manifest -> public/pak128/manifest.json');
