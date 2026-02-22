
import { ItemType } from './enums';

export interface AquacultureData {
  fishType: ItemType | null;
  fishCount: number;
  growthDays: number;
  totalGrowthDays: number;
  feedDays: number;
  isActive: boolean;
  readyToHarvest: boolean;
}

export interface FishGrowthConfig {
  fryItem: ItemType;
  adultItem: ItemType;
  growthDays: number;
  harvestCount: number;
  feedPerDay: number;
}

export const FISH_GROWTH_CONFIGS: Record<string, FishGrowthConfig> = {
  GRASS_CARP: {
    fryItem: ItemType.GRASS_CARP_FRY,
    adultItem: ItemType.GRASS_CARP,
    growthDays: 5,  // 6->5, 提高效率
    harvestCount: 8,
    feedPerDay: 1
  },
  BASS: {
    fryItem: ItemType.BASS_FRY,
    adultItem: ItemType.BASS,
    growthDays: 6,  // 7->6, 平衡调整
    harvestCount: 7, // 6->7, 提高产出
    feedPerDay: 1
  },
  CRAB: {
    fryItem: ItemType.CRAB_FRY,
    adultItem: ItemType.CRAB,
    growthDays: 7,  // 9->7, 大幅缩短
    harvestCount: 6, // 5->6, 提高产出
    feedPerDay: 1
  }
};
