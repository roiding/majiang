/**
 * 单张牌按钮组件
 */
import React from 'react';
import { type TileCode, Suit } from '../types/majiang';
import { getSuit, getValue } from '../core/tiles';
import { SuitName } from '../types/majiang';

interface TileButtonProps {
  tile: TileCode;
  onClick?: (tile: TileCode) => void;
  selected?: boolean;
  highlighted?: boolean;
  small?: boolean;
  disabled?: boolean;
}

const SUIT_COLORS: Record<Suit, string> = {
  [Suit.Wan]: '#d32f2f',
  [Suit.Tiao]: '#2e7d32',
  [Suit.Tong]: '#1565c0',
};

const SUIT_LABELS: Record<Suit, string> = {
  [Suit.Wan]: '万',
  [Suit.Tiao]: '条',
  [Suit.Tong]: '筒',
};

export const TileButton: React.FC<TileButtonProps> = ({
  tile,
  onClick,
  selected = false,
  highlighted = false,
  small = false,
  disabled = false,
}) => {
  const suit = getSuit(tile);
  const value = getValue(tile);

  const style: React.CSSProperties = {
    display: 'inline-flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    width: small ? 32 : 42,
    height: small ? 44 : 56,
    margin: 2,
    borderRadius: 6,
    border: selected ? '2px solid #ff9800' : highlighted ? '2px solid #4caf50' : '1px solid #ccc',
    backgroundColor: selected ? '#fff3e0' : highlighted ? '#e8f5e9' : disabled ? '#f5f5f5' : '#fff',
    color: SUIT_COLORS[suit],
    fontSize: small ? 14 : 18,
    fontWeight: 'bold',
    cursor: disabled ? 'default' : 'pointer',
    opacity: disabled ? 0.5 : 1,
    boxShadow: selected ? '0 2px 8px rgba(255,152,0,0.4)' : '0 1px 3px rgba(0,0,0,0.15)',
    touchAction: 'manipulation',
    userSelect: 'none',
  };

  return (
    <button
      style={style}
      onClick={() => !disabled && onClick?.(tile)}
      disabled={disabled}
    >
      <span style={{ fontSize: small ? 16 : 22, lineHeight: 1 }}>{value}</span>
      <span style={{ fontSize: small ? 10 : 12, lineHeight: 1 }}>{SUIT_LABELS[suit]}</span>
    </button>
  );
};
