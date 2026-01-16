
import { QuestDef } from '../types';
import { ItemType, CellType } from '../types';

export const QUESTS: Record<string, QuestDef> = {};

export const FALLBACK_QUESTS: QuestDef[] = [
    // --- CHAPTER 1: SETTLEMENT ---
    {
        id: "MAIN_CH1_01",
        category: "MAIN",
        titleTemplate: "踏上热土 (Landfall)",
        descTemplate: "这片沉睡的土地等待着被唤醒。环顾四周，选一块心仪的土地作为起点。",
        goals: [{ type: "HAVE", targetId: "LAND_COUNT", count: 1 }],
        rewards: [{ type: "GOLD", value: 50 }],
        unlockCondition: { minDay: 1 }
    },
    {
        id: "MAIN_CH1_02",
        category: "MAIN",
        titleTemplate: "在此安家 (Foundation)",
        descTemplate: "我们需要一个遮风挡雨的地方，确立我们的主权。",
        goals: [{ type: "BUILD", targetId: CellType.CAMP, count: 1 }],
        rewards: [{ type: "ITEM", id: ItemType.WHEAT_SEED, value: 5 }],
        unlockCondition: { prevQuestId: "MAIN_CH1_01" }
    },
    {
        id: "MAIN_CH1_03",
        category: "MAIN",
        titleTemplate: "春耕 (Sowing)",
        descTemplate: "将种子埋入土中，便是与未来签下了契约。",
        goals: [{ type: "BUILD", targetId: CellType.FARM, count: 1 }],
        rewards: [{ type: "GOLD", value: 20 }],
        unlockCondition: { prevQuestId: "MAIN_CH1_02" }
    },
    {
        id: "MAIN_CH1_04",
        category: "MAIN",
        titleTemplate: "收获之喜 (First Harvest)",
        descTemplate: "耐心的等待终有回报。",
        goals: [{ type: "HARVEST", targetId: "ANY_CROP", count: 1 }],
        rewards: [{ type: "GOLD", value: 100 }],
        unlockCondition: { prevQuestId: "MAIN_CH1_03" }
    },

    // --- CHAPTER 2: LIVELIHOOD ---
    {
        id: "MAIN_CH2_01",
        category: "MAIN",
        titleTemplate: "以物易物 (Trade)",
        descTemplate: "多余的粮食可以换取发展的资金。去集市看看吧。",
        goals: [{ type: "SELL", targetId: "ANY", count: 5 }],
        rewards: [{ type: "ITEM", id: ItemType.WOOD, value: 20 }],
        unlockCondition: { prevQuestId: "MAIN_CH1_04" }
    },
    {
        id: "MAIN_CH2_02",
        category: "MAIN",
        titleTemplate: "收集建材 (Gathering)",
        descTemplate: "木材与石料是文明的基石。去野外寻找它们。",
        goals: [
            { type: "HARVEST", targetId: ItemType.WOOD, count: 20 },
            { type: "HARVEST", targetId: ItemType.STONE, count: 5 }
        ],
        rewards: [{ type: "GOLD", value: 50 }],
        unlockCondition: { prevQuestId: "MAIN_CH2_01" }
    },
    {
        id: "MAIN_CH2_03",
        category: "MAIN",
        titleTemplate: "生命之源 (Water)",
        descTemplate: "挑水太辛苦了。我们需要一口井来滋润这片土地。",
        goals: [{ type: "BUILD", targetId: CellType.WELL, count: 1 }],
        rewards: [{ type: "GOLD", value: 200 }],
        unlockCondition: { prevQuestId: "MAIN_CH2_02" }
    }
];

export const registerQuest = (def: QuestDef) => {
    QUESTS[def.id] = def;
};

export const overrideQuests = (newQuests: Record<string, QuestDef>) => {
    Object.assign(QUESTS, newQuests);
};

// Initialize with Fallback
FALLBACK_QUESTS.forEach(q => registerQuest(q));
