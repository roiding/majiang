/**
 * 胡牌判断算法
 *
 * 判断一组牌是否满足胡牌条件：
 * 1. 标准胡：4组面子（顺子/刻子）+ 1对将
 * 2. 七对：7个对子
 * 3. 龙七对：7个对子中有一个四张（龙）
 */
import { type TileCode, type Meld, MeldType, WinType, WinTypeMultiplier } from '../types/majiang';
import { getSuit, getValue, countTiles } from './tiles';

/**
 * 检查是否为标准胡牌型（4面子+1雀头）
 * @param tiles 手中的牌（不含已碰杠的部分）
 * @param meldCount 已有的碰杠数
 */
export function isStandardWin(tiles: TileCode[], meldCount: number): boolean {
  const needed = 4 - meldCount; // 还需要几组面子
  const counts = tileCountArray(tiles);
  return tryRemovePair(counts, needed);
}

/**
 * 检查七对胡牌
 * @param tiles 手中的牌（必须是14张，不含碰杠）
 */
export function isSevenPairs(tiles: TileCode[]): boolean {
  if (tiles.length !== 14) return false;
  const counts = countTiles(tiles);
  for (const count of counts.values()) {
    if (count !== 2 && count !== 4) return false;
  }
  return counts.size >= 7 || // 7个不同的对子
    Array.from(counts.values()).reduce((s, c) => s + Math.floor(c / 2), 0) === 7;
}

/**
 * 检查龙七对（七对中有一个四张）
 */
export function isLongQiDui(tiles: TileCode[]): boolean {
  if (!isSevenPairs(tiles)) return false;
  const counts = countTiles(tiles);
  for (const count of counts.values()) {
    if (count === 4) return true;
  }
  return false;
}

/**
 * 检查是否清一色（所有牌同一花色）
 */
export function isQingYiSe(tiles: TileCode[], melds: Meld[]): boolean {
  const allTiles = [...tiles];
  for (const m of melds) {
    allTiles.push(m.tile);
  }
  if (allTiles.length === 0) return false;
  const suit = getSuit(allTiles[0]);
  return allTiles.every(t => getSuit(t) === suit);
}

/**
 * 检查是否大对子（碰碰胡：所有面子都是刻子/杠，无顺子）
 */
export function isDaDuiZi(tiles: TileCode[], melds: Meld[]): boolean {
  // 已碰杠的都是刻子/杠，满足条件
  // 手中的牌也必须全是刻子+1对
  const counts = countTiles(tiles);
  let pairs = 0;
  for (const count of counts.values()) {
    if (count === 3) continue; // 刻子
    if (count === 2) {
      pairs++;
      if (pairs > 1) return false;
    } else {
      return false; // 有单张或顺子
    }
  }
  return pairs === 1;
}

/**
 * 检查是否单钓（手里只剩1张，碰/杠了4组）
 */
export function isDanDiao(tiles: TileCode[], melds: Meld[]): boolean {
  return tiles.length === 2 && melds.length === 4 &&
    tiles[0] === tiles[1];
}

/**
 * 判断14张牌（手牌+最后摸的/别人出的那张）是否能胡
 * @param handTiles 手中的牌（包含刚摸到的牌，共14-3*meldCount张）
 * @param melds 已有的碰杠
 * @returns 所有满足的牌型
 */
export function checkWin(handTiles: TileCode[], melds: Meld[]): WinType[] {
  const types: WinType[] = [];
  const meldCount = melds.length;
  const tilesCount = handTiles.length;
  const expectedCount = 14 - meldCount * 3;

  if (tilesCount !== expectedCount) return types;

  // 标准胡检查
  if (isStandardWin(handTiles, meldCount)) {
    // 进一步判断是哪种标准胡
    const qys = isQingYiSe(handTiles, melds);
    const ddz = isDaDuiZi(handTiles, melds);
    const dd = isDanDiao(handTiles, melds);

    if (qys && ddz) {
      types.push(WinType.QingDaDui);
    } else if (qys && dd) {
      types.push(WinType.QingDanDiao);
    } else if (qys) {
      types.push(WinType.QingYiSe);
    } else if (ddz) {
      types.push(WinType.DaDuiZi);
    } else if (dd) {
      types.push(WinType.DanDiao);
    } else {
      types.push(WinType.PingHu);
    }
  }

  // 七对检查（必须没有碰杠）
  if (meldCount === 0 && tilesCount === 14) {
    if (isLongQiDui(handTiles)) {
      const qys = isQingYiSe(handTiles, melds);
      if (qys) {
        types.push(WinType.QingLongBei);
      } else {
        types.push(WinType.LongQiDui);
      }
    } else if (isSevenPairs(handTiles)) {
      const qys = isQingYiSe(handTiles, melds);
      if (qys) {
        types.push(WinType.QingQiDui);
      } else {
        types.push(WinType.QiDui);
      }
    }
  }

  return types;
}

/**
 * 获取最高倍数的牌型
 */
export function getBestWinType(types: WinType[]): WinType | null {
  if (types.length === 0) return null;
  return types.reduce((best, t) =>
    WinTypeMultiplier[t] > WinTypeMultiplier[best] ? t : best
  );
}

// ========== 内部辅助函数 ==========

/**
 * 将牌转换为 3x10 的计数数组 (suit 0-2, value 1-9)
 * counts[suit][value] = 数量
 */
function tileCountArray(tiles: TileCode[]): number[][] {
  const counts = [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // 万 (index 0 unused)
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // 条
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // 筒
  ];
  for (const t of tiles) {
    counts[getSuit(t)][getValue(t)]++;
  }
  return counts;
}

/**
 * 尝试选一对雀头，然后检查剩余是否能拆成 needed 组面子
 */
function tryRemovePair(counts: number[][], needed: number): boolean {
  for (let s = 0; s < 3; s++) {
    for (let v = 1; v <= 9; v++) {
      if (counts[s][v] >= 2) {
        counts[s][v] -= 2;
        if (tryRemoveMelds(counts, needed)) {
          counts[s][v] += 2;
          return true;
        }
        counts[s][v] += 2;
      }
    }
  }
  return false;
}

/**
 * 贪心+递归拆面子
 * 从小到大，优先拆顺子（因为刻子可以被顺子替代的情况更多）
 */
function tryRemoveMelds(counts: number[][], needed: number): boolean {
  if (needed === 0) {
    // 检查是否所有牌都用完
    for (let s = 0; s < 3; s++) {
      for (let v = 1; v <= 9; v++) {
        if (counts[s][v] !== 0) return false;
      }
    }
    return true;
  }

  // 找到第一张剩余的牌
  for (let s = 0; s < 3; s++) {
    for (let v = 1; v <= 9; v++) {
      if (counts[s][v] > 0) {
        // 尝试刻子
        if (counts[s][v] >= 3) {
          counts[s][v] -= 3;
          if (tryRemoveMelds(counts, needed - 1)) {
            counts[s][v] += 3;
            return true;
          }
          counts[s][v] += 3;
        }
        // 尝试顺子
        if (v <= 7 && counts[s][v + 1] > 0 && counts[s][v + 2] > 0) {
          counts[s][v]--;
          counts[s][v + 1]--;
          counts[s][v + 2]--;
          if (tryRemoveMelds(counts, needed - 1)) {
            counts[s][v]++;
            counts[s][v + 1]++;
            counts[s][v + 2]++;
            return true;
          }
          counts[s][v]++;
          counts[s][v + 1]++;
          counts[s][v + 2]++;
        }
        // 如果这张牌既不能组刻子也不能组顺子，则失败
        return false;
      }
    }
  }
  return true; // 没有剩余牌
}
