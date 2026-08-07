import React, { useState } from 'react';
import { Card, PvePlayer } from './types';
import { Sparkles, Heart, Flame, Shield, X, ArrowUpRight, Coins } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface PveAltarProps {
  player: PvePlayer;
  onUpdatePlayer: (newPlayer: PvePlayer) => void;
  onLeave: () => void;
  isAutoAi?: boolean;
}

export default function PveAltar({ player, onUpdatePlayer, onLeave, isAutoAi = false }: PveAltarProps) {
  const [selectedAction, setSelectedAction] = useState<'CONTRACT' | 'SEAL' | null>(null);
  const [actionDone, setActionDone] = useState(false);
  const [message, setMessage] = useState<string>('山海古木散发着柔和圣光，每次进入祭坛仅可选择一项祈愿行动。');

  // AI Auto Altar Decision with Lingshi usage (strictly 1 action per altar)
  React.useEffect(() => {
    if (!isAutoAi || actionDone) return;

    const timer = setTimeout(() => {
      let updatedPlayer = { ...player };
      let didAction = false;

      // 1. Spend 35 Lingshi to Seal weak beast (baseValue <= 2)
      if (!didAction && updatedPlayer.lingshi >= 35 && updatedPlayer.deck.length > 3) {
        const weakest = [...updatedPlayer.deck].sort((a, b) => a.baseValue - b.baseValue)[0];
        if (weakest && weakest.baseValue <= 2) {
          const newDeck = updatedPlayer.deck.filter(c => c.instanceId !== weakest.instanceId);
          updatedPlayer.lingshi -= 35;
          updatedPlayer.deck = newDeck;
          setMessage(`[AI 托管] 消耗 35 灵石，彻底封印剔除弱牌【${weakest.name}】！`);
          didAction = true;
        }
      }

      // 2. Bath to heal if HP < 70%
      if (!didAction && updatedPlayer.hp < updatedPlayer.maxHp * 0.7) {
        const healAmount = Math.round(updatedPlayer.maxHp * 0.3);
        updatedPlayer.hp = Math.min(updatedPlayer.maxHp, updatedPlayer.hp + healAmount);
        setMessage(`[AI 托管] 沐浴圣泉，恢复了 ${healAmount} 点生命值！`);
        didAction = true;
      }

      // 3. Spend 80 Lingshi to Enhance Capacity if deck full
      if (!didAction && updatedPlayer.lingshi >= 80 && updatedPlayer.deck.length >= updatedPlayer.deckLimit) {
        updatedPlayer.lingshi -= 80;
        updatedPlayer.deckLimit += 1;
        setMessage(`[AI 托管] 消耗 80 灵石，卡组容量提升至 ${updatedPlayer.deckLimit} 只！`);
        didAction = true;
      }

      // 4. Contract Beast baseValue +2
      if (!didAction && updatedPlayer.deck.length > 0) {
        const newDeck = [...updatedPlayer.deck];
        let targetIdx = newDeck.findIndex(c => !c.isContracted);
        if (targetIdx === -1) targetIdx = 0;

        const targetCard = { ...newDeck[targetIdx] };
        targetCard.baseValue += 2;
        targetCard.currentValue += 2;
        targetCard.isContracted = true;
        newDeck[targetIdx] = targetCard;

        updatedPlayer.deck = newDeck;
        setMessage(`[AI 托管] 异兽【${targetCard.name}】注入圣灵，星级永久+2！`);
        didAction = true;
      }

      if (didAction) {
        onUpdatePlayer(updatedPlayer);
        setActionDone(true);
      }

      // Leave altar after taking action
      const leaveTimer = setTimeout(() => {
        onLeave();
      }, 1000);

      return () => clearTimeout(leaveTimer);
    }, 600);

    return () => clearTimeout(timer);
  }, [isAutoAi, actionDone]);

  // 1. Bath (沐浴): Recover 30% max HP
  const handleBath = () => {
    if (actionDone) return;
    const healAmount = Math.round(player.maxHp * 0.3);
    const newHp = Math.min(player.maxHp, player.hp + healAmount);
    onUpdatePlayer({ ...player, hp: newHp });
    setActionDone(true);
    setMessage(`沐浴圣水，恢复了 ${healAmount} 点生命值！(本次祭坛祈愿已完成)`);
  };

  // 2. Contract (契约): Select an uncontracted beast -> baseValue +2
  const handleContractBeast = (cardIndex: number) => {
    if (actionDone) return;
    const newDeck = [...player.deck];
    const targetCard = { ...newDeck[cardIndex] };
    targetCard.baseValue += 2;
    targetCard.currentValue += 2;
    targetCard.isContracted = true;
    newDeck[cardIndex] = targetCard;

    onUpdatePlayer({ ...player, deck: newDeck });
    setActionDone(true);
    setSelectedAction(null);
    setMessage(`【${targetCard.name}】注入圣木之灵，契约升级！基础点数永久+2（现为${targetCard.baseValue}点）。(本次祭坛祈愿已完成)`);
  };

  // 3. Seal (封印): Spend 35 Lingshi to delete a card
  const handleSealBeast = (cardIndex: number) => {
    if (actionDone) return;
    if (player.lingshi < 35) return;
    if (player.deck.length <= 1) {
      setMessage('卡组至少保留一只异兽，无法继续封印！');
      return;
    }
    const newDeck = [...player.deck];
    const removed = newDeck.splice(cardIndex, 1)[0];

    onUpdatePlayer({
      ...player,
      lingshi: player.lingshi - 35,
      deck: newDeck,
    });
    setActionDone(true);
    setSelectedAction(null);
    setMessage(`消耗 35 灵石，成功将【${removed.name}】彻底封印！(本次祭坛祈愿已完成)`);
  };

  // 4. Enhance (强化): Spend 80 Lingshi -> deckLimit +1
  const handleEnhanceCap = () => {
    if (actionDone) return;
    if (player.lingshi < 80) {
      setMessage('灵石不足（需要 80 灵石）！');
      return;
    }
    onUpdatePlayer({
      ...player,
      lingshi: player.lingshi - 80,
      deckLimit: player.deckLimit + 1,
    });
    setActionDone(true);
    setMessage(`消耗 80 灵石，卡组上限提升至 ${player.deckLimit + 1} 只异兽！(本次祭坛祈愿已完成)`);
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 bg-stone-900/95 text-stone-100 relative">
      <div className="w-full max-w-3xl bg-stone-800/90 border border-stone-700 rounded-3xl p-8 shadow-2xl flex flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-2">
          <div className="w-16 h-16 rounded-full bg-emerald-950 border-2 border-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-950/50 animate-pulse">
            <Sparkles className="w-8 h-8 text-emerald-400" />
          </div>
          <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-amber-300">
            神木祭坛
          </h2>
          <div className="flex items-center gap-4 bg-stone-900/90 border border-stone-700/80 px-4 py-1.5 rounded-full text-xs font-bold my-1 shadow-inner">
            <span className="text-red-400 flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 fill-red-400/20 text-red-400" /> 生命: {player.hp} / {player.maxHp}
            </span>
            <span className="w-1 h-1 rounded-full bg-stone-700" />
            <span className="text-amber-400 flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-amber-400" /> 灵石: {player.lingshi}
            </span>
            <span className="w-1 h-1 rounded-full bg-stone-700" />
            <span className="text-purple-300 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-purple-400" /> 卡组: {player.deck.length} / {player.deckLimit}
            </span>
          </div>
          <p className="text-stone-300 text-sm text-center max-w-md">{message}</p>
        </div>

        {/* Option Action Grid */}
        {!selectedAction && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mt-2">
            {/* Bath Option */}
            <button
              disabled={actionDone}
              onClick={handleBath}
              className={`p-5 rounded-2xl border text-left flex flex-col gap-2 transition-all ${
                actionDone
                  ? 'bg-stone-800/40 border-stone-700/50 opacity-50 cursor-not-allowed'
                  : 'bg-emerald-950/30 border-emerald-600/50 hover:bg-emerald-900/40 hover:border-emerald-500 cursor-pointer shadow-lg active:scale-98'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-400 text-lg flex items-center gap-2">
                  <Heart className="w-5 h-5 text-emerald-400" /> 沐浴圣水
                </span>
                <span className="text-xs text-emerald-300/80 bg-emerald-950 px-2 py-1 rounded-full border border-emerald-800">
                  免费
                </span>
              </div>
              <p className="text-xs text-stone-300">
                在温润灵泉中修养身体，恢复 30% 最大生命值 (+{Math.round(player.maxHp * 0.3)} HP)。
              </p>
            </button>

            {/* Contract Option */}
            <button
              disabled={actionDone}
              onClick={() => setSelectedAction('CONTRACT')}
              className={`p-5 rounded-2xl border text-left flex flex-col gap-2 transition-all ${
                actionDone
                  ? 'bg-stone-800/40 border-stone-700/50 opacity-50 cursor-not-allowed'
                  : 'bg-amber-950/30 border-amber-600/50 hover:bg-amber-900/40 hover:border-amber-500 cursor-pointer shadow-lg active:scale-98'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-400 text-lg flex items-center gap-2">
                  <Flame className="w-5 h-5 text-amber-400" /> 灵魂契约
                </span>
                <span className="text-xs text-amber-300/80 bg-amber-950 px-2 py-1 rounded-full border border-amber-800">
                  免费
                </span>
              </div>
              <p className="text-xs text-stone-300">
                为卡组中的一只异兽注入祭坛之力，使其星级(基础点数)永久 +2。
              </p>
            </button>

            {/* Seal Option */}
            <button
              disabled={actionDone}
              onClick={() => setSelectedAction('SEAL')}
              className={`p-5 rounded-2xl border text-left flex flex-col gap-2 transition-all ${
                actionDone
                  ? 'bg-stone-800/40 border-stone-700/50 opacity-50 cursor-not-allowed'
                  : 'bg-purple-950/30 border-purple-600/50 hover:bg-purple-900/40 hover:border-purple-500 cursor-pointer shadow-lg active:scale-98'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-purple-400 text-lg flex items-center gap-2">
                  <Shield className="w-5 h-5 text-purple-400" /> 封印流放
                </span>
                <span className="text-xs text-purple-300/80 bg-purple-950 px-2.5 py-1 rounded-full border border-purple-800 font-bold">
                  35 灵石
                </span>
              </div>
              <p className="text-xs text-stone-300">
                消耗 35 灵石将卡组中多余或弱小的异兽彻底移除，精简卡组构造！
              </p>
            </button>

            {/* Enhance Option */}
            <button
              disabled={actionDone}
              onClick={handleEnhanceCap}
              className={`p-5 rounded-2xl border text-left flex flex-col gap-2 transition-all ${
                actionDone
                  ? 'bg-stone-800/40 border-stone-700/50 opacity-50 cursor-not-allowed'
                  : 'bg-blue-950/30 border-blue-600/50 hover:bg-blue-900/40 hover:border-blue-500 cursor-pointer shadow-lg active:scale-98'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-blue-400 text-lg flex items-center gap-2">
                  <ArrowUpRight className="w-5 h-5 text-blue-400" /> 扩充上限
                </span>
                <span className="text-xs text-blue-300/80 bg-blue-950 px-2.5 py-1 rounded-full border border-blue-800 font-bold">
                  80 灵石
                </span>
              </div>
              <p className="text-xs text-stone-300">
                扩张驭兽空间，使卡组的最大可容纳异兽上限永久 +1 (当前上限: {player.deckLimit})。
              </p>
            </button>
          </div>
        )}

        {/* Selection Modal for Contract or Seal */}
        {selectedAction && (
          <div className="w-full flex flex-col items-center gap-4 bg-stone-900/90 p-6 rounded-2xl border border-stone-700">
            <div className="flex justify-between items-center w-full">
              <h3 className="font-bold text-lg text-amber-400">
                {selectedAction === 'CONTRACT' ? '请选择一只要契约提升的异兽 (星级+2)' : '请选择一只要从卡组彻底封印剔除的异兽 (消耗35灵石)'}
              </h3>
              <button
                onClick={() => setSelectedAction(null)}
                className="p-1 hover:bg-stone-800 rounded-lg text-stone-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 w-full max-h-60 overflow-y-auto p-2">
              {player.deck.map((card, idx) => (
                <button
                  key={card.instanceId || idx}
                  onClick={() =>
                    selectedAction === 'CONTRACT' ? handleContractBeast(idx) : handleSealBeast(idx)
                  }
                  className="p-3 bg-stone-800 border border-stone-600 hover:border-amber-500 rounded-xl flex flex-col items-center gap-1 transition-all hover:scale-105 text-left"
                >
                  <div className="flex justify-between w-full font-bold text-stone-200 text-sm">
                    <span>{card.name}</span>
                    <span className="text-amber-400 font-extrabold">{card.baseValue}★</span>
                  </div>
                  <p className="text-[10px] text-stone-400 line-clamp-2">{card.description}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Leave Altar Button */}
        <button
          onClick={onLeave}
          className="px-8 py-3 bg-stone-700 hover:bg-stone-600 rounded-xl font-bold text-stone-200 transition-colors border border-stone-600 shadow-lg mt-2"
        >
          离开祭坛，继续踏上旅程
        </button>
      </div>
    </div>
  );
}
