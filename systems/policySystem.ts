/**
 * 政策系统
 * 
 * 处理政策的解锁、激活和效果计算
 */

import { GameState } from '../type/state';
import { Policy, ActivePolicy, ZonePolicy } from '../type/policy';
import { POLICIES, getPolicy, getAllPolicies, getAvailablePolicies } from '../data/policies';
import { spendCulturePoints, initCultureState } from './cultureSystem';

function ensurePolicyState(state: GameState): GameState {
  if (!state.cultureState || !state.unlockedPolicies || !state.activePolicies) {
    return {
      ...state,
      cultureState: state.cultureState || initCultureState(),
      unlockedPolicies: state.unlockedPolicies || [],
      activePolicies: state.activePolicies || []
    };
  }
  return state;
}

export function unlockPolicy(policyId: string, state: GameState): { success: boolean; error?: string; newState?: GameState } {
  let workingState = ensurePolicyState(state);
  
  const policy = getPolicy(policyId);
  if (!policy) {
    return { success: false, error: '政策不存在' };
  }

  if (workingState.unlockedPolicies.includes(policyId)) {
    return { success: false, error: '该政策已解锁' };
  }

  if (policy.prerequisite && !workingState.unlockedPolicies.includes(policy.prerequisite)) {
    const prereqPolicy = getPolicy(policy.prerequisite);
    return { success: false, error: `需要先解锁: ${prereqPolicy?.name || policy.prerequisite}` };
  }

  if (!workingState.unlockedMechanics?.includes('POLICY_SYSTEM')) {
    return { success: false, error: '需要先解锁政策系统科技' };
  }

  const newState = spendCulturePoints(policy.cost, state);
  if (!newState) {
    return { success: false, error: `文化值不足，需要 ${policy.cost} 点` };
  }

  return {
    success: true,
    newState: {
      ...newState,
      unlockedPolicies: [...newState.unlockedPolicies, policyId]
    }
  };
}

export function activatePolicy(policyId: string, zoneId: string, state: GameState): { success: boolean; error?: string; newState?: GameState } {
  let workingState = ensurePolicyState(state);
  
  if (!workingState.unlockedPolicies.includes(policyId)) {
    return { success: false, error: '该政策未解锁' };
  }

  const policy = getPolicy(policyId);
  if (!policy) {
    return { success: false, error: '政策不存在' };
  }

  const zone = workingState.zones?.find(z => z.id === zoneId);
  if (!zone) {
    return { success: false, error: '区域不存在' };
  }

  const existingActive = workingState.activePolicies.find(
    p => p.policyId === policyId && p.zoneId === zoneId
  );

  if (existingActive) {
    return { success: false, error: '该政策已在该区域激活' };
  }

  const newActivePolicy: ActivePolicy = {
    policyId,
    zoneId,
    activatedAt: workingState.day
  };

  return {
    success: true,
    newState: {
      ...workingState,
      activePolicies: [...workingState.activePolicies, newActivePolicy]
    }
  };
}

export function deactivatePolicy(policyId: string, zoneId: string, state: GameState): GameState {
  let workingState = ensurePolicyState(state);
  
  return {
    ...workingState,
    activePolicies: workingState.activePolicies.filter(
      p => !(p.policyId === policyId && p.zoneId === zoneId)
    )
  };
}

export function getZoneBonus(zoneId: string, stat: string, state: GameState): number {
  const activeZonePolicies = state.activePolicies.filter(p => p.zoneId === zoneId);
  
  let totalBonus = 0;

  for (const active of activeZonePolicies) {
    const policy = getPolicy(active.policyId);
    if (!policy) continue;

    if (policy.effect.stat === stat) {
      if (policy.effect.operation === 'multiply') {
        totalBonus += policy.effect.value;
      } else if (policy.effect.operation === 'add') {
        totalBonus += policy.effect.value;
      }
    }
  }

  return totalBonus;
}

export function getZoneActivePolicies(zoneId: string, state: GameState): Policy[] {
  const activeZonePolicies = state.activePolicies.filter(p => p.zoneId === zoneId);
  
  return activeZonePolicies
    .map(p => getPolicy(p.policyId))
    .filter((p): p is Policy => p !== undefined);
}

export function applyPolicyBonus(baseValue: number, zoneId: string, stat: string, state: GameState): number {
  const bonus = getZoneBonus(zoneId, stat, state);
  return baseValue * (1 + bonus);
}

export function getPolicyEffectDescription(policy: Policy): string {
  const { stat, value, operation } = policy.effect;
  const percentage = Math.abs(value * 100);
  const sign = value >= 0 ? '+' : '-';
  
  const statNames: Record<string, string> = {
    'production': '产出',
    'workerEfficiency': '工作效率',
    'growthSpeed': '生长速度',
    'accidentRate': '事故率',
    'satisfaction': '满意度',
    'tradeTax': '交易税',
    'visitorSpending': '游客消费',
    'visitorSatisfaction': '游客满意度',
    'populationCap': '人口上限',
    'recruitSpeed': '入职速度',
    'loyalty': '忠诚度',
    'environmentIndex': '环境指数',
    'resourceConsumption': '资源消耗'
  };

  const statName = statNames[stat] || stat;
  
  if (operation === 'multiply') {
    return `${statName}${sign}${percentage}%`;
  } else {
    return `${statName}${sign}${percentage}%`;
  }
}
