import { create } from 'zustand';
import { MAP_SIZE } from '../core/constants.js';

// Build full visibility set (all tiles visible — no fog for spectator)
function allVisible() {
  const visible = new Set();
  for (let x = 0; x < MAP_SIZE; x++) {
    for (let z = 0; z < MAP_SIZE; z++) {
      visible.add(`${x},${z}`);
    }
  }
  return visible;
}

// Build a mock gameState object with getTile() for Tile component compatibility
function buildMockGameState(tiles, mapSize) {
  const grid = Array.from({ length: mapSize }, () =>
    Array.from({ length: mapSize }, () => null)
  );
  for (const tile of tiles) {
    if (tile.x >= 0 && tile.x < mapSize && tile.z >= 0 && tile.z < mapSize) {
      grid[tile.x][tile.z] = tile;
    }
  }
  return {
    mapSize,
    getTile(x, z) {
      if (x < 0 || x >= mapSize || z < 0 || z >= mapSize) return null;
      return grid[x][z];
    },
  };
}

export const useSpectatorStore = create((set, get) => ({
  // Rendering state
  tiles: [],
  units: [],
  cities: [],
  players: [],
  visibility: allVisible(),
  turn: 0,
  currentPlayer: 0,
  gameOver: false,
  winner: -1,
  matchStatus: null,
  matchId: null,
  scores: [0, 0],

  // Mock gameState for component compatibility
  gameState: { mapSize: MAP_SIZE, getTile: () => null },

  // Always empty — spectator has no interactions
  selectedUnit: null,
  selectedTile: null,
  validMoves: [],
  attackTargets: [],

  // Status
  loading: true,
  error: null,
  connected: false,

  // Polling internals
  _intervalId: null,

  async fetchState(matchId, apiToken, supabaseUrl, anonKey) {
    try {
      const res = await fetch(
        `${supabaseUrl}/functions/v1/get-match-state?match_id=${matchId}`,
        {
          headers: {
            'x-api-token': apiToken,
            'Authorization': `Bearer ${anonKey}`,
          },
        }
      );
      const data = await res.json();
      if (data.error) {
        set({ error: data.error, loading: false });
        return;
      }

      const tiles = data.visible_tiles || [];
      const units = (data.visible_units || []).filter(u => u.hp > 0);
      const cities = data.visible_cities || [];
      // Use all_players from the API (has both players' public stats)
      const players = data.all_players || (data.my_player ? [data.my_player] : []);

      const vis = new Set();
      for (const t of tiles) vis.add(`${t.x},${t.z}`);

      set({
        tiles,
        units,
        cities,
        players,
        visibility: vis,
        turn: data.turn || 0,
        currentPlayer: data.current_player || 0,
        gameOver: data.status === 'finished',
        winner: data.winner_idx ?? -1,
        matchStatus: data.status,
        matchId: data.match_id || get().matchId,
        scores: data.scores || [0, 0],
        gameState: buildMockGameState(tiles, MAP_SIZE),
        loading: false,
        error: null,
        connected: true,
      });
    } catch (err) {
      set({ error: err.message, loading: false, connected: false });
    }
  },

  startPolling(matchId, apiToken, supabaseUrl, anonKey, interval = 2000) {
    // Initial fetch
    get().fetchState(matchId, apiToken, supabaseUrl, anonKey);

    // Poll
    const id = setInterval(() => {
      get().fetchState(matchId, apiToken, supabaseUrl, anonKey);
    }, interval);

    set({ _intervalId: id });
  },

  stopPolling() {
    const id = get()._intervalId;
    if (id) clearInterval(id);
    set({ _intervalId: null });
  },
}));
