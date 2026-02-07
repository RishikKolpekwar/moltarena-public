import { useGameStore } from '../store/gameStore.js';
import { PLAYER_COLORS, UNIT_STATS, TECHS } from '../core/constants.js';

function colorToCSS(hex) {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

function PlayerBanner() {
  const currentPlayer = useGameStore(s => s.currentPlayer);
  const players = useGameStore(s => s.players);
  const turn = useGameStore(s => s.turn);
  const gameState = useGameStore(s => s.gameState);
  const cities = useGameStore(s => s.cities);
  const units = useGameStore(s => s.units);

  const p = players[currentPlayer];
  const pColor = colorToCSS(PLAYER_COLORS[currentPlayer]);
  const cityCount = cities.filter(c => c.owner === currentPlayer).length;
  const unitCount = units.filter(u => u.owner === currentPlayer && u.hp > 0).length;

  return (
    <div style={{
      position: 'absolute', top: 12, right: 16, color: '#e0e0e0',
      textAlign: 'right', pointerEvents: 'none', fontFamily: 'Segoe UI, system-ui, sans-serif',
    }}>
      <div style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
        <span>Player {currentPlayer + 1}</span>
        <span style={{ width: 12, height: 12, borderRadius: '50%', background: pColor, display: 'inline-block' }} />
      </div>
      <div style={{ fontSize: 13, opacity: 0.85, marginTop: 2 }}>
        <span>Turn {turn}/{gameState.maxTurns}</span>
        {' · '}
        <span style={{ color: '#ffd700', fontWeight: 600 }}>{p?.stars} Stars (+{p?.starsPerTurn}/turn)</span>
      </div>
      <div style={{ fontSize: 13, opacity: 0.85, marginTop: 2 }}>
        Cities: {cityCount} | Units: {unitCount} | Techs: {p?.technologies.length}
      </div>
    </div>
  );
}

function TileInfoPanel() {
  const selectedTile = useGameStore(s => s.selectedTile);
  const gameState = useGameStore(s => s.gameState);
  const cities = useGameStore(s => s.cities);
  const units = useGameStore(s => s.units);

  if (!selectedTile) return null;
  const tile = gameState.getTile(selectedTile.x, selectedTile.z);
  if (!tile) return null;

  const city = cities.find(c => c.x === tile.x && c.z === tile.z);
  const tileUnits = units.filter(u => u.x === tile.x && u.z === tile.z && u.hp > 0);

  return (
    <div style={{
      position: 'absolute', bottom: 70, left: 16, color: '#e0e0e0',
      background: 'rgba(0,0,0,0.7)', padding: '10px 16px', borderRadius: 8,
      fontSize: 13, maxWidth: 280, fontFamily: 'Segoe UI, system-ui, sans-serif',
      pointerEvents: 'none',
    }}>
      <b>{tile.terrain.toUpperCase()}</b> ({tile.x}, {tile.z})
      {tile.resource && <span> | {tile.resource}</span>}
      {tile.owner >= 0 && <span> | Player {tile.owner + 1}</span>}
      {city && <div>City Lv{city.level} (Pop: {city.population}/{city.maxPopulation}){city.isCapital ? ' [Capital]' : ''}{city.walls ? ' [Walls]' : ''}</div>}
      {tileUnits.map(u => (
        <div key={u.id}>{u.type} (HP: {u.hp}/{u.maxHp}){u.veteran ? ' [Veteran]' : ''}</div>
      ))}
    </div>
  );
}

function UnitPanel() {
  const selectedUnit = useGameStore(s => s.selectedUnit);
  const currentPlayer = useGameStore(s => s.currentPlayer);

  if (!selectedUnit) return null;
  const stats = UNIT_STATS[selectedUnit.type];
  const isOwn = selectedUnit.owner === currentPlayer;
  const hpPct = (selectedUnit.hp / selectedUnit.maxHp) * 100;
  const pColor = colorToCSS(PLAYER_COLORS[selectedUnit.owner]);

  return (
    <div style={{
      position: 'absolute', bottom: 70, right: 16, background: 'rgba(0,0,0,0.8)',
      color: '#e0e0e0', padding: '12px 16px', borderRadius: 8, minWidth: 200,
      fontSize: 13, fontFamily: 'Segoe UI, system-ui, sans-serif',
    }}>
      <div style={{ fontSize: 15, fontWeight: 700, textTransform: 'capitalize', color: pColor, marginBottom: 4 }}>
        {selectedUnit.type} (P{selectedUnit.owner + 1})
      </div>
      <div style={{ width: '100%', height: 6, background: '#333', borderRadius: 3, margin: '6px 0' }}>
        <div style={{
          height: '100%', borderRadius: 3, width: `${hpPct}%`,
          background: hpPct > 50 ? '#44ff44' : hpPct > 25 ? '#ffaa00' : '#ff4444',
          transition: 'width 0.3s',
        }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>HP</span><span>{selectedUnit.hp}/{selectedUnit.maxHp}</span></div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>ATK</span><span>{stats.attack}</span></div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>DEF</span><span>{stats.defence}</span></div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Move</span><span>{stats.movement}</span></div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Range</span><span>{stats.range}</span></div>
      {isOwn && (
        <div style={{ fontSize: 11, marginTop: 6, opacity: 0.6 }}>
          {selectedUnit.moved ? 'Moved' : 'Ready to move'}
          {' · '}
          {selectedUnit.attacked ? 'Attacked' : 'Can attack'}
        </div>
      )}
    </div>
  );
}

function GameLog() {
  const log = useGameStore(s => s.log);
  return (
    <div style={{
      position: 'absolute', top: 60, left: 16, color: '#aaa', fontSize: 11,
      maxWidth: 280, maxHeight: 160, overflowY: 'auto', pointerEvents: 'none',
      fontFamily: 'Segoe UI, system-ui, sans-serif',
    }}>
      {log.slice(-8).map((l, i) => (
        <div key={i} style={{ marginBottom: 2, opacity: 0.7 }}>{l}</div>
      ))}
    </div>
  );
}

function TrainMenu() {
  const openMenu = useGameStore(s => s.openMenu);
  const actions = useGameStore(s => s.actions);
  const gameState = useGameStore(s => s.gameState);
  const trainUnit = useGameStore(s => s.trainUnit);

  if (openMenu !== 'train') return null;

  const trainable = actions.getTrainableUnits(gameState.currentPlayer);

  return (
    <div style={{
      position: 'absolute', bottom: 66, left: '50%', transform: 'translateX(-50%)',
      background: 'rgba(15,15,30,0.95)', border: '1px solid rgba(255,255,255,0.15)',
      borderRadius: 8, padding: '6px 0', minWidth: 220, maxHeight: 320, overflowY: 'auto', zIndex: 100,
      fontFamily: 'Segoe UI, system-ui, sans-serif',
    }}>
      {trainable.map((t) => (
        <div
          key={t.type}
          style={{
            padding: '8px 16px', cursor: t.canAfford ? 'pointer' : 'not-allowed',
            fontSize: 13, color: '#e0e0e0', display: 'flex', justifyContent: 'space-between',
            opacity: t.canAfford ? 1 : 0.35, textTransform: 'capitalize',
          }}
          onMouseOver={(e) => t.canAfford && (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
          onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
          onClick={() => t.canAfford && trainUnit(t.type)}
        >
          <span>{t.type}</span>
          <span style={{ color: '#ffd700', fontWeight: 600, fontSize: 12 }}>{t.cost} stars</span>
        </div>
      ))}
    </div>
  );
}

function TechMenu() {
  const openMenu = useGameStore(s => s.openMenu);
  const actions = useGameStore(s => s.actions);
  const gameState = useGameStore(s => s.gameState);
  const researchTech = useGameStore(s => s.researchTech);

  if (openMenu !== 'tech') return null;

  const techs = actions.getAvailableTechs(gameState.currentPlayer);

  return (
    <div style={{
      position: 'absolute', bottom: 66, left: '50%', transform: 'translateX(-50%)',
      background: 'rgba(15,15,30,0.95)', border: '1px solid rgba(255,255,255,0.15)',
      borderRadius: 8, padding: '6px 0', minWidth: 300, maxHeight: 360, overflowY: 'auto', zIndex: 100,
      fontFamily: 'Segoe UI, system-ui, sans-serif',
    }}>
      {techs.length === 0 && (
        <div style={{ padding: '8px 16px', color: '#888', fontSize: 13 }}>All researched!</div>
      )}
      {techs.map((t) => (
        <div
          key={t.key}
          style={{
            padding: '8px 16px', cursor: t.canAfford ? 'pointer' : 'not-allowed',
            fontSize: 13, color: '#e0e0e0', display: 'flex', justifyContent: 'space-between',
            opacity: t.canAfford ? 1 : 0.35,
          }}
          onMouseOver={(e) => t.canAfford && (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
          onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
          onClick={() => t.canAfford && researchTech(t.key)}
        >
          <span>{t.name} <small style={{ opacity: 0.5 }}>{t.description}</small></span>
          <span style={{ color: '#ffd700', fontWeight: 600, fontSize: 12, marginLeft: 12, whiteSpace: 'nowrap' }}>{t.cost} stars</span>
        </div>
      ))}
    </div>
  );
}

function ActionBar() {
  const gameState = useGameStore(s => s.gameState);
  const currentPlayer = useGameStore(s => s.currentPlayer);
  const cities = useGameStore(s => s.cities);
  const units = useGameStore(s => s.units);
  const selectedTile = useGameStore(s => s.selectedTile);
  const openMenu = useGameStore(s => s.openMenu);
  const setOpenMenu = useGameStore(s => s.setOpenMenu);
  const endTurn = useGameStore(s => s.endTurn);
  const harvestResource = useGameStore(s => s.harvestResource);

  const canTrain = cities.some(c => {
    if (c.owner !== currentPlayer) return false;
    return !units.some(u => u.x === c.x && u.z === c.z && u.hp > 0);
  });

  let canHarvest = false;
  if (selectedTile) {
    const tile = gameState.getTile(selectedTile.x, selectedTile.z);
    canHarvest = tile && tile.resource && tile.owner === currentPlayer;
  }

  const btnStyle = (active, disabled) => ({
    padding: '8px 16px', border: '1px solid rgba(255,255,255,0.2)',
    background: active ? 'rgba(100,150,255,0.3)' : 'rgba(255,255,255,0.08)',
    borderColor: active ? 'rgba(100,150,255,0.6)' : 'rgba(255,255,255,0.2)',
    color: '#e0e0e0', borderRadius: 6, cursor: disabled ? 'not-allowed' : 'pointer',
    fontSize: 13, fontWeight: 500, opacity: disabled ? 0.3 : 1,
    transition: 'all 0.15s',
  });

  const endBtnStyle = {
    padding: '8px 16px', border: '1px solid rgba(100,200,100,0.5)',
    background: 'rgba(100,200,100,0.3)', color: '#e0e0e0',
    borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500,
    transition: 'all 0.15s',
  };

  return (
    <div style={{
      position: 'absolute', bottom: 0, left: 0, right: 0, height: 58,
      background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', gap: 8, padding: '0 16px',
      borderTop: '1px solid rgba(255,255,255,0.1)', fontFamily: 'Segoe UI, system-ui, sans-serif',
    }}>
      <button
        style={btnStyle(openMenu === 'train', !canTrain)}
        disabled={!canTrain}
        onClick={() => canTrain && setOpenMenu('train')}
      >
        Train Unit
      </button>
      <button
        style={btnStyle(openMenu === 'tech', false)}
        onClick={() => setOpenMenu('tech')}
      >
        Research
      </button>
      <button
        style={btnStyle(false, !canHarvest)}
        disabled={!canHarvest}
        onClick={() => canHarvest && harvestResource()}
      >
        Harvest
      </button>
      <button style={endBtnStyle} onClick={endTurn}>
        End Turn
      </button>
    </div>
  );
}

function TurnOverlay() {
  const turnFlash = useGameStore(s => s.turnFlash);
  if (turnFlash === null) return null;

  return (
    <div style={{
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.7)', display: 'flex',
      justifyContent: 'center', alignItems: 'center',
      fontSize: 28, fontWeight: 700,
      color: colorToCSS(PLAYER_COLORS[turnFlash]),
      zIndex: 200, pointerEvents: 'none',
      fontFamily: 'Segoe UI, system-ui, sans-serif',
    }}>
      Player {turnFlash + 1}'s Turn
    </div>
  );
}

function GameOverOverlay() {
  const gameOver = useGameStore(s => s.gameOver);
  const winner = useGameStore(s => s.winner);
  if (!gameOver) return null;

  return (
    <div style={{
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.85)', display: 'flex',
      justifyContent: 'center', alignItems: 'center', flexDirection: 'column',
      zIndex: 300, fontFamily: 'Segoe UI, system-ui, sans-serif',
    }}>
      <h2 style={{ fontSize: 36, color: '#ffd700', marginBottom: 12 }}>
        Player {winner + 1} Wins!
      </h2>
      <p style={{ fontSize: 18, color: '#ccc' }}>Press F5 to play again</p>
    </div>
  );
}

export default function HUD() {
  return (
    <>
      {/* Branding */}
      <div style={{
        position: 'absolute', top: 12, left: 16, color: '#e0e0e0', pointerEvents: 'none',
        fontFamily: 'Segoe UI, system-ui, sans-serif',
      }}>
        <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: 1 }}>MOLTARENA</div>
        <div style={{ fontSize: 11, opacity: 0.5 }}>Polytopia Engine v0.3</div>
      </div>

      <PlayerBanner />
      <TileInfoPanel />
      <UnitPanel />
      <GameLog />
      <ActionBar />
      <TrainMenu />
      <TechMenu />
      <TurnOverlay />
      <GameOverOverlay />
    </>
  );
}
