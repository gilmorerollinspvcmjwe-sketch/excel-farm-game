
import { GameState, WorkerData, ResourceState, CellData, CellType, ItemType, SoilState } from '../types';
import { ITEMS } from '../data/items';
import { BUILDINGS } from '../data/gameData';
import { handleToolAction, getPotentialDrops } from './farmingSystem'; // Reuse farming logic
import { ToolType } from '../types';

export const RECRUIT_COST = 100;
export const DAILY_FOOD_CONSUMPTION = 1;

/**
 * Recruits a new worker if conditions are met.
 */
export const recruitWorker = (state: GameState): { success: boolean; newState: GameState; message: string } => {
  if (state.resources.gold < RECRUIT_COST) {
    return { success: false, newState: state, message: "资金不足，无法支付招聘费用。" };
  }
  
  if (state.workers.length >= state.resources.maxPopulation) {
    return { success: false, newState: state, message: "住房已满，请建造更多木屋。" };
  }

  const newWorker: WorkerData = {
    id: `WK-${Date.now().toString().slice(-4)}`,
    name: "实习生",
    assignedCellId: null
  };

  return {
    success: true,
    newState: {
      ...state,
      resources: {
        ...state.resources,
        gold: state.resources.gold - RECRUIT_COST,
        population: state.workers.length + 1
      },
      workers: [...state.workers, newWorker]
    },
    message: "新员工已入职。"
  };
};

/**
 * Assigns or Unassigns a worker to a cell.
 */
export const toggleWorkerAssignment = (state: GameState, cellId: string): { success: boolean; newState: GameState; message: string } => {
  // Find cell
  let cell: CellData | null = null;
  let cellX = -1, cellY = -1;
  
  for(let r=0; r<state.grid.length; r++) {
    for(let c=0; c<state.grid[0].length; c++) {
      if (state.grid[r][c].id === cellId) {
        cell = state.grid[r][c];
        cellX = c;
        cellY = r;
        break;
      }
    }
  }

  if (!cell) return { success: false, newState: state, message: "地块错误。" };

  // Case 1: Unassign (if cell has worker)
  if (cell.workerId) {
    const workerIndex = state.workers.findIndex(w => w.id === cell.workerId);
    if (workerIndex === -1) return { success: false, newState: state, message: "数据同步错误：找不到该员工。" };

    const newWorkers = [...state.workers];
    newWorkers[workerIndex] = { ...newWorkers[workerIndex], assignedCellId: null };
    
    const newGrid = [...state.grid];
    newGrid[cellY][cellX] = { ...cell, workerId: null };

    return {
        success: true,
        newState: { ...state, workers: newWorkers, grid: newGrid },
        message: "员工已撤离该岗位。"
    };
  }

  // Case 2: Assign (find idle worker)
  const idleWorkerIndex = state.workers.findIndex(w => w.assignedCellId === null);
  if (idleWorkerIndex === -1) {
      return { success: false, newState: state, message: "没有空闲员工。" };
  }

  // Check if cell is valid for work (Farm, Barn, Resource, or Processing Building)
  const bDef = BUILDINGS[cell.type];
  const isFarm = cell.type === CellType.FARM;
  const isBarn = cell.type === CellType.BARN;
  const isResource = cell.type === CellType.EMPTY && cell.resourceAmount > 0;
  const isProcessing = bDef && !!bDef.processingRecipe;
  
  if (!isFarm && !isBarn && !isResource && !isProcessing) {
       return { success: false, newState: state, message: "该地块没有可执行的工作。" };
  }

  const worker = state.workers[idleWorkerIndex];
  const newWorkers = [...state.workers];
  newWorkers[idleWorkerIndex] = { ...worker, assignedCellId: cellId };

  const newGrid = [...state.grid];
  newGrid[cellY][cellX] = { ...cell, workerId: worker.id };

  return {
    success: true,
    newState: { ...state, workers: newWorkers, grid: newGrid },
    message: `员工 ${worker.id} 已分配至 ${cell.id}。`
  };
};

/**
 * Automate Logic: Runs before day cycle.
 */
export const runWorkerAutomation = (grid: CellData[][], resources: ResourceState): { newGrid: CellData[][], newResources: ResourceState, logs: string[] } => {
    let newGrid = grid.map(row => row.map(c => ({...c})));
    let newResources = { ...resources, inventory: {...resources.inventory} };
    const logs: string[] = [];

    // Helper to check inventory
    const hasEnough = (item: ItemType, count: number): boolean => {
        const invCount = newResources.inventory[item] || 0;
        // Special case: Wood is tracked in top level too, but synced in FarmingSystem.addToInventory.
        // Wait, for read, rely on inventory object as the truth source for simplicity if synced correctly.
        // Or if Wood is strictly resources.wood? Let's check resources.inventory for consistency.
        return invCount >= count;
    };

    const consume = (item: ItemType, count: number) => {
        newResources.inventory[item] = (newResources.inventory[item] || 0) - count;
        if (newResources.inventory[item] <= 0) delete newResources.inventory[item];
        newResources.storageUsed -= count;
        
        // Sync legacy wood
        if (item === ItemType.WOOD) {
            newResources.wood -= count;
        }
    };

    const produce = (item: ItemType, count: number) => {
        if (newResources.storageUsed + count > newResources.storageCapacity) return false;
        
        newResources.inventory[item] = (newResources.inventory[item] || 0) + count;
        newResources.storageUsed += count;

        // Sync legacy wood
        if (item === ItemType.WOOD) {
            newResources.wood += count;
        }
        return true;
    };


    // Iterate over grid to find workers
    for(let r=0; r<newGrid.length; r++) {
        for(let c=0; c<newGrid[0].length; c++) {
            const cell = newGrid[r][c];
            if (!cell.workerId) continue;

            const bDef = BUILDINGS[cell.type];

            // 1. Generic Processing Recipe (Sawmill, Workshop, etc.)
            if (bDef && bDef.processingRecipe) {
                const recipe = bDef.processingRecipe;
                
                // Check Inputs
                const canAfford = recipe.inputs.every(input => hasEnough(input.item, input.count));

                if (canAfford) {
                    // Check Output Space
                    const totalOutput = recipe.outputs.reduce((sum, out) => sum + out.count, 0);
                    const totalInput = recipe.inputs.reduce((sum, inp) => sum + inp.count, 0);
                    // Net storage change could be negative (freeing space), so check capacity only if net is positive
                    const netChange = totalOutput - totalInput;

                    if (newResources.storageUsed + netChange <= newResources.storageCapacity) {
                        // Execute
                        recipe.inputs.forEach(inp => consume(inp.item, inp.count));
                        recipe.outputs.forEach(out => produce(out.item, out.count));
                        
                        const outName = ITEMS[recipe.outputs[0].item].name;
                        logs.push(`[自动化] ${recipe.actionLogPrefix}: 获得了 ${outName} x${recipe.outputs[0].count}`);
                    } else {
                        // logs.push(`[自动化] 仓库已满，${cell.id} 暂停生产。`);
                    }
                }
            }

            // 2. Farm: Auto Water
            else if (cell.type === CellType.FARM && cell.soilState === SoilState.TILLED && !cell.isWatered && !cell.readyToHarvest) {
                // Simulate Water Tool
                const res = handleToolAction(cell, ToolType.WATER, null, newResources);
                if (res.success) {
                    newGrid[r][c] = res.newCell;
                    newResources = res.newResources;
                }
            }

            // 3. Barn: Auto Feed
            else if (cell.type === CellType.BARN && cell.item && ITEMS[cell.item].isAnimal && !cell.fedToday) {
                 // Check if we have feed
                 const feedCount = newResources.inventory[ItemType.FEED] || 0;
                 if (feedCount > 0) {
                     const res = handleToolAction(cell, ToolType.FEED, null, newResources);
                     if (res.success) {
                         newGrid[r][c] = res.newCell;
                         newResources = res.newResources;
                     }
                 }
            }

            // 4. Resource: Auto Gather (Resource Outpost)
            else if (cell.type === CellType.EMPTY && cell.resourceAmount > 0) {
                // Gathers 1 item per day automatically
                const res = handleToolAction(cell, ToolType.GATHER, null, newResources);
                if (res.success) {
                     newGrid[r][c] = res.newCell;
                     newResources = res.newResources;
                     logs.push(`[自动化] 员工在 ${cell.id} 采集了资源。`);
                }
            }
        }
    }

    return { newGrid, newResources, logs };
};

/**
 * Consumption Logic: Process food for workers
 */
export const processWorkerConsumption = (resources: ResourceState, workerCount: number): { newResources: ResourceState, satisfactionImpact: number, logs: string[] } => {
    let newResources = { ...resources, inventory: {...resources.inventory} };
    let satisfiedWorkers = 0;
    const logs: string[] = [];

    // Identify food items
    const foodItems = Object.keys(newResources.inventory).filter(key => {
        const item = ITEMS[key as ItemType];
        return item.category === 'FOOD' || item.category === 'CROP' || item.category === 'PRODUCT';
    }) as ItemType[];

    // Sort food by value (eat cheap stuff first?) or just first found. Let's eat Berry -> Crops -> Products
    foodItems.sort((a, b) => ITEMS[a].sellPrice - ITEMS[b].sellPrice);

    for (let i = 0; i < workerCount; i++) {
        let fed = false;
        for (const food of foodItems) {
            if ((newResources.inventory[food] || 0) > 0) {
                newResources.inventory[food] = (newResources.inventory[food] || 0) - 1;
                if (newResources.inventory[food] === 0) delete newResources.inventory[food];
                
                // Update storage count
                newResources.storageUsed -= 1;
                fed = true;
                satisfiedWorkers++;
                break;
            }
        }
    }

    const starvingWorkers = workerCount - satisfiedWorkers;
    let satisfactionImpact = 0;

    if (starvingWorkers > 0) {
        logs.push(`警告: 食物不足！${starvingWorkers} 名员工正在挨饿。满意度大幅下降。`);
        satisfactionImpact = -10 * starvingWorkers;
    } else if (workerCount > 0) {
        satisfactionImpact = 2; // Small bonus for being fed
    }

    // Clamp Satisfaction
    let newSatisfaction = Math.max(0, Math.min(100, newResources.satisfaction + satisfactionImpact));
    newResources.satisfaction = newSatisfaction;

    return { newResources, satisfactionImpact, logs };
};
