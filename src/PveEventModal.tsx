import React, { useState } from 'react';
import { Card, PvePlayer } from './types';
import { ALIEN_BEASTS } from './cards';
import { cloneCard } from './utils';
import { HelpCircle, Sparkles, Coins, Heart, ShieldAlert, ArrowRight } from 'lucide-react';

interface PveEventModalProps {
  player: PvePlayer;
  onUpdatePlayer: (newPlayer: PvePlayer) => void;
  onLeave: () => void;
  isAutoAi?: boolean;
}

interface GameEvent {
  id: string;
  title: string;
  description: string;
  options: {
    label: string;
    subText: string;
    action: (player: PvePlayer) => { updatedPlayer: PvePlayer; msg: string };
  }[];
}

export default function PveEventModal({ player, onUpdatePlayer, onLeave, isAutoAi = false }: PveEventModalProps) {
  const [eventResultMsg, setEventResultMsg] = useState<string | null>(null);
  const [hasChosen, setHasChosen] = useState(false);

  const ALL_EVENTS: GameEvent[] = [
    {
      id: 'spring',
      title: '古泉奇遇',
      description: '你来到一处深山幽谷，四周环绕着流光溢彩的古泉。泉水散发着令人神清气爽的清香。',
      options: [
        {
          label: '畅饮泉水',
          subText: '恢复 8 点生命值',
          action: (p) => {
            const newHp = Math.min(p.maxHp, p.hp + 8);
            return {
              updatedPlayer: { ...p, hp: newHp },
              msg: '畅饮古泉，清凉之气涤荡全身，恢复了 8 点生命值！',
            };
          },
        },
        {
          label: '投石致敬',
          subText: '消耗 20 灵石，随机一只异兽基础点数永久+1',
          action: (p) => {
            if (p.lingshi < 20) {
              return { updatedPlayer: p, msg: '灵石不足（需要 20 灵石）！' };
            }
            if (p.deck.length === 0) {
              return { updatedPlayer: p, msg: '卡组中没有异兽！' };
            }
            const newDeck = [...p.deck];
            const randIdx = Math.floor(Math.random() * newDeck.length);
            const card = { ...newDeck[randIdx] };
            card.baseValue += 1;
            card.currentValue += 1;
            newDeck[randIdx] = card;

            return {
              updatedPlayer: {
                ...p,
                lingshi: p.lingshi - 20,
                deck: newDeck,
              },
              msg: `消耗 20 灵石，古泉显灵！【${card.name}】基础点数永久+1（现为 ${card.baseValue}点）`,
            };
          },
        },
      ],
    },
    {
      id: 'ruins',
      title: '凶兽残痕',
      description: '你踏入一片荒芜的古战场，地面残留着上古凶兽的巨大骨骸，骨骸周围隐隐散落着未被发现的灵石。',
      options: [
        {
          label: '冒险搜寻',
          subText: '获得 45 灵石，遭受遗怒受到 3 点伤害',
          action: (p) => {
            const newHp = Math.max(1, p.hp - 3);
            return {
              updatedPlayer: {
                ...p,
                hp: newHp,
                lingshi: p.lingshi + 45,
              },
              msg: '强忍着凶兽残存威压搜寻，获得 45 灵石，但失去了 3 点生命。',
            };
          },
        },
        {
          label: '默默离去',
          subText: '安然离去，无损无益',
          action: (p) => ({
            updatedPlayer: p,
            msg: '你对上古凶兽怀着敬畏之心，选择避开危机默默离开。',
          }),
        },
      ],
    },
    {
      id: 'mural',
      title: '仙人留印',
      description: '峭壁之上刻有一幅古老的天书铭文，传闻乃上古仙人参悟天地法则时所留。',
      options: [
        {
          label: '静坐参悟',
          subText: '最大生命值永久 +4',
          action: (p) => ({
            updatedPlayer: { ...p, maxHp: p.maxHp + 4, hp: p.hp + 4 },
            msg: '感悟天地至理，你的生命上限永久 +4！',
          }),
        },
        {
          label: '献祭扩容',
          subText: '消耗 30 灵石，卡组上限永久 +1',
          action: (p) => {
            if (p.lingshi < 30) {
              return { updatedPlayer: p, msg: '灵石不足（需要 30 灵石）！' };
            }
            return {
              updatedPlayer: {
                ...p,
                lingshi: p.lingshi - 30,
                deckLimit: p.deckLimit + 1,
              },
              msg: '消耗 30 灵石，开拓驭兽识海，卡组容量上限+1！',
            };
          },
        },
      ],
    },
    {
      id: 'trial',
      title: '异兽试炼',
      description: '一只流浪的上古幼兽在路旁向你展示敌意。试炼成功或许可将其收服。',
      options: [
        {
          label: '接受试炼',
          subText: '失去 2 生命，收服一只异兽（若卡组已满则无法加入）',
          action: (p) => {
            if (p.deck.length >= p.deckLimit) {
              return {
                updatedPlayer: p,
                msg: '卡组已满，无法加入新异兽！试炼未开启。',
              };
            }
            const candidates = ALIEN_BEASTS.filter(b => b.baseValue <= 3);
            const beast = cloneCard(candidates[Math.floor(Math.random() * candidates.length)]);
            const newHp = Math.max(1, p.hp - 2);

            return {
              updatedPlayer: {
                ...p,
                hp: newHp,
                deck: [...p.deck, beast],
              },
              msg: `通过了幼兽试炼！成功收服【${beast.name}】（${beast.baseValue}★）加入卡组！`,
            };
          },
        },
        {
          label: '赠与灵果',
          subText: '无痛离去，获得 20 灵石',
          action: (p) => ({
            updatedPlayer: { ...p, lingshi: p.lingshi + 20 },
            msg: '你将野果赠与幼兽，幼兽衔来 20 灵石作为答谢！',
          }),
        },
      ],
    },
  ];

  // Pick a random event based on time / session
  const [currentEvent] = useState<GameEvent>(
    () => ALL_EVENTS[Math.floor(Math.random() * ALL_EVENTS.length)]
  );

  const handleOptionClick = (optIndex: number) => {
    setHasChosen(true);
    const opt = currentEvent.options[optIndex];
    const { updatedPlayer, msg } = opt.action(player);
    onUpdatePlayer(updatedPlayer);
    setEventResultMsg(msg);
  };

  // AI Auto Event Choice & Auto Leave
  React.useEffect(() => {
    if (!isAutoAi) return;

    if (!hasChosen && !eventResultMsg) {
      const timer = setTimeout(() => {
        handleOptionClick(0);
      }, 500);
      return () => clearTimeout(timer);
    }

    if (eventResultMsg) {
      const leaveTimer = setTimeout(() => {
        onLeave();
      }, 800);
      return () => clearTimeout(leaveTimer);
    }
  }, [isAutoAi, hasChosen, eventResultMsg]);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 bg-stone-900/95 text-stone-100 relative">
      <div className="w-full max-w-2xl bg-stone-800/90 border border-stone-700 rounded-3xl p-8 shadow-2xl flex flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-2">
          <div className="w-16 h-16 rounded-full bg-purple-950 border-2 border-purple-500 flex items-center justify-center shadow-lg shadow-purple-950/50">
            <HelpCircle className="w-8 h-8 text-purple-400" />
          </div>
          <h2 className="text-3xl font-black text-purple-400">{currentEvent.title}</h2>
        </div>

        <p className="text-stone-300 text-sm md:text-base text-center leading-relaxed max-w-lg bg-stone-900/60 p-4 rounded-2xl border border-stone-700/50">
          {currentEvent.description}
        </p>

        {/* Options */}
        {!eventResultMsg ? (
          <div className="flex flex-col gap-3 w-full mt-2">
            {currentEvent.options.map((opt, idx) => (
              <button
                key={idx}
                onClick={() => handleOptionClick(idx)}
                className="p-4 rounded-2xl bg-stone-800 border border-stone-600 hover:border-purple-500 hover:bg-stone-750 text-left transition-all flex justify-between items-center group cursor-pointer shadow-md active:scale-98"
              >
                <div>
                  <div className="font-bold text-stone-100 text-base group-hover:text-purple-300">
                    {opt.label}
                  </div>
                  <div className="text-xs text-stone-400 mt-0.5">{opt.subText}</div>
                </div>
                <ArrowRight className="w-5 h-5 text-stone-500 group-hover:text-purple-400 transition-transform group-hover:translate-x-1" />
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-6 w-full mt-2">
            <div className="p-4 rounded-2xl bg-purple-950/40 border border-purple-700/60 text-purple-200 text-sm text-center w-full font-bold">
              {eventResultMsg}
            </div>

            <button
              onClick={onLeave}
              className="px-8 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl shadow-lg shadow-purple-950/50 transition-colors"
            >
              继续前行
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
