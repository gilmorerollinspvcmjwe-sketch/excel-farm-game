
import { CellData, CellType, ItemType, ResourceState, AnimalTag } from '../../types';
import { ITEMS } from '../../data/items';
import { ToolResult, consumeFromInventory, addToInventory, deductStamina, createEffect } from './utils';

export const handleFeed = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    const mergeSize = (newCell.mergeData?.width || 1) * (newCell.mergeData?.height || 1);

    if (cell.item && ITEMS[cell.item].isAnimal) {
        if (cell.fedToday) return { success: false, newCell, newResources: resources, actionLog: "今天已经喂过了。" };
        
        const itemDef = ITEMS[cell.item];
        const tags = itemDef.animalTags || [];
        
        let baseConsumption = itemDef.feedConsumption || 1;
        
        // --- TAG: LARGE / SMALL ---
        if (tags.includes(AnimalTag.LARGE)) baseConsumption *= 2;
        if (tags.includes(AnimalTag.SMALL)) baseConsumption *= 0.5;
        
        // Ensure at least 1 if not exactly 0 (though merged buildings scale up)
        const totalConsumption = Math.max(1, Math.ceil(baseConsumption * mergeSize));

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

    if (cell.item && ITEMS[cell.item].isAnimal) {
        if (cell.interactedToday) return { success: false, newCell, newResources: resources, actionLog: "今天已经抚摸过了。" };
        
        const itemDef = ITEMS[cell.item];
        const tags = itemDef.animalTags || [];
        
        // --- TAG: CUTE ---
        const happinessGain = tags.includes(AnimalTag.CUTE) ? 20 : 10;

        newCell.interactedToday = true;
        newCell.happiness = Math.min(100, (newCell.happiness || 0) + happinessGain);
        effects.push(createEffect(cell.id, `💕 +${happinessGain}`, 'EMOJI'));
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "心情变好了。", effects };
    }
    return { success: false, newCell, newResources: resources };
};
