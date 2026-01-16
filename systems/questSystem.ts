
import { GameState, QuestDef, QuestInstance, QuestGoal, QuestGoalType, CellType, ItemType } from '../types';
import { QUESTS } from '../data/quests';
import { ITEMS } from '../data/items';
import { addToInventory } from './actions/utils';
import { TECHS } from '../data/gameData';

// Helpers to replace templates: "Sell {count} {target}" -> "Sell 5 Wheat"
export const formatQuestText = (template: string, quest: QuestInstance): string => {
    const def = QUESTS[quest.defId];
    if (!def) return template;

    let text = template;
    
    // Context Variable Replacement (from NPC etc)
    Object.keys(quest.context).forEach(key => {
        const val = quest.context[key];
        text = text.replace(new RegExp(`{${key}}`, 'g'), String(val));
    });

    // Goal Variable Replacement
    def.goals.forEach((goal, idx) => {
        // Replace {target}
        let targetName = goal.targetId;
        if (ITEMS[targetName]) targetName = ITEMS[targetName].name;
        if (targetName === 'LAND_COUNT') targetName = '土地';
        if (targetName === 'ANY_CROP') targetName = '农作物';
        if (targetName === 'ANY') targetName = '物品';
        
        text = text.replace(new RegExp(`{target}`, 'g'), targetName);
        text = text.replace(new RegExp(`{count}`, 'g'), String(goal.count));
        
        // Handle specific index replacement like {target:0}
        text = text.replace(new RegExp(`{target:${idx}}`, 'g'), targetName);
        text = text.replace(new RegExp(`{count:${idx}}`, 'g'), String(goal.count));
    });

    return text;
};

// --- CORE CHECKER ---

// Event payload to trigger checks
export interface QuestEvent {
    type: QuestGoalType;
    targetId: string; // e.g. "WHEAT", "FARM"
    amount: number;   // e.g. 5 harvested
}

export const checkQuestProgress = (state: GameState, event: QuestEvent): GameState => {
    let hasUpdates = false;
    let newQuests = [...state.quests];
    
    // Iterate over ACTIVE quests
    newQuests = newQuests.map(quest => {
        if (quest.isCompleted) return quest;

        const def = QUESTS[quest.defId];
        if (!def) return quest;

        let questChanged = false;
        const newProgress = [...quest.progress];

        def.goals.forEach((goal, idx) => {
            // Already met?
            if (newProgress[idx] >= goal.count) return;

            // Check Event Type
            if (goal.type !== event.type) return;

            // Check Target Match
            let isMatch = false;
            if (goal.targetId === event.targetId) isMatch = true;
            if (goal.targetId === 'ANY') isMatch = true;
            if (goal.targetId === 'ANY_CROP' && ITEMS[event.targetId]?.category === 'CROP') isMatch = true;
            
            // Handle State-based Goals (HAVE) differently than Action-based (HARVEST)
            // 'HAVE' checks snapshot state, usually passed as amount
            // 'HARVEST', 'SELL', 'BUILD' are accumulative
            
            if (isMatch) {
                if (goal.type === 'HAVE') {
                    // For HAVE, the event amount IS the current total
                    newProgress[idx] = event.amount;
                } else {
                    // For others, add delta
                    newProgress[idx] += event.amount;
                }
                questChanged = true;
            }
        });

        if (questChanged) {
            hasUpdates = true;
            // Check Completion
            const allDone = def.goals.every((g, i) => newProgress[i] >= g.count);
            return {
                ...quest,
                progress: newProgress,
                isCompleted: allDone
            };
        }
        return quest;
    });

    if (!hasUpdates) return state;

    // Handle Auto-Complete Logic if needed (currently we wait for Claim)
    
    return {
        ...state,
        quests: newQuests
    };
};

// --- MANAGEMENT ---

export const acceptQuest = (state: GameState, defId: string, context: any = {}): GameState => {
    const def = QUESTS[defId];
    if (!def) return state;
    
    // Check duplication
    if (state.quests.some(q => q.defId === defId)) return state;
    if (state.completedQuestIds.includes(defId)) return state; // Already finished history

    const instance: QuestInstance = {
        uid: `Q-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        defId,
        context,
        progress: def.goals.map(() => 0),
        isCompleted: false,
        isClaimed: false,
        acceptedDay: state.day
    };

    return {
        ...state,
        quests: [...state.quests, instance]
    };
};

export const claimQuestReward = (state: GameState, questUid: string): { newState: GameState, success: boolean, rewards: string[] } => {
    const qIdx = state.quests.findIndex(q => q.uid === questUid);
    if (qIdx === -1) return { newState: state, success: false, rewards: [] };

    const quest = state.quests[qIdx];
    if (!quest.isCompleted || quest.isClaimed) return { newState: state, success: false, rewards: [] };

    const def = QUESTS[quest.defId];
    if (!def) return { newState: state, success: false, rewards: [] };

    let newState = { ...state };
    let rewardLog: string[] = [];

    // Apply Rewards
    def.rewards.forEach(reward => {
        if (reward.type === 'GOLD') {
            newState.resources = { ...newState.resources, gold: newState.resources.gold + reward.value };
            rewardLog.push(`金币 +${reward.value}`);
        }
        if (reward.type === 'ITEM' && reward.id) {
            const res = addToInventory(newState.resources, reward.id as ItemType, reward.value);
            if (res.success) {
                newState.resources = res.newResources;
                rewardLog.push(`${ITEMS[reward.id].name} +${reward.value}`);
            } else {
                rewardLog.push(`${ITEMS[reward.id].name} (仓库已满，丢弃)`);
            }
        }
        if (reward.type === 'TECH' && reward.id) {
            if (!newState.unlockedTechs.includes(reward.id)) {
                newState.unlockedTechs = [...newState.unlockedTechs, reward.id];
                rewardLog.push(`解锁科技: ${TECHS[reward.id]?.name || reward.id}`);
            }
        }
    });

    // Mark Claimed (Move to history or keep as claimed?)
    // Strategy: Move to completedQuestIds and REMOVE from active quests list to keep it clean.
    // BUT we might want to show "Just finished" in UI.
    // Let's remove from quests array and add to history.
    
    newState.quests = newState.quests.filter(q => q.uid !== questUid);
    newState.completedQuestIds = [...newState.completedQuestIds, def.id];

    // Trigger check for next quests in chain
    newState = checkForNewQuests(newState);

    return { newState, success: true, rewards: rewardLog };
};

// Initial Quests Generation (e.g. for New Game)
export const initializeQuests = (state: GameState): GameState => {
    // Start with Chapter 1 First Quest
    const firstQuestId = "MAIN_CH1_01";
    if (QUESTS[firstQuestId]) {
        return acceptQuest(state, firstQuestId);
    }
    return state;
};

// Check for newly unlocked quests based on conditions
export const checkForNewQuests = (state: GameState): GameState => {
    let nextState = { ...state };
    const activeDefIds = new Set(nextState.quests.map(q => q.defId));
    const completedIds = new Set(nextState.completedQuestIds || []);

    Object.values(QUESTS).forEach(def => {
        // Skip if active or completed (unless repeatable - logic for later)
        if (activeDefIds.has(def.id) || completedIds.has(def.id)) return;

        // Check Conditions
        if (def.unlockCondition) {
            const { prevQuestId, minDay } = def.unlockCondition;
            
            // Pre-req Quest
            if (prevQuestId && !completedIds.has(prevQuestId)) return;
            
            // Min Day
            if (minDay && state.day < minDay) return;
        } else {
            // If No Condition?
            // For MAIN quests without prevQuestId, usually meant to be starters, but we init starter manually.
            // Safe to ignore unless we want pool-based.
            return; 
        }

        // All checks passed
        nextState = acceptQuest(nextState, def.id);
    });

    return nextState;
};
