
import { ItemDef, ItemType, ItemCategory, FoodTag } from '../types';

export const ITEMS: Record<string, ItemDef> = {
  // --- Basic Resources ---
  [ItemType.WOOD]: {
      type: ItemType.WOOD,
      name: "原木",
      category: ItemCategory.MATERIAL,
      description: "森林的基础产出，建筑材料。",
      buyPrice: 15, 
      sellPrice: 3,  
      iconName: 'Trees'
  },
  [ItemType.STONE]: {
      type: ItemType.STONE,
      name: "石块",
      category: ItemCategory.MATERIAL,
      description: "开采自山脉，坚固的基础。",
      buyPrice: 15, 
      sellPrice: 3,
      iconName: 'Box'
  },
  [ItemType.BERRY]: {
      type: ItemType.BERRY,
      name: "野生浆果",
      category: ItemCategory.FOOD,
      description: "味道酸甜，适合当零食 (营养: 2)。",
      buyPrice: 10, 
      sellPrice: 1, 
      nutrition: 2,
      iconName: 'Cherry',
      tags: [FoodTag.SWEET, FoodTag.FRUIT, FoodTag.SNACK]
  },
  [ItemType.WATER]: {
      type: ItemType.WATER,
      name: "淡水",
      category: ItemCategory.MATERIAL,
      description: "生命之源。",
      buyPrice: 5,
      sellPrice: 0,
      iconName: 'Droplets'
  },
  [ItemType.COAL]: {
      type: ItemType.COAL,
      name: "煤炭",
      category: ItemCategory.MATERIAL,
      description: "重要的燃料资源。",
      buyPrice: 30, 
      sellPrice: 8,
      iconName: 'Diamond'
  },
  [ItemType.IRON_ORE]: {
      type: ItemType.IRON_ORE,
      name: "铁矿石",
      category: ItemCategory.MATERIAL,
      description: "工业的基础。",
      buyPrice: 50,
      sellPrice: 12,
      iconName: 'Hexagon'
  },
  [ItemType.HERB]: {
      type: ItemType.HERB,
      name: "草药",
      category: ItemCategory.MEDICINE, 
      description: "具有药用价值，恢复 15 点健康。",
      buyPrice: 60,
      sellPrice: 15,
      nutrition: 15, 
      iconName: 'Flower2',
      tags: [FoodTag.BITTER]
  },
  [ItemType.FIBER]: {
      type: ItemType.FIBER,
      name: "纤维",
      category: ItemCategory.MATERIAL,
      description: "基础纺织原料。",
      buyPrice: 20,
      sellPrice: 4,
      iconName: 'Scroll'
  },
  [ItemType.MANURE]: {
      type: ItemType.MANURE,
      name: "粪便",
      category: ItemCategory.MATERIAL,
      description: "天然的有机物，气味难闻但可以堆肥。",
      buyPrice: 5,
      sellPrice: 0 
  },

  // --- Desert Evolution ---
  [ItemType.FIBER_PREM]: {
      type: ItemType.FIBER_PREM,
      name: "强韧纤维",
      category: ItemCategory.MATERIAL,
      description: "经过风沙淬炼的纤维，极其坚固。",
      buyPrice: 200, 
      sellPrice: 40,
      iconName: 'Scroll',
      rarity: 'UNCOMMON',
      tier: 2
  },
  [ItemType.FIBER_ELITE]: {
      type: ItemType.FIBER_ELITE,
      name: "金丝纤维",
      category: ItemCategory.MATERIAL,
      description: "闪耀着金色光芒的顶级材料，极其罕见。",
      buyPrice: 9999, 
      sellPrice: 300,
      iconName: 'Scroll',
      rarity: 'RARE',
      tier: 3
  },
  [ItemType.FIRE_PEPPER_PREM]: {
      type: ItemType.FIRE_PEPPER_PREM,
      name: "熔岩椒",
      category: ItemCategory.CROP,
      description: "像吞下了一口岩浆，充满能量。",
      buyPrice: 1500,
      sellPrice: 400,
      nutrition: 8,
      iconName: 'Flame',
      rarity: 'RARE',
      tier: 2,
      tags: [FoodTag.SPICY, FoodTag.HOT, FoodTag.VEGGIE]
  },
  [ItemType.FIRE_PEPPER_ELITE]: {
      type: ItemType.FIRE_PEPPER_ELITE,
      name: "凤凰椒",
      category: ItemCategory.CROP,
      description: "传说中能让人重获新生的神话辣椒。",
      buyPrice: 9999,
      sellPrice: 2000,
      nutrition: 30,
      iconName: 'Flame',
      rarity: 'LEGENDARY',
      tier: 3,
      tags: [FoodTag.SPICY, FoodTag.HOT, FoodTag.FANCY]
  },

  // --- Snow Evolution ---
  [ItemType.SNOW_LOTUS_PREM]: {
      type: ItemType.SNOW_LOTUS_PREM,
      name: "冰晶莲",
      category: ItemCategory.MEDICINE,
      description: "通体透明，仿佛由纯冰雕刻而成。恢复 50 健康。",
      buyPrice: 2000,
      sellPrice: 800,
      nutrition: 50,
      iconName: 'Flower',
      rarity: 'RARE',
      tier: 2,
      tags: [FoodTag.COLD, FoodTag.BITTER]
  },
  [ItemType.SNOW_LOTUS_ELITE]: {
      type: ItemType.SNOW_LOTUS_ELITE,
      name: "永恒莲",
      category: ItemCategory.MEDICINE,
      description: "花瓣永远不会凋谢。恢复 100 健康。",
      buyPrice: 9999,
      sellPrice: 4000,
      nutrition: 100,
      iconName: 'Flower',
      rarity: 'LEGENDARY',
      tier: 3,
      tags: [FoodTag.COLD, FoodTag.FANCY]
  },
  [ItemType.FROZEN_FRUIT_PREM]: {
      type: ItemType.FROZEN_FRUIT_PREM,
      name: "绝对零度果",
      category: ItemCategory.FOOD,
      description: "吃下去连思维都会冻结片刻。",
      buyPrice: 1200,
      sellPrice: 300,
      nutrition: 15,
      iconName: 'Snowflake',
      rarity: 'RARE',
      tier: 2,
      tags: [FoodTag.COLD, FoodTag.SWEET, FoodTag.FRUIT]
  },
  [ItemType.FROZEN_FRUIT_ELITE]: {
      type: ItemType.FROZEN_FRUIT_ELITE,
      name: "冻时果",
      category: ItemCategory.FOOD,
      description: "封印了时间的果实，口感无与伦比。",
      buyPrice: 9999,
      sellPrice: 1500,
      nutrition: 50,
      iconName: 'Snowflake',
      rarity: 'LEGENDARY',
      tier: 3,
      tags: [FoodTag.COLD, FoodTag.SWEET, FoodTag.FRUIT, FoodTag.FANCY]
  },

  // --- Consumables ---
  [ItemType.FEED]: {
    type: ItemType.FEED,
    name: "饲料",
    category: ItemCategory.CONSUMABLE,
    description: "喂养动物的必需品。",
    buyPrice: 12,
    sellPrice: 3,
    iconName: 'Cookie'
  },
  [ItemType.FERTILIZER]: {
    type: ItemType.FERTILIZER,
    name: "化肥",
    category: ItemCategory.CONSUMABLE,
    description: "加速作物生长，持续3天。",
    buyPrice: 50, 
    sellPrice: 10,
    iconName: 'FlaskConical'
  },

  // --- Medicines ---
  [ItemType.HERB_PREM]: {
      type: ItemType.HERB_PREM,
      name: "优选草药",
      category: ItemCategory.MEDICINE,
      description: "精心培育的草药，恢复 30 点健康。",
      buyPrice: 150,
      sellPrice: 40,
      nutrition: 30,
      iconName: 'Flower2',
      rarity: 'UNCOMMON',
      tier: 2
  },
  [ItemType.POTION]: {
      type: ItemType.POTION,
      name: "生命药水",
      category: ItemCategory.MEDICINE,
      description: "炼金术的产物，瞬间恢复 80 点健康。",
      buyPrice: 500,
      sellPrice: 150,
      nutrition: 80,
      iconName: 'FlaskRound',
      rarity: 'RARE',
      tier: 3
  },

  // --- Seeds ---
  [ItemType.WHEAT_SEED]: {
    type: ItemType.WHEAT_SEED,
    name: "小麦种子",
    category: ItemCategory.SEED,
    description: "春天播种。",
    buyPrice: 15,
    sellPrice: 2,
    iconName: 'Sprout'
  },
  [ItemType.CORN_SEED]: {
    type: ItemType.CORN_SEED,
    name: "玉米种子",
    category: ItemCategory.SEED,
    description: "产量稳定。",
    buyPrice: 30,
    sellPrice: 5,
    iconName: 'Sprout'
  },
  [ItemType.CARROT_SEED]: {
    type: ItemType.CARROT_SEED,
    name: "胡萝卜种子",
    category: ItemCategory.SEED,
    description: "生长快速。",
    buyPrice: 25,
    sellPrice: 4,
    iconName: 'Sprout'
  },
  [ItemType.YUCCA_SEED]: {
    type: ItemType.YUCCA_SEED,
    name: "丝兰种子",
    category: ItemCategory.SEED,
    description: "适合荒漠地形，耐旱。",
    buyPrice: 40,
    sellPrice: 8,
    iconName: 'Sprout'
  },
  [ItemType.PEPPER_SEED]: {
    type: ItemType.PEPPER_SEED,
    name: "火焰椒种子",
    category: ItemCategory.SEED,
    description: "荒漠特产，辛辣。",
    buyPrice: 60,
    sellPrice: 10,
    iconName: 'Flame'
  },
  [ItemType.LOTUS_SEED]: {
    type: ItemType.LOTUS_SEED,
    name: "雪莲种子",
    category: ItemCategory.SEED,
    description: "只能在雪地生长，珍贵药材。",
    buyPrice: 150,
    sellPrice: 30,
    iconName: 'Snowflake'
  },
  [ItemType.FROZEN_SEED]: {
    type: ItemType.FROZEN_SEED,
    name: "冰冻果种子",
    category: ItemCategory.SEED,
    description: "耐寒植物，果实冰爽。",
    buyPrice: 100,
    sellPrice: 20,
    iconName: 'Snowflake'
  },

  // --- Crops ---
  [ItemType.WHEAT]: {
    type: ItemType.WHEAT,
    name: "小麦",
    category: ItemCategory.CROP,
    buyPrice: 40, 
    sellPrice: 8, 
    nutrition: 4, 
    description: "基础主食 (营养: 4)。",
    maxStages: 4, 
    daysToGrow: 3, 
    regrows: false,
    harvestItem: ItemType.WHEAT,
    harvestMin: 2,
    harvestMax: 4,
    iconName: 'Wheat',
    tags: [FoodTag.STAPLE, FoodTag.VEGGIE]
  },
  [ItemType.CORN]: {
    type: ItemType.CORN,
    name: "玉米",
    category: ItemCategory.CROP,
    buyPrice: 60,
    sellPrice: 12,
    nutrition: 8, 
    description: "高热量作物，抗饿神器 (营养: 8)。",
    maxStages: 5,
    daysToGrow: 5,
    regrows: true,
    regrowDays: 3,
    harvestItem: ItemType.CORN,
    harvestMin: 2,
    harvestMax: 3,
    iconName: 'CloudSun',
    tags: [FoodTag.STAPLE, FoodTag.VEGGIE, FoodTag.SWEET]
  },
  [ItemType.CARROT]: {
    type: ItemType.CARROT,
    name: "胡萝卜",
    category: ItemCategory.CROP,
    buyPrice: 50,
    sellPrice: 10,
    nutrition: 5, 
    description: "营养均衡 (营养: 5)。",
    maxStages: 3, 
    daysToGrow: 3,
    regrows: false,
    harvestItem: ItemType.CARROT,
    harvestMin: 2,
    harvestMax: 3,
    iconName: 'Carrot',
    tags: [FoodTag.VEGGIE, FoodTag.CRISPY]
  },
  [ItemType.YUCCA]: {
    type: ItemType.YUCCA,
    name: "丝兰",
    category: ItemCategory.MATERIAL,
    buyPrice: 80,
    sellPrice: 15,
    description: "坚韧的纤维来源。",
    maxStages: 3,
    daysToGrow: 4,
    regrows: true,
    regrowDays: 2,
    harvestItem: ItemType.FIBER,
    harvestMin: 2,
    harvestMax: 5,
    iconName: 'Sprout'
  },
  [ItemType.FIRE_PEPPER]: {
    type: ItemType.FIRE_PEPPER,
    name: "火焰椒",
    category: ItemCategory.CROP,
    buyPrice: 150,
    sellPrice: 35,
    nutrition: 2,
    description: "极辣的调味品，也可以御寒。",
    maxStages: 4,
    daysToGrow: 6,
    regrows: true,
    regrowDays: 3,
    harvestItem: ItemType.FIRE_PEPPER,
    harvestMin: 2,
    harvestMax: 4,
    iconName: 'Flame',
    tags: [FoodTag.SPICY, FoodTag.HOT, FoodTag.VEGGIE]
  },
  [ItemType.SNOW_LOTUS]: {
    type: ItemType.SNOW_LOTUS,
    name: "雪莲",
    category: ItemCategory.MEDICINE,
    buyPrice: 300,
    sellPrice: 80,
    nutrition: 20,
    description: "珍贵的药材，治疗效果极佳。",
    maxStages: 5,
    daysToGrow: 8,
    regrows: false,
    harvestItem: ItemType.SNOW_LOTUS,
    harvestMin: 1,
    harvestMax: 1,
    iconName: 'Flower',
    tags: [FoodTag.BITTER, FoodTag.COLD]
  },
  [ItemType.FROZEN_FRUIT]: {
    type: ItemType.FROZEN_FRUIT,
    name: "冰冻果",
    category: ItemCategory.FOOD,
    buyPrice: 120,
    sellPrice: 30,
    nutrition: 6,
    description: "自带冰镇效果的水果。",
    maxStages: 3,
    daysToGrow: 5,
    regrows: true,
    regrowDays: 3,
    harvestItem: ItemType.FROZEN_FRUIT,
    harvestMin: 2,
    harvestMax: 4,
    iconName: 'Snowflake',
    tags: [FoodTag.COLD, FoodTag.SWEET, FoodTag.FRUIT]
  },

  // --- Animals ---
  [ItemType.CHICKEN]: {
    type: ItemType.CHICKEN,
    name: "母鸡",
    category: ItemCategory.ANIMAL,
    buyPrice: 300, 
    sellPrice: 80,
    maxStages: 3, 
    daysToGrow: 5,
    isAnimal: true,
    feedConsumption: 1,
    productItem: ItemType.EGG,
    productMin: 1,
    productMax: 2,
    iconName: 'Bird'
  },
  [ItemType.DUCK]: {
    type: ItemType.DUCK,
    name: "鸭子",
    category: ItemCategory.ANIMAL,
    buyPrice: 450, 
    sellPrice: 120,
    maxStages: 3, 
    daysToGrow: 6,
    isAnimal: true,
    feedConsumption: 2,
    productItem: ItemType.DUCK_FEATHER,
    productMin: 1,
    productMax: 2,
    iconName: 'Bird'
  },
  [ItemType.SHEEP]: {
    type: ItemType.SHEEP,
    name: "绵羊",
    category: ItemCategory.ANIMAL,
    buyPrice: 800,
    sellPrice: 250,
    maxStages: 4, 
    daysToGrow: 8,
    isAnimal: true,
    feedConsumption: 3,
    productItem: ItemType.WOOL,
    productMin: 1,
    productMax: 3,
    iconName: 'Smile'
  },
  [ItemType.PIG]: {
    type: ItemType.PIG,
    name: "家猪",
    category: ItemCategory.ANIMAL,
    buyPrice: 1800,
    sellPrice: 600,
    maxStages: 4, 
    daysToGrow: 12,
    isAnimal: true,
    feedConsumption: 5,
    productItem: ItemType.TRUFFLE,
    productMin: 1,
    productMax: 1,
    iconName: 'Smile'
  },
  [ItemType.COW]: {
    type: ItemType.COW,
    name: "奶牛",
    category: ItemCategory.ANIMAL,
    buyPrice: 1500,
    sellPrice: 400,
    maxStages: 4, 
    daysToGrow: 10,
    isAnimal: true,
    feedConsumption: 4,
    productItem: ItemType.MILK,
    productMin: 2,
    productMax: 3,
    iconName: 'Smile'
  },

  // --- Products ---
  [ItemType.EGG]: {
    type: ItemType.EGG,
    name: "鸡蛋",
    category: ItemCategory.PRODUCT,
    buyPrice: 20,
    sellPrice: 5,
    nutrition: 5,
    description: "优质蛋白 (营养: 5)。",
    iconName: 'Egg',
    tags: [FoodTag.SOFT, FoodTag.MEAT] // MEAT as protein substitute for now
  },
  [ItemType.DUCK_FEATHER]: {
    type: ItemType.DUCK_FEATHER,
    name: "鸭羽",
    category: ItemCategory.PRODUCT,
    buyPrice: 40,
    sellPrice: 10,
    iconName: 'Feather'
  },
  [ItemType.WOOL]: {
    type: ItemType.WOOL,
    name: "羊毛",
    category: ItemCategory.PRODUCT,
    buyPrice: 80,
    sellPrice: 20,
    iconName: 'Cloud'
  },
  [ItemType.MILK]: {
    type: ItemType.MILK,
    name: "牛奶",
    category: ItemCategory.PRODUCT,
    buyPrice: 50,
    sellPrice: 15,
    nutrition: 10, 
    description: "液体黄金 (营养: 10)。",
    iconName: 'Milk',
    tags: [FoodTag.DAIRY, FoodTag.COLD]
  },
  [ItemType.TRUFFLE]: {
    type: ItemType.TRUFFLE,
    name: "松露",
    category: ItemCategory.PRODUCT,
    buyPrice: 200,
    sellPrice: 80,
    nutrition: 15, 
    description: "极其昂贵的食材 (营养: 15)。",
    iconName: 'Cookie',
    tags: [FoodTag.FANCY, FoodTag.VEGGIE]
  },

  // --- BAITS ---
  [ItemType.DOUGH_BAIT]: {
    type: ItemType.DOUGH_BAIT,
    name: "面团饵",
    category: ItemCategory.BAIT,
    description: "普通的面团，草鱼的最爱。",
    buyPrice: 15,
    sellPrice: 2,
    iconName: 'Cookie'
  },
  [ItemType.WORM_BAIT]: {
    type: ItemType.WORM_BAIT,
    name: "红虫饵",
    category: ItemCategory.BAIT,
    description: "鲜活的虫饵，容易钓到鲈鱼。",
    buyPrice: 30,
    sellPrice: 5,
    iconName: 'Bug'
  },
  [ItemType.STINKY_BAIT]: {
    type: ItemType.STINKY_BAIT,
    name: "腥味饵",
    category: ItemCategory.BAIT,
    description: "气味刺鼻，但螃蟹无法抗拒。",
    buyPrice: 50,
    sellPrice: 10,
    iconName: 'Biohazard'
  },

  // --- FISH ---
  [ItemType.GRASS_CARP]: {
    type: ItemType.GRASS_CARP,
    name: "草鱼",
    category: ItemCategory.FOOD,
    description: "肉质鲜嫩的淡水鱼 (营养: 6)。",
    buyPrice: 60,
    sellPrice: 12,
    nutrition: 6,
    iconName: 'Fish',
    tags: [FoodTag.SEAFOOD, FoodTag.MEAT]
  },
  [ItemType.BASS]: {
    type: ItemType.BASS,
    name: "鲈鱼",
    category: ItemCategory.FOOD,
    description: "凶猛的掠食性鱼类 (营养: 8)。",
    buyPrice: 100,
    sellPrice: 25,
    nutrition: 8,
    iconName: 'Fish',
    tags: [FoodTag.SEAFOOD, FoodTag.MEAT]
  },
  [ItemType.CRAB]: {
    type: ItemType.CRAB,
    name: "螃蟹",
    category: ItemCategory.FOOD,
    description: "横行霸道的美味 (营养: 5)。",
    buyPrice: 150,
    sellPrice: 40,
    nutrition: 5,
    iconName: 'Bug',
    tags: [FoodTag.SEAFOOD, FoodTag.MEAT, FoodTag.CRISPY]
  },

  // --- CUISINE PLACEHOLDERS (Will be populated by DB or Generator) ---
  [ItemType.CUISINE_VEG_SOUP]: {
      type: ItemType.CUISINE_VEG_SOUP,
      name: "田园蔬菜汤",
      category: ItemCategory.CUISINE,
      buyPrice: 50,
      sellPrice: 20,
      nutrition: 15,
      iconName: 'Soup',
      description: "温暖人心的简单汤品。",
      tags: [FoodTag.SOUP, FoodTag.HOT, FoodTag.VEGGIE]
  },
  [ItemType.CUISINE_STEAK]: {
      type: ItemType.CUISINE_STEAK,
      name: "香煎牛排",
      category: ItemCategory.CUISINE,
      buyPrice: 300,
      sellPrice: 150,
      nutrition: 40,
      iconName: 'Utensils',
      description: "滋滋作响的高级美味。",
      tags: [FoodTag.MEAT, FoodTag.HOT, FoodTag.FANCY]
  }
};

export const registerItem = (def: ItemDef) => {
  ITEMS[def.type] = def;
};

export const overrideItems = (newItems: Record<string, ItemDef>) => {
    Object.assign(ITEMS, newItems);
};
