export interface Card {
  id: string;
  instanceId: string;
  name: string;
  baseValue: number;
  currentValue: number;
  description: string;
  isBasic?: boolean;
  isStartOfBattle?: boolean;
  isContracted?: boolean;
  playedOnce?: boolean;
  tribute?: number;
  isUnlocked?: boolean;
}

export interface Player {
  hp: number;
  maxHp: number;
  hand: Card[];
  discard: Card[];
  pool: Card[];
}

export interface Enemy {
  name: string;
  hp: number;
  maxHp: number;
  hand: Card[];
  discard: Card[];
}

export interface PvePlayer {
  hp: number;
  maxHp: number;
  deck: Card[];
  deckLimit: number;
  lingshi: number;
}

export type PveNodeType = 'INIT_DRAFT' | 'MONSTER' | 'ELITE' | 'ALTAR' | 'EVENT' | 'BOSS';

export interface PveMapNode {
  id: string;
  floor: number;
  lane: number; // 0, 1, or 2 for multi-branch layout
  type: PveNodeType;
  title: string;
  completed: boolean;
  nextIds: string[];
  enemyName?: string;
  enemyHp?: number;
  enemyCards?: Card[];
}

export interface PveSaveData {
  player: PvePlayer;
  currentFloor: number;
  mapNodes: PveMapNode[];
  activeNodeId: string | null;
  phase: string;
}
