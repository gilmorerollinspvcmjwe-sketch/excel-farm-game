
import { CellData } from '../type/buildings';
import { ItemType } from '../type/enums';
import { ResourceState } from '../type/items';
import { AquacultureData, FISH_GROWTH_CONFIGS, FishGrowthConfig } from '../type/aquaculture';
import { ITEMS } from '../data/items';

export function initializeAquaculture(): AquacultureData {
  return {
    fishType: null,
    fishCount: 0,
    growthDays: 0,
    totalGrowthDays: 0,
    feedDays: 0,
    isActive: false,
    readyToHarvest: false
  };
}

export function isAquacultureBuilding(cellType: string): boolean {
  return ['FISH_POND', 'FISH_CAGE', 'CRAB_TANK'].includes(cellType);
}

export function getFishGrowthConfig(fishType: ItemType): FishGrowthConfig | null {
  for (const config of Object.values(FISH_GROWTH_CONFIGS)) {
    if (config.fryItem === fishType || config.adultItem === fishType) {
      return config;
    }
  }
  return null;
}

export function getFishHarvestCount(fishType: ItemType): number {
  const config = getFishGrowthConfig(fishType);
  return config?.harvestCount || 5;
}

export function getFishGrowthDays(fishType: ItemType): number {
  const config = getFishGrowthConfig(fishType);
  return config?.growthDays || 7;
}

/**
 * Deep clone a cell to avoid state pollution
 */
const cloneCell = (cell: CellData): CellData => ({
    ...cell,
    fishingData: cell.fishingData ? { ...cell.fishingData } : undefined,
    aquacultureData: cell.aquacultureData ? { ...cell.aquacultureData } : undefined,
    outputSlots: cell.outputSlots ? [...cell.outputSlots] : undefined,
    mergeData: cell.mergeData ? { ...cell.mergeData } : undefined,
    constructionData: cell.constructionData ? { ...cell.constructionData } : undefined,
    processingData: cell.processingData ? { ...cell.processingData } : undefined,
    animalState: cell.animalState ? { ...cell.animalState } : undefined,
    infrastructureTask: cell.infrastructureTask ? { ...cell.infrastructureTask } : undefined
});

export function processAquacultureDaily(
  grid: CellData[][],
  resources?: ResourceState
): { newGrid: CellData[][]; logs: string[]; feedConsumed: number; feedToDeduct: number } {
  const newGrid = grid.map(row => row.map(cloneCell));
  const logs: string[] = [];
  let feedConsumed = 0;
  let feedToDeduct = 0;

  for (let r = 0; r < newGrid.length; r++) {
    for (let c = 0; c < newGrid[0].length; c++) {
      const cell = newGrid[r][c];
      
      if (!isAquacultureBuilding(cell.type)) continue;
      if (!cell.aquacultureData || !cell.aquacultureData.isActive) continue;

      const ad = cell.aquacultureData;

      // Check feed availability
      if (!ad.fishType) {
        continue; // No fish stocked, skip
      }
      
      const config = getFishGrowthConfig(ad.fishType);
      if (!config) {
        continue; // Invalid fish type, skip
      }
      
      if (resources) {
        const feedNeeded = config.feedPerDay;
        const hasFeed = resources.inventory[ItemType.FISH_FEED] || 0;
        
        if (hasFeed >= feedNeeded) {
          // Mark feed to deduct (don't modify resources directly to avoid side effects)
          feedToDeduct += feedNeeded;
          feedConsumed += feedNeeded;
          ad.feedDays++;
        } else {
          // No feed, pause growth
          logs.push(`【养鱼建筑】${cell.type} 缺少饲料，生长暂停。`);
          newGrid[r][c].aquacultureData = { ...ad };
          continue;
        }
      }

      // 1. 生长 (only if feed is available)
      ad.growthDays++;

      // 2. 检查是否成熟
      if (ad.growthDays >= ad.totalGrowthDays && !ad.readyToHarvest) {
        ad.readyToHarvest = true;
        cell.productReady = true;
        // Populate output slots for harvest system
        cell.outputSlots = [{ item: ad.fishType, count: ad.fishCount }];
        logs.push(`【养鱼建筑】${cell.type} 中的鱼已成熟，可以收获！`);
      }

      newGrid[r][c].aquacultureData = { ...ad };
    }
  }

  return { newGrid, logs, feedConsumed, feedToDeduct };
}

export function stockFish(
  cell: CellData,
  fishType: ItemType
): { success: boolean; newCell: CellData; message: string } {
  if (!isAquacultureBuilding(cell.type)) {
    return { success: false, newCell: cell, message: "只能在养鱼建筑投放鱼苗。" };
  }

  if (cell.aquacultureData?.isActive) {
    return { success: false, newCell: cell, message: "养鱼建筑已在使用中。" };
  }

  const config = getFishGrowthConfig(fishType);
  if (!config) {
    return { success: false, newCell: cell, message: "无效的鱼苗类型。" };
  }

  const newData: AquacultureData = {
    fishType: config.adultItem,
    fishCount: config.harvestCount,
    growthDays: 0,
    totalGrowthDays: config.growthDays,
    feedDays: 0,
    isActive: true,
    readyToHarvest: false
  };

  const fryName = ITEMS[fishType]?.name || fishType;
  return {
    success: true,
    newCell: { ...cell, aquacultureData: newData },
    message: `投放了${fryName}！预计 ${config.growthDays} 天后可以收获。`
  };
}

export function harvestAquacultureFish(
  cell: CellData
): { success: boolean; newCell: CellData; items: {item: ItemType, count: number}[]; message: string } {
  if (!cell.aquacultureData?.readyToHarvest) {
    return { success: false, newCell: cell, items: [], message: "鱼还没有成熟。" };
  }

  const ad = cell.aquacultureData;
  const fish = ad.fishType;
  const count = ad.fishCount;
  
  if (!fish) {
    return { success: false, newCell: cell, items: [], message: "没有鱼可以收获。" };
  }
  
  // 获取鱼的名称和量词
  const fishName = ITEMS[fish]?.name || '鱼';
  const unit = fish === ItemType.CRAB ? '只' : '尾';

  const newCell: CellData = {
    ...cell,
    productReady: false,
    aquacultureData: initializeAquaculture(),
    outputSlots: [] // Clear output slots after harvest
  };

  return {
    success: true,
    newCell,
    items: [{ item: fish, count }],
    message: `收获了 ${count} ${unit}${fishName}！`
  };
}

export function canStockFish(cell: CellData, fishType: ItemType): boolean {
  if (!isAquacultureBuilding(cell.type)) return false;
  if (cell.aquacultureData?.isActive) return false;
  return getFishGrowthConfig(fishType) !== null;
}

export function canHarvestFish(cell: CellData): boolean {
  return cell.aquacultureData?.readyToHarvest || false;
}
