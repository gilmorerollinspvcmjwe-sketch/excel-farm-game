import { GameState } from '../types';
import { TECHS } from '../data/gameData';

export const canUnlockTech = (techId: string, state: GameState): boolean => {
    const tech = TECHS[techId];
    if (!tech) return false;
    if (state.unlockedTechs.includes(techId)) return false; // Already unlocked

    // Check Resources
    if (state.resources.gold < tech.cost.gold || state.resources.wood < tech.cost.wood) {
        return false;
    }

    // Check Prerequisites
    for (const prereq of tech.prerequisites) {
        if (!state.unlockedTechs.includes(prereq)) return false;
    }

    return true;
};

export const unlockTech = (techId: string, state: GameState): { newState: GameState; success: boolean; error?: string } => {
    if (!canUnlockTech(techId, state)) {
        return { newState: state, success: false, error: "条件不满足：资源不足或前置科技未解锁。" };
    }

    const tech = TECHS[techId];
    
    return {
        newState: {
            ...state,
            resources: {
                ...state.resources,
                gold: state.resources.gold - tech.cost.gold,
                wood: state.resources.wood - tech.cost.wood
            },
            unlockedTechs: [...state.unlockedTechs, techId]
        },
        success: true
    };
};

export const hasTech = (techId: string, unlockedTechs: string[]) => unlockedTechs.includes(techId);