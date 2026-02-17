/**
 * 牌面选择器 - 3行9列的按钮矩阵
 */
import React from 'react';
import { type TileCode, Suit } from '../types/majiang';
import { makeTile } from '../core/tiles';
import { TileButton } from './TileButton';

interface TileSelectorProps {
  onSelect: (tile: TileCode) => void;
  disabledTiles?: Set<TileCode>;
  title?: string;
}

const SUITS = [Suit.Wan, Suit.Tiao, Suit.Tong];
const SUIT_NAMES = ['万', '条', '筒'];

export const TileSelector: React.FC<TileSelectorProps> = ({
  onSelect,
  disabledTiles,
  title,
}) => {
  return (
    <div style={{ padding: '8px 4px' }}>
      {title && (
        <div style={{
          fontSize: 14,
          color: '#666',
          marginBottom: 6,
          fontWeight: 500,
        }}>
          {title}
        </div>
      )}
      {SUITS.map((suit, si) => (
        <div key={suit} style={{
          display: 'flex',
          alignItems: 'center',
          marginBottom: 4,
        }}>
          <span style={{
            width: 24,
            fontSize: 12,
            color: '#999',
            textAlign: 'center',
            flexShrink: 0,
          }}>
            {SUIT_NAMES[si]}
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap' }}>
            {Array.from({ length: 9 }, (_, i) => {
              const tile = makeTile(suit, i + 1);
              return (
                <TileButton
                  key={tile}
                  tile={tile}
                  onClick={onSelect}
                  small
                  disabled={disabledTiles?.has(tile)}
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};
