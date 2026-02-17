/**
 * 牌的基础操作工具函数
 */
import { Suit, SuitName, type TileCode, type Meld } from '../types/majiang';

/** 所有合法牌编码 */
export const ALL_TILES: TileCode[] = [];
for (let suit = 0; suit < 3; suit++) {
  for (let val = 1; val <= 9; val++) {
    ALL_TILES.push(suit * 10 + val);
  }
}

/** 每种牌初始4张 */
export const TOTAL_PER_TILE = 4;

/** 总牌数 */
export const TOTAL_TILES = 108;

/** 获取花色 */
export function getSuit(tile: TileCode): Suit {
  return Math.floor(tile / 10) as Suit;
}

/** 获取点数 (1-9) */
export function getValue(tile: TileCode): number {
  return tile % 10;
}

/** 创建牌编码 */
export function makeTile(suit: Suit, value: number): TileCode {
  return suit * 10 + value;
}

/** 牌编码是否合法 */
export function isValidTile(tile: TileCode): boolean {
  const suit = getSuit(tile);
  const val = getValue(tile);
  return suit >= 0 && suit <= 2 && val >= 1 && val <= 9;
}

/** 牌的中文名 */
export function tileName(tile: TileCode): string {
  const val = getValue(tile);
  const suit = getSuit(tile);
  const numNames = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  return `${numNames[val]}${SuitName[suit]}`;
}

/** 牌的简写名 (如 "1万", "5条") */
export function tileShortName(tile: TileCode): string {
  return `${getValue(tile)}${SuitName[getSuit(tile)]}`;
}

/** 排序手牌 */
export function sortTiles(tiles: TileCode[]): TileCode[] {
  return [...tiles].sort((a, b) => a - b);
}

/**
 * 统计牌的数量 (用数组表示，索引为牌编码)
 * 返回一个 map: tileCode -> count
 */
export function countTiles(tiles: TileCode[]): Map<TileCode, number> {
  const counts = new Map<TileCode, number>();
  for (const t of tiles) {
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  return counts;
}

/**
 * 计算剩余牌池中每种牌的数量
 * @param visibleTiles 所有已可见的牌（自己手牌 + 所有人堂子 + 所有碰杠）
 */
export function getRemainingCounts(visibleTiles: TileCode[]): Map<TileCode, number> {
  const visible = countTiles(visibleTiles);
  const remaining = new Map<TileCode, number>();
  for (const tile of ALL_TILES) {
    remaining.set(tile, TOTAL_PER_TILE - (visible.get(tile) || 0));
  }
  return remaining;
}

/**
 * 收集所有可见的牌（用于计算剩余牌池）
 */
export function collectVisibleTiles(
  hand: TileCode[],
  allDiscards: TileCode[][],
  allMelds: { tile: TileCode; type: string }[][]
): TileCode[] {
  const visible: TileCode[] = [...hand];
  for (const discards of allDiscards) {
    visible.push(...discards);
  }
  for (const melds of allMelds) {
    for (const meld of melds) {
      if (meld.type === 'angang') {
        visible.push(meld.tile, meld.tile, meld.tile, meld.tile);
      } else if (meld.type === 'peng') {
        visible.push(meld.tile, meld.tile, meld.tile);
      } else {
        // minggang, bugang: 4张
        visible.push(meld.tile, meld.tile, meld.tile, meld.tile);
      }
    }
  }
  return visible;
}

// === 鸡牌相关 ===

/** 幺鸡牌编码 (1条) */
export const YAOJI_TILE: TileCode = 11;

/** 黑八牌编码 (8筒) */
export const HEIBA_TILE: TileCode = 28;

/**
 * 获取翻出牌对应的鸡牌 (翻出牌+1，9→1同花色)
 */
export function getChickenTile(revealed: TileCode): TileCode {
  const suit = getSuit(revealed);
  const val = getValue(revealed);
  const chickenVal = val === 9 ? 1 : val + 1;
  return makeTile(suit, chickenVal);
}

/**
 * 获取鸡牌对应的"翻出牌" (鸡牌-1，1→9同花色)
 */
export function getPreviousTile(tile: TileCode): TileCode {
  const suit = getSuit(tile);
  const val = getValue(tile);
  const prevVal = val === 1 ? 9 : val - 1;
  return makeTile(suit, prevVal);
}

/** 判断鸡牌是否为金鸡 (鸡牌点数为1即翻出9，或黑八开启时翻到7筒即8筒) */
export function isGoldenChicken(chickenTile: TileCode, heiba: boolean = false): boolean {
  if (getValue(chickenTile) === 1) return true;
  if (heiba && chickenTile === HEIBA_TILE) return true;
  return false;
}

/** 金鸡每张价值 */
export const GOLDEN_CHICKEN_VALUE = 6;
/** 普通鸡每张价值 */
export const NORMAL_CHICKEN_VALUE = 1;
/** 幺鸡/黑八每张价值 */
export const YAOJI_CHICKEN_VALUE = 3;

/**
 * 鸡牌分析结果
 */
export interface ChickenAnalysis {
  /** 每张牌的每卡鸡期望值 */
  tileChickenValue: Map<TileCode, number>;
  /** 打出一张牌的鸡损失 */
  discardChickenLoss: Map<TileCode, number>;
  /** 已知鸡牌列表 (由滚滚鸡翻出牌推算) */
  knownChickens: TileCode[];
  /** 有包牌风险的牌 (幺鸡/黑八) */
  baopaiRiskTiles: Set<TileCode>;
  /** 手中持有的鸡的总期望值 */
  totalExpectedValue: number;
}

/**
 * 计算手中每张牌的鸡期望信息
 *
 * 鸡价值来源（可叠加）：
 * - 幺鸡 (1条): 永远是鸡，每张3只
 * - 黑八 (8筒): 开启时永远是鸡，每张3只
 * - 滚滚鸡 (已知): 金鸡6只，普通鸡1只
 * - 主鸡 (未知): 概率 × (金鸡6 / 普通1)
 */
export function analyzeChickens(
  hand: TileCode[],
  melds: Meld[],
  remaining: Map<TileCode, number>,
  revealedChickenTiles: TileCode[],
  settings: { mantangji: boolean; heiba: boolean; zhuoji: boolean }
): ChickenAnalysis {
  const handCounts = countTiles(hand);
  const tileChickenValue = new Map<TileCode, number>();
  const discardChickenLoss = new Map<TileCode, number>();
  const baopaiRiskTiles = new Set<TileCode>();

  // 由翻出牌推算已知鸡牌
  const knownChickens = revealedChickenTiles.map(getChickenTile);

  // 牌墙剩余总数
  let totalRemaining = 0;
  for (const [, count] of remaining) {
    totalRemaining += count;
  }

  // 对每种手牌计算鸡价值
  const seen = new Set<TileCode>();
  let totalExpectedValue = 0;

  for (const tile of hand) {
    if (seen.has(tile)) continue;
    seen.add(tile);

    const myHandCount = handCounts.get(tile) || 0;
    let myMeldCount = 0;
    for (const meld of melds) {
      if (meld.tile === tile) {
        myMeldCount += meld.type === 'peng' ? 3 : 4;
      }
    }
    const myTotal = myHandCount + myMeldCount;

    let perCardValue = 0;

    // 1. 幺鸡永远是鸡
    if (tile === YAOJI_TILE && settings.zhuoji) {
      perCardValue += YAOJI_CHICKEN_VALUE;
      baopaiRiskTiles.add(tile);
    }

    // 2. 黑八永远是鸡（如果开启）
    if (tile === HEIBA_TILE && settings.heiba) {
      perCardValue += YAOJI_CHICKEN_VALUE;
      baopaiRiskTiles.add(tile);
    }

    // 3. 滚滚鸡已知鸡（可重复，每次杠都翻一个）
    for (const kc of knownChickens) {
      if (kc === tile) {
        perCardValue += isGoldenChicken(kc, settings.heiba) ? GOLDEN_CHICKEN_VALUE : NORMAL_CHICKEN_VALUE;
      }
    }

    // 4. 主鸡概率（如果翻出 tile-1，则 tile 是主鸡）
    if (totalRemaining > 0 && settings.zhuoji) {
      const prevTile = getPreviousTile(tile);
      const prevRemaining = remaining.get(prevTile) || 0;
      const prob = prevRemaining / totalRemaining;
      const unitValue = isGoldenChicken(tile, settings.heiba) ? GOLDEN_CHICKEN_VALUE : NORMAL_CHICKEN_VALUE;
      perCardValue += prob * unitValue;
    }

    tileChickenValue.set(tile, perCardValue);
    totalExpectedValue += perCardValue * myTotal;

    // 打出损失：满堂鸡时打出也算鸡，损失为0
    if (settings.mantangji) {
      discardChickenLoss.set(tile, 0);
    } else {
      discardChickenLoss.set(tile, perCardValue);
    }
  }

  return {
    tileChickenValue,
    discardChickenLoss,
    knownChickens,
    baopaiRiskTiles,
    totalExpectedValue,
  };
}
