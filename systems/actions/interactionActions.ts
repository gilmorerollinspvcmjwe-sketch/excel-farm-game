
import { CellData, CellType, ItemType, ResourceState, ItemCategory } from '../../types';
import { ITEMS } from '../../data/items';
import { ANIMAL_TAGS } from '../../data/animalTags';
import { ToolResult, consumeFromInventory, addToInventory, deductStamina, createEffect } from './utils';
import * as ConstructionActions from './constructionActions';
import * as AquacultureSystem from '../aquacultureSystem';

export const handleFeed = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    const mergeSize = (newCell.mergeData?.width || 1) * (newCell.mergeData?.height || 1);

    if (cell.item && (ITEMS[cell.item].isAnimal || ITEMS[cell.item].category === ItemCategory.ANIMAL)) {
        // Init Trough
        const capacity = cell.troughCapacity || (20 * mergeSize); 
        const current = cell.troughAmount || 0;
        
        if (current >= capacity) {
            return { success: false, newCell, newResources: resources, actionLog: "食槽已经满了。" };
        }
        
        // Calculate needed
        const needed = capacity - current;
        const available = resources.inventory[ItemType.FEED] || 0;
        
        // Fill as much as possible
        const toAdd = Math.min(needed, available);

        if (toAdd <= 0) {
            return { success: false, newCell, newResources: resources, actionLog: `饲料不足！` };
        }

        const consumeRes = consumeFromInventory(resources, ItemType.FEED, toAdd);
        
        if (consumeRes.success) {
            const newResources = deductStamina(consumeRes.newResources, staminaCost);
            newCell.troughAmount = current + toAdd;
            newCell.troughCapacity = capacity;
            
            let extraLog = "";
            const effects = [createEffect(cell.id, `🥣 +${toAdd}`, 'RESOURCE')];

            // Immediate Feed Bonus: If animal is hungry NOW, they eat immediately from the fresh pile
            if (!newCell.fedToday) {
                newCell.fedToday = true;
                // 使用动物的 feedConsumption 配置，而不是硬编码 1
                const itemDef = ITEMS[cell.item!];
                const feedConsumption = itemDef?.feedConsumption || 1;
                newCell.troughAmount = Math.max(0, newCell.troughAmount - feedConsumption);
                
                // Manual feeding bonus (Fresh food happiness)
                newCell.happiness = Math.min(100, (newCell.happiness || 50) + 5);
                effects.push(createEffect(cell.id, `💕 +5`, 'EMOJI'));
                extraLog = " 动物开心地吃到了新鲜饲料。";
            }

            // QUEST TRIGGER
            const questEvents = [{ type: 'ACTION', targetId: 'FEED', amount: 1 }] as any;

            return { 
                success: true, 
                newCell, 
                newResources, 
                actionLog: `食槽已补充 (${toAdd} 单位)。${extraLog}`, 
                effects, 
                questEvents 
            };
        } else {
            return { success: false, newCell, newResources: resources, actionLog: `饲料扣除失败。` };
        }
    }
    return { success: false, newCell, newResources: resources, actionLog: "这里没有动物。" };
};

export const handleInteract = (cell: CellData, resources: ResourceState, staminaCost: number, workerTraits?: string[], selectedItem?: ItemType | null): ToolResult => {
    const newCell = { ...cell };
    const effects = [];

    // SPECIAL: Aquaculture - Stock Fish Fry
    if (AquacultureSystem.isAquacultureBuilding(cell.type) && selectedItem) {
        const itemDef = ITEMS[selectedItem];
        if (itemDef && itemDef.category === ItemCategory.ANIMAL && AquacultureSystem.getFishGrowthConfig(selectedItem)) {
            // Check if already has fish
            if (cell.aquacultureData?.isActive) {
                return { success: false, newCell: cell, newResources: resources, actionLog: "养鱼建筑已经在使用中。" };
            }
            
            // Calculate fry cost based on merge size
            const mergeSize = (cell.mergeData?.width || 1) * (cell.mergeData?.height || 1);
            const fryCost = 1 * mergeSize;
            
            // Consume the fry from inventory
            const consumeRes = consumeFromInventory(resources, selectedItem, fryCost);
            if (!consumeRes.success) {
                return { success: false, newCell: cell, newResources: resources, actionLog: `鱼苗不足！需要 ${fryCost} 尾鱼苗。` };
            }
            
            // Stock the fish
            const result = AquacultureSystem.stockFish(cell, selectedItem);
            if (result.success) {
                const newResources = deductStamina(consumeRes.newResources, staminaCost);
                effects.push(createEffect(cell.id, '🐟', 'EMOJI'));
                return { 
                    success: true, 
                    newCell: result.newCell, 
                    newResources, 
                    actionLog: result.message, 
                    effects 
                };
            }
        }
    }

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
                happinessGain = Math.max(happinessGain, def.effects.interact_happiness);
            }
        });

        // --- TRAIT BONUS: TAMER ---
        if (workerTraits && workerTraits.includes('TAMER')) {
            happinessGain = Math.ceil(happinessGain * 1.5); // 50% bonus
        }

        newCell.interactedToday = true;
        newCell.happiness = Math.min(100, (newCell.happiness || 0) + happinessGain);
        effects.push(createEffect(cell.id, `💕 +${happinessGain}`, 'EMOJI'));
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "心情变好了。", effects };
    }
    
    // 治疗生病的动物
    if (cell.animalState?.sickness) {
        const hasMedicine = resources.inventory[ItemType.MEDICINE] || 0;
        if (hasMedicine >= 1) {
            const consumeRes = consumeFromInventory(resources, ItemType.MEDICINE, 1);
            if (consumeRes.success) {
                newCell.animalState.sickness = null;
                newCell.animalState.health = Math.min(100, newCell.animalState.health + 20);
                newCell.happiness = Math.min(100, (newCell.happiness || 0) + 15);
                effects.push(createEffect(cell.id, `💊 治愈`, 'EMOJI'));
                return { 
                    success: true, 
                    newCell, 
                    newResources: deductStamina(consumeRes.newResources, staminaCost), 
                    actionLog: `成功治愈了 ${newCell.animalState.name || '动物'} 的 ${cell.animalState.sickness}！`, 
                    effects 
                };
            }
        } else {
            return { 
                success: false, 
                newCell: cell, 
                newResources: resources, 
                actionLog: `需要药品来治疗 ${cell.animalState.name || '动物'} 的 ${cell.animalState.sickness}。` 
            };
        }
    }
    
    return { success: false, newCell: cell, newResources: resources };
};

export const handleAssist = (cell: CellData, resources: ResourceState, staminaCost: number = 5): ToolResult => {
    
    // 1. INFRASTRUCTURE OR CONSTRUCTION TASK
    if (cell.infrastructureTask || (cell.type === CellType.CONSTRUCTION && cell.constructionData)) {
        // Delegate to handleBuildProgress which now handles both
        return ConstructionActions.handleBuildProgress(cell, resources, staminaCost);
    }

    // 2. PROCESSING TASK
    if (cell.processingData?.isWorking) {
        if ((cell.outputSlots?.length || 0) >= 10) {
            return { success: false, newCell: cell, newResources: resources, actionLog: "产出区已满，请先清理。" };
        }

        const newCell = { ...cell };
        const proc = { ...newCell.processingData! };
        
        // Manual/Worker assist adds fixed progress
        const WORK_POINTS = 20; 
        proc.currentProgress += WORK_POINTS;
        
        // Check completion
        if (proc.currentProgress >= proc.maxProgress) {
            proc.isWorking = false;
            
            // PUSH TO OUTPUT SLOTS
            if (!newCell.outputSlots) newCell.outputSlots = [];
            const existing = newCell.outputSlots.find(s => s.item === proc.outputItem);
            if (existing) {
                existing.count += 1;
            } else {
                newCell.outputSlots.push({ item: proc.outputItem, count: 1 });
            }
            newCell.productReady = true;
        }
        
        newCell.processingData = proc;
        
        const newResources = deductStamina(resources, staminaCost);
        const effects = [createEffect(cell.id, `⚡ 加速`, 'EMOJI')];

        const verb = proc.recipeId === 'SLAUGHTER' ? '屠宰' : '制作';
        const log = proc.isWorking ? `协助推进了${verb}进度。` : `${verb}工作已完成！`;

        return {
            success: true,
            newCell,
            newResources,
            actionLog: log,
            effects
        };
    }
    
    return { success: false, newCell: cell, newResources: resources, actionLog: "当前没有进行中的工作。" };
};

export const handleAddFuel = (cell: CellData, resources: ResourceState, amount: number = 5): ToolResult => {
    // Logic: Move Firewood from Resources to Cell.fuelAmount
    if ((resources.inventory[ItemType.FIREWOOD] || 0) < amount) {
        return { success: false, newCell: cell, newResources: resources, actionLog: `柴火不足 (需要 ${amount})，请先在劈柴院制作。` };
    }

    const currentFuel = cell.fuelAmount || 0;
    const capacity = 20; // Hardcoded cap for now, can be dynamic
    const space = capacity - currentFuel;
    
    const toAdd = Math.min(amount, space);
    if (toAdd <= 0) {
        return { success: false, newCell: cell, newResources: resources, actionLog: "燃料已满。" };
    }

    const consumeRes = consumeFromInventory(resources, ItemType.FIREWOOD, toAdd);
    if (!consumeRes.success) return { success: false, newCell: cell, newResources: resources };

    const newCell = { ...cell, fuelAmount: currentFuel + toAdd };
    const effects = [createEffect(cell.id, `🔥 +${toAdd}`, 'RESOURCE')];

    return {
        success: true,
        newCell,
        newResources: consumeRes.newResources,
        actionLog: `添加了 ${toAdd} 份柴火。`,
        effects
    };
};
