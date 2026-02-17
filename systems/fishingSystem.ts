
import { 
    CellData, CellType, ItemType, FishingData, WeatherType, SeasonType, TerrainType 
} from '../types';
import { ITEMS } from '../data/items';
import { TERRAINS } from '../data/gameData';
import { calculateTemperature } from './environmentSystem';

export const initializeFishingHut = (): FishingData => ({
    activeBait: null,
    catchTimer: 0,
    caughtItem: null,
    isFishing: false
});

/**
 * Applies bait to a fishing hut
 */
export const applyBait = (cell: CellData, baitType: ItemType): { success: boolean; newCell: CellData; message: string } => {
    if (cell.type !== CellType.FISHING_HUT) return { success: false, newCell: cell, message: "只能在捕鱼屋投放诱饵。" };
    
    // Ensure we have data structure
    const currentData = cell.fishingData || initializeFishingHut();

    if (currentData.isFishing || currentData.caughtItem) {
        return { success: false, newCell: cell, message: "捕鱼屋正在工作中或已有渔获。" };
    }

    const itemDef = ITEMS[baitType];
    if (!itemDef || !itemDef.baitConfig) {
        return { success: false, newCell: cell, message: "无效的诱饵。" };
    }
    
    const baitStat = itemDef.baitConfig;

    const newCell = {
        ...cell,
        fishingData: {
            activeBait: baitType,
            catchTimer: baitStat.duration,
            caughtItem: null,
            isFishing: true
        }
    };

    return { success: true, newCell, message: `投放了 ${itemDef.name}，开始等待上钩。` };
};

/**
 * Determine catch result based on bait probabilities
 */
const rollCatch = (baitType: ItemType): ItemType | null => {
    const itemDef = ITEMS[baitType];
    const stats = itemDef?.baitConfig;
    
    if (!stats) return ItemType.GRASS_CARP; // Fallback

    const rand = Math.random();
    let cumulative = 0;
    
    for (const [itemId, rate] of Object.entries(stats.catchRates)) {
        cumulative += rate;
        if (rand < cumulative) {
            if (itemId === 'JUNK') return null; // Caught trash (simulated as nothing or specific junk item later)
            return itemId as ItemType;
        }
    }
    return ItemType.GRASS_CARP;
};

/**
 * Processes daily updates for fishing huts
 */
export const updateFishingCells = (
    grid: CellData[][], 
    weather: WeatherType,
    season: SeasonType,
    tempModifier?: number // NEW: Added Modifier
): { newGrid: CellData[][]; logs: string[] } => {
    const newGrid = grid.map(row => row.map(c => ({...c})));
    const logs: string[] = [];

    // Helper: Check neighbors for overcrowding
    const countNeighbors = (x: number, y: number): number => {
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dy === 0) continue;
                const ny = y + dy;
                const nx = x + dx;
                if (newGrid[ny] && newGrid[ny][nx] && newGrid[ny][nx].type === CellType.FISHING_HUT) {
                    count++;
                }
            }
        }
        return count;
    };

    const baseAmbient = calculateTemperature(season, weather, tempModifier); // Use Modifier

    for (let r = 0; r < newGrid.length; r++) {
        for (let c = 0; c < newGrid[0].length; c++) {
            const cell = newGrid[r][c];
            if (cell.type !== CellType.FISHING_HUT || !cell.fishingData || !cell.fishingData.isFishing) continue;
            
            // Calculate Local Temp
            const terrainMod = TERRAINS[cell.terrain]?.baseTemperature || 0;
            const localTemp = baseAmbient + terrainMod;

            // --- THERMAL CHECKS ---
            if (localTemp < 0) {
                 // FROZEN
                 continue; // Pause progress
            }
            // HEAT_WAVE Check: Dry or > 35C
            if (weather === WeatherType.HEAT_WAVE || localTemp > 35) {
                 // DRY
                 continue; // Pause progress
            }

            const fd = cell.fishingData;
            
            // --- Environmental Modifiers ---
            let progress = 1;

            // 1. Overcrowding Penalty
            const neighbors = countNeighbors(c, r);
            if (neighbors > 0) {
                // If overcrowded, 50% chance to NOT progress this turn
                if (Math.random() < 0.5) progress = 0;
            }

            // 2. Weather Synergy
            if (weather === WeatherType.RAIN) progress += 1; // Rain speeds up
            
            // Apply Progress
            fd.catchTimer -= progress;

            if (fd.catchTimer <= 0) {
                // Catch!
                const caught = rollCatch(fd.activeBait!);
                
                // Calculate merge scaling
                const mergeSize = (cell.mergeData?.width || 1) * (cell.mergeData?.height || 1);
                
                newGrid[r][c].fishingData = {
                    ...fd,
                    isFishing: false,
                    catchTimer: 0,
                    caughtItem: caught, // Null if junk/fail
                    activeBait: null // Bait consumed
                };
                
                // Visual Indicator
                newGrid[r][c].productReady = true; 
                newGrid[r][c].productCount = mergeSize; // Use merged size for output count
                
                // NEW: Populate Output Slots
                if (caught) {
                    newGrid[r][c].outputSlots = [{ item: caught, count: mergeSize }];
                }
            } else {
                newGrid[r][c].fishingData = { ...fd }; // Update timer
            }
        }
    }

    return { newGrid, logs };
};

/**
 * Harvests the catch
 */
export const harvestFish = (cell: CellData): { success: boolean; newCell: CellData; items: {item: ItemType, count: number}[]; message: string } => {
    if (cell.type !== CellType.FISHING_HUT || !cell.fishingData || !cell.fishingData.caughtItem) {
        return { success: false, newCell: cell, items: [], message: "没有鱼上钩。" };
    }

    const fish = cell.fishingData.caughtItem;
    // Use productCount from cell state if available, else 1
    const count = cell.productCount || 1;

    const newCell = {
        ...cell,
        productReady: false,
        productCount: 0,
        outputSlots: undefined, // FIX: Clear Output Slots
        fishingData: {
            activeBait: null,
            catchTimer: 0,
            caughtItem: null,
            isFishing: false
        }
    };

    return { 
        success: true, 
        newCell, 
        items: [{ item: fish, count }], 
        message: `捕获了 ${ITEMS[fish].name} x${count}！` 
    };
};
