/**
 * 科技效果应用系统
 *
 * 处理科技效果的应用和追踪
 */

import { GameState } from '../type/state';
import { TechEffect, TechNode } from '../type/systems';
import { LogEntry } from '../types';

/**
 * 应用科技效果
 */
export function applyTechEffects(state: GameState, tech: TechNode): GameState {
  let newState = { ...state };

  for (const effect of tech.effects) {
    newState = applyEffect(newState, effect, tech.name);
  }

  return newState;
}

/**
 * 应用单个效果
 */
function applyEffect(state: GameState, effect: TechEffect, techName: string): GameState {
  switch (effect.type) {
    case 'UNLOCK_BUILDING':
      return applyUnlockBuilding(state, effect.buildingId, techName);
    
    case 'UNLOCK_RECIPE':
      return applyUnlockRecipe(state, effect.recipeId, techName);
    
    case 'GLOBAL_BONUS':
      return applyGlobalBonus(state, effect.stat, effect.value, techName);
    
    case 'CATEGORY_BONUS':
      return applyCategoryBonus(state, effect.category, effect.stat, effect.value, techName);
    
    case 'UNLOCK_MECHANIC':
      return applyUnlockMechanic(state, effect.mechanicId, techName);
    
    case 'PASSIVE_INCOME':
      return applyPassiveIncome(state, effect.resource, effect.amount, techName);
    
    default:
      return state;
  }
}

/**
 * 应用解锁建筑效果
 */
function applyUnlockBuilding(state: GameState, buildingId: string, techName: string): GameState {
  return addTechEffectLog(state, `【${techName}】解锁建筑: ${buildingId}`);
}

/**
 * 应用解锁配方效果
 */
function applyUnlockRecipe(state: GameState, recipeId: string, techName: string): GameState {
  return addTechEffectLog(state, `【${techName}】解锁配方: ${recipeId}`);
}

/**
 * 应用全局加成效果
 */
function applyGlobalBonus(state: GameState, stat: string, value: number, techName: string): GameState {
  const techBonuses = state.techBonuses || { global: {}, categories: {} };

  const newValue = (techBonuses.global?.[stat] || 0) + value;

  const percentage = value > 0 ? `+${Math.round(value * 100)}%` : `${Math.round(value * 100)}%`;

  return {
    ...state,
    techBonuses: {
      ...techBonuses,
      global: {
        ...techBonuses.global,
        [stat]: newValue
      }
    },
    logs: [
      ...state.logs,
      {
        id: `tech-effect-${Date.now()}`,
        timestamp: `第 ${state.day} 天`,
        message: `【${techName}】全局加成: ${stat} ${percentage}`,
        type: 'system',
        severity: 'success'
      }
    ]
  };
}

/**
 * 应用类别加成效果
 */
function applyCategoryBonus(
  state: GameState, 
  category: string, 
  stat: string, 
  value: number, 
  techName: string
): GameState {
  const techBonuses = state.techBonuses || { global: {}, categories: {} };

  const categoryBonuses = techBonuses.categories || {};
  const currentCategoryBonuses = categoryBonuses[category] || {};
  const newValue = (currentCategoryBonuses[stat] || 0) + value;

  const percentage = value > 0 ? `+${Math.round(value * 100)}%` : `${Math.round(value * 100)}%`;

  return {
    ...state,
    techBonuses: {
      ...techBonuses,
      categories: {
        ...categoryBonuses,
        [category]: {
          ...currentCategoryBonuses,
          [stat]: newValue
        }
      }
    },
    logs: [
      ...state.logs,
      {
        id: `tech-effect-${Date.now()}`,
        timestamp: `第 ${state.day} 天`,
        message: `【${techName}】${category}类加成: ${stat} ${percentage}`,
        type: 'system',
        severity: 'success'
      }
    ]
  };
}

/**
 * 应用解锁机制效果
 */
function applyUnlockMechanic(state: GameState, mechanicId: string, techName: string): GameState {
  const unlockedMechanics = state.unlockedMechanics || [];

  if (unlockedMechanics.includes(mechanicId)) {
    return state;
  }

  return {
    ...state,
    unlockedMechanics: [...unlockedMechanics, mechanicId],
    logs: [
      ...state.logs,
      {
        id: `tech-effect-${Date.now()}`,
        timestamp: `第 ${state.day} 天`,
        message: `【${techName}】解锁新功能: ${getMechanicName(mechanicId)}`,
        type: 'system',
        severity: 'success'
      }
    ]
  };
}

/**
 * 应用被动收入效果
 */
function applyPassiveIncome(state: GameState, resource: string, amount: number, techName: string): GameState {
  const passiveIncome = state.passiveIncome || {};

  return {
    ...state,
    passiveIncome: {
      ...passiveIncome,
      [resource]: (passiveIncome[resource] || 0) + amount
    },
    logs: [
      ...state.logs,
      {
        id: `tech-effect-${Date.now()}`,
        timestamp: `第 ${state.day} 天`,
        message: `【${techName}】获得被动收入: ${resource} +${Math.round(amount * 100)}%/天`,
        type: 'system',
        severity: 'success'
      }
    ]
  };
}

/**
 * 添加科技效果日志
 */
function addTechEffectLog(state: GameState, message: string): GameState {
  const newLog: LogEntry = {
    id: `tech-effect-${Date.now()}`,
    timestamp: `第 ${state.day} 天`,
    message,
    type: 'system',
    severity: 'success'
  };

  return {
    ...state,
    logs: [...state.logs, newLog]
  };
}

/**
 * 获取机制名称
 */
function getMechanicName(mechanicId: string): string {
  const mechanicNames: Record<string, string> = {
    'ADVANCED_SEEDS': '高级种子',
    'ELITE_SEEDS': '精英种子',
    'AUTO_HARVEST': '自动收获',
    'TRADING': '交易系统',
    'REMOTE_TRADING': '远程贸易',
    'EXPLORATION': '探险系统',
    'COMBAT': '战斗系统',
    'ZONE_PLANNING': '区域规划',
    'GUILD_SYSTEM': '公会系统',
    'POLICY_SYSTEM': '政策系统'
  };

  return mechanicNames[mechanicId] || mechanicId;
}

/**
 * 获取全局加成值
 */
export function getGlobalBonus(state: GameState, stat: string): number {
  return state.techBonuses?.global?.[stat] || 0;
}

/**
 * 获取类别加成值
 */
export function getCategoryBonus(state: GameState, category: string, stat: string): number {
  return state.techBonuses?.categories?.[category]?.[stat] || 0;
}

/**
 * 检查机制是否已解锁
 */
export function isMechanicUnlocked(state: GameState, mechanicId: string): boolean {
  return state.unlockedMechanics?.includes(mechanicId) || false;
}

/**
 * 获取科技效果描述
 */
export function getEffectDescription(effect: TechEffect): string {
  switch (effect.type) {
    case 'UNLOCK_BUILDING':
      return `解锁建筑: ${effect.buildingId}`;
    case 'UNLOCK_RECIPE':
      return `解锁配方: ${effect.recipeId}`;
    case 'GLOBAL_BONUS':
      const percentage = effect.value > 0 ? `+${Math.round(effect.value * 100)}%` : `${Math.round(effect.value * 100)}%`;
      return `全局 ${effect.stat} ${percentage}`;
    case 'CATEGORY_BONUS':
      const catPercentage = effect.value > 0 ? `+${Math.round(effect.value * 100)}%` : `${Math.round(effect.value * 100)}%`;
      return `${effect.category}类 ${effect.stat} ${catPercentage}`;
    case 'UNLOCK_MECHANIC':
      return `解锁功能: ${getMechanicName(effect.mechanicId)}`;
    case 'PASSIVE_INCOME':
      return `被动收入: ${effect.resource} +${Math.round(effect.amount * 100)}%/天`;
    default:
      return '未知效果';
  }
}
