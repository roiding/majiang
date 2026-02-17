/**
 * 实时提示面板 - 显示当前可用的操作提示
 */
import React from 'react';
import { type Hint, type TileCode, HintType, WinTypeName, WinTypeMultiplier, Position } from '../types/majiang';
import { TileButton } from './TileButton';

interface HintPanelProps {
  hints: Hint[];
  phase: string;
  onPeng?: (tile: TileCode, from: Position) => void;
  onMingGang?: (tile: TileCode, from: Position) => void;
  onAnGang?: (tile: TileCode) => void;
  onBuGang?: (tile: TileCode) => void;
  onBaoTing?: () => void;
}

const HINT_STYLES: Record<HintType, { bg: string; border: string; color: string }> = {
  [HintType.CanHu]: { bg: '#fff3e0', border: '#ff9800', color: '#e65100' },
  [HintType.CanPeng]: { bg: '#e3f2fd', border: '#42a5f5', color: '#1565c0' },
  [HintType.CanMingGang]: { bg: '#fce4ec', border: '#ef5350', color: '#c62828' },
  [HintType.CanAnGang]: { bg: '#f3e5f5', border: '#ab47bc', color: '#6a1b9a' },
  [HintType.CanBuGang]: { bg: '#fff8e1', border: '#ffa726', color: '#e65100' },
  [HintType.CanBaoTing]: { bg: '#e8eaf6', border: '#5c6bc0', color: '#283593' },
  [HintType.NeedDiscard]: { bg: '#e8f5e9', border: '#66bb6a', color: '#2e7d32' },
  [HintType.HandAnalysis]: { bg: '#e0f7fa', border: '#26c6da', color: '#00695c' },
};

export const HintPanel: React.FC<HintPanelProps> = ({
  hints,
  phase,
  onPeng,
  onMingGang,
  onAnGang,
  onBuGang,
  onBaoTing,
}) => {
  if (hints.length === 0) return null;

  return (
    <div style={{
      marginBottom: 8,
      display: 'flex',
      flexDirection: 'column',
      gap: 6,
    }}>
      {hints.filter(h => h.type !== HintType.NeedDiscard).map((hint, i) => {
        const style = HINT_STYLES[hint.type];
        return (
          <div key={i} style={{
            padding: '8px 12px',
            borderRadius: 8,
            backgroundColor: style.bg,
            border: `2px solid ${style.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
              {hint.tile > 0 && <TileButton tile={hint.tile} small />}
              <div>
                <div style={{
                  fontSize: 14,
                  fontWeight: 'bold',
                  color: style.color,
                }}>
                  {hint.description}
                </div>
                {hint.winTypes && hint.winTypes.length > 0 && (
                  <div style={{ fontSize: 12, color: '#666', marginTop: 2 }}>
                    {hint.winTypes.map(wt =>
                      `${WinTypeName[wt]}(${WinTypeMultiplier[wt]}倍)`
                    ).join('、')}
                  </div>
                )}
              </div>
            </div>

            {/* 快捷操作按钮 */}
            <div style={{ display: 'flex', gap: 4 }}>
              {hint.type === HintType.CanPeng && hint.from !== undefined && (
                <button
                  onClick={() => onPeng?.(hint.tile, hint.from!)}
                  style={actionBtnStyle(style.border)}
                >
                  碰
                </button>
              )}
              {hint.type === HintType.CanMingGang && hint.from !== undefined && (
                <button
                  onClick={() => onMingGang?.(hint.tile, hint.from!)}
                  style={actionBtnStyle(style.border)}
                >
                  明杠
                </button>
              )}
              {hint.type === HintType.CanAnGang && (
                <button
                  onClick={() => onAnGang?.(hint.tile)}
                  style={actionBtnStyle(style.border)}
                >
                  暗杠
                </button>
              )}
              {hint.type === HintType.CanBuGang && (
                <button
                  onClick={() => onBuGang?.(hint.tile)}
                  style={actionBtnStyle(style.border)}
                >
                  转弯杠
                </button>
              )}
              {hint.type === HintType.CanBaoTing && (
                <button
                  onClick={() => onBaoTing?.()}
                  style={actionBtnStyle(style.border)}
                >
                  报听
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

function actionBtnStyle(color: string): React.CSSProperties {
  return {
    padding: '6px 14px',
    borderRadius: 6,
    border: 'none',
    backgroundColor: color,
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
    cursor: 'pointer',
    touchAction: 'manipulation',
  };
}
