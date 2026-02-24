/**
 * 科技树网格组件
 * 
 * 简化的科技树可视化，只显示类别分组
 */

import React, { useMemo, useState, useRef } from 'react';
import { TechNode, TechEra } from '../../../type/systems';
import { TechNodeCard, TechStatus } from './TechNodeCard';
import { TechConnections } from './TechConnection';
import { getAllTechs, getTechConnections } from '../../../data/techData';
import { GameState } from '../../../type/state';

interface TechTreeGridProps {
  state: GameState;
  selectedTechId: string | null;
  onSelectTech: (techId: string) => void;
  onStartResearch: (techId: string) => void;
}

const NODE_WIDTH = 160;
const NODE_HEIGHT = 100;
const GAP_X = 60;
const GAP_Y = 40;

const CATEGORY_ORDER = [
  'AGRICULTURE',
  'INDUSTRY',
  'INFRASTRUCTURE',
  'COMMERCE',
  'CULTURE',
  'EXPLORATION'
];

const CATEGORY_NAMES: Record<string, string> = {
  'AGRICULTURE': '🌾 农业',
  'INDUSTRY': '⚙️ 工业',
  'INFRASTRUCTURE': '🏗️ 建设',
  'COMMERCE': '💰 商业',
  'CULTURE': '📚 文化',
  'EXPLORATION': '🗺️ 探索'
};

export const TechTreeGrid: React.FC<TechTreeGridProps> = ({
  state,
  selectedTechId,
  onSelectTech,
  onStartResearch
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const allTechs = useMemo(() => getAllTechs(), []);

  const techsByCategory = useMemo(() => {
    const map = new Map<string, TechNode[]>();
    for (const cat of CATEGORY_ORDER) {
      map.set(cat, []);
    }
    for (const tech of allTechs) {
      const list = map.get(tech.category);
      if (list) {
        list.push(tech);
      }
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.position?.x || 0) - (b.position?.x || 0));
    }
    return map;
  }, [allTechs]);

  const techPositions = useMemo(() => {
    const positions = new Map<string, { x: number; y: number }>();
    let categoryIndex = 0;
    for (const category of CATEGORY_ORDER) {
      const techs = techsByCategory.get(category) || [];
      techs.forEach((tech, index) => {
        positions.set(tech.id, { x: index, y: categoryIndex });
      });
      categoryIndex++;
    }
    return positions;
  }, [techsByCategory]);

  const getTechStatus = (tech: TechNode): TechStatus => {
    if (state.unlockedTechs.includes(tech.id)) {
      return 'unlocked';
    }
    if (state.currentResearch?.techId === tech.id) {
      return 'researching';
    }
    const prerequisitesMet = tech.prerequisites.every(prereq => 
      state.unlockedTechs.includes(prereq)
    );
    if (prerequisitesMet) {
      return 'available';
    }
    return 'locked';
  };

  const connections = useMemo(() => {
    const techConnections = getTechConnections();
    return techConnections.map(conn => {
      const fromPos = techPositions.get(conn.from);
      const toPos = techPositions.get(conn.to);
      if (!fromPos || !toPos) return null;

      const isUnlocked = state.unlockedTechs.includes(conn.from) && 
                         state.unlockedTechs.includes(conn.to);
      const isActive = state.currentResearch?.techId === conn.to;

      return {
        from: fromPos,
        to: toPos,
        isUnlocked,
        isActive
      };
    }).filter(Boolean) as Array<{
      from: { x: number; y: number };
      to: { x: number; y: number };
      isUnlocked: boolean;
      isActive: boolean;
    }>;
  }, [techPositions, state.unlockedTechs, state.currentResearch]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setScale(prev => Math.min(2, Math.max(0.5, prev + delta)));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setOffset({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* 分类标签 */}
      <div className="absolute top-0 left-0 w-24 bottom-0 bg-white/80 backdrop-blur-sm border-r border-gray-200 z-10 flex flex-col">
        {CATEGORY_ORDER.map((category, index) => (
          <div
            key={category}
            className="flex-1 flex items-center justify-center text-sm font-medium text-gray-600 border-b border-gray-100 last:border-b-0 hover:bg-gray-50 transition-colors"
            style={{ minHeight: `${CATEGORY_ORDER.length * (NODE_HEIGHT + GAP_Y)}px` }}
          >
            {CATEGORY_NAMES[category] || category}
          </div>
        ))}
      </div>

      {/* 科技树内容 */}
      <div
        className="absolute top-0 left-24 right-0 bottom-0"
        style={{
          transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          transformOrigin: '0 0'
        }}
      >
        {/* 连线 */}
        <TechConnections connections={connections} />

        {/* 科技节点 */}
        {allTechs.map(tech => {
          const pos = techPositions.get(tech.id);
          if (!pos) return null;
          
          const status = getTechStatus(tech);
          const progress = state.currentResearch?.techId === tech.id 
            ? state.currentResearch.currentProgress 
            : 0;

          return (
            <div
              key={tech.id}
              className="absolute transition-transform hover:scale-105"
              style={{
                left: pos.x * (NODE_WIDTH + GAP_X),
                top: pos.y * (NODE_HEIGHT + GAP_Y)
              }}
            >
              <TechNodeCard
                tech={tech}
                status={status}
                progress={progress}
                isSelected={selectedTechId === tech.id}
                onClick={() => onSelectTech(tech.id)}
              />
            </div>
          );
        })}
      </div>

      {/* 缩放控制 */}
      <div className="absolute bottom-4 right-4 flex items-center gap-2 bg-white/90 backdrop-blur-sm rounded-xl shadow-lg p-2 border border-gray-200">
        <button
          onClick={() => setScale(prev => Math.max(0.5, prev - 0.1))}
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-600 font-bold transition-colors"
        >
          −
        </button>
        <span className="text-sm text-gray-600 w-12 text-center font-medium">
          {Math.round(scale * 100)}%
        </span>
        <button
          onClick={() => setScale(prev => Math.min(2, prev + 0.1))}
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-600 font-bold transition-colors"
        >
          +
        </button>
        <button
          onClick={() => { setScale(1); setOffset({ x: 0, y: 0 }); }}
          className="px-3 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-sm text-gray-600 transition-colors"
        >
          重置
        </button>
      </div>
    </div>
  );
};

export default TechTreeGrid;
