import React, { useState } from 'react';
import { Card, Enemy, PvePlayer } from './types';
import { ALL_CARDS } from './cards';
import { cloneCard, getMinCard, getMaxCard } from './utils';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, Shield, Swords, Sparkles, Layers, HelpCircle, Flame } from 'lucide-react';

interface PveBattleProps {
  player: PvePlayer;
  enemyData: {
    name: string;
    hp: number;
    cards: Card[];
  };
  onBattleEnd: (result: { victory: boolean; updatedPlayer: PvePlayer }) => void;
  onUpdatePlayerHp?: (hp: number) => void;
  isAutoAi?: boolean;
}

type BattlePhase = 'BATTLE' | 'GUESS' | 'REVEAL' | 'ENDED';

export default function PveBattle({ player, enemyData, onBattleEnd, onUpdatePlayerHp, isAutoAi = false }: PveBattleProps) {
  const [battlePlayer, setBattlePlayer] = useState<PvePlayer>({ ...player });
  const [hand, setHand] = useState<Card[]>(() => player.deck.map(cloneCard));
  const [discard, setDiscard] = useState<Card[]>([]);

  const [playerTributes, setPlayerTributes] = useState<number>(0);
  const [enemyTributes, setEnemyTributes] = useState<number>(0);

  const [enemy, setEnemy] = useState<Enemy>(() => {
    const eCards = (enemyData.cards && enemyData.cards.length > 0)
      ? enemyData.cards.map(cloneCard)
      : ALL_CARDS.slice(0, 5).map(cloneCard);
    const handSize = eCards.length;
    const initialHp = enemyData.hp || (handSize + 4);
    return {
      name: enemyData.name,
      hp: initialHp,
      maxHp: initialHp,
      hand: eCards,
      discard: [],
    };
  });

  const [phase, setPhase] = useState<BattlePhase>('BATTLE');
  const [playerCard, setPlayerCard] = useState<Card | null>(null);
  const [enemyCard, setEnemyCard] = useState<Card | null>(null);
  const [zhujianModal, setZhujianModal] = useState<{ candidates: Card[] } | null>(null);
  const [logs, setLogs] = useState<string[]>(['战斗开始！异兽战死可化为献祭祭品。']);

  const addLog = (msg: string) => setLogs((prev) => [...prev, msg]);

  // Real-time Player HP update sync to parent UI
  const onUpdatePlayerHpRef = React.useRef(onUpdatePlayerHp);
  React.useEffect(() => {
    onUpdatePlayerHpRef.current = onUpdatePlayerHp;
  });

  React.useEffect(() => {
    if (onUpdatePlayerHpRef.current) {
      onUpdatePlayerHpRef.current(battlePlayer.hp);
    }
  }, [battlePlayer.hp]);

  // Check no playable card or empty hand in BATTLE phase -> Recycle discard or Judge defeat
  React.useEffect(() => {
    if (phase !== 'BATTLE') return;

    if (hand.length === 0) {
      if (discard.length > 0) {
        // 洗牌重聚：将弃牌区的卡全部恢复初始星级并归还手牌
        const recycledHand = discard.map(c => {
          const clone = cloneCard(c);
          clone.currentValue = clone.baseValue;
          return clone;
        });
        setHand(recycledHand);
        setDiscard([]);
        addLog(`🌀 【魂魄重聚】手牌告罄！战死于弃牌区的 ${recycledHand.length} 只异兽重聚灵魂回手！`);
        return;
      } else {
        addLog(`⚠️ 场上及弃牌区异兽已全数耗尽，判定力竭战败！`);
        setPhase('ENDED');
        const timer = setTimeout(() => {
          onBattleEnd({ victory: false, updatedPlayer: battlePlayer });
        }, 1000);
        return () => clearTimeout(timer);
      }
    }

    const playable = hand.filter(c => !(c.tribute && c.tribute > 0 && !c.isUnlocked) || playerTributes >= (c.tribute || 0));
    if (playable.length === 0) {
      if (discard.length > 0) {
        // 当手牌全被祭品锁住且祭品不足时，若弃牌区有卡，也可以回收洗牌
        const recycledHand = discard.map(c => {
          const clone = cloneCard(c);
          clone.currentValue = clone.baseValue;
          return clone;
        });
        setHand(prev => [...prev, ...recycledHand]);
        setDiscard([]);
        addLog(`🌀 【魂魄重聚】手牌缺乏祭品陷入僵局！弃牌区 ${recycledHand.length} 只异兽灵魂重聚加入支援！`);
        return;
      }

      addLog(`⚠️ 所有手牌均受祭品限制且祭品不足，且无弃牌支援，判定力竭战败！`);
      setPhase('ENDED');
      const timer = setTimeout(() => {
        onBattleEnd({ victory: false, updatedPlayer: battlePlayer });
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [phase, hand, discard, playerTributes]);

  // AI Watchdog: 10-second Inactivity Timeout -> End Game and Record Reason
  const lastBattleActivityRef = React.useRef(Date.now());
  React.useEffect(() => {
    lastBattleActivityRef.current = Date.now();
  }, [phase, hand, playerTributes, zhujianModal, enemy]);

  React.useEffect(() => {
    if (!isAutoAi || phase === 'ENDED') return;
    const interval = setInterval(() => {
      if (Date.now() - lastBattleActivityRef.current >= 10000) {
        const reason = `AI 托管在战斗 [${phase}] 阶段无响应超过 10 秒（手牌数:${hand.length}，祭品:${playerTributes}）`;
        addLog(`⚠️ [AI 托管超时防呆] ${reason}，强制终止战斗判负！`);
        setPhase('ENDED');
        onBattleEnd({ victory: false, updatedPlayer: battlePlayer });
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isAutoAi, phase, battlePlayer, hand.length, playerTributes]);

  // Start of Battle Passive Cards Trigger
  React.useEffect(() => {
    let pAddMaxHp = 0;
    let pAddHp = 0;
    let pAddLingshi = 0;

    hand.forEach(c => {
      if (c.id === 'dangkang') {
        setPlayerTributes(prev => prev + 1);
        addLog(`【当康】瑞应丰收：阵前赐福，额外获得 1 份祭品！`);
      }
      if (c.id === 'danghu') {
        pAddMaxHp += 3;
        pAddHp += 3;
        addLog(`【当扈】阵前威压：生命上限+3并恢复 3 生命！`);
      }
      if (c.id === 'ditai') {
        pAddLingshi += 30;
        addLog(`【帝台】开局财运：获得了 30 灵石！`);
      }
      if (c.id === 'zhuhuai') {
        setHand(prev => prev.map(hc => hc.baseValue <= 2 ? { ...hc, currentValue: hc.currentValue + 1 } : hc));
        addLog(`【诸怀】群兽号令：基础星级<=2 的异兽战斗星级+1！`);
      }
      if (c.id === 'lushu') {
        setEnemy(prev => ({
          ...prev,
          hand: prev.hand.map(ec => ({ ...ec, currentValue: Math.max(1, ec.currentValue - 1) }))
        }));
        addLog(`【鹿蜀】祥瑞压制：敌方全场异兽星级-1！`);
      }
      if (c.id === 'tiangou') {
        addLog(`【天狗】封印开局：封印敌方首回合技能！`);
      }
    });

    enemy.hand.forEach(c => {
      if (c.id === 'lushu') {
        setHand(prev => prev.map(pc => ({ ...pc, currentValue: Math.max(1, pc.currentValue - 1) })));
        addLog(`敌方【鹿蜀】祥瑞压制：你方全场异兽星级-1！`);
      }
      if (c.id === 'zhuhuai') {
        setEnemy(prev => ({
          ...prev,
          hand: prev.hand.map(ec => ec.baseValue <= 2 ? { ...ec, currentValue: ec.currentValue + 1 } : ec)
        }));
        addLog(`敌方【诸怀】群兽号令：敌方基础<=2 异兽星级+1！`);
      }
    });

    if (pAddMaxHp > 0 || pAddHp > 0 || pAddLingshi > 0) {
      setBattlePlayer(prev => ({
        ...prev,
        maxHp: prev.maxHp + pAddMaxHp,
        hp: Math.min(prev.maxHp + pAddMaxHp, prev.hp + pAddHp),
        lingshi: prev.lingshi + pAddLingshi
      }));
    }
  }, []);

  // AI Auto Play Effect for PveBattle
  React.useEffect(() => {
    if (!isAutoAi) return;

    if (zhujianModal && zhujianModal.candidates.length > 0) {
      const timer = setTimeout(() => {
        // 选择星级被扣减最多的异兽优先恢复
        const candidatesSorted = [...zhujianModal.candidates].sort((a, b) => (b.baseValue - b.currentValue) - (a.baseValue - a.currentValue));
        const c = candidatesSorted[0];
        c.currentValue = c.baseValue;
        addLog(`[AI 托管] 【獙獙】圣瑞显灵：回复异兽【${c.name}】至初始 ${c.baseValue} 星级！`);
        setZhujianModal(null);
      }, 500);
      return () => clearTimeout(timer);
    }

    if (phase === 'GUESS') {
      const timer = setTimeout(() => {
        const enemyAvg = enemy.hand.length > 0
          ? enemy.hand.reduce((sum, c) => sum + c.currentValue, 0) / enemy.hand.length
          : 5;
        handleBaizeGuess(enemyAvg > 5 ? 'GT5' : 'LTE5');
      }, 500);
      return () => clearTimeout(timer);
    }

    if (phase === 'BATTLE' && hand.length > 0) {
      const timer = setTimeout(() => {
        // 过滤出真正可以安全打出的牌（符合祭品解锁规则或已解锁）
        const playable = hand.filter(c => !(c.tribute && c.tribute > 0 && !c.isUnlocked) || playerTributes >= (c.tribute || 0));

        if (playable.length > 0) {
          // 智能战术选择：
          // 是否有需要积累祭品才能降临的巨兽？
          const hasLockedHighBeast = hand.some(c => (c.tribute || 0) > 0 && !c.isUnlocked && playerTributes < (c.tribute || 0));

          const sortedPlayable = [...playable].sort((a, b) => {
            // 特殊强力卡优先
            if (a.id === 'taotie' && !b.id) return -1;
            if (b.id === 'taotie' && !a.id) return 1;

            if (hasLockedHighBeast) {
              // 有未解锁巨兽，优先打出小牌作为充能祭品
              return a.currentValue - b.currentValue;
            } else {
              // 祭品充足或无未解锁大兽，打出高星牌进行绝对碾压
              return b.currentValue - a.currentValue;
            }
          });

          const chosenCard = sortedPlayable[0];
          if (chosenCard) {
            handleSelectCard(chosenCard);
          }
        }
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [isAutoAi, phase, hand, playerTributes, zhujianModal, enemy.hand]);

  const handleSelectCard = (card: Card) => {
    if (phase !== 'BATTLE') return;

    // 祭品检查：如果需要祭品且未解锁
    const reqTribute = card.tribute || 0;
    if (reqTribute > 0 && !card.isUnlocked) {
      if (playerTributes < reqTribute) {
        addLog(`⚠️ 【${card.name}】需要 ${reqTribute} 份祭品解锁（当前拥有 ${playerTributes} 份）。异兽战死可积攒祭品！`);
        return;
      }
      // 祭品足够，扣除祭品并解锁该牌
      setPlayerTributes(prev => prev - reqTribute);
      card.isUnlocked = true;
      addLog(`🔥 消耗了 ${reqTribute} 份祭品，【${card.name}】失去限制成功降临！`);
    }

    setPlayerCard(card);

    if (card.id === 'baize') {
      setPhase('GUESS');
    } else {
      resolveTurn(card, null);
    }
  };

  const handleBaizeGuess = (guessType: 'GT5' | 'LTE5') => {
    resolveTurn(playerCard!, guessType === 'GT5');
  };

  const resolveTurn = (pCard: Card, baizeGuess: boolean | null) => {
    if (enemy.hand.length === 0) return;

    // AI Select Card (优先选择祭品满足的牌)
    const enemyHandCopy = [...enemy.hand];
    let playableEnemyCards = enemyHandCopy.filter(c => !(c.tribute && c.tribute > 0 && !c.isUnlocked) || enemyTributes >= (c.tribute || 0));
    
    if (playableEnemyCards.length === 0) {
      // 敌方手牌全被祭品卡住！只能强行空过，受罚
      addLog(`敌方手牌受祭品限制无法打出，本回合无法上阵异兽！`);
      playableEnemyCards = enemyHandCopy;
    }

    const chosen = playableEnemyCards[Math.floor(Math.random() * playableEnemyCards.length)];
    const eCardIdx = enemyHandCopy.findIndex(c => c.instanceId === chosen.instanceId);

    const eCard = enemyHandCopy[eCardIdx];

    // 扣除敌方祭品
    const eReqTribute = eCard.tribute || 0;
    if (eReqTribute > 0 && !eCard.isUnlocked && enemyTributes >= eReqTribute) {
      setEnemyTributes(prev => prev - eReqTribute);
      eCard.isUnlocked = true;
      addLog(`敌方消耗 ${eReqTribute} 份祭品，打出了高阶异兽【${eCard.name}】！`);
    }

    setEnemyCard(eCard);
    setPhase('REVEAL');

    let pCardCopy = cloneCard(pCard);
    let eCardCopy = cloneCard(eCard);

    let newHand = hand.filter((c) => c.instanceId !== pCard.instanceId);
    let newEHand = enemy.hand.filter((_, idx) => idx !== eCardIdx);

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

    if (pEffectsDisabled) addLog(`敌方【麒麟】庇护：你的异兽特质被完全封印！`);
    if (eEffectsDisabled) addLog(`你的【麒麟】庇护：敌方异兽特质被完全封印！`);

    // Before Reveal / Play
    if (!pEffectsDisabled) {
      if (pCardCopy.id === 'zhuyan') {
        const pMax = getMaxCard(newHand);
        if (pMax) {
          newHand = newHand.filter((c) => c.instanceId !== pMax.instanceId);
          setDiscard((prev) => [...prev, pMax]);
          addLog(`【朱厌】威慑：你被迫弃掉手牌最大星级异兽【${pMax.name}】！`);
        }
        const eMax = getMaxCard(newEHand);
        if (eMax) {
          newEHand = newEHand.filter((c) => c.instanceId !== eMax.instanceId);
          setEnemy((prev) => ({ ...prev, discard: [...prev.discard, eMax] }));
          addLog(`【朱厌】威慑：敌方被迫弃掉手牌最大星级异兽！`);
        }
      }
      if (pCardCopy.id === 'kuafu') {
        pDamage += 1;
        addLog(`【夸父】逐日：遭受日灼反噬，你失去 1 点生命！`);
      }
      if (pCardCopy.id === 'dijiang') {
        pCardCopy.currentValue = Math.floor(Math.random() * 9) + 1;
        addLog(`【帝江】浑沌变化：星级随机变为 ${pCardCopy.currentValue}！`);
      }
      if (pCardCopy.id === 'bian') {
        pCardCopy.currentValue += 1;
        addLog(`【狴犴】肃正：星级+1 (现为 ${pCardCopy.currentValue} 星)！`);
      }
      if (pCardCopy.id === 'bibi') {
        const candidates: Card[] = [...newHand, ...newEHand];
        if (eCardCopy && eCardCopy.id !== 'bibi') candidates.push(eCardCopy);
        const validTargets = candidates.filter(c => c.id !== 'bibi');

        if (validTargets.length > 0) {
          const enemyBuffed = validTargets.filter(c => newEHand.some(e => e.instanceId === c.instanceId) || c.instanceId === eCardCopy?.instanceId)
            .filter(c => c.currentValue > c.baseValue);
          const ownDamaged = validTargets.filter(c => newHand.some(p => p.instanceId === c.instanceId))
            .filter(c => c.currentValue < c.baseValue);

          let target: Card;
          if (enemyBuffed.length > 0) {
            target = enemyBuffed.reduce((b, c) => (c.currentValue - c.baseValue > b.currentValue - b.baseValue ? c : b), enemyBuffed[0]);
          } else if (ownDamaged.length > 0) {
            target = ownDamaged.reduce((b, c) => (c.baseValue - c.currentValue > b.baseValue - b.currentValue ? c : b), ownDamaged[0]);
          } else {
            target = validTargets[0];
          }

          const oldVal = target.currentValue;
          target.currentValue = target.baseValue;
          addLog(`【獙獙】甘霖：使【${target.name}】星级从 ${oldVal} 恢复为初始 ${target.baseValue} 星级！`);
        } else {
          addLog(`【獙獙】初现：未能寻得变动星级的异兽。`);
        }
      }
      if (pCardCopy.id === 'baize' && baizeGuess !== null) {
        const isGt5 = eCardCopy.currentValue > 5;
        if (baizeGuess === isGt5) {
          pCardCopy.currentValue += 3;
          addLog(`【白泽】言灵预测成功！星级+3 (现为 ${pCardCopy.currentValue} 星)！`);
        } else {
          pCardCopy.currentValue = Math.max(1, pCardCopy.currentValue - 1);
          addLog(`【白泽】言灵预测失误，星级-1 (现为 ${pCardCopy.currentValue} 星)！`);
        }
      }
    }

    if (!eEffectsDisabled) {
      if (eCardCopy.id === 'kuafu') eDamage += 1;
      if (eCardCopy.id === 'dijiang') eCardCopy.currentValue = Math.floor(Math.random() * 9) + 1;
      if (eCardCopy.id === 'bian') eCardCopy.currentValue += 1;
      if (eCardCopy.id === 'bibi') {
        const candidates: Card[] = [...newEHand, ...newHand];
        if (pCardCopy && pCardCopy.id !== 'bibi') candidates.push(pCardCopy);
        const validTargets = candidates.filter(c => c.id !== 'bibi');

        if (validTargets.length > 0) {
          const enemyBuffed = validTargets.filter(c => newHand.some(p => p.instanceId === c.instanceId) || c.instanceId === pCardCopy?.instanceId)
            .filter(c => c.currentValue > c.baseValue);
          const ownDamaged = validTargets.filter(c => newEHand.some(e => e.instanceId === c.instanceId))
            .filter(c => c.currentValue < c.baseValue);

          let target: Card;
          if (enemyBuffed.length > 0) {
            target = enemyBuffed.reduce((b, c) => (c.currentValue - c.baseValue > b.currentValue - b.baseValue ? c : b), enemyBuffed[0]);
          } else if (ownDamaged.length > 0) {
            target = ownDamaged.reduce((b, c) => (c.baseValue - c.currentValue > b.baseValue - b.currentValue ? c : b), ownDamaged[0]);
          } else {
            target = validTargets[0];
          }

          const oldVal = target.currentValue;
          target.currentValue = target.baseValue;
          addLog(`敌方【獙獙】甘霖：使【${target.name}】星级从 ${oldVal} 恢复为初始 ${target.baseValue} 星级！`);
        }
      }
    }

    // Compare Effects
    if (!pEffectsDisabled && pCardCopy.id === 'changyou') {
      pCardCopy.currentValue = eCardCopy.currentValue;
      addLog(`【长右】仿效：同化敌方星级为 ${pCardCopy.currentValue}！`);
    }
    if (!eEffectsDisabled && eCardCopy.id === 'changyou') {
      eCardCopy.currentValue = pCardCopy.currentValue;
      addLog(`敌方【长右】仿效：同化你方星级为 ${eCardCopy.currentValue}！`);
    }

    // Compare Logic
    let pWins = pCardCopy.currentValue > eCardCopy.currentValue;
    let eWins = eCardCopy.currentValue > pCardCopy.currentValue;
    let draw = pCardCopy.currentValue === eCardCopy.currentValue;

    if (!pEffectsDisabled && pCardCopy.id === 'yu' && eCardCopy.currentValue > 5) {
      pWins = true; eWins = false; draw = false;
      addLog(`【蜮】含沙射影：敌方星级>5，直接一击绝杀！`);
    }
    if (!eEffectsDisabled && eCardCopy.id === 'yu' && pCardCopy.currentValue > 5) {
      eWins = true; pWins = false; draw = false;
      addLog(`敌方【蜮】含沙射影：你方星级>5，直接一击绝杀！`);
    }

    pCardCopy.playedOnce = true;
    eCardCopy.playedOnce = true;

    if (pWins) {
      eCardDies = true;
      pCardReturns = true;

      const diff = Math.abs(pCardCopy.currentValue - eCardCopy.currentValue);
      const starDiffDamage = Math.max(1, Math.floor(diff / 2));
      eDamage += starDiffDamage;

      const clashCost = eCardCopy.currentValue;
      const oldVal = pCardCopy.currentValue;
      pCardCopy.currentValue -= clashCost;

      addLog(`你赢了本回合！敌方失去 ${starDiffDamage} 生命 (星级差 ${diff} ÷ 2)。【${pCardCopy.name}】对撞扣减 ${clashCost} 星级 (${oldVal} ➔ ${pCardCopy.currentValue})`);

      if (!pEffectsDisabled && pCardCopy.id === 'chiyou') {
        eDamage += 2;
        pCardDies = true;
        pCardReturns = false;
        addLog(`【蚩尤】魔神本色：胜利后额外造成 2 伤害，并力竭阵亡！`);
      } else if (pCardCopy.currentValue <= 0) {
        pCardDies = true;
        pCardReturns = false;
        addLog(`【${pCardCopy.name}】对撞后星级降至 0 或以下，力竭阵亡！`);
      }
    } else if (eWins) {
      pCardDies = true;
      eCardReturns = true;

      const diff = Math.abs(eCardCopy.currentValue - pCardCopy.currentValue);
      const starDiffDamage = Math.max(1, Math.floor(diff / 2));
      pDamage += starDiffDamage;

      const clashCost = pCardCopy.currentValue;
      const oldVal = eCardCopy.currentValue;
      eCardCopy.currentValue -= clashCost;

      addLog(`敌方赢了本回合！你失去 ${starDiffDamage} 生命 (星级差 ${diff} ÷ 2)。敌方【${eCardCopy.name}】对撞扣减 ${clashCost} 星级 (${oldVal} ➔ ${eCardCopy.currentValue})`);

      if (!eEffectsDisabled && eCardCopy.id === 'chiyou') {
        pDamage += 2;
        eCardDies = true;
        eCardReturns = false;
        addLog(`敌方【蚩尤】能力触发：胜利后额外造成 2 伤害，并力竭阵亡！`);
      } else if (eCardCopy.currentValue <= 0) {
        eCardDies = true;
        eCardReturns = false;
        addLog(`敌方【${eCardCopy.name}】对撞后星级降至 0 或以下，力竭阵亡！`);
      }
    } else {
      pCardDies = true;
      eCardDies = true;
      addLog(`本回合平局！双方异兽对撞双双阵亡，不造成体力伤害。`);
    }

    if (pCardDies) {
      setPlayerTributes((prev) => prev + 1);
    }
    if (eCardDies) {
      setEnemyTributes((prev) => prev + 1);
    }

    // Death / Return Effects
    if (!pEffectsDisabled) {
      if (pCardDies) {
        if (pCardCopy.id === 'jingwei') {
          let currentDiscard = [...discard];
          if (currentDiscard.length > 0) {
            let maxIdx = 0;
            for (let i = 1; i < currentDiscard.length; i++) {
              if (currentDiscard[i].baseValue > currentDiscard[maxIdx].baseValue) maxIdx = i;
            }
            const resurrected = currentDiscard.splice(maxIdx, 1)[0];
            newHand.push(resurrected);
            setDiscard(currentDiscard);
            addLog(`你的【精卫】衔石复活：成功将弃牌区【${resurrected.name}】复活回手！`);
          } else {
            addLog(`你的【精卫】阵亡：弃牌区尚无异兽可复活。`);
          }
        }
        if (pCardCopy.id === 'zhen' && newEHand.length > 0) {
          const minE = getMinCard(newEHand);
          if (minE) {
            newEHand = newEHand.filter((c) => c.instanceId !== minE.instanceId);
            setEnemy((prev) => ({ ...prev, discard: [...prev.discard, minE] }));
            addLog(`你的【鸩】毒素遗言：迫使敌方弃掉手牌【${minE.name}】！`);
          }
        }
        if (pCardCopy.id === 'chenghuang' && newEHand.length > 0) {
          const target = newEHand[Math.floor(Math.random() * newEHand.length)];
          addLog(`你的【乘黄】乘风遗言：封印敌方手牌【${target.name}】，使其下回合无法使用！`);
        }
        if (pCardCopy.id === 'taotie') {
          addLog(`你的【饕餮】吞噬遗言：将敌方【${eCardCopy.name}】彻底吞噬移除！`);
          eCardReturns = false;
          eCardDies = false;
        }
        if (pCardCopy.id === 'henggongyu' && eCardCopy.currentValue > 5) {
          pCardDies = false;
          pCardReturns = true;
          eDamage += 1;
          pHeal += 1;
          addLog(`你的【横公鱼】化冰遗言：敌方星级>5，回手并偷取 1 点生命！`);
        }
        if (pCardCopy.id === 'xiangliu' && pCardCopy.currentValue < 9) {
          addLog(`你的【相柳】九头不灭：成功回手且星级+2！`);
          pCardDies = false;
          pCardReturns = true;
          pCardCopy.currentValue += 2;
        }
        if (pCardCopy.id === 'jiuweihu') {
          addLog(`你的【九尾狐】九命回生：成功回手，星级-4！`);
          pCardDies = false;
          pCardReturns = true;
          pCardCopy.currentValue -= 4;
          if (pCardCopy.currentValue <= 0) {
            pCardDies = true;
            pCardReturns = false;
            addLog(`你的【九尾狐】星级耗尽真正消逝！`);
          }
        }
        if (pCardCopy.id === 'fenghuang') {
          pHeal += 2;
          addLog(`你的【凤凰】涅槃：你恢复 2 点生命！`);
        }
        if (pCardCopy.id === 'boyi') {
          pDamage = 0;
          addLog(`你的【猼訑】无恐：本回合免受任何伤害！`);
        }
        if (pCardCopy.id === 'fei') {
          pDamage += 2;
          eDamage += 2;
          addLog(`你的【蜚】遗言：引发大疫，双方各受 2 点伤害！`);
        }
        if (pCardCopy.id === 'bifang') {
          addLog(`你的【毕方】遗言：天火降临，所有人手牌异兽星级各-1！`);
          const remainingHand: Card[] = [];
          newHand.forEach((c) => {
            c.currentValue -= 1;
            if (c.currentValue <= 0) {
              setDiscard((prev) => [...prev, c]);
              addLog(`你的【${c.name}】因星级降至 0 而销毁！`);
            } else {
              remainingHand.push(c);
            }
          });
          newHand = remainingHand;

          const remainingEHand: Card[] = [];
          newEHand.forEach((c) => {
            c.currentValue -= 1;
            if (c.currentValue <= 0) {
              setEnemy((prev) => ({ ...prev, discard: [...prev.discard, c] }));
              addLog(`敌方【${c.name}】因星级降至 0 而销毁！`);
            } else {
              remainingEHand.push(c);
            }
          });
          newEHand = remainingEHand;
        }
      } else if (pCardReturns) {
        if (pCardCopy.id === 'fenghuang') {
          pHeal += 2;
          addLog(`你的【凤凰】回手：你恢复 2 点生命！`);
        }
        if (pCardCopy.id === 'yongyan') {
          eDamage += 1;
          addLog(`你的【永焰】回手祝融神火：灼烧敌方失去 1 点生命！`);
        }
        if (pCardCopy.id === 'zhujian' && newEHand.length > 0) {
          const candidateCards = [...newEHand].sort(() => Math.random() - 0.5).slice(0, 3);
          setZhujianModal({ candidates: candidateCards });
          addLog(`👁️ 【诸犍】天眼查探：已从敌方手牌中发现 ${candidateCards.length} 只异兽，请选择 1 只使其星级 -2！`);
        }
      }
    }

    if (!eEffectsDisabled) {
      if (eCardDies) {
        if (eCardCopy.id === 'jingwei') {
          let eCurrentDiscard = [...enemy.discard];
          if (eCurrentDiscard.length > 0) {
            let maxIdx = 0;
            for (let i = 1; i < eCurrentDiscard.length; i++) {
              if (eCurrentDiscard[i].baseValue > eCurrentDiscard[maxIdx].baseValue) maxIdx = i;
            }
            const resurrected = eCurrentDiscard.splice(maxIdx, 1)[0];
            newEHand.push(resurrected);
            setEnemy((prev) => ({ ...prev, discard: eCurrentDiscard }));
            addLog(`敌方【精卫】遗言：复活【${resurrected.name}】至敌方手牌！`);
          }
        }
        if (eCardCopy.id === 'zhen' && newHand.length > 0) {
          const minP = getMinCard(newHand);
          if (minP) {
            newHand = newHand.filter((c) => c.instanceId !== minP.instanceId);
            setDiscard((prev) => [...prev, minP]);
            addLog(`敌方【鸩】毒素遗言：迫使你弃掉手牌【${minP.name}】！`);
          }
        }
        if (eCardCopy.id === 'chenghuang' && newHand.length > 0) {
          const target = newHand[Math.floor(Math.random() * newHand.length)];
          addLog(`敌方【乘黄】乘风遗言：封印你的手牌【${target.name}】，使其下回合无法使用！`);
        }
        if (eCardCopy.id === 'taotie') {
          addLog(`敌方【饕餮】吞噬遗言：将你的【${pCardCopy.name}】彻底吞噬移除！`);
          pCardReturns = false;
          pCardDies = false;
        }
        if (eCardCopy.id === 'henggongyu' && pCardCopy.currentValue > 5) {
          eCardDies = false;
          eCardReturns = true;
          pDamage += 1;
          eHeal += 1;
          addLog(`敌方【横公鱼】化冰遗言：你方星级>5，敌方回手并偷取你 1 点生命！`);
        }
        if (eCardCopy.id === 'xiangliu' && eCardCopy.currentValue < 9) {
          addLog(`敌方【相柳】九头不灭：回手且星级+2！`);
          eCardDies = false;
          eCardReturns = true;
          eCardCopy.currentValue += 2;
        }
        if (eCardCopy.id === 'jiuweihu') {
          addLog(`敌方【九尾狐】九命回生：回手，星级-4！`);
          eCardDies = false;
          eCardReturns = true;
          eCardCopy.currentValue -= 4;
          if (eCardCopy.currentValue <= 0) {
            eCardDies = true;
            eCardReturns = false;
            addLog(`敌方【九尾狐】星级耗尽真正消逝！`);
          }
        }
        if (eCardCopy.id === 'fenghuang') {
          eHeal += 2;
          addLog(`敌方【凤凰】涅槃：敌方恢复 2 点生命！`);
        }
        if (eCardCopy.id === 'boyi') {
          eDamage = 0;
          addLog(`敌方【猼訑】无恐：本回合免受任何伤害！`);
        }
        if (eCardCopy.id === 'fei') {
          pDamage += 2;
          eDamage += 2;
          addLog(`敌方【蜚】遗言：引发大疫，双方各受 2 点伤害！`);
        }
        if (eCardCopy.id === 'bifang') {
          addLog(`敌方【毕方】遗言：所有异兽星级各-1！`);
          const remainingHand: Card[] = [];
          newHand.forEach((c) => {
            c.currentValue -= 1;
            if (c.currentValue <= 0) {
              setDiscard((prev) => [...prev, c]);
              addLog(`你的【${c.name}】因星级降至 0 而销毁！`);
            } else {
              remainingHand.push(c);
            }
          });
          newHand = remainingHand;
        }
      } else if (eCardReturns) {
        if (eCardCopy.id === 'fenghuang') {
          eHeal += 2;
          addLog(`敌方【凤凰】回手：敌方恢复 2 点生命！`);
        }
        if (eCardCopy.id === 'yongyan') {
          pDamage += 1;
          addLog(`敌方【永焰】回手祝融神火：灼烧你失去 1 点生命！`);
        }
        if (eCardCopy.id === 'zhujian' && newHand.length > 0) {
          const candidateCards = [...newHand].sort(() => Math.random() - 0.5).slice(0, 3);
          candidateCards.sort((a, b) => b.currentValue - a.currentValue);
          const pTarget = candidateCards[0];
          const targetIdx = newHand.findIndex(c => c.instanceId === pTarget.instanceId);
          pTarget.currentValue -= 2;
          if (pTarget.currentValue <= 0) {
            if (targetIdx !== -1) newHand.splice(targetIdx, 1);
            setDiscard((prev) => [...prev, pTarget]);
            addLog(`敌方【诸犍】天眼发威：发现你方手牌【${pTarget.name}】，使其星级 -2 并力竭阵亡！`);
          } else {
            addLog(`敌方【诸犍】天眼发威：发现你方手牌【${pTarget.name}】，使其星级 -2 (现为 ${pTarget.currentValue} 星)！`);
          }
        }
      }
    }

    const updatedPHp = Math.min(
      battlePlayer.maxHp,
      Math.max(0, battlePlayer.hp - pDamage + pHeal)
    );
    const updatedEHp = Math.min(
      enemy.maxHp,
      Math.max(0, enemy.hp - eDamage + eHeal)
    );

    const newBattlePlayer = { ...battlePlayer, hp: updatedPHp };

    if (pCardReturns) newHand.push(pCardCopy);
    if (pCardDies) setDiscard((prev) => [...prev, pCardCopy]);

    if (eCardReturns) newEHand.push(eCardCopy);
    if (eCardDies) {
      setEnemy((prev) => ({ ...prev, discard: [...prev.discard, eCardCopy] }));
    }

    const newEnemyState = { ...enemy, hp: updatedEHp, hand: newEHand };

    setBattlePlayer(newBattlePlayer);
    setEnemy(newEnemyState);
    setHand(newHand);

    setTimeout(() => {
      // 胜负与手牌耗尽全结算判定
      const pHpZero = updatedPHp <= 0;
      const eHpZero = updatedEHp <= 0;
      const pNoHand = newHand.length === 0;
      const eNoHand = newEHand.length === 0;

      if (eHpZero || (eNoHand && !pHpZero)) {
        if (eHpZero) {
          addLog(`击败了【${enemy.name}】！战利品结算中...`);
        } else {
          addLog(`敌方异兽尽皆阵亡且手牌为 0，你获得了胜利！`);
        }
        setPhase('ENDED');
        setTimeout(() => {
          onBattleEnd({ victory: true, updatedPlayer: newBattlePlayer });
        }, 1200);
      } else if (pHpZero || pNoHand) {
        if (pHpZero) {
          addLog(`你的生命值耗尽，战败了...`);
        } else {
          addLog(`你的所有结算完成后手牌为 0，力竭战败...`);
        }
        setPhase('ENDED');
        setTimeout(() => {
          onBattleEnd({ victory: false, updatedPlayer: newBattlePlayer });
        }, 1200);
      } else {
        setPhase('BATTLE');
      }
    }, 2200);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-stone-900 text-stone-100 p-3 md:p-4 overflow-hidden relative justify-between">
      {/* 1. Enemy Top Area (Only show card count, hiding exact card info) */}
      <div className="bg-stone-850/90 border border-stone-700/80 rounded-2xl p-3 flex justify-between items-center shadow-lg shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-red-950 border border-red-700 flex items-center justify-center font-bold text-red-400">
            敌
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-stone-100 text-base">{enemy.name}</span>
            </div>
            <div className="flex items-center gap-2 text-red-400 font-bold text-xs mt-0.5">
              <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500/30" />
              <span>HP: {enemy.hp} / {enemy.maxHp}</span>
            </div>
          </div>
        </div>

        {/* Hiding specific enemy cards - only show card back count */}
        <div className="flex items-center gap-2 bg-stone-900/80 px-4 py-2 rounded-xl border border-stone-750">
          <Layers className="w-4 h-4 text-stone-400" />
          <span className="text-xs text-stone-300 font-bold">敌方隐秘手牌:</span>
          <div className="flex -space-x-2 overflow-hidden ml-1">
            {enemy.hand.map((_, idx) => (
              <div
                key={idx}
                className="w-6 h-9 rounded-md bg-gradient-to-br from-red-950 to-stone-850 border border-red-800/80 flex items-center justify-center text-[10px] font-bold text-red-400 shadow"
              >
                🎴
              </div>
            ))}
          </div>
          <span className="text-amber-400 font-black text-sm ml-1">({enemy.hand.length} 张)</span>
        </div>
      </div>

      {/* 2. Middle Battle Combat Stage & Logs */}
      <div className="flex-1 flex flex-col items-center justify-center my-2 py-2 bg-stone-950/60 rounded-2xl border border-stone-800 relative overflow-hidden px-4">
        <div className="flex justify-center items-center gap-8 w-full max-w-xl">
          {/* Player Active Card */}
          <div className="flex flex-col items-center gap-1.5">
            <span className="text-xs text-amber-400 font-bold">我方出战</span>
            <div className="w-28 h-36 border-2 border-dashed border-amber-500/40 rounded-2xl flex items-center justify-center bg-stone-900/60 shadow-inner">
              {phase === 'REVEAL' && playerCard ? (
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="w-full h-full p-2.5 bg-stone-800 border-2 border-amber-500 rounded-2xl flex flex-col justify-between shadow-xl"
                >
                  <div className="flex justify-between font-black text-xs text-stone-100">
                    <span className="truncate">{playerCard.name}</span>
                    <span className="text-amber-400">{playerCard.currentValue}</span>
                  </div>
                  <p className="text-[10px] text-stone-300 line-clamp-3 leading-tight">{playerCard.description}</p>
                </motion.div>
              ) : (
                <span className="text-stone-500 text-xs font-bold">待出牌</span>
              )}
            </div>
          </div>

          <div className="text-3xl font-black text-amber-500 italic drop-shadow-md">VS</div>

          {/* Enemy Active Card */}
          <div className="flex flex-col items-center gap-1.5">
            <span className="text-xs text-red-400 font-bold">敌方迎战</span>
            <div className="w-28 h-36 border-2 border-dashed border-red-500/40 rounded-2xl flex items-center justify-center bg-stone-900/60 shadow-inner">
              {phase === 'REVEAL' && enemyCard ? (
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="w-full h-full p-2.5 bg-stone-800 border-2 border-red-500 rounded-2xl flex flex-col justify-between shadow-xl"
                >
                  <div className="flex justify-between font-black text-xs text-stone-100">
                    <span className="truncate">{enemyCard.name}</span>
                    <span className="text-red-400">{enemyCard.currentValue}</span>
                  </div>
                  <p className="text-[10px] text-stone-300 line-clamp-3 leading-tight">{enemyCard.description}</p>
                </motion.div>
              ) : (
                <span className="text-stone-500 text-xs font-bold">?</span>
              )}
            </div>
          </div>
        </div>

        {/* Combat Log Box or Baize Choice */}
        <div className="mt-3 w-full max-w-lg bg-stone-900/90 border border-stone-750 p-3 rounded-xl min-h-[52px] flex flex-col items-center justify-center text-center shadow-md">
          {phase === 'GUESS' ? (
            <div className="flex flex-col gap-2 items-center">
              <span className="text-amber-400 font-bold text-xs">【白泽】感知预测：敌方打出的星级是否大于 5？</span>
              <div className="flex gap-3">
                <button
                  onClick={() => handleBaizeGuess('GT5')}
                  className="px-4 py-1 bg-amber-600 hover:bg-amber-500 rounded-lg text-xs font-bold text-white shadow cursor-pointer"
                >
                  大于 5
                </button>
                <button
                  onClick={() => handleBaizeGuess('LTE5')}
                  className="px-4 py-1 bg-amber-700 hover:bg-amber-600 rounded-lg text-xs font-bold text-white shadow cursor-pointer"
                >
                  小于等于 5
                </button>
                <button
                  onClick={() => { setPhase('BATTLE'); setPlayerCard(null); }}
                  className="px-3 py-1 bg-stone-700 hover:bg-stone-600 rounded-lg text-xs font-bold text-stone-300 shadow cursor-pointer"
                >
                  取消出牌
                </button>
              </div>
            </div>
          ) : (
            <p className="text-amber-300 font-bold text-xs leading-relaxed animate-pulse">
              {logs[logs.length - 1] || '请从下方手牌中点击挑选出战异兽...'}
            </p>
          )}
        </div>
      </div>

      {/* 3. Player Bottom Area (With Horizontal Scroll for Hand) */}
      <div className="bg-stone-850/90 border border-stone-700/80 rounded-2xl p-3 flex flex-col gap-2 shrink-0">
        <div className="flex justify-between items-center border-b border-stone-750 pb-1.5 px-2">
          <div className="flex items-center gap-4">
            <span className="font-extrabold text-amber-400 text-sm">我方手牌 ({hand.length})</span>
            <div className="flex items-center gap-2 text-red-400 font-bold text-xs">
              <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500/30" />
              <span>HP: {battlePlayer.hp} / {battlePlayer.maxHp}</span>
            </div>
            <div className="flex items-center gap-1.5 text-amber-300 font-black text-xs bg-amber-950/80 px-2.5 py-0.5 rounded-full border border-amber-700/80">
              <span>🕯️ 祭品:</span>
              <span className="text-amber-400 text-sm">{playerTributes}</span>
            </div>
          </div>
          <span className="text-[11px] text-stone-400">点击卡牌出战 | 战死加祭品</span>
        </div>

        {/* Horizontal Scrollable Player Hand */}
        <div className="flex gap-3 overflow-x-auto py-1.5 px-1 scrollbar-thin scrollbar-thumb-stone-600">
          <AnimatePresence>
            {hand.map((card) => {
              const reqTribute = card.tribute || 0;
              const isLocked = reqTribute > 0 && !card.isUnlocked;
              const canAfford = playerTributes >= reqTribute;

              return (
                <motion.div
                  key={card.instanceId}
                  whileHover={!isLocked || canAfford ? { scale: 1.05, y: -4 } : {}}
                  onClick={() => handleSelectCard(card)}
                  className={`shrink-0 p-2.5 rounded-xl w-28 h-36 flex flex-col justify-between cursor-pointer shadow-lg transition-all relative ${
                    isLocked
                      ? canAfford
                        ? 'bg-amber-950/40 border-2 border-amber-400 shadow-amber-900/50'
                        : 'bg-stone-900 border border-red-900/60 opacity-60 grayscale cursor-not-allowed'
                      : 'bg-stone-800 border border-stone-600 hover:border-amber-500'
                  } ${phase !== 'BATTLE' ? 'pointer-events-none opacity-50' : ''}`}
                >
                  {isLocked && (
                    <div className={`absolute -top-2 -right-1 px-1.5 py-0.5 rounded-md font-black text-[9px] z-10 shadow border ${
                      canAfford ? 'bg-amber-500 text-stone-950 border-amber-300 animate-bounce' : 'bg-red-950 text-red-300 border-red-700'
                    }`}>
                      {canAfford ? `🔥耗祭品${reqTribute}` : `🔒祭品${reqTribute}`}
                    </div>
                  )}

                  <div className="flex justify-between font-black text-xs text-stone-100">
                    <span className="truncate">{card.name}</span>
                    <span className="text-amber-400 font-extrabold">{card.currentValue}</span>
                  </div>
                  <p className="text-[10px] text-stone-300 line-clamp-3 leading-tight mt-1">
                    {card.description}
                  </p>
                  <div className="text-[9px] text-stone-500 text-right mt-auto border-t border-stone-700/50 pt-0.5 flex justify-between">
                    <span>{card.isUnlocked ? '已解锁' : reqTribute > 0 ? `需求:${reqTribute}` : ''}</span>
                    <span>基数:{card.baseValue}</span>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* 诸犍 发现异兽 弹窗 */}
      <AnimatePresence>
        {zhujianModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-stone-900 border-2 border-amber-500 rounded-2xl p-6 max-w-md w-full flex flex-col items-center gap-4 text-center shadow-2xl"
            >
              <div className="flex items-center gap-2 text-amber-400 font-extrabold text-lg border-b border-amber-500/30 pb-2 w-full justify-center">
                <span>👁️ 诸犍 · 天眼发现异兽</span>
              </div>
              <p className="text-xs text-stone-300">
                请从查探到的敌方手牌中选择 1 只异兽，使其当前星级降低 2 点：
              </p>

              <div className="flex gap-3 justify-center my-2 flex-wrap">
                {zhujianModal.candidates.map((card) => (
                  <button
                    key={card.instanceId}
                    onClick={() => {
                      card.currentValue -= 2;
                      if (card.currentValue <= 0) {
                        setEnemy((prev) => {
                          const updatedHand = prev.hand.filter((c) => c.instanceId !== card.instanceId);
                          return {
                            ...prev,
                            hand: updatedHand,
                            discard: [...prev.discard, card],
                          };
                        });
                        addLog(`【诸犍】削弱了敌方【${card.name}】，星级降低 2 点并力竭阵亡！`);
                      } else {
                        addLog(`【诸犍】削弱了敌方【${card.name}】，当前星级变为 ${card.currentValue} 点！`);
                      }
                      setZhujianModal(null);
                    }}
                    className="p-3 bg-stone-800 border border-stone-600 hover:border-amber-400 hover:scale-105 transition-all rounded-xl w-28 h-36 flex flex-col justify-between text-left cursor-pointer group shadow-md"
                  >
                    <div className="flex justify-between font-black text-xs text-stone-100 group-hover:text-amber-300">
                      <span className="truncate">{card.name}</span>
                      <span className="text-amber-400 font-black">{card.currentValue}★</span>
                    </div>
                    <p className="text-[10px] text-stone-400 line-clamp-3 leading-tight">{card.description}</p>
                    <div className="bg-amber-950/80 text-amber-300 text-[10px] font-bold py-1 rounded text-center border border-amber-800/80">
                      选择使其 -2★
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
