/**
 * 向听数计算 & 叫听分析
 *
 * 向听数：离听牌还差几步
 *   -1 = 已经胡了
 *    0 = 听牌（叫听）
 *    1 = 差一步听牌
 *    2 = 差两步
 *    ...
 *
 * 叫听分析：打出某张牌后，能听哪些牌
 */
import { type TileCode, type Meld } from '../types/majiang';
import { ALL_TILES, getSuit, getValue } from './tiles';
import { checkWin, isStandardWin, isSevenPairs } from './winning';

/**
 * 检查手牌是否已听牌（0向听）
 * 即存在某张牌，加入后能胡
 * @param handTiles 手中的牌（应为 13 - 3*meldCount 张）
 * @param melds 已有碰杠
 * @param remaining 每种牌的剩余数量
 * @returns 能胡的牌列表
 */
export function getTenpaiTiles(
  handTiles: TileCode[],
  melds: Meld[],
  remaining: Map<TileCode, number>
): TileCode[] {
  const result: TileCode[] = [];
  for (const tile of ALL_TILES) {
    if ((remaining.get(tile) || 0) <= 0) continue;
    const testHand = [...handTiles, tile];
    const winTypes = checkWin(testHand, melds);
    if (winTypes.length > 0) {
      result.push(tile);
    }
  }
  return result;
}

/**
 * 计算听牌的总剩余张数
 */
export function getTenpaiCount(
  tenpaiTiles: TileCode[],
  remaining: Map<TileCode, number>
): number {
  let total = 0;
  for (const tile of tenpaiTiles) {
    total += remaining.get(tile) || 0;
  }
  return total;
}

/**
 * 计算向听数（简化版）
 * 对于标准牌型，使用面子+搭子计数法
 * @param handTiles 手中的牌（13 - 3*meldCount 张）
 * @param melds 已有碰杠
 * @param remaining 每种牌的剩余数量
 */
export function calculateShanten(
  handTiles: TileCode[],
  melds: Meld[],
  remaining: Map<TileCode, number>
): number {
  // 先检查是否已经胡了
  const meldCount = melds.length;
  const expectedForWin = 14 - meldCount * 3;
  if (handTiles.length === expectedForWin) {
    const winTypes = checkWin(handTiles, melds);
    if (winTypes.length > 0) return -1;
  }

  // 检查是否听牌（0向听）
  const expectedForTenpai = 13 - meldCount * 3;
  if (handTiles.length === expectedForTenpai) {
    const tenpai = getTenpaiTiles(handTiles, melds, remaining);
    if (tenpai.length > 0) return 0;
  }

  // 对于更高的向听数，使用估算法
  const stdShanten = calcStandardShanten(handTiles, meldCount);
  const qiduiShanten = meldCount === 0 ? calcQiDuiShanten(handTiles) : 99;

  return Math.min(stdShanten, qiduiShanten);
}

/**
 * 分析打出每张牌后的听牌情况
 * @param handTiles 手中的牌（14 - 3*meldCount 张，即摸牌后的状态）
 * @param melds 已有碰杠
 * @param remaining 每种牌的剩余数量
 */
export function analyzeDiscards(
  handTiles: TileCode[],
  melds: Meld[],
  remaining: Map<TileCode, number>
): Map<TileCode, { tenpaiTiles: TileCode[]; tenpaiCount: number; shanten: number }> {
  const result = new Map<TileCode, { tenpaiTiles: TileCode[]; tenpaiCount: number; shanten: number }>();
  const seen = new Set<TileCode>();

  for (let i = 0; i < handTiles.length; i++) {
    const tile = handTiles[i];
    if (seen.has(tile)) continue;
    seen.add(tile);

    // 模拟打出这张牌
    const afterDiscard = [...handTiles.slice(0, i), ...handTiles.slice(i + 1)];
    // 打出的牌加入已可见牌，调整剩余数
    // 注意：这里不需要调整remaining，因为手牌中的牌本身已经计入visible
    const tenpaiTiles = getTenpaiTiles(afterDiscard, melds, remaining);
    const tenpaiCount = getTenpaiCount(tenpaiTiles, remaining);
    const shanten = tenpaiTiles.length > 0 ? 0 : calculateShanten(afterDiscard, melds, remaining);

    result.set(tile, { tenpaiTiles, tenpaiCount, shanten });
  }

  return result;
}

// ========== 内部辅助 ==========

/**
 * 标准牌型向听数估算
 * 公式：shanten = 8 - 2 * mentsu - taatsu
 * mentsu: 完成的面子数
 * taatsu: 搭子数（对子、两面、嵌张）
 * 但 taatsu + mentsu <= 4, 且雀头另算
 */
function calcStandardShanten(tiles: TileCode[], existingMelds: number): number {
  const counts: number[][] = [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ];
  for (const t of tiles) {
    counts[getSuit(t)][getValue(t)]++;
  }

  let bestShanten = 8 - existingMelds * 2;

  // 尝试有雀头和无雀头两种情况
  // 无雀头
  const { mentsu: m1, taatsu: t1 } = countMentsuTaatsu(counts, 4 - existingMelds);
  let s1 = 8 - existingMelds * 2 - m1 * 2 - t1;
  bestShanten = Math.min(bestShanten, s1);

  // 有雀头
  for (let suit = 0; suit < 3; suit++) {
    for (let val = 1; val <= 9; val++) {
      if (counts[suit][val] >= 2) {
        counts[suit][val] -= 2;
        const { mentsu, taatsu } = countMentsuTaatsu(counts, 4 - existingMelds);
        const s = 8 - existingMelds * 2 - mentsu * 2 - taatsu - 1;
        bestShanten = Math.min(bestShanten, s);
        counts[suit][val] += 2;
      }
    }
  }

  return bestShanten;
}

/**
 * 贪心计数面子和搭子
 */
function countMentsuTaatsu(
  counts: number[][],
  maxMentsu: number
): { mentsu: number; taatsu: number } {
  // 复制计数数组
  const c = counts.map(row => [...row]);

  let mentsu = 0;
  let taatsu = 0;

  // 先提取刻子
  for (let s = 0; s < 3; s++) {
    for (let v = 1; v <= 9; v++) {
      if (c[s][v] >= 3 && mentsu < maxMentsu) {
        c[s][v] -= 3;
        mentsu++;
      }
    }
  }

  // 提取顺子
  for (let s = 0; s < 3; s++) {
    for (let v = 1; v <= 7; v++) {
      while (c[s][v] > 0 && c[s][v + 1] > 0 && c[s][v + 2] > 0 && mentsu < maxMentsu) {
        c[s][v]--;
        c[s][v + 1]--;
        c[s][v + 2]--;
        mentsu++;
      }
    }
  }

  // 提取搭子（对子）
  for (let s = 0; s < 3; s++) {
    for (let v = 1; v <= 9; v++) {
      if (c[s][v] >= 2 && mentsu + taatsu < maxMentsu) {
        c[s][v] -= 2;
        taatsu++;
      }
    }
  }

  // 提取搭子（两面/嵌张）
  for (let s = 0; s < 3; s++) {
    for (let v = 1; v <= 8; v++) {
      if (c[s][v] > 0 && c[s][v + 1] > 0 && mentsu + taatsu < maxMentsu) {
        c[s][v]--;
        c[s][v + 1]--;
        taatsu++;
      }
    }
    for (let v = 1; v <= 7; v++) {
      if (c[s][v] > 0 && c[s][v + 2] > 0 && mentsu + taatsu < maxMentsu) {
        c[s][v]--;
        c[s][v + 2]--;
        taatsu++;
      }
    }
  }

  return { mentsu, taatsu };
}

/**
 * 七对向听数
 */
function calcQiDuiShanten(tiles: TileCode[]): number {
  if (tiles.length < 13) return 99;
  const counts = new Map<TileCode, number>();
  for (const t of tiles) {
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  let pairs = 0;
  for (const count of counts.values()) {
    pairs += Math.floor(count / 2);
  }
  return 6 - pairs; // 需要7对，shanten = 6 - 已有对子数
}
