
import { ItemDef, ItemType, ItemCategory, FoodTag } from '../types';

export const FOOD_ITEMS: Record<string, ItemDef> = {
  // --- Medicines ---
  [ItemType.HERB]: {
      type: ItemType.HERB,
      name: "草药",
      category: ItemCategory.MEDICINE, 
      description: "具有药用价值，恢复 15 点健康。",
      buyPrice: 60, sellPrice: 15, nutrition: 15, iconName: 'Flower2',
      tags: [FoodTag.BITTER]
  },
  [ItemType.HERB_PREM]: {
      type: ItemType.HERB_PREM,
      name: "优选草药",
      category: ItemCategory.MEDICINE,
      description: "精心培育的草药，恢复 30 点健康。",
      buyPrice: 150, sellPrice: 40, nutrition: 30, iconName: 'Flower2', rarity: 'UNCOMMON', tier: 2
  },
  [ItemType.POTION]: {
      type: ItemType.POTION,
      name: "生命药水",
      category: ItemCategory.MEDICINE,
      description: "炼金术的产物，瞬间恢复 80 点健康。",
      buyPrice: 500, sellPrice: 150, nutrition: 80, iconName: 'FlaskRound', rarity: 'RARE', tier: 3
  },

  // --- FISH (Food) ---
  [ItemType.GRASS_CARP]: {
    type: ItemType.GRASS_CARP,
    name: "草鱼",
    category: ItemCategory.FOOD,
    description: "肉质鲜嫩的淡水鱼 (营养: 6)。",
    buyPrice: 60, sellPrice: 12, nutrition: 6, iconName: 'Fish',
    tags: [FoodTag.SEAFOOD, FoodTag.MEAT]
  },
  [ItemType.BASS]: {
    type: ItemType.BASS,
    name: "鲈鱼",
    category: ItemCategory.FOOD,
    description: "凶猛的掠食性鱼类 (营养: 8)。",
    buyPrice: 100, sellPrice: 25, nutrition: 8, iconName: 'Fish',
    tags: [FoodTag.SEAFOOD, FoodTag.MEAT]
  },
  [ItemType.CRAB]: {
    type: ItemType.CRAB,
    name: "螃蟹",
    category: ItemCategory.FOOD,
    description: "横行霸道的美味 (营养: 5)。",
    buyPrice: 150, sellPrice: 40, nutrition: 5, iconName: 'Bug',
    tags: [FoodTag.SEAFOOD, FoodTag.MEAT, FoodTag.CRISPY]
  },

  // --- CUISINE PLACEHOLDERS ---
  [ItemType.CUISINE_VEG_SOUP]: {
      type: ItemType.CUISINE_VEG_SOUP,
      name: "田园蔬菜汤",
      category: ItemCategory.CUISINE,
      buyPrice: 50, sellPrice: 20, nutrition: 15, iconName: 'Soup',
      description: "温暖人心的简单汤品。",
      tags: [FoodTag.SOUP, FoodTag.HOT, FoodTag.VEGGIE]
  },
  [ItemType.CUISINE_STEAK]: {
      type: ItemType.CUISINE_STEAK,
      name: "香煎牛排",
      category: ItemCategory.CUISINE,
      buyPrice: 300, sellPrice: 150, nutrition: 40, iconName: 'Utensils',
      description: "滋滋作响的高级美味。",
      tags: [FoodTag.MEAT, FoodTag.HOT, FoodTag.FANCY]
  },
  [ItemType.CUISINE_SALAD]: {
      type: ItemType.CUISINE_SALAD,
      name: "爽口沙拉",
      category: ItemCategory.CUISINE,
      buyPrice: 60, sellPrice: 25, nutrition: 12, iconName: 'Carrot',
      description: "健康的绿色食品。",
      tags: [FoodTag.VEGGIE, FoodTag.COLD, FoodTag.CRISPY]
  },
  [ItemType.CUISINE_FISH_SOUP]: {
      type: ItemType.CUISINE_FISH_SOUP,
      name: "鲜鱼汤",
      category: ItemCategory.CUISINE,
      buyPrice: 120, sellPrice: 50, nutrition: 25, iconName: 'Soup',
      description: "极其鲜美，暖胃。",
      tags: [FoodTag.SOUP, FoodTag.HOT, FoodTag.SEAFOOD]
  },
  [ItemType.CUISINE_EGG_TART]: {
      type: ItemType.CUISINE_EGG_TART,
      name: "蛋挞",
      category: ItemCategory.CUISINE,
      buyPrice: 80, sellPrice: 30, nutrition: 15, iconName: 'Cookie',
      description: "外酥里嫩的甜点。",
      tags: [FoodTag.SWEET, FoodTag.SNACK, FoodTag.CRISPY]
  },
  [ItemType.CUISINE_SPICY_POT]: {
      type: ItemType.CUISINE_SPICY_POT,
      name: "麻辣香锅",
      category: ItemCategory.CUISINE,
      buyPrice: 200, sellPrice: 80, nutrition: 35, iconName: 'Flame',
      description: "各种食材的大杂烩，很辣。",
      tags: [FoodTag.SPICY, FoodTag.HOT, FoodTag.HEARTY]
  }
};
