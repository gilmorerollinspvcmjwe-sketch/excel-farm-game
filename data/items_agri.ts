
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
  [ItemType.BERRY_PREM]: {
      type: ItemType.BERRY_PREM,
      name: "香甜草莓",
      category: ItemCategory.FOOD,
      description: "比普通浆果大三倍，果汁四溢。",
      buyPrice: 999, sellPrice: 5, nutrition: 5, iconName: 'Cherry', rarity: 'UNCOMMON', tier: 2,
      baseItem: ItemType.BERRY
  },
  
  [ItemType.WHEAT]: {
    type: ItemType.WHEAT,
    name: "小麦",
    category: ItemCategory.CROP,
    buyPrice: 40, sellPrice: 8, nutrition: 4, 
    description: "凉爽季节生长最佳。 (适宜 5~25°C)",
    maxStages: 4, daysToGrow: 3, regrows: false, harvestItem: ItemType.WHEAT, harvestMin: 2, harvestMax: 4, iconName: 'Wheat',
    tags: [FoodTag.STAPLE, FoodTag.VEGGIE],
    tempConfig: { optimal: [5, 25], tolerance: [-5, 30] }
  },
  [ItemType.WHEAT_PREM]: {
    type: ItemType.WHEAT_PREM,
    name: "硬质红麦",
    category: ItemCategory.CROP,
    description: "色泽金黄，蛋白质含量极高，面点师的最爱。",
    buyPrice: 999, sellPrice: 75, nutrition: 8, iconName: 'Wheat', rarity: 'UNCOMMON', tier: 2,
    baseItem: ItemType.WHEAT,
    tempConfig: { optimal: [5, 25], tolerance: [-5, 30] }
  },

  [ItemType.CORN]: {
    type: ItemType.CORN,
    name: "玉米",
    category: ItemCategory.CROP,
    buyPrice: 60, sellPrice: 12, nutrition: 8, 
    description: "喜热作物。 (适宜 20~35°C)",
    maxStages: 5, daysToGrow: 5, regrows: true, regrowDays: 3, harvestItem: ItemType.CORN, harvestMin: 2, harvestMax: 3, iconName: 'CloudSun',
    tags: [FoodTag.STAPLE, FoodTag.VEGGIE, FoodTag.SWEET],
    tempConfig: { optimal: [20, 35], tolerance: [10, 40] }
  },
  [ItemType.CORN_PREM]: {
    type: ItemType.CORN_PREM,
    name: "甜糯玉米",
    category: ItemCategory.CROP,
    description: "甚至可以直接生吃，甜度爆表。",
    buyPrice: 999, sellPrice: 125, nutrition: 12, iconName: 'CloudSun', rarity: 'UNCOMMON', tier: 2,
    baseItem: ItemType.CORN,
    tempConfig: { optimal: [20, 35], tolerance: [10, 40] }
  },

  [ItemType.CARROT]: {
    type: ItemType.CARROT,
    name: "胡萝卜",
    category: ItemCategory.CROP,
    buyPrice: 50, sellPrice: 10, nutrition: 5, 
    description: "适应力强，较耐寒。 (适宜 10~25°C)",
    maxStages: 3, daysToGrow: 3, regrows: false, harvestItem: ItemType.CARROT, harvestMin: 2, harvestMax: 3, iconName: 'Carrot',
    tags: [FoodTag.VEGGIE, FoodTag.CRISPY],
    tempConfig: { optimal: [10, 25], tolerance: [0, 30] }
  },
  [ItemType.CARROT_PREM]: {
    type: ItemType.CARROT_PREM,
    name: "雪参胡萝卜",
    category: ItemCategory.CROP,
    description: "根须像人参一样，据说非常滋补。",
    buyPrice: 999, sellPrice: 150, nutrition: 10, iconName: 'Carrot', rarity: 'UNCOMMON', tier: 2,
    baseItem: ItemType.CARROT,
    tempConfig: { optimal: [10, 25], tolerance: [0, 30] }
  },

  // --- Phase 1 Task 1: 游客消耗相关作物 ---
  [ItemType.CABBAGE]: {
    type: ItemType.CABBAGE,
    name: "卷心菜",
    category: ItemCategory.CROP,
    buyPrice: 40, sellPrice: 8, nutrition: 4,
    description: "层层包裹的美味，沙拉和炖菜的好材料。 (适宜 10~20°C)",
    maxStages: 3, daysToGrow: 4, regrows: false, harvestItem: ItemType.CABBAGE, harvestMin: 1, harvestMax: 2, iconName: 'Circle',
    tags: [FoodTag.VEGGIE, FoodTag.CRISPY],
    tempConfig: { optimal: [10, 20], tolerance: [0, 25] }
  },

  [ItemType.YUCCA]: {
    type: ItemType.YUCCA,
    name: "丝兰",
    category: ItemCategory.MATERIAL,
    buyPrice: 80, sellPrice: 15,
    description: "坚韧的纤维来源。耐热。",
    maxStages: 3, daysToGrow: 4, regrows: true, regrowDays: 2, harvestItem: ItemType.FIBER, harvestMin: 2, harvestMax: 5, iconName: 'Sprout',
    tempConfig: { optimal: [20, 40], tolerance: [5, 45] }
  },
  [ItemType.COTTON]: {
    type: ItemType.COTTON,
    name: "棉花",
    category: ItemCategory.MATERIAL,
    buyPrice: 100, sellPrice: 20,
    description: "白色的软金。喜温。",
    maxStages: 4, daysToGrow: 5, regrows: false, harvestItem: ItemType.COTTON, harvestMin: 2, harvestMax: 3, iconName: 'Cloud',
    tempConfig: { optimal: [20, 30], tolerance: [10, 35] }
  },

  [ItemType.FIRE_PEPPER]: {
    type: ItemType.FIRE_PEPPER,
    name: "火焰椒",
    category: ItemCategory.CROP,
    buyPrice: 150, sellPrice: 35, nutrition: 2,
    description: "极辣的调味品。非高温不长。 (适宜 25~45°C)",
    maxStages: 4, daysToGrow: 6, regrows: true, regrowDays: 3, harvestItem: ItemType.FIRE_PEPPER, harvestMin: 2, harvestMax: 4, iconName: 'Flame',
    tags: [FoodTag.SPICY, FoodTag.HOT, FoodTag.VEGGIE],
    tempConfig: { optimal: [25, 45], tolerance: [15, 50] }
  },
  [ItemType.FIRE_PEPPER_PREM]: {
      type: ItemType.FIRE_PEPPER_PREM,
      name: "熔岩椒",
      category: ItemCategory.CROP,
      description: "像吞下了一口岩浆，充满能量。",
      buyPrice: 1500, sellPrice: 400, nutrition: 8, iconName: 'Flame', rarity: 'RARE', tier: 2,
      tags: [FoodTag.SPICY, FoodTag.HOT, FoodTag.VEGGIE],
      baseItem: ItemType.FIRE_PEPPER,
      tempConfig: { optimal: [25, 45], tolerance: [15, 50] }
  },
  [ItemType.FIRE_PEPPER_ELITE]: {
      type: ItemType.FIRE_PEPPER_ELITE,
      name: "凤凰椒",
      category: ItemCategory.CROP,
      description: "传说中能让人重获新生的神话辣椒。",
      buyPrice: 9999, sellPrice: 2000, nutrition: 30, iconName: 'Flame', rarity: 'LEGENDARY', tier: 3,
      tags: [FoodTag.SPICY, FoodTag.HOT, FoodTag.FANCY],
      baseItem: ItemType.FIRE_PEPPER_PREM,
      tempConfig: { optimal: [25, 45], tolerance: [15, 50] }
  },

  [ItemType.SNOW_LOTUS]: {
    type: ItemType.SNOW_LOTUS,
    name: "雪莲",
    category: ItemCategory.MEDICINE,
    buyPrice: 300, sellPrice: 80, nutrition: 20,
    description: "极寒之地的珍宝。 (适宜 -20~0°C)",
    maxStages: 5, daysToGrow: 8, regrows: false, harvestItem: ItemType.SNOW_LOTUS, harvestMin: 1, harvestMax: 1, iconName: 'Flower',
    tags: [FoodTag.BITTER, FoodTag.COLD],
    tempConfig: { optimal: [-20, 0], tolerance: [-30, 5] }
  },
  [ItemType.SNOW_LOTUS_PREM]: {
      type: ItemType.SNOW_LOTUS_PREM,
      name: "冰晶莲",
      category: ItemCategory.MEDICINE,
      description: "通体透明，仿佛由纯冰雕刻而成。恢复 50 健康。",
      buyPrice: 2000, sellPrice: 800, nutrition: 50, iconName: 'Flower', rarity: 'RARE', tier: 2,
      tags: [FoodTag.COLD, FoodTag.BITTER],
      baseItem: ItemType.SNOW_LOTUS,
      tempConfig: { optimal: [-20, 0], tolerance: [-30, 5] }
  },
  [ItemType.SNOW_LOTUS_ELITE]: {
      type: ItemType.SNOW_LOTUS_ELITE,
      name: "永恒莲",
      category: ItemCategory.MEDICINE,
      description: "花瓣永远不会凋谢。恢复 100 健康。",
      buyPrice: 9999, sellPrice: 4000, nutrition: 100, iconName: 'Flower', rarity: 'LEGENDARY', tier: 3,
      tags: [FoodTag.COLD, FoodTag.FANCY],
      baseItem: ItemType.SNOW_LOTUS_PREM,
      tempConfig: { optimal: [-20, 0], tolerance: [-30, 5] }
  },

  [ItemType.FROZEN_FRUIT]: {
    type: ItemType.FROZEN_FRUIT,
    name: "冰冻果",
    category: ItemCategory.FOOD,
    buyPrice: 120, sellPrice: 30, nutrition: 6,
    description: "自带冰镇效果的水果。 (适宜 -10~10°C)",
    maxStages: 3, daysToGrow: 5, regrows: true, regrowDays: 3, harvestItem: ItemType.FROZEN_FRUIT, harvestMin: 2, harvestMax: 4, iconName: 'Snowflake',
    tags: [FoodTag.COLD, FoodTag.SWEET, FoodTag.FRUIT],
    tempConfig: { optimal: [-10, 10], tolerance: [-20, 15] }
  },
  [ItemType.FROZEN_FRUIT_PREM]: {
      type: ItemType.FROZEN_FRUIT_PREM,
      name: "绝对零度果",
      category: ItemCategory.FOOD,
      description: "吃下去连思维都会冻结片刻。",
      buyPrice: 1200, sellPrice: 300, nutrition: 15, iconName: 'Snowflake', rarity: 'RARE', tier: 2,
      tags: [FoodTag.COLD, FoodTag.SWEET, FoodTag.FRUIT],
      baseItem: ItemType.FROZEN_FRUIT,
      tempConfig: { optimal: [-10, 10], tolerance: [-20, 15] }
  },
  [ItemType.FROZEN_FRUIT_ELITE]: {
      type: ItemType.FROZEN_FRUIT_ELITE,
      name: "冻时果",
      category: ItemCategory.FOOD,
      description: "封印了时间的果实，口感无与伦比。",
      buyPrice: 9999, sellPrice: 1500, nutrition: 50, iconName: 'Snowflake', rarity: 'LEGENDARY', tier: 3,
      tags: [FoodTag.COLD, FoodTag.SWEET, FoodTag.FRUIT, FoodTag.FANCY],
      baseItem: ItemType.FROZEN_FRUIT_PREM,
      tempConfig: { optimal: [-10, 10], tolerance: [-20, 15] }
  },
};
