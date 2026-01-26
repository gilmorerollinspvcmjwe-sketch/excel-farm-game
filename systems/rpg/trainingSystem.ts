
import { GameState, ItemType } from '../../types';
import { ITEMS } from '../../data/items';
import { SKILLS } from '../../data/skills';
import { consumeFromInventory } from '../actions/utils';

export interface TrainingResult {
    success: boolean;
    newState: GameState;
    message: string;
}

export const learnSkill = (state: GameState, workerId: string, bookItemId: string): TrainingResult => {
    // 1. Find Worker
    const workerIndex = state.workers.findIndex(w => w.id === workerId);
    if (workerIndex === -1) {
        return { success: false, newState: state, message: "员工不存在。" };
    }
    const worker = state.workers[workerIndex];

    // 2. Validate Book
    const bookDef = ITEMS[bookItemId];
    if (!bookDef || !bookDef.learnSkillId) {
        return { success: false, newState: state, message: "该物品不是有效的技能书。" };
    }
    
    const skillId = bookDef.learnSkillId;
    const skillDef = SKILLS[skillId];
    if (!skillDef) {
        return { success: false, newState: state, message: "技能定义丢失。" };
    }

    // 3. Check Inventory
    const stock = state.resources.inventory[bookItemId as ItemType] || 0;
    if (stock <= 0) {
        return { success: false, newState: state, message: "库存中没有该技能书。" };
    }

    // 4. Check if already learned
    if (worker.rpg.activeSkills.includes(skillId)) {
        return { success: false, newState: state, message: `${worker.name} 已经学会了 [${skillDef.name}]。` };
    }

    // 5. Check Limit (Optional, say max 4)
    if (worker.rpg.activeSkills.length >= 4) {
        return { success: false, newState: state, message: `${worker.name} 的技能槽已满 (4/4)。` };
    }

    // 6. Consume Book
    const consumeRes = consumeFromInventory(state.resources, bookItemId as ItemType, 1);
    if (!consumeRes.success) {
        return { success: false, newState: state, message: "消耗技能书失败。" };
    }

    // 7. Update Worker
    const newWorkers = [...state.workers];
    newWorkers[workerIndex] = {
        ...worker,
        rpg: {
            ...worker.rpg,
            activeSkills: [...worker.rpg.activeSkills, skillId]
        },
        diaryHistory: [{ day: state.day, content: `研读了 ${bookDef.name}，学会了新技能！` }, ...worker.diaryHistory].slice(0, 10)
    };

    return {
        success: true,
        newState: {
            ...state,
            resources: consumeRes.newResources,
            workers: newWorkers
        },
        message: `${worker.name} 成功学会了 [${skillDef.name}]！`
    };
};
