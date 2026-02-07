import { useSpectatorStore } from '../store/spectatorStore.js';
import { PLAYER_COLORS } from '../core/constants.js';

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
  const matchStatus = useSpectatorStore(s => s.matchStatus);
  const loading = useSpectatorStore(s => s.loading);
  const error = useSpectatorStore(s => s.error);
  const connected = useSpectatorStore(s => s.connected);

  if (loading && !connected) {
    return (
      <div style={{
        position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        pointerEvents: 'none', fontFamily: 'monospace',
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

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', fontFamily: 'monospace', zIndex: 10 }}>
      {/* Top bar */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16,
        padding: '10px 20px',
        background: 'linear-gradient(to bottom, rgba(0,0,0,0.8), transparent)',
      }}>
        {/* Status indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{
            width: 8, height: 8, borderRadius: '50%',
            background: gameOver ? '#888' : connected ? '#4ade80' : '#f87171',
            boxShadow: gameOver ? 'none' : connected ? '0 0 8px #4ade80' : '0 0 8px #f87171',
          }} />
          <span style={{ fontSize: 10, color: '#888', textTransform: 'uppercase', letterSpacing: 2 }}>
            {gameOver ? 'Finished' : connected ? 'Live' : 'Reconnecting'}
          </span>
        </div>

        <span style={{ fontSize: 12, color: '#fff', opacity: 0.6 }}>
          SPECTATING
        </span>

        <span style={{ fontSize: 12, color: '#FFC700' }}>
          Turn {turn}
        </span>

        {!gameOver && (
          <span style={{ fontSize: 12, color: playerColorHex(currentPlayer) }}>
            Player {currentPlayer + 1}'s turn
          </span>
        )}

        {gameOver && winner >= 0 && (
          <span style={{ fontSize: 14, color: playerColorHex(winner), fontWeight: 'bold' }}>
            Player {winner + 1} wins!
          </span>
        )}
      </div>

      {/* Player panels — bottom corners */}
      <div style={{
        position: 'absolute', bottom: 12, left: 12,
        background: 'rgba(0,0,0,0.7)', border: `2px solid ${playerColorHex(0)}40`,
        padding: '10px 16px', minWidth: 140,
      }}>
        <div style={{ fontSize: 11, color: playerColorHex(0), fontWeight: 'bold', marginBottom: 6, textTransform: 'uppercase' }}>
          Player 1 {currentPlayer === 0 && !gameOver ? '(Active)' : ''}
        </div>
        <div style={{ fontSize: 11, color: '#aaa' }}>
          Cities: {p0Cities} &middot; Units: {p0Units}
        </div>
        {players[0] && (
          <div style={{ fontSize: 11, color: '#FFC700', marginTop: 2 }}>
            Stars: {players[0].stars} (+{players[0].starsPerTurn}/turn)
          </div>
        )}
      </div>

      <div style={{
        position: 'absolute', bottom: 12, right: 12,
        background: 'rgba(0,0,0,0.7)', border: `2px solid ${playerColorHex(1)}40`,
        padding: '10px 16px', minWidth: 140,
      }}>
        <div style={{ fontSize: 11, color: playerColorHex(1), fontWeight: 'bold', marginBottom: 6, textTransform: 'uppercase' }}>
          Player 2 {currentPlayer === 1 && !gameOver ? '(Active)' : ''}
        </div>
        <div style={{ fontSize: 11, color: '#aaa' }}>
          Cities: {p1Cities} &middot; Units: {p1Units}
        </div>
        {players[1] && (
          <div style={{ fontSize: 11, color: '#FFC700', marginTop: 2 }}>
            Stars: {players[1].stars} (+{players[1].starsPerTurn}/turn)
          </div>
        )}
      </div>
    </div>
  );
}
