/**
 * 文化值系统
 * 
 * 处理文化值的获取和计算
 */

import { GameState } from '../type/state';
import { CultureState } from '../type/culture';
import { CellData } from '../type/buildings';
import { BUILDINGS } from '../data/gameData';

export function initCultureState(): CultureState {
  return {
    current: 0,
    dailyIncome: 0,
    totalEarned: 0,
    totalSpent: 0
  };
}

function ensureCultureState(state: GameState): GameState {
  if (!state.cultureState) {
    return {
      ...state,
      cultureState: initCultureState(),
      unlockedPolicies: state.unlockedPolicies || [],
      activePolicies: state.activePolicies || []
    };
  }
  return state;
}

export function calculateDailyCultureIncome(
  grid: CellData[][],
  unlockedMechanics: string[] = []
): number {
  if (!unlockedMechanics.includes('POLICY_SYSTEM')) {
    return 0;
  }

  let income = 0;

  for (const row of grid) {
    for (const cell of row) {
      if (!cell || !cell.type) continue;
      
      const buildingDef = BUILDINGS[cell.type];
      
      if (buildingDef && buildingDef.cultureOutput && cell.level && cell.level > 0) {
        income += buildingDef.cultureOutput * cell.level;
      }
    }
  }

  return income;
}

export function addDailyCulturePoints(state: GameState): GameState {
  let workingState = ensureCultureState(state);
  
  const income = calculateDailyCultureIncome(workingState.grid, workingState.unlockedMechanics);
  
  return {
    ...workingState,
    cultureState: {
      ...workingState.cultureState,
      current: workingState.cultureState.current + income,
      dailyIncome: income,
      totalEarned: workingState.cultureState.totalEarned + income
    }
  };
}

export function spendCulturePoints(amount: number, state: GameState): GameState | null {
  let workingState = ensureCultureState(state);
  
  if (workingState.cultureState.current < amount) {
    return null;
  }

  return {
    ...workingState,
    cultureState: {
      ...workingState.cultureState,
      current: workingState.cultureState.current - amount,
      totalSpent: workingState.cultureState.totalSpent + amount
    }
  };
}
