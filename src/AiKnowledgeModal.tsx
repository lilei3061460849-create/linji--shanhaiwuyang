import React, { useState } from 'react';
import { X, BrainCircuit, Trophy, BarChart3, Download, RefreshCw, Sparkles, Sliders, Check, Copy } from 'lucide-react';
import { getAiKnowledgeBase, getBeastDetailedStats, exportBattleRecordsJson, clearAllHistory, getBattleRecords } from './utils/historyStore';
import { PvePlayer } from './types';

interface AiKnowledgeModalProps {
  onClose: () => void;
  player: PvePlayer;
  onUpdatePlayer: (p: PvePlayer) => void;
}

export default function AiKnowledgeModal({ onClose, player, onUpdatePlayer }: AiKnowledgeModalProps) {
  const [activeTab, setActiveTab] = useState<'KNOWLEDGE' | 'RECORDS' | 'DEBUG'>('KNOWLEDGE');
  const [copied, setCopied] = useState(false);

  const kb = getAiKnowledgeBase();
  const beastStats = getBeastDetailedStats();
  const records = getBattleRecords();

  const handleCopyJson = () => {
    const jsonStr = exportBattleRecordsJson();
    navigator.clipboard.writeText(jsonStr);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadJson = () => {
    const jsonStr = exportBattleRecordsJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shwy_battle_data_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in">
      <div className="w-full max-w-4xl bg-stone-900 border border-stone-700 rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-stone-100">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-stone-800 bg-stone-950/60">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-950 border border-blue-800 rounded-2xl text-blue-400">
              <BrainCircuit className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                山海 AI 知识库 & 战报分析系统
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-900/60 text-blue-300 border border-blue-700">
                  动态自我进化中
                </span>
              </h2>
              <p className="text-xs text-stone-400">
                实时累积学习局数：<strong className="text-amber-400">{kb.totalGames}</strong> 局 (通关胜率: <strong className="text-emerald-400">{kb.winRate}%</strong>)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white bg-stone-800 hover:bg-stone-700 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-stone-800 bg-stone-900/50 px-6 gap-2 pt-2">
          <button
            onClick={() => setActiveTab('KNOWLEDGE')}
            className={`px-4 py-2.5 font-bold text-xs rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
              activeTab === 'KNOWLEDGE'
                ? 'border-blue-500 text-blue-400 bg-stone-800/80'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Sparkles className="w-4 h-4" /> 异兽胜率 & AI 学习策略
          </button>
          <button
            onClick={() => setActiveTab('RECORDS')}
            className={`px-4 py-2.5 font-bold text-xs rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
              activeTab === 'RECORDS'
                ? 'border-emerald-500 text-emerald-400 bg-stone-800/80'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <BarChart3 className="w-4 h-4" /> 详细数据战报 & JSON 导出
          </button>
          <button
            onClick={() => setActiveTab('DEBUG')}
            className={`px-4 py-2.5 font-bold text-xs rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
              activeTab === 'DEBUG'
                ? 'border-amber-500 text-amber-400 bg-stone-800/80'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Sliders className="w-4 h-4" /> 数值调试与难度平滑
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {activeTab === 'KNOWLEDGE' && (
            <div className="space-y-6">
              {/* Strategic Insights */}
              <div className="bg-stone-800/60 border border-stone-700/80 rounded-2xl p-4 space-y-2">
                <h3 className="text-xs font-extrabold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                  <BrainCircuit className="w-4 h-4" /> AI 策略分析与心得 (实时生成)
                </h3>
                <ul className="text-xs text-stone-300 space-y-1.5 list-disc list-inside">
                  {kb.strategicInsights.map((insight, i) => (
                    <li key={i} className="leading-relaxed">{insight}</li>
                  ))}
                </ul>
              </div>

              {/* Beast Detailed Win Rates Leaderboard */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-amber-400 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" /> 异兽出场 & 胜率排行榜 (AI 自动加权判定)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {beastStats.slice(0, 10).map((stat) => (
                    <div
                      key={stat.cardId}
                      className="p-3.5 bg-stone-800/80 border border-stone-700/80 rounded-2xl flex justify-between items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-stone-100">{stat.cardName}</span>
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-stone-700 text-amber-300">
                            {stat.baseValue}★
                          </span>
                          {stat.tribute && stat.tribute > 0 && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-950 text-red-400 border border-red-800">
                              需要{stat.tribute}祭品
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-stone-400 mt-1">
                          入队 {stat.pickCount} 次 ({stat.pickRate}%) | 出场 {stat.playCount} 次
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-black text-emerald-400">{stat.winRate}%</span>
                        <p className="text-[10px] text-stone-500">通关胜率</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'RECORDS' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center bg-stone-850 p-4 rounded-2xl border border-stone-750">
                <div>
                  <h3 className="text-sm font-bold text-stone-100">详细对战数据导出 (可将数据发送给协助调整)</h3>
                  <p className="text-xs text-stone-400">包含了近 50 局 AI 托管对局的详细探索步骤、选择路径及战果</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyJson}
                    className="px-3.5 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all border border-stone-700"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? '已复制 JSON' : '复制数据 JSON'}</span>
                  </button>
                  <button
                    onClick={handleDownloadJson}
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-md"
                  >
                    <Download className="w-4 h-4" />
                    <span>导出 JSON 文件</span>
                  </button>
                </div>
              </div>

              {/* Records List */}
              <div className="space-y-3">
                <h3 className="text-xs font-extrabold text-stone-400 uppercase tracking-wider">最近 15 局游历对局明细列表</h3>
                {records.length === 0 ? (
                  <p className="text-xs text-stone-500 italic p-4 text-center">暂无战报记录，进行几局游历后自动生成。</p>
                ) : (
                  records.slice(0, 15).map((rec) => (
                    <div
                      key={rec.id}
                      className="p-4 bg-stone-800/60 border border-stone-750 rounded-2xl flex justify-between items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-black px-2.5 py-0.5 rounded-lg border ${
                              rec.result === 'WIN'
                                ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                                : 'bg-red-950 text-red-400 border-red-800'
                            }`}
                          >
                            {rec.result === 'WIN' ? '通关大捷' : '中途战败'}
                          </span>
                          <span className="text-xs text-stone-300 font-bold">
                            到达第 {rec.floorReached || 1} 层
                          </span>
                          <span className="text-[10px] text-stone-500">
                            {new Date(rec.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="text-xs text-stone-400">
                          卡组构筑: {rec.deck.map(c => c.name).join('、') || '初始卡组'}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-stone-400">共 {rec.steps.length} 步决策记录</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'DEBUG' && (
            <div className="space-y-6">
              <div className="bg-amber-950/30 border border-amber-800/60 rounded-2xl p-4">
                <h3 className="text-sm font-bold text-amber-400 flex items-center gap-2 mb-2">
                  <Sliders className="w-4 h-4" /> 开发者/测试者数值平滑调节
                </h3>
                <p className="text-xs text-stone-300 leading-relaxed">
                  可以通过下方控件实时调整游戏基础参数，从而测试最完美的难度平衡体验：
                </p>

                <div className="mt-4 space-y-4">
                  {/* Player HP Adjustment */}
                  <div className="flex items-center justify-between p-3 bg-stone-800/80 rounded-xl border border-stone-700">
                    <div>
                      <span className="text-xs font-bold text-stone-200">玩家当前/最大生命值</span>
                      <p className="text-[10px] text-stone-400">增加玩家基础生命值可大幅降低前期死亡率</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onUpdatePlayer({ ...player, hp: Math.max(10, player.hp - 5), maxHp: Math.max(10, player.maxHp - 5) })}
                        className="px-2.5 py-1 bg-stone-700 hover:bg-stone-600 rounded text-xs font-bold text-stone-200"
                      >
                        -5 HP
                      </button>
                      <span className="text-sm font-black text-amber-400 w-12 text-center">{player.hp} HP</span>
                      <button
                        onClick={() => onUpdatePlayer({ ...player, hp: player.hp + 5, maxHp: player.maxHp + 5 })}
                        className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 rounded text-xs font-bold text-white"
                      >
                        +5 HP
                      </button>
                    </div>
                  </div>

                  {/* Lingshi Boost */}
                  <div className="flex items-center justify-between p-3 bg-stone-800/80 rounded-xl border border-stone-700">
                    <div>
                      <span className="text-xs font-bold text-stone-200">直接增加灵石储备</span>
                      <p className="text-[10px] text-stone-400">用于祭坛封印弱牌或扩充卡组容量</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onUpdatePlayer({ ...player, lingshi: player.lingshi + 100 })}
                        className="px-3 py-1 bg-emerald-700 hover:bg-emerald-600 text-white rounded text-xs font-bold"
                      >
                        +100 灵石
                      </button>
                    </div>
                  </div>

                  {/* Reset History */}
                  <div className="flex items-center justify-between p-3 bg-red-950/30 rounded-xl border border-red-800/50 mt-6">
                    <div>
                      <span className="text-xs font-bold text-red-300">重置清空所有 AI 战报与知识库数据</span>
                      <p className="text-[10px] text-red-400/80">重新开始新一轮无污染的胜率测试</p>
                    </div>
                    <button
                      onClick={() => {
                        if (confirm('确定清空所有历史战报和 AI 知识库数据重新积累吗？')) {
                          clearAllHistory();
                          onClose();
                        }
                      }}
                      className="px-3 py-1.5 bg-red-800 hover:bg-red-700 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> 清空重新积累
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
