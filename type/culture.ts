/**
 * 文化值系统类型定义
 */

export interface CultureState {
  current: number;
  dailyIncome: number;
  totalEarned: number;
  totalSpent: number;
}

export type CultureBuildingType = 'MUSEUM' | 'THEATER' | 'CULTURAL_SQUARE';

export interface CultureBuildingConfig {
  type: CultureBuildingType;
  cultureOutput: number;
}

export const CULTURE_BUILDING_CONFIG: Record<CultureBuildingType, CultureBuildingConfig> = {
  MUSEUM: {
    type: 'MUSEUM',
    cultureOutput: 2
  },
  THEATER: {
    type: 'THEATER',
    cultureOutput: 3
  },
  CULTURAL_SQUARE: {
    type: 'CULTURAL_SQUARE',
    cultureOutput: 5
  }
};
