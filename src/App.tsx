import React, { useState } from 'react';
import { Position } from './types/majiang';
import { useGameState } from './hooks/useGameState';
import { HandDisplay } from './components/HandDisplay';
import { PlayerZone } from './components/PlayerZone';
import { ActionPanel } from './components/ActionPanel';
import { Recommendation } from './components/Recommendation';
import { HintPanel } from './components/HintPanel';
import { Settings } from './components/Settings';
import { tileShortName, getChickenTile } from './core/tiles';

type Tab = 'game' | 'settings';

function App() {
  const {
    state,
    hints,
    advice,
    winInfo,
    drawTile,
    discardTile,
    opponentDiscard,
    selfPeng,
    selfAnGang,
    selfBuGang,
    selfMingGang,
    selfBaoTing,
    opponentPeng,
    opponentAnGang,
    opponentBuGang,
    opponentMingGang,
    setHand,
    addRevealedChicken,
    removeRevealedChicken,
    updateSettings,
    reset,
  } = useGameState();

  const [activeTab, setActiveTab] = useState<Tab>('game');
  const [showOpponents, setShowOpponents] = useState(true);

  // 推荐打出的牌高亮
  const highlightTiles = new Set(
    advice.length > 0 ? [advice[0].tile] : []
  );

  return (
    <div style={{
      maxWidth: 480,
      margin: '0 auto',
      minHeight: '100vh',
      backgroundColor: '#fff',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* 顶部栏 */}
      <header style={{
        padding: '10px 12px',
        backgroundColor: '#1565c0',
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <h1 style={{ margin: 0, fontSize: 18 }}>捉鸡麻将助手</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <TabButton
            label="牌局"
            active={activeTab === 'game'}
            onClick={() => setActiveTab('game')}
          />
          <TabButton
            label="设置"
            active={activeTab === 'settings'}
            onClick={() => setActiveTab('settings')}
          />
          <button
            onClick={reset}
            style={{
              padding: '4px 10px',
              borderRadius: 4,
              border: '1px solid rgba(255,255,255,0.5)',
              backgroundColor: 'transparent',
              color: '#fff',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            新局
          </button>
        </div>
      </header>

      {activeTab === 'settings' ? (
        <div style={{ padding: 12 }}>
          <Settings
            settings={state.settings}
            onUpdate={updateSettings}
            onReset={reset}
          />
        </div>
      ) : (
        <div style={{
          flex: 1,
          overflow: 'auto',
          padding: '8px 8px 24px',
        }}>
          {/* 实时提示面板 - 最醒目的位置 */}
          <HintPanel
            hints={hints}
            phase={state.phase}
            onPeng={selfPeng}
            onMingGang={selfMingGang}
            onAnGang={selfAnGang}
            onBuGang={selfBuGang}
            onBaoTing={selfBaoTing}
          />

          {/* 其他三家堂子 */}
          <div style={{ marginBottom: 8 }}>
            <div
              onClick={() => setShowOpponents(!showOpponents)}
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: '#666',
                padding: '4px 0',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <span style={{
                transform: showOpponents ? 'rotate(90deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s',
                display: 'inline-block',
              }}>
                ▶
              </span>
              其他三家
            </div>
            {showOpponents && (
              <>
                <PlayerZone player={state.players[1]} position={Position.Right} />
                <PlayerZone player={state.players[2]} position={Position.Opposite} />
                <PlayerZone player={state.players[3]} position={Position.Left} />
              </>
            )}
          </div>

          {/* 出牌建议 */}
          <div style={{
            marginBottom: 8,
            borderRadius: 8,
            border: '1px solid #e0e0e0',
            overflow: 'hidden',
          }}>
            <div style={{
              fontSize: 13,
              fontWeight: 600,
              color: '#fff',
              backgroundColor: '#2e7d32',
              padding: '6px 12px',
            }}>
              分析建议
            </div>
            <Recommendation
              advice={advice}
              winInfo={winInfo}
              onSelectDiscard={discardTile}
            />
          </div>

          {/* 自己的手牌 */}
          <div style={{
            marginBottom: 8,
            borderRadius: 8,
            border: '1px solid #e0e0e0',
            overflow: 'hidden',
          }}>
            <div style={{
              fontSize: 13,
              fontWeight: 600,
              color: '#fff',
              backgroundColor: '#1565c0',
              padding: '6px 12px',
              display: 'flex',
              justifyContent: 'space-between',
            }}>
              <span>我的手牌</span>
              <span style={{ fontSize: 11, opacity: 0.8 }}>
                {state.players[0].hand.length}张
                {state.players[0].melds.length > 0 &&
                  ` + ${state.players[0].melds.length}副`}
              </span>
            </div>
            <HandDisplay
              hand={state.players[0].hand}
              melds={state.players[0].melds}
              onTileClick={discardTile}
              highlightTiles={highlightTiles}
            />
          </div>

          {/* 滚滚鸡翻出的牌 */}
          {state.settings.gungunji && state.revealedChickenTiles.length > 0 && (
            <div style={{
              marginBottom: 8,
              padding: '6px 10px',
              borderRadius: 8,
              backgroundColor: '#fff3e0',
              border: '1px solid #ffb74d',
              fontSize: 13,
            }}>
              <div style={{ fontWeight: 600, color: '#e65100', marginBottom: 4 }}>
                滚滚鸡翻出的牌
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {state.revealedChickenTiles.map((tile, i) => (
                  <span
                    key={i}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 2,
                      padding: '2px 8px',
                      borderRadius: 4,
                      backgroundColor: '#fff',
                      border: '1px solid #ffcc80',
                      fontSize: 12,
                    }}
                  >
                    {tileShortName(tile)} → 鸡{tileShortName(getChickenTile(tile))}
                    <button
                      onClick={() => removeRevealedChicken(i)}
                      style={{
                        marginLeft: 2,
                        padding: '0 4px',
                        border: 'none',
                        background: 'none',
                        color: '#e65100',
                        cursor: 'pointer',
                        fontSize: 14,
                        lineHeight: 1,
                      }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 操作面板 */}
          <ActionPanel
            phase={state.phase}
            gungunji={state.settings.gungunji}
            actions={state.actions}
            onDraw={drawTile}
            onOppDiscard={opponentDiscard}
            onOppPeng={opponentPeng}
            onOppAnGang={opponentAnGang}
            onOppBuGang={opponentBuGang}
            onOppMingGang={opponentMingGang}
            onInitHand={setHand}
            onAddGungun={addRevealedChicken}
          />
        </div>
      )}
    </div>
  );
}

const TabButton: React.FC<{
  label: string;
  active: boolean;
  onClick: () => void;
}> = ({ label, active, onClick }) => (
  <button
    onClick={onClick}
    style={{
      padding: '4px 12px',
      borderRadius: 4,
      border: 'none',
      backgroundColor: active ? 'rgba(255,255,255,0.2)' : 'transparent',
      color: '#fff',
      fontSize: 13,
      cursor: 'pointer',
      fontWeight: active ? 600 : 400,
    }}
  >
    {label}
  </button>
);

export default App;
