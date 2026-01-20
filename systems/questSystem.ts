
import { GameState, QuestDef, QuestInstance, QuestGoal, QuestGoalType, CellType, ItemType, SoilState } from '../types';
import { QUESTS } from '../data/quests';
import { ITEMS } from '../data/items';
import { addToInventory } from './actions/utils';
import { TECHS } from '../data/gameData';

// Helpers to replace templates
export const formatQuestText = (template: string, quest: QuestInstance): string => {
    const def = QUESTS[quest.defId];
    if (!def) return template;

    let text = template;
    
    // Context Variable Replacement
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
        if (targetName === 'WATER') targetName = '淡水';
        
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
    targetId: string; 
    amount: number;   
}

export const checkQuestProgress = (state: GameState, event: QuestEvent): GameState => {
    let hasUpdates = false;
    let newQuests = [...state.quests];
    const newLogs = [...state.logs]; // Use existing logs array
    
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
            
            // Special handlers
            if (goal.type === 'HAVE_TILLED_SOIL') isMatch = true; // State check usually
            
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
            
            if (allDone && !quest.isCompleted) {
                // Log Completion
                const title = formatQuestText(def.titleTemplate, quest);
                newLogs.unshift({
                    id: `quest-complete-${Date.now()}-${quest.uid}`,
                    timestamp: `第 ${state.day} 天`,
                    message: `✅ 任务完成: ${title}。请在任务书中领取奖励。`,
                    type: 'system',
                    severity: 'success',
                    isSticky: true
                });
            }

            return {
                ...quest,
                progress: newProgress,
                isCompleted: allDone
            };
        }
        return quest;
    });

    if (!hasUpdates) return state;

    return {
        ...state,
        quests: newQuests,
        logs: newLogs
    };
};

// --- MANAGEMENT ---

// Helper to scan state for initial progress
const evaluateInitialProgress = (state: GameState, def: QuestDef): number[] => {
    return def.goals.map(goal => {
        // Inventory Check
        if (goal.type === 'HAVE') {
            if (goal.targetId === 'LAND_COUNT') {
                return state.grid.flat().filter(c => c.ownerId === state.playerId).length;
            }
            return state.resources.inventory[goal.targetId as ItemType] || 0;
        }
        
        // Building Check
        if (goal.type === 'BUILD') {
            return state.grid.flat().filter(c => c.type === goal.targetId && c.ownerId === state.playerId).length;
        }

        // Planting Check
        if (goal.type === 'PLANT') {
            return state.grid.flat().filter(c => c.item === goal.targetId && c.ownerId === state.playerId).length;
        }

        // Tilled Soil Check
        if (goal.type === 'HAVE_TILLED_SOIL') {
            return state.grid.flat().filter(c => 
                c.type === CellType.FARM && 
                c.soilState === SoilState.TILLED && 
                c.ownerId === state.playerId
            ).length;
        }

        // For action-based goals (WATER_FARM, HARVEST, ACTION), we cannot retroactive easily without stats history.
        // We default to 0.
        return 0;
    });
};

export const acceptQuest = (state: GameState, defId: string, context: any = {}): GameState => {
    const def = QUESTS[defId];
    if (!def) return state;
    
    // Check duplication
    if (state.quests.some(q => q.defId === defId)) return state;
    if (state.completedQuestIds.includes(defId)) return state; 

    // Retroactive Check
    const initialProgress = evaluateInitialProgress(state, def);
    const isCompleted = def.goals.every((g, i) => initialProgress[i] >= g.count);

    const instance: QuestInstance = {
        uid: `Q-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        defId,
        context,
        progress: initialProgress,
        isCompleted: isCompleted,
        isClaimed: false,
        acceptedDay: state.day
    };

    const newLogs = [...state.logs];
    // Log New Quest (if not retroactively completed immediately, to avoid spam if loaded from save)
    // Actually nice to see "New Quest" always
    if (!isCompleted) {
        const title = formatQuestText(def.titleTemplate, instance);
        newLogs.unshift({
            id: `quest-new-${Date.now()}-${instance.uid}`,
            timestamp: `第 ${state.day} 天`,
            message: `📜 新任务: ${title}`,
            type: 'system'
        });
    }

    return {
        ...state,
        quests: [...state.quests, instance],
        logs: newLogs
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

    newState.quests = newState.quests.filter(q => q.uid !== questUid);
    newState.completedQuestIds = [...newState.completedQuestIds, def.id];

    // Trigger check for next quests in chain
    newState = checkForNewQuests(newState);

    return { newState, success: true, rewards: rewardLog };
};

export const initializeQuests = (state: GameState): GameState => {
    // Start with TUT_01
    const firstQuestId = "TUT_01";
    if (QUESTS[firstQuestId]) {
        return acceptQuest(state, firstQuestId);
    }
    // Fallback if data missing
    if (QUESTS["MAIN_CH1_01"]) {
        return acceptQuest(state, "MAIN_CH1_01");
    }
    return state;
};

export const checkForNewQuests = (state: GameState): GameState => {
    let nextState = { ...state };
    const activeDefIds = new Set(nextState.quests.map(q => q.defId));
    const completedIds = new Set(nextState.completedQuestIds || []);

    Object.values(QUESTS).forEach(def => {
        if (activeDefIds.has(def.id) || completedIds.has(def.id)) return;

        if (def.unlockCondition) {
            const { prevQuestId, minDay } = def.unlockCondition;
            
            // Pre-req Quest
            if (prevQuestId && !completedIds.has(prevQuestId)) return;
            
            // Min Day
            if (minDay && state.day < minDay) return;
        } else {
            // No Condition = available? 
            // For now only chain-link via prevQuestId for main quests
            if (def.category === 'MAIN') return;
        }

        nextState = acceptQuest(nextState, def.id);
    });

    return nextState;
};
