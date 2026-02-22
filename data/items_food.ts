
import { ItemDef, ItemType, ItemCategory, FoodTag } from '../types';

export const FOOD_ITEMS: Record<string, ItemDef> = {
  // --- Meats (Slaughter Drops) ---
  [ItemType.CHICKEN_MEAT]: {
      type: ItemType.CHICKEN_MEAT, name: "鸡肉", category: ItemCategory.FOOD,
      buyPrice: 40, sellPrice: 12, nutrition: 8, iconName: 'Drumstick', tags: [FoodTag.MEAT, FoodTag.SOFT]
  },
  [ItemType.DUCK_MEAT]: {
      type: ItemType.DUCK_MEAT, name: "鸭肉", category: ItemCategory.FOOD,
      buyPrice: 50, sellPrice: 15, nutrition: 9, iconName: 'Drumstick', tags: [FoodTag.MEAT]
  },
  [ItemType.PORK]: {
      type: ItemType.PORK, name: "猪肉", category: ItemCategory.FOOD,
      buyPrice: 60, sellPrice: 18, nutrition: 12, iconName: 'Ham', tags: [FoodTag.MEAT, FoodTag.HEARTY]
  },
  [ItemType.BEEF]: {
      type: ItemType.BEEF, name: "牛肉", category: ItemCategory.FOOD,
      buyPrice: 80, sellPrice: 25, nutrition: 15, iconName: 'Beef', tags: [FoodTag.MEAT, FoodTag.HEARTY]
  },
  [ItemType.MUTTON]: {
      type: ItemType.MUTTON, name: "羊肉", category: ItemCategory.FOOD,
      buyPrice: 70, sellPrice: 20, nutrition: 12, iconName: 'Beef', tags: [FoodTag.MEAT]
  },

  // --- Products ---
  [ItemType.EGG]: {
    type: ItemType.EGG,
    name: "鸡蛋",
    category: ItemCategory.PRODUCT,
    buyPrice: 20, sellPrice: 5, nutrition: 5, description: "优质蛋白 (营养: 5)。", iconName: 'Egg',
    tags: [FoodTag.SOFT, FoodTag.MEAT]
  },
  [ItemType.EGG_PREM]: { 
    type: ItemType.EGG_PREM, name: "金蛋", category: ItemCategory.PRODUCT, buyPrice: 100, sellPrice: 50, nutrition: 15, iconName: 'Egg', rarity: 'RARE', tags: [FoodTag.FANCY, FoodTag.MEAT],
    baseItem: ItemType.EGG
  },
  [ItemType.MILK]: {
    type: ItemType.MILK,
    name: "牛奶",
    category: ItemCategory.PRODUCT,
    buyPrice: 50, sellPrice: 15, nutrition: 10, description: "液体黄金 (营养: 10)。", iconName: 'Milk',
    tags: [FoodTag.DAIRY, FoodTag.COLD]
  },
  [ItemType.MILK_PREM]: { 
    type: ItemType.MILK_PREM, name: "高脂牛奶", category: ItemCategory.PRODUCT, buyPrice: 150, sellPrice: 60, nutrition: 20, iconName: 'Milk', rarity: 'RARE', tags: [FoodTag.DAIRY, FoodTag.FANCY],
    baseItem: ItemType.MILK 
  },
  [ItemType.WOOL]: {
    type: ItemType.WOOL,
    name: "羊毛",
    category: ItemCategory.PRODUCT,
    buyPrice: 80, sellPrice: 20, iconName: 'Cloud'
  },
  [ItemType.WOOL_PREM]: { 
    type: ItemType.WOOL_PREM, name: "丝绸羊毛", category: ItemCategory.PRODUCT, buyPrice: 250, sellPrice: 100, iconName: 'Cloud', rarity: 'RARE',
    baseItem: ItemType.WOOL
  },
  [ItemType.TRUFFLE]: {
    type: ItemType.TRUFFLE,
    name: "松露",
    category: ItemCategory.PRODUCT,
    buyPrice: 200, sellPrice: 80, nutrition: 15, description: "极其昂贵的食材 (营养: 15)。", iconName: 'Cookie',
    tags: [FoodTag.FANCY, FoodTag.VEGGIE]
  },
  [ItemType.TRUFFLE_PREM]: { 
    type: ItemType.TRUFFLE_PREM, name: "白松露", category: ItemCategory.PRODUCT, buyPrice: 800, sellPrice: 400, nutrition: 40, iconName: 'Cookie', rarity: 'LEGENDARY', tags: [FoodTag.FANCY, FoodTag.VEGGIE],
    baseItem: ItemType.TRUFFLE 
  },
  [ItemType.DUCK_FEATHER]: { // Kept for legacy compatibility
    type: ItemType.DUCK_FEATHER,
    name: "鸭羽",
    category: ItemCategory.PRODUCT,
    buyPrice: 40, sellPrice: 10, iconName: 'Feather'
  },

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
      buyPrice: 150, sellPrice: 40, nutrition: 30, iconName: 'Flower2', rarity: 'UNCOMMON', tier: 2,
      baseItem: ItemType.HERB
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

  // --- PROCESSED FOOD / DRINKS (NEW) ---
  [ItemType.BREAD]: {
    type: ItemType.BREAD,
    name: "面包",
    category: ItemCategory.FOOD,
    description: "蓬松柔软的主食 (营养: 10)。",
    buyPrice: 80, sellPrice: 30, nutrition: 10, iconName: 'Croissant',
    tags: [FoodTag.STAPLE, FoodTag.SOFT]
  },
  [ItemType.CAKE]: {
    type: ItemType.CAKE,
    name: "蛋糕",
    category: ItemCategory.FOOD,
    description: "令人心情愉悦的甜点 (营养: 20)。",
    buyPrice: 200, sellPrice: 80, nutrition: 20, iconName: 'Cake',
    tags: [FoodTag.SWEET, FoodTag.SOFT, FoodTag.SNACK]
  },
  [ItemType.WHEAT_ALE]: {
    type: ItemType.WHEAT_ALE,
    name: "麦芽酒",
    category: ItemCategory.DRINK,
    description: "普通的酒，能回复心情，但喝多误事。",
    buyPrice: 100, sellPrice: 40, nutrition: 5, iconName: 'Beer',
    tags: [FoodTag.DRINK]
  },
  [ItemType.BERRY_WINE]: {
    type: ItemType.BERRY_WINE,
    name: "浆果甜酒",
    category: ItemCategory.DRINK,
    description: "深受大家喜爱的果酒。",
    buyPrice: 150, sellPrice: 60, nutrition: 5, iconName: 'Wine',
    tags: [FoodTag.DRINK, FoodTag.SWEET]
  },
  [ItemType.CORN_WHISKEY]: {
    type: ItemType.CORN_WHISKEY,
    name: "玉米威士忌",
    category: ItemCategory.DRINK,
    description: "烈酒，极易醉酒。",
    buyPrice: 300, sellPrice: 120, nutrition: 5, iconName: 'GlassWater',
    tags: [FoodTag.DRINK]
  },

  // --- Phase 1 Task 1: 游客消耗相关食品 ---
  [ItemType.BEER]: {
    type: ItemType.BEER,
    name: "啤酒",
    category: ItemCategory.DRINK,
    description: "清爽的麦酒，解渴又解乏。",
    buyPrice: 80, sellPrice: 30, nutrition: 4, iconName: 'Beer',
    tags: [FoodTag.DRINK]
  },
  [ItemType.COOKIE]: {
    type: ItemType.COOKIE,
    name: "饼干",
    category: ItemCategory.FOOD,
    description: "酥脆香甜的小点心 (营养: 6)。",
    buyPrice: 40, sellPrice: 12, nutrition: 6, iconName: 'Cookie',
    tags: [FoodTag.SWEET, FoodTag.SNACK, FoodTag.CRISPY]
  },
  [ItemType.FISH]: {
    type: ItemType.FISH,
    name: "鲜鱼",
    category: ItemCategory.FOOD,
    description: "新鲜的鱼，适合烹饪各种菜肴 (营养: 7)。",
    buyPrice: 70, sellPrice: 18, nutrition: 7, iconName: 'Fish',
    tags: [FoodTag.SEAFOOD, FoodTag.MEAT]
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
