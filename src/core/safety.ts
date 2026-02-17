/**
 * 安全度评估
 *
 * 根据其他三家的堂子、碰杠信息，评估打出某张牌被点炮的风险
 */
import { type TileCode, type Meld, type PlayerState, MeldType, Position } from '../types/majiang';
import { getSuit, getValue, countTiles, ALL_TILES } from './tiles';

/** 风险等级 */
export enum RiskLevel {
  Safe = 'safe',           // 安全（几乎不可能点炮）
  Low = 'low',             // 低风险
  Medium = 'medium',       // 中等风险
  High = 'high',           // 高风险
  Dangerous = 'dangerous', // 极度危险
}

export const RiskLevelName: Record<RiskLevel, string> = {
  [RiskLevel.Safe]: '安全',
  [RiskLevel.Low]: '低',
  [RiskLevel.Medium]: '中',
  [RiskLevel.High]: '高',
  [RiskLevel.Dangerous]: '危险',
};

export interface SafetyAnalysis {
  tile: TileCode;
  riskScore: number;       // 0-100, 越高越危险
  riskLevel: RiskLevel;
  reasons: string[];
  dangerousFor: Position[]; // 对哪些玩家危险
}

/**
 * 评估一张牌的安全度
 */
export function analyzeTileSafety(
  tile: TileCode,
  opponents: PlayerState[],  // 其他三家 (index 1-3)
  remaining: Map<TileCode, number>
): SafetyAnalysis {
  let riskScore = 50; // 基础风险分
  const reasons: string[] = [];
  const dangerousFor: Position[] = [];

  const tileRemaining = remaining.get(tile) || 0;
  const suit = getSuit(tile);
  const val = getValue(tile);

  // === 安全因素 ===

  // 1. 如果这张牌已经出了3张，第4张很安全
  if (tileRemaining <= 0) {
    riskScore = 0;
    reasons.push('已出完');
    return { tile, riskScore, riskLevel: RiskLevel.Safe, reasons, dangerousFor };
  }

  // 2. 检查每个对手的堂子
  for (let i = 0; i < opponents.length; i++) {
    const opp = opponents[i];
    const pos = (i + 1) as Position;
    const oppRisk = analyzeOpponentRisk(tile, opp);
    riskScore += oppRisk.score;
    if (oppRisk.score > 10) {
      dangerousFor.push(pos);
    }
    reasons.push(...oppRisk.reasons.map(r => `${['', '下家', '对家', '上家'][pos]}${r}`));
  }

  // 3. 通用安全/危险因素
  // 生张（没人打过）更危险
  const totalDiscarded = opponents.reduce((sum, opp) => {
    return sum + opp.discards.filter(d => d === tile).length;
  }, 0);
  if (totalDiscarded === 0) {
    riskScore += 10;
    reasons.push('生张（无人打过）');
  } else {
    riskScore -= totalDiscarded * 8;
    reasons.push(`已有${totalDiscarded}张在堂子`);
  }

  // 边张（1、9）通常比较安全
  if (val === 1 || val === 9) {
    riskScore -= 8;
  }

  // 中张（4、5、6）通常比较危险
  if (val >= 4 && val <= 6) {
    riskScore += 5;
  }

  // 规范化
  riskScore = Math.max(0, Math.min(100, riskScore));

  const riskLevel = riskScore < 15 ? RiskLevel.Safe
    : riskScore < 35 ? RiskLevel.Low
    : riskScore < 55 ? RiskLevel.Medium
    : riskScore < 75 ? RiskLevel.High
    : RiskLevel.Dangerous;

  return { tile, riskScore, riskLevel, reasons, dangerousFor };
}

/**
 * 分析某张牌对某个对手的危险度
 */
function analyzeOpponentRisk(
  tile: TileCode,
  opponent: PlayerState
): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];
  const suit = getSuit(tile);
  const val = getValue(tile);

  const discards = opponent.discards;
  const melds = opponent.melds;

  // 1. 对手碰了同花色的牌 → 可能做清一色
  const meldSuits = melds.map(m => getSuit(m.tile));
  const allSameSuit = melds.length >= 2 && meldSuits.every(s => s === suit);
  if (allSameSuit && melds.length >= 2) {
    score += 15;
    reasons.push('可能做清一色');
  }

  // 2. 对手打过的牌中，该花色很少 → 可能留着做清一色
  const oppDiscardSuitCount = discards.filter(d => getSuit(d) === suit).length;
  const totalDiscards = discards.length;
  if (totalDiscards > 5 && oppDiscardSuitCount <= 1) {
    score += 10;
    reasons.push('少打该花色');
  }

  // 3. 对手有碰 → 可能做大对子
  if (melds.filter(m => m.type === MeldType.Peng).length >= 2) {
    score += 5;
    reasons.push('可能做大对子');
  }

  // 4. 对手最近打的牌分析（最后3张）
  const recentDiscards = discards.slice(-3);
  // 如果对手最近打了相邻的牌，说明可能不需要这个区间
  for (const d of recentDiscards) {
    if (getSuit(d) === suit && Math.abs(getValue(d) - val) <= 2) {
      score -= 5; // 打了相邻牌，安全一些
    }
  }

  // 5. 对手打牌数很少（摸到就打的少 → 手牌较好）
  if (totalDiscards < 4 && melds.length === 0) {
    score += 3;
    reasons.push('出牌较少');
  }

  return { score, reasons };
}

/**
 * 批量分析手中所有牌的安全度
 */
export function analyzeHandSafety(
  handTiles: TileCode[],
  opponents: PlayerState[],
  remaining: Map<TileCode, number>
): SafetyAnalysis[] {
  const seen = new Set<TileCode>();
  const results: SafetyAnalysis[] = [];

  for (const tile of handTiles) {
    if (seen.has(tile)) continue;
    seen.add(tile);
    results.push(analyzeTileSafety(tile, opponents, remaining));
  }

  return results;
}
