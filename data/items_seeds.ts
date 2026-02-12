
import { ItemDef, ItemType, ItemCategory, TerrainType } from '../types';

export const SEED_ITEMS: Record<string, ItemDef> = {
  [ItemType.WHEAT_SEED]: {
    type: ItemType.WHEAT_SEED,
    name: "小麦种子",
    category: ItemCategory.SEED,
    description: "春天播种。",
    buyPrice: 15, sellPrice: 2, iconName: 'Sprout',
    plantConfig: {
        resultItemId: ItemType.WHEAT,
        allowedTerrains: [TerrainType.PLAINS]
    }
  },
  [ItemType.CORN_SEED]: {
    type: ItemType.CORN_SEED,
    name: "玉米种子",
    category: ItemCategory.SEED,
    description: "产量稳定。",
    buyPrice: 30, sellPrice: 5, iconName: 'Sprout',
    plantConfig: {
        resultItemId: ItemType.CORN,
        allowedTerrains: [TerrainType.PLAINS]
    }
  },
  [ItemType.CARROT_SEED]: {
    type: ItemType.CARROT_SEED,
    name: "胡萝卜种子",
    category: ItemCategory.SEED,
    description: "生长快速。",
    buyPrice: 25, sellPrice: 4, iconName: 'Sprout',
    plantConfig: {
        resultItemId: ItemType.CARROT,
        allowedTerrains: [TerrainType.PLAINS]
    }
  },
  [ItemType.COTTON_SEED]: {
    type: ItemType.COTTON_SEED,
    name: "棉花种子",
    category: ItemCategory.SEED,
    description: "经济作物，用于纺织。",
    buyPrice: 35, sellPrice: 6, iconName: 'Cloud',
    plantConfig: {
        resultItemId: ItemType.COTTON,
        allowedTerrains: [TerrainType.PLAINS]
    }
  },
  [ItemType.YUCCA_SEED]: {
    type: ItemType.YUCCA_SEED,
    name: "丝兰种子",
    category: ItemCategory.SEED,
    description: "适合荒漠地形，耐旱。",
    buyPrice: 40, sellPrice: 8, iconName: 'Sprout',
    plantConfig: {
        resultItemId: ItemType.YUCCA,
        allowedTerrains: [TerrainType.DESERT]
    }
  },
  [ItemType.PEPPER_SEED]: {
    type: ItemType.PEPPER_SEED,
    name: "火焰椒种子",
    category: ItemCategory.SEED,
    description: "荒漠特产，辛辣。",
    buyPrice: 60, sellPrice: 10, iconName: 'Flame',
    plantConfig: {
        resultItemId: ItemType.FIRE_PEPPER,
        allowedTerrains: [TerrainType.DESERT]
    }
  },
  [ItemType.LOTUS_SEED]: {
    type: ItemType.LOTUS_SEED,
    name: "雪莲种子",
    category: ItemCategory.SEED,
    description: "只能在雪地生长，珍贵药材。",
    buyPrice: 150, sellPrice: 30, iconName: 'Snowflake',
    plantConfig: {
        resultItemId: ItemType.SNOW_LOTUS,
        allowedTerrains: [TerrainType.SNOW]
    }
  },
  [ItemType.FROZEN_SEED]: {
    type: ItemType.FROZEN_SEED,
    name: "冰冻果种子",
    category: ItemCategory.SEED,
    description: "耐寒植物，果实冰爽。",
    buyPrice: 100, sellPrice: 20, iconName: 'Snowflake',
    plantConfig: {
        resultItemId: ItemType.FROZEN_FRUIT,
        allowedTerrains: [TerrainType.SNOW]
    }
  },
};
