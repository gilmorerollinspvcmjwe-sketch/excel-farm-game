
import { CellData, ResourceState, EnvironmentState, WeatherType, SeasonType, CellType, BuildingCategory, WorkerData, EffectEvent, SeasonalStats, GamePhase, AIProvider, MapOverlay, ToolType } from '../../types';
import { TERRAINS } from '../../data/gameData';
import * as WorkerSystem from '../workerSystem';
import * as EnvironmentSystem from '../environmentSystem';
import { calculateTemperature } from '../environmentSystem';
import * as FishingSystem from '../fishingSystem';
import * as AquacultureSystem from '../aquacultureSystem';
import { StructuredLog } from '../workers/workerSimulation';
import { calculateLogistics } from '../logisticsSystem';
import { SimulationContext, DayCycleResult } from './dayCycleTypes';
import { processWeatherEffects } from './weatherPhase';
import { processSalaryDeduction } from './salaryPhase';
import { processBuildingUpdates } from './buildingPhase';
import { processCropGrowth } from './cropPhase';
import { processAnimalFarming } from './animalPhase';
import { processLogisticsTransport } from './logisticsPhase';
import { processProcessingPhase } from './processingPhase';
import { processTemperaturePhase } from './temperaturePhase';
import { processDailyReset } from './resetPhase';
import { processCellUpdates } from './cellUpdatePhase';

/**
 * 初始化模拟上下文
 */
function initializeContext(
    grid: CellData[][],
    currentResources: ResourceState,
    environment: EnvironmentState | undefined,
    zones: any[] | undefined,
    workers: WorkerData[],
    playerId: string,
    isHost: boolean,
    techBonuses?: { global?: Record<string, number>; categories?: Record<string, Record<string, number>> }
): SimulationContext {
    const tickId = Date.now();
    const currentWeather = environment ? environment.currentWeather : WeatherType.SUNNY;
    const currentSeason = environment ? environment.currentSeason : SeasonType.SPRING;
    const baseAmbientTemp = environment ? calculateTemperature(currentSeason, currentWeather, environment.weatherTempModifier) : 20;

    // 执行物流计算
    const logisticsState = calculateLogistics({
        grid,
        workers,
        playerId,
        resources: currentResources,
        selectedCells: [], selectedTool: ToolType.CURSOR, selectedSeed: null, selectedBuilding: null, movingSourceId: null, mapConfig: {} as any, hasBase: true, day: 0, tickCount: 0, logs: [], resourceHistory: [], gamePhase: GamePhase.PLAYING, userEmail: null, unlockedTechs: [], candidates: [], lastTavernRefreshDay: 0, tavernManualRefreshCount: 0, interviewTarget: null, targetAssignmentCellId: null, quests: [], completedQuestIds: [], activeExpeditions: [], social: {} as any, merchant: null, cheatMode: {} as any, network: {} as any, activeMods: [], environment: environment || {} as any, clipboard: null, zones: [], activeEffects: [], hotbar: [], aiProvider: AIProvider.DEEPSEEK, overlayMode: MapOverlay.NONE, showReport: false, seasonalStartGold: 0, currentSeasonStats: {} as any, statsHistory: [], tutorial: {} as any,
        visitors: [], visitorEconomy: { totalRevenue: 0, totalExpenses: 0, totalProfit: 0, taxCollected: 0, revenueByCategory: {}, totalVisitors: 0, visitorsByRarity: { R: 0, SR: 0, SSR: 0, UR: 0 }, averageSpending: 0, averageSatisfaction: 0 }, visitorQuests: [], recruitCandidates: [], visitorRequests: [], visitorStatistics: { today: { visitorCount: 0, totalRevenue: 0, averageSatisfaction: 0, occupancyRate: 0, trend: 'STABLE' }, thisWeek: { visitorCount: 0, totalRevenue: 0, averageSatisfaction: 0, occupancyRate: 0, trend: 'STABLE' }, thisMonth: { visitorCount: 0, totalRevenue: 0, averageSatisfaction: 0, occupancyRate: 0, trend: 'STABLE' } }
    });

    return {
        grid: logisticsState.grid,
        resources: { ...currentResources, stamina: currentResources.maxStamina },
        workers: [...workers],
        environment,
        zones,
        playerId,
        isHost,
        tickId,
        baseAmbientTemp,
        currentWeather,
        currentSeason,
        techBonuses,
        logs: [],
        effects: [],
        stats: {
            buildingsConstructed: 0, tier1Crops: 0, tier2Crops: 0, tier3Crops: 0, itemProduction: {}
        }
    };
}

/**
 * 处理工人自动化阶段
 */
function processWorkerAutomationPhase(ctx: SimulationContext): void {
    const automationResult = WorkerSystem.runWorkerAutomation(ctx.grid, ctx.resources, ctx.workers, ctx.environment);
    ctx.grid = automationResult.newGrid;
    ctx.resources = automationResult.newResources;
    ctx.workers = automationResult.newWorkers;

    automationResult.logs.forEach(msg => ctx.logs.push({ message: msg, severity: 'normal' }));
    if (automationResult.effects.length > 0) ctx.effects.push(...automationResult.effects);

    if (automationResult.statsUpdate) {
        Object.entries(automationResult.statsUpdate).forEach(([key, val]) => {
            if (key === 'itemProduction') {
                const incoming = val as Record<string, number>;
                const current = ctx.stats.itemProduction || {};
                Object.entries(incoming).forEach(([itemId, count]) => {
                    current[itemId] = (current[itemId] || 0) + count;
                });
                ctx.stats.itemProduction = current;
            } else {
                // @ts-ignore
                ctx.stats[key] = (ctx.stats[key] || 0) + (val as number);
            }
        });
    }
}

/**
 * 处理捕鱼更新阶段
 */
function processFishingUpdate(ctx: SimulationContext): void {
    const fishingResult = FishingSystem.updateFishingCells(ctx.grid, ctx.currentWeather, ctx.currentSeason, ctx.environment?.weatherTempModifier);
    ctx.grid = fishingResult.newGrid;
    fishingResult.logs.forEach(msg => ctx.logs.push({ message: msg, severity: 'normal' }));
}

/**
 * 处理水产养殖更新阶段
 */
function processAquacultureUpdate(ctx: SimulationContext): void {
    const aquacultureResult = AquacultureSystem.processAquacultureDaily(ctx.grid, ctx.resources);
    ctx.grid = aquacultureResult.newGrid;

    if (aquacultureResult.feedToDeduct > 0) {
        ctx.resources.inventory['FISH_FEED' as any] = (ctx.resources.inventory['FISH_FEED' as any] || 0) - aquacultureResult.feedToDeduct;
        ctx.logs.push({ message: `消耗了 ${aquacultureResult.feedToDeduct} 份鱼饲料。`, severity: 'normal' });
    }
    aquacultureResult.logs.forEach(msg => ctx.logs.push({ message: msg, severity: 'normal' }));
}

/**
 * 处理工人消费阶段
 */
function processWorkerConsumptionPhase(ctx: SimulationContext): void {
    const currentDay = ctx.environment ? ctx.environment.seasonDay + (ctx.environment.currentSeason === SeasonType.SUMMER ? 10 : ctx.environment.currentSeason === SeasonType.AUTUMN ? 20 : ctx.environment.currentSeason === SeasonType.WINTER ? 30 : 0) : 0;
    const consumptionRes = WorkerSystem.processWorkerConsumption(ctx.resources, ctx.workers, currentDay, ctx.environment, ctx.grid);
    ctx.resources = consumptionRes.newResources;
    ctx.workers = consumptionRes.updatedWorkers;
    ctx.logs.push(...consumptionRes.structuredLogs);
}

/**
 * 处理灾害阶段
 */
function processDisasterPhase(ctx: SimulationContext): void {
    const disasterRes = EnvironmentSystem.applyDisasterEffects(ctx.grid);
    ctx.grid = disasterRes.newGrid;
    disasterRes.logs.forEach(msg => ctx.logs.push({ message: msg, severity: 'critical' }));
}

/**
 * 构建返回结果
 */
function buildResult(ctx: SimulationContext, originalResources: ResourceState, income: number): DayCycleResult {
    const goldDelta = ctx.resources.gold - originalResources.gold;
    if (goldDelta !== 0) {
        ctx.logs.push({ message: `日报: 资金变动 ${goldDelta >= 0 ? '+' : ''}${goldDelta}。`, severity: 'normal' });
    }

    return {
        newGrid: ctx.grid,
        newResources: ctx.resources,
        income,
        structuredLogs: ctx.logs,
        updatedWorkers: ctx.workers,
        effects: ctx.effects,
        statsUpdate: ctx.stats
    };
}

/**
 * 处理每日循环
 * 主协调函数，按顺序调用各个处理阶段
 */
export const processDayCycle = (
    grid: CellData[][],
    currentResources: ResourceState,
    environment: EnvironmentState | undefined,
    zones: any[] | undefined,
    workers: WorkerData[],
    playerId: string,
    isHost: boolean,
    techBonuses?: { global?: Record<string, number>; categories?: Record<string, Record<string, number>> }
): DayCycleResult => {
    const income = 0;

    // 1. 初始化上下文
    const ctx = initializeContext(grid, currentResources, environment, zones, workers, playerId, isHost, techBonuses);

    // 2. 按顺序执行各个阶段
    processWeatherEffects(ctx);           // 天气效果
    processSalaryDeduction(ctx);          // 薪水扣除
    processWorkerAutomationPhase(ctx);    // 工人自动化
    processFishingUpdate(ctx);            // 捕鱼更新
    processAquacultureUpdate(ctx);        // 水产养殖更新
    // 合并的单元格更新阶段（温度计算、建筑处理、加工处理、作物生长）
    // 在一个grid.map中完成，提高性能
    processCellUpdates(ctx);
    
    // 建筑处理 - 使用返回结果并统一处理workers更新
    const buildingResult = processBuildingUpdates(ctx);
    ctx.grid = buildingResult.newGrid;
    // 统一释放workers
    if (buildingResult.releasedWorkerIds.length > 0) {
        ctx.workers = ctx.workers.map(w => 
            buildingResult.releasedWorkerIds.includes(w.id) 
                ? { ...w, assignedCellId: null }
                : w
        );
    }
    
    processAnimalFarming(ctx);            // 动物养殖
    processDailyReset(ctx);               // 每日重置（灌溉状态、肥料等）
    processLogisticsTransport(ctx);       // 物流运输
    processWorkerConsumptionPhase(ctx);   // 工人消费
    processDisasterPhase(ctx);            // 灾害处理

    // 3. 返回结果
    return buildResult(ctx, currentResources, income);
};
