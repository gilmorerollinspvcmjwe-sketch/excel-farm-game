
import { CellData, CellType, ResourceState } from '../../types';
import { StructuredLog } from '../workers/workerSimulation';
import { ITEMS } from '../../data/items';
import { addToInventory } from '../actions/utils';
import { SimulationContext } from './dayCycleTypes';

/**
 * 处理物流运输阶段
 * 将建筑产出运输到仓库，处理物流效率和损耗
 */
export function processLogisticsTransport(ctx: SimulationContext): void {
    const { grid, resources, logs } = ctx;

    ctx.grid = grid.map(row => row.map(cell => {
        if (!cell.outputSlots || cell.outputSlots.length === 0) {
            return cell;
        }

        const newCell = { ...cell, outputSlots: [...cell.outputSlots] };

        if (newCell.logistics?.hubId) {
            processConnectedTransport(newCell, resources, logs);
        } else if (cell.type !== CellType.CAMP) {
            processDisconnectedDecay(newCell, logs);
        }

        return newCell;
    }));
}

/**
 * 处理连接到物流中心的运输
 */
function processConnectedTransport(cell: CellData, resources: ResourceState, logs: StructuredLog[]): void {
    const efficiency = cell.logistics!.efficiency;
    const space = resources.storageCapacity - resources.storageUsed;

    for (let i = 0; i < cell.outputSlots!.length; i++) {
        const slot = cell.outputSlots![i];
        if (slot.count <= 0) continue;

        const transportableByHub = Math.ceil(slot.count * efficiency);
        const finalTransport = Math.min(transportableByHub, space);

        if (finalTransport > 0) {
            const res = addToInventory(resources, slot.item, finalTransport);
            if (res.success) {
                Object.assign(resources, res.newResources);
                slot.count -= finalTransport;
            }
        }

        // 效率损失逻辑
        if (efficiency < 1.0 && slot.count > 0) {
            const stuck = slot.count - transportableByHub;
            if (stuck > 0 && Math.random() < 0.5) {
                const loss = Math.ceil(stuck * 0.5);
                slot.count = Math.max(0, slot.count - loss);
                logs.push({
                    message: `物流拥堵导致 ${loss} ${ITEMS[slot.item].name} 损耗。`,
                    severity: 'warning',
                    cellId: cell.id
                });
            }
        }
    }

    // 清理空槽位
    cell.outputSlots = cell.outputSlots!.filter(s => s.count > 0);

    if (cell.outputSlots.length === 0) {
        cell.productReady = false;
    }
}

/**
 * 处理未连接到物流中心的腐烂
 */
function processDisconnectedDecay(cell: CellData, logs: StructuredLog[]): void {
    if (Math.random() < 0.1 && cell.outputSlots!.length > 0) {
        cell.outputSlots![0].count = Math.max(0, cell.outputSlots![0].count - 1);
        logs.push({ message: `因物流中断，部分产物腐烂了。`, severity: 'warning', cellId: cell.id });
        cell.outputSlots = cell.outputSlots!.filter(s => s.count > 0);
    }
}
