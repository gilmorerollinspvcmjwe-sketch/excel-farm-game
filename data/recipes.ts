
import { RecipeDef, FoodTagDef, FoodTag, ItemType } from '../types';

export const RECIPES: Record<string, RecipeDef> = {
    // --- EQUIPMENT ---
    'RECIPE_SLIME_SWORD': {
        id: 'RECIPE_SLIME_SWORD',
        name: '史莱姆粘液剑',
        description: '轻便且带有粘性的剑。',
        inputs: [
            { item: ItemType.IRON_ORE, count: 10 }, 
            { item: ItemType.SLIME_GEL, count: 20 },
            { item: ItemType.BLUEPRINT_SLIME_GEAR, count: 1 }
        ],
        outputItemId: 'SLIME_SWORD', // Maps to Equipment Def
        baseStats: { calories: 0, delicacy: 0, cost: 0 },
        tags: [],
        craftTime: 0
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
        craftTime: 0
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
        craftTime: 0
    },
    'RECIPE_POISON_DAGGER': {
        id: 'RECIPE_POISON_DAGGER',
        name: '剧毒匕首',
        description: '淬毒的危险武器。',
        inputs: [{ item: ItemType.IRON_ORE, count: 5 }, { item: ItemType.POISON_SAC, count: 2 }],
        outputItemId: 'POISON_DAGGER',
        baseStats: { calories: 0, delicacy: 0, cost: 0 },
        tags: [],
        craftTime: 0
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
    [FoodTag.FRUIT]: { id: FoodTag.FRUIT, name: "水果", category: 'TYPE' }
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
