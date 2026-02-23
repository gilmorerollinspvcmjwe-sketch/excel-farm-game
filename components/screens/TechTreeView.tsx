import React, { useState, useCallback } from 'react';
import { Lightbulb } from 'lucide-react';
import { GameState } from '../../type/state';
import { TechNode } from '../../type/systems';
import { getTech } from '../../data/techData';
import { unlockTech } from '../../systems/techSystem';
import { TechTreeSidebar } from './tech/TechTreeSidebar';
import { TechDetailPanel } from './tech/TechDetailPanel';

interface TechTreeViewProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
}

export const TechTreeView: React.FC<TechTreeViewProps> = ({
  gameState,
  setGameState,
}) => {
  const [selectedTechId, setSelectedTechId] = useState<string | null>(null);

  const selectedTech = selectedTechId ? getTech(selectedTechId) : null;

  const handleSelectTech = useCallback((techId: string) => {
    setSelectedTechId(techId);
  }, []);

  const handleUnlockTech = useCallback((techId: string) => {
    setGameState(prevState => {
      const result = unlockTech(techId, prevState);
      if (result.success) {
        return result.newState;
      }
      // 如果解锁失败，可以在这里显示错误提示
      console.warn('解锁科技失败:', result.error);
      return prevState;
    });
  }, [setGameState]);

  return (
    <div className="flex h-full bg-gray-50">
      {/* Left Sidebar - Tech Tree */}
      <TechTreeSidebar
        gameState={gameState}
        selectedTechId={selectedTechId}
        onSelectTech={handleSelectTech}
      />

      {/* Middle Area - Tech Visualization (Simplified) */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Lightbulb className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-800">科技树</h1>
              <p className="text-sm text-gray-500">
                研究新科技以解锁建筑、提升效率、获得加成
              </p>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 p-6 overflow-auto">
          {selectedTech ? (
            <div className="max-w-2xl mx-auto">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-4">
                  科技预览
                </h2>
                <p className="text-gray-600">
                  选择左侧的科技类别查看详情，或点击具体科技查看解锁条件和效果。
                </p>
                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-medium text-gray-700 mb-2">当前选中</h3>
                  <p className="text-lg font-semibold text-gray-800">{selectedTech.name}</p>
                  <p className="text-sm text-gray-500 mt-1">{selectedTech.description}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-2xl mx-auto text-center py-12">
              <div className="p-4 bg-gray-100 rounded-full inline-block mb-4">
                <Lightbulb className="w-12 h-12 text-gray-400" />
              </div>
              <h2 className="text-lg font-semibold text-gray-700 mb-2">
                欢迎使用科技树
              </h2>
              <p className="text-gray-500 max-w-md mx-auto">
                从左侧选择一项科技类别开始浏览。解锁科技可以获得新的建筑、
                提升生产效率、解锁特殊机制等。
              </p>
              <div className="mt-8 grid grid-cols-3 gap-4 max-w-lg mx-auto">
                <div className="p-4 bg-white rounded-lg border border-gray-200">
                  <div className="text-2xl mb-2">🌾</div>
                  <div className="text-sm font-medium text-gray-700">基础农业</div>
                  <div className="text-xs text-gray-500">提升作物和动物产出</div>
                </div>
                <div className="p-4 bg-white rounded-lg border border-gray-200">
                  <div className="text-2xl mb-2">⚙️</div>
                  <div className="text-sm font-medium text-gray-700">工业生产</div>
                  <div className="text-xs text-gray-500">解锁加工和制造</div>
                </div>
                <div className="p-4 bg-white rounded-lg border border-gray-200">
                  <div className="text-2xl mb-2">💰</div>
                  <div className="text-sm font-medium text-gray-700">商业贸易</div>
                  <div className="text-xs text-gray-500">发展旅游和交易</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Tech Details */}
      <TechDetailPanel
        tech={selectedTech}
        gameState={gameState}
        onUnlockTech={handleUnlockTech}
        onSelectTech={handleSelectTech}
      />
    </div>
  );
};
