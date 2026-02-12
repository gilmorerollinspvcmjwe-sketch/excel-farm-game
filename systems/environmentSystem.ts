
import { WeatherType, DisasterType, GameState, CellData, CellType, ItemType, TerrainType, BiomeType, SeasonType, EnvironmentState } from '../types';

export const SEASON_DURATION = 10;

// Probability Matrix for Weather Transitions based on Season
const SEASON_WEATHER_WEIGHTS: Record<SeasonType, number[]> = {
    // [SUNNY, CLOUDY, RAIN, DROUGHT, HEAT_WAVE, SNOW, COLD_WAVE]
    [SeasonType.SPRING]: [0.45, 0.25, 0.30, 0.00, 0.00, 0.00, 0.00], 
    [SeasonType.SUMMER]: [0.50, 0.10, 0.05, 0.25, 0.10, 0.00, 0.00], // Drought 25%, Heat Wave 10%
    [SeasonType.AUTUMN]: [0.40, 0.40, 0.20, 0.00, 0.00, 0.00, 0.00], 
    [SeasonType.WINTER]: [0.20, 0.40, 0.05, 0.00, 0.00, 0.25, 0.10]  // Snow 25%, Cold Wave 10%
};

const WEATHER_KEYS = [WeatherType.SUNNY, WeatherType.CLOUDY, WeatherType.RAIN, WeatherType.DROUGHT, WeatherType.HEAT_WAVE, WeatherType.SNOW, WeatherType.COLD_WAVE];

// Define fluctuation ranges for each weather type [min, max]
const WEATHER_TEMP_RANGES: Record<WeatherType, [number, number]> = {
    [WeatherType.SUNNY]: [3, 8],
    [WeatherType.CLOUDY]: [-4, 0],
    [WeatherType.RAIN]: [-7, -3],
    [WeatherType.DROUGHT]: [8, 14],
    [WeatherType.HEAT_WAVE]: [16, 28],
    [WeatherType.SNOW]: [-14, -8],
    [WeatherType.COLD_WAVE]: [-28, -16]
};

/**
 * Helper to get a random temperature modifier for a specific weather type
 */
export const getRandomTempModifier = (weather: WeatherType): number => {
    const range = WEATHER_TEMP_RANGES[weather] || [0, 0];
    return Math.floor(Math.random() * (range[1] - range[0] + 1)) + range[0];
};

/**
 * Calculates the AMBIENT temperature based on season and weather.
 * Uses a daily randomized modifier if provided, otherwise estimates using average.
 */
export const calculateTemperature = (season: SeasonType, weather: WeatherType, modifier?: number): number => {
    let base = 20; // Default Comfortable
    
    // Season Base
    switch(season) {
        case 'SPRING': base = 15; break;
        case 'SUMMER': base = 30; break;
        case 'AUTUMN': base = 10; break;
        case 'WINTER': base = -10; break;
    }
    
    let finalMod = 0;
    
    if (modifier !== undefined) {
        finalMod = modifier;
    } else {
        // Fallback: Use average of the range for forecasting/UI
        const range = WEATHER_TEMP_RANGES[weather] || [0, 0];
        finalMod = Math.floor((range[0] + range[1]) / 2);
    }
    
    return base + finalMod;
};

export const generateNextWeather = (current: WeatherType, season: SeasonType = SeasonType.SPRING): WeatherType => {
    // Default to simple transition if season not provided (fallback)
    const weights = SEASON_WEATHER_WEIGHTS[season];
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

export const updateEnvironment = (state: EnvironmentState): { newState: EnvironmentState, logs: string[] } => {
    let { currentSeason, seasonDay, nextWeather } = state;
    const logs: string[] = [];

    // Advance Day
    seasonDay += 1;
    let seasonChanged = false;

    // Advance Season
    if (seasonDay > SEASON_DURATION) {
        seasonDay = 1;
        seasonChanged = true;
        switch (currentSeason) {
            case SeasonType.SPRING: currentSeason = SeasonType.SUMMER; break;
            case SeasonType.SUMMER: currentSeason = SeasonType.AUTUMN; break;
            case SeasonType.AUTUMN: currentSeason = SeasonType.WINTER; break;
            case SeasonType.WINTER: currentSeason = SeasonType.SPRING; break;
        }
        logs.push(`季节更替: ${getSeasonName(currentSeason)} 已至。`);
    }

    // Set Current Weather to what was "Next"
    const currentWeather = nextWeather;
    
    // Generate Random Temp Modifier for the NEW current weather
    const weatherTempModifier = getRandomTempModifier(currentWeather);
    
    // Generate new "Next" weather based on the (possibly new) season
    const newNextWeather = generateNextWeather(currentWeather, currentSeason);

    return {
        newState: {
            currentWeather,
            nextWeather: newNextWeather,
            currentSeason,
            seasonDay,
            disasterActive: false,
            weatherTempModifier // Store the daily fluctuation
        },
        logs
    };
};

export const getSeasonName = (s: SeasonType): string => {
    const map = {
        [SeasonType.SPRING]: "春季",
        [SeasonType.SUMMER]: "夏季",
        [SeasonType.AUTUMN]: "秋季",
        [SeasonType.WINTER]: "冬季"
    };
    return map[s];
};

export const getSeasonDescription = (s: SeasonType): string => {
    const map = {
        [SeasonType.SPRING]: "万物复苏，作物生长速度 +10%。",
        [SeasonType.SUMMER]: "烈日炎炎，小心干旱。玉米生长加速。",
        [SeasonType.AUTUMN]: "收获的季节。小麦生长加速。",
        [SeasonType.WINTER]: "严寒。露天作物停止生长，动物消耗更多饲料。"
    };
    return map[s];
};

export const getWeatherName = (w: WeatherType): string => {
    switch(w) {
        case WeatherType.SUNNY: return "晴朗";
        case WeatherType.CLOUDY: return "多云";
        case WeatherType.RAIN: return "小雨";
        case WeatherType.DROUGHT: return "干旱"; 
        case WeatherType.HEAT_WAVE: return "大旱"; 
        case WeatherType.SNOW: return "降雪";
        case WeatherType.COLD_WAVE: return "寒潮";
        default: return "未知";
    }
};

export const getWeatherDescription = (w: WeatherType): string => {
    switch(w) {
        case WeatherType.SUNNY: return "作物生长速度正常。";
        case WeatherType.CLOUDY: return "光照减少，生长略微放缓。";
        case WeatherType.RAIN: return "自动浇水，生长加速。";
        case WeatherType.DROUGHT: return "土壤干涸，需水量增加，谨防火灾。";
        case WeatherType.HEAT_WAVE: return "极度干燥，需水量激增，无法钓鱼。";
        case WeatherType.SNOW: return "低温冻结，作物暂停生长。";
        case WeatherType.COLD_WAVE: return "极寒天气，水面结冰，户外极度危险。";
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

    if (weather === WeatherType.DROUGHT) fireChance = 0.01; 
    if (weather === WeatherType.HEAT_WAVE) fireChance = 0.03; // Higher chance in Heat Wave
    if (weather === WeatherType.RAIN) pestChance = 0.03; 
    if (weather === WeatherType.SUNNY) fireChance = 0.001; 
    if (weather === WeatherType.SNOW || weather === WeatherType.COLD_WAVE) fireChance = 0;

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
                // Fire logic: Destroys crop/item, damages building
                if (cell.item) {
                    logs.push(`火灾损毁了 ${cell.id} 的资产。`);
                    newGrid[r][c].item = undefined;
                    newGrid[r][c].growth = 0;
                }
            }
            
            if (cell.disasterType === DisasterType.PEST) {
                // Pest logic: Resets growth
                if (cell.item && cell.growth > 0) {
                    newGrid[r][c].growth = Math.max(0, cell.growth - 20);
                }
            }
        }
    }
    
    return { newGrid, logs };
}
