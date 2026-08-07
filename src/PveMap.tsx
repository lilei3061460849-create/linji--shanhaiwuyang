import React, { useEffect, useRef } from 'react';
import { PveMapNode, PvePlayer } from './types';
import { Heart, Coins, Layers, Eye, Shield, Sword, Sparkles, HelpCircle, Flame, MapPin } from 'lucide-react';
import { motion } from 'motion/react';

interface PveMapProps {
  player: PvePlayer;
  nodes: PveMapNode[];
  currentFloor: number;
  activeNodeId: string | null;
  onSelectNode: (node: PveMapNode) => void;
  onOpenDeckModal: () => void;
}

export default function PveMap({
  player,
  nodes,
  currentFloor,
  activeNodeId,
  onSelectNode,
  onOpenDeckModal,
}: PveMapProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Map coordinates calculation
  // Floor 0 -> 12 horizontally (X: 110px to ~2390px)
  // Vertical Y calculated dynamically so 4-7 nodes fit nicely without overlapping
  const getNodeCoords = (node: PveMapNode) => {
    const x = node.floor * 190 + 110;
    const sameFloorNodes = nodes.filter(n => n.floor === node.floor);
    const count = sameFloorNodes.length;
    let y = 280;
    if (count > 1) {
      y = 65 + (node.lane / (count - 1)) * 430;
    }
    return { x, y };
  };

  const getNodeIcon = (type: string) => {
    switch (type) {
      case 'INIT_DRAFT':
        return <Sparkles className="w-5 h-5 text-amber-300 animate-spin" />;
      case 'MONSTER':
        return <Sword className="w-4 h-4 text-amber-400" />;
      case 'ELITE':
        return <Flame className="w-4 h-4 text-red-500 animate-pulse" />;
      case 'ALTAR':
        return <Sparkles className="w-4 h-4 text-emerald-400" />;
      case 'EVENT':
        return <HelpCircle className="w-4 h-4 text-purple-400" />;
      case 'BOSS':
        return <Shield className="w-5 h-5 text-yellow-400 animate-bounce" />;
      default:
        return <Sword className="w-4 h-4 text-amber-400" />;
    }
  };

  const getNodeLabel = (type: string) => {
    switch (type) {
      case 'INIT_DRAFT':
        return '契约';
      case 'MONSTER':
        return '战斗';
      case 'ELITE':
        return '精英';
      case 'ALTAR':
        return '祭坛';
      case 'EVENT':
        return '奇遇';
      case 'BOSS':
        return 'BOSS';
      default:
        return '战斗';
    }
  };

  const isNodeSelectable = (node: PveMapNode) => {
    if (node.completed) return false;
    if (node.floor === 0) return true;
    if (node.floor === currentFloor) {
      if (currentFloor === 1) {
        const f0Completed = nodes.some(n => n.floor === 0 && n.completed);
        return f0Completed || true;
      }
      const prevFloorNodes = nodes.filter(n => n.floor === currentFloor - 1 && n.completed);
      if (prevFloorNodes.length === 0) return true;
      return prevFloorNodes.some(pn => pn.nextIds.includes(node.id));
    }
    return false;
  };

  // Auto scroll to current floor
  useEffect(() => {
    if (scrollContainerRef.current) {
      const targetX = Math.max(0, currentFloor * 190 - 150);
      scrollContainerRef.current.scrollTo({ left: targetX, behavior: 'smooth' });
    }
  }, [currentFloor]);

  // Build SVG connection lines
  const lines: { x1: number; y1: number; x2: number; y2: number; isActive: boolean; isPassed: boolean; key: string }[] = [];
  nodes.forEach(node => {
    const from = getNodeCoords(node);
    node.nextIds.forEach(nextId => {
      const targetNode = nodes.find(n => n.id === nextId);
      if (targetNode) {
        const to = getNodeCoords(targetNode);
        const isPassed = node.completed && targetNode.completed;
        const isActive = node.completed && targetNode.floor === currentFloor && isNodeSelectable(targetNode);
        lines.push({
          x1: from.x,
          y1: from.y,
          x2: to.x,
          y2: to.y,
          isActive,
          isPassed,
          key: `${node.id}->${targetNode.id}`,
        });
      }
    });
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-stone-900 text-stone-100 p-4 overflow-hidden relative">
      {/* Top Map Control Bar (Only map progress & deck viewer) */}
      <div className="bg-stone-850/90 border border-stone-750/80 rounded-2xl px-5 py-2.5 mb-3 flex justify-between items-center gap-4 shadow-lg shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-xs text-stone-300 font-bold bg-stone-900/90 px-3.5 py-1.5 rounded-xl border border-stone-750 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-amber-400" />
            <span>当前进展: <strong className="text-amber-400">第 {currentFloor} / 12 层</strong></span>
          </span>
        </div>

        <button
          onClick={onOpenDeckModal}
          className="flex items-center gap-2 px-4 py-1.5 bg-stone-800 hover:bg-stone-700 rounded-xl font-bold text-stone-200 transition-all border border-stone-700 shadow-md active:scale-95 text-xs cursor-pointer"
        >
          <Eye className="w-4 h-4 text-amber-400" />
          <span>查看已缔结卡组</span>
        </button>
      </div>

      {/* Horizontal Scrollable Map Container */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-x-auto overflow-y-hidden bg-stone-950/80 border border-stone-800 rounded-3xl relative shadow-inner scrollbar-thin scrollbar-thumb-stone-700"
      >
        <div className="w-[2580px] h-full min-h-[560px] relative p-4 flex items-center">
          {/* SVG Connecting Lines Canvas */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
            {lines.map(line => {
              const dx = (line.x2 - line.x1) * 0.45;
              const pathD = `M ${line.x1} ${line.y1} C ${line.x1 + dx} ${line.y1}, ${line.x2 - dx} ${line.y2}, ${line.x2} ${line.y2}`;
              return (
                <path
                  key={line.key}
                  d={pathD}
                  fill="none"
                  stroke={
                    line.isPassed
                      ? '#10b981'
                      : line.isActive
                      ? '#f59e0b'
                      : '#44403c'
                  }
                  strokeWidth={line.isActive || line.isPassed ? 3 : 1.5}
                  strokeDasharray={line.isActive ? '6 4' : 'none'}
                  className={line.isActive ? 'animate-pulse' : ''}
                />
              );
            })}
          </svg>

          {/* Floor Markers on top */}
          <div className="absolute top-3 left-0 w-full flex pointer-events-none z-10">
            {Array.from({ length: 13 }, (_, i) => i).map(fNum => {
              const x = fNum * 190 + 110;
              const isCurrent = fNum === currentFloor;
              return (
                <div
                  key={fNum}
                  style={{ left: `${x}px` }}
                  className={`absolute -translate-x-1/2 text-xs font-black tracking-wider px-2.5 py-0.5 rounded-full border shadow ${
                    fNum === 12
                      ? 'bg-red-950/80 text-red-400 border-red-700'
                      : fNum === 0
                      ? 'bg-amber-950/90 text-amber-300 border-amber-600'
                      : isCurrent
                      ? 'bg-amber-950/90 text-amber-400 border-amber-600 ring-2 ring-amber-500/30'
                      : 'bg-stone-900/80 text-stone-500 border-stone-800'
                  }`}
                >
                  {fNum === 0 ? '初始契约' : fNum === 12 ? '终极 BOSS' : `第 ${fNum} 层`}
                </div>
              );
            })}
          </div>

          {/* Interactive Map Nodes */}
          <div className="absolute inset-0 z-20 pointer-events-auto">
            {nodes.map(node => {
              const { x, y } = getNodeCoords(node);
              const selectable = isNodeSelectable(node);
              const isCompleted = node.completed;

              return (
                <div
                  key={node.id}
                  style={{ left: `${x}px`, top: `${y}px` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <motion.button
                    whileHover={selectable ? { scale: 1.18 } : {}}
                    whileTap={selectable ? { scale: 0.92 } : {}}
                    disabled={!selectable}
                    onClick={() => onSelectNode(node)}
                    className={`relative flex flex-col items-center justify-center w-14 h-14 rounded-2xl border-2 transition-all shadow-xl ${
                      isCompleted
                        ? 'bg-stone-900/80 border-stone-750 text-stone-500 opacity-50 cursor-default'
                        : selectable
                        ? 'bg-stone-800 border-amber-500 text-stone-100 ring-4 ring-amber-500/30 shadow-amber-900/50 cursor-pointer animate-bounce'
                        : node.floor === currentFloor
                        ? 'bg-stone-850 border-stone-700 text-stone-400 cursor-not-allowed'
                        : 'bg-stone-950/90 border-stone-800 text-stone-600 opacity-40 cursor-not-allowed'
                    }`}
                  >
                    <div className="mb-0.5">
                      {getNodeIcon(node.type)}
                    </div>
                    <span className="text-[10px] font-black tracking-tight leading-none">
                      {getNodeLabel(node.type)}
                    </span>
                  </motion.button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
