import { useState, useRef, useCallback } from 'react';
import { useGameStore } from '../store/gameStore.js';
import { PLAYER_COLORS, UNIT_STATS, TECHS } from '../core/constants.js';

const FONT = "'Trebuchet MS', 'Avenir Next', 'Gill Sans', sans-serif";
const LABEL_FONT = "'Trebuchet MS', 'Gill Sans', sans-serif";

function colorToCSS(hex) {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

function ordinal(n) {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  if (n % 10 === 1) return `${n}st`;
  if (n % 10 === 2) return `${n}nd`;
  if (n % 10 === 3) return `${n}rd`;
  return `${n}th`;
}

/* ─── Top Center Bar (Score / Stars / Turn) — 2x size ─── */
function TopBar() {
  const currentPlayer = useGameStore(s => s.currentPlayer);
  const players = useGameStore(s => s.players);
  const turn = useGameStore(s => s.turn);
  const gameState = useGameStore(s => s.gameState);
  const score = useGameStore(s => s.score);

  const p = players[currentPlayer];
  const pColor = colorToCSS(PLAYER_COLORS[currentPlayer]);

  return (
    <div style={{
      position: 'absolute', top: 18, left: '50%', transform: 'translateX(-50%)',
      display: 'flex', alignItems: 'flex-start', gap: 34,
      fontFamily: FONT, pointerEvents: 'none', zIndex: 50,
      textShadow: '0 2px 8px rgba(0,0,0,0.75)',
    }}>
      <div style={{ minWidth: 132, textAlign: 'center' }}>
        <div style={{
          color: '#d2d2d2',
          fontFamily: LABEL_FONT,
          fontSize: 17,
          fontStyle: 'italic',
          letterSpacing: 0.5,
        }}>
          Score
        </div>
        <div style={{ color: '#ffffff', fontSize: 56, lineHeight: 1, fontWeight: 500 }}>{score}</div>
      </div>

      <div style={{ minWidth: 160, textAlign: 'center' }}>
        <div style={{
          color: '#d2d2d2',
          fontFamily: LABEL_FONT,
          fontSize: 17,
          fontStyle: 'italic',
          letterSpacing: 0.5,
        }}>
          Stars (+{p?.starsPerTurn})
        </div>
        <div style={{ color: '#ffffff', fontSize: 56, lineHeight: 1, fontWeight: 500 }}>
          <span style={{ color: '#ffd84b', fontSize: 40, marginRight: 8 }}>&#9733;</span>
          {p?.stars}
        </div>
      </div>

      <div style={{ minWidth: 132, textAlign: 'center' }}>
        <div style={{
          color: '#d2d2d2',
          fontFamily: LABEL_FONT,
          fontSize: 17,
          fontStyle: 'italic',
          letterSpacing: 0.5,
        }}>
          Turn
        </div>
        <div style={{ color: pColor, fontSize: 56, lineHeight: 1, fontWeight: 500 }}>{turn}/{gameState.maxTurns}</div>
      </div>
    </div>
  );
}

/* ─── Player indicator (top-left) ─── */
function PlayerBadge() {
  const currentPlayer = useGameStore(s => s.currentPlayer);
  const pColor = colorToCSS(PLAYER_COLORS[currentPlayer]);
  return (
    <div style={{
      position: 'absolute', top: 18, left: 20, display: 'flex', alignItems: 'center', gap: 10,
      fontFamily: FONT, pointerEvents: 'none',
    }}>
      <div style={{
        width: 36, height: 36, borderRadius: '50%', background: pColor,
        border: '2px solid rgba(255,255,255,0.4)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 14, fontWeight: 700, color: '#fff',
        boxShadow: '0 0 0 3px rgba(0,0,0,0.5)',
      }}>
        P{currentPlayer + 1}
      </div>
    </div>
  );
}

/* ─── Tile info (bottom-left) ─── */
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
      position: 'absolute', bottom: 170, left: 16, color: '#e0e0e0',
      background: 'rgba(0,0,0,0.75)', padding: '12px 18px', borderRadius: 12,
      fontSize: 14, maxWidth: 300, fontFamily: FONT, pointerEvents: 'none',
      border: '1px solid rgba(255,255,255,0.1)',
    }}>
      <b style={{ textTransform: 'uppercase', letterSpacing: 1, fontSize: 15 }}>{tile.terrain}</b>
      <span style={{ opacity: 0.5 }}> ({tile.x}, {tile.z})</span>
      {tile.resource && <span style={{ color: '#ffd700' }}> | {tile.resource}</span>}
      {tile.owner >= 0 && <span> | P{tile.owner + 1}</span>}
      {city && <div style={{ marginTop: 4 }}>City Lv{city.level} (Pop: {city.population}/{city.maxPopulation}){city.isCapital ? ' [Capital]' : ''}{city.walls ? ' [Walls]' : ''}</div>}
      {tileUnits.map(u => (
        <div key={u.id} style={{ marginTop: 2 }}>{u.type} (HP: {u.hp}/{u.maxHp}){u.veteran ? ' [Vet]' : ''}</div>
      ))}
    </div>
  );
}

/* ─── Unit panel (bottom-right) ─── */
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
      position: 'absolute', bottom: 170, right: 16, background: 'rgba(0,0,0,0.8)',
      color: '#e0e0e0', padding: '14px 20px', borderRadius: 12, minWidth: 220,
      fontSize: 15, fontFamily: FONT, border: '1px solid rgba(255,255,255,0.1)',
    }}>
      <div style={{ fontSize: 18, fontWeight: 700, textTransform: 'capitalize', color: pColor, marginBottom: 6 }}>
        {selectedUnit.type} (P{selectedUnit.owner + 1})
      </div>
      <div style={{ width: '100%', height: 8, background: '#222', borderRadius: 4, margin: '8px 0' }}>
        <div style={{
          height: '100%', borderRadius: 4, width: `${hpPct}%`,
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
        <div style={{ fontSize: 12, marginTop: 8, opacity: 0.5 }}>
          {selectedUnit.moved ? 'Moved' : 'Ready'}{' · '}{selectedUnit.attacked ? 'Attacked' : 'Can attack'}
        </div>
      )}
    </div>
  );
}

/* ─── Game log ─── */
function GameLog() {
  const log = useGameStore(s => s.log);
  return (
    <div style={{
      position: 'absolute', top: 60, left: 20, color: '#888', fontSize: 13,
      maxWidth: 280, maxHeight: 160, overflowY: 'auto', pointerEvents: 'none',
      fontFamily: FONT,
    }}>
      {log.slice(-6).map((l, i) => (
        <div key={i} style={{ marginBottom: 3, opacity: 0.6 }}>{l}</div>
      ))}
    </div>
  );
}

/* ─── Train menu popup ─── */
function TrainMenu() {
  const openMenu = useGameStore(s => s.openMenu);
  const actions = useGameStore(s => s.actions);
  const gameState = useGameStore(s => s.gameState);
  const trainUnit = useGameStore(s => s.trainUnit);

  if (openMenu !== 'train') return null;
  const trainable = actions.getTrainableUnits(gameState.currentPlayer);

  return (
    <div style={{
      position: 'absolute', bottom: 165, left: '50%', transform: 'translateX(-50%)',
      background: 'rgba(10,10,25,0.95)', border: '1px solid rgba(255,255,255,0.15)',
      borderRadius: 12, padding: '8px 0', minWidth: 260, maxHeight: 340, overflowY: 'auto', zIndex: 100,
      fontFamily: FONT,
    }}>
      {trainable.map((t) => (
        <div
          key={t.type}
          style={{
            padding: '10px 20px', cursor: t.canAfford ? 'pointer' : 'not-allowed',
            fontSize: 15, color: '#e0e0e0', display: 'flex', justifyContent: 'space-between',
            opacity: t.canAfford ? 1 : 0.35, textTransform: 'capitalize',
          }}
          onMouseOver={(e) => t.canAfford && (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
          onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
          onClick={() => t.canAfford && trainUnit(t.type)}
        >
          <span>{t.type}</span>
          <span style={{ color: '#ffd700', fontWeight: 600, fontSize: 14 }}>{t.cost}&#9733;</span>
        </div>
      ))}
    </div>
  );
}

/* ─── Visual Tech Tree Modal — Radial Circular Green Nodes ─── */

// Radial layout - centered, spreading outward like Polytopia
const TECH_TREE_LAYOUT = {
  // Center ring (Tier 1) — arranged in a hexagonal ring
  climbing:     { angle: 225, dist: 1 },    // down-left a bit (was 210)
  fishing:      { angle: 280, dist: 1 },    // up-right (was 250)
  hunting:      { angle: 150, dist: 1 },
  organization: { angle: 330, dist: 1 },
  riding:       { angle: 30, dist: 1 },
  archery:      { angle: 70, dist: 1.25 },  // down-right
  // Middle ring (Tier 2)
  shields:      { angle: 230, dist: 2 },
  mining:       { angle: 170, dist: 2 },
  roads:        { angle: 10, dist: 2 },
  // Outer ring (Tier 3)
  smithing:     { angle: 200, dist: 3 },
  mathematics:  { angle: 350, dist: 3 },
  // Outermost ring (Tier 4)
  chivalry:     { angle: 50, dist: 3.5 },
  navigation:   { angle: 110, dist: 4.5 },  // down (positive sin = downward in screen coords)
  construction: { angle: 320, dist: 3.5 },
};

const TECH_CONNECTIONS = [
  ['climbing', 'shields'],
  ['fishing', 'shields'],
  ['hunting', 'mining'],
  ['organization', 'mining'],
  ['riding', 'roads'],
  ['archery', 'roads'],
  ['shields', 'smithing'],
  ['mining', 'smithing'],
  ['mining', 'mathematics'],
  ['roads', 'mathematics'],
  ['smithing', 'chivalry'],
  ['riding', 'chivalry'],
  ['fishing', 'navigation'],
  ['smithing', 'navigation'],
  ['mathematics', 'construction'],
];

function TechTreeModal() {
  const techTreeOpen = useGameStore(s => s.techTreeOpen);
  const toggleTechTree = useGameStore(s => s.toggleTechTree);
  const actions = useGameStore(s => s.actions);
  const gameState = useGameStore(s => s.gameState);
  const researchTech = useGameStore(s => s.researchTech);
  const players = useGameStore(s => s.players);
  const currentPlayer = useGameStore(s => s.currentPlayer);
  const score = useGameStore(s => s.score);
  const turn = useGameStore(s => s.turn);

  // Drag-pan + zoom state
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const dragRef = useRef({ dragging: false, startX: 0, startY: 0, startPanX: 0, startPanY: 0 });
  const panLimit = 600;

  const handleMouseDown = useCallback((e) => {
    dragRef.current = { dragging: true, startX: e.clientX, startY: e.clientY, startPanX: pan.x, startPanY: pan.y };
  }, [pan]);

  const handleMouseMove = useCallback((e) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const newX = Math.max(-panLimit, Math.min(panLimit, dragRef.current.startPanX + dx));
    const newY = Math.max(-panLimit, Math.min(panLimit, dragRef.current.startPanY + dy));
    setPan({ x: newX, y: newY });
  }, []);

  const handleMouseUp = useCallback(() => {
    dragRef.current.dragging = false;
  }, []);

  const handleWheel = useCallback((e) => {
    e.preventDefault();
    setZoom(z => Math.max(0.5, Math.min(2, z - e.deltaY * 0.001)));
  }, []);

  if (!techTreeOpen) return null;

  const playerTechs = players[currentPlayer]?.technologies || [];
  const availableTechs = actions.getAvailableTechs(gameState.currentPlayer);
  const availableKeys = new Set(availableTechs.map(t => t.key));
  const p = players[currentPlayer];

  const centerX = 480;
  const centerY = 400;
  const ringSpacing = 130;
  const nodeR = 48;

  const getNodePos = (key) => {
    const layout = TECH_TREE_LAYOUT[key];
    if (!layout) return { x: centerX, y: centerY };
    const rad = (layout.angle * Math.PI) / 180;
    return {
      x: centerX + Math.cos(rad) * layout.dist * ringSpacing,
      y: centerY + Math.sin(rad) * layout.dist * ringSpacing,
    };
  };

  const handleResearch = (key) => {
    const tech = availableTechs.find(t => t.key === key);
    if (tech && tech.canAfford) {
      researchTech(key);
    }
  };

  const svgW = 960;
  const svgH = 1100;

  return (
    <div
      style={{
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        background: '#050510', zIndex: 250,
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        fontFamily: FONT, overflow: 'hidden', cursor: dragRef.current.dragging ? 'grabbing' : 'default',
      }}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
    >
      {/* Starfield background */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        {Array.from({ length: 120 }, (_, i) => (
          <div key={i} style={{
            position: 'absolute',
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            width: Math.random() < 0.3 ? 2 : 1,
            height: Math.random() < 0.3 ? 2 : 1,
            background: '#fff',
            borderRadius: '50%',
            opacity: 0.3 + Math.random() * 0.5,
          }} />
        ))}
      </div>

      {/* Back button */}
      <div
        onClick={toggleTechTree}
        style={{
          position: 'absolute', top: 20, left: 24,
          width: 48, height: 48, borderRadius: '50%',
          background: 'rgba(255,255,255,0.15)', border: '2px solid rgba(255,255,255,0.3)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', fontSize: 24, color: '#fff', zIndex: 10,
        }}
      >
        &#8249;
      </div>

      {/* Top stats bar */}
      <div style={{
        marginTop: 18, display: 'flex', gap: 40, alignItems: 'baseline',
        color: '#ccc', fontSize: 16, zIndex: 5,
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 14, opacity: 0.6 }}>Score</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#fff' }}>{score}</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 14, opacity: 0.6 }}>Stars (+{p?.starsPerTurn})</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#ffd700', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 22 }}>&#9733;</span>{p?.stars}
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 14, opacity: 0.6 }}>Turn</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#fff' }}>{turn}</div>
        </div>
      </div>

      {/* Tech Tree — draggable + zoomable area */}
      <div
        style={{
          position: 'relative', width: svgW, height: svgH, marginTop: 10,
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center top',
          cursor: dragRef.current.dragging ? 'grabbing' : 'grab',
          transition: dragRef.current.dragging ? 'none' : 'transform 0.1s ease-out',
        }}
        onMouseDown={handleMouseDown}
      >
        <svg width={svgW} height={svgH} style={{ position: 'absolute', top: 0, left: 0 }}>
          {/* Connection lines — Polytopia style: green=researched, red=available path, gray=locked */}
          {TECH_CONNECTIONS.map(([from, to], i) => {
            const a = getNodePos(from);
            const b = getNodePos(to);
            const bothResearched = playerTechs.includes(from) && playerTechs.includes(to);
            const fromResearched = playerTechs.includes(from);
            const toResearched = playerTechs.includes(to);
            const oneResearched = fromResearched || toResearched;

            let stroke, strokeW;
            if (bothResearched) {
              stroke = '#33bb66'; strokeW = 3;
            } else if (oneResearched) {
              stroke = '#cc4444'; strokeW = 3;
            } else {
              stroke = 'rgba(255,255,255,0.15)'; strokeW = 2;
            }
            return (
              <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                stroke={stroke} strokeWidth={strokeW} />
            );
          })}
        </svg>

        {/* Center city icon */}
        <div style={{
          position: 'absolute',
          left: centerX - 30, top: centerY - 30,
          width: 60, height: 60, borderRadius: '50%',
          background: 'linear-gradient(135deg, #6b4f2a 0%, #8b6c3a 100%)',
          border: '3px solid #c9a84c',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 28, zIndex: 2,
        }}>
          &#127984;
        </div>

        {/* Tech nodes */}
        {Object.entries(TECHS).map(([key, tech]) => {
          const pos = getNodePos(key);
          const researched = playerTechs.includes(key);
          const available = availableKeys.has(key);
          const canAfford = availableTechs.find(t => t.key === key)?.canAfford;

          let bg, borderColor, textColor, opac, shadow;
          if (researched) {
            bg = 'radial-gradient(circle at 30% 25%, #7aff9a 0%, #3cc85c 40%, #1a8a38 100%)';
            borderColor = '#5eff80';
            textColor = '#fff';
            opac = 1;
            shadow = '0 0 20px rgba(60,220,100,0.5), inset 0 -4px 12px rgba(0,0,0,0.3), inset 0 2px 6px rgba(255,255,255,0.25)';
          } else if (available && canAfford) {
            bg = 'radial-gradient(circle at 30% 25%, #8cc8ff 0%, #4a90e2 40%, #2260b0 100%)';
            borderColor = '#cc4444';
            textColor = '#fff';
            opac = 1;
            shadow = '0 0 18px rgba(70,140,255,0.4), inset 0 -4px 12px rgba(0,0,0,0.3), inset 0 2px 6px rgba(255,255,255,0.2)';
          } else if (available) {
            bg = 'radial-gradient(circle at 30% 25%, #666 0%, #444 40%, #2a2a2a 100%)';
            borderColor = '#cc4444';
            textColor = '#bbb';
            opac = 0.8;
            shadow = 'inset 0 -4px 10px rgba(0,0,0,0.4), inset 0 2px 6px rgba(255,255,255,0.08)';
          } else {
            bg = 'none';
            borderColor = '#555';
            textColor = '#777';
            opac = 0.7;
            shadow = 'none';
          }

          return (
            <div
              key={key}
              onClick={(e) => {
                e.stopPropagation();
                if (available && canAfford) handleResearch(key);
              }}
              style={{
                position: 'absolute',
                left: pos.x - nodeR, top: pos.y - nodeR,
                width: nodeR * 2, height: nodeR * 2,
                borderRadius: '50%',
                background: bg,
                border: `3px solid ${borderColor}`,
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                cursor: available && canAfford ? 'pointer' : 'default',
                opacity: opac, transition: 'all 0.25s ease',
                color: textColor, zIndex: 3,
                boxShadow: shadow,
              }}
              onMouseOver={(e) => {
                if (available && canAfford) {
                  e.currentTarget.style.transform = 'scale(1.15)';
                  e.currentTarget.style.boxShadow = '0 0 30px rgba(80,160,255,0.6), inset 0 -4px 12px rgba(0,0,0,0.3), inset 0 2px 6px rgba(255,255,255,0.3)';
                }
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.boxShadow = shadow;
              }}
            >
              {(researched || (available && canAfford)) && (
                <div style={{
                  position: 'absolute', top: 4, left: '18%', right: '18%', height: '35%',
                  borderRadius: '50%',
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.25) 0%, rgba(255,255,255,0) 100%)',
                  pointerEvents: 'none',
                }} />
              )}
              <div style={{ fontSize: 12, fontWeight: 700, textAlign: 'center', lineHeight: 1.15, zIndex: 1 }}>
                {tech.name}
              </div>
              {!researched && (
                <div style={{ fontSize: 11, color: '#ffd700', marginTop: 3, fontWeight: 600, zIndex: 1 }}>
                  {tech.cost}&#9733;
                </div>
              )}
              {researched && (
                <div style={{ fontSize: 14, color: '#fff', marginTop: 2, zIndex: 1 }}>&#10003;</div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer hint */}
      <div style={{ color: '#555', fontSize: 13, position: 'absolute', bottom: 16, left: 0, right: 0, textAlign: 'center', zIndex: 5 }}>
        Tech costs increase for each city in your empire.
      </div>
    </div>
  );
}

/* ─── Settings Menu ─── */
function SettingsMenu() {
  const openMenu = useGameStore(s => s.openMenu);
  const setOpenMenu = useGameStore(s => s.setOpenMenu);
  const newGame = useGameStore(s => s.newGame);

  if (openMenu !== 'settings') return null;

  const items = [
    { label: 'New Game', action: () => { newGame(); setOpenMenu(null); } },
    { label: 'Controls: Orbit = Drag, Zoom = Scroll', action: null },
    { label: 'Keyboard: T = Tech, E = End Turn', action: null },
  ];

  return (
    <div style={{
      position: 'absolute', bottom: 100, left: 16,
      background: 'rgba(10,10,25,0.95)', border: '1px solid rgba(255,255,255,0.15)',
      borderRadius: 12, padding: '8px 0', minWidth: 260, zIndex: 100,
      fontFamily: FONT,
    }}>
      {items.map((item, i) => (
        <div
          key={i}
          style={{
            padding: '12px 20px', cursor: item.action ? 'pointer' : 'default',
            fontSize: 15, color: '#e0e0e0',
            opacity: item.action ? 1 : 0.5,
          }}
          onMouseOver={(e) => item.action && (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
          onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
          onClick={() => item.action && item.action()}
        >
          {item.label}
        </div>
      ))}
    </div>
  );
}

/* ─── Game Stats Panel ─── */
function GameStatsPanel() {
  const openMenu = useGameStore(s => s.openMenu);
  const players = useGameStore(s => s.players);
  const cities = useGameStore(s => s.cities);
  const units = useGameStore(s => s.units);
  const gameState = useGameStore(s => s.gameState);

  if (openMenu !== 'stats') return null;

  return (
    <div style={{
      position: 'absolute', bottom: 100, left: '50%', transform: 'translateX(-50%)',
      background: 'rgba(10,10,25,0.95)', border: '1px solid rgba(255,255,255,0.15)',
      borderRadius: 12, padding: '16px 24px', minWidth: 320, zIndex: 100,
      fontFamily: FONT, color: '#e0e0e0',
    }}>
      <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 12, textAlign: 'center', letterSpacing: 1 }}>
        GAME STATS
      </div>
      {players.map((p, i) => {
        const pColor = colorToCSS(PLAYER_COLORS[i]);
        const pCities = cities.filter(c => c.owner === i);
        const pUnits = units.filter(u => u.owner === i && u.hp > 0);
        const pScore = gameState.computeScore(i);
        return (
          <div key={i} style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '8px 0', borderBottom: i < players.length - 1 ? '1px solid rgba(255,255,255,0.08)' : 'none',
          }}>
            <div style={{
              width: 28, height: 28, borderRadius: '50%', background: pColor,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0,
            }}>
              P{i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>Player {i + 1}</div>
              <div style={{ fontSize: 12, opacity: 0.6, marginTop: 2 }}>
                Score: {pScore} &middot; Cities: {pCities.length} &middot; Units: {pUnits.length} &middot; Stars: {p.stars}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Contextual Harvest Button ─── */
function HarvestButton() {
  const gameState = useGameStore(s => s.gameState);
  const currentPlayer = useGameStore(s => s.currentPlayer);
  const units = useGameStore(s => s.units);
  const selectedTile = useGameStore(s => s.selectedTile);
  const harvestResource = useGameStore(s => s.harvestResource);

  let canHarvest = false;
  let harvestTechNeeded = null;
  let resourceName = null;
  if (selectedTile) {
    const tile = gameState.getTile(selectedTile.x, selectedTile.z);
    const hasUnitOnTile = units.some(
      u => u.x === selectedTile.x && u.z === selectedTile.z && u.owner === currentPlayer && u.hp > 0
    );
    if (tile && tile.resource && (tile.owner === currentPlayer || hasUnitOnTile)) {
      resourceName = tile.resource;
      const techs = gameState.players[currentPlayer].technologies;
      const techMap = { animal: 'hunting', fish: 'fishing', mine: 'mining', crop: 'organization' };
      const required = techMap[tile.resource];
      if (!required || techs.includes(required)) {
        canHarvest = true;
      } else {
        harvestTechNeeded = required;
      }
    }
  }

  if (!resourceName) return null;

  return (
    <div
      onClick={() => canHarvest && harvestResource()}
      style={{
        position: 'absolute', bottom: 108, left: '50%', transform: 'translateX(-50%)',
        background: canHarvest ? 'rgba(80,180,80,0.9)' : 'rgba(60,60,60,0.9)',
        border: canHarvest ? '2px solid rgba(100,220,100,0.7)' : '2px solid rgba(255,255,255,0.15)',
        borderRadius: 24, padding: '8px 24px',
        cursor: canHarvest ? 'pointer' : 'not-allowed',
        color: '#fff', fontSize: 14, fontWeight: 600,
        fontFamily: FONT, zIndex: 60,
        display: 'flex', alignItems: 'center', gap: 8,
        transition: 'all 0.15s',
      }}
    >
      <span style={{ fontSize: 18 }}>&#127807;</span>
      {canHarvest ? `Harvest ${resourceName}` : `Need ${harvestTechNeeded}`}
    </div>
  );
}

/* ─── Bottom Action Bar — Polytopia style ─── */
function ActionBar() {
  const openMenu = useGameStore(s => s.openMenu);
  const setOpenMenu = useGameStore(s => s.setOpenMenu);
  const endTurn = useGameStore(s => s.endTurn);
  const toggleTechTree = useGameStore(s => s.toggleTechTree);
  const players = useGameStore(s => s.players);
  const gameState = useGameStore(s => s.gameState);
  const currentPlayer = useGameStore(s => s.currentPlayer);

  const standings = players
    .map((_, i) => ({ i, score: gameState.computeScore(i) }))
    .sort((a, b) => b.score - a.score);
  const rank = Math.max(1, standings.findIndex((s) => s.i === currentPlayer) + 1);

  const BarBtn = ({ icon, label, active, onClick, highlight = false, badge = null }) => (
    <div
      onClick={onClick}
      style={{
        width: highlight ? 114 : 98, height: highlight ? 114 : 98,
        borderRadius: '50%',
        background: highlight
          ? 'rgba(0,0,0,0.72)'
          : active ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.58)',
        border: highlight
          ? '5px solid rgba(255,255,255,0.96)'
          : '4px solid rgba(255,255,255,0.92)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer',
        color: '#f0f0f0', fontSize: highlight ? 56 : 42,
        boxShadow: active ? '0 0 24px rgba(255,255,255,0.2)' : '0 10px 20px rgba(0,0,0,0.35)',
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
        fontFamily: LABEL_FONT,
        position: 'relative',
      }}
      title={label}
      onMouseOver={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      <span style={{ lineHeight: 1 }}>{icon}</span>
      {badge ? (
        <div style={{
          position: 'absolute',
          top: -8,
          right: -4,
          fontSize: 20,
          fontWeight: 700,
          background: '#0b8ee8',
          color: '#ffffff',
          borderRadius: 8,
          padding: '0 9px 2px',
          border: '1px solid rgba(255,255,255,0.8)',
          boxShadow: '0 4px 10px rgba(0,0,0,0.45)',
        }}>
          {badge}
        </div>
      ) : null}
      <span style={{
        position: 'absolute',
        bottom: -42,
        fontSize: 17,
        fontFamily: LABEL_FONT,
        fontStyle: 'italic',
        color: '#e8e8e8',
        textShadow: '0 2px 8px rgba(0,0,0,0.85)',
        whiteSpace: 'nowrap',
      }}>
        {label}
      </span>
    </div>
  );

  return (
    <div style={{
      position: 'absolute', bottom: 22, left: 0, right: 0, height: 140,
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26,
      fontFamily: FONT, pointerEvents: 'none',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 30, pointerEvents: 'auto' }}>
        <BarBtn
          icon="☰"
          label="Settings"
          active={openMenu === 'settings'}
          onClick={() => setOpenMenu('settings')}
        />

        <BarBtn
          icon="◎"
          label="Game Stats"
          active={openMenu === 'stats'}
          onClick={() => setOpenMenu('stats')}
          badge={ordinal(rank)}
        />

        <BarBtn
          icon="✦"
          label="Tech Tree"
          onClick={toggleTechTree}
        />

        <BarBtn icon="✓" label="End Turn" onClick={endTurn} highlight />
      </div>
    </div>
  );
}

/* ─── Turn flash overlay ─── */
function TurnOverlay() {
  const turnFlash = useGameStore(s => s.turnFlash);
  if (turnFlash === null) return null;

  return (
    <div style={{
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.7)', display: 'flex',
      justifyContent: 'center', alignItems: 'center',
      fontSize: 36, fontWeight: 700,
      color: colorToCSS(PLAYER_COLORS[turnFlash]),
      zIndex: 200, pointerEvents: 'none', fontFamily: FONT,
    }}>
      Player {turnFlash + 1}'s Turn
    </div>
  );
}

/* ─── Game Over ─── */
function GameOverOverlay() {
  const gameOver = useGameStore(s => s.gameOver);
  const winner = useGameStore(s => s.winner);
  if (!gameOver) return null;

  return (
    <div style={{
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.88)', display: 'flex',
      justifyContent: 'center', alignItems: 'center', flexDirection: 'column',
      zIndex: 300, fontFamily: FONT,
    }}>
      <h2 style={{ fontSize: 44, color: '#ffd700', marginBottom: 16 }}>
        Player {winner + 1} Wins!
      </h2>
      <p style={{ fontSize: 20, color: '#ccc' }}>Press F5 to play again</p>
    </div>
  );
}

/* ─── Root HUD ─── */
export default function HUD() {
  return (
    <>
      <TopBar />
      <PlayerBadge />
      <TileInfoPanel />
      <UnitPanel />
      <GameLog />
      <ActionBar />
      <TrainMenu />
      <TechTreeModal />
      <TurnOverlay />
      <GameOverOverlay />
    </>
  );
}
