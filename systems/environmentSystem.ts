
import { WeatherType, DisasterType, GameState, CellData, CellType, ItemType, TerrainType, BiomeType } from '../types';

// Probability Matrix for Weather Transitions
// Current -> [Sunny, Cloudy, Rain, Drought] weights
const WEATHER_TRANSITIONS: Record<WeatherType, number[]> = {
    [WeatherType.SUNNY]:   [0.50, 0.30, 0.15, 0.05],
    [WeatherType.CLOUDY]:  [0.30, 0.30, 0.40, 0.00],
    [WeatherType.RAIN]:    [0.20, 0.50, 0.30, 0.00],
    [WeatherType.DROUGHT]: [0.20, 0.20, 0.00, 0.60] // Drought tends to persist
};

const WEATHER_KEYS = [WeatherType.SUNNY, WeatherType.CLOUDY, WeatherType.RAIN, WeatherType.DROUGHT];

export const generateNextWeather = (current: WeatherType): WeatherType => {
    const weights = WEATHER_TRANSITIONS[current] || WEATHER_TRANSITIONS[WeatherType.SUNNY];
    const roll = Math.random();
    let cumulative = 0;
    
    for (let i = 0; i < weights.length; i++) {
        cumulative += weights[i];
        if (roll < cumulative) {
            return WEATHER_KEYS[i];
        }
    }
    return WeatherType.SUNNY;
};

export const getWeatherName = (w: WeatherType): string => {
    switch(w) {
        case WeatherType.SUNNY: return "晴朗";
        case WeatherType.CLOUDY: return "多云";
        case WeatherType.RAIN: return "小雨";
        case WeatherType.DROUGHT: return "干旱";
        default: return "未知";
    }
};

export const getWeatherDescription = (w: WeatherType): string => {
    switch(w) {
        case WeatherType.SUNNY: return "作物生长速度正常。";
        case WeatherType.CLOUDY: return "光照减少，生长略微放缓。";
        case WeatherType.RAIN: return "自动浇水，生长加速。";
        case WeatherType.DROUGHT: return "土壤干涸，需水量增加，谨防火灾。";
        default: return "";
    }
};

/**
 * Handles Disaster Spawning logic
 */
export const checkDisasters = (grid: CellData[][], weather: WeatherType): { newGrid: CellData[][], logs: string[] } => {
    let newGrid = grid.map(row => row.map(c => ({...c})));
    const logs: string[] = [];

    // Disaster Probabilities (per cell)
    let fireChance = 0;
    let pestChance = 0.01; // Base 1%

    if (weather === WeatherType.DROUGHT) fireChance = 0.02; // 2% chance per flammable cell in drought
    if (weather === WeatherType.RAIN) pestChance = 0.03; // Pests like humidity
    if (weather === WeatherType.SUNNY) fireChance = 0.001; 

    // Simulation
    for (let r = 0; r < newGrid.length; r++) {
        for (let c = 0; c < newGrid[0].length; c++) {
            const cell = newGrid[r][c];
            
            // Skip existing disasters
            if (cell.disasterType && cell.disasterType !== DisasterType.NONE) continue;

            // FIRE Logic
            // Flammable: Forest, Wood buildings (Barn, House, Sawmill)
            const isFlammable = 
                (cell.biome === BiomeType.FOREST && cell.terrain !== TerrainType.WATER && cell.type === CellType.EMPTY) ||
                cell.type === CellType.HOUSE || 
                cell.type === CellType.BARN ||
                cell.type === CellType.SAWMILL;

            if (isFlammable && Math.random() < fireChance) {
                newGrid[r][c].disasterType = DisasterType.FIRE;
                newGrid[r][c].disasterDurability = 3; // Takes 3 actions to put out
                logs.push(`警告：${cell.id} 发生了火灾！`);
                continue;
            }

            // PEST Logic
            // Targets: Crops
            if (cell.type === CellType.FARM && cell.item && Math.random() < pestChance) {
                 newGrid[r][c].disasterType = DisasterType.PEST;
                 newGrid[r][c].disasterDurability = 1;
                 logs.push(`警告：${cell.id} 遭遇虫害！`);
            }
        }
    }

    return { newGrid, logs };
};

export const applyDisasterEffects = (grid: CellData[][]): { newGrid: CellData[][], logs: string[] } => {
    let newGrid = grid.map(row => row.map(c => ({...c})));
    const logs: string[] = [];

    for (let r = 0; r < newGrid.length; r++) {
        for (let c = 0; c < newGrid[0].length; c++) {
            const cell = newGrid[r][c];
            
            if (cell.disasterType === DisasterType.FIRE) {
                // Fire logic: Destroys crop/item, damages building, spreads
                if (Math.random() < 0.3) {
                     // Spread to neighbor
                     // (Simulated simple spread for now, random neighbor)
                     // Implementation simplified: Fire just stays burning until handled or consumes item
                }
                
                // If it has item/crop, destroy it
                if (cell.item) {
                    logs.push(`火灾损毁了 ${cell.id} 的资产。`);
                    newGrid[r][c].item = undefined;
                    newGrid[r][c].growth = 0;
                }
            }
            
            if (cell.disasterType === DisasterType.PEST) {
                // Pest logic: Resets growth or eats crop
                if (cell.item && cell.growth > 0) {
                    newGrid[r][c].growth = Math.max(0, cell.growth - 20);
                }
            }
        }
    }
    
    return { newGrid, logs };
}
