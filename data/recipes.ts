
import { RecipeDef, FoodTagDef, FoodTag, ItemType, CellType } from '../types';

export const RECIPES: Record<string, RecipeDef> = {
    // --- LUMBER YARD: FIREWOOD ---
    'RECIPE_FIREWOOD': {
        id: 'RECIPE_FIREWOOD',
        name: '劈柴',
        description: '将原木劈成柴火 (5原木 -> 10柴火)。',
        inputs: [{ item: ItemType.WOOD, count: 5 }],
        outputItemId: ItemType.FIREWOOD,
        outputCount: 10,
        baseStats: { calories: 0, delicacy: 0, cost: 0 },
        tags: [],
        craftTime: 30,
        category: 'LUMBER_YARD'
    },

    // --- WORKSHOP: BASIC TOOLS ---
    'RECIPE_WOODEN_TOOL': {
        id: 'RECIPE_WOODEN_TOOL', name: '简易工具组', description: '基础生产工具。',
        inputs: [{ item: ItemType.WOOD, count: 5 }], outputItemId: ItemType.WOODEN_TOOL,
        baseStats: { calories: 0, delicacy: 0, cost: 0 }, tags: [], craftTime: 60, category: 'WORKSHOP'
    },
    'RECIPE_STONE_TOOL': {
        id: 'RECIPE_STONE_TOOL', name: '石制工具组', description: '更耐用的工具。',
        inputs: [{ item: ItemType.WOOD, count: 5 }, { item: ItemType.STONE, count: 5 }], outputItemId: ItemType.STONE_TOOL,
        baseStats: { calories: 0, delicacy: 0, cost: 0 }, tags: [], craftTime: 100, category: 'WORKSHOP'
    },

    // --- SMITHY: ADVANCED TOOLS & WEAPONS ---
    'RECIPE_IRON_TOOL': {
        id: 'RECIPE_IRON_TOOL', name: '精铁工具组', description: '专业级生产工具。',
        inputs: [{ item: ItemType.WOOD, count: 5 }, { item: ItemType.IRON_ORE, count: 5 }], outputItemId: ItemType.IRON_TOOL,
        baseStats: { calories: 0, delicacy: 0, cost: 0 }, tags: [], craftTime: 240, category: 'SMITHY'
    },

    // --- MILL: FLOUR ---
    'RECIPE_FLOUR': {
        id: 'RECIPE_FLOUR', name: '面粉', description: '将小麦磨成粉。',
        inputs: [{ item: ItemType.WHEAT, count: 3 }], outputItemId: ItemType.FLOUR,
        baseStats: { calories: 0, delicacy: 0, cost: 0 }, tags: [], craftTime: 20, category: 'MILL'
    },

    // --- TAILOR: MATERIALS & CLOTHING ---
    'RECIPE_CLOTH': {
        id: 'RECIPE_CLOTH', name: '布料', description: '纺织纤维。',
        inputs: [{ item: ItemType.FIBER, count: 3 }], outputItemId: ItemType.CLOTH,
        baseStats: { calories: 0, delicacy: 0, cost: 0 }, tags: [], craftTime: 40, category: 'TAILOR'
    },
    'RECIPE_CLOTH_COTTON': {
        id: 'RECIPE_CLOTH_COTTON', name: '精制棉布', description: '使用棉花纺织。',
        inputs: [{ item: ItemType.COTTON, count: 2 }], outputItemId: ItemType.CLOTH,
        baseStats: { calories: 0, delicacy: 0, cost: 0 }, tags: [], craftTime: 40, category: 'TAILOR'
    },
    'RECIPE_LINEN_SHIRT': {
        id: 'RECIPE_LINEN_SHIRT', name: '亚麻衬衫', description: '简单的夏季衣物。',
        inputs: [{ item: ItemType.CLOTH, count: 2 }], outputItemId: ItemType.LINEN_SHIRT,
        baseStats: { calories: 0, delicacy: 0, cost: 0 }, tags: [], craftTime: 120, category: 'TAILOR'
    },
    'RECIPE_WOOL_SWEATER': {
        id: 'RECIPE_WOOL_SWEATER', name: '羊毛衫', description: '暖和的毛衣 (抗寒+15)。',
        inputs: [{ item: ItemType.WOOL, count: 5 }], outputItemId: ItemType.WOOL_SWEATER,
        baseStats: { calories: 0, delicacy: 0, cost: 0 }, tags: [], craftTime: 180, category: 'TAILOR'
    },
    'RECIPE_LEATHER_JACKET': {
        id: 'RECIPE_LEATHER_JACKET', name: '皮夹克', description: '防风抗寒 (抗寒+20)。',
        inputs: [{ item: ItemType.LEATHER, count: 5 }, { item: ItemType.IRON_ORE, count: 1 }], outputItemId: ItemType.LEATHER_JACKET,
        baseStats: { calories: 0, delicacy: 0, cost: 0 }, tags: [], craftTime: 300, category: 'TAILOR'
    },
    'RECIPE_WINTER_PARKA': {
        id: 'RECIPE_WINTER_PARKA', name: '风雪大衣', description: '终极抗寒装备 (抗寒+30)。',
        inputs: [{ item: ItemType.CLOTH, count: 5 }, { item: ItemType.FEATHER, count: 10 }], outputItemId: ItemType.WINTER_PARKA,
        baseStats: { calories: 0, delicacy: 0, cost: 0 }, tags: [], craftTime: 480, category: 'TAILOR'
    },

    // --- BREWERY: DRINKS ---
    'RECIPE_ALE': {
        id: 'RECIPE_ALE', name: '麦芽酒', description: '酿造啤酒。',
        inputs: [{ item: ItemType.WHEAT, count: 5 }, { item: ItemType.WATER, count: 2 }], outputItemId: ItemType.WHEAT_ALE,
        baseStats: { calories: 0, delicacy: 0, cost: 0 }, tags: [], craftTime: 80, category: 'BREWERY'
    },
    'RECIPE_WINE': {
        id: 'RECIPE_WINE', name: '浆果甜酒', description: '酿造果酒。',
        inputs: [{ item: ItemType.BERRY, count: 10 }, { item: ItemType.WATER, count: 1 }], outputItemId: ItemType.BERRY_WINE,
        baseStats: { calories: 0, delicacy: 0, cost: 0 }, tags: [], craftTime: 80, category: 'BREWERY'
    },

    // --- EQUIPMENT (Smithy: High Workload) ---
    'RECIPE_SLIME_SWORD': {
        id: 'RECIPE_SLIME_SWORD',
        name: '史莱姆粘液剑',
        description: '轻便且带有粘性的剑。',
        inputs: [
            { item: ItemType.IRON_ORE, count: 10 }, 
            { item: ItemType.SLIME_GEL, count: 20 },
            { item: ItemType.BLUEPRINT_SLIME_GEAR, count: 1 }
        ],
        outputItemId: 'SLIME_SWORD', 
        baseStats: { calories: 0, delicacy: 0, cost: 0 },
        tags: [],
        craftTime: 360,
        category: 'SMITHY'
    },
    'RECIPE_SLIME_SHIELD': {
        id: 'RECIPE_SLIME_SHIELD',
        name: '凝胶圆盾',
        description: '弹性极佳的盾牌。',
        inputs: [
            { item: ItemType.WOOD, count: 20 }, 
            { item: ItemType.SLIME_GEL, count: 15 },
            { item: ItemType.BLUEPRINT_SLIME_GEAR, count: 1 }
        ],
        outputItemId: 'SLIME_SHIELD',
        baseStats: { calories: 0, delicacy: 0, cost: 0 },
        tags: [],
        craftTime: 360,
        category: 'SMITHY'
    },
    'RECIPE_SLIME_ARMOR': {
        id: 'RECIPE_SLIME_ARMOR',
        name: '史莱姆战甲',
        description: '坚固的硬化粘液护甲。',
        inputs: [
            { item: ItemType.LEATHER, count: 5 }, 
            { item: ItemType.SLIME_GEL, count: 30 },
            { item: ItemType.BLUEPRINT_SLIME_GEAR, count: 1 }
        ],
        outputItemId: 'SLIME_ARMOR',
        baseStats: { calories: 0, delicacy: 0, cost: 0 },
        tags: [],
        craftTime: 600,
        category: 'SMITHY'
    },
    'RECIPE_POISON_DAGGER': {
        id: 'RECIPE_POISON_DAGGER',
        name: '剧毒匕首',
        description: '淬毒的危险武器。',
        inputs: [{ item: ItemType.IRON_ORE, count: 5 }, { item: ItemType.POISON_SAC, count: 2 }],
        outputItemId: 'POISON_DAGGER',
        baseStats: { calories: 0, delicacy: 0, cost: 0 },
        tags: [],
        craftTime: 500,
        category: 'SMITHY'
    },

    // --- FOOD (Kitchen: Low/Medium Workload) ---
    // 0. BREAD (NEW)
    'RECIPE_BREAD': {
        id: 'RECIPE_BREAD', name: '面包', description: '烘焙。',
        inputs: [{ item: ItemType.FLOUR, count: 1 }, { item: ItemType.WATER, count: 1 }], outputItemId: ItemType.BREAD,
        baseStats: { calories: 10, delicacy: 2, cost: 0 }, tags: [FoodTag.STAPLE], craftTime: 20, category: 'KITCHEN'
    },
    
    // 1. VEG SOUP
    'RECIPE_VEG_SOUP': {
        id: 'RECIPE_VEG_SOUP',
        name: '田园蔬菜汤',
        description: '简单的美味。',
        inputs: [{ item: ItemType.CARROT, count: 2 }, { item: ItemType.WATER, count: 1 }],
        outputItemId: ItemType.CUISINE_VEG_SOUP,
        baseStats: { calories: 15, delicacy: 5, cost: 0 },
        tags: [FoodTag.SOUP],
        craftTime: 15,
        category: 'KITCHEN'
    },
    // 2. STEAK
    'RECIPE_STEAK': {
        id: 'RECIPE_STEAK',
        name: '香煎牛排',
        description: '大口吃肉。',
        inputs: [{ item: ItemType.BEEF, count: 1 }, { item: ItemType.FIRE_PEPPER, count: 1 }],
        outputItemId: ItemType.CUISINE_STEAK,
        baseStats: { calories: 40, delicacy: 20, cost: 0 },
        tags: [FoodTag.MEAT, FoodTag.FANCY],
        craftTime: 60,
        category: 'KITCHEN'
    },
    // 3. SALAD
    'RECIPE_SALAD': {
        id: 'RECIPE_SALAD',
        name: '爽口沙拉',
        description: '健康首选。',
        inputs: [{ item: ItemType.BERRY, count: 2 }, { item: ItemType.CARROT, count: 1 }],
        outputItemId: ItemType.CUISINE_SALAD,
        baseStats: { calories: 12, delicacy: 5, cost: 0 },
        tags: [FoodTag.VEGGIE, FoodTag.COLD],
        craftTime: 15,
        category: 'KITCHEN'
    },
    // 4. FISH SOUP (ADDED)
    'RECIPE_FISH_SOUP': {
        id: 'RECIPE_FISH_SOUP',
        name: '鲜鱼汤',
        description: '极其鲜美，暖胃。',
        inputs: [{ item: ItemType.GRASS_CARP, count: 1 }, { item: ItemType.WATER, count: 1 }],
        outputItemId: ItemType.CUISINE_FISH_SOUP,
        baseStats: { calories: 25, delicacy: 20, cost: 0 },
        tags: [FoodTag.SOUP, FoodTag.HOT, FoodTag.SEAFOOD],
        craftTime: 20,
        category: 'KITCHEN'
    },
    // 5. EGG TART (ADDED)
    'RECIPE_EGG_TART': {
        id: 'RECIPE_EGG_TART',
        name: '蛋挞',
        description: '外酥里嫩的甜点。',
        inputs: [{ item: ItemType.EGG, count: 2 }, { item: ItemType.WHEAT, count: 1 }],
        outputItemId: ItemType.CUISINE_EGG_TART,
        baseStats: { calories: 20, delicacy: 40, cost: 0 },
        tags: [FoodTag.SWEET, FoodTag.SNACK, FoodTag.CRISPY],
        craftTime: 25,
        category: 'KITCHEN'
    },
    // 6. SPICY POT (ADDED)
    'RECIPE_SPICY_POT': {
        id: 'RECIPE_SPICY_POT',
        name: '麻辣香锅',
        description: '各种食材的大杂烩，很辣。',
        // Using Pork instead of generic Meat to ensure craftability
        inputs: [{ item: ItemType.FIRE_PEPPER, count: 2 }, { item: ItemType.PORK, count: 1 }, { item: ItemType.CARROT, count: 1 }],
        outputItemId: ItemType.CUISINE_SPICY_POT,
        baseStats: { calories: 50, delicacy: 30, cost: 0 },
        tags: [FoodTag.SPICY, FoodTag.HOT, FoodTag.HEARTY],
        craftTime: 30,
        category: 'KITCHEN'
    }
};

export const FOOD_TAGS: Record<string, FoodTagDef> = {
    [FoodTag.SPICY]: { id: FoodTag.SPICY, name: "辛辣", category: 'FLAVOR' },
    [FoodTag.SWEET]: { id: FoodTag.SWEET, name: "甘甜", category: 'FLAVOR' },
    [FoodTag.SALTY]: { id: FoodTag.SALTY, name: "咸鲜", category: 'FLAVOR' },
    [FoodTag.SOUR]: { id: FoodTag.SOUR, name: "酸爽", category: 'FLAVOR' },
    [FoodTag.BITTER]: { id: FoodTag.BITTER, name: "苦涩", category: 'FLAVOR' },
    [FoodTag.HOT]: { id: FoodTag.HOT, name: "热乎", category: 'TEMP' },
    [FoodTag.COLD]: { id: FoodTag.COLD, name: "冷食", category: 'TEMP' },
    [FoodTag.CRISPY]: { id: FoodTag.CRISPY, name: "酥脆", category: 'STYLE' },
    [FoodTag.SOFT]: { id: FoodTag.SOFT, name: "软糯", category: 'STYLE' },
    [FoodTag.MEAT]: { id: FoodTag.MEAT, name: "荤菜", category: 'TYPE' },
    [FoodTag.VEGGIE]: { id: FoodTag.VEGGIE, name: "素食", category: 'TYPE' },
    [FoodTag.SEAFOOD]: { id: FoodTag.SEAFOOD, name: "海鲜", category: 'TYPE' },
    [FoodTag.DAIRY]: { id: FoodTag.DAIRY, name: "乳制", category: 'TYPE' },
    [FoodTag.SOUP]: { id: FoodTag.SOUP, name: "汤羹", category: 'STYLE' },
    [FoodTag.STAPLE]: { id: FoodTag.STAPLE, name: "主食", category: 'STYLE' },
    [FoodTag.SNACK]: { id: FoodTag.SNACK, name: "小吃", category: 'STYLE' },
    [FoodTag.FANCY]: { id: FoodTag.FANCY, name: "精致", category: 'STYLE' },
    [FoodTag.HEARTY]: { id: FoodTag.HEARTY, name: "顶饱", category: 'STYLE' },
    [FoodTag.FRUIT]: { id: FoodTag.FRUIT, name: "水果", category: 'TYPE' },
    [FoodTag.DRINK]: { id: FoodTag.DRINK, name: "饮品", category: 'TYPE' }
};

export const registerRecipe = (def: RecipeDef) => {
    RECIPES[def.id] = def;
};

export const overrideRecipes = (newRecipes: Record<string, RecipeDef>) => {
    Object.assign(RECIPES, newRecipes);
};

export const overrideTags = (newTags: Record<string, FoodTagDef>) => {
    Object.assign(FOOD_TAGS, newTags);
};
