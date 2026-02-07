import { useSpectatorStore } from '../store/spectatorStore.js';
import { PLAYER_COLORS } from '../core/constants.js';

const FONT = "'Trebuchet MS', 'Avenir Next', 'Gill Sans', sans-serif";
const LABEL_FONT = "'Trebuchet MS', 'Gill Sans', sans-serif";

const playerColorHex = (idx) => {
  const c = PLAYER_COLORS[idx] || 0xffffff;
  return '#' + c.toString(16).padStart(6, '0');
};

export default function SpectatorHUD() {
  const turn = useSpectatorStore(s => s.turn);
  const currentPlayer = useSpectatorStore(s => s.currentPlayer);
  const units = useSpectatorStore(s => s.units);
  const cities = useSpectatorStore(s => s.cities);
  const players = useSpectatorStore(s => s.players);
  const gameOver = useSpectatorStore(s => s.gameOver);
  const winner = useSpectatorStore(s => s.winner);
  const loading = useSpectatorStore(s => s.loading);
  const error = useSpectatorStore(s => s.error);
  const connected = useSpectatorStore(s => s.connected);

  if (loading && !connected) {
    return (
      <div style={{
        position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        pointerEvents: 'none', fontFamily: FONT,
      }}>
        <div style={{ color: '#fff', fontSize: 14, opacity: 0.5 }}>
          {error ? `Error: ${error}` : 'Connecting to match...'}
        </div>
      </div>
    );
  }

  const p0Units = units.filter(u => u.owner === 0 && u.hp > 0).length;
  const p1Units = units.filter(u => u.owner === 1 && u.hp > 0).length;
  const p0Cities = cities.filter(c => c.owner === 0).length;
  const p1Cities = cities.filter(c => c.owner === 1).length;
  const p0Score = p0Cities * 100 + p0Units * 10 + (players[0]?.stars || 0);
  const p1Score = p1Cities * 100 + p1Units * 10 + (players[1]?.stars || 0);

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', fontFamily: FONT, zIndex: 10 }}>
      <div style={{
        position: 'absolute', top: 18, left: '50%', transform: 'translateX(-50%)',
        display: 'flex', alignItems: 'flex-start', gap: 34,
        textShadow: '0 2px 8px rgba(0,0,0,0.75)',
      }}>
        <div style={{ minWidth: 132, textAlign: 'center' }}>
          <div style={{ color: '#d2d2d2', fontFamily: LABEL_FONT, fontSize: 16, fontStyle: 'italic' }}>P1 Score</div>
          <div style={{ color: playerColorHex(0), fontSize: 46, lineHeight: 1, fontWeight: 600 }}>{p0Score}</div>
        </div>

        <div style={{ minWidth: 140, textAlign: 'center' }}>
          <div style={{ color: '#d2d2d2', fontFamily: LABEL_FONT, fontSize: 16, fontStyle: 'italic' }}>Turn</div>
          <div style={{ color: '#ffffff', fontSize: 46, lineHeight: 1, fontWeight: 600 }}>{turn}</div>
        </div>

        <div style={{ minWidth: 132, textAlign: 'center' }}>
          <div style={{ color: '#d2d2d2', fontFamily: LABEL_FONT, fontSize: 16, fontStyle: 'italic' }}>P2 Score</div>
          <div style={{ color: playerColorHex(1), fontSize: 46, lineHeight: 1, fontWeight: 600 }}>{p1Score}</div>
        </div>
      </div>

      <div style={{
        position: 'absolute',
        top: 18,
        right: 18,
        padding: '8px 14px',
        borderRadius: 999,
        background: 'rgba(0,0,0,0.58)',
        border: '1px solid rgba(255,255,255,0.2)',
        color: gameOver ? '#bdbdbd' : connected ? '#67d18a' : '#ff8f8f',
        fontSize: 13,
        letterSpacing: 0.5,
        textTransform: 'uppercase',
      }}>
        {gameOver ? 'Finished' : connected ? 'Live' : 'Reconnecting'}
      </div>

      <div style={{
        position: 'absolute', bottom: 24, left: 20,
        background: 'rgba(0,0,0,0.6)',
        border: `2px solid ${currentPlayer === 0 && !gameOver ? playerColorHex(0) : 'rgba(255,255,255,0.35)'}`,
        borderRadius: 18,
        padding: '12px 16px', minWidth: 206,
        boxShadow: '0 12px 26px rgba(0,0,0,0.35)',
      }}>
        <div style={{ fontSize: 14, color: playerColorHex(0), fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.8 }}>
          Player 1 {currentPlayer === 0 && !gameOver ? '(Active)' : ''}
        </div>
        <div style={{ fontSize: 12, color: '#d8d8d8' }}>
          Cities: {p0Cities} | Units: {p0Units}
        </div>
        {players[0] && (
          <div style={{ fontSize: 12, color: '#FFC700', marginTop: 2 }}>
            Stars: {players[0].stars} (+{players[0].starsPerTurn}/turn)
          </div>
        )}
      </div>

      <div style={{
        position: 'absolute', bottom: 24, right: 20,
        background: 'rgba(0,0,0,0.6)',
        border: `2px solid ${currentPlayer === 1 && !gameOver ? playerColorHex(1) : 'rgba(255,255,255,0.35)'}`,
        borderRadius: 18,
        padding: '12px 16px', minWidth: 206,
        boxShadow: '0 12px 26px rgba(0,0,0,0.35)',
      }}>
        <div style={{ fontSize: 14, color: playerColorHex(1), fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.8 }}>
          Player 2 {currentPlayer === 1 && !gameOver ? '(Active)' : ''}
        </div>
        <div style={{ fontSize: 12, color: '#d8d8d8' }}>
          Cities: {p1Cities} | Units: {p1Units}
        </div>
        {players[1] && (
          <div style={{ fontSize: 12, color: '#FFC700', marginTop: 2 }}>
            Stars: {players[1].stars} (+{players[1].starsPerTurn}/turn)
          </div>
        )}
      </div>

      {gameOver && winner >= 0 ? (
        <div style={{
          position: 'absolute',
          left: '50%',
          bottom: 28,
          transform: 'translateX(-50%)',
          fontSize: 26,
          fontWeight: 700,
          color: playerColorHex(winner),
          textShadow: '0 2px 14px rgba(0,0,0,0.8)',
        }}>
          Player {winner + 1} Wins
        </div>
      ) : null}
    </div>
  );
}
