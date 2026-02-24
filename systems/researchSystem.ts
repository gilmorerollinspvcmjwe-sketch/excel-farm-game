/**
 * 研究系统
 *
 * 处理科技研究进度、研究点数、研究加速等功能
 */

import { GameState } from '../type/state';
import { ResearchProgress, ResearchPointsState, TechNode } from '../type/systems';
import { getTech } from '../data/techData';
import { applyTechEffects } from './techEffects';
import { LogEntry } from '../types';

/**
 * 默认研究点数配置
 */
const DEFAULT_RESEARCH_CONFIG = {
  baseDailyIncome: 5,           // 基础每日产出
  populationMultiplier: 0.5,    // 每人口加成
  researcherBonus: 10,          // 每个研究员加成
  baseDailyProgress: 10,        // 基础每日研究进度
};

/**
 * 初始化研究点数状态
 */
export function initResearchPointsState(): ResearchPointsState {
  return {
    current: 0,
    dailyIncome: DEFAULT_RESEARCH_CONFIG.baseDailyIncome,
    totalSpent: 0,
    totalEarned: 0
  };
}

/**
 * 开始研究科技
 */
export function startResearch(techId: string, state: GameState): { success: boolean; error?: string; newState?: GameState } {
  const tech = getTech(techId);
  if (!tech) {
    return { success: false, error: '科技不存在' };
  }

  if (state.currentResearch) {
    return { success: false, error: '已有正在研究的科技' };
  }

  if (state.unlockedTechs.includes(techId)) {
    return { success: false, error: '该科技已解锁' };
  }

  const prerequisitesMet = tech.prerequisites.every(prereq => 
    state.unlockedTechs.includes(prereq)
  );
  if (!prerequisitesMet) {
    return { success: false, error: '前置科技未解锁' };
  }

  const costCheck = checkResearchCost(tech, state);
  if (!costCheck.canAfford) {
    return { success: false, error: costCheck.error };
  }

  let newState = deductResearchCost(tech, state);

  const research: ResearchProgress = {
    techId,
    startDay: state.day,
    duration: tech.researchDuration,
    currentProgress: 0,
    assignedResearchers: []
  };

  newState = {
    ...newState,
    currentResearch: research
  };

  newState = addResearchLog(newState, `开始研究: ${tech.name}，预计 ${tech.researchDuration} 天完成`);

  return { success: true, newState };
}

/**
 * 取消研究
 */
export function cancelResearch(state: GameState): GameState {
  if (!state.currentResearch) {
    return state;
  }

  const tech = getTech(state.currentResearch.techId);
  const techName = tech?.name || '未知科技';

  let newState = {
    ...state,
    currentResearch: null
  };

  newState = addResearchLog(newState, `取消研究: ${techName}`);

  return newState;
}

/**
 * 处理每日研究进度
 */
export function processDailyResearch(state: GameState): GameState {
  let newState = { ...state };

  newState = addDailyResearchPoints(newState);

  if (!newState.currentResearch) {
    return newState;
  }

  const tech = getTech(newState.currentResearch.techId);
  if (!tech) {
    newState.currentResearch = null;
    return newState;
  }

  const dailyProgress = calculateDailyProgress(newState.currentResearch, newState);
  newState.currentResearch = {
    ...newState.currentResearch,
    currentProgress: Math.min(100, newState.currentResearch.currentProgress + dailyProgress)
  };

  if (newState.currentResearch.currentProgress >= 100) {
    newState = completeResearch(newState);
  }

  return newState;
}

/**
 * 完成研究
 */
export function completeResearch(state: GameState): GameState {
  if (!state.currentResearch) {
    return state;
  }

  const tech = getTech(state.currentResearch.techId);
  if (!tech) {
    return { ...state, currentResearch: null };
  }

  let newState = { ...state };

  newState = applyTechEffects(newState, tech);

  newState = {
    ...newState,
    unlockedTechs: [...newState.unlockedTechs, tech.id],
    currentResearch: null
  };

  newState = addResearchLog(newState, `🎉 研究完成: ${tech.name}！`);

  return newState;
}

/**
 * 检查研究成本
 */
function checkResearchCost(tech: TechNode, state: GameState): { canAfford: boolean; error?: string } {
  const { gold, wood, stone, researchPoints } = tech.cost;

  if (gold && state.resources.gold < gold) {
    return { canAfford: false, error: `金币不足: 需要 ${gold}，当前 ${state.resources.gold}` };
  }

  if (wood && (state.resources.wood || 0) < wood) {
    return { canAfford: false, error: `木材不足: 需要 ${wood}，当前 ${state.resources.wood || 0}` };
  }

  if (researchPoints && (state.researchPoints?.current || 0) < researchPoints) {
    return { canAfford: false, error: `研究点数不足: 需要 ${researchPoints}，当前 ${state.researchPoints?.current || 0}` };
  }

  return { canAfford: true };
}

/**
 * 扣除研究成本
 */
function deductResearchCost(tech: TechNode, state: GameState): GameState {
  const { gold, wood, researchPoints } = tech.cost;

  let newState = { ...state };

  if (gold) {
    newState.resources = { ...newState.resources, gold: newState.resources.gold - gold };
  }

  if (wood) {
    newState.resources = { ...newState.resources, wood: (newState.resources.wood || 0) - wood };
  }

  if (researchPoints) {
    newState.researchPoints = {
      ...newState.researchPoints,
      current: newState.researchPoints.current - researchPoints,
      totalSpent: newState.researchPoints.totalSpent + researchPoints
    };
  }

  return newState;
}

/**
 * 计算每日研究进度
 */
function calculateDailyProgress(research: ResearchProgress, state: GameState): number {
  let progress = DEFAULT_RESEARCH_CONFIG.baseDailyProgress;

  progress += research.assignedResearchers.length * 5;

  const techBonuses = state.techBonuses?.global?.researchSpeed || 0;
  progress *= (1 + techBonuses);

  return Math.round(progress);
}

/**
 * 添加每日研究点数
 */
function addDailyResearchPoints(state: GameState): GameState {
  const dailyIncome = calculateDailyResearchPoints(state);

  return {
    ...state,
    researchPoints: {
      ...state.researchPoints,
      current: state.researchPoints.current + dailyIncome,
      dailyIncome,
      totalEarned: state.researchPoints.totalEarned + dailyIncome
    }
  };
}

/**
 * 计算每日研究点数产出
 */
export function calculateDailyResearchPoints(state: GameState): number {
  let income = DEFAULT_RESEARCH_CONFIG.baseDailyIncome;

  const population = state.workers.length;
  income += population * DEFAULT_RESEARCH_CONFIG.populationMultiplier;

  const researchers = state.workers.filter(w => 
    w.assignedCellId && isResearchBuilding(w.assignedCellId, state)
  ).length;
  income += researchers * DEFAULT_RESEARCH_CONFIG.researcherBonus;

  const techBonus = state.techBonuses?.global?.researchPointsIncome || 0;
  income *= (1 + techBonus);

  return Math.round(income);
}

/**
 * 检查是否是研究建筑
 */
function isResearchBuilding(cellId: string, state: GameState): boolean {
  for (const row of state.grid) {
    for (const cell of row) {
      if (cell && cell.id === cellId) {
        const researchBuildings = ['LIBRARY', 'RESEARCH_LAB', 'ACADEMY'];
        return researchBuildings.includes(cell.type);
      }
    }
  }
  return false;
}

/**
 * 添加研究日志
 */
function addResearchLog(state: GameState, message: string): GameState {
  const newLog: LogEntry = {
    id: `research-${Date.now()}`,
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
 * 分配研究员
 */
export function assignResearcher(workerId: string, state: GameState): GameState {
  if (!state.currentResearch) {
    return state;
  }

  if (state.currentResearch.assignedResearchers.includes(workerId)) {
    return state;
  }

  return {
    ...state,
    currentResearch: {
      ...state.currentResearch,
      assignedResearchers: [...state.currentResearch.assignedResearchers, workerId]
    }
  };
}

/**
 * 移除研究员
 */
export function removeResearcher(workerId: string, state: GameState): GameState {
  if (!state.currentResearch) {
    return state;
  }

  return {
    ...state,
    currentResearch: {
      ...state.currentResearch,
      assignedResearchers: state.currentResearch.assignedResearchers.filter(id => id !== workerId)
    }
  };
}

/**
 * 获取研究进度百分比
 */
export function getResearchProgressPercent(state: GameState): number {
  if (!state.currentResearch) {
    return 0;
  }
  return state.currentResearch.currentProgress;
}

/**
 * 获取剩余研究天数
 */
export function getRemainingDays(state: GameState): number {
  if (!state.currentResearch) {
    return 0;
  }

  const dailyProgress = calculateDailyProgress(state.currentResearch, state);
  const remainingProgress = 100 - state.currentResearch.currentProgress;
  
  return Math.ceil(remainingProgress / dailyProgress);
}

/**
 * 获取研究状态描述
 */
export function getResearchStatus(state: GameState): string {
  if (!state.currentResearch) {
    return '当前没有正在研究的科技';
  }

  const tech = getTech(state.currentResearch.techId);
  if (!tech) {
    return '研究状态异常';
  }

  const progress = state.currentResearch.currentProgress;
  const remainingDays = getRemainingDays(state);

  return `${tech.name}: ${progress}% (预计还需 ${remainingDays} 天)`;
}
