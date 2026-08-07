import { Card } from '../types';
import { ALL_CARDS } from '../cards';

export const GAME_VERSION = "v1.3.0";

export interface DetailStep {
  stepType: 'DRAFT' | 'ROUTE' | 'ALTAR' | 'EVENT' | 'BATTLE';
  timestamp: number;
  description: string;
  cardName?: string;
  resultText?: string;
}

export interface BattleRecord {
  id: string;
  version: string;
  timestamp: number;
  mode: 'PVE' | 'VERSUS';
  playerType: 'PLAYER' | 'AI';
  result: 'WIN' | 'LOSS';
  floorReached?: number;
  deck: Card[];
  keyCards: string[];
  steps: DetailStep[];
  logsSummary: string[];
}

export interface CardWinStat {
  cardId: string;
  cardName: string;
  winCount: number;
  totalUsage: number;
  winRate: number;
}

export interface SolutionPattern {
  id: string;
  title: string;
  description: string;
  winRate: number;
  keyBeasts: string[];
  recommendedTributeRatio: string;
}

export interface AiKnowledgeBase {
  version: string;
  lastUpdated: number;
  totalGames: number;
  totalWins: number;
  winRate: number;
  topCards: CardWinStat[];
  solutions: SolutionPattern[];
  strategicInsights: string[];
}

const HISTORY_KEY = 'shwy_battle_history';
const KNOWLEDGE_KEY = 'shwy_ai_knowledge_base';
const VERSION_KEY = 'shwy_game_version';

/**
 * Check version and clear old history if version has changed
 */
export function checkAndManageVersion(): void {
  try {
    const storedVersion = localStorage.getItem(VERSION_KEY);
    if (storedVersion !== GAME_VERSION) {
      console.log(`[Version Change] Migrating from ${storedVersion || 'none'} to ${GAME_VERSION}. Clearing old records.`);
      localStorage.removeItem(HISTORY_KEY);
      localStorage.removeItem(KNOWLEDGE_KEY);
      localStorage.setItem(VERSION_KEY, GAME_VERSION);
    }
  } catch (e) {
    console.error("Error managing version store:", e);
  }
}

export function getBattleRecords(): BattleRecord[] {
  checkAndManageVersion();
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const list: BattleRecord[] = JSON.parse(raw);
    return list.filter(r => r.version === GAME_VERSION);
  } catch (e) {
    return [];
  }
}

export function saveBattleRecord(record: Omit<BattleRecord, 'id' | 'version' | 'timestamp'>): BattleRecord {
  checkAndManageVersion();
  const newRecord: BattleRecord = {
    ...record,
    id: 'rec_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
    version: GAME_VERSION,
    timestamp: Date.now()
  };

  const current = getBattleRecords();
  current.unshift(newRecord);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(current.slice(0, 50))); // keep latest 50 records
  } catch (e) {
    console.error("Failed to store battle record:", e);
  }

  // Auto update Knowledge Base
  rebuildAiKnowledgeBase();
  return newRecord;
}

export function clearAllHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(KNOWLEDGE_KEY);
    localStorage.setItem(VERSION_KEY, GAME_VERSION);
  } catch (e) {
    console.error("Failed to clear history:", e);
  }
}

export function getAiKnowledgeBase(): AiKnowledgeBase {
  checkAndManageVersion();
  try {
    const raw = localStorage.getItem(KNOWLEDGE_KEY);
    if (raw) {
      const kb: AiKnowledgeBase = JSON.parse(raw);
      if (kb.version === GAME_VERSION) return kb;
    }
  } catch (e) {}

  return rebuildAiKnowledgeBase();
}

export interface BeastDetailedStat {
  cardId: string;
  cardName: string;
  baseValue: number;
  tribute?: number;
  pickCount: number;     // 选取/加入卡组次数
  pickRate: number;      // 选取率 %
  playCount: number;     // 出场/打出次数
  playRate: number;      // 出场率 %
  winCount: number;      // 包含该牌且获胜局数
  totalGames: number;    // 包含该牌的总局数
  winRate: number;       // 胜率 %
}

export function getBeastDetailedStats(): BeastDetailedStat[] {
  const records = getBattleRecords();
  const totalGames = records.length;
  if (totalGames === 0) {
    return ALL_CARDS.map(c => ({
      cardId: c.id,
      cardName: c.name,
      baseValue: c.baseValue,
      tribute: c.tribute,
      pickCount: 0,
      pickRate: 0,
      playCount: 0,
      playRate: 0,
      winCount: 0,
      totalGames: 0,
      winRate: 0
    }));
  }

  const statMap: Record<string, {
    cardId: string;
    cardName: string;
    baseValue: number;
    tribute?: number;
    pickCount: number;
    playCount: number;
    winCount: number;
    deckGames: number;
  }> = {};

  // Initialize ALL_CARDS
  ALL_CARDS.forEach(c => {
    statMap[c.id] = {
      cardId: c.id,
      cardName: c.name,
      baseValue: c.baseValue,
      tribute: c.tribute,
      pickCount: 0,
      playCount: 0,
      winCount: 0,
      deckGames: 0
    };
  });

  records.forEach(r => {
    const isWin = r.result === 'WIN';
    
    // Picked / Deck stats
    const uniqueInDeck = Array.from(new Set(r.deck.map(c => c.id)));
    uniqueInDeck.forEach(cardId => {
      if (!statMap[cardId]) {
        const cObj = ALL_CARDS.find(ac => ac.id === cardId);
        statMap[cardId] = {
          cardId,
          cardName: cObj ? cObj.name : cardId,
          baseValue: cObj ? cObj.baseValue : 1,
          tribute: cObj?.tribute,
          pickCount: 0,
          playCount: 0,
          winCount: 0,
          deckGames: 0
        };
      }
      statMap[cardId].pickCount += 1;
      statMap[cardId].deckGames += 1;
      if (isWin) statMap[cardId].winCount += 1;
    });

    // Play count stats from steps
    const playedCardNamesInGame = new Set<string>();
    r.steps.forEach(step => {
      ALL_CARDS.forEach(c => {
        if (step.description.includes(c.name) || step.resultText?.includes(c.name)) {
          playedCardNamesInGame.add(c.id);
        }
      });
    });

    playedCardNamesInGame.forEach(cardId => {
      if (statMap[cardId]) {
        statMap[cardId].playCount += 1;
      }
    });
  });

  return Object.values(statMap).map(s => {
    const pickRate = Math.round((s.pickCount / totalGames) * 100);
    const playRate = Math.round((s.playCount / totalGames) * 100);
    const winRate = s.deckGames > 0 ? Math.round((s.winCount / s.deckGames) * 100) : 0;
    return {
      cardId: s.cardId,
      cardName: s.cardName,
      baseValue: s.baseValue,
      tribute: s.tribute,
      pickCount: s.pickCount,
      pickRate,
      playCount: s.playCount,
      playRate,
      winCount: s.winCount,
      totalGames: s.deckGames,
      winRate
    };
  }).sort((a, b) => b.winRate - a.winRate || b.pickRate - a.pickRate);
}

export function getCardAiWeight(cardId: string): number {
  const stats = getBeastDetailedStats();
  const found = stats.find(s => s.cardId === cardId);
  if (!found || found.totalGames < 2) return 1.0; // 默认权重
  // 胜率转换权重 (50% 为 1.0，75% 为 1.5，25% 为 0.5)
  return Math.max(0.2, Math.min(2.0, found.winRate / 50));
}

export function exportBattleRecordsJson(): string {
  const records = getBattleRecords();
  const kb = getAiKnowledgeBase();
  const stats = getBeastDetailedStats();
  return JSON.stringify({
    version: GAME_VERSION,
    exportTime: new Date().toISOString(),
    knowledgeBase: kb,
    cardDetailedStats: stats,
    recentBattleRecords: records
  }, null, 2);
}

export function rebuildAiKnowledgeBase(): AiKnowledgeBase {
  const records = getBattleRecords();
  const wins = records.filter(r => r.result === 'WIN');

  const totalGames = records.length;
  const totalWins = wins.length;
  const overallWinRate = totalGames > 0 ? Math.round((totalWins / totalGames) * 100) : 0;

  // Analyze card win rates
  const cardStatsMap: Record<string, { name: string; wins: number; usages: number }> = {};

  records.forEach(r => {
    const isWin = r.result === 'WIN';
    const uniqueCardsInDeck = Array.from(new Set(r.deck.map(c => c.id)));
    uniqueCardsInDeck.forEach(cardId => {
      const cardObj = r.deck.find(c => c.id === cardId);
      const name = cardObj ? cardObj.name : cardId;
      if (!cardStatsMap[cardId]) {
        cardStatsMap[cardId] = { name, wins: 0, usages: 0 };
      }
      cardStatsMap[cardId].usages += 1;
      if (isWin) cardStatsMap[cardId].wins += 1;
    });
  });

  const topCards: CardWinStat[] = Object.entries(cardStatsMap).map(([cardId, stat]) => ({
    cardId,
    cardName: stat.name,
    winCount: stat.wins,
    totalUsage: stat.usages,
    winRate: stat.usages > 0 ? Math.round((stat.wins / stat.usages) * 100) : 0
  })).sort((a, b) => b.winCount - a.winCount || b.winRate - a.winRate);

  // Derive Solutions / Archetypes
  const solutions: SolutionPattern[] = [
    {
      id: 'sol_tribute_scale',
      title: '阶梯梯次献祭流 (推荐主解法)',
      description: '保留2-3张低星基础异兽作为开局与中盘祭品，在大战前献祭召唤6星以上高威能异兽（如凤凰、九尾狐、饕餮）一击制胜。',
      winRate: totalWins > 0 ? Math.max(75, Math.min(95, overallWinRate + 25)) : 80,
      keyBeasts: ['凤凰', '九尾狐', '饕餮', '白泽'],
      recommendedTributeRatio: '低星(1-2星) : 高星(5星+) = 3 : 2'
    },
    {
      id: 'sol_counter_buff',
      title: '封印与削弱控制流',
      description: '利用麒麟封印敌方效果，或毕方/獙獙调控星级点数，掌控战斗节奏。',
      winRate: totalWins > 0 ? Math.max(65, Math.min(90, overallWinRate + 15)) : 72,
      keyBeasts: ['麒麟', '獙獙', '毕方', '狴犴'],
      recommendedTributeRatio: '控场中星级卡牌为主，配合1-2张献祭垫子'
    },
    {
      id: 'sol_altar_boost',
      title: '神木祭坛极致强化流',
      description: '路线选择优先踏足【神木祭坛】，将低星卡牌强化升星，降低高威能卡牌的祭品门槛。',
      winRate: totalWins > 0 ? Math.max(70, Math.min(88, overallWinRate + 18)) : 78,
      keyBeasts: ['帝江', '乘黄', '长右', '横公鱼'],
      recommendedTributeRatio: '均衡型构筑，注重路线节点收益'
    }
  ];

  const strategicInsights = [
    `当前版本 (${GAME_VERSION}) 核心规则：5星及以上卡牌必须支付祭品才能打出。`,
    `分析历史 ${totalWins} 局胜场：前期切勿过早淘汰所有1星异兽，保留献祭祭品是通关关键。`,
    `地图路线：优先选择【神木祭坛】节点提升卡牌底座点数或获得灵石。`,
    `AI 决策系统已同步该知识库，在选牌与出牌时将自动加权高胜率组合。`
  ];

  const kb: AiKnowledgeBase = {
    version: GAME_VERSION,
    lastUpdated: Date.now(),
    totalGames,
    totalWins,
    winRate: overallWinRate,
    topCards: topCards.slice(0, 8),
    solutions,
    strategicInsights
  };

  try {
    localStorage.setItem(KNOWLEDGE_KEY, JSON.stringify(kb));
  } catch (e) {
    console.error("Failed to save knowledge base:", e);
  }

  return kb;
}
