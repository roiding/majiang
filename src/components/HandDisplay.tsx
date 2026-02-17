/**
 * 手牌显示组件
 */
import React from 'react';
import { type TileCode, type Meld, MeldType } from '../types/majiang';
import { tileShortName } from '../core/tiles';
import { TileButton } from './TileButton';

interface HandDisplayProps {
  hand: TileCode[];
  melds: Meld[];
  onTileClick?: (tile: TileCode) => void;
  highlightTiles?: Set<TileCode>;
  selectedTile?: TileCode | null;
}

const MELD_TYPE_NAME: Record<MeldType, string> = {
  [MeldType.Peng]: '碰',
  [MeldType.MingGang]: '杠',
  [MeldType.AnGang]: '暗杠',
  [MeldType.BuGang]: '补杠',
};

export const HandDisplay: React.FC<HandDisplayProps> = ({
  hand,
  melds,
  onTileClick,
  highlightTiles,
  selectedTile,
}) => {
  return (
    <div style={{ padding: '8px 4px' }}>
      {/* 碰杠区域 */}
      {melds.length > 0 && (
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 8,
          paddingBottom: 8,
          borderBottom: '1px dashed #ddd',
        }}>
          {melds.map((meld, i) => (
            <div key={i} style={{
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              padding: '2px 4px',
              backgroundColor: '#f5f5f5',
              borderRadius: 4,
            }}>
              <span style={{
                fontSize: 10,
                color: '#999',
                marginRight: 2,
              }}>
                {MELD_TYPE_NAME[meld.type]}
              </span>
              {Array.from({ length: meld.type === MeldType.Peng ? 3 : 4 }).map((_, j) => (
                <TileButton key={j} tile={meld.tile} small disabled />
              ))}
            </div>
          ))}
        </div>
      )}

      {/* 手牌 */}
      <div style={{ display: 'flex', flexWrap: 'wrap' }}>
        {hand.map((tile, i) => (
          <TileButton
            key={`${tile}-${i}`}
            tile={tile}
            onClick={onTileClick}
            highlighted={highlightTiles?.has(tile)}
            selected={selectedTile === tile}
          />
        ))}
      </div>

      {hand.length === 0 && melds.length === 0 && (
        <div style={{ color: '#999', fontSize: 14, padding: 8 }}>
          请先输入手牌
        </div>
      )}
    </div>
  );
};
