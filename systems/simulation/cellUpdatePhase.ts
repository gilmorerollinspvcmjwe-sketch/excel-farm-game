
import { CellData, CellType, BuildingCategory, ZonePolicy, ItemType } from '../../types';
import { ITEMS } from '../../data/items';
import { BUILDINGS, TERRAINS } from '../../data/gameData';
import { StructuredLog } from '../workers/workerSimulation';
import { SimulationContext } from './dayCycleTypes';
import { calculateCombatStats } from '../rpg/rpgSystem';

const INDOOR_TYPES = [
    CellType.HOUSE, CellType.BARN, CellType.WORKSHOP, CellType.KITCHEN,
    CellType.TAVERN, CellType.CLINIC, CellType.SMITHY, CellType.TAILOR,
    CellType.CAMP, CellType.LUMBER_YARD
];

// Helper to push items to output slots (Max 10)
const pushToOutputSlots = (cell: CellData, item: ItemType, count: number) => {
    if (!cell.outputSlots) cell.outputSlots = [];

    const existing = cell.outputSlots.find(s => s.item === item);
    if (existing) {
        existing.count += count;
    } else {
        if (cell.outputSlots.length < 10) {
            cell.outputSlots.push({ item, count });
        }
    }
    cell.productReady = true;
};

/**
 * 处理所有单元格更新
 * 合并温度计算、建筑处理、加工处理、作物生长、动物养殖
 * 在一个grid.map中完成，提高性能
 */
export function processCellUpdates(ctx: SimulationContext): void {
    const { grid, workers, playerId, isHost, zones, logs, stats } = ctx;

    ctx.grid = grid.map((row, r) => row.map((cell, c) => {
        const isMine = cell.ownerId === playerId;
        const isUnowned = cell.ownerId === null;

        if (!isMine && !(isHost && isUnowned)) return cell;
        if (cell.mergeData && !cell.mergeData.isMaster) return cell;

        let newCell = { ...cell };

        // 1. 计算局部温度
        const localTemp = calculateLocalTemperature(newCell, ctx.baseAmbientTemp);
        newCell.temperature = localTemp;

        // 2. 处理建筑（建造/升级/拆除）
        if (newCell.type === CellType.CONSTRUCTION && newCell.constructionData) {
            const buildingResult = processBuildingCell(newCell, ctx);
            if (buildingResult) {
                return buildingResult.cell;
            }
        }

        // 3. 计算物流效率
        const bDef = BUILDINGS[newCell.type];
        let logisticsEff = 1.0;
        if (bDef && (bDef.category === 'FOOD' || bDef.category === 'INDUSTRY' || bDef.category === 'RESOURCE')) {
            if (newCell.logistics?.hubId) {
                logisticsEff = newCell.logistics.efficiency;
            } else if (newCell.type !== CellType.CAMP) {
                logisticsEff = 0.2;
            }
        }

        // 4. 处理加工/制作
        if (newCell.processingData?.isWorking) {
            newCell = processProcessingCell(newCell, workers, logisticsEff, logs, ctx.tickId);
        }

        // 5. 处理作物生长
        if (newCell.type === CellType.FARM && newCell.item && !ITEMS[newCell.item].isAnimal) {
            newCell = processCropCell(newCell, zones, localTemp, logisticsEff, logs);
        }

        return newCell;
    }));
}

/**
 * 计算局部温度
 */
function calculateLocalTemperature(cell: CellData, baseAmbientTemp: number): number {
    const terrainMod = TERRAINS[cell.terrain]?.baseTemperature || 0;
    let localTemp = baseAmbientTemp + terrainMod;

    const isIndoor = INDOOR_TYPES.includes(cell.type as any);
    if (isIndoor) {
        localTemp += 5;

        if (localTemp < 10 && (cell.fuelAmount || 0) > 0) {
            cell.fuelAmount = Math.max(0, (cell.fuelAmount || 0) - 1);
            localTemp += 15;
        }
    }

    return localTemp;
}

/**
 * 处理建筑单元格
 * @returns 如果建筑处理完成，返回更新后的单元格；否则返回null继续其他处理
 */
function processBuildingCell(cell: CellData, ctx: SimulationContext): { cell: CellData } | null {
    const data = cell.constructionData!;
    
    if (data.currentProgress < data.totalDuration) {
        return null; // 还没完成，继续其他处理
    }

    const newCell = { ...cell };

    switch (data.mode) {
        case 'DEMOLISH':
            return { cell: handleDemolish(newCell, ctx.logs) };
        case 'UPGRADE':
            return { cell: handleUpgrade(newCell, ctx.resources, ctx.stats, ctx.logs) };
        case 'BUILD':
        case 'RELOCATE':
            return { cell: handleBuildOrRelocate(newCell, data, ctx.resources, ctx.stats, ctx.logs) };
        default:
            return null;
    }
}

/**
 * 处理拆除逻辑
 */
function handleDemolish(cell: CellData, logs: StructuredLog[]): CellData {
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
    newCell.mergeData = undefined;

    logs.push({ message: `拆除工程结束。地块已清空。`, severity: 'normal', cellId: newCell.id });
    return newCell;
}

/**
 * 处理升级逻辑
 */
function handleUpgrade(cell: CellData, resources: any, stats: any, logs: StructuredLog[]): CellData {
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
    resources: any,
    stats: any,
    logs: StructuredLog[]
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

    return newCell;
}

/**
 * 处理加工单元格
 */
function processProcessingCell(
    cell: CellData,
    workers: any[],
    logisticsEff: number,
    logs: StructuredLog[],
    tickId: number
): CellData {
    const newCell = { ...cell };

    // 检查输出槽位是否已满
    if ((newCell.outputSlots?.length || 0) >= 10) return newCell;

    const proc = newCell.processingData!;
    const assignedWorkers = workers.filter(w => w.assignedCellId === newCell.id);

    let totalSpeed = 0;
    assignedWorkers.forEach(worker => {
        if (worker.status !== 'HOSPITALIZED' && worker.status !== 'UNPAID') {
            let workerSpeed = 20;
            if (worker.rpg) {
                const stats = calculateCombatStats(worker.rpg);
                const isPrecision = newCell.type === CellType.KITCHEN;
                const attrVal = isPrecision ? stats.attributes.dex : stats.attributes.str;
                workerSpeed += (attrVal * 2);
            }
            totalSpeed += workerSpeed;
        }
    });

    const bDef = BUILDINGS[newCell.type];
    if (bDef?.workerCapacity === 0) totalSpeed += 10;
    if (assignedWorkers.length > 1) totalSpeed = Math.floor(totalSpeed * 1.1);
    if (newCell.level > 1) totalSpeed += (newCell.level - 1) * 10;

    totalSpeed *= logisticsEff;
    proc.currentProgress += totalSpeed;

    if (proc.currentProgress >= proc.maxProgress) {
        newCell.processingData = { ...proc, isWorking: false };
        pushToOutputSlots(newCell, proc.outputItem, 1);

        const itemDef = ITEMS[proc.outputItem];
        const outputName = itemDef ? itemDef.name : (proc.recipeId === 'SLAUGHTER' ? '屠宰产物' : "产物");
        logs.push({
            message: `${bDef?.name} 完成了: ${outputName} (物流效率: ${(logisticsEff * 100).toFixed(0)}%)`,
            severity: 'success',
            cellId: newCell.id
        });
    }

    return newCell;
}

/**
 * 处理作物单元格
 */
function processCropCell(
    cell: CellData,
    zones: any[] | undefined,
    localTemp: number,
    logisticsEff: number,
    logs: StructuredLog[]
): CellData {
    const newCell = { ...cell };

    if (!newCell.isWatered || newCell.readyToHarvest) {
        return newCell;
    }

    const itemDef = ITEMS[newCell.item!];

    // 计算速度倍数（包含物流效率）
    let speedMultiplier = 1.0 * logisticsEff;

    // 添加区域政策加成
    if (newCell.zoneId && zones) {
        const zone = zones.find((z: any) => z.id === newCell.zoneId);
        const bDef = BUILDINGS[newCell.type];
        if (zone && zone.policy === ZonePolicy.AGRICULTURE_SUPPORT && bDef && bDef.category === BuildingCategory.FOOD) {
            speedMultiplier += 0.2;
        }
    }

    // 计算温度影响
    const tempMult = calculateTemperatureMultiplier(itemDef, localTemp, newCell);

    // 计算基础生长速度
    const baseGrowth = newCell.fertility + ((newCell.fertilizerTurns || 0) > 0 ? 0.8 : 0);
    const finalSpeed = Math.max(0, baseGrowth * speedMultiplier * tempMult);

    // 更新生长进度
    newCell.growth = Math.min(100, newCell.growth + (100 / (itemDef.daysToGrow || 1)) * finalSpeed);

    // 检查是否成熟
    if (newCell.growth >= 100 && !cell.readyToHarvest) {
        newCell.readyToHarvest = true;
        logs.push({
            message: `${itemDef.name} (位于 ${newCell.id}) 已成熟。`,
            severity: 'success',
            cellId: newCell.id
        });
    }

    // 检查是否枯萎
    if ((newCell.witheringCount || 0) >= 3) {
        logs.push({
            message: `${itemDef.name} 因温度不适而枯萎了。`,
            severity: 'warning',
            cellId: newCell.id
        });
    }

    return newCell;
}

/**
 * 计算温度对生长的影响
 */
function calculateTemperatureMultiplier(itemDef: any, localTemp: number, cell: CellData): number {
    if (!itemDef.tempConfig) {
        return 1.0;
    }

    const { optimal, tolerance } = itemDef.tempConfig;

    if (localTemp >= optimal[0] && localTemp <= optimal[1]) {
        return 1.0;
    } else if (localTemp >= tolerance[0] && localTemp <= tolerance[1]) {
        return 0.5;
    } else {
        cell.witheringCount = (cell.witheringCount || 0) + 1;
        return 0.0;
    }
}
