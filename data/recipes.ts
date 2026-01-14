
import { RecipeDef, FoodTagDef, FoodTag } from '../types';

export const RECIPES: Record<string, RecipeDef> = {};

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
