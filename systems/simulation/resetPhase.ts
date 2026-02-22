
import { CellData } from '../../types';
import { SimulationContext } from './dayCycleTypes';

/**
 * 处理每日重置阶段
 * 重置所有单元格的灌溉状态和减少肥料持续时间
 * 这个阶段必须在所有生长阶段之后执行
 */
export function processDailyReset(ctx: SimulationContext): void {
    ctx.grid = ctx.grid.map(row => row.map(cell => {
        const newCell = { ...cell };

        // 重置灌溉状态
        if (!newCell.lastWaterResetTick || newCell.lastWaterResetTick !== ctx.tickId) {
            newCell.isWatered = false;
            newCell.lastWaterResetTick = ctx.tickId;
        }

        // 减少肥料持续时间
        if ((newCell.fertilizerTurns || 0) > 0) {
            newCell.fertilizerTurns = (newCell.fertilizerTurns || 0) - 1;
        }

        return newCell;
    }));
}
