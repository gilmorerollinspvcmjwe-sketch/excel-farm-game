
import { ItemType, BuildingCategory, CellType } from './enums';
import { ResourceState } from './items';

export type QuestCategory = 'MAIN' | 'DAILY' | 'EVENT' | 'NPC';

export type QuestGoalType = 
    | 'HARVEST'   // Harvest X items
    | 'BUILD'     // Build X structure
    | 'HAVE'      // Own X amount of resource (State check)
    | 'SELL'      // Sell X items (Accumulative)
    | 'HIRE'      // Hire X workers
    | 'EXPLORE'   // Reveal X cells
    | 'TECH'      // Unlock specific tech
    | 'CRAFT'     // Cook/Craft X item
    | 'INTERACT'  // Interact (Pet/Feed) X times
    | 'PLANT'     // NEW: Plant X crops/animals
    | 'WATER_FARM'// NEW: Water X times
    | 'HAVE_TILLED_SOIL' // NEW: Check for tilled soil
    | 'ACTION';   // NEW: Generic actions (MERGE, ZONE, BAIT)

export interface QuestGoal {
    type: QuestGoalType;
    targetId: string; // ItemType, CellType, or 'ANY'
    count: number;
}

export interface QuestReward {
    type: 'GOLD' | 'ITEM' | 'TECH' | 'BUFF';
    id?: string;
    value: number;
}

// Static Definition (Loaded from DB/File)
export interface QuestDef {
    id: string;
    category: QuestCategory;
    tags?: string[]; // e.g. ['WINTER', 'TUTORIAL']
    
    // Text Templates (supports {variable} replacement)
    titleTemplate: string; 
    descTemplate: string;
    
    // Configuration
    goals: QuestGoal[];
    rewards: QuestReward[];
    
    // Constraints
    unlockCondition?: {
        prevQuestId?: string;
        minDay?: number;
        season?: string;
    };
    duration?: number; // 0 = Infinite
    autoClaim?: boolean;
}

// Runtime Instance (Saved in GameState)
export interface QuestInstance {
    uid: string; // Unique runtime ID
    defId: string; // Reference to QuestDef
    
    // Dynamic Context (e.g., which NPC gave it)
    context: {
        npcName?: string;
        sourceId?: string;
        [key: string]: any;
    };
    
    // Progress Tracking
    progress: number[]; // Maps 1:1 to def.goals
    isCompleted: boolean;
    isClaimed: boolean; // Reward claimed?
    
    acceptedDay: number;
    expireDay?: number;
}
