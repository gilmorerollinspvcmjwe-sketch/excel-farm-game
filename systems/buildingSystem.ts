
import { CellType, ResourceState, TerrainType, CellData, HazardType } from '../types';
import { BUILDINGS } from '../data/gameData';

/**
 * Checks if the player has enough resources to build the specified structure.
 */
export const canAffordBuilding = (type: CellType, resources: ResourceState): boolean => {
  const def = BUILDINGS[type];
  if (!def) return false;
  return resources.gold >= def.cost.gold && resources.wood >= def.cost.wood;
};

/**
 * Checks if terrain and tech allow building.
 */
export const canBuildOnCell = (type: CellType, cell: CellData, unlockedTechs: string[]): { allowed: boolean; reason?: string } => {
    const def = BUILDINGS[type];
    if (!def) return { allowed: false, reason: "未知建筑" };

    // Hazard Check (New)
    if (cell.hazardType && cell.hazardType !== HazardType.NONE) {
        return { allowed: false, reason: "地块存在环境危机，需先清除" };
    }

    // Tech Check
    if (def.requiredTech && !unlockedTechs.includes(def.requiredTech)) {
        return { allowed: false, reason: "科技未解锁" };
    }

    // Terrain Check
    if (def.allowedTerrains && !def.allowedTerrains.includes(cell.terrain)) {
        return { allowed: false, reason: "地形不适宜" };
    }
    if (def.forbiddenTerrains && def.forbiddenTerrains.includes(cell.terrain)) {
        return { allowed: false, reason: "该地形无法建造此设施" };
    }

    return { allowed: true };
};

/**
 * Deducts resources for the building. Returns new resource state.
 */
export const deductResourcesForBuilding = (type: CellType, resources: ResourceState): ResourceState => {
  const def = BUILDINGS[type];
  if (!def) return resources;
  return {
    ...resources,
    gold: resources.gold - def.cost.gold,
    wood: resources.wood - def.cost.wood,
  };
};

export const getBuildingName = (type: CellType): string => {
    return BUILDINGS[type]?.name || type;
};

// Re-export registry for UI consumption if needed
export { BUILDINGS as BUILDING_REGISTRY } from '../data/gameData';
