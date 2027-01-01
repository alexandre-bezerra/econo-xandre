import { GameState } from './types';

export interface SaveCamera {
  x: number;
  y: number;
  zoom: number;
}

export interface SaveFilePayload {
  format: 'simupib-save';
  version: 2;
  savedAt: string;
  camera: SaveCamera;
  state: GameState;
}

export function downloadSaveFile(state: GameState, camera: SaveCamera): string {
  const payload: SaveFilePayload = {
    format: 'simupib-save',
    version: 2,
    savedAt: new Date().toISOString(),
    camera: { x: camera.x, y: camera.y, zoom: camera.zoom },
    state,
  };
  const json = JSON.stringify(payload);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const y = state.simYear;
  const m = String(state.simMonth).padStart(2, '0');
  const fileName = `simupib-${y}-${m}-pop${state.economy.totalPopulation}.simupib.json`;

  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fileName;
}

export function parseSaveFile(rawText: string): { state: GameState; camera?: SaveCamera } {
  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Arquivo JSON inválido.');
  }

  let state: GameState;
  let camera: SaveCamera | undefined;

  if (parsed.format === 'simupib-save' && parsed.state) {
    state = parsed.state as GameState;
    if (
      parsed.camera &&
      typeof parsed.camera.x === 'number' &&
      typeof parsed.camera.y === 'number' &&
      typeof parsed.camera.zoom === 'number'
    ) {
      camera = parsed.camera;
    }
  } else if (Array.isArray(parsed.tiles) && Array.isArray(parsed.cities)) {
    // Allow loading a bare GameState JSON if someone exported one directly
    state = parsed as GameState;
  } else {
    throw new Error('Este arquivo não é um save válido do SimuPIB (.simupib.json).');
  }

  if (
    !Array.isArray(state.tiles) ||
    !Array.isArray(state.heights) ||
    !Array.isArray(state.cities) ||
    typeof state.mapWidth !== 'number' ||
    typeof state.mapHeight !== 'number'
  ) {
    throw new Error('Estrutura do mapa corrompida ou incompleta.');
  }

  // Forward/backward compatibility normalization for optional fields
  if (!Array.isArray(state.cityCars)) state.cityCars = [];
  if (!state.dayCycle) state.dayCycle = { timeOfDay: 10.5, mode: 'auto' };
  if (!Array.isArray(state.activeCrises)) state.activeCrises = [];
  if (!Array.isArray(state.floatingTexts)) state.floatingTexts = [];
  if (!Array.isArray(state.civicFacilities)) state.civicFacilities = [];
  if (!Array.isArray(state.waterPlants)) state.waterPlants = [];

  for (let y = 0; y < state.mapHeight; y++) {
    for (let x = 0; x < state.mapWidth; x++) {
      const t = state.tiles[y]?.[x];
      if (!t) continue;
      if (t.isTunnel === undefined) t.isTunnel = false;
      if (t.tunnelMode === undefined) t.tunnelMode = 'none';
      if (t.tunnelPortalDir === undefined) t.tunnelPortalDir = null;
      if (t.airportPart === undefined) t.airportPart = 'none';
      if (t.industrySubX === undefined) t.industrySubX = 0;
      if (t.industrySubY === undefined) t.industrySubY = 0;
    }
  }

  return { state, camera };
}
