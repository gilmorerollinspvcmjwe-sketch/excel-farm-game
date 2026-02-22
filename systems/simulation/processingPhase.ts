
import { CellData, CellType, ItemType } from '../../types';
import { BUILDINGS } from '../../data/gameData';
import { ITEMS } from '../../data/items';
import { calculateCombatStats } from '../rpg/rpgSystem';
import { SimulationContext } from './dayCycleTypes';

// Helper to push items to output slots (Max 10)
const pushToOutputSlots = (cell: CellData, item: ItemType, count: number) => {
    if (!cell.outputSlots) cell.outputSlots = [];

    // Try stack with existing slot of same item
    const existing = cell.outputSlots.find(s => s.item === item);
    if (existing) {
        existing.count += count;
    } else {
        // Create new slot if space available
        if (cell.outputSlots.length < 10) {
            cell.outputSlots.push({ item, count });
        }
    }
    cell.productReady = true;
};

/**
 * 处理加工/制作阶段
 * 处理建筑中的制作进度，根据工人属性计算速度
 */
export function processProcessingPhase(ctx: SimulationContext): void {
    const { grid, workers, playerId, isHost, logs } = ctx;

    ctx.grid = grid.map(row => row.map(cell => {
        const isMine = cell.ownerId === playerId;
        const isUnowned = cell.ownerId === null;

        if (!isMine && !(isHost && isUnowned)) return cell;
        if (cell.mergeData && !cell.mergeData.isMaster) return cell;

        let newCell = { ...cell };
        const bDef = BUILDINGS[newCell.type];

        // 计算物流效率
        let logisticsEff = 1.0;
        if (bDef && (bDef.category === 'FOOD' || bDef.category === 'INDUSTRY' || bDef.category === 'RESOURCE')) {
            if (newCell.logistics?.hubId) {
                logisticsEff = newCell.logistics.efficiency;
            } else if (newCell.type !== CellType.CAMP) {
                logisticsEff = 0.2;
            }
        }

        // 处理制作
        if (newCell.processingData && newCell.processingData.isWorking) {
            // 检查输出槽位是否已满
            if ((newCell.outputSlots?.length || 0) >= 10) return newCell;

            const proc = newCell.processingData;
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

            if (bDef.workerCapacity === 0) totalSpeed += 10;
            if (assignedWorkers.length > 1) totalSpeed = Math.floor(totalSpeed * 1.1);
            if (newCell.level > 1) totalSpeed += (newCell.level - 1) * 10;

            totalSpeed *= logisticsEff;
            proc.currentProgress += totalSpeed;

            if (proc.currentProgress >= proc.maxProgress) {
                newCell.processingData = { ...proc, isWorking: false };

                // 添加到输出槽位
                pushToOutputSlots(newCell, proc.outputItem, 1);

                const itemDef = ITEMS[proc.outputItem];
                const outputName = itemDef ? itemDef.name : (proc.recipeId === 'SLAUGHTER' ? '屠宰产物' : "产物");
                logs.push({
                    message: `${bDef.name} 完成了: ${outputName} (物流效率: ${(logisticsEff * 100).toFixed(0)}%)`,
                    severity: 'success',
                    cellId: newCell.id
                });
            }
        }

        return newCell;
    }));
}
