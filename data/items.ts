
import { ItemDef, ItemType, ItemCategory } from '../types';

export const ITEMS: Record<string, ItemDef> = {
  // --- Basic Resources (T1) ---
  [ItemType.WOOD]: {
      type: ItemType.WOOD,
      name: "原木",
      category: ItemCategory.MATERIAL,
      description: "森林的基础产出，建筑材料。",
      buyPrice: 5,
      sellPrice: 1
  },
  [ItemType.STONE]: {
      type: ItemType.STONE,
      name: "石块",
      category: ItemCategory.MATERIAL,
      description: "开采自山脉，坚固的基础。",
      buyPrice: 5,
      sellPrice: 1
  },
  [ItemType.IRON_ORE]: {
      type: ItemType.IRON_ORE,
      name: "铁矿石",
      category: ItemCategory.MATERIAL,
      description: "重要的工业原料。",
      buyPrice: 15,
      sellPrice: 3
  },
  [ItemType.COAL]: {
      type: ItemType.COAL,
      name: "煤炭",
      category: ItemCategory.MATERIAL,
      description: "燃料。",
      buyPrice: 8,
      sellPrice: 2
  },
  [ItemType.FIBER]: {
      type: ItemType.FIBER,
      name: "植物纤维",
      category: ItemCategory.MATERIAL,
      description: "从草丛中获得。",
      buyPrice: 2,
      sellPrice: 0.5
  },
  [ItemType.BERRY]: {
      type: ItemType.BERRY,
      name: "野生浆果",
      category: ItemCategory.FOOD,
      description: "由于是野生的，味道一般。",
      buyPrice: 3,
      sellPrice: 1
  },
  [ItemType.HERB]: {
      type: ItemType.HERB,
      name: "草药",
      category: ItemCategory.MATERIAL,
      description: "具有药用价值。",
      buyPrice: 10,
      sellPrice: 4
  },

  // --- Processed & Manufactured (T2/T3) ---
  [ItemType.PLANK]: {
      type: ItemType.PLANK,
      name: "木板",
      category: ItemCategory.MATERIAL,
      description: "由原木加工而成，更高级的建材。",
      buyPrice: 15,
      sellPrice: 5 
  },
  [ItemType.WOODEN_TOOL]: {
      type: ItemType.WOODEN_TOOL,
      name: "木制工具",
      category: ItemCategory.CRAFTED,
      description: "粗糙但实用的工具。",
      buyPrice: 50,
      sellPrice: 25 
  },

  // --- Consumables ---
  [ItemType.FEED]: {
    type: ItemType.FEED,
    name: "饲料",
    category: ItemCategory.CONSUMABLE,
    description: "喂养动物的必需品。",
    buyPrice: 5,
    sellPrice: 2
  },
  [ItemType.FERTILIZER]: {
    type: ItemType.FERTILIZER,
    name: "化肥",
    category: ItemCategory.CONSUMABLE,
    description: "加速作物生长，持续3天。",
    buyPrice: 25,
    sellPrice: 5
  },

  // --- Seeds ---
  [ItemType.WHEAT_SEED]: {
    type: ItemType.WHEAT_SEED,
    name: "小麦种子",
    category: ItemCategory.SEED,
    description: "春天播种。",
    buyPrice: 10,
    sellPrice: 5,
  },
  [ItemType.CORN_SEED]: {
    type: ItemType.CORN_SEED,
    name: "玉米种子",
    category: ItemCategory.SEED,
    description: "产量稳定。",
    buyPrice: 20,
    sellPrice: 10
  },
  [ItemType.CARROT_SEED]: {
    type: ItemType.CARROT_SEED,
    name: "胡萝卜种子",
    category: ItemCategory.SEED,
    description: "生长快速。",
    buyPrice: 15,
    sellPrice: 8
  },

  // --- Crops (On Grid & In Inventory) ---
  [ItemType.WHEAT]: {
    type: ItemType.WHEAT,
    name: "小麦",
    category: ItemCategory.CROP,
    buyPrice: 999,
    sellPrice: 30,
    maxStages: 4, 
    daysToGrow: 3, 
    regrows: false,
    harvestItem: ItemType.WHEAT,
    harvestMin: 1,
    harvestMax: 2
  },
  [ItemType.CORN]: {
    type: ItemType.CORN,
    name: "玉米",
    category: ItemCategory.CROP,
    buyPrice: 999,
    sellPrice: 50,
    maxStages: 5,
    daysToGrow: 5,
    regrows: true,
    regrowDays: 3,
    harvestItem: ItemType.CORN,
    harvestMin: 1,
    harvestMax: 2
  },
  [ItemType.CARROT]: {
    type: ItemType.CARROT,
    name: "胡萝卜",
    category: ItemCategory.CROP,
    buyPrice: 999,
    sellPrice: 60,
    maxStages: 3, 
    daysToGrow: 3,
    regrows: false,
    harvestItem: ItemType.CARROT,
    harvestMin: 1,
    harvestMax: 1
  },

  // --- Animals ---
  [ItemType.CHICKEN]: {
    type: ItemType.CHICKEN,
    name: "母鸡",
    category: ItemCategory.ANIMAL,
    buyPrice: 200, 
    sellPrice: 100,
    maxStages: 3, 
    daysToGrow: 5,
    isAnimal: true,
    feedConsumption: 1,
    productItem: ItemType.EGG,
    productMin: 1,
    productMax: 2
  },
  [ItemType.DUCK]: {
    type: ItemType.DUCK,
    name: "鸭子",
    category: ItemCategory.ANIMAL,
    buyPrice: 350, 
    sellPrice: 175,
    maxStages: 3, 
    daysToGrow: 6,
    isAnimal: true,
    feedConsumption: 2,
    productItem: ItemType.DUCK_FEATHER,
    productMin: 1,
    productMax: 2
  },
  [ItemType.SHEEP]: {
    type: ItemType.SHEEP,
    name: "绵羊",
    category: ItemCategory.ANIMAL,
    buyPrice: 600,
    sellPrice: 300,
    maxStages: 4, 
    daysToGrow: 8,
    isAnimal: true,
    feedConsumption: 3,
    productItem: ItemType.WOOL,
    productMin: 1,
    productMax: 3
  },
  [ItemType.PIG]: {
    type: ItemType.PIG,
    name: "家猪",
    category: ItemCategory.ANIMAL,
    buyPrice: 1500,
    sellPrice: 750,
    maxStages: 4, 
    daysToGrow: 12,
    isAnimal: true,
    feedConsumption: 5,
    productItem: ItemType.TRUFFLE,
    productMin: 1,
    productMax: 1
  },
  [ItemType.COW]: {
    type: ItemType.COW,
    name: "奶牛",
    category: ItemCategory.ANIMAL,
    buyPrice: 1000,
    sellPrice: 500,
    maxStages: 4, 
    daysToGrow: 10,
    isAnimal: true,
    feedConsumption: 4,
    productItem: ItemType.MILK,
    productMin: 1,
    productMax: 2
  },

  // --- Products ---
  [ItemType.EGG]: {
    type: ItemType.EGG,
    name: "鸡蛋",
    category: ItemCategory.PRODUCT,
    buyPrice: 999,
    sellPrice: 40
  },
  [ItemType.DUCK_FEATHER]: {
    type: ItemType.DUCK_FEATHER,
    name: "鸭羽",
    category: ItemCategory.PRODUCT,
    buyPrice: 999,
    sellPrice: 65
  },
  [ItemType.WOOL]: {
    type: ItemType.WOOL,
    name: "羊毛",
    category: ItemCategory.PRODUCT,
    buyPrice: 999,
    sellPrice: 120
  },
  [ItemType.MILK]: {
    type: ItemType.MILK,
    name: "牛奶",
    category: ItemCategory.PRODUCT,
    buyPrice: 999,
    sellPrice: 200
  },
  [ItemType.TRUFFLE]: {
    type: ItemType.TRUFFLE,
    name: "松露",
    category: ItemCategory.PRODUCT,
    buyPrice: 999,
    sellPrice: 450
  }
};

export const registerItem = (def: ItemDef) => {
  ITEMS[def.type] = def;
};
