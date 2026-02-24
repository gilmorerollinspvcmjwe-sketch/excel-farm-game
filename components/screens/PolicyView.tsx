/**
 * 文化政策页面
 * 
 * 显示文化值和管理政策
 */

import React, { useState, useMemo } from 'react';
import { GameState } from '../../type/state';
import { Policy, PolicyCategory, ActivePolicy, ZoneType } from '../../type/policy';
import { CATEGORY_NAMES, CATEGORY_ICONS, ZONE_NAMES } from '../../type/policy';
import { getAllPolicies, getPoliciesByCategory, getPolicy, getAvailablePolicies } from '../../data/policies';
import { unlockPolicy, activatePolicy, deactivatePolicy, getPolicyEffectDescription, getZoneActivePolicies } from '../../systems/policySystem';
import { Check, Lock, Play, Plus, Minus, ArrowRight, Building2 } from 'lucide-react';
import { ZoneData } from '../../type/buildings';

interface PolicyViewProps {
  state: GameState;
  setState: React.Dispatch<React.SetStateAction<GameState>>;
}

const ZONE_TYPE_OPTIONS: ZoneType[] = ['RESIDENTIAL', 'COMMERCIAL', 'INDUSTRIAL', 'AGRICULTURAL', 'CULTURAL'];

export const PolicyView: React.FC<PolicyViewProps> = ({ state, setState }) => {
  const [selectedCategory, setSelectedCategory] = useState<PolicyCategory | 'all'>('all');
  const [selectedZoneType, setSelectedZoneType] = useState<ZoneType>('AGRICULTURAL');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('');

  const isPolicySystemUnlocked = state.unlockedMechanics?.includes('POLICY_SYSTEM');

  const playerZones = useMemo(() => {
    return state.zones || [];
  }, [state.zones]);

  const zones = useMemo(() => {
    return ZONE_TYPE_OPTIONS.map(zoneType => {
      const activeForType = (state.activePolicies || []).filter(
        p => {
          const policy = getPolicy(p.policyId);
          return policy?.targetZone === zoneType;
        }
      );
      return {
        type: zoneType,
        name: ZONE_NAMES[zoneType],
        icon: CATEGORY_ICONS[zoneType] || '🏛️',
        activeCount: activeForType.length
      };
    });
  }, [state.activePolicies]);

  if (!isPolicySystemUnlocked) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-100">
        <div className="text-center p-8 bg-white rounded-xl shadow-lg max-w-md">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">政策系统未解锁</h2>
          <p className="text-gray-600">
            需要先研究"政治制度"科技才能解锁政策系统。
          </p>
        </div>
      </div>
    );
  }

  const allPolicies = getAllPolicies();
  const unlockedPolicies = state.unlockedPolicies || [];
  const activePolicies = state.activePolicies || [];

  const handleUnlockPolicy = (policyId: string) => {
    const result = unlockPolicy(policyId, state);
    if (result.success && result.newState) {
      setState(result.newState);
    }
  };

  const handleActivatePolicy = (policyId: string) => {
    if (!selectedZoneId) {
      alert('请先在下方选择要应用政策的区域');
      return;
    }
    const result = activatePolicy(policyId, selectedZoneId, state);
    if (result.success && result.newState) {
      setState(result.newState);
    } else if (result.error) {
      alert(result.error);
    }
  };

  const handleDeactivatePolicy = (policyId: string, zoneId: string) => {
    const newState = deactivatePolicy(policyId, zoneId, state);
    setState(newState);
  };

  const filteredPolicies = selectedCategory === 'all' 
    ? allPolicies 
    : getPoliciesByCategory(selectedCategory);

  const categories: (PolicyCategory | 'all')[] = ['all', 'AGRICULTURE', 'INDUSTRIAL', 'COMMERCIAL', 'RESIDENTIAL', 'ENVIRONMENT'];

  return (
    <div className="h-full flex flex-col bg-gray-100">
      {/* 顶部标题栏 */}
      <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-gray-200 shadow-sm">
        <h1 className="text-xl font-bold text-gray-800">📚 文化政策</h1>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-purple-50 rounded-lg">
            <span className="text-sm text-gray-600">文化值:</span>
            <span className="text-lg font-bold text-purple-600">
              {state.cultureState?.current || 0}
            </span>
            <span className="text-xs text-gray-400">
              +{state.cultureState?.dailyIncome || 0}/天
            </span>
          </div>
          <div className="text-sm text-gray-500">
            已解锁 {unlockedPolicies.length} 个政策
          </div>
        </div>
      </div>

      {/* 分类筛选 */}
      <div className="px-6 py-3 bg-white border-b border-gray-200">
        <div className="flex gap-2">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedCategory === cat
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {cat === 'all' ? '全部' : `${CATEGORY_ICONS[cat]} ${CATEGORY_NAMES[cat]}`}
            </button>
          ))}
        </div>
      </div>

      {/* 主内容区 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 政策列表 */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-4">
            {filteredPolicies.map(policy => {
              const isUnlocked = unlockedPolicies.includes(policy.id);
              const isActive = activePolicies.some(p => p.policyId === policy.id);
              const prereqMet = !policy.prerequisite || unlockedPolicies.includes(policy.prerequisite);

              return (
                <div
                  key={policy.id}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    isUnlocked 
                      ? 'bg-green-50 border-green-200' 
                      : isActive 
                        ? 'bg-blue-50 border-blue-200'
                        : prereqMet 
                          ? 'bg-white border-gray-200 hover:border-purple-300'
                          : 'bg-gray-50 border-gray-100 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="text-3xl">{policy.icon}</div>
                      <div>
                        <h3 className="font-bold text-gray-900">{policy.name}</h3>
                        <p className="text-sm text-gray-600 mt-1">{policy.description}</p>
                        <div className="mt-2 text-sm font-medium text-purple-600">
                          {getPolicyEffectDescription(policy)} → {ZONE_NAMES[policy.targetZone]}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {!isUnlocked && prereqMet && (
                        <button
                          onClick={() => handleUnlockPolicy(policy.id)}
                          disabled={(state.cultureState?.current || 0) < policy.cost}
                          className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1 ${
                            (state.cultureState?.current || 0) >= policy.cost
                              ? 'bg-purple-600 hover:bg-purple-700 text-white'
                              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                          }`}
                        >
                          <Play size={14} />
                          解锁 {policy.cost}
                        </button>
                      )}
                      
                      {!isUnlocked && !prereqMet && (
                        <div className="flex items-center gap-1 text-gray-400 text-sm">
                          <Lock size={14} />
                          需要前置
                        </div>
                      )}
                      
                      {isUnlocked && !isActive && (
                        <button
                          onClick={() => handleActivatePolicy(policy.id)}
                          disabled={!selectedZoneType}
                          className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1 ${
                            selectedZoneType
                              ? 'bg-blue-600 hover:bg-blue-700 text-white'
                              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                          }`}
                        >
                          <Plus size={14} />
                          激活
                        </button>
                      )}
                      
                      {isActive && (
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 bg-green-500 text-white text-xs rounded-full flex items-center gap-1">
                            <Check size={12} />
                            已激活
                          </span>
                          {activePolicies
                            .filter(p => p.policyId === policy.id)
                            .map(p => (
                              <button
                                key={p.zoneId}
                                onClick={() => handleDeactivatePolicy(policy.id, p.zoneId)}
                                className="p-1 text-red-500 hover:bg-red-50 rounded"
                              >
                                <Minus size={14} />
                              </button>
                            ))}
                        </div>
                      )}
                      
                      {isUnlocked && (
                        <Check size={20} className="text-green-500" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 右侧面板 */}
        <div className="w-80 bg-white border-l border-gray-200 p-4 flex flex-col">
          <h3 className="font-bold text-gray-800 mb-4">🎯 应用到具体区域</h3>
          
          {playerZones.length === 0 ? (
            <div className="text-sm text-gray-500 mb-4 p-3 bg-yellow-50 rounded-lg">
              ⚠️ 请先在地图上创建区域（选择地块后点击区域按钮）
            </div>
          ) : (
            <div className="space-y-2 mb-6 flex-1 overflow-y-auto">
              {playerZones.map(zone => {
                const activeForZone = activePolicies.filter(p => p.zoneId === zone.id);
                const policyType = zone.zoneType as ZoneType | undefined;
                return (
                  <button
                    key={zone.id}
                    onClick={() => { setSelectedZoneId(zone.id); setSelectedZoneType(policyType || 'AGRICULTURAL'); }}
                    className={`w-full p-3 rounded-lg text-left transition-colors ${
                      selectedZoneId === zone.id
                        ? 'bg-purple-100 border-2 border-purple-500'
                        : 'bg-gray-50 border-2 border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: zone.color }}
                      />
                      <span className="font-medium text-gray-800">{zone.name}</span>
                      <span className="text-xs text-gray-500">({zone.cells.length}格)</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      {policyType && policyType !== 'NONE' ? (
                        <span className="text-xs px-2 py-0.5 bg-gray-200 rounded">
                          {ZONE_NAMES[policyType] || '未分类'}
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded">
                          未设置类型
                        </span>
                      )}
                      <span className="text-xs text-green-600">
                        {activeForZone.length}个政策
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="border-t pt-4 mt-auto">
            <h4 className="font-medium text-gray-700 mb-2">当前选中</h4>
            <div className="text-sm text-gray-600">
              {selectedZoneId 
                ? playerZones.find(z => z.id === selectedZoneId)?.name || '请选择区域'
                : '请选择上方区域'
              }
            </div>
          </div>

          <h3 className="font-bold text-gray-800 mb-4 mt-6">当前激活</h3>
          <div className="space-y-2 overflow-y-auto max-h-40">
            {activePolicies.map((active, idx) => {
              const policy = getPolicy(active.policyId);
              if (!policy) return null;
              const zoneName = playerZones.find(z => z.id === active.zoneId)?.name || active.zoneId;
              return (
                <div key={idx} className="p-2 bg-blue-50 rounded-lg flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span>{policy.icon}</span>
                    <div>
                      <div className="text-sm font-medium">{policy.name}</div>
                      <div className="text-xs text-gray-500">应用于: {zoneName}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeactivatePolicy(active.policyId, active.zoneId)}
                    className="text-red-500 hover:bg-red-50 p-1 rounded"
                  >
                    <Minus size={14} />
                  </button>
                </div>
              );
            })}
            {activePolicies.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-2">暂无激活政策</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PolicyView;
