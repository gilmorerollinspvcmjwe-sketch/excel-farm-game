
import { CellData, CellType, ItemType, ResourceState, ItemCategory } from '../../types';
import { ITEMS } from '../../data/items';
import { ANIMAL_TAGS } from '../../data/animalTags';
import { ToolResult, consumeFromInventory, addToInventory, deductStamina, createEffect } from './utils';

export const handleFeed = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    const mergeSize = (newCell.mergeData?.width || 1) * (newCell.mergeData?.height || 1);

    if (cell.item && (ITEMS[cell.item].isAnimal || ITEMS[cell.item].category === ItemCategory.ANIMAL)) {
        if (cell.fedToday) return { success: false, newCell, newResources: resources, actionLog: "今天已经喂过了。" };
        
        const itemDef = ITEMS[cell.item];
        const tags = itemDef.animalTags || [];
        
        let consumptionMult = 1.0;
        tags.forEach(tagId => {
            const def = ANIMAL_TAGS[tagId];
            if (def && def.effects?.feed_consumption_mult) {
                consumptionMult *= def.effects.feed_consumption_mult;
            }
        });
        
        let baseConsumption = itemDef.feedConsumption || 1;
        const totalConsumption = Math.max(1, Math.ceil(baseConsumption * consumptionMult * mergeSize));

        const consumeRes = consumeFromInventory(resources, ItemType.FEED, totalConsumption);
        
        if (consumeRes.success) {
            const newResources = deductStamina(consumeRes.newResources, staminaCost);
            newCell.fedToday = true;
            const effects = [createEffect(cell.id, `❤️`, 'EMOJI')];
            
            // QUEST TRIGGER
            const questEvents = [{ type: 'ACTION', targetId: 'FEED', amount: 1 }] as any;

            return { success: true, newCell, newResources, actionLog: `喂食成功 (消耗 ${totalConsumption} 饲料)。`, effects, questEvents };
        } else {
            return { success: false, newCell, newResources: resources, actionLog: `饲料不足 (需要 ${totalConsumption})！` };
        }
    }
    return { success: false, newCell, newResources: resources, actionLog: "这里没有动物。" };
};

export const handleInteract = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    const effects = [];

    // SPECIAL: Compost Interaction
    if (cell.type === CellType.COMPOST) {
            const cost = 2; // Need 2 Manure to make 1 Fertilizer
            const consumeRes = consumeFromInventory(resources, ItemType.MANURE, cost);
            if (consumeRes.success) {
                const addRes = addToInventory(consumeRes.newResources, ItemType.FERTILIZER, 1);
                if (addRes.success) {
                    const newResources = deductStamina(addRes.newResources, staminaCost);
                    effects.push(createEffect(cell.id, `+1 化肥`));
                    return { success: true, newCell, newResources, actionLog: "堆肥成功：制造了1袋化肥。", effects };
                } else {
                    return { success: false, newCell, newResources: resources, actionLog: "仓库已满！" };
                }
            } else {
                return { success: false, newCell, newResources: resources, actionLog: "缺少原料：需要2份粪便。" };
            }
    }

    if (cell.item && (ITEMS[cell.item].isAnimal || ITEMS[cell.item].category === ItemCategory.ANIMAL)) {
        if (cell.interactedToday) return { success: false, newCell, newResources: resources, actionLog: "今天已经抚摸过了。" };
        
        const itemDef = ITEMS[cell.item];
        const tags = itemDef.animalTags || [];
        
        let happinessGain = 10;
        tags.forEach(tagId => {
            const def = ANIMAL_TAGS[tagId];
            if (def && def.effects?.interact_happiness) {
                // If multiple tags boost happiness, we take the max (or sum, but max logic was previous)
                // Let's use Max for overrides
                happinessGain = Math.max(happinessGain, def.effects.interact_happiness);
            }
        });

        newCell.interactedToday = true;
        newCell.happiness = Math.min(100, (newCell.happiness || 0) + happinessGain);
        effects.push(createEffect(cell.id, `💕 +${happinessGain}`, 'EMOJI'));
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "心情变好了。", effects };
    }
    return { success: false, newCell, newResources: resources };
};
