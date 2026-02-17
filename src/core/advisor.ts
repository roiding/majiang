/**
 * 综合出牌建议系统
 *
 * 结合进攻（胡牌潜力）和防守（点炮风险），给出每张牌的综合评分
 */
import {
  type TileCode,
  type Meld,
  type PlayerState,
  type GameSettings,
  type DiscardAdvice,
  WinType,
  WinTypeMultiplier,
  WinTypeName,
} from '../types/majiang';
import { sortTiles, tileShortName, getRemainingCounts, collectVisibleTiles, analyzeChickens, YAOJI_TILE, HEIBA_TILE } from './tiles';
import { analyzeDiscards } from './shanten';
import { analyzeHandSafety } from './safety';
import { checkWin } from './winning';

/** 风险权重配置 */
const RISK_WEIGHTS: Record<GameSettings['riskPreference'], number> = {
  conservative: 0.7,
  balanced: 0.5,
  aggressive: 0.3,
};

/**
 * 生成出牌建议
 * @param handTiles 当前手牌（摸牌后，14-3*meldCount 张）
 * @param melds 自己的碰杠
 * @param players 所有玩家状态
 * @param settings 规则设置
 * @param revealedChickenTiles 滚滚鸡翻出的牌
 * @returns 按推荐度排序的出牌建议
 */
export function getDiscardAdvice(
  handTiles: TileCode[],
  melds: Meld[],
  players: PlayerState[],
  settings: GameSettings,
  revealedChickenTiles: TileCode[] = []
): DiscardAdvice[] {
  // 收集所有可见牌（含滚滚鸡翻出的牌）
  const allDiscards = players.map(p => p.discards);
  const allMelds = players.map(p => p.melds);
  const visibleTiles = collectVisibleTiles(handTiles, allDiscards, allMelds);
  // 滚滚鸡翻出的牌也是可见的（从牌墙取出）
  visibleTiles.push(...revealedChickenTiles);
  const remaining = getRemainingCounts(visibleTiles);

  // 分析打出每张牌后的听牌情况
  const discardAnalysis = analyzeDiscards(handTiles, melds, remaining);

  // 分析安全度
  const opponents = players.slice(1); // 去掉自己
  const safetyAnalysis = analyzeHandSafety(handTiles, opponents, remaining);
  const safetyMap = new Map(safetyAnalysis.map(s => [s.tile, s]));

  // 风险权重
  const riskWeight = RISK_WEIGHTS[settings.riskPreference];

  // 鸡牌分析
  const chickenAnalysis = settings.zhuoji
    ? analyzeChickens(handTiles, melds, remaining, revealedChickenTiles, settings)
    : null;

  // 对手是否有豆（影响他们能否平胡）
  const opponentsHaveDou = opponents.some(opp =>
    opp.melds.some(m => m.type !== 'peng')
  );

  // 为每张牌打分
  const advices: DiscardAdvice[] = [];
  const seen = new Set<TileCode>();

  for (const tile of handTiles) {
    if (seen.has(tile)) continue;
    seen.add(tile);

    const analysis = discardAnalysis.get(tile);
    const safety = safetyMap.get(tile);

    if (!analysis || !safety) continue;

    // ===进攻分 ===
    let offensiveScore = 0;

    if (analysis.shanten === 0) {
      // 打出后能听牌
      // 听的牌越多越好
      offensiveScore = 30 + analysis.tenpaiCount * 5;

      // 根据听的牌型给额外加分
      for (const tenpaiTile of analysis.tenpaiTiles) {
        const testHand = [...handTiles.filter((t, idx) => {
          // 去掉第一张匹配的tile
          if (t === tile) {
            const firstIdx = handTiles.indexOf(tile);
            return idx !== firstIdx;
          }
          return true;
        }), tenpaiTile];
        const winTypes = checkWin(testHand, melds);
        for (const wt of winTypes) {
          offensiveScore += WinTypeMultiplier[wt] * 2;
        }
      }

      // 限制上界
      offensiveScore = Math.min(100, offensiveScore);
    } else {
      // 打出后不听牌
      // 根据向听数给分，越接近听牌越高
      offensiveScore = Math.max(0, 20 - analysis.shanten * 10);
    }

    // === 防守分 ===
    const defensiveScore = safety.riskScore;

    // === 综合评分 ===
    // 分数越高越推荐打出
    // 进攻分高 → 打出有利
    // 防守分高 → 打出危险
    // 鸡损失 → 打出不利
    let chickenPenalty = 0;
    if (chickenAnalysis) {
      const loss = chickenAnalysis.discardChickenLoss.get(tile) || 0;
      // 鸡损失转换为评分惩罚（每只鸡约3分）
      chickenPenalty = loss * 3;
      // 包牌风险额外惩罚
      if (chickenAnalysis.baopaiRiskTiles.has(tile)) {
        chickenPenalty += 15;
      }
    }
    const score = offensiveScore * (1 - riskWeight) - defensiveScore * riskWeight - chickenPenalty + 50;

    // 生成理由
    const reasons: string[] = [];
    if (analysis.shanten === 0 && analysis.tenpaiTiles.length > 0) {
      reasons.push(`叫听${analysis.tenpaiTiles.map(tileShortName).join('、')}(${analysis.tenpaiCount}张)`);
    }
    if (safety.riskScore < 20) {
      reasons.push('安全');
    } else if (safety.riskScore > 60) {
      reasons.push('有点炮风险');
    }
    if (chickenAnalysis) {
      const loss = chickenAnalysis.discardChickenLoss.get(tile) || 0;
      if (chickenAnalysis.baopaiRiskTiles.has(tile)) {
        reasons.push('包牌风险，慎打');
      } else if (loss >= 3) {
        reasons.push('可能是鸡，慎打');
      } else if (loss > 0 && loss < 1) {
        reasons.push('小概率是鸡');
      }
    }

    advices.push({
      tile,
      score: Math.round(score * 10) / 10,
      offensiveScore: Math.round(offensiveScore * 10) / 10,
      defensiveScore: Math.round(defensiveScore * 10) / 10,
      tenpaiTiles: analysis.tenpaiTiles,
      tenpaiCount: analysis.tenpaiCount,
      shantenAfter: analysis.shanten,
      reason: reasons.join('；'),
    });
  }

  // 按综合分排序（高分优先打出）
  advices.sort((a, b) => b.score - a.score);

  return advices;
}

/**
 * 检查当前手牌是否已经胡了
 */
export function checkCurrentWin(
  handTiles: TileCode[],
  melds: Meld[]
): { isWin: boolean; winTypes: WinType[]; description: string } {
  const winTypes = checkWin(handTiles, melds);
  if (winTypes.length === 0) {
    return { isWin: false, winTypes: [], description: '' };
  }
  const best = winTypes.reduce((a, b) =>
    WinTypeMultiplier[a] >= WinTypeMultiplier[b] ? a : b
  );
  return {
    isWin: true,
    winTypes,
    description: `${WinTypeName[best]}(${WinTypeMultiplier[best]}倍)`,
  };
}
