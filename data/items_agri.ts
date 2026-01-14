
import { ItemDef, ItemType, ItemCategory, FoodTag } from '../types';

export const AGRI_ITEMS: Record<string, ItemDef> = {
  [ItemType.BERRY]: {
      type: ItemType.BERRY,
      name: "野生浆果",
      category: ItemCategory.FOOD,
      description: "味道酸甜，适合当零食 (营养: 2)。",
      buyPrice: 10, sellPrice: 1, nutrition: 2, iconName: 'Cherry',
      tags: [FoodTag.SWEET, FoodTag.FRUIT, FoodTag.SNACK]
  },
  [ItemType.WHEAT]: {
    type: ItemType.WHEAT,
    name: "小麦",
    category: ItemCategory.CROP,
    buyPrice: 40, sellPrice: 8, nutrition: 4, 
    description: "基础主食 (营养: 4)。",
    maxStages: 4, daysToGrow: 3, regrows: false, harvestItem: ItemType.WHEAT, harvestMin: 2, harvestMax: 4, iconName: 'Wheat',
    tags: [FoodTag.STAPLE, FoodTag.VEGGIE]
  },
  [ItemType.CORN]: {
    type: ItemType.CORN,
    name: "玉米",
    category: ItemCategory.CROP,
    buyPrice: 60, sellPrice: 12, nutrition: 8, 
    description: "高热量作物，抗饿神器 (营养: 8)。",
    maxStages: 5, daysToGrow: 5, regrows: true, regrowDays: 3, harvestItem: ItemType.CORN, harvestMin: 2, harvestMax: 3, iconName: 'CloudSun',
    tags: [FoodTag.STAPLE, FoodTag.VEGGIE, FoodTag.SWEET]
  },
  [ItemType.CARROT]: {
    type: ItemType.CARROT,
    name: "胡萝卜",
    category: ItemCategory.CROP,
    buyPrice: 50, sellPrice: 10, nutrition: 5, 
    description: "营养均衡 (营养: 5)。",
    maxStages: 3, daysToGrow: 3, regrows: false, harvestItem: ItemType.CARROT, harvestMin: 2, harvestMax: 3, iconName: 'Carrot',
    tags: [FoodTag.VEGGIE, FoodTag.CRISPY]
  },
  [ItemType.YUCCA]: {
    type: ItemType.YUCCA,
    name: "丝兰",
    category: ItemCategory.MATERIAL,
    buyPrice: 80, sellPrice: 15,
    description: "坚韧的纤维来源。",
    maxStages: 3, daysToGrow: 4, regrows: true, regrowDays: 2, harvestItem: ItemType.FIBER, harvestMin: 2, harvestMax: 5, iconName: 'Sprout'
  },
  [ItemType.FIRE_PEPPER]: {
    type: ItemType.FIRE_PEPPER,
    name: "火焰椒",
    category: ItemCategory.CROP,
    buyPrice: 150, sellPrice: 35, nutrition: 2,
    description: "极辣的调味品，也可以御寒。",
    maxStages: 4, daysToGrow: 6, regrows: true, regrowDays: 3, harvestItem: ItemType.FIRE_PEPPER, harvestMin: 2, harvestMax: 4, iconName: 'Flame',
    tags: [FoodTag.SPICY, FoodTag.HOT, FoodTag.VEGGIE]
  },
  [ItemType.SNOW_LOTUS]: {
    type: ItemType.SNOW_LOTUS,
    name: "雪莲",
    category: ItemCategory.MEDICINE,
    buyPrice: 300, sellPrice: 80, nutrition: 20,
    description: "珍贵的药材，治疗效果极佳。",
    maxStages: 5, daysToGrow: 8, regrows: false, harvestItem: ItemType.SNOW_LOTUS, harvestMin: 1, harvestMax: 1, iconName: 'Flower',
    tags: [FoodTag.BITTER, FoodTag.COLD]
  },
  [ItemType.FROZEN_FRUIT]: {
    type: ItemType.FROZEN_FRUIT,
    name: "冰冻果",
    category: ItemCategory.FOOD,
    buyPrice: 120, sellPrice: 30, nutrition: 6,
    description: "自带冰镇效果的水果。",
    maxStages: 3, daysToGrow: 5, regrows: true, regrowDays: 3, harvestItem: ItemType.FROZEN_FRUIT, harvestMin: 2, harvestMax: 4, iconName: 'Snowflake',
    tags: [FoodTag.COLD, FoodTag.SWEET, FoodTag.FRUIT]
  },
  // Rare Crops
  [ItemType.FIRE_PEPPER_PREM]: {
      type: ItemType.FIRE_PEPPER_PREM,
      name: "熔岩椒",
      category: ItemCategory.CROP,
      description: "像吞下了一口岩浆，充满能量。",
      buyPrice: 1500, sellPrice: 400, nutrition: 8, iconName: 'Flame', rarity: 'RARE', tier: 2,
      tags: [FoodTag.SPICY, FoodTag.HOT, FoodTag.VEGGIE]
  },
  [ItemType.FIRE_PEPPER_ELITE]: {
      type: ItemType.FIRE_PEPPER_ELITE,
      name: "凤凰椒",
      category: ItemCategory.CROP,
      description: "传说中能让人重获新生的神话辣椒。",
      buyPrice: 9999, sellPrice: 2000, nutrition: 30, iconName: 'Flame', rarity: 'LEGENDARY', tier: 3,
      tags: [FoodTag.SPICY, FoodTag.HOT, FoodTag.FANCY]
  },
  [ItemType.SNOW_LOTUS_PREM]: {
      type: ItemType.SNOW_LOTUS_PREM,
      name: "冰晶莲",
      category: ItemCategory.MEDICINE,
      description: "通体透明，仿佛由纯冰雕刻而成。恢复 50 健康。",
      buyPrice: 2000, sellPrice: 800, nutrition: 50, iconName: 'Flower', rarity: 'RARE', tier: 2,
      tags: [FoodTag.COLD, FoodTag.BITTER]
  },
  [ItemType.SNOW_LOTUS_ELITE]: {
      type: ItemType.SNOW_LOTUS_ELITE,
      name: "永恒莲",
      category: ItemCategory.MEDICINE,
      description: "花瓣永远不会凋谢。恢复 100 健康。",
      buyPrice: 9999, sellPrice: 4000, nutrition: 100, iconName: 'Flower', rarity: 'LEGENDARY', tier: 3,
      tags: [FoodTag.COLD, FoodTag.FANCY]
  },
  [ItemType.FROZEN_FRUIT_PREM]: {
      type: ItemType.FROZEN_FRUIT_PREM,
      name: "绝对零度果",
      category: ItemCategory.FOOD,
      description: "吃下去连思维都会冻结片刻。",
      buyPrice: 1200, sellPrice: 300, nutrition: 15, iconName: 'Snowflake', rarity: 'RARE', tier: 2,
      tags: [FoodTag.COLD, FoodTag.SWEET, FoodTag.FRUIT]
  },
  [ItemType.FROZEN_FRUIT_ELITE]: {
      type: ItemType.FROZEN_FRUIT_ELITE,
      name: "冻时果",
      category: ItemCategory.FOOD,
      description: "封印了时间的果实，口感无与伦比。",
      buyPrice: 9999, sellPrice: 1500, nutrition: 50, iconName: 'Snowflake', rarity: 'LEGENDARY', tier: 3,
      tags: [FoodTag.COLD, FoodTag.SWEET, FoodTag.FRUIT, FoodTag.FANCY]
  },
  // Products
  [ItemType.EGG]: {
    type: ItemType.EGG,
    name: "鸡蛋",
    category: ItemCategory.PRODUCT,
    buyPrice: 20, sellPrice: 5, nutrition: 5, description: "优质蛋白 (营养: 5)。", iconName: 'Egg',
    tags: [FoodTag.SOFT, FoodTag.MEAT]
  },
  [ItemType.DUCK_FEATHER]: {
    type: ItemType.DUCK_FEATHER,
    name: "鸭羽",
    category: ItemCategory.PRODUCT,
    buyPrice: 40, sellPrice: 10, iconName: 'Feather'
  },
  [ItemType.WOOL]: {
    type: ItemType.WOOL,
    name: "羊毛",
    category: ItemCategory.PRODUCT,
    buyPrice: 80, sellPrice: 20, iconName: 'Cloud'
  },
  [ItemType.MILK]: {
    type: ItemType.MILK,
    name: "牛奶",
    category: ItemCategory.PRODUCT,
    buyPrice: 50, sellPrice: 15, nutrition: 10, description: "液体黄金 (营养: 10)。", iconName: 'Milk',
    tags: [FoodTag.DAIRY, FoodTag.COLD]
  },
  [ItemType.TRUFFLE]: {
    type: ItemType.TRUFFLE,
    name: "松露",
    category: ItemCategory.PRODUCT,
    buyPrice: 200, sellPrice: 80, nutrition: 15, description: "极其昂贵的食材 (营养: 15)。", iconName: 'Cookie',
    tags: [FoodTag.FANCY, FoodTag.VEGGIE]
  },
  // Premium Products (Placeholders)
  [ItemType.EGG_PREM]: { type: ItemType.EGG_PREM, name: "金蛋", category: ItemCategory.PRODUCT, buyPrice: 100, sellPrice: 50, nutrition: 15, iconName: 'Egg', rarity: 'RARE', tags: [FoodTag.FANCY, FoodTag.MEAT] },
  [ItemType.MILK_PREM]: { type: ItemType.MILK_PREM, name: "高脂牛奶", category: ItemCategory.PRODUCT, buyPrice: 150, sellPrice: 60, nutrition: 20, iconName: 'Milk', rarity: 'RARE', tags: [FoodTag.DAIRY, FoodTag.FANCY] },
  [ItemType.WOOL_PREM]: { type: ItemType.WOOL_PREM, name: "丝绸羊毛", category: ItemCategory.PRODUCT, buyPrice: 250, sellPrice: 100, iconName: 'Cloud', rarity: 'RARE' },
  [ItemType.TRUFFLE_PREM]: { type: ItemType.TRUFFLE_PREM, name: "白松露", category: ItemCategory.PRODUCT, buyPrice: 800, sellPrice: 400, nutrition: 40, iconName: 'Cookie', rarity: 'LEGENDARY', tags: [FoodTag.FANCY, FoodTag.VEGGIE] },
};
