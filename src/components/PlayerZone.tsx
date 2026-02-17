/**
 * 玩家区域组件 - 显示某个对手的堂子和碰杠信息
 */
import React from 'react';
import { type PlayerState, type Meld, MeldType, Position, PositionName } from '../types/majiang';
import { tileShortName } from '../core/tiles';
import { TileButton } from './TileButton';

interface PlayerZoneProps {
  player: PlayerState;
  position: Position;
  isActive?: boolean;
}

export const PlayerZone: React.FC<PlayerZoneProps> = ({
  player,
  position,
  isActive = false,
}) => {
  const meldLabel = (m: Meld) => {
    switch (m.type) {
      case MeldType.Peng: return '碰';
      case MeldType.MingGang: return '杠';
      case MeldType.AnGang: return '暗杠';
      case MeldType.BuGang: return '补杠';
    }
  };

  return (
    <div style={{
      padding: '6px 8px',
      borderRadius: 8,
      backgroundColor: isActive ? '#e3f2fd' : '#fafafa',
      border: isActive ? '1px solid #90caf9' : '1px solid #eee',
      marginBottom: 6,
    }}>
      {/* 标题行 */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 4,
      }}>
        <span style={{
          fontSize: 13,
          fontWeight: 600,
          color: isActive ? '#1565c0' : '#666',
        }}>
          {PositionName[position]}
        </span>
        <span style={{ fontSize: 11, color: '#999' }}>
          堂子{player.discards.length}张
          {player.melds.length > 0 && ` | ${player.melds.length}副`}
        </span>
      </div>

      {/* 碰杠 */}
      {player.melds.length > 0 && (
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 4,
          marginBottom: 4,
        }}>
          {player.melds.map((meld, i) => (
            <span key={i} style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 2,
              fontSize: 11,
              padding: '1px 4px',
              backgroundColor: '#fff',
              borderRadius: 3,
              border: '1px solid #ddd',
            }}>
              <span style={{ color: '#999' }}>{meldLabel(meld)}</span>
              <TileButton tile={meld.tile} small disabled />
            </span>
          ))}
        </div>
      )}

      {/* 堂子 */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 1,
      }}>
        {player.discards.length === 0 ? (
          <span style={{ fontSize: 12, color: '#ccc' }}>暂无出牌</span>
        ) : (
          player.discards.map((tile, i) => (
            <TileButton key={`${tile}-${i}`} tile={tile} small disabled />
          ))
        )}
      </div>
    </div>
  );
};
