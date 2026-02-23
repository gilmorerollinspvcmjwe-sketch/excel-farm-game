import { GameState } from '../types';
import { TECHS } from '../data/techData';
import { TechNode } from '../type/systems';
import { applyTechEffects } from './techEffects';

/**
 * 检查是否可以解锁科技
 * @param techId 科技ID
 * @param state 游戏状态
 * @returns 是否可以解锁
 */
export const canUnlockTech = (techId: string, state: GameState): boolean => {
    const tech = TECHS[techId];
    if (!tech) return false;
    if (state.unlockedTechs.includes(techId)) return false; // Already unlocked

    // Check Prerequisites
    for (const prereq of tech.prerequisites) {
        if (!state.unlockedTechs.includes(prereq)) return false;
    }

    // Check mutually exclusive techs
    if (tech.mutuallyExclusive) {
        for (const exclusiveId of tech.mutuallyExclusive) {
            if (state.unlockedTechs.includes(exclusiveId)) return false;
        }
    }

    // Check Resources
    if (tech.cost.gold && (state.resources.gold || 0) < tech.cost.gold) return false;
    if (tech.cost.wood && (state.resources.wood || 0) < tech.cost.wood) return false;
    if (tech.cost.stone && (state.resources.stone || 0) < tech.cost.stone) return false;
    if (tech.cost.researchPoints && (state.resources.researchPoints || 0) < tech.cost.researchPoints) return false;

    // Check Special Items
    if (tech.cost.specialItems) {
        for (const item of tech.cost.specialItems) {
            const inventoryCount = state.resources.inventory?.[item.itemId] || 0;
            if (inventoryCount < item.count) return false;
        }
    }

    return true;
};

/**
 * 解锁科技
 * @param techId 科技ID
 * @param state 游戏状态
 * @returns 更新后的状态和结果
 */
export const unlockTech = (techId: string, state: GameState): { newState: GameState; success: boolean; error?: string } => {
    if (!canUnlockTech(techId, state)) {
        return { newState: state, success: false, error: "条件不满足：资源不足、前置科技未解锁或互斥科技已解锁。" };
    }

    const tech = TECHS[techId];
    
    // Deduct resources
    let newResources = { ...state.resources };
    
    if (tech.cost.gold) {
        newResources.gold -= tech.cost.gold;
    }
    if (tech.cost.wood) {
        newResources.wood -= tech.cost.wood;
    }
    if (tech.cost.stone) {
        newResources.stone = (newResources.stone || 0) - tech.cost.stone;
    }
    if (tech.cost.researchPoints) {
        newResources.researchPoints = (newResources.researchPoints || 0) - tech.cost.researchPoints;
    }
    
    // Deduct special items
    if (tech.cost.specialItems) {
        newResources.inventory = { ...newResources.inventory };
        for (const item of tech.cost.specialItems) {
            newResources.inventory[item.itemId] = (newResources.inventory[item.itemId] || 0) - item.count;
        }
    }

    // Update state
    let newState: GameState = {
        ...state,
        resources: newResources,
        unlockedTechs: [...state.unlockedTechs, techId]
    };

    // Apply tech effects
    newState = applyTechEffects(newState, tech);

    return {
        newState,
        success: true
    };
};

/**
 * 检查是否已解锁科技
 * @param techId 科技ID
 * @param unlockedTechs 已解锁科技列表
 * @returns 是否已解锁
 */
export const hasTech = (techId: string, unlockedTechs: string[]): boolean => {
    return unlockedTechs.includes(techId);
};

/**
 * 获取科技信息
 * @param techId 科技ID
 * @returns 科技节点或undefined
 */
export const getTech = (techId: string): TechNode | undefined => {
    return TECHS[techId];
};

/**
 * 获取所有科技
 * @returns 所有科技节点
 */
export const getAllTechs = (): TechNode[] => {
    return Object.values(TECHS);
};

/**
 * 获取可解锁的科技列表
 * @param state 游戏状态
 * @returns 可解锁的科技列表
 */
export const getAvailableTechs = (state: GameState): TechNode[] => {
    return Object.values(TECHS).filter(tech => canUnlockTech(tech.id, state));
};

/**
 * 获取已解锁的科技列表
 * @param state 游戏状态
 * @returns 已解锁的科技列表
 */
export const getUnlockedTechs = (state: GameState): TechNode[] => {
    return state.unlockedTechs
        .map(id => TECHS[id])
        .filter((tech): tech is TechNode => tech !== undefined);
};

/**
 * 获取科技解锁状态
 * @param techId 科技ID
 * @param state 游戏状态
 * @returns 解锁状态信息
 */
export const getTechStatus = (techId: string, state: GameState): {
    unlocked: boolean;
    available: boolean;
    locked: boolean;
    reason?: string;
} => {
    const tech = TECHS[techId];
    if (!tech) {
        return { unlocked: false, available: false, locked: true, reason: '科技不存在' };
    }

    if (state.unlockedTechs.includes(techId)) {
        return { unlocked: true, available: false, locked: false };
    }

    if (canUnlockTech(techId, state)) {
        return { unlocked: false, available: true, locked: false };
    }

    // Determine why it's locked
    const reasons: string[] = [];

    // Check prerequisites
    for (const prereq of tech.prerequisites) {
        if (!state.unlockedTechs.includes(prereq)) {
            const prereqTech = TECHS[prereq];
            reasons.push(`需要前置科技: ${prereqTech?.name || prereq}`);
        }
    }

    // Check mutually exclusive
    if (tech.mutuallyExclusive) {
        for (const exclusiveId of tech.mutuallyExclusive) {
            if (state.unlockedTechs.includes(exclusiveId)) {
                const exclusiveTech = TECHS[exclusiveId];
                reasons.push(`与已解锁科技互斥: ${exclusiveTech?.name || exclusiveId}`);
            }
        }
    }

    // Check resources
    if (tech.cost.gold && state.resources.gold < tech.cost.gold) {
        reasons.push(`金币不足: ${state.resources.gold}/${tech.cost.gold}`);
    }
    if (tech.cost.wood && state.resources.wood < tech.cost.wood) {
        reasons.push(`木材不足: ${state.resources.wood}/${tech.cost.wood}`);
    }
    if (tech.cost.stone && (state.resources.stone || 0) < tech.cost.stone) {
        reasons.push(`石材不足: ${state.resources.stone || 0}/${tech.cost.stone}`);
    }
    if (tech.cost.researchPoints && (state.resources.researchPoints || 0) < tech.cost.researchPoints) {
        reasons.push(`研究点数不足: ${state.resources.researchPoints || 0}/${tech.cost.researchPoints}`);
    }

    return {
        unlocked: false,
        available: false,
        locked: true,
        reason: reasons.join(', ')
    };
};
