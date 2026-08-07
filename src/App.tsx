/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Card, Player, Enemy } from './types';
import { ALL_CARDS, ALIEN_BEASTS, BASIC_BEASTS } from './cards';
import { cloneCard, getMinCard, getMaxCard } from './utils';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Sword, Heart, Skull, RefreshCw, Smartphone, Maximize, Minimize, Trophy, BrainCircuit } from 'lucide-react';
import VersusMode from './VersusMode';
import PveMode from './PveMode';
import { HistoryModal } from './HistoryModal';
import { GAME_VERSION } from './utils/historyStore';

type Phase = 'MENU' | 'PVE' | 'VERSUS';

export default function App() {
  const [phase, setPhase] = useState<Phase>('MENU');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [player, setPlayer] = useState<Player>({
    hp: 12, maxHp: 12, hand: [], discard: [], pool: []
  });
  const [enemy, setEnemy] = useState<Enemy | null>(null);
  const [playerCard, setPlayerCard] = useState<Card | null>(null);
  const [enemyCard, setEnemyCard] = useState<Card | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [baizeGuess, setBaizeGuess] = useState<boolean | null>(null);
  const [encounterCount, setEncounterCount] = useState(0);
  const [currentEvent, setCurrentEvent] = useState<{title: string, description: string, action: () => void, actionText: string} | null>(null);

  const addLog = (msg: string) => setLogs(prev => [...prev, msg]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const startGame = () => {
    const initialHand = BASIC_BEASTS.map(cloneCard);
    setPlayer({
      hp: 12, maxHp: 12, hand: initialHand, discard: [], pool: initialHand
    });
    setEncounterCount(0);
    setLogs(['游戏开始！你拥有四只基础魂兽。']);
    startEncounter(initialHand);
  };

  const startEncounter = (currentPool: Card[]) => {
    // Pick a random alien beast not in pool
    let available = ALIEN_BEASTS.filter(a => !currentPool.some(p => p.id === a.id));
    if (available.length === 0) {
      setPhase('VICTORY');
      return;
    }
    
    let filtered = available;
    if (encounterCount === 0) filtered = available.filter(a => a.baseValue <= 3);
    else if (encounterCount === 1) filtered = available.filter(a => a.baseValue <= 4);
    else if (encounterCount === 2) filtered = available.filter(a => a.baseValue <= 5);
    else if (encounterCount === 3) filtered = available.filter(a => a.baseValue <= 6);
    
    if (filtered.length > 0) {
      available = filtered;
    }

    const beast = cloneCard(available[Math.floor(Math.random() * available.length)]);
    setEnemy({
      name: beast.name,
      hp: beast.baseValue,
      maxHp: beast.baseValue,
      hand: [beast],
      discard: []
    });
    setPlayerCard(null);
    setEnemyCard(null);
    setBaizeGuess(null);
    setPhase('ENCOUNTER');
    addLog(`遭遇野生异兽：${beast.name} (HP: ${beast.baseValue})`);
  };

  const selectCard = (card: Card) => {
    if (phase !== 'BATTLE') return;
    setPlayerCard(card);
    if (card.id === 'baize') {
      setPhase('GUESS');
    } else {
      resolveTurn(card, null);
    }
  };

  const handleGuess = (guess: boolean) => {
    setBaizeGuess(guess);
    resolveTurn(playerCard!, guess);
  };

  const resolveTurn = (pCard: Card, guess: boolean | null) => {
    if (!enemy) return;
    const eCard = cloneCard(enemy.hand[0]); // Wild beast always plays its only card
    setEnemyCard(eCard);
    setPhase('REVEAL');

    let newPlayer = { ...player };
    let newEnemy = { ...enemy };
    let pCardCopy = cloneCard(pCard);
    let eCardCopy = cloneCard(eCard);

    // Remove played cards from hand
    newPlayer.hand = newPlayer.hand.filter(c => c.id !== pCard.id);
    newEnemy.hand = [];

    let pDamage = 0;
    let eDamage = 0;
    let pHeal = 0;
    let eHeal = 0;
    let pCardDies = false;
    let eCardDies = false;
    let pCardReturns = false;
    let eCardReturns = false;

    let pEffectsDisabled = eCardCopy.id === 'qilin';
    let eEffectsDisabled = pCardCopy.id === 'qilin';

    if (pEffectsDisabled) addLog(`${eCardCopy.name} 的效果：你的异兽效果被封印！`);
    if (eEffectsDisabled) addLog(`${pCardCopy.name} 的效果：敌方异兽效果被封印！`);

    // onPlay / beforeReveal
    if (!pEffectsDisabled) {
      if (pCardCopy.id === 'zhuyan') {
        addLog(`朱厌效果：所有人弃一张最大点数牌`);
        const pMax = getMaxCard(newPlayer.hand);
        if (pMax) newPlayer.hand = newPlayer.hand.filter(c => c.id !== pMax.id);
        // Enemy has no other cards
      }
      if (pCardCopy.id === 'kuafu') {
        addLog(`夸父效果：你失去1点生命`);
        pDamage += 1;
      }
      if (pCardCopy.id === 'dijiang') {
        pCardCopy.currentValue = Math.floor(Math.random() * 9) + 1;
        addLog(`帝江随机变化点数为 ${pCardCopy.currentValue}`);
      }
      if (pCardCopy.id === 'bian') {
        pCardCopy.currentValue += 1;
        addLog(`狴犴点数+1`);
      }
      if (pCardCopy.id === 'bibi') {
        const candidates: Card[] = [...newPlayer.hand, ...newEnemy.hand];
        if (eCardCopy && eCardCopy.id !== 'bibi') candidates.push(eCardCopy);
        const valid = candidates.filter(c => c.id !== 'bibi');
        if (valid.length > 0) {
          const enemyBuffed = valid.filter(c => newEnemy.hand.some(e => e.instanceId === c.instanceId) || c.instanceId === eCardCopy?.instanceId).filter(c => c.currentValue > c.baseValue);
          const ownDamaged = valid.filter(c => newPlayer.hand.some(p => p.instanceId === c.instanceId)).filter(c => c.currentValue < c.baseValue);
          const target = enemyBuffed[0] || ownDamaged[0] || valid[0];
          target.currentValue = target.baseValue;
          addLog(`【獙獙】发动能力：使【${target.name}】星级恢复为初始 ${target.baseValue} 星！`);
        }
      }
      if (pCardCopy.id === 'baize' && guess !== null) {
        const isHigher = eCardCopy.currentValue > 5;
        if (guess === isHigher) {
          pCardCopy.currentValue += 2;
          addLog(`白泽猜对了！点数+2`);
        } else {
          pCardCopy.currentValue -= 2;
          addLog(`白泽猜错了！点数-2`);
        }
      }
    }

    if (!eEffectsDisabled) {
      if (eCardCopy.id === 'kuafu') eDamage += 1;
      if (eCardCopy.id === 'dijiang') eCardCopy.currentValue = Math.floor(Math.random() * 9) + 1;
      if (eCardCopy.id === 'bian') eCardCopy.currentValue += 1;
      if (eCardCopy.id === 'bibi') {
        const candidates: Card[] = [...newEnemy.hand, ...newPlayer.hand];
        if (pCardCopy && pCardCopy.id !== 'bibi') candidates.push(pCardCopy);
        const valid = candidates.filter(c => c.id !== 'bibi');
        if (valid.length > 0) {
          const enemyBuffed = valid.filter(c => newPlayer.hand.some(p => p.instanceId === c.instanceId) || c.instanceId === pCardCopy?.instanceId).filter(c => c.currentValue > c.baseValue);
          const ownDamaged = valid.filter(c => newEnemy.hand.some(e => e.instanceId === c.instanceId)).filter(c => c.currentValue < c.baseValue);
          const target = enemyBuffed[0] || ownDamaged[0] || valid[0];
          target.currentValue = target.baseValue;
          addLog(`敌方【獙獙】发动能力：使【${target.name}】星级恢复为初始 ${target.baseValue} 星！`);
        }
      }
    }

    // onCompare
    if (!pEffectsDisabled && pCardCopy.id === 'changyou') {
      pCardCopy.currentValue = eCardCopy.currentValue;
      addLog(`长右复制了敌方点数：${pCardCopy.currentValue}`);
    }
    if (!eEffectsDisabled && eCardCopy.id === 'changyou') {
      eCardCopy.currentValue = pCardCopy.currentValue;
    }

    // Compare
    let pWins = pCardCopy.currentValue > eCardCopy.currentValue;
    let eWins = eCardCopy.currentValue > pCardCopy.currentValue;
    let draw = pCardCopy.currentValue === eCardCopy.currentValue;

    if (!pEffectsDisabled && pCardCopy.id === 'yu' && eCardCopy.currentValue > 5) {
      addLog(`蜮效果触发：敌方大于5点，直接秒杀！`);
      pWins = true; eWins = false; draw = false;
    }
    if (!eEffectsDisabled && eCardCopy.id === 'yu' && pCardCopy.currentValue > 5) {
      eWins = true; pWins = false; draw = false;
    }

    if (pWins) {
      addLog(`比拼结果：你赢了！`);
      pCardReturns = true;
      eCardDies = true;
      eDamage += 2;
      if (!pEffectsDisabled && pCardCopy.id === 'chiyou') {
        addLog(`蚩尤效果：胜利直接死亡，敌人额外失去2生命`);
        pCardDies = true;
        pCardReturns = false;
        eDamage += 2;
      }
    } else if (eWins) {
      addLog(`比拼结果：你输了！`);
      eCardReturns = true;
      pCardDies = true;
      pDamage += 2;
      if (!eEffectsDisabled && eCardCopy.id === 'chiyou') {
        eCardDies = true;
        eCardReturns = false;
        pDamage += 2;
      }
    } else {
      addLog(`比拼结果：平局！`);
      pCardDies = true;
      eCardDies = true;
      pDamage += 1;
      eDamage += 1;
    }

    // onDeath / onReturn
    let pNoDamage = false;
    let eNoDamage = false;

    const handleDeathOrReturn = (card: Card, isPlayer: boolean, isDeath: boolean, isReturn: boolean) => {
      let disabled = isPlayer ? pEffectsDisabled : eEffectsDisabled;
      if (disabled) return;

      if (isDeath) {
        if (card.id === 'zhen') {
          addLog(`鸩死亡：对手弃一张最小点数牌`);
          if (isPlayer) {
            // enemy has no hand
          } else {
            const min = getMinCard(newPlayer.hand);
            if (min) newPlayer.hand = newPlayer.hand.filter(c => c.id !== min.id);
          }
        }
        if (card.id === 'jingwei') {
          addLog(`精卫死亡：将弃牌区一张牌回手`);
          if (isPlayer && newPlayer.discard.length > 0) {
            newPlayer.hand.push(newPlayer.discard.pop()!);
          }
        }
        if (card.id === 'xiangliu' && card.currentValue !== 9) {
          addLog(`相柳死亡：点数不为9，回手并+2点数`);
          if (isPlayer) { pCardDies = false; pCardReturns = true; pCardCopy.currentValue += 2; }
          else { eCardDies = false; eCardReturns = true; eCardCopy.currentValue += 2; }
        }
        if (card.id === 'henggongyu') {
          let oppValue = isPlayer ? eCardCopy.currentValue : pCardCopy.currentValue;
          if (oppValue > 5) {
            addLog(`横公鱼死亡：敌方大于5点，回手`);
            if (isPlayer) { pCardDies = false; pCardReturns = true; }
            else { eCardDies = false; eCardReturns = true; }
          }
        }
        if (card.id === 'chenghuang') {
          addLog(`乘黄死亡：使敌方下回合无法打出异兽`);
          // In PVE, maybe just skip enemy next turn or deal damage. Let's just log it for now.
        }
        if (card.id === 'boyi') {
          addLog(`猼訑死亡：本回合不失去生命值`);
          if (isPlayer) pNoDamage = true; else eNoDamage = true;
        }
        if (card.id === 'fei') {
          addLog(`蜚死亡：所有人失去2生命`);
          pDamage += 2; eDamage += 2;
        }
        if (card.id === 'bifang') {
          addLog(`毕方死亡：所有异兽点数永久减1`);
          newPlayer.hand.forEach(c => c.currentValue = Math.max(0, c.currentValue - 1));
          newPlayer.pool.forEach(c => c.currentValue = Math.max(0, c.currentValue - 1));
          newPlayer.hand = newPlayer.hand.filter(c => c.currentValue > 0);
        }
        if (card.id === 'jiuweihu') {
          addLog(`九尾狐死亡：回手并-4点数`);
          if (isPlayer) { pCardDies = false; pCardReturns = true; pCardCopy.currentValue -= 4; }
          else { eCardDies = false; eCardReturns = true; eCardCopy.currentValue -= 4; }
        }
      }

      if (isReturn) {
        if (card.id === 'jiuweihu') {
          addLog(`九尾狐回手：点数-4`);
          if (isPlayer) pCardCopy.currentValue -= 4;
          else eCardCopy.currentValue -= 4;
        }
      }

      if (isDeath || isReturn) {
        if (card.id === 'taotie') {
          addLog(`饕餮效果：将敌方异兽移出游戏`);
          // For wild beast, it just dies
        }
        if (card.id === 'fenghuang') {
          addLog(`凤凰效果：恢复1生命值`);
          if (isPlayer) pHeal += 1; else eHeal += 1;
        }
        if (card.id === 'yongyan') {
          addLog(`永焰效果：敌方失去1生命值`);
          if (isPlayer) eDamage += 1; else pDamage += 1;
        }
      }
    };

    handleDeathOrReturn(pCardCopy, true, pCardDies, pCardReturns);
    handleDeathOrReturn(eCardCopy, false, eCardDies, eCardReturns);

    if (pNoDamage) pDamage = 0;
    if (eNoDamage) eDamage = 0;

    pCardCopy.playedOnce = true;
    eCardCopy.playedOnce = true;

    newPlayer.hp = Math.min(newPlayer.maxHp, newPlayer.hp - pDamage + pHeal);
    newEnemy.hp = Math.min(newEnemy.maxHp, newEnemy.hp - eDamage + eHeal);

    if (pCardReturns) newPlayer.hand.push(pCardCopy);
    if (pCardDies) newPlayer.discard.push(pCardCopy);
    
    if (eCardReturns) newEnemy.hand.push(eCardCopy);
    if (eCardDies) newEnemy.discard.push(eCardCopy);

    setPlayer(newPlayer);
    setEnemy(newEnemy);

    setTimeout(() => {
      if (newPlayer.hp <= 0 || newPlayer.hand.length === 0) {
        setPhase('GAMEOVER');
      } else if (newEnemy.hp <= 0) {
        // Win encounter
        addLog(`击败了 ${newEnemy.name}！将其加入异兽池，恢复所有生命。`);
        const newBeast = ALIEN_BEASTS.find(b => b.name === newEnemy.name)!;
        newPlayer.pool.push(cloneCard(newBeast));
        newPlayer.hp = newPlayer.maxHp;
        // Reset hand to pool (up to 4 cards + basic)
        // Actually, player chooses up to 4 beasts. For simplicity, hand is refilled from pool.
        newPlayer.hand = newPlayer.pool.map(cloneCard);
        newPlayer.discard = [];
        setPlayer(newPlayer);
        setEncounterCount(c => c + 1);
        setPhase('RESULT');
      } else {
        // Next turn
        newEnemy.hand = [cloneCard(ALIEN_BEASTS.find(b => b.name === newEnemy.name)!)];
        setEnemy(newEnemy);
        setPhase('BATTLE');
      }
    }, 3000);
  };

  const triggerEvent = () => {
    const events = [
      {
        title: '发现灵泉',
        description: '你发现了一口散发着浓郁灵气的泉水，饮用后恢复了5点生命值。',
        actionText: '饮用泉水',
        action: () => {
          setPlayer(p => ({ ...p, hp: Math.min(p.maxHp, p.hp + 5) }));
          addLog('饮用灵泉，恢复5点生命值。');
          startEncounter(player.pool);
        }
      },
      {
        title: '神秘遗迹',
        description: '你误入了一处上古遗迹，虽然受了些轻伤，但感觉体质得到了增强。',
        actionText: '探索遗迹',
        action: () => {
          setPlayer(p => ({ ...p, hp: p.hp - 2, maxHp: p.maxHp + 2 }));
          addLog('探索遗迹，失去2点生命值，最大生命值+2。');
          startEncounter(player.pool);
        }
      },
      {
        title: '异兽幼崽',
        description: '你发现了一只迷路的异兽幼崽，它似乎愿意跟随你。',
        actionText: '收留幼崽',
        action: () => {
          let newPool = [...player.pool];
          const available = ALIEN_BEASTS.filter(a => !player.pool.some(p => p.id === a.id) && a.baseValue <= 4);
          if (available.length > 0) {
            const beast = cloneCard(available[Math.floor(Math.random() * available.length)]);
            newPool.push(beast);
            setPlayer(p => ({ ...p, pool: newPool }));
            addLog(`收留了幼崽：${beast.name}！`);
          } else {
            addLog(`幼崽似乎找不到了...`);
          }
          startEncounter(newPool);
        }
      }
    ];
    
    const ev = events[Math.floor(Math.random() * events.length)];
    setCurrentEvent(ev);
    setPhase('EVENT');
  };

  const nextEncounter = () => {
    if (Math.random() < 0.3 && encounterCount > 0) {
      triggerEvent();
    } else {
      startEncounter(player.pool);
    }
  };

  const renderContent = () => {
    if (phase === 'PVE') {
      return <PveMode onExit={() => setPhase('MENU')} />;
    }

    if (phase === 'VERSUS') {
      return <VersusMode onExit={() => setPhase('MENU')} />;
    }

    return (
      <div className="h-screen w-screen bg-stone-950 text-stone-100 font-sans p-2 md:p-4 flex flex-col items-center justify-center overflow-hidden">
        <div className="w-full max-w-6xl h-[820px] max-h-[96vh] bg-stone-900 border border-stone-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col relative my-auto">
          
          {/* Top Bar inside game frame */}
          <header className="flex justify-between items-center px-6 py-3 border-b border-stone-800 bg-stone-950/80 shrink-0">
            <h1 className="text-xl font-black tracking-widest text-amber-500 flex items-center gap-2">
              <span>山海无恙</span>
              <span className="text-[10px] text-stone-500 font-normal px-2 py-0.5 rounded bg-stone-900 border border-stone-800">
                PVE & PVP 游历
              </span>
              <span className="text-[10px] text-amber-400 font-mono font-semibold px-2 py-0.5 rounded bg-amber-950/60 border border-amber-800/80">
                {GAME_VERSION}
              </span>
            </h1>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowHistoryModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 rounded-xl text-xs font-bold border border-amber-500/30 transition-all cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>历史战绩 & AI知识库</span>
              </button>

              <button
                onClick={toggleFullscreen}
                className="p-1.5 bg-stone-800 hover:bg-stone-700 rounded-xl text-stone-400 transition-colors border border-stone-700 cursor-pointer"
                title="切换全屏"
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            </div>
          </header>

          {/* Main Content inside fixed frame */}
          <main className="flex-1 flex flex-col relative overflow-hidden">
            {phase === 'MENU' && (
              <div className="flex-1 flex flex-col items-center justify-center space-y-8 p-6 bg-stone-900">
                <div className="text-center space-y-3">
                  <h2 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-amber-400 via-red-500 to-purple-600 tracking-wider">
                    山海无恙
                  </h2>
                  <p className="text-stone-400 text-sm max-w-md mx-auto leading-relaxed">
                    构筑异兽卡组，踏上山海游历。阵前威能对撞，神木祭坛强化。
                  </p>
                </div>
                <div className="flex gap-5">
                  <button 
                    onClick={() => setPhase('PVE')}
                    className="px-8 py-3.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-2xl shadow-lg shadow-amber-950/60 transition-all active:scale-95 cursor-pointer text-sm"
                  >
                    开始游历 (PVE 路线图)
                  </button>
                  <button 
                    onClick={() => setPhase('VERSUS')}
                    className="px-8 py-3.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-2xl shadow-lg shadow-purple-950/60 transition-all active:scale-95 cursor-pointer text-sm"
                  >
                    公平模式 (PVP 对战)
                  </button>
                </div>
              </div>
            )}

            {phase === 'PVE' && <PveMode onExit={() => setPhase('MENU')} />}
            {phase === 'VERSUS' && <VersusMode onExit={() => setPhase('MENU')} />}
          </main>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="fixed inset-0 z-[100] bg-stone-900 flex-col items-center justify-center text-stone-100 hidden portrait:flex">
        <Smartphone className="w-20 h-20 mb-6 text-amber-500 animate-bounce" />
        <h2 className="text-2xl font-bold text-amber-500 mb-2">请旋转手机至横屏</h2>
        <p className="text-stone-400 text-center px-6 mt-2">本游戏专为宽屏/横屏对战设计<br/>请关闭手机方向锁定并横向握持设备</p>
      </div>
      <div className="portrait:hidden min-h-screen bg-stone-900">
        {renderContent()}
      </div>
      <HistoryModal 
        isOpen={showHistoryModal} 
        onClose={() => setShowHistoryModal(false)} 
      />
    </>
  );
}

