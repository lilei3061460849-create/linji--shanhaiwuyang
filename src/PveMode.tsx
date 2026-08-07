import React, { useState, useEffect } from 'react';
import { Card, PvePlayer, PveMapNode } from './types';
import { BASIC_BEASTS, ALIEN_BEASTS } from './cards';
import { cloneCard } from './utils';
import PveMap from './PveMap';
import PveAltar from './PveAltar';
import PveEventModal from './PveEventModal';
import PveRewardModal from './PveRewardModal';
import PveBattle from './PveBattle';
import AiKnowledgeModal from './AiKnowledgeModal';
import { X, Layers, Flame, Sparkles, RefreshCw, Trophy, Skull, Save, Heart, Coins, Shield, BrainCircuit } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { saveBattleRecord, getAiKnowledgeBase, DetailStep } from './utils/historyStore';

interface PveModeProps {
  onExit: () => void;
}

type PvePhase = 'MAP' | 'BATTLE' | 'REWARD' | 'ALTAR' | 'EVENT' | 'VICTORY' | 'GAMEOVER' | 'DRAFT_INITIAL';

const SAVE_KEY = 'shwy_pve_save_v2';

function generateRandomPveMap(): PveMapNode[] {
  const nodes: PveMapNode[] = [];

  // Mandatory Altar Floors: Floor 3 and Floor 8 (guarantees at least 2 Altars on any path)
  // Optional Altar Floors: Floor 5 and Floor 10 (guarantees at most 4 Altars on any path)
  const mandatoryAltarFloors = new Set<number>([3, 8]);
  const optionalAltarFloors = new Set<number>([5, 10]);

  // Floor 0: Initial Contract Node
  nodes.push({
    id: 'f0_l0',
    floor: 0,
    lane: 0,
    type: 'INIT_DRAFT',
    title: '契约',
    completed: false,
    nextIds: [],
  });

  const monsterTemplates = [
    { name: '山异 · 乘黄' },
    { name: '凶物 · 长右' },
    { name: '怪鸟 · 鸩毒' },
    { name: '深潭 · 横公鱼' },
    { name: '凶兽 · 鹿蜀' },
    { name: '林妖 · 獓狠' },
    { name: '上古 · 饕餮' },
    { name: '大凶 · 朱厌' },
    { name: '天兽 · 麒麟兽' },
  ];

  const bosses = [
    { name: '山海霸主 · 帝江魔尊' },
    { name: '魔神 · 蚩尤真身' },
    { name: '混沌 · 上古混沌兽' },
  ];

  const boss = bosses[Math.floor(Math.random() * bosses.length)];
  const bossHandCount = 3 + Math.ceil(12 / 2);
  const bossCards = [...ALIEN_BEASTS, ...BASIC_BEASTS].sort(() => Math.random() - 0.5).slice(0, bossHandCount).map(cloneCard);

  // Floor 12: Boss (1 node)
  nodes.push({
    id: 'f12_l0',
    floor: 12,
    lane: 0,
    type: 'BOSS',
    title: 'BOSS',
    completed: false,
    nextIds: [],
    enemyName: boss.name,
    enemyHp: bossCards.length + 4, // 怪物生命及上限 = 手牌数量 + 4
    enemyCards: bossCards,
  });

  // Floors 1 to 11 (each floor has 4 to 7 nodes)
  for (let f = 1; f <= 11; f++) {
    const numNodes = Math.floor(Math.random() * 4) + 4; // 4 to 7
    const floorMonsterPool = [...monsterTemplates].sort(() => Math.random() - 0.5);

    for (let l = 0; l < numNodes; l++) {
      const id = `f${f}_l${l}`;
      let type: PveMapNode['type'] = 'MONSTER';
      let title = '战斗';
      let enemyName: string | undefined;
      let enemyHp: number | undefined;
      let enemyCards: Card[] | undefined;

      // 1. Mandatory Altar floors: all nodes on floor 3 and floor 8 are ALTAR
      if (mandatoryAltarFloors.has(f)) {
        type = 'ALTAR';
        title = '祭坛';
      }
      // 2. Optional Altar floors: lane 1 and lane 2 on floor 5 and 10 are ALTAR
      else if (optionalAltarFloors.has(f) && (l === 1 || l === 2)) {
        type = 'ALTAR';
        title = '祭坛';
      }
      else if ((f === 5 || f === 9) && (l === 0 || l === numNodes - 1)) {
        type = 'ELITE';
        title = '精英';
        const template = monsterTemplates[f === 5 ? 6 : 7];
        enemyName = '精英 · ' + template.name;
        const eliteHandCount = 3 + Math.ceil(f / 2);
        enemyCards = [...ALIEN_BEASTS, ...BASIC_BEASTS]
          .sort(() => Math.random() - 0.5)
          .slice(0, eliteHandCount)
          .map(cloneCard);
        enemyHp = enemyCards.length + 4;
      } else if (l % 3 === 2 && Math.random() < 0.35) {
        type = 'EVENT';
        title = '奇遇';
      } else {
        type = 'MONSTER';
        title = '战斗';
        const template = floorMonsterPool[l % floorMonsterPool.length];
        enemyName = template.name;

        // 前期难度平滑：第 1-3 层敌人限制星级与卡牌，防止开局死亡
        if (f === 1) {
          const easyBeasts = ALIEN_BEASTS.filter(c => c.baseValue <= 2);
          const f1Pool = [...easyBeasts, ...BASIC_BEASTS].sort(() => Math.random() - 0.5);
          enemyCards = f1Pool.slice(0, 2).map(cloneCard);
          enemyHp = 3; // 第 1 层怪物只需 3 点生命
        } else if (f <= 3) {
          const easyBeasts = ALIEN_BEASTS.filter(c => c.baseValue <= 3);
          const fPool = [...easyBeasts, ...BASIC_BEASTS].sort(() => Math.random() - 0.5);
          enemyCards = fPool.slice(0, 3).map(cloneCard);
          enemyHp = 4; // 第 2-3 层怪物 4 点生命
        } else {
          const monsterHandCount = 3 + Math.ceil(f / 2);
          enemyCards = [...ALIEN_BEASTS, ...BASIC_BEASTS]
            .sort(() => Math.random() - 0.5)
            .slice(0, monsterHandCount)
            .map(cloneCard);
          enemyHp = enemyCards.length + 2;
        }
      }

      nodes.push({
        id,
        floor: f,
        lane: l,
        type,
        title,
        completed: false,
        nextIds: [],
        enemyName,
        enemyHp,
        enemyCards,
      });
    }
  }

  // Connect paths: Floor 0 -> Floor 1
  const f0Node = nodes.find(n => n.floor === 0)!;
  const f1Nodes = nodes.filter(n => n.floor === 1);
  f0Node.nextIds = f1Nodes.map(n => n.id);

  // Connect paths: Floor F -> F+1 (Floors 1 to 11)
  for (let f = 1; f < 12; f++) {
    const currentNodes = nodes.filter(n => n.floor === f);
    const nextNodes = nodes.filter(n => n.floor === f + 1);

    currentNodes.forEach(cn => {
      const ratioC = currentNodes.length > 1 ? cn.lane / (currentNodes.length - 1) : 0.5;

      const sortedNext = [...nextNodes].sort((a, b) => {
        const ratioA = nextNodes.length > 1 ? a.lane / (nextNodes.length - 1) : 0.5;
        const ratioB = nextNodes.length > 1 ? b.lane / (nextNodes.length - 1) : 0.5;
        return Math.abs(ratioC - ratioA) - Math.abs(ratioC - ratioB);
      });

      const connectCount = Math.min(nextNodes.length, Math.floor(Math.random() * 2) + 1);
      const toConnect = sortedNext.slice(0, connectCount);
      toConnect.forEach(tn => {
        if (!cn.nextIds.includes(tn.id)) cn.nextIds.push(tn.id);
      });
    });

    nextNodes.forEach(nn => {
      const hasIncoming = currentNodes.some(cn => cn.nextIds.includes(nn.id));
      if (!hasIncoming) {
        const ratioN = nextNodes.length > 1 ? nn.lane / (nextNodes.length - 1) : 0.5;
        let closestC = currentNodes[0];
        let minDist = 999;
        currentNodes.forEach(cn => {
          const ratioC = currentNodes.length > 1 ? cn.lane / (currentNodes.length - 1) : 0.5;
          const dist = Math.abs(ratioC - ratioN);
          if (dist < minDist) {
            minDist = dist;
            closestC = cn;
          }
        });
        closestC.nextIds.push(nn.id);
      }
    });
  }

  return nodes;
}

export default function PveMode({ onExit }: PveModeProps) {
  const [player, setPlayer] = useState<PvePlayer>(() => {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.player) return parsed.player;
      }
    } catch (e) {
      console.error('Failed to load save', e);
    }
    return {
      hp: 25,
      maxHp: 25,
      deck: [],
      deckLimit: 6,
      lingshi: 30,
    };
  });

  const [showKnowledgeModal, setShowKnowledgeModal] = useState<boolean>(false);

  const [currentFloor, setCurrentFloor] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.currentFloor !== undefined) return parsed.currentFloor;
      }
    } catch (e) {}
    return 0;
  });

  const [isAutoAi, setIsAutoAi] = useState(false);
  const [activeNode, setActiveNode] = useState<PveMapNode | null>(null);
  const [phase, setPhase] = useState<PvePhase>('MAP');
  const [showDeckModal, setShowDeckModal] = useState(false);
  const [hasSave, setHasSave] = useState(false);

  // Initial Beast Drafting State
  const [draftStep, setDraftStep] = useState<number>(1);
  const [draftChoices, setDraftChoices] = useState<Card[]>([]);
  const [draftedDeck, setDraftedDeck] = useState<Card[]>([]);

  // Rewards State
  const [rewardLingshi, setRewardLingshi] = useState(30);
  const [offeredBeasts, setOfferedBeasts] = useState<Card[]>([]);

  const [mapNodes, setMapNodes] = useState<PveMapNode[]>(() => {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.mapNodes && parsed.mapNodes.length > 0) return parsed.mapNodes;
      }
    } catch (e) {}
    return generateRandomPveMap();
  });

  // Auto AI Orchestration for PveMode
  useEffect(() => {
    if (!isAutoAi) return;

    if (phase === 'DRAFT_INITIAL' && draftChoices.length > 0) {
      const timer = setTimeout(() => {
        // 智能均衡选牌：兼顾基础星级与祭品代价，避免连拿 3 张高祭品神兽导致手牌卡死
        const sorted = [...draftChoices].sort((a, b) => {
          const scoreA = a.baseValue - (a.tribute || 0) * 1.8;
          const scoreB = b.baseValue - (b.tribute || 0) * 1.8;
          return scoreB - scoreA;
        });
        handleSelectDraftBeast(sorted[0]);
      }, 500);
      return () => clearTimeout(timer);
    }

    if (phase === 'MAP') {
      const isSelectable = (node: PveMapNode) => {
        if (node.completed) return false;
        if (node.floor === 0) return true;
        if (node.floor === currentFloor) {
          if (currentFloor === 1) {
            return mapNodes.some(n => n.floor === 0 && n.completed) || true;
          }
          const prevFloorNodes = mapNodes.filter(n => n.floor === currentFloor - 1 && n.completed);
          if (prevFloorNodes.length === 0) return true;
          return prevFloorNodes.some(pn => pn.nextIds.includes(node.id));
        }
        return false;
      };

      const candidates = mapNodes.filter(n => isSelectable(n));
      if (candidates.length > 0) {
        const timer = setTimeout(() => {
          // Priority: BOSS > ALTAR > ELITE > EVENT > MONSTER
          // AI 智能偏好祭坛，确保 AI 会积极选择祭坛进行加成与修整
          candidates.sort((a, b) => {
            const needAltar = player.hp < player.maxHp || player.lingshi >= 35 || player.deck.length > 0;
            const p = {
              BOSS: 6,
              ALTAR: needAltar ? 5 : 3.5,
              ELITE: 4,
              EVENT: 3,
              MONSTER: 2,
              INIT_DRAFT: 0
            };
            return (p[b.type] || 0) - (p[a.type] || 0);
          });
          handleSelectMapNode(candidates[0]);
        }, 600);
        return () => clearTimeout(timer);
      }
    }

    if (phase === 'EVENT') {
      const timer = setTimeout(() => {
        handleLeaveAltarOrEvent();
      }, 600);
      return () => clearTimeout(timer);
    }

    if (phase === 'REWARD') {
      const timer = setTimeout(() => {
        if (offeredBeasts.length > 0 && player.deck.length < player.deckLimit) {
          const highTributeInDeck = player.deck.filter(c => (c.tribute || 0) >= 2).length;
          // 若卡组已有 2 只以上高祭品异兽，过滤掉高祭品异兽，防止卡组暴毙
          const suitable = offeredBeasts.filter(c => highTributeInDeck < 2 || (c.tribute || 0) < 2);
          if (suitable.length > 0) {
            const sorted = [...suitable].sort((a, b) => b.baseValue - a.baseValue);
            handleRecruitBeast(sorted[0]);
          } else {
            handleSkipReward();
          }
        } else {
          handleSkipReward();
        }
      }, 600);
      return () => clearTimeout(timer);
    }

    if (phase === 'GAMEOVER' || phase === 'VICTORY') {
      const timer = setTimeout(() => {
        restartGame();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isAutoAi, phase, draftChoices, mapNodes, currentFloor, offeredBeasts, player.deck.length]);

  // Global AI Watchdog: 10-second Inactivity Timeout -> End Game and Record Reason
  const lastAiModeActivityRef = React.useRef(Date.now());
  React.useEffect(() => {
    lastAiModeActivityRef.current = Date.now();
  }, [phase, activeNode, currentFloor, draftStep, offeredBeasts, player.hp, player.deck.length, isAutoAi]);

  React.useEffect(() => {
    if (!isAutoAi || phase === 'BATTLE') return;

    const interval = setInterval(() => {
      if (Date.now() - lastAiModeActivityRef.current >= 10000) {
        const reason = `AI 托管在探索阶段 [${phase}] 超过 10 秒无有效可执行动作（状态无响应）`;
        addRunStep('ROUTE', `⚠️ [AI 托管超时防呆] ${reason}，判定防呆失败并终止游历！`);
        setIsAutoAi(false);
        setPhase('GAMEOVER');
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isAutoAi, phase]);

  const generateDraftChoices = () => {
    // 禁止开局出现需要 3 份及以上祭品的异兽，防止卡手无法出牌
    const available = ALIEN_BEASTS.filter(c => !c.tribute || c.tribute < 3);
    const shuffled = [...available].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3).map(cloneCard);
  };

  useEffect(() => {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) {
      setHasSave(true);
    } else {
      setHasSave(false);
    }
  }, []);

  const [runSteps, setRunSteps] = useState<DetailStep[]>([]);

  const addRunStep = (type: DetailStep['stepType'], description: string, resultText?: string) => {
    setRunSteps(prev => [...prev, {
      stepType: type,
      timestamp: Date.now(),
      description,
      resultText
    }]);
  };

  const handleSelectDraftBeast = (card: Card) => {
    const newDraftDeck = [...draftedDeck, cloneCard(card)];
    addRunStep('DRAFT', `缔结初始异兽契约：获得了【${card.name} (${card.baseValue}★)】`);
    if (draftStep < 3) {
      setDraftedDeck(newDraftDeck);
      setDraftStep(draftStep + 1);
      setDraftChoices(generateDraftChoices());
    } else {
      const basic1 = BASIC_BEASTS.find(c => c.baseValue === 1) || BASIC_BEASTS[0];
      const basic2 = BASIC_BEASTS.find(c => c.baseValue === 2) || BASIC_BEASTS[1];
      const finalDeck = [
        ...newDraftDeck,
        cloneCard(basic1),
        cloneCard(basic2)
      ];
      addRunStep('DRAFT', `开局契约完成：获得 3 只异兽并额外加入 1 星【${basic1.name}】与 2 星【${basic2.name}】基础魂兽！`);

      const biyiCount = finalDeck.filter(c => c.id === 'biyi').length;
      const newP = {
        ...player,
        deck: finalDeck,
        deckLimit: Math.max(1, player.deckLimit - biyiCount)
      };
      const updatedNodes = mapNodes.map(n =>
        n.floor === 0 ? { ...n, completed: true } : n
      );
      setPlayer(newP);
      setCurrentFloor(1);
      setActiveNode(null);
      setMapNodes(updatedNodes);
      setPhase('MAP');
      saveGame(newP, updatedNodes, 1);
    }
  };

  // Save game state
  const saveGame = (updatedPlayer = player, updatedNodes = mapNodes, floor = currentFloor) => {
    try {
      const saveData = {
        player: updatedPlayer,
        currentFloor: floor,
        mapNodes: updatedNodes,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
      setHasSave(true);
    } catch (e) {
      console.error('Failed to save game', e);
    }
  };

  const clearSave = () => {
    try {
      localStorage.removeItem(SAVE_KEY);
      setHasSave(false);
    } catch (e) {}
  };

  const handleSelectMapNode = (node: PveMapNode) => {
    setActiveNode(node);
    addRunStep('ROUTE', `踏入第 ${node.floor} 层节点：【${node.title}】 (${node.enemyName || '未知事项'})`);

    if (node.type === 'INIT_DRAFT') {
      setDraftStep(1);
      setDraftChoices(generateDraftChoices());
      setDraftedDeck([]);
      setPhase('DRAFT_INITIAL');
    } else if (node.type === 'MONSTER' || node.type === 'ELITE' || node.type === 'BOSS') {
      setPhase('BATTLE');
    } else if (node.type === 'ALTAR') {
      setPhase('ALTAR');
    } else if (node.type === 'EVENT') {
      setPhase('EVENT');
    }
  };

  const handleBattleEnd = (result: { victory: boolean; updatedPlayer: PvePlayer }) => {
    setPlayer(result.updatedPlayer);

    if (!result.victory) {
      addRunStep('BATTLE', `在第 ${currentFloor} 层于【${activeNode?.enemyName || '强敌'}】面前败北`, '挑战失败');
      saveBattleRecord({
        mode: 'PVE',
        playerType: 'PLAYER',
        result: 'LOSS',
        floorReached: currentFloor,
        deck: result.updatedPlayer.deck,
        keyCards: result.updatedPlayer.deck.filter(c => c.baseValue >= 5).map(c => c.name),
        steps: [...runSteps, {
          stepType: 'BATTLE',
          timestamp: Date.now(),
          description: `于第 ${currentFloor} 层【${activeNode?.enemyName || '敌人'}】战斗中力竭倒下`,
          resultText: '败北'
        }],
        logsSummary: runSteps.map(s => s.description)
      });
      clearSave();
      setPhase('GAMEOVER');
      return;
    }

    addRunStep('BATTLE', `击败了第 ${currentFloor} 层强敌【${activeNode?.enemyName}】`, '胜利胜出');

    let nextNodes = mapNodes;
    if (activeNode) {
      nextNodes = mapNodes.map(n => (n.id === activeNode.id ? { ...n, completed: true } : n));
      setMapNodes(nextNodes);
    }

    saveGame(result.updatedPlayer, nextNodes, currentFloor);

    let lingshiGained = 30;
    if (activeNode?.type === 'ELITE') lingshiGained = 60;
    if (activeNode?.type === 'BOSS') lingshiGained = 100;

    const shuffled = [...ALIEN_BEASTS].sort(() => Math.random() - 0.5);
    const candidateBeasts = shuffled.slice(0, 3).map(cloneCard);

    setRewardLingshi(lingshiGained);
    setOfferedBeasts(candidateBeasts);
    setPhase('REWARD');
  };

  const handleRecruitBeast = (beast: Card) => {
    if (player.deck.length >= player.deckLimit) return;

    const newP = {
      ...player,
      lingshi: player.lingshi + rewardLingshi,
      deck: [...player.deck, cloneCard(beast)],
      deckLimit: beast.id === 'biyi' ? Math.max(1, player.deckLimit - 1) : player.deckLimit,
    };
    setPlayer(newP);

    finishNodeAndReturnToMap(newP);
  };

  const handleSkipReward = () => {
    const newP = {
      ...player,
      lingshi: player.lingshi + rewardLingshi,
    };
    setPlayer(newP);

    finishNodeAndReturnToMap(newP);
  };

  const finishNodeAndReturnToMap = (updatedP = player) => {
    if (activeNode?.type === 'BOSS') {
      const finalSteps = [...runSteps, {
        stepType: 'BATTLE' as const,
        timestamp: Date.now(),
        description: `击败了终极 BOSS 【${activeNode.enemyName}】，成功通关山海游历！`,
        resultText: '大获全胜'
      }];
      saveBattleRecord({
        mode: 'PVE',
        playerType: 'PLAYER',
        result: 'WIN',
        floorReached: 12,
        deck: updatedP.deck,
        keyCards: updatedP.deck.filter(c => c.baseValue >= 5).map(c => c.name),
        steps: finalSteps,
        logsSummary: finalSteps.map(s => s.description)
      });
      clearSave();
      setPhase('VICTORY');
      return;
    }

    let nextFloor = currentFloor;
    if (activeNode) {
      nextFloor = activeNode.floor + 1;
      setCurrentFloor(nextFloor);
    }
    setActiveNode(null);
    setPhase('MAP');

    saveGame(updatedP, mapNodes, nextFloor);
  };

  const handleLeaveAltarOrEvent = () => {
    let nextNodes = mapNodes;
    let nextFloor = currentFloor;

    if (activeNode) {
      nextNodes = mapNodes.map(n => (n.id === activeNode.id ? { ...n, completed: true } : n));
      setMapNodes(nextNodes);
      nextFloor = activeNode.floor + 1;
      setCurrentFloor(nextFloor);
    }

    setActiveNode(null);
    setPhase('MAP');

    saveGame(player, nextNodes, nextFloor);
  };

  const restartGame = () => {
    if (phase !== 'GAMEOVER' && phase !== 'VICTORY' && player.deck.length > 0) {
      saveBattleRecord({
        mode: 'PVE',
        playerType: 'PLAYER',
        result: 'LOSS',
        floorReached: currentFloor,
        deck: player.deck,
        keyCards: player.deck.filter(c => c.baseValue >= 5).map(c => c.name),
        steps: [...runSteps, {
          stepType: 'ROUTE',
          timestamp: Date.now(),
          description: `在中途第 ${currentFloor} 层主动放弃本次试炼游历`,
          resultText: '撤退'
        }],
        logsSummary: runSteps.map(s => s.description)
      });
    }
    clearSave();
    const newP = {
      hp: 25,
      maxHp: 25,
      deck: [],
      deckLimit: 6,
      lingshi: 30,
    };
    const newMap = generateRandomPveMap();
    setPlayer(newP);
    setCurrentFloor(0);
    setActiveNode(null);
    setMapNodes(newMap);
    setPhase('MAP');
    setRunSteps([]);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-stone-900 text-stone-100 relative overflow-hidden">
      {/* Top Header Controls */}
      <div className="bg-stone-950 border-b border-stone-800 px-6 py-2.5 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 bg-stone-900 border border-stone-800 px-3.5 py-1.5 rounded-xl shadow-inner">
            <div className="flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-red-500 fill-red-500/20" />
              <span className="text-xs font-bold text-stone-400">生命</span>
              <span className="text-sm font-black text-red-400">{player.hp}<span className="text-stone-500 font-normal text-xs">/{player.maxHp}</span></span>
            </div>

            <div className="w-[1px] h-4 bg-stone-800" />

            <div className="flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-stone-400">灵石</span>
              <span className="text-sm font-black text-amber-400">{player.lingshi}</span>
            </div>

            <div className="w-[1px] h-4 bg-stone-800" />

            <div className="flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-purple-400" />
              <span className="text-xs font-bold text-stone-400">卡组</span>
              <span className="text-sm font-black text-purple-300">{player.deck.length}<span className="text-stone-500 font-normal text-xs">/{player.deckLimit}</span></span>
            </div>
          </div>

          {/* AI Knowledge Base Live Status Button */}
          {(() => {
            const kb = getAiKnowledgeBase();
            return (
              <button
                onClick={() => setShowKnowledgeModal(true)}
                className="flex items-center gap-1.5 text-[11px] text-blue-300 hover:text-white bg-blue-950/70 hover:bg-blue-900 border border-blue-800/80 px-2.5 py-1 rounded-xl shadow-sm transition-all cursor-pointer active:scale-95"
                title="点击查看 AI 知识库、战报 JSON 导出与难度调试"
              >
                <BrainCircuit className="w-3.5 h-3.5 text-blue-400" />
                <span>知识库: <strong className="text-white">{kb.totalGames}</strong> 局学习 (胜率 <strong className="text-emerald-400">{kb.winRate}%</strong>) [点击查看/导出]</span>
              </button>
            );
          })()}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAutoAi(prev => !prev)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 border shadow-md active:scale-95 ${
              isAutoAi
                ? 'bg-amber-500 text-stone-950 border-amber-400 animate-pulse font-black'
                : 'bg-purple-900/80 hover:bg-purple-800 text-purple-200 border-purple-700'
            }`}
          >
            <BrainCircuit className="w-4 h-4" />
            <span>{isAutoAi ? '🤖 AI 托管测试中... (点击停止)' : '🤖 开启 AI 托管测试'}</span>
          </button>
          <button
            onClick={restartGame}
            className="px-3 py-1.5 bg-stone-800 hover:bg-red-900/60 rounded-lg text-xs font-bold text-stone-400 hover:text-red-300 border border-stone-700 transition-colors"
          >
            重新开局
          </button>
          <button
            onClick={onExit}
            className="px-4 py-1.5 bg-stone-800 hover:bg-stone-700 rounded-lg text-xs font-bold text-stone-300 transition-colors"
          >
            返回主菜单
          </button>
        </div>
      </div>

      {/* Main View Area */}
      {phase === 'DRAFT_INITIAL' && (
        <div className="flex-1 flex flex-col items-center justify-center p-6 bg-stone-900 text-stone-100 relative overflow-y-auto">
          <div className="w-full max-w-3xl bg-stone-850 border border-stone-750 rounded-3xl p-8 shadow-2xl flex flex-col items-center gap-6">
            <div className="text-center space-y-2">
              <span className="text-xs font-bold text-amber-400 bg-amber-950 px-3.5 py-1 rounded-full border border-amber-800 tracking-wider">
                山海契约 · 发现初始异兽 (第 {draftStep} / 3 轮)
              </span>
              <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-400 to-red-500">
                缔结初始异兽羁绊
              </h2>
              <p className="text-stone-300 text-sm max-w-md">
                降临大荒世界！请从下方三只山海异兽中选择一只加入你的初始阵营（共选择 3 只）。
              </p>
            </div>

            {/* Current Drafted Beasts */}
            {draftedDeck.length > 0 && (
              <div className="flex items-center gap-2 bg-stone-900/90 px-4 py-2 rounded-2xl border border-stone-750">
                <span className="text-xs text-stone-400 font-bold">已缔结卡组:</span>
                <div className="flex gap-2">
                  {draftedDeck.map((c, i) => (
                    <span key={i} className="text-xs font-extrabold text-amber-400 bg-stone-800 px-3 py-1 rounded-xl border border-stone-700">
                      {c.name} ({c.baseValue}★)
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* 3 Discovery Card Choices */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full mt-2">
              {draftChoices.map((card, idx) => (
                <button
                  key={card.instanceId || idx}
                  onClick={() => handleSelectDraftBeast(card)}
                  className="p-5 bg-stone-800/90 border-2 border-stone-700 hover:border-amber-500 rounded-2xl flex flex-col justify-between gap-3 text-left transition-all hover:scale-105 shadow-xl cursor-pointer group active:scale-95"
                >
                  <div className="flex justify-between items-center border-b border-stone-700/80 pb-2">
                    <span className="font-extrabold text-stone-100 text-base group-hover:text-amber-400 transition-colors">
                      {card.name}
                    </span>
                    <span className="text-amber-400 font-black text-sm">
                      {card.baseValue}★
                    </span>
                  </div>
                  <p className="text-xs text-stone-300 leading-relaxed min-h-[64px]">
                    {card.description}
                  </p>
                  <div className="text-[11px] text-amber-400 font-bold text-right pt-2 border-t border-stone-700/50 flex items-center justify-end gap-1">
                    <span>缔结契约</span> ➔
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {phase === 'MAP' && (
        <PveMap
          player={player}
          nodes={mapNodes}
          currentFloor={currentFloor}
          activeNodeId={activeNode?.id || null}
          onSelectNode={handleSelectMapNode}
          onOpenDeckModal={() => setShowDeckModal(true)}
        />
      )}

      {phase === 'BATTLE' && activeNode && (
        <PveBattle
          player={player}
          enemyData={{
            name: activeNode.enemyName || '强敌',
            hp: activeNode.enemyHp || (activeNode.type === 'BOSS' ? (activeNode.enemyCards?.length || 5) + 3 : activeNode.type === 'ELITE' ? (activeNode.enemyCards?.length || 4) + 2 : Math.max(3, (activeNode.enemyCards?.length || 3) + 1)),
            cards: activeNode.enemyCards || [ALIEN_BEASTS[0]],
          }}
          onBattleEnd={handleBattleEnd}
          onUpdatePlayerHp={(newHp) => setPlayer(prev => (prev.hp === newHp ? prev : { ...prev, hp: newHp }))}
          isAutoAi={isAutoAi}
        />
      )}

      {phase === 'ALTAR' && (
        <PveAltar
          player={player}
          onUpdatePlayer={setPlayer}
          onLeave={handleLeaveAltarOrEvent}
          isAutoAi={isAutoAi}
        />
      )}

      {phase === 'EVENT' && (
        <PveEventModal
          player={player}
          onUpdatePlayer={setPlayer}
          onLeave={handleLeaveAltarOrEvent}
          isAutoAi={isAutoAi}
        />
      )}

      {phase === 'REWARD' && (
        <PveRewardModal
          player={player}
          rewardLingshi={rewardLingshi}
          offeredBeasts={offeredBeasts}
          onRecruitBeast={handleRecruitBeast}
          onSkip={handleSkipReward}
        />
      )}

      {phase === 'GAMEOVER' && (
        <div className="flex-1 flex flex-col items-center justify-center p-8 bg-stone-900 text-stone-100 gap-6">
          <Skull className="w-20 h-20 text-red-500 animate-pulse" />
          <div className="text-center">
            <h2 className="text-4xl font-black text-red-500 mb-2">身死道消</h2>
            <p className="text-stone-400">你在第 {currentFloor} 层倒下了。试炼尚未结束，整装再战吧！</p>
          </div>
          <button
            onClick={restartGame}
            className="flex items-center gap-2 px-8 py-3 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl shadow-lg transition-transform active:scale-95"
          >
            <RefreshCw className="w-4 h-4" /> 重新开始游历
          </button>
        </div>
      )}

      {phase === 'VICTORY' && (
        <div className="flex-1 flex flex-col items-center justify-center p-8 bg-stone-900 text-stone-100 gap-6">
          <Trophy className="w-20 h-20 text-amber-400 animate-bounce" />
          <div className="text-center">
            <h2 className="text-4xl font-black text-amber-400 mb-2">平定大荒 · 天下无恙</h2>
            <p className="text-stone-300 max-w-md">
              你成功降服上古大凶【帝江魔尊】，平息了大荒浩劫，成为了真正的山海驭兽至尊！
            </p>
          </div>
          <button
            onClick={restartGame}
            className="flex items-center gap-2 px-8 py-3 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl shadow-lg transition-transform active:scale-95"
          >
            <RefreshCw className="w-4 h-4" /> 再次踏上征程
          </button>
        </div>
      )}

      {/* Deck Inspection Modal */}
      <AnimatePresence>
        {showDeckModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-3xl bg-stone-800 border border-stone-700 rounded-3xl p-6 shadow-2xl flex flex-col gap-6 max-h-[85vh]"
            >
              <div className="flex justify-between items-center border-b border-stone-700 pb-4">
                <div className="flex items-center gap-3">
                  <Layers className="w-6 h-6 text-purple-400" />
                  <h3 className="text-xl font-bold text-amber-400">
                    当前卡组异兽 ({player.deck.length} / {player.deckLimit})
                  </h3>
                </div>
                <button
                  onClick={() => setShowDeckModal(false)}
                  className="p-1 hover:bg-stone-700 rounded-lg text-stone-400"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 overflow-y-auto p-2">
                {player.deck.map((card, idx) => (
                  <div
                    key={card.instanceId || idx}
                    className="p-4 bg-stone-900 border border-stone-700 rounded-2xl flex flex-col justify-between gap-2 relative overflow-hidden"
                  >
                    {card.isContracted && (
                      <span className="absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                        已契约+2
                      </span>
                    )}
                    {card.isStartOfBattle && (
                      <span className="absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded bg-purple-950 text-purple-400 border border-purple-800">
                        阵前生效
                      </span>
                    )}

                    <div>
                      <div className="flex justify-between font-bold text-stone-100 text-sm mb-1">
                        <span>{card.name}</span>
                        <span className="text-amber-400 font-extrabold">{card.baseValue}★</span>
                      </div>
                      <p className="text-xs text-stone-400 leading-tight">{card.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AI Knowledge Base & Data Analytics Modal */}
      {showKnowledgeModal && (
        <AiKnowledgeModal
          player={player}
          onUpdatePlayer={setPlayer}
          onClose={() => setShowKnowledgeModal(false)}
        />
      )}
    </div>
  );
}
