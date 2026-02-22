
import { ItemDef, ItemType, ItemCategory } from '../types';

export const AQUACULTURE_ITEMS: Record<string, ItemDef> = {
  // 鱼苗
  [ItemType.GRASS_CARP_FRY]: {
    type: ItemType.GRASS_CARP_FRY,
    name: '草鱼苗',
    category: ItemCategory.ANIMAL,
    description: '幼小的草鱼苗种，用于鱼塘养殖。',
    buyPrice: 50,
    sellPrice: 10,
    iconName: 'Fish',
  },
  [ItemType.BASS_FRY]: {
    type: ItemType.BASS_FRY,
    name: '鲈鱼苗',
    category: ItemCategory.ANIMAL,
    description: '幼小的鲈鱼苗种，用于网箱养殖。',
    buyPrice: 80,
    sellPrice: 20,
    iconName: 'Fish',
  },
  [ItemType.CRAB_FRY]: {
    type: ItemType.CRAB_FRY,
    name: '蟹苗',
    category: ItemCategory.ANIMAL,
    description: '幼小的蟹苗，用于蟹池养殖。',
    buyPrice: 100,
    sellPrice: 25,
    iconName: 'Bug',
  },
  // 鱼饲料
  [ItemType.FISH_FEED]: {
    type: ItemType.FISH_FEED,
    name: '鱼饲料',
    category: ItemCategory.PRODUCT,
    description: '用于养鱼的专用饲料。',
    buyPrice: 10,
    sellPrice: 3,
    iconName: 'Package',
  },
  // 蟹饵
  [ItemType.CRAB_BAIT]: {
    type: ItemType.CRAB_BAIT,
    name: '蟹饵',
    category: ItemCategory.BAIT,
    description: '螃蟹最爱的诱饵，专门用于蟹笼。',
    buyPrice: 20,
    sellPrice: 5,
    iconName: 'Bug',
    baitConfig: {
      duration: 3,
      catchRates: {
        'CRAB': 0.5,
        'GRASS_CARP': 0.2,
        'JUNK': 0.3
      }
    }
  },
};
