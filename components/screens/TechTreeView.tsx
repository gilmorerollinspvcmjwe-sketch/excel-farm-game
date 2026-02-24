/**
 * 科技树主视图
 * 
 * 双栏布局：左侧科技树网格 + 右侧详情面板
 */

import React, { useState, useCallback } from 'react';
import { GameState } from '../../type/state';
import { TechCategory, TechNode } from '../../type/systems';
import { TechTreeGrid } from './tech/TechTreeGrid';
import { TechDetailPanel } from './tech/TechDetailPanel';
import { getTech } from '../../data/techData';
import { startResearch, cancelResearch, assignResearcher } from '../../systems/researchSystem';

type TechStatus = 'unlocked' | 'researching' | 'available' | 'locked';

interface TechTreeViewProps {
  state: GameState;
  setState: React.Dispatch<React.SetStateAction<GameState>>;
}

export const TechTreeView: React.FC<TechTreeViewProps> = ({ state, setState }) => {
  const [selectedTechId, setSelectedTechId] = useState<string | null>(null);

  const safeState = state || {
    unlockedTechs: [],
    currentResearch: null,
    researchPoints: { current: 0, dailyIncome: 5, totalSpent: 0, totalEarned:0 },
    resources: { gold: 0, wood: 0, stamina: 100, maxStamina: 100, inventory: {}, equipment: [], foodAllowList: {}, storageUsed: 0, storageCapacity: 100, population: 0, maxPopulation: 10, satisfaction: 50 },
    workers: []
  };

  const selectedTech = selectedTechId ? getTech(selectedTechId) || null : null;

  const getTechStatus = useCallback((tech: TechNode): TechStatus => {
    if (safeState.unlockedTechs.includes(tech.id)) {
      return 'unlocked';
    }
    if (safeState.currentResearch?.techId === tech.id) {
      return 'researching';
    }
    const prerequisitesMet = tech.prerequisites.every(prereq => 
      safeState.unlockedTechs.includes(prereq)
    );
    if (prerequisitesMet) {
      return 'available';
    }
    return 'locked';
  }, [safeState.unlockedTechs, safeState.currentResearch]);

  const handleStartResearch = useCallback((techId: string) => {
    const result = startResearch(techId, safeState);
    if (result.success && result.newState) {
      setState(result.newState);
    } else {
      console.error('Failed to start research:', result.error);
    }
  }, [safeState, setState]);

  const handleCancelResearch = useCallback(() => {
    const newState = cancelResearch(safeState);
    setState(newState);
  }, [safeState, setState]);

  const handleAssignResearcher = useCallback((workerId: string) => {
    const newState = assignResearcher(workerId, safeState);
    setState(newState);
  }, [safeState, setState]);

  const selectedTechStatus = selectedTech ? getTechStatus(selectedTech) : 'locked';

  return (
    <div className="h-full flex flex-col bg-gray-100">
      {/* 顶部标题栏 */}
      <div className="flex items-center justify-between px-6 py-3 bg-white border-b border-gray-200 shadow-sm">
        <h1 className="text-xl font-bold text-gray-800">🔬 科技树</h1>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-indigo-50 rounded-lg">
            <span className="text-sm text-gray-600">研究点数:</span>
            <span className="text-lg font-bold text-indigo-600">
              {safeState.researchPoints?.current || 0}
            </span>
            <span className="text-xs text-gray-400">
              +{safeState.researchPoints?.dailyIncome || 5}/天
            </span>
          </div>
          {safeState.currentResearch && (
            <div className="flex items-center gap-2 px-4 py-2 bg-yellow-50 rounded-lg">
              <span className="text-sm text-gray-600">研究进度:</span>
              <span className="text-lg font-bold text-yellow-600">
                {safeState.currentResearch.currentProgress}%
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 双栏布局 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 左侧科技树网格 */}
        <div className="flex-1 overflow-hidden">
          <TechTreeGrid
            state={safeState}
            selectedTechId={selectedTechId}
            onSelectTech={setSelectedTechId}
            onStartResearch={handleStartResearch}
          />
        </div>

        {/* 右侧详情面板 */}
        <TechDetailPanel
          tech={selectedTech}
          status={selectedTechStatus}
          state={safeState}
          onStartResearch={handleStartResearch}
          onCancelResearch={handleCancelResearch}
          onAssignResearcher={handleAssignResearcher}
        />
      </div>
    </div>
  );
};

export default TechTreeView;
