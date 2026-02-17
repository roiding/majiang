/**
 * 贵州捉鸡麻将 - 类型定义
 *
 * 牌编码规则：
 *   万子: 1-9
 *   条子: 11-19
 *   筒子: 21-29
 *
 * 例: 1万=1, 9万=9, 1条=11, 5筒=25
 */

/** 花色 */
export enum Suit {
  Wan = 0,   // 万
  Tiao = 1,  // 条
  Tong = 2,  // 筒
}

/** 花色中文名 */
export const SuitName: Record<Suit, string> = {
  [Suit.Wan]: '万',
  [Suit.Tiao]: '条',
  [Suit.Tong]: '筒',
};

/** 牌编码 (数字) */
export type TileCode = number;

/** 碰杠类型 */
export enum MeldType {
  Peng = 'peng',         // 碰
  MingGang = 'minggang', // 明杠（点豆）- 手里3张，杠别人打出的1张
  AnGang = 'angang',     // 暗杠（闷豆）- 自己有4张
  BuGang = 'bugang',     // 补杠/转弯杠（爬坡豆）- 碰后摸到第4张
}

/** 一组碰/杠 */
export interface Meld {
  type: MeldType;
  tile: TileCode;        // 碰/杠的是哪张牌
  from?: number;         // 碰的来源玩家 (0-3)，暗杠无来源
}

/** 玩家位置 */
export enum Position {
  Self = 0,    // 自己
  Right = 1,   // 下家（右）
  Opposite = 2,// 对家
  Left = 3,    // 上家（左）
}

export const PositionName: Record<Position, string> = {
  [Position.Self]: '自己',
  [Position.Right]: '下家',
  [Position.Opposite]: '对家',
  [Position.Left]: '上家',
};

/** 单个玩家状态 */
export interface PlayerState {
  hand: TileCode[];      // 手牌（仅自己有值，其他玩家为空）
  discards: TileCode[];  // 堂子（打出的牌，按时间顺序）
  melds: Meld[];         // 碰杠记录
}

/** 操作类型 */
export enum ActionType {
  Draw = 'draw',           // 摸牌
  Discard = 'discard',     // 打出
  Peng = 'peng',           // 碰
  MingGang = 'minggang',   // 明杠
  AnGang = 'angang',       // 暗杠
  BuGang = 'bugang',       // 转弯杠
}

/** 一次操作记录 */
export interface Action {
  player: Position;
  type: ActionType;
  tile: TileCode;
  from?: Position;         // 碰的来源
}

/** 胡牌牌型 */
export enum WinType {
  PingHu = 'pinghu',             // 平胡 1x
  BaoTing = 'baoting',           // 报听 10x（起手听或摸打一张后听）
  DaDuiZi = 'daduizi',           // 大对子 5x
  QiDui = 'qidui',               // 七对 10x
  QingYiSe = 'qingyise',         // 清一色 10x
  DanDiao = 'dandiao',           // 单钓 10x
  QingDaDui = 'qingdadui',       // 清大对 15x
  LongQiDui = 'longqidui',       // 龙七对 20x
  QingQiDui = 'qingqidui',       // 清七对 20x
  QingDanDiao = 'qingdandiao',   // 清单钓 20x
  DiHu = 'dihu',                 // 地胡 20x
  TianHu = 'tianhu',             // 天胡 30x
  QingLongBei = 'qinglongbei',   // 清龙背 30x
}

/** 牌型对应倍数 */
export const WinTypeMultiplier: Record<WinType, number> = {
  [WinType.PingHu]: 1,
  [WinType.BaoTing]: 10,
  [WinType.DaDuiZi]: 5,
  [WinType.QiDui]: 10,
  [WinType.QingYiSe]: 10,
  [WinType.DanDiao]: 10,
  [WinType.QingDaDui]: 15,
  [WinType.LongQiDui]: 20,
  [WinType.QingQiDui]: 20,
  [WinType.QingDanDiao]: 20,
  [WinType.DiHu]: 20,
  [WinType.TianHu]: 30,
  [WinType.QingLongBei]: 30,
};

/** 牌型中文名 */
export const WinTypeName: Record<WinType, string> = {
  [WinType.PingHu]: '平胡',
  [WinType.BaoTing]: '报听',
  [WinType.DaDuiZi]: '大对子',
  [WinType.QiDui]: '七对',
  [WinType.QingYiSe]: '清一色',
  [WinType.DanDiao]: '单钓',
  [WinType.QingDaDui]: '清大对',
  [WinType.LongQiDui]: '龙七对',
  [WinType.QingQiDui]: '清七对',
  [WinType.QingDanDiao]: '清单钓',
  [WinType.DiHu]: '地胡',
  [WinType.TianHu]: '天胡',
  [WinType.QingLongBei]: '清龙背',
};

/** 规则开关配置 */
export interface GameSettings {
  zhuoji: boolean;         // 是否捉鸡
  mantangji: boolean;      // 是否满堂鸡
  gungunji: boolean;       // 是否滚滚鸡
  heiba: boolean;          // 是否黑八（8筒永远是鸡）
  baoting: boolean;        // 是否允许报听
  riskPreference: 'conservative' | 'balanced' | 'aggressive';
}

/** 默认规则 */
export const DEFAULT_SETTINGS: GameSettings = {
  zhuoji: true,
  mantangji: false,
  gungunji: false,
  heiba: false,
  baoting: true,
  riskPreference: 'balanced',
};

/** 出牌建议 */
export interface DiscardAdvice {
  tile: TileCode;
  score: number;           // 综合评分（越高越推荐打出）
  offensiveScore: number;  // 进攻分
  defensiveScore: number;  // 防守分（越高越危险）
  tenpaiTiles: TileCode[]; // 打出后听的牌
  tenpaiCount: number;     // 听牌的总剩余张数
  shantenAfter: number;    // 打出后的向听数
  reason: string;          // 推荐理由
}

/** 实时操作提示 */
export enum HintType {
  CanPeng = 'can-peng',         // 可以碰
  CanMingGang = 'can-minggang', // 可以明杠
  CanAnGang = 'can-angang',     // 可以暗杠
  CanBuGang = 'can-bugang',     // 可以转弯杠
  CanHu = 'can-hu',             // 可以胡
  CanBaoTing = 'can-baoting',   // 可以报听
  NeedDiscard = 'need-discard', // 需要出牌
  HandAnalysis = 'hand-analysis', // 手牌分析（向听数、听牌等）
}

export interface Hint {
  type: HintType;
  tile: TileCode;
  from?: Position;       // 来源玩家
  description: string;
  winTypes?: WinType[];  // 如果是胡牌提示，包含牌型
}

/** 当前阶段 - 告诉用户现在该干什么 */
export enum GamePhase {
  Init = 'init',                   // 初始化手牌
  WaitOpponent = 'wait-opponent',  // 等待对手操作（出牌/碰/杠）
  SelfDraw = 'self-draw',         // 自己摸牌
  SelfDiscard = 'self-discard',   // 自己出牌
  OpponentDiscard = 'opp-discard',// 对手刚出牌，检查能否碰/胡
}

/** 游戏全局状态 */
export interface GameState {
  players: PlayerState[];
  actions: Action[];        // 操作历史
  settings: GameSettings;
  round: number;            // 当前轮数（自己摸打的次数）
  phase: GamePhase;         // 当前阶段
  lastDiscard?: { player: Position; tile: TileCode }; // 最近一张打出的牌
  baoTing: boolean;         // 自己是否已报听
  canBaoTing: boolean;      // 当前是否可以报听（起手或摸打1张后听牌）
  revealedChickenTiles: TileCode[]; // 滚滚鸡翻出的牌（用户输入）
}
