
import { CellData, CellType, ResourceState, SeasonalStats, WorkerData } from '../../types';
import { StructuredLog } from '../workers/workerSimulation';
import { BUILDINGS } from '../../data/gameData';
import * as FishingSystem from '../fishingSystem';
import { SimulationContext } from './dayCycleTypes';

/**
 * 建筑更新结果
 */
export interface BuildingUpdateResult {
    newGrid: CellData[][];
    releasedWorkerIds: string[];
}

/**
 * 处理建筑更新阶段
 * 包括建造完成、升级完成、拆除完成等
 * @returns 包含更新后的grid和需要释放的worker ID列表
 */
export function processBuildingUpdates(ctx: SimulationContext): BuildingUpdateResult {
    const { grid, workers, resources, stats, logs } = ctx;
    const demolishedMerges: CellData[] = [];
    const releasedWorkerIds: string[] = [];

    const newGrid = grid.map((row, r) => row.map((cell, c) => {
        if (cell.type !== CellType.CONSTRUCTION || !cell.constructionData) {
            return cell;
        }

        const data = cell.constructionData;
        if (data.currentProgress < data.totalDuration) {
            return cell; // 还没完成
        }

        // 根据模式处理
        switch (data.mode) {
            case 'DEMOLISH':
                return handleDemolish(cell, demolishedMerges, logs);
            case 'UPGRADE':
                return handleUpgrade(cell, resources, stats, logs);
            case 'BUILD':
            case 'RELOCATE':
                return handleBuildOrRelocate(cell, data, resources, stats, workers, logs, releasedWorkerIds);
            default:
                return cell;
        }
    }));

    // 处理拆除后的合并清理
    cleanupDemolishedMerges(newGrid, demolishedMerges);

    return { newGrid, releasedWorkerIds };
}

/**
 * 处理拆除逻辑
 */
function handleDemolish(cell: CellData, demolishedMerges: CellData[], logs: StructuredLog[]): CellData {
    const newCell = { ...cell };
    newCell.type = CellType.EMPTY;
    newCell.constructionData = undefined;
    newCell.workerId = null;
    newCell.workerIds = [];
    newCell.level = 1;
    newCell.item = undefined;
    newCell.processingData = undefined;
    newCell.animalState = undefined;
    newCell.outputSlots = undefined;

    if (newCell.mergeData && newCell.mergeData.isMaster) {
        demolishedMerges.push({ ...newCell });
        newCell.mergeData = undefined;
    }

    logs.push({ message: `拆除工程结束。地块已清空。`, severity: 'normal', cellId: newCell.id });
    return newCell;
}

/**
 * 处理升级逻辑
 */
function handleUpgrade(cell: CellData, resources: ResourceState, stats: Partial<SeasonalStats>, logs: StructuredLog[]): CellData {
    const newCell = { ...cell };
    const data = newCell.constructionData!;
    const targetType = data.targetBuildingType;
    const targetDef = BUILDINGS[targetType];

    newCell.type = targetType;
    newCell.level = (newCell.level || 1) + 1;
    newCell.constructionData = undefined;
    newCell.isPaused = false;

    logs.push({ message: `${targetDef?.name || '建筑'} 升级完成 (Lv.${newCell.level})！`, severity: 'success', cellId: newCell.id });

    if (targetDef?.popCapBonus) resources.maxPopulation += targetDef.popCapBonus;
    if (targetDef?.storageBonus) resources.storageCapacity += targetDef.storageBonus;
    if (targetDef?.type === CellType.BARN) newCell.troughCapacity = (newCell.troughCapacity || 20) + 20;

    return newCell;
}

/**
 * 处理建造或搬迁逻辑
 */
function handleBuildOrRelocate(
    cell: CellData,
    data: any,
    resources: ResourceState,
    stats: Partial<SeasonalStats>,
    workers: WorkerData[],
    logs: StructuredLog[],
    releasedWorkerIds: string[]
): CellData {
    const newCell = { ...cell };
    const targetType = data.targetBuildingType;
    const targetDef = BUILDINGS[targetType];

    newCell.type = targetType;
    newCell.constructionData = undefined;

    if (data.mode === 'BUILD') {
        stats.buildingsConstructed = (stats.buildingsConstructed || 0) + 1;
    }

    logs.push({ message: `${targetDef.name} ${data.mode === 'RELOCATE' ? '搬迁' : '建造'}完成！`, severity: 'success', cellId: newCell.id });

    if (targetDef.storageBonus) resources.storageCapacity += targetDef.storageBonus;
    if (targetDef.popCapBonus) resources.maxPopulation += targetDef.popCapBonus;

    if (targetDef.type === CellType.FISHING_HUT && !newCell.fishingData) {
        newCell.fishingData = FishingSystem.initializeFishingHut();
    }

    // 如果建筑不需要工人，收集需要释放的worker ID
    if (targetDef.workerCapacity === 0) {
        const assignedWorkers = workers.filter(w => w.assignedCellId === newCell.id);
        assignedWorkers.forEach(w => {
            releasedWorkerIds.push(w.id);
        });
        newCell.workerId = null;
        newCell.workerIds = [];
    }

    return newCell;
}

/**
 * 清理拆除后的合并建筑
 */
function cleanupDemolishedMerges(grid: CellData[][], demolishedMerges: CellData[]): void {
    demolishedMerges.forEach(m => {
        if (!m.mergeData) return;
        const { width, height } = m.mergeData;

        for (let dy = 0; dy < height; dy++) {
            for (let dx = 0; dx < width; dx++) {
                if (dx === 0 && dy === 0) continue;
                const ty = m.y + dy;
                const tx = m.x + dx;
                if (grid[ty] && grid[ty][tx]) {
                    grid[ty][tx] = {
                        ...grid[ty][tx],
                        type: CellType.EMPTY,
                        mergeData: undefined,
                        workerId: null,
                        workerIds: [],
                        residentIds: [],
                        item: undefined,
                        outputSlots: undefined
                    };
                }
            }
        }
    });
}
