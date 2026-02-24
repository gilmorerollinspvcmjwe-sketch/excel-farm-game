/**
 * 科技详情面板
 * 
 * 简洁风格的详情面板
 */

import React from 'react';
import { TechNode } from '../../../type/systems';
import { GameState } from '../../../type/state';
import { getEffectDescription } from '../../../systems/techEffects';
import { getTech } from '../../../data/techData';
import { Check, Clock, Lightbulb, Lock, Play, X, UserPlus, ArrowRight } from 'lucide-react';

type TechStatus = 'unlocked' | 'researching' | 'available' | 'locked';

interface TechDetailPanelProps {
  tech: TechNode | null;
  status: TechStatus;
  state: GameState;
  onStartResearch: (techId: string) => void;
  onCancelResearch: () => void;
  onAssignResearcher: (workerId: string) => void;
}

const STATUS_CONFIG = {
  unlocked: {
    bgColor: 'bg-green-100',
    textColor: 'text-green-700',
    borderColor: 'border-green-300',
    icon: Check,
    label: '已解锁'
  },
  researching: {
    bgColor: 'bg-yellow-100',
    textColor: 'text-yellow-700',
    borderColor: 'border-yellow-300',
    icon: Clock,
    label: '研究中'
  },
  available: {
    bgColor: 'bg-blue-100',
    textColor: 'text-blue-700',
    borderColor: 'border-blue-300',
    icon: Lightbulb,
    label: '可研究'
  },
  locked: {
    bgColor: 'bg-gray-100',
    textColor: 'text-gray-600',
    borderColor: 'border-gray-300',
    icon: Lock,
    label: '锁定'
  }
};

export const TechDetailPanel: React.FC<TechDetailPanelProps> = ({
  tech,
  status,
  state,
  onStartResearch,
  onCancelResearch,
  onAssignResearcher
}) => {
  if (!tech) {
    return (
      <div className="w-80 bg-white border-l border-gray-200 flex items-center justify-center">
        <div className="text-center text-gray-400 p-8">
          <Lightbulb size={48} className="mx-auto mb-3 opacity-50" />
          <p className="text-gray-500">选择一个科技查看详情</p>
        </div>
      </div>
    );
  }

  const config = STATUS_CONFIG[status];
  const StatusIcon = config.icon;

  const prerequisitesMet = tech.prerequisites.every(prereq => 
    state.unlockedTechs.includes(prereq)
  );

  const canAfford = 
    (!tech.cost.gold || state.resources.gold >= tech.cost.gold) &&
    (!tech.cost.wood || (state.resources.wood || 0) >= tech.cost.wood) &&
    (!tech.cost.researchPoints || state.researchPoints.current >= tech.cost.researchPoints);

  const availableWorkers = state.workers.filter(w => 
    !state.currentResearch?.assignedResearchers.includes(w.id)
  );

  return (
    <div className="w-80 bg-white border-l border-gray-200 flex flex-col overflow-hidden">
      {/* 头部 */}
      <div className="p-5 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl ${config.bgColor} flex items-center justify-center`}>
            <StatusIcon size={24} className={config.textColor} />
          </div>
          <div>
            <h3 className="font-bold text-lg text-gray-900">{tech.name}</h3>
            <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${config.bgColor} ${config.textColor}`}>
              <StatusIcon size={12} />
              {config.label}
            </span>
          </div>
        </div>
      </div>

      {/* 内容区 */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* 描述 */}
        <div>
          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">描述</h4>
          <p className="text-sm text-gray-700 leading-relaxed">{tech.description}</p>
        </div>

        {/* 研究进度 */}
        {status === 'researching' && state.currentResearch && (
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">研究进度</h4>
            <div className="bg-yellow-50 rounded-xl p-4 border border-yellow-200">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">进度</span>
                <span className="font-bold text-yellow-700">{state.currentResearch.currentProgress}%</span>
              </div>
              <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-full transition-all"
                  style={{ width: `${state.currentResearch.currentProgress}%` }}
                />
              </div>
              <div className="text-xs text-gray-500 mt-2">
                已分配研究员: {state.currentResearch.assignedResearchers.length}人
              </div>
            </div>
          </div>
        )}

        {/* 解锁效果 */}
        <div>
          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">解锁效果</h4>
          <div className="space-y-2">
            {tech.effects.map((effect, index) => (
              <div 
                key={index}
                className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg text-sm border border-gray-100"
              >
                <ArrowRight size={14} className="text-green-500 flex-shrink-0" />
                <span className="text-gray-700">{getEffectDescription(effect)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 研究成本 */}
        {status === 'available' && (
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">研究成本</h4>
            <div className="space-y-2 bg-gray-50 rounded-xl p-4 border border-gray-200">
              {tech.cost.gold && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">💰 金币</span>
                  <span className={state.resources.gold >= tech.cost.gold ? 'text-gray-900 font-medium' : 'text-red-600'}>
                    {tech.cost.gold}G
                  </span>
                </div>
              )}
              {tech.cost.wood && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">🪵 木材</span>
                  <span className={(state.resources.wood || 0) >= tech.cost.wood ? 'text-gray-900 font-medium' : 'text-red-600'}>
                    {tech.cost.wood}
                  </span>
                </div>
              )}
              {tech.cost.researchPoints && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">💡 研究点数</span>
                  <span className={state.researchPoints.current >= tech.cost.researchPoints ? 'text-gray-900 font-medium' : 'text-red-600'}>
                    {tech.cost.researchPoints}点
                  </span>
                </div>
              )}
              <div className="flex justify-between text-sm pt-2 border-t border-gray-200">
                <span className="text-gray-600">⏱️ 研究时间</span>
                <span className="text-gray-900 font-medium">{tech.researchDuration}天</span>
              </div>
            </div>
          </div>
        )}

        {/* 前置条件 */}
        {tech.prerequisites.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">前置条件</h4>
            <div className="space-y-2">
              {tech.prerequisites.map(prereqId => {
                const prereq = getTech(prereqId);
                const isUnlocked = state.unlockedTechs.includes(prereqId);
                return (
                  <div 
                    key={prereqId}
                    className={`flex items-center gap-2 p-2 rounded-lg text-sm ${isUnlocked ? 'bg-green-50' : 'bg-gray-50'}`}
                  >
                    {isUnlocked ? (
                      <Check size={14} className="text-green-500" />
                    ) : (
                      <Lock size={14} className="text-gray-400" />
                    )}
                    <span className={isUnlocked ? 'text-green-700' : 'text-gray-400'}>
                      {prereq?.name || prereqId}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 分配研究员 */}
        {status === 'researching' && (
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">分配研究员</h4>
            <div className="space-y-2">
              {availableWorkers.slice(0, 3).map(worker => (
                <button
                  key={worker.id}
                  onClick={() => onAssignResearcher(worker.id)}
                  className="w-full flex items-center gap-2 p-2 bg-gray-50 hover:bg-gray-100 rounded-lg text-sm transition-colors"
                >
                  <UserPlus size={14} className="text-gray-400" />
                  <span className="text-gray-700">{worker.name}</span>
                </button>
              ))}
              {availableWorkers.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-2">没有可用员工</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 底部操作 */}
      <div className="p-5 border-t border-gray-200 bg-gray-50">
        {status === 'available' && (
          <button
            onClick={() => onStartResearch(tech.id)}
            disabled={!prerequisitesMet || !canAfford || !!state.currentResearch}
            className={`
              w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all
              ${prerequisitesMet && canAfford && !state.currentResearch
                ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'}
            `}
          >
            <Play size={18} />
            开始研究
          </button>
        )}
        {status === 'researching' && (
          <button
            onClick={onCancelResearch}
            className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 bg-red-100 hover:bg-red-200 text-red-700 transition-colors"
          >
            <X size={18} />
            取消研究
          </button>
        )}
        {status === 'locked' && (
          <div className="text-center text-sm text-gray-500 py-2">
            需要先解锁前置科技
          </div>
        )}
        {status === 'unlocked' && (
          <div className="text-center text-sm text-green-600 font-medium py-2">
            ✓ 该科技已解锁
          </div>
        )}
      </div>
    </div>
  );
};

export default TechDetailPanel;
