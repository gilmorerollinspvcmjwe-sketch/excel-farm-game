
import { QuestDef } from '../types';
import { ItemType, CellType } from '../types';

export const QUESTS: Record<string, QuestDef> = {};

export const FALLBACK_QUESTS: QuestDef[] = [
    // --- TUTORIAL / CHAPTER 1: FARMING 101 ---
    {
        id: "TUT_01",
        category: "MAIN",
        titleTemplate: "第一桶水 (First Drop)",
        descTemplate: "没有水，作物无法生长。试着对着河流使用 [采集] 工具，获取淡水。",
        goals: [{ type: "HAVE", targetId: "WATER", count: 3 }],
        rewards: [{ type: "GOLD", value: 20 }, { type: "ITEM", id: ItemType.WHEAT_SEED, value: 2 }],
        unlockCondition: { minDay: 1 }
    },
    {
        id: "TUT_02",
        category: "MAIN",
        titleTemplate: "开垦荒地 (Reclamation)",
        descTemplate: "有了水，我们需要土地。点击底部 [建造] -> [农田]，在你的领地内建造2块农田。",
        goals: [{ type: "BUILD", targetId: CellType.FARM, count: 2 }],
        rewards: [{ type: "GOLD", value: 30 }],
        unlockCondition: { prevQuestId: "TUT_01" }
    },
    {
        id: "TUT_03",
        category: "MAIN",
        titleTemplate: "松土 (Tilling)",
        descTemplate: "生土无法播种。选中 [耕地] 工具（快捷键2），点击你的2块农田。",
        goals: [{ type: "HAVE_TILLED_SOIL" as any, targetId: CellType.FARM, count: 2 }],
        rewards: [{ type: "GOLD", value: 20 }],
        unlockCondition: { prevQuestId: "TUT_02" }
    },
    {
        id: "TUT_04",
        category: "MAIN",
        titleTemplate: "播种希望 (Sowing)",
        descTemplate: "选中 [小麦种子]（快捷键4），种入耕过的土地里。",
        goals: [{ type: "PLANT", targetId: ItemType.WHEAT, count: 2 }],
        rewards: [{ type: "GOLD", value: 20 }],
        unlockCondition: { prevQuestId: "TUT_03" }
    },
    {
        id: "TUT_05",
        category: "MAIN",
        titleTemplate: "滋润 (Irrigation)",
        descTemplate: "选中 [浇水] 工具，消耗你收集的淡水灌溉农田。作物只有在湿润且肥沃的土地上才会生长。",
        goals: [{ type: "WATER_FARM", targetId: "FARM", count: 2 }],
        rewards: [{ type: "ITEM", id: ItemType.WATER, value: 5 }],
        unlockCondition: { prevQuestId: "TUT_04" }
    },
    {
        id: "TUT_06",
        category: "MAIN",
        titleTemplate: "第一次收获 (Harvest)",
        descTemplate: "等待几天（或点击 [下一天]），当作物质地变成金黄且带有呼吸光效时，使用 [收获] 工具。",
        goals: [{ type: "HARVEST", targetId: ItemType.WHEAT, count: 2 }],
        rewards: [{ type: "GOLD", value: 100 }, { type: "ITEM", id: ItemType.CORN_SEED, value: 2 }],
        unlockCondition: { prevQuestId: "TUT_05" }
    },

    // --- CHAPTER 2: ADVANCED MANAGEMENT ---
    {
        id: "TUT_07",
        category: "MAIN",
        titleTemplate: "规模化蓝图 (Merging)",
        descTemplate: "单独管理太累了？选中 [合并] 工具（快捷键8），框选你的 2 个相邻农田，松开鼠标将它们合并为一个大农场。",
        goals: [{ type: "ACTION", targetId: "MERGE", count: 1 }],
        rewards: [{ type: "GOLD", value: 100 }],
        unlockCondition: { prevQuestId: "TUT_06" }
    },
    {
        id: "TUT_08",
        category: "MAIN",
        titleTemplate: "行政规划 (Zoning)",
        descTemplate: "选中 [区域] 工具，框选一片地块，为它们划定一个‘行政区’。区域可以享受统一的政策加成。",
        goals: [{ type: "ACTION", targetId: "ZONE", count: 1 }],
        rewards: [{ type: "GOLD", value: 100 }],
        unlockCondition: { prevQuestId: "TUT_07" }
    },
    {
        id: "TUT_09",
        category: "MAIN",
        titleTemplate: "雇佣帮手 (Hiring)",
        descTemplate: "一个人忙不过来？建造 [酒馆]，等待求职者（每周一刷新），然后雇佣一名工人帮你干活。",
        goals: [{ type: "HIRE", targetId: "ANY", count: 1 }],
        rewards: [{ type: "ITEM", id: ItemType.BERRY, value: 10 }],
        unlockCondition: { prevQuestId: "TUT_08" }
    },

    // --- CHAPTER 3: RANCHING & FISHING ---
    {
        id: "TUT_10",
        category: "MAIN",
        titleTemplate: "搭建窝棚 (Barn)",
        descTemplate: "我们需要一个养动物的地方。建造一个畜棚。",
        goals: [{ type: "BUILD", targetId: CellType.BARN, count: 1 }],
        rewards: [{ type: "ITEM", id: ItemType.CHICKEN, value: 1 }],
        unlockCondition: { prevQuestId: "TUT_09" }
    },
    {
        id: "TUT_11",
        category: "MAIN",
        titleTemplate: "引进家禽 (Livestock)",
        descTemplate: "像播种一样，选中 [母鸡]，点击空闲的畜棚放入。",
        goals: [{ type: "PLANT", targetId: ItemType.CHICKEN, count: 1 }],
        rewards: [{ type: "ITEM", id: ItemType.FEED, value: 5 }],
        unlockCondition: { prevQuestId: "TUT_10" }
    },
    {
        id: "TUT_12",
        category: "MAIN",
        titleTemplate: "喂养 (Feeding)",
        descTemplate: "动物饿了不产出。选中 [喂食] 工具，点击畜棚消耗饲料。",
        goals: [{ type: "ACTION", targetId: "FEED", count: 1 }],
        rewards: [{ type: "GOLD", value: 50 }],
        unlockCondition: { prevQuestId: "TUT_11" }
    },
    {
        id: "TUT_13",
        category: "MAIN",
        titleTemplate: "水上作业 (Fishing)",
        descTemplate: "利用水域资源。在水面上建造一个捕鱼屋。",
        goals: [{ type: "BUILD", targetId: CellType.FISHING_HUT, count: 1 }],
        rewards: [{ type: "ITEM", id: ItemType.DOUGH_BAIT, value: 3 }],
        unlockCondition: { prevQuestId: "TUT_12" }
    },
    {
        id: "TUT_14",
        category: "MAIN",
        titleTemplate: "投放诱饵 (Baiting)",
        descTemplate: "没有诱饵钓不到鱼。去集市买些 [面团饵]，像播种一样点击捕鱼屋投放。",
        goals: [{ type: "ACTION", targetId: "BAIT", count: 1 }],
        rewards: [{ type: "GOLD", value: 200 }],
        unlockCondition: { prevQuestId: "TUT_13" }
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
