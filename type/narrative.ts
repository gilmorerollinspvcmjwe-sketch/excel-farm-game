
export type NarrativeConditionOp = '==' | '!=' | '>' | '>=' | '<' | '<=' | 'IN' | 'NOT_IN' | 'LENGTH_GE';

// Values can be static (number/string) or dynamic references (e.g. "@stats.level")
export interface NarrativeCondition {
    key: string; // Path to data, e.g. "worker.mood", "narrative.tastedFoods"
    op: NarrativeConditionOp;
    value: any; 
}

export interface NarrativeOutcome {
    // Reveal a piece of the worker's soul
    unlockFragment?: string; 
    
    // Add a relationship edge
    addRelation?: { 
        target: 'COWORKER' | 'RANDOM' | string; // 'COWORKER' implies current assigned building
        type: string; 
        value: number; 
    };
    
    // Modify worker stats immediately
    modifyStat?: { 
        key: string; // e.g. "mood", "health", "resources.gold"
        value: number; 
    };
    
    // Visuals
    showBubble?: string; // Text to show in bubble
    aiMoodKey?: string; // Hint for AI diary generation
    aiContext?: string; // Additional AI context/mood
    
    // Rewards
    rewardGold?: number; // New: Direct gold reward
}

export interface NarrativeTriggerDef {
    id: string;
    name?: string;
    priority?: number; // Higher checks first
    oncePerWorker?: boolean; // If true, checks if id is in worker.narrative.history
    conditions: {
        logic: 'AND' | 'OR';
        checks: NarrativeCondition[];
    };
    outcomes: NarrativeOutcome;
}

export interface LifeGoalDef {
    id: string;
    name: string;
    description: string;
    // A life goal is essentially a trigger that unlocks itself when met
    condition: NarrativeCondition; 
    rewardBuffId?: string;
}

export interface DialectDef {
    id: string;
    name: string;
    promptSnippet: string; // The instruction injected into AI
}

export interface RelationshipDef {
    id: string;
    name: string;
    description: string;
    isPositive: boolean;
    effects?: {
        moodMod?: number;
        efficiencyMod?: number;
    };
}

export interface WorkerNarrativeState {
    styleId: string; // Dialect
    lifeGoalId: string;
    
    // Tracks unlocked content IDs (Trigger IDs, Goal IDs, Secret IDs)
    unlockedFragments: string[]; 
    
    // History of triggered events to prevent loops if oncePerWorker=true
    triggerHistory: string[];

    // Relationships: TargetWorkerID -> { type, value }
    relationships: Record<string, { type: string, value: number }>;
    
    // NEW: Social Feed Following (Who this worker follows)
    following: string[]; 

    lifeGoalProgress?: number;

    // Trackers for Life Goals
    tastedFoods: string[]; // List of ItemType
    stats: {
        buildingsBuilt: number;
        expeditionsCompleted: number;
        artifactsFound: number;
    };
}
