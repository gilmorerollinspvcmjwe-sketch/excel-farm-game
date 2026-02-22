
import { CellData, CellType, ItemType, ResourceState, EffectEvent } from '../../types';
import { StructuredLog } from '../workers/workerSimulation';
import { ITEMS } from '../../data/items';
import { ANIMAL_TAGS } from '../../data/animalTags';
import { addToInventory } from '../actions/utils';
import { SimulationContext } from './dayCycleTypes';

const getRandomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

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
 * 处理动物养殖阶段
 */
export function processAnimalFarming(ctx: SimulationContext): void {
    const { grid, resources, logs, effects, tickId } = ctx;

    ctx.grid = grid.map(row => row.map(cell => {
        if (cell.type !== CellType.BARN || !cell.item) {
            return cell;
        }

        const itemDef = ITEMS[cell.item];
        if (!itemDef.isAnimal) {
            return cell;
        }

        return processAnimalCell(cell, itemDef, resources, logs, effects, tickId);
    }));
}

/**
 * 处理单个动物单元格
 */
function processAnimalCell(
    cell: CellData,
    itemDef: any,
    resources: ResourceState,
    logs: StructuredLog[],
    effects: EffectEvent[],
    tickId: number
): CellData {
    const newCell = { ...cell };
    const tags = itemDef.animalTags || [];
    const daysToGrow = itemDef.daysToGrow || 5;

    // 1. 进食逻辑
    processAnimalFeeding(newCell, itemDef);

    // 2. 年龄与寿命
    if (!processAnimalLifespan(newCell, itemDef, logs)) {
        return newCell; // 动物已死亡
    }

    // 3. 心情与疾病
    processAnimalHealth(newCell, tags, logs);

    // 4. 生长与产出
    processAnimalGrowthAndProduction(newCell, itemDef, daysToGrow, logs);

    // 5. 拾取逻辑
    processAnimalForaging(newCell, tags, resources, logs, effects);

    // 6. 重置每日状态
    resetDailyAnimalState(newCell, tickId);

    return newCell;
}

/**
 * 动物进食逻辑
 */
function processAnimalFeeding(cell: CellData, itemDef: any): void {
    const feedNeeded = itemDef.feedConsumption || 1;
    const troughAmount = cell.troughAmount || 0;

    if (!cell.fedToday && troughAmount >= feedNeeded) {
        cell.troughAmount = troughAmount - feedNeeded;
        cell.fedToday = true;
    }
}

/**
 * 处理动物寿命
 * @returns false 如果动物已死亡
 */
function processAnimalLifespan(cell: CellData, itemDef: any, logs: StructuredLog[]): boolean {
    if (!cell.animalState) return true;

    cell.animalState.age += 1;

    if (cell.animalState.age > cell.animalState.maxAge) {
        logs.push({ message: `${cell.animalState.name || itemDef.name} 寿终正寝了。`, severity: 'warning', cellId: cell.id });
        clearAnimalCell(cell);
        return false;
    }

    return true;
}

/**
 * 清理动物单元格
 */
function clearAnimalCell(cell: CellData): void {
    cell.item = undefined;
    cell.animalState = undefined;
    cell.outputSlots = undefined;
    cell.growth = 0;
    cell.currentStage = 0;
    cell.readyToHarvest = false;
    cell.productReady = false;
    cell.processingData = undefined;
    cell.manureCount = 0;
    cell.happiness = undefined;
    cell.fedToday = false;
    cell.interactedToday = false;
}

/**
 * 处理动物健康（心情和疾病）
 */
function processAnimalHealth(cell: CellData, tags: string[], logs: StructuredLog[]): void {
    // 计算心情变化
    let happinessChange = cell.fedToday ? 5 : -10;

    // 检查是否忽略粪便惩罚
    let ignoreFilth = false;
    tags.forEach(t => {
        const def = ANIMAL_TAGS[t];
        if (def?.effects?.ignore_filth_penalty) ignoreFilth = true;
    });

    if (!ignoreFilth && (cell.manureCount || 0) > 3) {
        happinessChange -= 5;
    }

    // 处理疾病
    if (cell.animalState?.sickness) {
        happinessChange -= 10;
        cell.animalState.health = Math.max(0, cell.animalState.health - 2);

        // 疾病自然恢复
        if (Math.random() < 0.05) {
            cell.animalState.sickness = null;
            cell.animalState.health = Math.min(100, cell.animalState.health + 10);
            logs.push({
                message: `${cell.animalState.name || ITEMS[cell.item!]?.name} 的疾病自然康复了！`,
                severity: 'success',
                cellId: cell.id
            });
        }
    }

    // 疾病发生
    let sicknessChance = 0.005;
    if ((cell.manureCount || 0) > 5) sicknessChance += 0.01;
    if (!cell.fedToday) sicknessChance += 0.005;
    if (cell.happiness && cell.happiness < 30) sicknessChance += 0.01;

    if (!cell.animalState?.sickness && Math.random() < sicknessChance) {
        const diseases = ['感冒', '消化不良', '皮肤病', '寄生虫'];
        cell.animalState.sickness = diseases[Math.floor(Math.random() * diseases.length)];
        logs.push({
            message: `${cell.animalState.name || ITEMS[cell.item!]?.name} 生病了 (${cell.animalState.sickness})，请尽快治疗！`,
            severity: 'critical',
            cellId: cell.id
        });
    }

    cell.happiness = Math.max(0, Math.min(100, (cell.happiness || 50) + happinessChange));
}

/**
 * 处理动物生长与产出
 */
function processAnimalGrowthAndProduction(cell: CellData, itemDef: any, daysToGrow: number, logs: StructuredLog[]): void {
    const isAdult = cell.animalState ? cell.animalState.age >= daysToGrow : false;

    if (!isAdult) {
        // 成长期：生长进度 = 年龄 / 成长天数
        if (cell.animalState) {
            cell.growth = Math.min(100, (cell.animalState.age / daysToGrow) * 100);
        }
        if (cell.fedToday) {
            cell.manureCount = Math.min(10, (cell.manureCount || 0) + 1);
        }
    } else {
        // 成年期：产出进度
        if (cell.animalState && cell.animalState.age === daysToGrow) {
            cell.growth = 0;
        }

        if (cell.fedToday && !cell.processingData?.isWorking && (cell.outputSlots?.length || 0) < 10) {
            const speed = cell.happiness || 50;
            cell.growth = Math.min(100, cell.growth + speed);

            if (cell.growth >= 100) {
                processAnimalProduction(cell, itemDef, logs);
                cell.growth = 0;
            }

            cell.manureCount = Math.min(10, (cell.manureCount || 0) + 1);
        }
    }
}

/**
 * 处理动物产出
 */
function processAnimalProduction(cell: CellData, itemDef: any, logs: StructuredLog[]): void {
    const mergeSize = cell.mergeData ? cell.mergeData.width * cell.mergeData.height : 1;
    let producedAny = false;

    if (itemDef.lootTable) {
        const dailyDrops = itemDef.lootTable.filter((r: any) => r.mode === 'DAILY');
        for (const drop of dailyDrops) {
            if (Math.random() <= drop.chance) {
                const qty = Math.floor(getRandomInt(drop.min, drop.max) * mergeSize);
                if (qty > 0) {
                    pushToOutputSlots(cell, drop.itemId, qty);
                    producedAny = true;
                    logs.push({
                        message: `${cell.id} 的 ${itemDef.name} 产出了 ${ITEMS[drop.itemId].name} x${qty}。`,
                        severity: 'normal',
                        cellId: cell.id
                    });
                }
            }
        }
    } else if (itemDef.productItem) {
        const qty = (cell.productCount || 1) * mergeSize;
        pushToOutputSlots(cell, itemDef.productItem, qty);
        producedAny = true;
    }

    if (!producedAny) {
        logs.push({ message: `${itemDef.name} 今天状态不好，没有产出。`, severity: 'normal', cellId: cell.id });
    }
}

/**
 * 处理动物拾取
 */
function processAnimalForaging(cell: CellData, tags: string[], resources: ResourceState, logs: StructuredLog[], effects: EffectEvent[]): void {
    let forageChance = 0;
    let lootTable: string[] = [];

    tags.forEach(t => {
        const def = ANIMAL_TAGS[t];
        if (def?.effects?.forage_chance) {
            forageChance = Math.max(forageChance, def.effects.forage_chance);
            if (def.effects.forage_loot_table) lootTable.push(...def.effects.forage_loot_table);
        }
    });

    if (forageChance > 0 && Math.random() < forageChance) {
        const items = lootTable.length > 0 ? lootTable : [ItemType.STONE, ItemType.WOOD, ItemType.BERRY];
        const foundItem = items[Math.floor(Math.random() * items.length)] as ItemType;
        const addRes = addToInventory(resources, foundItem, 1);

        if (addRes.success) {
            Object.assign(resources, addRes.newResources);
            logs.push({ message: `捡到了 ${ITEMS[foundItem]?.name || foundItem}。`, severity: 'normal', cellId: cell.id });
            effects.push({
                id: `forage-${cell.id}-${Date.now()}`,
                cellId: cell.id,
                type: 'RESOURCE',
                content: `+1 ${ITEMS[foundItem]?.name}`,
                createdAt: Date.now()
            });
        }
    }
}

/**
 * 重置动物每日状态
 */
function resetDailyAnimalState(cell: CellData, tickId: number): void {
    if (!cell.lastFedResetTick || cell.lastFedResetTick !== tickId) {
        cell.fedToday = false;
        cell.lastFedResetTick = tickId;
    }
}
