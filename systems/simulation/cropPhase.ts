
import { CellData, CellType, BuildingCategory, ZonePolicy } from '../../types';
import { ITEMS } from '../../data/items';
import { BUILDINGS } from '../../data/gameData';
import { StructuredLog } from '../workers/workerSimulation';
import { SimulationContext } from './dayCycleTypes';
import { getGlobalBonus } from '../techEffects';

/**
 * 处理作物生长阶段
 * 包括温度影响、肥料效果、区域政策加成、物流效率等
 */
export function processCropGrowth(ctx: SimulationContext): void {
    const { grid, zones, logs, techBonuses } = ctx;

    // 获取科技加成 - 作物生长速度
    const growthSpeedBonus = techBonuses?.global?.cropGrowthSpeed || 0;

    ctx.grid = grid.map(row => row.map(cell => {
        if (cell.type !== CellType.FARM || !cell.item) {
            return cell;
        }

        const itemDef = ITEMS[cell.item];
        if (itemDef.isAnimal) {
            return cell; // 动物在动物养殖阶段处理
        }

        // 计算物流效率
        let logisticsEff = 1.0;
        const bDef = BUILDINGS[cell.type];
        if (bDef && (bDef.category === 'FOOD' || bDef.category === 'INDUSTRY' || bDef.category === 'RESOURCE')) {
            if (cell.logistics?.hubId) {
                logisticsEff = cell.logistics.efficiency;
            } else {
                logisticsEff = 0.2;
            }
        }

        // 使用局部温度（已在 temperaturePhase 中计算）
        const localTemp = cell.temperature ?? ctx.baseAmbientTemp;

        return processCropCell(cell, itemDef, zones, localTemp, logisticsEff, logs, growthSpeedBonus);
    }));
}

/**
 * 处理单个作物的生长
 */
function processCropCell(
    cell: CellData,
    itemDef: any,
    zones: any[] | undefined,
    localTemp: number,
    logisticsEff: number,
    logs: StructuredLog[],
    growthSpeedBonus: number = 0
): CellData {
    const newCell = { ...cell };

    if (!newCell.isWatered || newCell.readyToHarvest) {
        return newCell;
    }

    // 计算速度倍数（包含物流效率和科技加成）
    let speedMultiplier = 1.0 * logisticsEff + growthSpeedBonus;

    // 添加区域政策加成
    if (newCell.zoneId && zones) {
        const zone = zones.find((z: any) => z.id === newCell.zoneId);
        const bDef = BUILDINGS[newCell.type];
        if (zone && zone.policy === ZonePolicy.AGRICULTURE_SUPPORT && bDef && bDef.category === BuildingCategory.FOOD) {
            speedMultiplier += 0.2;
        }
    }

    // 计算温度影响（使用局部温度）
    const tempMult = calculateTemperatureMultiplier(itemDef, localTemp, newCell);

    // 计算基础生长速度
    const baseGrowth = newCell.fertility + ((newCell.fertilizerTurns || 0) > 0 ? 0.8 : 0);
    const finalSpeed = Math.max(0, baseGrowth * speedMultiplier * tempMult);

    // 更新生长进度
    newCell.growth = Math.min(100, newCell.growth + (100 / (itemDef.daysToGrow || 1)) * finalSpeed);

    // 检查是否成熟
    if (newCell.growth >= 100 && !cell.readyToHarvest) {
        newCell.readyToHarvest = true;
        // 添加成熟日志
        logs.push({
            message: `${itemDef.name} (位于 ${newCell.id}) 已成熟。`,
            severity: 'success',
            cellId: newCell.id
        });
    }

    // 检查是否枯萎（枯萎计数 >= 3）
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
        // 温度不适，作物开始枯萎
        cell.witheringCount = (cell.witheringCount || 0) + 1;
        return 0.0;
    }
}
