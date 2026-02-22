
import { CellData, CellType } from '../../types';
import { TERRAINS } from '../../data/gameData';
import { SimulationContext } from './dayCycleTypes';

const INDOOR_TYPES = [
    CellType.HOUSE, CellType.BARN, CellType.WORKSHOP, CellType.KITCHEN,
    CellType.TAVERN, CellType.CLINIC, CellType.SMITHY, CellType.TAILOR,
    CellType.CAMP, CellType.LUMBER_YARD
];

/**
 * 处理温度计算阶段
 * 为每个单元格计算局部温度，考虑地形和室内加热
 */
export function processTemperaturePhase(ctx: SimulationContext): void {
    const { baseAmbientTemp } = ctx;

    ctx.grid = ctx.grid.map(row => row.map(cell => {
        const newCell = { ...cell };

        // 地形温度修正
        const terrainMod = TERRAINS[newCell.terrain]?.baseTemperature || 0;
        let localTemp = baseAmbientTemp + terrainMod;

        // 室内温度加成
        const isIndoor = INDOOR_TYPES.includes(newCell.type as any);
        if (isIndoor) {
            localTemp += 5;

            // 燃料加热
            if (localTemp < 10 && (newCell.fuelAmount || 0) > 0) {
                newCell.fuelAmount = Math.max(0, (newCell.fuelAmount || 0) - 1);
                localTemp += 15;
            }
        }

        newCell.temperature = localTemp;
        return newCell;
    }));
}
