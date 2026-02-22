
import { CellData, CellType, ResourceState, DisasterType, HazardType, SeasonalStats, ItemCategory, RoadLevel, TerrainType } from '../../types';
import { BUILDINGS, ITEMS } from '../../data/gameData';
import { ANIMAL_TAGS } from '../../data/animalTags';
import { ToolResult, deductStamina, createEffect, addToInventory, getRandomInt } from './utils';
import * as FishingSystem from '../fishingSystem';
import * as AquacultureSystem from '../aquacultureSystem';
import * as BuildingSystem from '../buildingSystem';
import { recalculateMaxPopulation } from '../workers/housingSystem';

export const handleStartConstruction = (cell: CellData, targetType: CellType, resources: ResourceState, unlockedTechs: string[], hasBase?: boolean, playerId?: string): ToolResult => {
    const def = BUILDINGS[targetType];
    if (!def) return { success: false, newCell: cell, newResources: resources, actionLog: "无效的建筑类型。" };

    // --- ROAD PAVING LOGIC (With InfrastructureTask) ---
    if (targetType === CellType.ROAD_DIRT || targetType === CellType.ROAD_STONE) {
        let costGold = 0;
        let costWood = 0;
        let costStone = 0;
        let targetLevel = RoadLevel.DIRT;
        let totalWork = 20;
        let logMsg = "";

        // Terrain Modifiers
        let costMult = 1.0;
        if (cell.terrain === TerrainType.MOUNTAIN || cell.terrain === TerrainType.WATER) {
            costMult = 3.0; // Expensive bridges/tunnels
        }

        if (targetType === CellType.ROAD_DIRT) {
            if (cell.roadLevel >= RoadLevel.DIRT) {
                return { success: false, newCell: cell, newResources: resources, actionLog: "道路等级已满足。" };
            }
            costGold = 10 * costMult;
            costWood = 5 * costMult;
            targetLevel = RoadLevel.DIRT;
            totalWork = 20 * costMult;
            logMsg = (cell.terrain === TerrainType.WATER ? "规划木桥" : (cell.terrain === TerrainType.MOUNTAIN ? "规划山道" : "规划土路"));
        } else {
            if (cell.roadLevel >= RoadLevel.STONE) {
                return { success: false, newCell: cell, newResources: resources, actionLog: "道路等级已满足。" };
            }
            costGold = 50 * costMult;
            costStone = 5 * costMult;
            targetLevel = RoadLevel.STONE;
            totalWork = 60 * costMult;
            logMsg = (cell.terrain === TerrainType.WATER ? "规划石桥" : (cell.terrain === TerrainType.MOUNTAIN ? "规划隧道" : "规划石路"));
        }

        if (resources.gold < costGold || resources.wood < costWood || (resources.inventory['STONE'] || 0) < costStone) {
             return { success: false, newCell: cell, newResources: resources, actionLog: `资源不足！需要 ${costGold}G` + (costWood ? `, ${costWood}木` : '') + (costStone ? `, ${costStone}石` : '') };
        }
        
        if (cell.infrastructureTask) {
             return { success: false, newCell: cell, newResources: resources, actionLog: "已有工程进行中。" };
        }

        let newRes = { ...resources, gold: resources.gold - costGold, wood: resources.wood - costWood };
        if (costStone > 0) {
            const stoneCount = newRes.inventory['STONE'] || 0;
            newRes.inventory = { ...newRes.inventory, 'STONE': stoneCount - costStone };
        }
        
        const newCell = { 
            ...cell, 
            infrastructureTask: {
                type: 'ROAD' as const,
                targetLevel: targetLevel,
                progress: 0,
                totalWork: totalWork,
                status: 'PENDING' as const
            }
        };
        
        return { 
            success: true, 
            newCell, 
            newResources: deductStamina(newRes, 5), 
            actionLog: `${logMsg}工程已立项！空闲工人将自动施工。` 
        };
    }

    // ONE CAMP LIMIT
    if (targetType === CellType.CAMP && hasBase) {
        return { success: false, newCell: cell, newResources: resources, actionLog: "你只能拥有一个农场主小屋（基地）。" };
    }

    if (!BuildingSystem.canAffordBuilding(targetType, resources)) {
        return { success: false, newCell: cell, newResources: resources, actionLog: `资源不足！需要 $${def.cost.gold}, 🪵${def.cost.wood}` };
    }

    const check = BuildingSystem.canBuildOnCell(targetType, cell, unlockedTechs);
    if (!check.allowed) {
        return { success: false, newCell: cell, newResources: resources, actionLog: check.reason };
    }

    const newResources = BuildingSystem.deductResourcesForBuilding(targetType, resources);
    const newCell: CellData = {
        ...cell,
        type: CellType.CONSTRUCTION,
        constructionData: {
            targetBuildingType: targetType,
            currentProgress: 0,
            totalDuration: def.buildTime || 1,
            mode: 'BUILD'
        }
    };

    const statsUpdate: Partial<SeasonalStats> = {};

    if (targetType === CellType.CAMP && !cell.ownerId && playerId) {
        newCell.ownerId = playerId;
    }

    if (newCell.constructionData!.totalDuration === 0) {
        newCell.type = targetType;
        newCell.constructionData = undefined;
        if (def.popCapBonus) {
            newResources.maxPopulation += def.popCapBonus;
        }
        if (def.storageBonus) {
            newResources.storageCapacity += def.storageBonus;
        }
        statsUpdate.buildingsConstructed = 1;
        return { success: true, newCell, newResources, actionLog: `${def.name} 建造完成！`, statsUpdate };
    }

    return { success: true, newCell, newResources: deductStamina(newResources, 0), actionLog: `已下达建造指令: ${def.name}` };
};

export const handleBuildProgress = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    const extraCells: CellData[] = [];
    const effects = [];
    
    // 1. INFRASTRUCTURE
    if (cell.infrastructureTask) {
        const task = { ...cell.infrastructureTask };
        const progressAmount = 20; 
        task.progress += progressAmount;
        task.status = 'WORKING';
        
        newCell.infrastructureTask = task;
        
        let newResources = deductStamina(resources, staminaCost);
        effects.push(createEffect(cell.id, `⚡ 加速`, 'EMOJI'));

        if (task.progress >= task.totalWork) {
            newCell.roadLevel = task.targetLevel;
            newCell.infrastructureTask = undefined;
            const roadName = newCell.roadLevel === RoadLevel.STONE ? "石路" : "土路";
            return { success: true, newCell, newResources, actionLog: `${roadName} 铺设完成！`, effects };
        }
        return { success: true, newCell, newResources, actionLog: "推进了铺路进度。", effects };
    }

    // 2. CONSTRUCTION
    if (cell.type === CellType.CONSTRUCTION && cell.constructionData) {
        newCell.constructionData = { ...cell.constructionData, currentProgress: cell.constructionData.currentProgress + 1 };
        let newResources = deductStamina(resources, staminaCost);
        effects.push(createEffect(cell.id, `⚡ 加速`, 'EMOJI'));
        
        if (newCell.constructionData.currentProgress >= newCell.constructionData.totalDuration) {
            const data = newCell.constructionData;
            
            if (data.mode === 'DEMOLISH') {
                 newCell.type = CellType.EMPTY;
                 newCell.constructionData = undefined;
                 newCell.outputSlots = undefined; // Cleared on demolition
                 
                 if (newCell.mergeData && newCell.mergeData.isMaster) {
                     const { width, height } = newCell.mergeData;
                     const startX = newCell.x;
                     const startY = newCell.y;
                     
                     newCell.mergeData = undefined; 
                     newCell.level = 1;

                     for (let dy = 0; dy < height; dy++) {
                         for (let dx = 0; dx < width; dx++) {
                             if (dx === 0 && dy === 0) continue; 
                             extraCells.push({
                                 ...newCell,
                                 id: `temp_neighbor_${Date.now()}_${dx}_${dy}`,
                                 x: startX + dx,
                                 y: startY + dy,
                                 type: CellType.EMPTY,
                                 mergeData: undefined,
                                 workerId: null,
                                 workerIds: [],
                                 residentIds: [],
                                 item: undefined,
                                 constructionData: undefined,
                                 outputSlots: undefined // Cleared
                             } as CellData);
                         }
                     }
                 }

                 return { 
                     success: true, 
                     newCell, 
                     newResources, 
                     extraCells, 
                     actionLog: "拆除完成！", 
                     statsUpdate: { buildingsDemolished: 1 },
                     effects
                 };

            } else if (data.mode === 'UPGRADE') {
                 newCell.type = data.targetBuildingType;
                 newCell.level = (newCell.level || 1) + 1;
                 newCell.constructionData = undefined;
                 newCell.isPaused = false;
                 
                 const def = BUILDINGS[data.targetBuildingType];
                 if (def) {
                     if (def.popCapBonus) newResources.maxPopulation += def.popCapBonus;
                     if (def.storageBonus) newResources.storageCapacity += def.storageBonus;
                     if (def.type === CellType.BARN) newCell.troughCapacity = (newCell.troughCapacity || 20) + 20;
                 }
                 
                 return { success: true, newCell, newResources, actionLog: "升级完成！", effects };
            } else {
                const targetType = data.targetBuildingType;
                const targetDef = BUILDINGS[targetType];
                newCell.type = targetType;
                newCell.constructionData = undefined;
                newCell.workerId = null; 

                // 初始化捕鱼建筑
                if (FishingSystem.isFishingBuilding(targetDef.type)) {
                    newCell.fishingData = FishingSystem.initializeFishingHut();
                }
                // 初始化养鱼建筑
                if (AquacultureSystem.isAquacultureBuilding(targetDef.type)) {
                    newCell.aquacultureData = AquacultureSystem.initializeAquaculture();
                }
                if (targetDef.residentCapacity) {
                    newCell.residentIds = [];
                }
                
                // 初始化畜棚的食槽容量
                if (targetDef.type === CellType.BARN) {
                    newCell.troughCapacity = 20;
                    newCell.troughAmount = 0;
                }
                
                if (targetDef.storageBonus) newResources.storageCapacity += targetDef.storageBonus;
                if (targetDef.popCapBonus) newResources.maxPopulation += targetDef.popCapBonus;

                const action = data.mode === 'RELOCATE' ? '搬迁' : '建造';
                return { success: true, newCell, newResources, actionLog: `${targetDef.name} ${action}完成！`, statsUpdate: { buildingsConstructed: 1 }, effects };
            }
        }
        return { success: true, newCell, newResources, actionLog: "推进了施工进度。", effects };
    } 
    
    return { success: false, newCell, newResources: resources, actionLog: "无可进行的工程。" };
};

export const handleDestroy = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    let newCell = { ...cell };
    const bDef = BUILDINGS[cell.type];
    let newResources = { ...resources };
    
    if (newCell.type === CellType.EMPTY && newCell.roadLevel > 0) {
        newCell.roadLevel = RoadLevel.NONE;
        return { success: true, newCell, newResources: deductStamina(resources, 5), actionLog: "铲除了道路。" };
    }
    
    if (newCell.infrastructureTask) {
         newCell.infrastructureTask = undefined;
         return { success: true, newCell, newResources: deductStamina(resources, 2), actionLog: "取消了工程规划。" };
    }

    if (newCell.type === CellType.CAMP) {
        return { success: false, newCell, newResources: resources, actionLog: "无法拆除主基地！" };
    }

    if (newCell.mergeData && newCell.mergeData.isMaster) {
        const width = newCell.mergeData.width;
        const height = newCell.mergeData.height;
        const mergeSize = width * height;

        newCell.type = CellType.CONSTRUCTION;
        newCell.item = undefined;
        newCell.workerId = null;
        newCell.workerIds = [];
        newCell.residentIds = [];
        newCell.fishingData = undefined;
        newCell.processingData = undefined;
        newCell.animalState = undefined;
        newCell.productReady = false;
        newCell.productCount = 0;
        newCell.outputSlots = undefined; // FIX: Clear outputSlot

        const baseBuildTime = bDef?.buildTime || 2;
        const demolishTime = Math.ceil(baseBuildTime / 2) * mergeSize;

        newCell.constructionData = {
            targetBuildingType: CellType.EMPTY,
            currentProgress: 0,
            totalDuration: demolishTime,
            mode: 'DEMOLISH'
        };

        if (bDef) {
            if (bDef.storageBonus) newResources.storageCapacity -= (bDef.storageBonus * mergeSize);
            if (bDef.popCapBonus) newResources.maxPopulation -= (bDef.popCapBonus * mergeSize);
        }

        return { 
            success: true, 
            newCell, 
            newResources: deductStamina(newResources, staminaCost), 
            actionLog: `开始拆除联合建筑 (需 ${demolishTime} 周期)...`, 
        };
    }

    if (newCell.disasterType && newCell.disasterType !== DisasterType.NONE) {
         if (newCell.disasterType === DisasterType.PEST) {
             newCell.disasterType = DisasterType.NONE;
             return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "害虫已清除。" };
         }
    }

    if (newCell.hazardType && newCell.hazardType !== HazardType.NONE) {
        newCell.hazardType = HazardType.NONE;
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "清理了环境障碍。" };
    }

    // --- SLAUGHTER / DESTROY ITEM ---
    if (cell.item && !cell.readyToHarvest && !cell.productReady) {
        const itemDef = ITEMS[cell.item];
        
        // NEW: Slaughter Logic
        if (itemDef.isAnimal && cell.type === CellType.BARN) {
            if (!cell.processingData?.isWorking) {
                const mergeSize = cell.mergeData ? (cell.mergeData.width * cell.mergeData.height) : 1;
                const baseWorkload = itemDef.slaughterWorkload || 20; 
                const workload = baseWorkload * mergeSize;

                newCell.processingData = {
                    recipeId: 'SLAUGHTER',
                    currentProgress: 0,
                    maxProgress: workload,
                    outputItem: cell.item,
                    isWorking: true
                };
                
                return {
                    success: true,
                    newCell,
                    newResources: deductStamina(newResources, staminaCost),
                    actionLog: `开始宰杀处理: ${itemDef.name} x${mergeSize} (需 ${workload} 工时)...`
                };
            }
        }

        // Standard Crop Destruction / Animal Cancellation
        newCell.item = undefined;
        newCell.growth = 0;
        newCell.currentStage = 0;
        newCell.witheringCount = 0;
        newCell.readyToHarvest = false;
        newCell.productReady = false;
        newCell.animalState = undefined;
        newCell.processingData = undefined;
        newCell.outputSlots = undefined; // FIX: Clear outputSlot
        
        return { 
            success: true, 
            newCell, 
            newResources: deductStamina(newResources, staminaCost), 
            actionLog: "铲除了目标。"
        };
    }
    
    if (cell.type === CellType.FISHING_HUT && cell.fishingData && cell.fishingData.isFishing) {
        newCell.fishingData = FishingSystem.initializeFishingHut();
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "清除了诱饵。" };
    }

    if (cell.type !== CellType.EMPTY) {
        newCell.type = CellType.CONSTRUCTION; 
        newCell.item = undefined;
        newCell.processingData = undefined;
        newCell.animalState = undefined;
        newCell.productReady = false;
        newCell.productCount = 0;
        newCell.fishingData = undefined;
        newCell.outputSlots = undefined; // FIX: Clear outputSlot
        
        const baseBuildTime = bDef?.buildTime || 2;
        const demolishTime = Math.ceil(baseBuildTime / 2);

        newCell.constructionData = {
            targetBuildingType: CellType.EMPTY,
            currentProgress: 0,
            totalDuration: demolishTime,
            mode: 'DEMOLISH'
        };
        
        if (bDef) {
            if (bDef.storageBonus) newResources.storageCapacity -= bDef.storageBonus;
            if (bDef.popCapBonus) newResources.maxPopulation -= bDef.popCapBonus;
        }
        
        return { success: true, newCell, newResources: deductStamina(newResources, staminaCost), actionLog: `开始拆除工程 (需 ${demolishTime} 周期)...` };
    }
    
    return { success: false, newCell, newResources: resources };
};
