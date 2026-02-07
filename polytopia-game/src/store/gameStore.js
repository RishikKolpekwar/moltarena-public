import { create } from 'zustand';
import { GameState } from '../core/GameState.js';
import { ActionHandler } from '../game/ActionHandler.js';
import { INTERACTION } from '../core/constants.js';

const gameState = new GameState(2);
const actionHandler = new ActionHandler(gameState);
actionHandler.recalcStarsPerTurn(0);
actionHandler.recalcStarsPerTurn(1);

export const useGameStore = create((set, get) => ({
  // Core game references
  gameState,
  actions: actionHandler,

  // Reactive state (triggers re-renders)
  turn: gameState.turn,
  currentPlayer: gameState.currentPlayer,
  players: [...gameState.players],
  tiles: [...gameState.tiles],
  units: [...gameState.units],
  cities: [...gameState.cities],
  log: [],
  gameOver: false,
  winner: -1,
  visibility: gameState.computeVisibility(0),
  score: gameState.computeScore(0),

  // Interaction state
  interactionMode: INTERACTION.IDLE,
  selectedUnit: null,
  selectedTile: null,
  selectedCity: null,
  validMoves: [],
  attackTargets: [],
  openMenu: null,
  turnFlash: null,
  techTreeOpen: false,

  // Sync from gameState into reactive state
  sync() {
    const gs = get().gameState;
    const ah = get().actions;
    set({
      turn: gs.turn,
      currentPlayer: gs.currentPlayer,
      players: gs.players.map(p => ({ ...p })),
      tiles: [...gs.tiles],
      units: [...gs.units],
      cities: [...gs.cities],
      log: [...ah.log],
      gameOver: ah.gameOver,
      winner: ah.winner,
      visibility: gs.computeVisibility(gs.currentPlayer),
      score: gs.computeScore(gs.currentPlayer),
    });
  },

  // --- Actions ---

  selectTile(x, z) {
    const gs = get().gameState;
    const ah = get().actions;
    const tile = gs.getTile(x, z);
    if (!tile) return;

    const units = gs.getUnitsAt(x, z);
    const city = gs.cities.find(c => c.x === x && c.z === z);
    const ownUnit = units.find(u => u.owner === gs.currentPlayer);

    if (ownUnit) {
      const moves = ah.getValidMoves(ownUnit);
      const targets = ah.getAttackTargets(ownUnit);
      set({
        selectedTile: { x, z },
        selectedUnit: ownUnit,
        selectedCity: city && city.owner === gs.currentPlayer ? city : null,
        validMoves: moves,
        attackTargets: targets,
        interactionMode: INTERACTION.UNIT_SELECTED,
        openMenu: null,
      });
    } else {
      set({
        selectedTile: { x, z },
        selectedUnit: null,
        selectedCity: city && city.owner === gs.currentPlayer ? city : null,
        validMoves: [],
        attackTargets: [],
        interactionMode: INTERACTION.IDLE,
        openMenu: null,
      });
    }
  },

  deselect() {
    set({
      selectedTile: null,
      selectedUnit: null,
      selectedCity: null,
      validMoves: [],
      attackTargets: [],
      interactionMode: INTERACTION.IDLE,
      openMenu: null,
    });
  },

  moveUnit(x, z) {
    const { selectedUnit, actions: ah } = get();
    if (!selectedUnit) return;

    const success = ah.moveUnit(selectedUnit, x, z);
    if (!success) return;

    // After move, check if unit can still attack
    const targets = ah.getAttackTargets(selectedUnit);
    if (targets.length > 0 && !selectedUnit.attacked) {
      get().sync();
      set({
        validMoves: [],
        attackTargets: targets,
        interactionMode: INTERACTION.ATTACKING,
      });
    } else {
      get().sync();
      get().deselect();
    }
  },

  attackTarget(x, z) {
    const { selectedUnit, actions: ah } = get();
    if (!selectedUnit) return;

    ah.attackUnit(selectedUnit, x, z);
    get().sync();
    get().deselect();
  },

  trainUnit(unitType) {
    const { selectedCity, gameState: gs, actions: ah } = get();
    let city = selectedCity;
    if (!city || city.owner !== gs.currentPlayer) {
      city = gs.cities.find(c => {
        if (c.owner !== gs.currentPlayer) return false;
        return !gs.units.some(u => u.x === c.x && u.z === c.z && u.hp > 0);
      });
    }
    if (!city) return;
    ah.trainUnit(city, unitType);
    get().sync();
    set({ openMenu: null });
  },

  researchTech(techKey) {
    const { gameState: gs, actions: ah } = get();
    ah.researchTech(gs.currentPlayer, techKey);
    get().sync();
    set({ openMenu: null });
  },

  harvestResource() {
    const { selectedTile, gameState: gs, actions: ah } = get();
    if (!selectedTile) return;
    ah.harvestResource(selectedTile.x, selectedTile.z, gs.currentPlayer);
    get().sync();
  },

  endTurn() {
    const { actions: ah, gameState: gs } = get();
    if (ah.gameOver) return;

    get().deselect();
    const continueGame = ah.endTurn();
    get().sync();

    if (ah.gameOver || !continueGame) {
      set({ gameOver: true, winner: ah.winner });
      return;
    }

    // Flash turn transition
    set({ turnFlash: gs.currentPlayer });
    setTimeout(() => set({ turnFlash: null }), 1200);
  },

  setOpenMenu(menu) {
    set({ openMenu: get().openMenu === menu ? null : menu });
  },

  toggleTechTree() {
    set({ techTreeOpen: !get().techTreeOpen, openMenu: null });
  },
}));
