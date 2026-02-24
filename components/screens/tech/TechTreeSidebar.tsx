/**
 * 科技树侧边栏导航
 * 
 * 左侧分类导航，参考WorkerList样式
 */

import React from 'react';
import { TechCategory } from '../../../type/systems';
import { getAllTechs } from '../../../data/techData';
import { GameState } from '../../../type/state';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface TechTreeSidebarProps {
  state: GameState;
  selectedCategory: TechCategory | 'all';
  onSelectCategory: (category: TechCategory | 'all') => void;
}

const CATEGORY_CONFIG: Array<{ id: TechCategory | 'all'; name: string; icon: string }> = [
  { id: 'all', name: '全部科技', icon: '🔬' },
  { id: 'AGRICULTURE', name: '基础农业', icon: '🌾' },
  { id: 'INDUSTRY', name: '工业生产', icon: '⚙️' },
  { id: 'INFRASTRUCTURE', name: '基础建设', icon: '🏗️' },
  { id: 'COMMERCE', name: '商业贸易', icon: '💰' },
  { id: 'CULTURE', name: '社会文化', icon: '📚' },
  { id: 'EXPLORATION', name: '探索冒险', icon: '🗺️' }
];

export const TechTreeSidebar: React.FC<TechTreeSidebarProps> = ({
  state,
  selectedCategory,
  onSelectCategory
}) => {
  const allTechs = getAllTechs();

  const getCategoryStats = (category: TechCategory | 'all') => {
    const techs = category === 'all' 
      ? allTechs 
      : allTechs.filter(t => t.category === category);
    const unlocked = techs.filter(t => state.unlockedTechs.includes(t.id)).length;
    return { total: techs.length, unlocked };
  };

  return (
    <div className="w-48 bg-white border-r border-gray-200 flex flex-col">
      {/* 研究点数显示 */}
      <div className="p-4 border-b border-gray-200">
        <div className="text-xs text-gray-500 mb-1">研究点数</div>
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold text-indigo-600">
            {state.researchPoints?.current || 0}
          </span>
          <span className="text-xs text-gray-400">
            +{state.researchPoints?.dailyIncome || 0}/天
          </span>
        </div>
      </div>

      {/* 当前研究 */}
      {state.currentResearch && (
        <div className="p-4 border-b border-gray-200 bg-yellow-50">
          <div className="text-xs text-gray-500 mb-1">正在研究</div>
          <div className="font-medium text-sm text-gray-900">
            {allTechs.find(t => t.id === state.currentResearch?.techId)?.name}
          </div>
          <div className="mt-2 w-full h-2 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-yellow-500 rounded-full transition-all"
              style={{ width: `${state.currentResearch?.currentProgress || 0}%` }}
            />
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {state.currentResearch?.currentProgress || 0}%
          </div>
        </div>
      )}

      {/* 分类列表 */}
      <div className="flex-1 overflow-y-auto">
        {CATEGORY_CONFIG.map(cat => {
          const stats = getCategoryStats(cat.id);
          const isSelected = selectedCategory === cat.id;

          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`
                w-full px-4 py-3 flex items-center gap-3 text-left transition-colors
                ${isSelected 
                  ? 'bg-indigo-50 border-l-2 border-indigo-600' 
                  : 'hover:bg-gray-50 border-l-2 border-transparent'}
              `}
            >
              <span className="text-lg">{cat.icon}</span>
              <div className="flex-1 min-w-0">
                <div className={`text-sm font-medium ${isSelected ? 'text-indigo-900' : 'text-gray-700'}`}>
                  {cat.name}
                </div>
                <div className="text-xs text-gray-500">
                  {stats.unlocked}/{stats.total}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 底部统计 */}
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="text-xs text-gray-500 mb-1">总体进度</div>
        <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
          <div 
            className="h-full bg-green-500 rounded-full transition-all"
            style={{ 
              width: `${(getCategoryStats('all').unlocked / getCategoryStats('all').total) * 100}%` 
            }}
          />
        </div>
        <div className="text-xs text-gray-500 mt-1">
          已解锁 {getCategoryStats('all').unlocked}/{getCategoryStats('all').total} 项科技
        </div>
      </div>
    </div>
  );
};

export default TechTreeSidebar;
