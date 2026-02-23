/**
 * 科技效果处理系统
 *
 * 处理各种科技效果的激活和应用
 */

import { GameState } from '../type/state';
import { TechEffect, TechNode } from '../type/systems';
import { LogEntry } from '../types';

/**
 * 应用单个科技效果
 * @param state 游戏状态
 * @param effect 科技效果
 * @returns 更新后的游戏状态
 */
export function applyTechEffect(state: GameState, effect: TechEffect): GameState {
  switch (effect.type) {
    case 'UNLOCK_BUILDING':
      // 建筑解锁在建造系统中检查，这里只需记录日志
      return addTechLog(state, `解锁建筑: ${effect.buildingId}`);

    case 'UNLOCK_RECIPE':
      // 配方解锁在相应建筑中检查
      return addTechLog(state, `解锁配方: ${effect.recipeId}`);

    case 'GLOBAL_BONUS':
      // 全局加成存储在状态中，由相应系统读取
      return applyGlobalBonus(state, effect.stat, effect.value);

    case 'CATEGORY_BONUS':
      // 类别加成存储在状态中
      return applyCategoryBonus(state, effect.category, effect.stat, effect.value);

    case 'UNLOCK_MECHANIC':
      // 机制解锁存储在状态中
      return unlockMechanic(state, effect.mechanicId);

    case 'PASSIVE_INCOME':
      // 被动收入存储在状态中，由每日循环处理
      return addPassiveIncome(state, effect.resource, effect.amount);

    default:
      return state;
  }
}

/**
 * 应用科技的所有效果
 * @param state 游戏状态
 * @param tech 科技节点
 * @returns 更新后的游戏状态
 */
export function applyTechEffects(state: GameState, tech: TechNode): GameState {
  let newState = { ...state };

  // 应用所有效果
  for (const effect of tech.effects) {
    newState = applyTechEffect(newState, effect);
  }

  // 添加解锁日志
  newState = addTechLog(newState, `解锁科技: ${tech.name}`);

  return newState;
}

/**
 * 添加科技相关日志
 * @param state 游戏状态
 * @param message 日志消息
 * @returns 更新后的游戏状态
 */
function addTechLog(state: GameState, message: string): GameState {
  const newLog: LogEntry = {
    id: `tech-${Date.now()}`,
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
 * 应用全局加成
 * @param state 游戏状态
 * @param stat 属性名
 * @param value 加成值
 * @returns 更新后的游戏状态
 */
function applyGlobalBonus(state: GameState, stat: string, value: number): GameState {
  const techBonuses = state.techBonuses || {};

  return {
    ...state,
    techBonuses: {
      ...techBonuses,
      global: {
        ...techBonuses.global,
        [stat]: (techBonuses.global?.[stat] || 0) + value
      }
    }
  };
}

/**
 * 应用类别加成
 * @param state 游戏状态
 * @param category 类别
 * @param stat 属性名
 * @param value 加成值
 * @returns 更新后的游戏状态
 */
function applyCategoryBonus(
  state: GameState,
  category: string,
  stat: string,
  value: number
): GameState {
  const techBonuses = state.techBonuses || {};

  return {
    ...state,
    techBonuses: {
      ...techBonuses,
      categories: {
        ...techBonuses.categories,
        [category]: {
          ...techBonuses.categories?.[category],
          [stat]: (techBonuses.categories?.[category]?.[stat] || 0) + value
        }
      }
    }
  };
}

/**
 * 解锁机制
 * @param state 游戏状态
 * @param mechanicId 机制ID
 * @returns 更新后的游戏状态
 */
function unlockMechanic(state: GameState, mechanicId: string): GameState {
  const unlockedMechanics = state.unlockedMechanics || [];

  if (unlockedMechanics.includes(mechanicId)) {
    return state;
  }

  return {
    ...state,
    unlockedMechanics: [...unlockedMechanics, mechanicId]
  };
}

/**
 * 添加被动收入
 * @param state 游戏状态
 * @param resource 资源类型
 * @param amount 收入数量
 * @returns 更新后的游戏状态
 */
function addPassiveIncome(state: GameState, resource: string, amount: number): GameState {
  const passiveIncome = state.passiveIncome || {};

  return {
    ...state,
    passiveIncome: {
      ...passiveIncome,
      [resource]: (passiveIncome[resource] || 0) + amount
    }
  };
}

/**
 * 获取全局加成值
 * @param state 游戏状态
 * @param stat 属性名
 * @returns 加成值
 */
export function getGlobalBonus(state: GameState, stat: string): number {
  return state.techBonuses?.global?.[stat] || 0;
}

/**
 * 获取类别加成值
 * @param state 游戏状态
 * @param category 类别
 * @param stat 属性名
 * @returns 加成值
 */
export function getCategoryBonus(state: GameState, category: string, stat: string): number {
  return state.techBonuses?.categories?.[category]?.[stat] || 0;
}

/**
 * 检查机制是否已解锁
 * @param state 游戏状态
 * @param mechanicId 机制ID
 * @returns 是否已解锁
 */
export function isMechanicUnlocked(state: GameState, mechanicId: string): boolean {
  return state.unlockedMechanics?.includes(mechanicId) || false;
}

/**
 * 获取被动收入
 * @param state 游戏状态
 * @returns 被动收入记录
 */
export function getPassiveIncome(state: GameState): Record<string, number> {
  return state.passiveIncome || {};
}

/**
 * 处理每日被动收入
 * @param state 游戏状态
 * @returns 更新后的游戏状态
 */
export function processPassiveIncome(state: GameState): GameState {
  const passiveIncome = state.passiveIncome || {};
  let newResources = { ...state.resources };
  const logs: string[] = [];

  for (const [resource, amount] of Object.entries(passiveIncome)) {
    if (amount > 0) {
      // 假设被动收入是百分比或固定值
      if (resource === 'gold') {
        const income = Math.floor(newResources.gold * amount);
        newResources.gold += income;
        if (income > 0) {
          logs.push(`被动收入: ${income}G`);
        }
      }
      // 可以扩展其他资源类型
    }
  }

  if (logs.length === 0) {
    return state;
  }

  const newLogs = [...state.logs];
  logs.forEach(message => {
    newLogs.push({
      id: `passive-${Date.now()}`,
      timestamp: `第 ${state.day} 天`,
      message,
      type: 'system',
      severity: 'normal'
    });
  });

  return {
    ...state,
    resources: newResources,
    logs: newLogs
  };
}
