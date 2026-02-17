/**
 * 操作面板
 *
 * 我的操作只有：设置手牌、摸牌
 * 碰/杠/明杠等操作由提示面板（HintPanel）自动触发
 * 出牌直接点击手牌
 *
 * 对手操作：出牌、碰、暗杠、转弯杠、明杠
 */
import React, { useState } from 'react';
import { type TileCode, type Action, ActionType, Position, PositionName, GamePhase } from '../types/majiang';
import { tileShortName } from '../core/tiles';
import { TileSelector } from './TileSelector';

type OperationType =
  | 'draw'           // 自己摸牌
  | 'opp-discard'    // 对手打牌
  | 'opp-peng'       // 对手碰
  | 'opp-angang'     // 对手暗杠
  | 'opp-bugang'     // 对手转弯杠
  | 'opp-minggang'   // 对手明杠
  | 'init-hand'      // 设置初始手牌
  | 'set-gungun';    // 翻鸡（滚滚鸡）

interface ActionPanelProps {
  phase: GamePhase;
  gungunji: boolean;
  actions: Action[];
  onDraw: (tile: TileCode) => void;
  onOppDiscard: (player: Position, tile: TileCode) => void;
  onOppPeng: (player: Position, tile: TileCode, from: Position) => void;
  onOppAnGang: (player: Position, tile: TileCode) => void;
  onOppBuGang: (player: Position, tile: TileCode) => void;
  onOppMingGang: (player: Position, tile: TileCode, from: Position) => void;
  onInitHand: (tiles: TileCode[]) => void;
  onAddGungun?: (tile: TileCode) => void;
}

/** 根据最近操作推算下一个出牌的玩家 */
function getExpectedNextPlayer(actions: Action[]): Position | null {
  if (actions.length === 0) return null;

  const last = actions[actions.length - 1];

  if (last.type === ActionType.Discard) {
    return ((last.player + 1) % 4) as Position;
  }
  if (last.type === ActionType.Peng) {
    // 碰后该玩家出牌
    return last.player;
  }
  if (last.type === ActionType.MingGang || last.type === ActionType.AnGang || last.type === ActionType.BuGang) {
    // 杠后该玩家补牌
    return last.player;
  }
  if (last.type === ActionType.Draw) {
    // 摸牌后该玩家出牌
    return last.player;
  }
  return null;
}

type UIPhase = 'select-op' | 'select-player' | 'select-from' | 'select-tile';

export const ActionPanel: React.FC<ActionPanelProps> = ({
  phase: gamePhase,
  gungunji,
  actions,
  onDraw,
  onOppDiscard,
  onOppPeng,
  onOppAnGang,
  onOppBuGang,
  onOppMingGang,
  onInitHand,
  onAddGungun,
}) => {
  const [operation, setOperation] = useState<OperationType | null>(null);
  const [targetPlayer, setTargetPlayer] = useState<Position | null>(null);
  const [fromPlayer, setFromPlayer] = useState<Position | null>(null);
  const [uiPhase, setUiPhase] = useState<UIPhase>('select-op');
  const [initTiles, setInitTiles] = useState<TileCode[]>([]);

  const resetState = () => {
    setOperation(null);
    setTargetPlayer(null);
    setFromPlayer(null);
    setUiPhase('select-op');
  };

  const handleSelectOp = (op: OperationType) => {
    setOperation(op);
    if (op === 'init-hand') {
      setInitTiles([]);
      setUiPhase('select-tile');
    } else if (op === 'draw' || op === 'set-gungun') {
      setUiPhase('select-tile');
    } else if (op === 'opp-discard' || op === 'opp-angang' || op === 'opp-bugang') {
      // 对手出牌/暗杠/转弯杠：尝试自动推算下一个玩家
      const expected = getExpectedNextPlayer(actions);
      if (op === 'opp-discard' && expected !== null && expected !== Position.Self) {
        // 自动选择下一个出牌的对手，跳过选人步骤
        setTargetPlayer(expected);
        setUiPhase('select-tile');
      } else {
        setUiPhase('select-player');
      }
    } else if (op === 'opp-peng' || op === 'opp-minggang') {
      setUiPhase('select-player');
    }
  };

  const handleSelectPlayer = (pos: Position) => {
    setTargetPlayer(pos);
    if (operation === 'opp-peng' || operation === 'opp-minggang') {
      setUiPhase('select-from');
    } else {
      setUiPhase('select-tile');
    }
  };

  const handleSelectFrom = (pos: Position) => {
    setFromPlayer(pos);
    setUiPhase('select-tile');
  };

  const handleSelectTile = (tile: TileCode) => {
    if (operation === 'init-hand') {
      const newTiles = [...initTiles, tile];
      setInitTiles(newTiles);
      if (newTiles.length >= 13) {
        onInitHand(newTiles);
        resetState();
      }
      return;
    }

    switch (operation) {
      case 'draw':
        onDraw(tile);
        break;
      case 'set-gungun':
        onAddGungun?.(tile);
        break;
      case 'opp-discard':
        if (targetPlayer !== null) onOppDiscard(targetPlayer, tile);
        break;
      case 'opp-peng':
        if (targetPlayer !== null && fromPlayer !== null) onOppPeng(targetPlayer, tile, fromPlayer);
        break;
      case 'opp-angang':
        if (targetPlayer !== null) onOppAnGang(targetPlayer, tile);
        break;
      case 'opp-bugang':
        if (targetPlayer !== null) onOppBuGang(targetPlayer, tile);
        break;
      case 'opp-minggang':
        if (targetPlayer !== null && fromPlayer !== null) onOppMingGang(targetPlayer, tile, fromPlayer);
        break;
    }
    resetState();
  };

  // 阶段提示
  const phaseLabel: Record<GamePhase, string> = {
    [GamePhase.Init]: '请先设置手牌',
    [GamePhase.WaitOpponent]: '记录对手操作 / 轮到自己时点摸牌',
    [GamePhase.SelfDraw]: '请摸牌（杠后补牌）',
    [GamePhase.SelfDiscard]: '点击手牌出牌（绿色高亮为推荐）',
    [GamePhase.OpponentDiscard]: '对手已出牌 - 看提示是否碰/杠，或继续记录',
  };

  return (
    <div style={{
      padding: 8,
      borderRadius: 8,
      backgroundColor: '#f5f5f5',
      border: '1px solid #e0e0e0',
    }}>
      {/* 当前阶段提示 */}
      <div style={{
        fontSize: 12,
        color: '#1565c0',
        fontWeight: 600,
        padding: '4px 4px 8px',
        borderBottom: '1px solid #e0e0e0',
        marginBottom: 8,
      }}>
        {phaseLabel[gamePhase]}
      </div>

      {/* 选择操作 */}
      {uiPhase === 'select-op' && (
        <div>
          {/* 我的操作 */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
            {gamePhase === GamePhase.Init && (
              <button
                onClick={() => handleSelectOp('init-hand')}
                style={btnStyle('#9c27b0')}
              >
                设置手牌
              </button>
            )}
            <button
              onClick={() => handleSelectOp('draw')}
              style={btnStyle('#1565c0')}
            >
              摸牌
            </button>
            {gungunji && (
              <button
                onClick={() => handleSelectOp('set-gungun')}
                style={btnStyle('#e65100')}
              >
                翻鸡
              </button>
            )}
          </div>

          {/* 对手操作 */}
          <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>记录对手操作</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {([
              { label: '出牌', op: 'opp-discard' as OperationType, color: '#546e7a' },
              { label: '碰', op: 'opp-peng' as OperationType, color: '#795548' },
              { label: '暗杠', op: 'opp-angang' as OperationType, color: '#5d4037' },
              { label: '转弯杠', op: 'opp-bugang' as OperationType, color: '#4e342e' },
              { label: '明杠', op: 'opp-minggang' as OperationType, color: '#6d4c41' },
            ]).map(({ label, op, color }) => (
              <button
                key={op}
                onClick={() => handleSelectOp(op)}
                style={btnStyle(color)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 选择玩家 */}
      {uiPhase === 'select-player' && (
        <div>
          <div style={{ fontSize: 13, color: '#666', marginBottom: 6 }}>
            哪个对手？
            <button onClick={resetState} style={cancelBtnStyle}>取消</button>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {[Position.Right, Position.Opposite, Position.Left].map(pos => (
              <button key={pos} onClick={() => handleSelectPlayer(pos)} style={playerBtnStyle}>
                {PositionName[pos]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 选择来源（碰谁的牌） */}
      {uiPhase === 'select-from' && (
        <div>
          <div style={{ fontSize: 13, color: '#666', marginBottom: 6 }}>
            {operation === 'opp-peng' ? '碰谁的牌？' : '杠谁的牌？'}
            <button onClick={resetState} style={cancelBtnStyle}>取消</button>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {[Position.Self, Position.Right, Position.Opposite, Position.Left]
              .filter(p => p !== targetPlayer)
              .map(pos => (
                <button key={pos} onClick={() => handleSelectFrom(pos)} style={playerBtnStyle}>
                  {PositionName[pos]}
                </button>
              ))}
          </div>
        </div>
      )}

      {/* 选择牌 */}
      {uiPhase === 'select-tile' && (
        <div>
          <div style={{ fontSize: 13, color: '#666', marginBottom: 4 }}>
            {operation === 'init-hand'
              ? `选择手牌 (${initTiles.length}/13)`
              : operation === 'set-gungun'
              ? '选择翻出的牌（牌+1为鸡）：'
              : operation === 'opp-discard' && targetPlayer !== null
              ? <>{PositionName[targetPlayer]}出牌，选牌：<button onClick={() => { setTargetPlayer(null); setUiPhase('select-player'); }} style={cancelBtnStyle}>换人</button></>
              : '选择一张牌：'}
            <button onClick={resetState} style={cancelBtnStyle}>取消</button>
          </div>
          {operation === 'init-hand' && initTiles.length > 0 && (
            <div style={{ fontSize: 12, color: '#1565c0', marginBottom: 4 }}>
              已选: {initTiles.map((t, i) =>
                <span key={i}>{tileShortName(t)} </span>
              )}
            </div>
          )}
          <TileSelector onSelect={handleSelectTile} />
        </div>
      )}
    </div>
  );
};

function btnStyle(color: string): React.CSSProperties {
  return {
    padding: '8px 14px',
    borderRadius: 6,
    border: 'none',
    backgroundColor: color,
    color: '#fff',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    touchAction: 'manipulation',
  };
}

const cancelBtnStyle: React.CSSProperties = {
  marginLeft: 8,
  padding: '2px 8px',
  borderRadius: 4,
  border: '1px solid #ccc',
  backgroundColor: '#fff',
  color: '#666',
  fontSize: 12,
  cursor: 'pointer',
};

const playerBtnStyle: React.CSSProperties = {
  flex: 1,
  padding: '10px 0',
  borderRadius: 6,
  border: 'none',
  backgroundColor: '#1565c0',
  color: '#fff',
  fontSize: 14,
  cursor: 'pointer',
  touchAction: 'manipulation',
};
