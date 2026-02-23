import React from 'react';
import { Lightbulb, Lock, Unlock, CheckCircle2, Coins, TreePine, Gem, FlaskConical, ArrowRight } from 'lucide-react';
import { TechNode, TechEffect } from '../../../type/systems';
import { GameState } from '../../../type/state';
import { getTechStatus, canUnlockTech, unlockTech } from '../../../systems/techSystem';
import { getTech } from '../../../data/techData';

interface TechDetailPanelProps {
  tech: TechNode | null;
  gameState: GameState;
  onUnlockTech: (techId: string) => void;
  onSelectTech: (techId: string) => void;
}

const CATEGORY_NAMES: Record<string, string> = {
  AGRICULTURE: '基础农业',
  INDUSTRY: '工业生产',
  INFRASTRUCTURE: '基础建设',
  COMMERCE: '商业贸易',
  CULTURE: '社会文化',
  EXPLORATION: '探索冒险',
};

const EFFECT_TYPE_NAMES: Record<string, string> = {
  UNLOCK_BUILDING: '解锁建筑',
  UNLOCK_RECIPE: '解锁配方',
  GLOBAL_BONUS: '全局加成',
  CATEGORY_BONUS: '类别加成',
  UNLOCK_MECHANIC: '解锁机制',
  PASSIVE_INCOME: '被动收入',
};

const STAT_NAMES: Record<string, string> = {
  cropGrowthSpeed: '作物生长速度',
  cropYield: '作物产量',
  breedingRate: '动物繁殖率',
  workerEfficiency: '员工效率',
  trainingSpeed: '培训速度',
  visitorSpending: '游客消费',
  visitorAttraction: '游客吸引力',
  expeditionSuccessRate: '探险成功率',
  combatPower: '战斗能力',
  productionEfficiency: '生产效率',
  logisticsEfficiency: '物流效率',
  energyEfficiency: '能源效率',
  tradeRevenue: '贸易收益',
  workerSatisfaction: '员工满意度',
};

export const TechDetailPanel: React.FC<TechDetailPanelProps> = ({
  tech,
  gameState,
  onUnlockTech,
  onSelectTech,
}) => {
  if (!tech) {
    return (
      <div className="w-96 bg-gray-50 border-l border-gray-200 h-full flex items-center justify-center">
        <div className="text-center text-gray-400">
          <Lightbulb className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>选择一项科技查看详情</p>
        </div>
      </div>
    );
  }

  const status = getTechStatus(tech.id, gameState);
  const canUnlock = canUnlockTech(tech.id, gameState);

  const handleUnlock = () => {
    if (canUnlock) {
      onUnlockTech(tech.id);
    }
  };

  const renderEffect = (effect: TechEffect, index: number) => {
    switch (effect.type) {
      case 'UNLOCK_BUILDING':
        return (
          <div key={index} className="flex items-center gap-2 text-sm">
            <span className="text-green-600">🏗️</span>
            <span>解锁建筑: {effect.buildingId}</span>
          </div>
        );
      case 'GLOBAL_BONUS':
        return (
          <div key={index} className="flex items-center gap-2 text-sm">
            <span className="text-blue-600">📈</span>
            <span>
              {STAT_NAMES[effect.stat] || effect.stat}: {effect.value > 0 ? '+' : ''}{(effect.value * 100).toFixed(0)}%
            </span>
          </div>
        );
      case 'CATEGORY_BONUS':
        return (
          <div key={index} className="flex items-center gap-2 text-sm">
            <span className="text-purple-600">🎯</span>
            <span>
              {CATEGORY_NAMES[effect.category] || effect.category} - {STAT_NAMES[effect.stat] || effect.stat}: {effect.value > 0 ? '+' : ''}{(effect.value * 100).toFixed(0)}%
            </span>
          </div>
        );
      case 'UNLOCK_MECHANIC':
        return (
          <div key={index} className="flex items-center gap-2 text-sm">
            <span className="text-orange-600">⚡</span>
            <span>解锁机制: {effect.mechanicId}</span>
          </div>
        );
      case 'PASSIVE_INCOME':
        return (
          <div key={index} className="flex items-center gap-2 text-sm">
            <span className="text-yellow-600">💰</span>
            <span>被动收入: {effect.resource} +{effect.amount}/天</span>
          </div>
        );
      default:
        return null;
    }
  };

  const renderCost = () => {
    const costs = [];
    if (tech.cost.gold) costs.push({ icon: <Coins className="w-4 h-4" />, value: tech.cost.gold, label: '金币' });
    if (tech.cost.wood) costs.push({ icon: <TreePine className="w-4 h-4" />, value: tech.cost.wood, label: '木材' });
    if (tech.cost.stone) costs.push({ icon: <Gem className="w-4 h-4" />, value: tech.cost.stone, label: '石材' });
    if (tech.cost.researchPoints) costs.push({ icon: <FlaskConical className="w-4 h-4" />, value: tech.cost.researchPoints, label: '研究点数' });

    return (
      <div className="grid grid-cols-2 gap-2">
        {costs.map((cost, index) => (
          <div key={index} className="flex items-center gap-2 text-sm text-gray-600">
            {cost.icon}
            <span>{cost.value} {cost.label}</span>
          </div>
        ))}
      </div>
    );
  };

  const renderPrerequisites = () => {
    if (!tech.prerequisites || tech.prerequisites.length === 0) return null;

    return (
      <div className="space-y-1">
        {tech.prerequisites.map(prereqId => {
          const prereqTech = getTech(prereqId);
          const prereqUnlocked = gameState.unlockedTechs.includes(prereqId);

          return (
            <button
              key={prereqId}
              onClick={() => prereqTech && onSelectTech(prereqId)}
              className={`flex items-center gap-2 text-sm w-full text-left hover:underline ${
                prereqUnlocked ? 'text-green-600' : 'text-gray-400'
              }`}
            >
              {prereqUnlocked ? <CheckCircle2 className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>{prereqTech?.name || prereqId}</span>
              <ArrowRight className="w-3 h-3 opacity-50" />
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-96 bg-white border-l border-gray-200 h-full overflow-y-auto">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs text-gray-500 uppercase tracking-wide">
              {CATEGORY_NAMES[tech.category]}
            </span>
            <h2 className="text-xl font-bold text-gray-800 mt-1">{tech.name}</h2>
          </div>
          <div className="flex items-center gap-1">
            {status.unlocked ? (
              <span className="flex items-center gap-1 text-sm text-green-600 bg-green-50 px-2 py-1 rounded">
                <CheckCircle2 className="w-4 h-4" />
                已解锁
              </span>
            ) : status.available ? (
              <span className="flex items-center gap-1 text-sm text-blue-600 bg-blue-50 px-2 py-1 rounded">
                <Unlock className="w-4 h-4" />
                可解锁
              </span>
            ) : (
              <span className="flex items-center gap-1 text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">
                <Lock className="w-4 h-4" />
                锁定
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-6">
        {/* Description */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">描述</h3>
          <p className="text-sm text-gray-600 leading-relaxed">{tech.description}</p>
        </div>

        {/* Effects */}
        {tech.effects && tech.effects.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">效果</h3>
            <div className="space-y-2">
              {tech.effects.map((effect, index) => renderEffect(effect, index))}
            </div>
          </div>
        )}

        {/* Cost */}
        {!status.unlocked && (
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">解锁成本</h3>
            {renderCost()}
          </div>
        )}

        {/* Prerequisites */}
        {tech.prerequisites && tech.prerequisites.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">前置科技</h3>
            {renderPrerequisites()}
          </div>
        )}

        {/* Action Button */}
        <div className="pt-4 border-t border-gray-200">
          {status.unlocked ? (
            <div className="text-center text-sm text-gray-500">
              该科技已解锁，效果已生效
            </div>
          ) : status.available ? (
            <button
              onClick={handleUnlock}
              disabled={!canUnlock}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              <Unlock className="w-4 h-4" />
              解锁科技
            </button>
          ) : (
            <div className="text-center text-sm text-gray-500">
              {status.reason || '前置条件未满足'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
