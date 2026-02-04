
import { GameState, WorkerData } from '../types';
import { NarrativeCondition, NarrativeOutcome, NarrativeTriggerDef } from '../type/narrative';
import { NARRATIVE_TRIGGERS, LIFE_GOALS, RELATIONSHIP_TYPES } from '../data/narrativeData';
import { calculateWorkerSalary } from './workers/utils';
import { PERSONALITY_DEFS } from '../data/traits';

// --- HELPER: Deep Value Access ---
// Supports "worker.mood", "narrative.stats.buildingsBuilt", "metrics.totalSalary"
const getPathValue = (state: GameState, worker: WorkerData, path: string): any => {
    const parts = path.split('.');
    const root = parts[0];
    
    let current: any = null;
    
    if (root === 'worker') current = worker;
    else if (root === 'narrative') current = worker.narrative;
    else if (root === 'resources') current = state.resources;
    else if (root === 'metrics') {
        // Mock metrics wrapper for things derived dynamically
        if (parts[1] === 'totalSalary') return (worker.daysEmployed || 0) * calculateWorkerSalary(worker); 
        if (parts[1] === 'expeditionCount') return worker.narrative?.stats?.expeditionsCompleted || 0;
        if (parts[1] === 'friendCount') return Object.keys(worker.narrative?.relationships || {}).length;
    }
    else return null;

    for (let i = 1; i < parts.length; i++) {
        if (current === undefined || current === null) return undefined;
        current = current[parts[i]];
    }
    return current;
};

// --- LOGIC: Condition Checker ---
const checkCondition = (state: GameState, worker: WorkerData, condition: NarrativeCondition): boolean => {
    const actualValue = getPathValue(state, worker, condition.key);
    const targetValue = condition.value;

    switch (condition.op) {
        case '==': return actualValue == targetValue;
        case '!=': return actualValue != targetValue;
        case '>': return actualValue > targetValue;
        case '>=': return actualValue >= targetValue;
        case '<': return actualValue < targetValue;
        case '<=': return actualValue <= targetValue;
        case 'IN': return Array.isArray(targetValue) && targetValue.includes(actualValue);
        case 'NOT_IN': return Array.isArray(targetValue) && !targetValue.includes(actualValue);
        case 'LENGTH_GE': {
            if (Array.isArray(actualValue)) return actualValue.length >= targetValue;
            if (typeof actualValue === 'object' && actualValue !== null) return Object.keys(actualValue).length >= targetValue;
            return false;
        }
        default: return false;
    }
};

// --- NEW: Relationship Emergence Logic ---
export const processSocialNetwork = (state: GameState, workers: WorkerData[]): { updatedWorkers: WorkerData[], logs: string[] } => {
    const updatedWorkers = [...workers];
    const workerMap = new Map(updatedWorkers.map(w => [w.id, w]));
    const newLogs: string[] = [];

    // Group by location (Assigned Cell)
    const locationGroups: Record<string, string[]> = {};
    updatedWorkers.forEach(w => {
        if (w.assignedCellId && w.assignedCellId !== 'EXPEDITION') {
            if (!locationGroups[w.assignedCellId]) locationGroups[w.assignedCellId] = [];
            locationGroups[w.assignedCellId].push(w.id);
        }
    });

    // Process each group
    Object.values(locationGroups).forEach(group => {
        if (group.length < 2) return; // Need at least 2 people to form relationship

        // Check pairs
        for (let i = 0; i < group.length; i++) {
            for (let j = i + 1; j < group.length; j++) {
                const idA = group[i];
                const idB = group[j];
                const workerA = workerMap.get(idA)!;
                const workerB = workerMap.get(idB)!;

                // 1. Chance to interact (10% daily base)
                if (Math.random() > 0.1) continue;

                // 2. Check if relationship already exists
                if (workerA.narrative?.relationships[idB]) continue;

                // 3. Determine Relationship Type
                let relType = 'BOND'; // Default: Drinking Buddy
                
                // Logic: Level Gap -> Mentor
                const levelA = workerA.rpg?.level || 1;
                const levelB = workerB.rpg?.level || 1;
                if (Math.abs(levelA - levelB) >= 5) {
                    relType = 'RESPECT';
                }
                
                // Logic: Personality Clash -> Hate
                // Simplified: Specific clash pairs or randomness
                const pA = workerA.personality;
                const pB = workerB.personality;
                if ((pA === 'GRINDER' && pB === 'SLACKER') || (pA === 'SLACKER' && pB === 'GRINDER')) {
                    relType = 'HATE';
                }
                if (pA === 'CLEAN' && pB === 'DIRTY') relType = 'HATE';

                // Logic: Love (Small chance, opposite gender usually but not strictly enforced for simplicity)
                if (relType === 'BOND' && Math.random() < 0.05) {
                    relType = 'LOVE';
                }

                // Logic: Debt (Random bad luck)
                if (Math.random() < 0.02) {
                    relType = 'DEBT';
                }

                // 4. Apply Relationship & Auto-Follow
                // Init Narrative if missing
                const initNarrative = (w: WorkerData) => {
                    if (!w.narrative) w.narrative = { 
                        styleId: 'NORMAL', 
                        lifeGoalId: 'WEALTH', 
                        unlockedFragments: [], 
                        triggerHistory: [], 
                        relationships: {}, 
                        following: [], // NEW
                        tastedFoods: [], 
                        stats: { buildingsBuilt: 0, expeditionsCompleted: 0, artifactsFound: 0 } 
                    };
                    if (!w.narrative.following) w.narrative.following = []; // Safety patch
                };
                initNarrative(workerA);
                initNarrative(workerB);

                workerA.narrative!.relationships[idB] = { type: relType, value: 0 };
                workerB.narrative!.relationships[idA] = { type: relType, value: 0 };
                
                // NEW: Auto-Follow (Hate-following is also a thing!)
                if (!workerA.narrative!.following.includes(idB)) workerA.narrative!.following.push(idB);
                if (!workerB.narrative!.following.includes(idA)) workerB.narrative!.following.push(idA);

                const relName = RELATIONSHIP_TYPES[relType]?.name || relType;
                newLogs.push(`👥 关系动态: ${workerA.name} 与 ${workerB.name} 建立了 [${relName}] 关系。`);
            }
        }
    });

    return { updatedWorkers: Array.from(workerMap.values()), logs: newLogs };
};

// --- MAIN: Process Triggers ---
export const evaluateWorkerTriggers = (
    state: GameState, 
    worker: WorkerData
): { 
    updatedWorker: WorkerData, 
    triggeredEvents: { outcome: NarrativeOutcome, triggerName?: string }[] 
} => {
    let w = { ...worker };
    
    // Ensure narrative state exists
    if (!w.narrative) {
        w.narrative = {
            styleId: 'NORMAL',
            lifeGoalId: 'WEALTH', // Default
            unlockedFragments: [],
            triggerHistory: [],
            relationships: {},
            following: [], // NEW
            tastedFoods: [],
            stats: {
                buildingsBuilt: 0,
                expeditionsCompleted: 0,
                artifactsFound: 0
            },
            lifeGoalProgress: 0
        };
    }

    const events: { outcome: NarrativeOutcome, triggerName?: string }[] = [];

    // 1. Check Triggers
    for (const trigger of NARRATIVE_TRIGGERS) {
        if (trigger.oncePerWorker && w.narrative.triggerHistory.includes(trigger.id)) {
            continue;
        }

        let isMatch = false;
        if (trigger.conditions.logic === 'AND') {
            isMatch = trigger.conditions.checks.every(c => checkCondition(state, w, c));
        } else {
            isMatch = trigger.conditions.checks.some(c => checkCondition(state, w, c));
        }

        if (isMatch) {
            events.push({ outcome: trigger.outcomes, triggerName: trigger.name });
            if (trigger.oncePerWorker) {
                w.narrative.triggerHistory.push(trigger.id);
            }
            // Apply Outcome: Unlock Fragment
            if (trigger.outcomes.unlockFragment && !w.narrative.unlockedFragments.includes(trigger.outcomes.unlockFragment)) {
                w.narrative.unlockedFragments.push(trigger.outcomes.unlockFragment);
            }
        }
    }

    // 2. Check Life Goal Completion
    if (w.narrative.lifeGoalId) {
        const goalDef = LIFE_GOALS[w.narrative.lifeGoalId];
        if (goalDef && !w.narrative.unlockedFragments.includes(`GOAL_COMPLETE_${goalDef.id}`)) {
            if (checkCondition(state, w, goalDef.condition)) {
                w.narrative.unlockedFragments.push(`GOAL_COMPLETE_${goalDef.id}`);
                // Add Gold Reward to Outcome
                events.push({ 
                    outcome: { 
                        showBubble: `我做到了！达成人生目标：${goalDef.name}`, 
                        aiContext: 'ECSTATIC',
                        rewardGold: 1000 // Reward
                    },
                    triggerName: '人生目标达成'
                });
            }
        }
    }

    return { updatedWorker: w, triggeredEvents: events };
};
