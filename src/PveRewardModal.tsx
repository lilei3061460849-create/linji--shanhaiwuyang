import React from 'react';
import { Card, PvePlayer } from './types';
import { Trophy, Coins, Layers, ArrowRight, ShieldAlert, Check } from 'lucide-react';
import { motion } from 'motion/react';

interface PveRewardModalProps {
  player: PvePlayer;
  rewardLingshi: number;
  offeredBeasts: Card[];
  onRecruitBeast: (beast: Card) => void;
  onSkip: () => void;
}

export default function PveRewardModal({
  player,
  rewardLingshi,
  offeredBeasts,
  onRecruitBeast,
  onSkip,
}: PveRewardModalProps) {
  const isDeckFull = player.deck.length >= player.deckLimit;

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 bg-stone-900/95 text-stone-100 relative">
      <div className="w-full max-w-2xl bg-stone-800/90 border border-stone-700 rounded-3xl p-8 shadow-2xl flex flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-2">
          <div className="w-16 h-16 rounded-full bg-amber-950 border-2 border-amber-500 flex items-center justify-center shadow-lg shadow-amber-950/50">
            <Trophy className="w-8 h-8 text-amber-400" />
          </div>
          <h2 className="text-3xl font-black text-amber-400">大获全胜</h2>
          <div className="flex items-center gap-2 text-amber-300 font-bold bg-amber-950/60 border border-amber-800/60 px-4 py-1.5 rounded-full text-sm">
            <Coins className="w-4 h-4 text-amber-400" />
            获得 {rewardLingshi} 灵石战利品
          </div>
        </div>

        {/* Deck Space Warning / Indicator */}
        <div className="w-full flex justify-between items-center bg-stone-900/80 px-4 py-3 rounded-xl border border-stone-700">
          <div className="flex items-center gap-2 text-stone-300 font-bold text-sm">
            <Layers className="w-4 h-4 text-purple-400" />
            卡组容量: <span className="text-amber-400">{player.deck.length}</span> / {player.deckLimit}
          </div>

          {isDeckFull ? (
            <div className="flex items-center gap-1.5 text-red-400 font-bold text-xs bg-red-950/60 border border-red-800/60 px-3 py-1 rounded-lg">
              <ShieldAlert className="w-4 h-4" />
              卡组已满，无法加入新异兽
            </div>
          ) : (
            <div className="text-emerald-400 font-bold text-xs bg-emerald-950/60 border border-emerald-800/60 px-3 py-1 rounded-lg">
              还可纳奉 {player.deckLimit - player.deck.length} 只异兽
            </div>
          )}
        </div>

        {/* Offered Beasts Grid */}
        <div className="w-full flex flex-col gap-3">
          <span className="text-sm font-bold text-stone-400 text-center">
            {isDeckFull ? '发现以下野生异兽（但你的卡组已满，无法降服）：' : '选择一只异兽加入卡组，或跳过：'}
          </span>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
            {offeredBeasts.map((beast) => (
              <motion.button
                key={beast.id}
                whileHover={!isDeckFull ? { scale: 1.05, y: -4 } : {}}
                whileTap={!isDeckFull ? { scale: 0.95 } : {}}
                disabled={isDeckFull}
                onClick={() => onRecruitBeast(beast)}
                className={`relative p-4 rounded-2xl border flex flex-col justify-between items-start text-left transition-all shadow-md ${
                  isDeckFull
                    ? 'bg-stone-900/60 border-stone-800 opacity-60 cursor-not-allowed'
                    : 'bg-stone-800 hover:bg-stone-750 border-stone-600 hover:border-amber-500 cursor-pointer'
                }`}
              >
                <div className="flex justify-between items-start w-full mb-2">
                  <span className="font-bold text-base text-stone-100">{beast.name}</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-950 text-amber-400 font-black text-xs border border-amber-800">
                    {beast.baseValue}★
                  </span>
                </div>

                <p className="text-xs text-stone-300 leading-relaxed mb-4 min-h-[36px]">
                  {beast.description}
                </p>

                {isDeckFull ? (
                  <span className="w-full text-center py-1.5 bg-stone-800 border border-stone-700 rounded-lg text-xs font-bold text-stone-500">
                    卡组已满
                  </span>
                ) : (
                  <span className="w-full text-center py-1.5 bg-amber-600 hover:bg-amber-500 rounded-lg text-xs font-bold text-white shadow transition-colors flex items-center justify-center gap-1">
                    <Check className="w-3.5 h-3.5" /> 降服纳奉
                  </span>
                )}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Skip Button */}
        <button
          onClick={onSkip}
          className="mt-2 px-8 py-3 bg-stone-700 hover:bg-stone-600 rounded-xl font-bold text-stone-200 transition-colors border border-stone-600 shadow-md flex items-center gap-2"
        >
          <span>{isDeckFull ? '领赏离去' : '跳过，不收服异兽'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
