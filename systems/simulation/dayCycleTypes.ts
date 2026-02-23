
import { CellData, ResourceState, EnvironmentState, WeatherType, SeasonType, WorkerData, EffectEvent, SeasonalStats } from '../../types';
import { StructuredLog } from '../workers/workerSimulation';

/**
 * 科技加成状态
 */
export interface TechBonusState {
    global?: Record<string, number>;
    categories?: Record<string, Record<string, number>>;
}

/**
 * 每日循环模拟上下文
 * 用于封装每日循环过程中需要共享的状态
 */
export interface SimulationContext {
    grid: CellData[][];
    resources: ResourceState;
    workers: WorkerData[];
    environment: EnvironmentState | undefined;
    zones: any[] | undefined;
    playerId: string;
    isHost: boolean;
    tickId: number;
    
    // 共享的计算结果
    baseAmbientTemp: number;
    currentWeather: WeatherType;
    currentSeason: SeasonType;
    
    // 科技加成
    techBonuses?: TechBonusState;
    
    // 累积的输出
    logs: StructuredLog[];
    effects: EffectEvent[];
    stats: Partial<SeasonalStats>;
}

/**
 * 每日循环结果
 */
export interface DayCycleResult {
    newGrid: CellData[][];
    newResources: ResourceState;
    income: number;
    structuredLogs: StructuredLog[];
    updatedWorkers: WorkerData[];
    effects: EffectEvent[];
    statsUpdate: Partial<SeasonalStats>;
}
