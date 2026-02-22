/**
 * 消费建筑物资供应系统
 * 
 * 复用说明：
 * - 复用 systems/logisticsSystem.ts 的 calculateLogistics() 函数
 * - 复用 systems/actions/utils.ts 的 addToInventory() / removeFromInventory() 函数
 * 
 * [暂存说明]
 * 自动补货机制已简化，未来可扩展完整供应链
 */

import { GameState } from '../../type/state';
import { CellData } from '../../type/buildings';
import { ItemType } from '../../type/enums';
import { ConsumerBuildingType } from '../../type/visitor';
import { calculateLogistics } from '../logisticsSystem';
import { addToInventory } from '../actions/utils';
import { getConsumerBuildingDef, getBuildingProducts } from '../../data/consumerBuildings';
import { createLogEntry } from './utils';

/**
 * 建筑库存接口
 */
export interface BuildingInventory {
    itemType: ItemType;
    current: number;
    max: number;
}

/**
 * 处理消费建筑每日供货
 * @param state 游戏状态
 * @returns 更新后的游戏状态
 */
export function processConsumerSupplyDaily(state: GameState): GameState {
    // 1. 复用物流系统计算物流效率
    const stateWithLogistics = calculateLogistics(state);
    
    // 2. 遍历所有消费建筑
    let newGrid = [...stateWithLogistics.grid];
    const logs: string[] = [];
    
    for (let y = 0; y < newGrid.length; y++) {
        for (let x = 0; x < newGrid[y].length; x++) {
            const cell = newGrid[y][x];
            if (cell && isConsumerBuilding(cell.type)) {
                const result = supplyBuilding(cell, stateWithLogistics);
                newGrid[y][x] = result.cell;
                if (result.log) {
                    logs.push(result.log);
                }
            }
        }
    }
    
    // 3. 记录日志
    const newLogs = [...stateWithLogistics.logs];
    logs.forEach(message => {
        newLogs.push(createLogEntry(message, 'normal'));
    });
    
    return {
        ...stateWithLogistics,
        grid: newGrid,
        logs: newLogs
    };
}

/**
 * 为单个建筑供货
 * @param cell 建筑单元格
 * @param state 游戏状态
 * @returns 更新后的建筑和日志
 */
function supplyBuilding(cell: CellData, state: GameState): { cell: CellData; log?: string } {
    const def = getConsumerBuildingDef(cell.type as ConsumerBuildingType);
    if (!def) return { cell };
    
    // 获取物流效率
    const logisticsEfficiency = cell.logistics?.efficiency || 0;
    
    // 初始化建筑库存（如果不存在）
    if (!cell.visitorInventory) {
        cell.visitorInventory = {};
    }
    
    const inventory = cell.visitorInventory as Record<ItemType, number>;
    const products = getBuildingProducts(cell.type as ConsumerBuildingType);
    
    let supplied = false;
    
    // 为每种商品补充库存
    for (const product of products) {
        const currentStock = inventory[product.itemType] || 0;
        const maxStock = product.stock;
        
        // 如果库存低于阈值，补充货物
        if (currentStock < maxStock * 0.3) {
            // 根据物流效率计算补货量
            const supplyAmount = Math.floor(
                (maxStock - currentStock) * (0.5 + logisticsEfficiency * 0.5)
            );
            
            if (supplyAmount > 0) {
                inventory[product.itemType] = currentStock + supplyAmount;
                supplied = true;
            }
        }
    }
    
    if (supplied) {
        return {
            cell: {
                ...cell,
                visitorInventory: inventory
            },
            log: `${def.name} 已补充库存 (物流效率: ${Math.floor(logisticsEfficiency * 100)}%)`
        };
    }
    
    return { cell: { ...cell, visitorInventory: inventory } };
}

/**
 * 从建筑库存中消费物品
 * @param cell 建筑单元格
 * @param itemType 物品类型
 * @param amount 数量
 * @returns 是否成功和消费后的建筑
 */
export function consumeFromBuilding(
    cell: CellData,
    itemType: ItemType,
    amount: number
): { success: boolean; cell: CellData } {
    if (!cell.visitorInventory) {
        return { success: false, cell };
    }
    
    const inventory = cell.visitorInventory as Record<ItemType, number>;
    const currentStock = inventory[itemType] || 0;
    
    if (currentStock < amount) {
        return { success: false, cell };
    }
    
    inventory[itemType] = currentStock - amount;
    
    return {
        success: true,
        cell: {
            ...cell,
            visitorInventory: inventory
        }
    };
}

/**
 * 获取建筑库存状态
 * @param cell 建筑单元格
 * @returns 库存状态
 */
export function getBuildingInventoryStatus(cell: CellData): Array<{
    itemType: ItemType;
    current: number;
    max: number;
    status: 'SURPLUS' | 'NORMAL' | 'SHORTAGE' | 'CRITICAL';
}> {
    if (!cell.visitorInventory) {
        return [];
    }
    
    const inventory = cell.visitorInventory as Record<ItemType, number>;
    const products = getBuildingProducts(cell.type as ConsumerBuildingType);
    
    return products.map(product => {
        const current = inventory[product.itemType] || 0;
        const max = product.stock;
        const ratio = current / max;
        
        let status: 'SURPLUS' | 'NORMAL' | 'SHORTAGE' | 'CRITICAL';
        if (ratio > 0.95) status = 'SURPLUS';
        else if (ratio > 0.3) status = 'NORMAL';
        else if (ratio > 0.1) status = 'SHORTAGE';
        else status = 'CRITICAL';
        
        return {
            itemType: product.itemType,
            current,
            max,
            status
        };
    });
}

/**
 * 检查是否为消费建筑
 * @param type 建筑类型
 * @returns 是否为消费建筑
 */
function isConsumerBuilding(type: string): boolean {
    const consumerTypes = [
        'HOTEL_1', 'HOTEL_2', 'HOTEL_3',
        'RESTAURANT', 'SNACK_STAND', 'TAVERN',
        'EQUIPMENT_SHOP', 'SOUVENIR_SHOP'
    ];
    return consumerTypes.includes(type);
}

/**
 * 获取建筑供货状态
 * @param cell 建筑单元格
 * @returns 供货状态描述
 */
export function getBuildingSupplyStatus(cell: CellData): string {
    const logisticsEfficiency = cell.logistics?.efficiency || 0;
    const inventoryStatus = getBuildingInventoryStatus(cell);
    
    if (inventoryStatus.length === 0) {
        return '无需供货';
    }
    
    const criticalItems = inventoryStatus.filter(i => i.status === 'CRITICAL');
    const shortageItems = inventoryStatus.filter(i => i.status === 'SHORTAGE');
    
    if (criticalItems.length > 0) {
        return `严重缺货 (${criticalItems.length}种)`;
    }
    if (shortageItems.length > 0) {
        return `库存不足 (${shortageItems.length}种)`;
    }
    
    return `供货正常 (物流效率: ${Math.floor(logisticsEfficiency * 100)}%)`;
}
