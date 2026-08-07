import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, BrainCircuit, RotateCcw, X, ChevronDown, ChevronUp, 
  Sparkles, Layers, Compass, Flame, CheckCircle2, XCircle, 
  Info, Calendar, Activity, Cpu, User, Trash2, BarChart2, Filter
} from 'lucide-react';
import { 
  GAME_VERSION, BattleRecord, AiKnowledgeBase, BeastDetailedStat,
  getBattleRecords, getAiKnowledgeBase, getBeastDetailedStats, clearAllHistory, rebuildAiKnowledgeBase 
} from './utils/historyStore';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'HISTORY' | 'BEAST_STATS' | 'KNOWLEDGE'>('HISTORY');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [records, setRecords] = useState<BattleRecord[]>(() => getBattleRecords());
  const [kb, setKb] = useState<AiKnowledgeBase>(() => getAiKnowledgeBase());
  const [beastStats, setBeastStats] = useState<BeastDetailedStat[]>(() => getBeastDetailedStats());
  const [sortBy, setSortBy] = useState<'WIN_RATE' | 'PICK_RATE' | 'PLAY_RATE'>('WIN_RATE');

  useEffect(() => {
    if (isOpen) {
      setRecords(getBattleRecords());
      setKb(getAiKnowledgeBase());
      setBeastStats(getBeastDetailedStats());
    }
  }, [isOpen]);

  const [showClearConfirm, setShowClearConfirm] = useState(false);

  if (!isOpen) return null;

  const handleClear = () => {
    clearAllHistory();
    setRecords([]);
    setKb(rebuildAiKnowledgeBase());
    setBeastStats(getBeastDetailedStats());
    setShowClearConfirm(false);
  };

  const toggleExpand = (id: string) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  const sortedBeastStats = [...beastStats].sort((a, b) => {
    if (sortBy === 'WIN_RATE') return b.winRate - a.winRate || b.pickRate - a.pickRate;
    if (sortBy === 'PICK_RATE') return b.pickRate - a.pickRate || b.winRate - a.winRate;
    if (sortBy === 'PLAY_RATE') return b.playRate - a.playRate || b.winRate - a.winRate;
    return 0;
  });

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="w-full max-w-4xl h-[90vh] max-h-[850px] bg-stone-900 border border-stone-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-stone-100"
        >
          {/* Header */}
          <header className="px-6 py-4 bg-stone-950/90 border-b border-stone-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-400">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-stone-100">历史战绩与 AI 知识库</h2>
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    版本 {GAME_VERSION}
                  </span>
                </div>
                <p className="text-xs text-stone-400">完整记录当前版本 AI 与玩家的操作决策、路线选择及高胜率胜利解法</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {showClearConfirm ? (
                <div className="flex items-center gap-1.5 bg-red-950/80 border border-red-800 px-2.5 py-1 rounded-xl">
                  <span className="text-xs text-red-200 font-bold">确定清空？</span>
                  <button
                    onClick={handleClear}
                    className="px-2 py-0.5 bg-red-600 hover:bg-red-500 rounded text-xs font-bold text-white transition-colors cursor-pointer"
                  >
                    确认
                  </button>
                  <button
                    onClick={() => setShowClearConfirm(false)}
                    className="px-2 py-0.5 bg-stone-800 hover:bg-stone-700 rounded text-xs text-stone-300 transition-colors cursor-pointer"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowClearConfirm(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-red-950/40 hover:bg-red-900/60 border border-red-800/60 rounded-xl text-xs text-red-300 transition-all cursor-pointer"
                  title="清空当前版本战绩"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>清空战绩</span>
                </button>
              )}
              <button
                onClick={onClose}
                className="p-2 hover:bg-stone-800 rounded-xl text-stone-400 hover:text-stone-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </header>

          {/* Navigation Tabs */}
          <div className="flex border-b border-stone-800 bg-stone-950/40 px-6 shrink-0 overflow-x-auto">
            <button
              onClick={() => setActiveTab('HISTORY')}
              className={`flex items-center gap-2 px-5 py-3 font-semibold text-sm border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'HISTORY'
                  ? 'border-amber-500 text-amber-400 bg-amber-500/5'
                  : 'border-transparent text-stone-400 hover:text-stone-200'
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>对局历史 ({records.length})</span>
            </button>

            <button
              onClick={() => {
                setBeastStats(getBeastDetailedStats());
                setActiveTab('BEAST_STATS');
              }}
              className={`flex items-center gap-2 px-5 py-3 font-semibold text-sm border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'BEAST_STATS'
                  ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                  : 'border-transparent text-stone-400 hover:text-stone-200'
              }`}
            >
              <BarChart2 className="w-4 h-4" />
              <span>异兽全维度统计 (选取率/出场率/胜率)</span>
            </button>

            <button
              onClick={() => {
                setKb(rebuildAiKnowledgeBase());
                setActiveTab('KNOWLEDGE');
              }}
              className={`flex items-center gap-2 px-5 py-3 font-semibold text-sm border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'KNOWLEDGE'
                  ? 'border-purple-500 text-purple-400 bg-purple-500/5'
                  : 'border-transparent text-stone-400 hover:text-stone-200'
              }`}
            >
              <BrainCircuit className="w-4 h-4" />
              <span>AI 胜利知识库 ({kb.solutions.length}套胜利解法)</span>
            </button>
          </div>

          {/* Content Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {activeTab === 'HISTORY' && (
              <div className="space-y-4">
                {records.length === 0 ? (
                  <div className="text-center py-16 space-y-3 bg-stone-950/30 rounded-2xl border border-stone-800/60">
                    <Info className="w-10 h-10 text-stone-600 mx-auto" />
                    <p className="text-stone-400 font-medium text-sm">当前版本 ({GAME_VERSION}) 暂无对局历史战绩</p>
                    <p className="text-stone-500 text-xs">去完成一局游历或模拟对战后，战绩与详细路线选择将自动记录在此。</p>
                  </div>
                ) : (
                  records.map((rec) => {
                    const isExpanded = expandedId === rec.id;
                    const dateStr = new Date(rec.timestamp).toLocaleString();
                    return (
                      <div 
                        key={rec.id}
                        className="bg-stone-950/60 border border-stone-800 hover:border-stone-700 rounded-2xl overflow-hidden transition-all shadow-md"
                      >
                        {/* Summary Bar */}
                        <div 
                          onClick={() => toggleExpand(rec.id)}
                          className="p-4 flex items-center justify-between cursor-pointer hover:bg-stone-800/30 transition-colors"
                        >
                          <div className="flex items-center gap-4">
                            <div className={`p-2 rounded-xl flex items-center justify-center font-bold text-xs ${
                              rec.result === 'WIN' 
                                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' 
                                : 'bg-stone-800 text-stone-400 border border-stone-700'
                            }`}>
                              {rec.result === 'WIN' ? (
                                <span className="flex items-center gap-1">
                                  <CheckCircle2 className="w-4 h-4 text-amber-400" />
                                  胜利
                                </span>
                              ) : (
                                <span className="flex items-center gap-1">
                                  <XCircle className="w-4 h-4 text-stone-400" />
                                  失败
                                </span>
                              )}
                            </div>

                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-stone-200 text-sm">
                                  {rec.mode === 'PVE' ? 'PVE 山海游历' : 'PVP 拟态对战'}
                                </span>
                                <span className="text-[11px] px-2 py-0.5 rounded-full bg-stone-800 text-stone-400 border border-stone-700 flex items-center gap-1">
                                  {rec.playerType === 'AI' ? <Cpu className="w-3 h-3 text-purple-400" /> : <User className="w-3 h-3 text-amber-400" />}
                                  {rec.playerType === 'AI' ? 'AI 模拟决策' : '玩家操控'}
                                </span>
                                {rec.floorReached && (
                                  <span className="text-[11px] px-2 py-0.5 rounded bg-amber-950/50 text-amber-300 border border-amber-800/60">
                                    到达第 {rec.floorReached} 层
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-stone-500 mt-1 flex items-center gap-2">
                                <Calendar className="w-3 h-3" />
                                <span>{dateStr}</span>
                                <span>•</span>
                                <span>异兽卡组: {rec.deck.map(c => c.name).slice(0, 5).join('、')}{rec.deck.length > 5 ? '...' : ''}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-xs text-amber-400/80 font-medium">
                              {isExpanded ? '收起详情' : '展开详细步骤'}
                            </span>
                            {isExpanded ? <ChevronUp className="w-4 h-4 text-stone-400" /> : <ChevronDown className="w-4 h-4 text-stone-400" />}
                          </div>
                        </div>

                        {/* Detailed Steps Expansion */}
                        {isExpanded && (
                          <div className="border-t border-stone-800/80 bg-stone-900/60 p-4 space-y-4">
                            <div>
                              <h4 className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                <Layers className="w-3.5 h-3.5 text-amber-500" />
                                最终异兽契约阵型 ({rec.deck.length}张)
                              </h4>
                              <div className="flex flex-wrap gap-2">
                                {rec.deck.map((card, idx) => (
                                  <div 
                                    key={idx}
                                    className="px-2.5 py-1 bg-stone-950 border border-stone-800 rounded-lg text-xs flex items-center gap-1.5"
                                  >
                                    <span className="text-amber-400 font-bold">★{card.baseValue}</span>
                                    <span className="text-stone-200 font-medium">{card.name}</span>
                                    {card.tribute && card.tribute > 0 && (
                                      <span className="text-[10px] text-red-400 bg-red-950/50 px-1 rounded border border-red-900/50">
                                        需祭品{card.tribute}
                                      </span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div>
                              <h4 className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                <Compass className="w-3.5 h-3.5 text-purple-400" />
                                AI / 玩家 决策路线与每一次出牌过程记录 ({rec.steps.length} 个事件节点)
                              </h4>
                              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1 text-xs">
                                {rec.steps.length === 0 ? (
                                  <p className="text-stone-500 italic">暂无详细日志步骤</p>
                                ) : (
                                  rec.steps.map((step, sIdx) => (
                                    <div 
                                      key={sIdx}
                                      className="p-2 bg-stone-950/80 rounded-lg border border-stone-800/80 flex items-start gap-2.5"
                                    >
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-800 text-stone-400 shrink-0 font-mono mt-0.5">
                                        #{sIdx + 1}
                                      </span>
                                      <div className="flex-1">
                                        <p className="text-stone-300 leading-relaxed">{step.description}</p>
                                        {step.resultText && (
                                          <p className="text-amber-400/90 text-[11px] mt-0.5">{step.resultText}</p>
                                        )}
                                      </div>
                                    </div>
                                  ))
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === 'BEAST_STATS' && (
              <div className="space-y-4">
                {/* Sort controls */}
                <div className="p-3 bg-stone-950/60 border border-stone-800 rounded-2xl flex items-center justify-between text-xs">
                  <span className="text-stone-400 flex items-center gap-1.5">
                    <Filter className="w-3.5 h-3.5 text-amber-400" />
                    排序依据：
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSortBy('WIN_RATE')}
                      className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                        sortBy === 'WIN_RATE'
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40 font-bold'
                          : 'bg-stone-900 text-stone-400 hover:text-stone-200 border border-stone-800'
                      }`}
                    >
                      按胜率排序
                    </button>
                    <button
                      onClick={() => setSortBy('PICK_RATE')}
                      className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                        sortBy === 'PICK_RATE'
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40 font-bold'
                          : 'bg-stone-900 text-stone-400 hover:text-stone-200 border border-stone-800'
                      }`}
                    >
                      按选取率排序
                    </button>
                    <button
                      onClick={() => setSortBy('PLAY_RATE')}
                      className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                        sortBy === 'PLAY_RATE'
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40 font-bold'
                          : 'bg-stone-900 text-stone-400 hover:text-stone-200 border border-stone-800'
                      }`}
                    >
                      按出场率排序
                    </button>
                  </div>
                </div>

                {/* Table / Cards list of Beast Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {sortedBeastStats.map((bs) => (
                    <div 
                      key={bs.cardId}
                      className="p-4 bg-stone-950/80 border border-stone-800 hover:border-stone-700 rounded-2xl space-y-3 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-bold font-mono">
                            ★{bs.baseValue}
                          </span>
                          <span className="font-bold text-stone-100 text-sm">{bs.cardName}</span>
                          {bs.tribute && bs.tribute > 0 && (
                            <span className="text-[10px] text-red-400 bg-red-950/60 px-1.5 py-0.5 rounded border border-red-900/60">
                              需祭品{bs.tribute}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-stone-500 font-mono">
                          包含局数: {bs.totalGames} 局
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-stone-800/80 text-center">
                        <div className="p-2 bg-stone-900/60 rounded-xl border border-stone-800">
                          <div className="text-[10px] text-stone-400">选取率 (Pick)</div>
                          <div className="text-sm font-bold text-amber-400">{bs.pickRate}%</div>
                          <div className="text-[10px] text-stone-500">{bs.pickCount} 次契约</div>
                        </div>

                        <div className="p-2 bg-stone-900/60 rounded-xl border border-stone-800">
                          <div className="text-[10px] text-stone-400">出场率 (Play)</div>
                          <div className="text-sm font-bold text-emerald-400">{bs.playRate}%</div>
                          <div className="text-[10px] text-stone-500">{bs.playCount} 次打出</div>
                        </div>

                        <div className="p-2 bg-stone-900/60 rounded-xl border border-stone-800">
                          <div className="text-[10px] text-stone-400">带卡胜率 (Win)</div>
                          <div className="text-sm font-bold text-purple-400">{bs.winRate}%</div>
                          <div className="text-[10px] text-stone-500">{bs.winCount} 胜</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'KNOWLEDGE' && (
              <div className="space-y-6">
                {/* Knowledge Overview Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-stone-950/80 border border-stone-800 rounded-2xl flex items-center gap-3">
                    <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
                      <Trophy className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs text-stone-400">已分析总对局数</div>
                      <div className="text-xl font-black text-stone-100">{kb.totalGames} 局</div>
                    </div>
                  </div>

                  <div className="p-4 bg-stone-950/80 border border-stone-800 rounded-2xl flex items-center gap-3">
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs text-stone-400">当前版本胜场总数</div>
                      <div className="text-xl font-black text-emerald-400">{kb.totalWins} 胜 (胜率 {kb.winRate}%)</div>
                    </div>
                  </div>

                  <div className="p-4 bg-stone-950/80 border border-stone-800 rounded-2xl flex items-center gap-3">
                    <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl text-purple-400">
                      <BrainCircuit className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs text-stone-400">版本同步机制</div>
                      <div className="text-xs font-bold text-purple-300">更新版本后自动重置知识库</div>
                    </div>
                  </div>
                </div>

                {/* Victory Solutions / Archetypes */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-stone-200 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>提取分析出的胜利解法与思路</span>
                  </h3>

                  <div className="grid grid-cols-1 gap-4">
                    {kb.solutions.map((sol) => (
                      <div 
                        key={sol.id}
                        className="p-5 bg-stone-950/80 border border-stone-800 rounded-2xl space-y-3 relative overflow-hidden"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="text-base font-bold text-amber-400 flex items-center gap-2">
                              {sol.title}
                            </h4>
                            <p className="text-xs text-stone-300 leading-relaxed mt-1">{sol.description}</p>
                          </div>
                          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 shrink-0">
                            胜率估算 ~{sol.winRate}%
                          </span>
                        </div>

                        <div className="pt-2 border-t border-stone-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="text-stone-400">核心异兽搭档:</span>
                            <div className="flex gap-1.5">
                              {sol.keyBeasts.map((bName, bIdx) => (
                                <span key={bIdx} className="px-2 py-0.5 bg-stone-900 border border-stone-700 rounded text-amber-300 font-medium">
                                  {bName}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="text-stone-400">
                            推荐祭品比例: <span className="text-stone-200 font-medium">{sol.recommendedTributeRatio}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Top Winning Cards */}
                {kb.topCards.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-stone-200 flex items-center gap-2">
                      <Flame className="w-4 h-4 text-red-400" />
                      <span>高胜率核心异兽统计榜 (版本 {GAME_VERSION})</span>
                    </h3>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {kb.topCards.map((tc) => (
                        <div key={tc.cardId} className="p-3 bg-stone-950/80 border border-stone-800 rounded-xl text-center space-y-1">
                          <div className="font-bold text-stone-200 text-sm">{tc.cardName}</div>
                          <div className="text-xs text-amber-400 font-semibold">{tc.winCount} 胜场</div>
                          <div className="text-[11px] text-stone-500">胜率 {tc.winRate}%</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Version & Strategic Advice */}
                <div className="p-4 bg-stone-950/60 border border-stone-800 rounded-2xl space-y-2">
                  <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-amber-500" />
                    <span>知识库实时策略指南</span>
                  </h4>
                  <ul className="list-disc list-inside space-y-1 text-xs text-stone-400 leading-relaxed">
                    {kb.strategicInsights.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

