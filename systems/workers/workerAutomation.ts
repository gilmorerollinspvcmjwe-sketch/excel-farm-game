
import { CellData, ResourceState, CellType, ItemType, EffectEvent, ToolType, SoilState, SeasonalStats } from '../../types';
import { ITEMS } from '../../data/items';
import { handleToolAction } from '../actions/toolHandler';

export const runWorkerAutomation = (grid: CellData[][], resources: ResourceState): { newGrid: CellData[][], newResources: ResourceState, logs: string[], effects: EffectEvent[], statsUpdate: Partial<SeasonalStats> } => {
    let newGrid = grid.map(row => row.map(c => ({...c})));
    let newResources = { ...resources, inventory: {...resources.inventory} };
    const logs: string[] = [];
    const effects: EffectEvent[] = [];
    const accumulatedStats: Partial<SeasonalStats> = { itemProduction: {} };
    
    // To prevent spamming the same error for multiple workers/cells
    const errorCounts: Record<string, number> = {};

    const tryAction = (cell: CellData, tool: ToolType, seed: ItemType | null) => {
        const res = handleToolAction(cell, tool, seed, newResources, { ignoreStamina: true });
        if (res.success) {
            newGrid[cell.y][cell.x] = res.newCell;
            newResources = res.newResources;
            if (res.effects) effects.push(...res.effects);
            
            if (res.statsUpdate) {
                Object.entries(res.statsUpdate).forEach(([key, val]) => {
                    if (key === 'itemProduction') {
                        const incoming = val as Record<string, number>;
                        const current = accumulatedStats.itemProduction || {};
                        Object.entries(incoming).forEach(([itemId, count]) => {
                            current[itemId] = (current[itemId] || 0) + count;
                        });
                        accumulatedStats.itemProduction = current;
                    } else {
                        const k = key as keyof SeasonalStats;
                        // @ts-ignore
                        accumulatedStats[k] = (accumulatedStats[k] || 0) + (val as number);
                    }
                });
            }
            return true;
        } else {
            // Log failure reason (deduplicated)
            if (res.actionLog) {
                const key = res.actionLog;
                errorCounts[key] = (errorCounts[key] || 0) + 1;
            }
            return false;
        }
    };

    for(let r=0; r<newGrid.length; r++) {
        for(let c=0; c<newGrid[0].length; c++) {
            const cell = newGrid[r][c];
            if (!cell.workerId) continue;

            // Workers in Clinic do not "work", they just heal (handled in consumption phase)
            if (cell.type === CellType.CLINIC) continue;

            // --- FISHING HUT AUTOMATION ---
            if (cell.type === CellType.FISHING_HUT) {
                // 1. Harvest if ready
                if (cell.fishingData?.caughtItem || cell.productReady) {
                    if (tryAction(cell, ToolType.HARVEST, null)) {
                        logs.push(`[自动化] 收获了 ${cell.id} 的渔获。`);
                    }
                }
                // 2. Bait if idle
                else if (!cell.fishingData || (!cell.fishingData.isFishing && !cell.fishingData.activeBait)) {
                    let baitToUse = cell.preferredSeed || null;
                    if (!baitToUse) {
                         // Find any bait
                         const baits = Object.keys(newResources.inventory).filter(k => ITEMS[k].category === 'BAIT') as ItemType[];
                         if (baits.length > 0) {
                             baitToUse = baits[0]; // Simple pick
                         }
                    }
                    if (baitToUse && (newResources.inventory[baitToUse] || 0) > 0) {
                        if (tryAction(cell, ToolType.SEED, baitToUse)) {
                            logs.push(`[自动化] 员工在 ${cell.id} 投放了诱饵。`);
                        }
                    }
                }
            }

            // --- EXISTING AUTOMATION LOGIC ---
            else if (cell.type === CellType.COMPOST) {
                if ((newResources.inventory[ItemType.MANURE] || 0) >= 2) {
                    tryAction(cell, ToolType.INTERACT, null);
                }
            }
            else if (cell.type === CellType.WELL) {
                if (newResources.storageUsed + 2 <= newResources.storageCapacity) {
                    newResources.inventory[ItemType.WATER] = (newResources.inventory[ItemType.WATER] || 0) + 2;
                    newResources.storageUsed += 2;
                }
            }
            else if (cell.type === CellType.FARM) {
                if (cell.item && cell.readyToHarvest) {
                    if (tryAction(cell, ToolType.HARVEST, null)) {
                        logs.push(`[自动化] 收获了 ${cell.id} 的作物。`);
                        continue; 
                    }
                }
                
                // Auto-Fertilize (Priority over watering/planting if needed, but usually anytime)
                if ((cell.fertilizerTurns || 0) <= 0 && (newResources.inventory[ItemType.FERTILIZER] || 0) > 0) {
                    if (tryAction(cell, ToolType.FERTILIZE, null)) {
                        logs.push(`[自动化] 为 ${cell.id} 施了肥。`);
                    }
                }

                if (cell.soilState === SoilState.UNTILLED && !cell.item) {
                    tryAction(cell, ToolType.HOE, null);
                }
                if (cell.soilState === SoilState.TILLED && !cell.item) {
                    let seedToPlant = cell.preferredSeed || null;
                    if (!seedToPlant) {
                        const seeds = Object.keys(newResources.inventory).filter(k => ITEMS[k].category === 'SEED' && !ITEMS[k].isAnimal) as ItemType[];
                        if (seeds.length > 0) {
                             seedToPlant = seeds.reduce((a, b) => (newResources.inventory[a] || 0) > (newResources.inventory[b] || 0) ? a : b);
                        }
                    }
                    if (seedToPlant && (newResources.inventory[seedToPlant] || 0) > 0) {
                        tryAction(cell, ToolType.SEED, seedToPlant);
                    }
                }
                if (cell.item && !cell.isWatered && !cell.readyToHarvest) {
                    tryAction(cell, ToolType.WATER, null);
                }
            }
            else if (cell.type === CellType.BARN) {
                 if (!cell.item) {
                     let animalToPlace = cell.preferredSeed || null;
                     if (!animalToPlace) {
                         const animals = Object.keys(newResources.inventory).filter(k => {
                             const def = ITEMS[k as ItemType];
                             return def.category === 'ANIMAL' || (def.category === 'SEED' && def.isAnimal);
                         }) as ItemType[];
                         if (animals.length > 0) {
                             animalToPlace = animals.reduce((a, b) => (newResources.inventory[a] || 0) > (newResources.inventory[b] || 0) ? a : b);
                         }
                     }
                     if (animalToPlace && (newResources.inventory[animalToPlace] || 0) > 0) {
                         if (tryAction(cell, ToolType.SEED, animalToPlace)) {
                             logs.push(`[自动化] 员工在 ${cell.id} 放置了 ${ITEMS[animalToPlace].name}。`);
                         }
                     }
                 }
                 else if (cell.item && ITEMS[cell.item].isAnimal) {
                     if ((cell.manureCount || 0) > 0) {
                         tryAction(cell, ToolType.GATHER, null);
                     }
                     if (cell.productReady) {
                         if (tryAction(cell, ToolType.HARVEST, null)) {
                             logs.push(`[自动化] 收集了 ${cell.id} 的副产品。`);
                         }
                     }
                     if (!cell.fedToday) {
                         const feedCount = newResources.inventory[ItemType.FEED] || 0;
                         if (feedCount > 0) {
                             tryAction(cell, ToolType.FEED, null);
                         }
                     }
                     if (!cell.interactedToday) {
                          tryAction(cell, ToolType.INTERACT, null);
                     }
                 }
            }
            else if (cell.type === CellType.EMPTY && cell.resourceAmount > 0) {
                const res = handleToolAction(cell, ToolType.GATHER, null, newResources, { ignoreStamina: true });
                if (res.success) {
                     newGrid[r][c] = res.newCell;
                     newResources = res.newResources;
                     if (res.effects) effects.push(...res.effects);
                     logs.push(`[自动化] 员工在 ${cell.id} 采集了资源。`);
                     
                     if (res.statsUpdate) {
                        Object.entries(res.statsUpdate).forEach(([key, val]) => {
                            if (key === 'itemProduction') {
                                const incoming = val as Record<string, number>;
                                const current = accumulatedStats.itemProduction || {};
                                Object.entries(incoming).forEach(([itemId, count]) => {
                                    current[itemId] = (current[itemId] || 0) + count;
                                });
                                accumulatedStats.itemProduction = current;
                            } else {
                                const k = key as keyof SeasonalStats;
                                // @ts-ignore
                                accumulatedStats[k] = (accumulatedStats[k] || 0) + (val as number);
                            }
                        });
                    }
                } else if (res.actionLog) {
                    const key = res.actionLog;
                    errorCounts[key] = (errorCounts[key] || 0) + 1;
                }
            }
        }
    }

    // Append error summaries
    Object.entries(errorCounts).forEach(([msg, count]) => {
        logs.push(`[自动化受阻] ${msg} (${count}次)`);
    });

    return { newGrid, newResources, logs, effects, statsUpdate: accumulatedStats };
};
