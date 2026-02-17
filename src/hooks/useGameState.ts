/**
 * 游戏状态管理 Hook
 *
 * 核心改进：实时提示系统
 * - 对手出牌后 → 检测能否碰/明杠/胡
 * - 自己摸牌后 → 检测能否暗杠/转弯杠/胡，并给出牌建议
 * - 碰后 → 立即给出牌建议
 * - 杠后补牌 → 立即给出牌建议
 */
import { useState, useCallback, useMemo } from 'react';
import {
  type GameState,
  type PlayerState,
  type Meld,
  type Action,
  type Hint,
  type TileCode,
  type DiscardAdvice,
  type GameSettings,
  ActionType,
  MeldType,
  Position,
  PositionName,
  HintType,
  GamePhase,
  DEFAULT_SETTINGS,
} from '../types/majiang';
import { sortTiles, countTiles, collectVisibleTiles, getRemainingCounts, tileShortName, analyzeChickens, getChickenTile, YAOJI_TILE, HEIBA_TILE } from '../core/tiles';
import { getDiscardAdvice, checkCurrentWin } from '../core/advisor';
import { checkWin } from '../core/winning';
import { getTenpaiTiles, calculateShanten } from '../core/shanten';

const SETTINGS_STORAGE_KEY = 'majiang-settings';

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Merge with defaults so new fields get default values
      return { ...DEFAULT_SETTINGS, ...parsed };
    }
  } catch {
    // ignore parse errors
  }
  return { ...DEFAULT_SETTINGS };
}

function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

function createEmptyPlayer(): PlayerState {
  return { hand: [], discards: [], melds: [] };
}

function createInitialState(): GameState {
  return {
    players: [
      createEmptyPlayer(),
      createEmptyPlayer(),
      createEmptyPlayer(),
      createEmptyPlayer(),
    ],
    actions: [],
    settings: loadSettings(),
    round: 0,
    phase: GamePhase.Init,
    baoTing: false,
    canBaoTing: false,
    revealedChickenTiles: [],
  };
}

/**
 * 检测当前手牌可用的操作提示
 */
function computeHints(state: GameState): Hint[] {
  const hints: Hint[] = [];
  const self = state.players[0];
  const hand = self.hand;
  const melds = self.melds;
  const counts = countTiles(hand);
  const meldCount = melds.length;
  const expectedAfterDraw = 14 - meldCount * 3;

  // === 对手刚出牌：检查能否碰/明杠/胡 ===
  if (state.lastDiscard && state.lastDiscard.player !== Position.Self) {
    const { tile, player: from } = state.lastDiscard;
    const handCount = counts.get(tile) || 0;

    // 能碰？（手里有2张以上）
    if (handCount >= 2) {
      hints.push({
        type: HintType.CanPeng,
        tile,
        from,
        description: `可碰${tileShortName(tile)}（${PositionName[from]}打出）`,
      });
    }

    // 能明杠？（手里有3张）
    if (handCount >= 3) {
      hints.push({
        type: HintType.CanMingGang,
        tile,
        from,
        description: `可明杠${tileShortName(tile)}（${PositionName[from]}打出）`,
      });
    }

    // 能胡？（加上这张牌后能否胡牌）
    if (hand.length === expectedAfterDraw - 1) {
      const testHand = [...hand, tile];
      const winTypes = checkWin(testHand, melds);
      if (winTypes.length > 0) {
        hints.push({
          type: HintType.CanHu,
          tile,
          from,
          description: `可胡！${tileShortName(tile)}`,
          winTypes,
        });
      }
    }
  }

  // === 自己摸牌后：检查暗杠/转弯杠/自摸 ===
  if (hand.length === expectedAfterDraw) {
    // 检查自摸
    const winTypes = checkWin(hand, melds);
    if (winTypes.length > 0) {
      hints.push({
        type: HintType.CanHu,
        tile: hand[hand.length - 1],
        description: '自摸胡牌！',
        winTypes,
      });
    }

    // 检查暗杠（手里有4张同样的）
    for (const [tile, count] of counts) {
      if (count === 4) {
        hints.push({
          type: HintType.CanAnGang,
          tile,
          description: `可暗杠${tileShortName(tile)}`,
        });
      }
    }

    // 检查转弯杠（之前碰过的牌，现在手里又有1张）
    for (const meld of melds) {
      if (meld.type === MeldType.Peng && (counts.get(meld.tile) || 0) >= 1) {
        hints.push({
          type: HintType.CanBuGang,
          tile: meld.tile,
          description: `可转弯杠${tileShortName(meld.tile)}`,
        });
      }
    }

    // 检查报听（起手听牌或摸打1张后听牌，且没碰杠过）
    if (state.settings.baoting && !state.baoTing && state.round <= 1 && meldCount === 0) {
      // 检查打出每张牌后是否能听牌
      const visibleTiles = collectVisibleTiles(
        hand,
        state.players.map(p => p.discards),
        state.players.map(p => p.melds)
      );
      const remaining = getRemainingCounts(visibleTiles);
      const seen = new Set<TileCode>();
      for (const tile of hand) {
        if (seen.has(tile)) continue;
        seen.add(tile);
        const afterDiscard = hand.filter((t, idx) => idx !== hand.indexOf(tile));
        const tenpai = getTenpaiTiles(afterDiscard, melds, remaining);
        if (tenpai.length > 0) {
          state.canBaoTing = true;
          hints.push({
            type: HintType.CanBaoTing,
            tile,
            description: `可报听！打${tileShortName(tile)}后听${tenpai.map(tileShortName).join('、')}`,
          });
        }
      }
    }

    // 需要出牌提示
    if (winTypes.length === 0) {
      hints.push({
        type: HintType.NeedDiscard,
        tile: 0,
        description: '请出牌',
      });
    }
  }

  // === 13张手牌分析（设置手牌后、等待摸牌时） ===
  if (hand.length === expectedAfterDraw - 1 && hand.length > 0) {
    const visibleTiles = collectVisibleTiles(
      hand,
      state.players.map(p => p.discards),
      state.players.map(p => p.melds)
    );
    const remaining = getRemainingCounts(visibleTiles);
    const shanten = calculateShanten(hand, melds, remaining);
    const tenpai = getTenpaiTiles(hand, melds, remaining);

    if (shanten === 0 && tenpai.length > 0) {
      // 已听牌
      const tenpaiInfo = tenpai.map(t => {
        const rem = remaining.get(t) || 0;
        return `${tileShortName(t)}(${rem}张)`;
      }).join('、');
      const totalCount = tenpai.reduce((sum, t) => sum + (remaining.get(t) || 0), 0);
      hints.push({
        type: HintType.HandAnalysis,
        tile: 0,
        description: `已听牌！听${tenpaiInfo}，共${totalCount}张`,
      });

      // 13张就听牌 → 可以报听（round=0，无碰杠）
      if (state.settings.baoting && !state.baoTing && state.round === 0 && meldCount === 0) {
        state.canBaoTing = true;
        hints.push({
          type: HintType.CanBaoTing,
          tile: 0,
          description: `起手听牌，可报听（10倍）！摸牌后不要碰杠即可保持`,
        });
      }
    } else if (shanten === 1) {
      hints.push({
        type: HintType.HandAnalysis,
        tile: 0,
        description: `一向听（差一步听牌），注意保持牌型，慎碰`,
      });
    } else if (shanten >= 2) {
      hints.push({
        type: HintType.HandAnalysis,
        tile: 0,
        description: `${shanten}向听（差${shanten}步听牌）`,
      });
    }
  }

  // === 鸡牌信息提示 ===
  if (state.settings.zhuoji && hand.length > 0) {
    const visibleTiles = collectVisibleTiles(
      hand,
      state.players.map(p => p.discards),
      state.players.map(p => p.melds)
    );
    visibleTiles.push(...state.revealedChickenTiles);
    const remaining = getRemainingCounts(visibleTiles);

    const chicken = analyzeChickens(
      hand, melds, remaining,
      state.revealedChickenTiles,
      state.settings
    );

    const chickenParts: string[] = [];

    // 已知鸡（滚滚鸡）
    if (chicken.knownChickens.length > 0) {
      chickenParts.push(`已知鸡: ${chicken.knownChickens.map(tileShortName).join('、')}`);
    }

    // 幺鸡提示
    const yaojiCount = (counts.get(YAOJI_TILE) || 0);
    if (yaojiCount > 0) {
      chickenParts.push(`幺鸡${yaojiCount}张(${yaojiCount * 3}只)`);
    }

    // 黑八提示
    if (state.settings.heiba) {
      const heibaCount = (counts.get(HEIBA_TILE) || 0);
      if (heibaCount > 0) {
        chickenParts.push(`黑八${heibaCount}张(${heibaCount * 3}只)`);
      }
    }

    if (chicken.totalExpectedValue > 0) {
      chickenParts.push(`鸡期望≈${chicken.totalExpectedValue.toFixed(1)}只`);
    }

    if (chickenParts.length > 0) {
      hints.push({
        type: HintType.HandAnalysis,
        tile: 0,
        description: chickenParts.join('，'),
      });
    }
  }

  return hints;
}

export function useGameState() {
  const [state, setState] = useState<GameState>(createInitialState);
  const [advice, setAdvice] = useState<DiscardAdvice[]>([]);
  const [winInfo, setWinInfo] = useState<{ isWin: boolean; description: string }>({ isWin: false, description: '' });

  // 实时计算提示
  const hints = useMemo(() => computeHints(state), [state]);

  /** 更新出牌建议 */
  const updateAdvice = useCallback((newState: GameState) => {
    const self = newState.players[0];
    const meldCount = self.melds.length;
    const expectedAfterDraw = 14 - meldCount * 3;

    if (self.hand.length === expectedAfterDraw) {
      const win = checkCurrentWin(self.hand, self.melds);
      setWinInfo(win);

      if (!win.isWin) {
        const newAdvice = getDiscardAdvice(
          self.hand,
          self.melds,
          newState.players,
          newState.settings,
          newState.revealedChickenTiles
        );
        setAdvice(newAdvice);
      } else {
        setAdvice([]);
      }
    } else {
      setWinInfo({ isWin: false, description: '' });
      setAdvice([]);
    }
  }, []);

  /** 手动设置自己手牌（初始发牌） */
  const setHand = useCallback((tiles: TileCode[]) => {
    setState(prev => {
      const newState = { ...prev, players: prev.players.map(p => ({ ...p })) };
      newState.players[0] = {
        ...newState.players[0],
        hand: sortTiles(tiles),
      };
      newState.phase = GamePhase.WaitOpponent;
      newState.lastDiscard = undefined;
      return newState;
    });
    setAdvice([]);
    setWinInfo({ isWin: false, description: '' });
  }, []);

  /** 摸牌（自己） - 摸牌后自动分析 */
  const drawTile = useCallback((tile: TileCode) => {
    setState(prev => {
      const newState = { ...prev, players: prev.players.map(p => ({ ...p })) };
      newState.players[0] = {
        ...newState.players[0],
        hand: sortTiles([...newState.players[0].hand, tile]),
      };
      newState.actions = [...prev.actions, {
        player: Position.Self, type: ActionType.Draw, tile
      }];
      newState.round = prev.round + 1;
      newState.phase = GamePhase.SelfDiscard;
      newState.lastDiscard = undefined;
      updateAdvice(newState);
      return newState;
    });
  }, [updateAdvice]);

  /** 打出牌（自己） - 出牌后等待对手 */
  const discardTile = useCallback((tile: TileCode) => {
    setState(prev => {
      const newState = { ...prev, players: prev.players.map(p => ({ ...p })) };
      const hand = [...newState.players[0].hand];
      const idx = hand.indexOf(tile);
      if (idx === -1) return prev;
      hand.splice(idx, 1);
      newState.players[0] = {
        ...newState.players[0],
        hand: sortTiles(hand),
        discards: [...newState.players[0].discards, tile],
      };
      newState.actions = [...prev.actions, {
        player: Position.Self, type: ActionType.Discard, tile
      }];
      newState.phase = GamePhase.WaitOpponent;
      newState.lastDiscard = { player: Position.Self, tile };
      setAdvice([]);
      setWinInfo({ isWin: false, description: '' });
      return newState;
    });
  }, []);

  /** 其他玩家打牌 - 打牌后检查我能否碰/杠/胡 */
  const opponentDiscard = useCallback((player: Position, tile: TileCode) => {
    setState(prev => {
      const newState = { ...prev, players: prev.players.map(p => ({ ...p })) };
      newState.players[player] = {
        ...newState.players[player],
        discards: [...newState.players[player].discards, tile],
      };
      newState.actions = [...prev.actions, {
        player, type: ActionType.Discard, tile
      }];
      newState.phase = GamePhase.OpponentDiscard;
      newState.lastDiscard = { player, tile };
      return newState;
    });
  }, []);

  /** 碰牌（自己碰别人的）- 碰后立即给出牌建议 */
  const selfPeng = useCallback((tile: TileCode, from: Position) => {
    setState(prev => {
      const newState = { ...prev, players: prev.players.map(p => ({ ...p })) };
      const hand = [...newState.players[0].hand];
      let removed = 0;
      const newHand = hand.filter(t => {
        if (t === tile && removed < 2) { removed++; return false; }
        return true;
      });
      const oppDiscards = [...newState.players[from].discards];
      const lastIdx = oppDiscards.lastIndexOf(tile);
      if (lastIdx !== -1) {
        oppDiscards.splice(lastIdx, 1);
      }
      newState.players[from] = { ...newState.players[from], discards: oppDiscards };
      newState.players[0] = {
        ...newState.players[0],
        hand: sortTiles(newHand),
        melds: [...newState.players[0].melds, { type: MeldType.Peng, tile, from }],
      };
      newState.actions = [...prev.actions, {
        player: Position.Self, type: ActionType.Peng, tile, from
      }];
      newState.phase = GamePhase.SelfDiscard;
      newState.lastDiscard = undefined;
      updateAdvice(newState);
      return newState;
    });
  }, [updateAdvice]);

  /** 暗杠（自己）- 杠后等待补牌（摸牌） */
  const selfAnGang = useCallback((tile: TileCode) => {
    setState(prev => {
      const newState = { ...prev, players: prev.players.map(p => ({ ...p })) };
      const hand = [...newState.players[0].hand];
      let removed = 0;
      const newHand = hand.filter(t => {
        if (t === tile && removed < 4) { removed++; return false; }
        return true;
      });
      newState.players[0] = {
        ...newState.players[0],
        hand: sortTiles(newHand),
        melds: [...newState.players[0].melds, { type: MeldType.AnGang, tile }],
      };
      newState.actions = [...prev.actions, {
        player: Position.Self, type: ActionType.AnGang, tile
      }];
      // 暗杠后需要补牌
      newState.phase = GamePhase.SelfDraw;
      newState.lastDiscard = undefined;
      setAdvice([]);
      return newState;
    });
  }, []);

  /** 补杠/转弯杠（自己）- 杠后等待补牌 */
  const selfBuGang = useCallback((tile: TileCode) => {
    setState(prev => {
      const newState = { ...prev, players: prev.players.map(p => ({ ...p })) };
      const hand = [...newState.players[0].hand];
      const idx = hand.indexOf(tile);
      if (idx === -1) return prev;
      hand.splice(idx, 1);
      const melds = newState.players[0].melds.map(m =>
        m.type === MeldType.Peng && m.tile === tile
          ? { ...m, type: MeldType.BuGang as MeldType }
          : m
      );
      newState.players[0] = {
        ...newState.players[0],
        hand: sortTiles(hand),
        melds,
      };
      newState.actions = [...prev.actions, {
        player: Position.Self, type: ActionType.BuGang, tile
      }];
      // 转弯杠后需要补牌
      newState.phase = GamePhase.SelfDraw;
      newState.lastDiscard = undefined;
      setAdvice([]);
      return newState;
    });
  }, []);

  /** 明杠（自己杠别人打的牌）- 杠后等待补牌 */
  const selfMingGang = useCallback((tile: TileCode, from: Position) => {
    setState(prev => {
      const newState = { ...prev, players: prev.players.map(p => ({ ...p })) };
      const hand = [...newState.players[0].hand];
      let removed = 0;
      const newHand = hand.filter(t => {
        if (t === tile && removed < 3) { removed++; return false; }
        return true;
      });
      const oppDiscards = [...newState.players[from].discards];
      const lastIdx = oppDiscards.lastIndexOf(tile);
      if (lastIdx !== -1) {
        oppDiscards.splice(lastIdx, 1);
      }
      newState.players[from] = { ...newState.players[from], discards: oppDiscards };
      newState.players[0] = {
        ...newState.players[0],
        hand: sortTiles(newHand),
        melds: [...newState.players[0].melds, { type: MeldType.MingGang, tile, from }],
      };
      newState.actions = [...prev.actions, {
        player: Position.Self, type: ActionType.MingGang, tile, from
      }];
      // 明杠后需要补牌
      newState.phase = GamePhase.SelfDraw;
      newState.lastDiscard = undefined;
      setAdvice([]);
      return newState;
    });
  }, []);

  /** 其他玩家碰牌 */
  const opponentPeng = useCallback((player: Position, tile: TileCode, from: Position) => {
    setState(prev => {
      const newState = { ...prev, players: prev.players.map(p => ({ ...p })) };
      const fromDiscards = [...newState.players[from].discards];
      const lastIdx = fromDiscards.lastIndexOf(tile);
      if (lastIdx !== -1) {
        fromDiscards.splice(lastIdx, 1);
      }
      newState.players[from] = { ...newState.players[from], discards: fromDiscards };
      newState.players[player] = {
        ...newState.players[player],
        melds: [...newState.players[player].melds, { type: MeldType.Peng, tile, from }],
      };
      newState.actions = [...prev.actions, {
        player, type: ActionType.Peng, tile, from
      }];
      newState.phase = GamePhase.WaitOpponent;
      newState.lastDiscard = undefined;
      return newState;
    });
  }, []);

  /** 其他玩家暗杠 */
  const opponentAnGang = useCallback((player: Position, tile: TileCode) => {
    setState(prev => {
      const newState = { ...prev, players: prev.players.map(p => ({ ...p })) };
      newState.players[player] = {
        ...newState.players[player],
        melds: [...newState.players[player].melds, { type: MeldType.AnGang, tile }],
      };
      newState.actions = [...prev.actions, {
        player, type: ActionType.AnGang, tile
      }];
      newState.phase = GamePhase.WaitOpponent;
      newState.lastDiscard = undefined;
      return newState;
    });
  }, []);

  /** 其他玩家补杠/转弯杠 */
  const opponentBuGang = useCallback((player: Position, tile: TileCode) => {
    setState(prev => {
      const newState = { ...prev, players: prev.players.map(p => ({ ...p })) };
      newState.players[player] = {
        ...newState.players[player],
        melds: newState.players[player].melds.map(m =>
          m.type === MeldType.Peng && m.tile === tile
            ? { ...m, type: MeldType.BuGang as MeldType }
            : m
        ),
      };
      newState.actions = [...prev.actions, {
        player, type: ActionType.BuGang, tile
      }];
      newState.phase = GamePhase.WaitOpponent;
      newState.lastDiscard = undefined;
      return newState;
    });
  }, []);

  /** 其他玩家明杠 */
  const opponentMingGang = useCallback((player: Position, tile: TileCode, from: Position) => {
    setState(prev => {
      const newState = { ...prev, players: prev.players.map(p => ({ ...p })) };
      const fromDiscards = [...newState.players[from].discards];
      const lastIdx = fromDiscards.lastIndexOf(tile);
      if (lastIdx !== -1) {
        fromDiscards.splice(lastIdx, 1);
      }
      newState.players[from] = { ...newState.players[from], discards: fromDiscards };
      newState.players[player] = {
        ...newState.players[player],
        melds: [...newState.players[player].melds, { type: MeldType.MingGang, tile, from }],
      };
      newState.actions = [...prev.actions, {
        player, type: ActionType.MingGang, tile, from
      }];
      newState.phase = GamePhase.WaitOpponent;
      newState.lastDiscard = undefined;
      return newState;
    });
  }, []);

  /** 更新设置 */
  const updateSettings = useCallback((newSettings: Partial<GameSettings>) => {
    setState(prev => {
      const merged = { ...prev.settings, ...newSettings };
      saveSettings(merged);
      return { ...prev, settings: merged };
    });
  }, []);

  /** 报听 */
  const selfBaoTing = useCallback(() => {
    setState(prev => ({
      ...prev,
      baoTing: true,
    }));
  }, []);

  /** 添加滚滚鸡翻出的牌 */
  const addRevealedChicken = useCallback((tile: TileCode) => {
    setState(prev => {
      const newState = {
        ...prev,
        revealedChickenTiles: [...prev.revealedChickenTiles, tile],
      };
      updateAdvice(newState);
      return newState;
    });
  }, [updateAdvice]);

  /** 删除滚滚鸡翻出的牌 */
  const removeRevealedChicken = useCallback((index: number) => {
    setState(prev => {
      const newTiles = [...prev.revealedChickenTiles];
      newTiles.splice(index, 1);
      const newState = {
        ...prev,
        revealedChickenTiles: newTiles,
      };
      updateAdvice(newState);
      return newState;
    });
  }, [updateAdvice]);

  /** 重新开局（保留设置） */
  const reset = useCallback(() => {
    setState(prev => {
      const fresh = createInitialState();
      fresh.settings = prev.settings;
      return fresh;
    });
    setAdvice([]);
    setWinInfo({ isWin: false, description: '' });
  }, []);

  return {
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
    opponentPeng,
    opponentAnGang,
    opponentBuGang,
    opponentMingGang,
    setHand,
    selfBaoTing,
    addRevealedChicken,
    removeRevealedChicken,
    updateSettings,
    reset,
  };
}
