/**
 * 出牌建议展示组件
 */
import React from 'react';
import { type DiscardAdvice, WinTypeName } from '../types/majiang';
import { tileShortName } from '../core/tiles';
import { TileButton } from './TileButton';
import { RiskLevel } from '../core/safety';

interface RecommendationProps {
  advice: DiscardAdvice[];
  winInfo: { isWin: boolean; description: string };
  onSelectDiscard?: (tile: number) => void;
}

export const Recommendation: React.FC<RecommendationProps> = ({
  advice,
  winInfo,
  onSelectDiscard,
}) => {
  if (winInfo.isWin) {
    return (
      <div style={{
        padding: 16,
        backgroundColor: '#fff3e0',
        borderRadius: 8,
        border: '2px solid #ff9800',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 22, fontWeight: 'bold', color: '#e65100' }}>
          胡牌！
        </div>
        <div style={{ fontSize: 16, color: '#f57c00', marginTop: 4 }}>
          {winInfo.description}
        </div>
      </div>
    );
  }

  if (advice.length === 0) {
    return (
      <div style={{
        padding: 12,
        color: '#999',
        textAlign: 'center',
        fontSize: 14,
      }}>
        摸牌后显示出牌建议
      </div>
    );
  }

  return (
    <div style={{ padding: '4px 0' }}>
      <div style={{
        fontSize: 13,
        fontWeight: 600,
        color: '#333',
        marginBottom: 8,
        padding: '0 4px',
      }}>
        出牌建议（从上到下推荐度递减）
      </div>
      {advice.map((a, i) => (
        <div
          key={a.tile}
          onClick={() => onSelectDiscard?.(a.tile)}
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '6px 8px',
            marginBottom: 4,
            borderRadius: 6,
            backgroundColor: i === 0 ? '#e8f5e9' : '#fafafa',
            border: i === 0 ? '1px solid #a5d6a7' : '1px solid #eee',
            cursor: 'pointer',
          }}
        >
          {/* 排名 */}
          <span style={{
            width: 22,
            height: 22,
            borderRadius: '50%',
            backgroundColor: i === 0 ? '#4caf50' : i < 3 ? '#ff9800' : '#bbb',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 12,
            fontWeight: 'bold',
            flexShrink: 0,
            marginRight: 8,
          }}>
            {i + 1}
          </span>

          {/* 牌面 */}
          <TileButton tile={a.tile} small />

          {/* 信息 */}
          <div style={{ flex: 1, marginLeft: 8, minWidth: 0 }}>
            {/* 第一行：评分和听牌信息 */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}>
              <span style={{
                fontSize: 14,
                fontWeight: 'bold',
                color: a.score > 60 ? '#2e7d32' : a.score > 40 ? '#f57c00' : '#d32f2f',
              }}>
                {a.score}分
              </span>

              {a.shantenAfter === 0 && (
                <span style={{
                  fontSize: 11,
                  padding: '1px 6px',
                  backgroundColor: '#4caf50',
                  color: '#fff',
                  borderRadius: 3,
                }}>
                  叫听
                </span>
              )}
            </div>

            {/* 第二行：详细信息 */}
            <div style={{
              fontSize: 11,
              color: '#888',
              marginTop: 2,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {a.reason || `进攻${a.offensiveScore} / 风险${a.defensiveScore}`}
            </div>

            {/* 听牌列表 */}
            {a.tenpaiTiles.length > 0 && (
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 2,
                marginTop: 3,
              }}>
                <span style={{ fontSize: 11, color: '#666' }}>听：</span>
                {a.tenpaiTiles.map(t => (
                  <TileButton key={t} tile={t} small disabled />
                ))}
                <span style={{ fontSize: 11, color: '#999', alignSelf: 'center' }}>
                  ({a.tenpaiCount}张)
                </span>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
