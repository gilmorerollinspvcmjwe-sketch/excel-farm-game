
import { ItemDef, ItemType, ItemCategory, FoodTag } from '../types';

export const BASE_ITEMS: Record<string, ItemDef> = {
  [ItemType.WOOD]: {
      type: ItemType.WOOD,
      name: "原木",
      category: ItemCategory.MATERIAL,
      description: "森林的基础产出，建筑材料。",
      buyPrice: 15, sellPrice: 3, iconName: 'Trees'
  },
  [ItemType.STONE]: {
      type: ItemType.STONE,
      name: "石块",
      category: ItemCategory.MATERIAL,
      description: "开采自山脉，坚固的基础。",
      buyPrice: 15, sellPrice: 3, iconName: 'Box'
  },
  [ItemType.WATER]: {
      type: ItemType.WATER,
      name: "淡水",
      category: ItemCategory.MATERIAL,
      description: "生命之源。",
      buyPrice: 5, sellPrice: 0, iconName: 'Droplets'
  },
  [ItemType.COAL]: {
      type: ItemType.COAL,
      name: "煤炭",
      category: ItemCategory.MATERIAL,
      description: "重要的燃料资源。",
      buyPrice: 30, sellPrice: 8, iconName: 'Diamond'
  },
  [ItemType.FIREWOOD]: {
      type: ItemType.FIREWOOD,
      name: "柴火",
      category: ItemCategory.MATERIAL,
      description: "劈好的干木柴，冬季取暖的必需品。",
      buyPrice: 20, sellPrice: 5, iconName: 'Flame'
  },
  [ItemType.IRON_ORE]: {
      type: ItemType.IRON_ORE,
      name: "铁矿石",
      category: ItemCategory.MATERIAL,
      description: "工业的基础。",
      buyPrice: 50, sellPrice: 12, iconName: 'Hexagon'
  },
  [ItemType.COPPER_ORE]: {
      type: ItemType.COPPER_ORE,
      name: "铜矿石",
      category: ItemCategory.MATERIAL,
      description: "导电性良好的金属矿。",
      buyPrice: 40, sellPrice: 10, iconName: 'Triangle'
  },
  [ItemType.FIBER]: {
      type: ItemType.FIBER,
      name: "纤维",
      category: ItemCategory.MATERIAL,
      description: "基础纺织原料。",
      buyPrice: 20, sellPrice: 4, iconName: 'Scroll'
  },
  [ItemType.MANURE]: {
      type: ItemType.MANURE,
      name: "粪便",
      category: ItemCategory.MATERIAL,
      description: "天然的有机物，气味难闻但可以堆肥。",
      buyPrice: 5, sellPrice: 0 
  },
  
  // --- NEW MATERIALS ---
  [ItemType.COTTON]: {
      type: ItemType.COTTON,
      name: "棉花",
      category: ItemCategory.MATERIAL,
      description: "柔软洁白，纺织业的核心原料。",
      buyPrice: 40, sellPrice: 10, iconName: 'Cloud'
  },
  [ItemType.CLOTH]: {
      type: ItemType.CLOTH,
      name: "布料",
      category: ItemCategory.MATERIAL,
      description: "由纤维或棉花织成，用于制作衣物。",
      buyPrice: 80, sellPrice: 25, iconName: 'Scroll'
  },
  [ItemType.FLOUR]: {
      type: ItemType.FLOUR,
      name: "面粉",
      category: ItemCategory.MATERIAL,
      description: "小麦或玉米研磨而成，烘焙的基础。",
      buyPrice: 60, sellPrice: 20, iconName: 'Cloud'
  },

  // --- GENERIC TOOLS (UPDATED FOR EQUIPMENT SLOT) ---
  [ItemType.WOODEN_TOOL]: {
      type: ItemType.WOODEN_TOOL,
      name: "简易工具组",
      category: ItemCategory.EQUIPMENT,
      description: "包含粗糙的木制锤、铲、镐。效率 110%。",
      buyPrice: 50, sellPrice: 10, iconName: 'Wrench', rarity: 'COMMON',
      slot: 'MAIN_HAND',
      efficiency: 1.1,
      baseStats: { atk: 3 }
  },
  [ItemType.STONE_TOOL]: {
      type: ItemType.STONE_TOOL,
      name: "石制工具组",
      category: ItemCategory.EQUIPMENT,
      description: "打磨过的石器，更加耐用。效率 125%。",
      buyPrice: 150, sellPrice: 30, iconName: 'Hammer', rarity: 'UNCOMMON',
      slot: 'MAIN_HAND',
      efficiency: 1.25,
      baseStats: { atk: 6 }
  },
  [ItemType.IRON_TOOL]: {
      type: ItemType.IRON_TOOL,
      name: "精铁工具组",
      category: ItemCategory.EQUIPMENT,
      description: "专业的工业级工具。效率 150%。",
      buyPrice: 500, sellPrice: 100, iconName: 'Settings', rarity: 'RARE',
      slot: 'MAIN_HAND',
      efficiency: 1.5,
      baseStats: { atk: 10 }
  },
  
  // --- CLOTHING (Restored Missing Local Defs) ---
  [ItemType.LINEN_SHIRT]: {
      type: ItemType.LINEN_SHIRT,
      name: "亚麻衬衫",
      category: ItemCategory.EQUIPMENT,
      description: "春夏装，透气凉爽。",
      buyPrice: 50, sellPrice: 10, iconName: 'Shirt', rarity: 'COMMON',
      slot: 'BODY',
      warmth: 0,
      baseStats: { def: 1 }
  },
  [ItemType.WOOL_SWEATER]: {
      type: ItemType.WOOL_SWEATER,
      name: "羊毛衫",
      category: ItemCategory.EQUIPMENT,
      description: "初级御寒衣物 (抗寒+15)。",
      buyPrice: 150, sellPrice: 40, iconName: 'Shirt', rarity: 'COMMON',
      slot: 'BODY',
      warmth: 15,
      baseStats: { def: 2 }
  },
  [ItemType.LEATHER_JACKET]: {
      type: ItemType.LEATHER_JACKET,
      name: "皮夹克",
      category: ItemCategory.EQUIPMENT,
      description: "防风保暖 (抗寒+20)。",
      buyPrice: 300, sellPrice: 80, iconName: 'Shirt', rarity: 'UNCOMMON',
      slot: 'BODY',
      warmth: 20,
      baseStats: { def: 10 }
  },
  [ItemType.WINTER_PARKA]: {
      type: ItemType.WINTER_PARKA,
      name: "风雪大衣",
      category: ItemCategory.EQUIPMENT,
      description: "终极抗寒装备 (抗寒+30)。",
      buyPrice: 800, sellPrice: 200, iconName: 'Shirt', rarity: 'RARE',
      slot: 'BODY',
      warmth: 30,
      baseStats: { def: 5, hp: 50 }
  },

  // --- Monster Drops ---
  [ItemType.SLIME_GEL]: {
      type: ItemType.SLIME_GEL,
      name: "粘液",
      category: ItemCategory.MATERIAL,
      description: "史莱姆的掉落物，粘糊糊的工业原料。",
      buyPrice: 25, sellPrice: 5, iconName: 'Droplet'
  },
  [ItemType.POISON_SAC]: {
      type: ItemType.POISON_SAC,
      name: "毒腺",
      category: ItemCategory.MATERIAL,
      description: "危险的器官，可用于制作毒药。",
      buyPrice: 80, sellPrice: 20, iconName: 'Skull'
  },
  [ItemType.SLIME_KING_BOX]: {
      type: ItemType.SLIME_KING_BOX,
      name: "史莱姆王宝箱",
      category: ItemCategory.CONSUMABLE,
      description: "击败史莱姆王的战利品，包含极其丰厚的资源。",
      buyPrice: 9999, sellPrice: 500, iconName: 'Package', rarity: 'RARE'
  },
  [ItemType.SLIME_PLAINS_COMPLETION_BOX]: {
      type: ItemType.SLIME_PLAINS_COMPLETION_BOX,
      name: "史莱姆平原通关宝箱",
      category: ItemCategory.CONSUMABLE,
      description: "史莱姆平原的常规通关奖励，包含少量粘液和物资。",
      buyPrice: 9999, sellPrice: 100, iconName: 'Box', rarity: 'COMMON'
  },
  
  // --- Blueprints ---
  [ItemType.BLUEPRINT_SLIME_GEAR]: {
      type: ItemType.BLUEPRINT_SLIME_GEAR,
      name: "史莱姆装备图纸",
      category: ItemCategory.BLUEPRINT,
      description: "记载了如何将粘液硬化成武器装备的技术。",
      buyPrice: 500, sellPrice: 100, iconName: 'FileText', rarity: 'UNCOMMON'
  },

  // --- Skill Books (New) ---
  [ItemType.SKILL_BOOK_HEAL]: {
      type: ItemType.SKILL_BOOK_HEAL,
      name: "急救手册",
      category: ItemCategory.LEARNING,
      description: "记载了基础包扎技术的书。学习技能: 急救。",
      buyPrice: 200, sellPrice: 50, iconName: 'Book', rarity: 'UNCOMMON',
      learnSkillId: 'HEAL_SMALL'
  },
  'SKILL_BOOK_DOUBLE': {
      type: 'SKILL_BOOK_DOUBLE',
      name: "二连击奥义",
      category: ItemCategory.LEARNING,
      description: "通过快速挥舞武器造成两次伤害。学习技能: 二连击。",
      buyPrice: 500, sellPrice: 100, iconName: 'Swords', rarity: 'RARE',
      learnSkillId: 'DOUBLE_STRIKE'
  },
  'SKILL_BOOK_HARDEN': {
      type: 'SKILL_BOOK_HARDEN',
      name: "硬气功入门",
      category: ItemCategory.LEARNING,
      description: "通过运气提升身体强度。学习技能: 硬化。",
      buyPrice: 400, sellPrice: 80, iconName: 'Shield', rarity: 'UNCOMMON',
      learnSkillId: 'HARDEN'
  },
  'SKILL_BOOK_POISON': {
      type: 'SKILL_BOOK_POISON',
      name: "绝命毒师笔记",
      category: ItemCategory.LEARNING,
      description: "记载了如何调配和使用毒素。学习技能: 毒液喷射。",
      buyPrice: 800, sellPrice: 200, iconName: 'FlaskConical', rarity: 'RARE',
      learnSkillId: 'POISON_SPIT'
  },

  // --- Animal Byproducts ---
  [ItemType.LEATHER]: {
      type: ItemType.LEATHER,
      name: "皮革",
      category: ItemCategory.MATERIAL,
      description: "坚韧的动物表皮，用于制作高级装备。",
      buyPrice: 100, sellPrice: 25, iconName: 'Scroll'
  },
  [ItemType.BONE]: {
      type: ItemType.BONE,
      name: "兽骨",
      category: ItemCategory.MATERIAL,
      description: "可以磨成骨粉。",
      buyPrice: 10, sellPrice: 2, iconName: 'Bone'
  },
  [ItemType.FEATHER]: {
      type: ItemType.FEATHER,
      name: "羽毛",
      category: ItemCategory.MATERIAL,
      description: "轻盈的材料。",
      buyPrice: 15, sellPrice: 3, iconName: 'Feather'
  },

  [ItemType.FIBER_PREM]: {
      type: ItemType.FIBER_PREM,
      name: "强韧纤维",
      category: ItemCategory.MATERIAL,
      description: "经过风沙淬炼的纤维，极其坚固。",
      buyPrice: 200, sellPrice: 40, iconName: 'Scroll', rarity: 'UNCOMMON', tier: 2,
      baseItem: ItemType.FIBER
  },
  [ItemType.FIBER_ELITE]: {
      type: ItemType.FIBER_ELITE,
      name: "金丝纤维",
      category: ItemCategory.MATERIAL,
      description: "闪耀着金色光芒的顶级材料，极其罕见。",
      buyPrice: 9999, sellPrice: 300, iconName: 'Scroll', rarity: 'RARE', tier: 3,
      baseItem: ItemType.FIBER_PREM
  },

  // --- Artifacts ---
  ['ARTIFACT_CARROT_ROOT']: {
      type: 'ARTIFACT_CARROT_ROOT',
      name: "尖叫曼德拉",
      category: ItemCategory.ARTIFACT,
      description: "长得像人形，拔出来时似乎听到了尖叫声。",
      buyPrice: 9999, sellPrice: 5500, iconName: 'Ghost', rarity: 'LEGENDARY', tier: 3,
      baseItem: ItemType.CARROT
  },
  ['ARTIFACT_CORN_GEM']: {
      type: 'ARTIFACT_CORN_GEM',
      name: "琉璃宝石玉米",
      category: ItemCategory.ARTIFACT,
      description: "每一粒都像不同颜色的宝石，晶莹剔剔透。",
      buyPrice: 9999, sellPrice: 6000, iconName: 'Gem', rarity: 'LEGENDARY', tier: 3,
      baseItem: ItemType.CORN
  },
  ['ARTIFACT_WHEAT_GOLD']: {
      type: 'ARTIFACT_WHEAT_GOLD',
      name: "丰收女神的信物",
      category: ItemCategory.ARTIFACT,
      description: "完美对称的金色麦穗，散发着微弱的暖光。",
      buyPrice: 9999, sellPrice: 5000, iconName: 'Sparkles', rarity: 'LEGENDARY', tier: 3,
      baseItem: ItemType.WHEAT
  },
  ['ARTIFACT_TRUFFLE_HEART']: {
      type: 'ARTIFACT_TRUFFLE_HEART',
      name: "大地之心",
      category: ItemCategory.ARTIFACT,
      description: "像心脏一样跳动的黑色菌块，散发着疯狂的香气。",
      buyPrice: 9999, sellPrice: 10000, iconName: 'Heart', rarity: 'LEGENDARY', tier: 3,
      baseItem: ItemType.TRUFFLE
  },
  ['ARTIFACT_EGG_PHOENIX']: {
      type: 'ARTIFACT_EGG_PHOENIX',
      name: "凤凰余烬",
      category: ItemCategory.ARTIFACT,
      description: "蛋壳温热，红得发亮，放在耳边能听到心跳。",
      buyPrice: 9999, sellPrice: 8000, iconName: 'Flame', rarity: 'LEGENDARY', tier: 3,
      baseItem: ItemType.EGG
  },

  // --- Consumables / Baits ---
  [ItemType.FEED]: {
    type: ItemType.FEED,
    name: "饲料",
    category: ItemCategory.CONSUMABLE,
    description: "喂养动物的必需品。",
    buyPrice: 12, sellPrice: 3, iconName: 'Cookie'
  },

  // --- Phase 1 Task 1: 游客消耗相关物品 ---
  [ItemType.FLOWER]: {
    type: ItemType.FLOWER,
    name: "鲜花",
    category: ItemCategory.MATERIAL,
    description: "美丽的花朵，用于装饰和制作纪念品。",
    buyPrice: 20, sellPrice: 5, iconName: 'Flower'
  },
  [ItemType.NUTS]: {
    type: ItemType.NUTS,
    name: "坚果",
    category: ItemCategory.FOOD,
    description: "香脆的坚果，不错的零食 (营养: 3)。",
    buyPrice: 30, sellPrice: 8, nutrition: 3, iconName: 'CircleDot',
    tags: [FoodTag.SNACK, FoodTag.CRISPY]
  },
  [ItemType.FERTILIZER]: {
    type: ItemType.FERTILIZER,
    name: "化肥",
    category: ItemCategory.CONSUMABLE,
    description: "加速作物生长，持续3天。",
    buyPrice: 50, sellPrice: 10, iconName: 'FlaskConical'
  },
  [ItemType.DOUGH_BAIT]: {
    type: ItemType.DOUGH_BAIT,
    name: "面团饵",
    category: ItemCategory.BAIT,
    description: "普通的面团，草鱼的最爱。",
    buyPrice: 15, sellPrice: 2, iconName: 'Cookie',
    baitConfig: {
        duration: 1,
        catchRates: {
            [ItemType.GRASS_CARP]: 0.7,
            [ItemType.BASS]: 0.2,
            'JUNK': 0.1
        }
    }
  },
  [ItemType.WORM_BAIT]: {
    type: ItemType.WORM_BAIT,
    name: "红虫饵",
    category: ItemCategory.BAIT,
    description: "鲜活的虫饵，容易钓到鲈鱼。",
    buyPrice: 30, sellPrice: 5, iconName: 'Bug',
    baitConfig: {
        duration: 2,
        catchRates: {
            [ItemType.BASS]: 0.6,
            [ItemType.GRASS_CARP]: 0.3,
            [ItemType.CRAB]: 0.1
        }
    }
  },
  [ItemType.STINKY_BAIT]: {
    type: ItemType.STINKY_BAIT,
    name: "腥味饵",
    category: ItemCategory.BAIT,
    description: "气味刺鼻，但螃蟹无法抗拒。",
    buyPrice: 50, sellPrice: 10, iconName: 'Biohazard',
    baitConfig: {
        duration: 3,
        catchRates: {
            [ItemType.CRAB]: 0.5,
            [ItemType.BASS]: 0.3,
            [ItemType.GRASS_CARP]: 0.2
        }
    }
  },
};
