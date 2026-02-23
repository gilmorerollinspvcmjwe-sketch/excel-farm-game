import React, { useState, useMemo } from 'react';
import { ChevronRight, ChevronDown, Lightbulb, CheckCircle2, Lock, Unlock } from 'lucide-react';
import { TECHS, getTechsByCategory } from '../../../data/techData';
import { TechNode, TechCategory } from '../../../type/systems';
import { getTechStatus } from '../../../systems/techSystem';
import { GameState } from '../../../type/state';

interface TechTreeSidebarProps {
  gameState: GameState;
  selectedTechId: string | null;
  onSelectTech: (techId: string) => void;
}

const CATEGORY_NAMES: Record<TechCategory, string> = {
  AGRICULTURE: '基础农业',
  INDUSTRY: '工业生产',
  INFRASTRUCTURE: '基础建设',
  COMMERCE: '商业贸易',
  CULTURE: '社会文化',
  EXPLORATION: '探索冒险',
};

const CATEGORY_ICONS: Record<TechCategory, string> = {
  AGRICULTURE: '🌾',
  INDUSTRY: '⚙️',
  INFRASTRUCTURE: '🏗️',
  COMMERCE: '💰',
  CULTURE: '🎭',
  EXPLORATION: '🗺️',
};

export const TechTreeSidebar: React.FC<TechTreeSidebarProps> = ({
  gameState,
  selectedTechId,
  onSelectTech,
}) => {
  const [expandedCategories, setExpandedCategories] = useState<Set<TechCategory>>(
    () => new Set(['AGRICULTURE', 'INFRASTRUCTURE'])
  );

  const toggleCategory = (category: TechCategory) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(category)) {
        newSet.delete(category);
      } else {
        newSet.add(category);
      }
      return newSet;
    });
  };

  const categories = useMemo(() => {
    const cats: TechCategory[] = ['AGRICULTURE', 'INDUSTRY', 'INFRASTRUCTURE', 'COMMERCE', 'CULTURE', 'EXPLORATION'];
    return cats.map(category => {
      const techs = getTechsByCategory(category);
      const unlockedCount = techs.filter(t => gameState.unlockedTechs.includes(t.id)).length;
      return {
        category,
        techs,
        unlockedCount,
        totalCount: techs.length,
      };
    });
  }, [gameState.unlockedTechs]);

  const getTechIcon = (status: { unlocked: boolean; available: boolean; locked: boolean }) => {
    if (status.unlocked) return <CheckCircle2 className="w-4 h-4 text-green-500" />;
    if (status.available) return <Unlock className="w-4 h-4 text-blue-500" />;
    return <Lock className="w-4 h-4 text-gray-400" />;
  };

  const getTechClassName = (status: { unlocked: boolean; available: boolean; locked: boolean }, isSelected: boolean) => {
    let baseClass = 'flex items-center gap-2 px-3 py-2 text-sm cursor-pointer transition-colors ';
    if (isSelected) {
      baseClass += 'bg-blue-100 text-blue-900 ';
    } else if (status.unlocked) {
      baseClass += 'text-gray-700 hover:bg-gray-100 ';
    } else if (status.available) {
      baseClass += 'text-blue-600 hover:bg-blue-50 font-medium ';
    } else {
      baseClass += 'text-gray-400 hover:bg-gray-50 ';
    }
    return baseClass;
  };

  return (
    <div className="w-72 bg-white border-r border-gray-200 h-full overflow-y-auto">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-yellow-500" />
          <h2 className="text-lg font-semibold text-gray-800">科技研究</h2>
        </div>
        <p className="text-xs text-gray-500 mt-1">
          已解锁 {gameState.unlockedTechs.length} / {Object.keys(TECHS).length} 项科技
        </p>
      </div>

      <div className="py-2">
        {categories.map(({ category, techs, unlockedCount, totalCount }) => (
          <div key={category} className="mb-1">
            <button
              onClick={() => toggleCategory(category)}
              className="w-full flex items-center justify-between px-4 py-2 text-left hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="text-lg">{CATEGORY_ICONS[category]}</span>
                <span className="font-medium text-gray-700">{CATEGORY_NAMES[category]}</span>
                <span className="text-xs text-gray-400">
                  ({unlockedCount}/{totalCount})
                </span>
              </div>
              {expandedCategories.has(category) ? (
                <ChevronDown className="w-4 h-4 text-gray-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-gray-400" />
              )}
            </button>

            {expandedCategories.has(category) && (
              <div className="ml-4 border-l border-gray-200">
                {techs.map(tech => {
                  const status = getTechStatus(tech.id, gameState);
                  const isSelected = selectedTechId === tech.id;

                  return (
                    <div
                      key={tech.id}
                      onClick={() => onSelectTech(tech.id)}
                      className={getTechClassName(status, isSelected)}
                    >
                      {getTechIcon(status)}
                      <span className="flex-1 truncate">{tech.name}</span>
                      {status.available && !status.unlocked && (
                        <span className="text-xs bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded">
                          可解锁
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
