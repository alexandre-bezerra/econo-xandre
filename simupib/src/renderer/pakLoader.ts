export interface SpriteRect {
  x: number;
  y: number;
  w: number;
  h: number;
  ox: number;
  oy: number;
}

export interface AtlasManifest {
  file: string;
  nightFile?: string | null;
  width: number;
  height: number;
  sprites: Record<string, SpriteRect>;
}

export interface PakManifest {
  packName?: string;
  tileWidth: number;
  tileHeight: number;
  elevationStep: number;
  atlases: {
    ground: AtlasManifest;
    ways: AtlasManifest;
    buildings: AtlasManifest;
    vehicles: AtlasManifest;
  };
}

export interface LoadedAtlas {
  image: HTMLImageElement;
  nightImage: HTMLImageElement | null;
  sprites: Record<string, SpriteRect>;
}

export interface PakAssets {
  ready: boolean;
  tileWidth: number;
  tileHeight: number;
  ground: LoadedAtlas;
  ways: LoadedAtlas;
  buildings: LoadedAtlas;
  vehicles: LoadedAtlas;
}

// Backwards-compatible alias
export type Pak64Assets = PakAssets;

let cachedPromise: Promise<PakAssets> | null = null;
let cachedAssets: PakAssets | null = null;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function loadOptionalImage(relPath?: string | null): Promise<HTMLImageElement | null> {
  if (!relPath) return Promise.resolve(null);
  return loadImage(resolvePakUrl(relPath)).catch(() => null);
}

export function getLoadedPak(): PakAssets | null {
  return cachedAssets;
}

export const getLoadedPak64 = getLoadedPak;

function resolvePakUrl(relPath: string): string {
  const clean = relPath.replace(/^\.?\/+/, '');
  return `./${clean}`;
}

export function loadPakAssets(): Promise<PakAssets> {
  if (cachedPromise) return cachedPromise;
  cachedPromise = (async () => {
    const res = await fetch(resolvePakUrl('pak128/manifest.json'));
    if (!res.ok) throw new Error(`Failed to load pak128/manifest.json: ${res.status}`);
    const manifest: PakManifest = await res.json();

    const [
      groundImg,
      waysImg,
      waysNightImg,
      buildingsImg,
      buildingsNightImg,
      vehiclesImg,
      vehiclesNightImg,
    ] = await Promise.all([
      loadImage(resolvePakUrl(manifest.atlases.ground.file)),
      loadImage(resolvePakUrl(manifest.atlases.ways.file)),
      loadOptionalImage(manifest.atlases.ways.nightFile),
      loadImage(resolvePakUrl(manifest.atlases.buildings.file)),
      loadOptionalImage(manifest.atlases.buildings.nightFile),
      loadImage(resolvePakUrl(manifest.atlases.vehicles.file)),
      loadOptionalImage(manifest.atlases.vehicles.nightFile),
    ]);

    cachedAssets = {
      ready: true,
      tileWidth: manifest.tileWidth || 128,
      tileHeight: manifest.tileHeight || 64,
      ground: {
        image: groundImg,
        nightImage: null,
        sprites: manifest.atlases.ground.sprites,
      },
      ways: {
        image: waysImg,
        nightImage: waysNightImg,
        sprites: manifest.atlases.ways.sprites,
      },
      buildings: {
        image: buildingsImg,
        nightImage: buildingsNightImg,
        sprites: manifest.atlases.buildings.sprites,
      },
      vehicles: {
        image: vehiclesImg,
        nightImage: vehiclesNightImg,
        sprites: manifest.atlases.vehicles.sprites,
      },
    };
    return cachedAssets;
  })();
  return cachedPromise;
}

export const loadPak64Assets = loadPakAssets;

export function drawPakSprite(
  ctx: CanvasRenderingContext2D,
  atlas: LoadedAtlas,
  key: string,
  tileCenterX: number,
  tileTopY: number,
  extraDx = 0,
  extraDy = 0
): boolean {
  const sp = atlas.sprites[key];
  if (!sp) return false;
  // In pak128.Britain, the 128x128 sprite box has its flat diamond top vertex at (64, 64)
  const boxLeft = tileCenterX - 64 + extraDx;
  const boxTop = tileTopY - 64 + extraDy;
  ctx.drawImage(
    atlas.image,
    sp.x,
    sp.y,
    sp.w,
    sp.h,
    Math.round(boxLeft + sp.ox),
    Math.round(boxTop + sp.oy),
    sp.w,
    sp.h
  );
  return true;
}

export function drawPakNightSprite(
  ctx: CanvasRenderingContext2D,
  atlas: LoadedAtlas,
  key: string,
  tileCenterX: number,
  tileTopY: number,
  extraDx = 0,
  extraDy = 0
): boolean {
  if (!atlas.nightImage) return false;
  const sp = atlas.sprites[key];
  if (!sp) return false;
  const boxLeft = tileCenterX - 64 + extraDx;
  const boxTop = tileTopY - 64 + extraDy;
  ctx.drawImage(
    atlas.nightImage,
    sp.x,
    sp.y,
    sp.w,
    sp.h,
    Math.round(boxLeft + sp.ox),
    Math.round(boxTop + sp.oy),
    sp.w,
    sp.h
  );
  return true;
}
