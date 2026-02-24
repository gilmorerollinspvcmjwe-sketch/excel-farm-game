/**
 * 科技树数据
 *
 * 包含6大类别约30个科技节点
 * 按时代演进排列，支持研究进度系统
 */

import { TechNode, TechEra } from '../type/systems';

/**
 * 时代配置
 */
export const ERA_CONFIG: Record<TechEra, { name: string; color: string; bgColor: string }> = {
  PRIMITIVE: { name: '原始时代', color: '#78716c', bgColor: '#f5f5f4' },
  AGRICULTURAL: { name: '农耕时代', color: '#65a30d', bgColor: '#ecfccb' },
  INDUSTRIAL: { name: '工业时代', color: '#0284c7', bgColor: '#e0f2fe' },
  MODERN: { name: '现代时代', color: '#7c3aed', bgColor: '#ede9fe' },
  FUTURE: { name: '未来时代', color: '#db2777', bgColor: '#fce7f3' }
};

/**
 * 完整科技树定义
 */
export const TECHS: Record<string, TechNode> = {
  // ==================== 基础农业 (AGRICULTURE) ====================
  
  'AGRICULTURE_1': {
    id: 'AGRICULTURE_1',
    name: '畜牧业',
    description: '掌握饲养动物的技术，解锁畜棚建筑。',
    category: 'AGRICULTURE',
    era: 'PRIMITIVE',
    cost: { gold: 100, researchPoints: 20 },
    prerequisites: [],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'BARN' }
    ],
    position: { x: 0, y: 0 },
    researchDuration: 1,
    recommendedPriority: 90
  },

  'AGRICULTURE_2': {
    id: 'AGRICULTURE_2',
    name: '高级畜牧',
    description: '提升动物饲养技术，动物繁殖率+20%，解锁高级饲料配方。',
    category: 'AGRICULTURE',
    era: 'AGRICULTURAL',
    cost: { gold: 300, wood: 100, researchPoints: 50 },
    prerequisites: ['AGRICULTURE_1'],
    effects: [
      { type: 'CATEGORY_BONUS', category: 'ANIMAL', stat: 'breedingRate', value: 0.2 },
      { type: 'UNLOCK_RECIPE', recipeId: 'ADVANCED_FEED' }
    ],
    position: { x: 1, y: 0 },
    researchDuration: 2,
    recommendedPriority: 70
  },

  'AGRICULTURE_3': {
    id: 'AGRICULTURE_3',
    name: '水产养殖',
    description: '解锁水产建筑，可在水域建造鱼塘、蟹笼等设施。',
    category: 'AGRICULTURE',
    era: 'AGRICULTURAL',
    cost: { gold: 500, wood: 200, researchPoints: 100 },
    prerequisites: ['AGRICULTURE_2'],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'FISH_POND' },
      { type: 'UNLOCK_BUILDING', buildingId: 'CRAB_TRAP' }
    ],
    position: { x: 2, y: 0 },
    researchDuration: 3,
    recommendedPriority: 60
  },

  'CROP_1': {
    id: 'CROP_1',
    name: '作物改良',
    description: '改良作物品种，作物生长速度+15%，解锁高级种子。',
    category: 'AGRICULTURE',
    era: 'PRIMITIVE',
    cost: { gold: 200, wood: 50, researchPoints: 30 },
    prerequisites: [],
    effects: [
      { type: 'GLOBAL_BONUS', stat: 'cropGrowthSpeed', value: 0.15 },
      { type: 'UNLOCK_MECHANIC', mechanicId: 'ADVANCED_SEEDS' }
    ],
    position: { x: 0, y: 1 },
    researchDuration: 2,
    recommendedPriority: 85
  },

  'CROP_2': {
    id: 'CROP_2',
    name: '温室技术',
    description: '解锁温室建筑，可在任何季节种植作物，不受天气影响。',
    category: 'AGRICULTURE',
    era: 'INDUSTRIAL',
    cost: { gold: 800, wood: 300, stone: 100, researchPoints: 150 },
    prerequisites: ['CROP_1'],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'GREENHOUSE' }
    ],
    position: { x: 1, y: 1 },
    researchDuration: 4,
    recommendedPriority: 50
  },

  'CROP_3': {
    id: 'CROP_3',
    name: '基因优化',
    description: '通过基因技术优化作物，作物产量+25%，解锁精英种子。',
    category: 'AGRICULTURE',
    era: 'MODERN',
    cost: { gold: 1500, wood: 200, researchPoints: 300, specialItems: [{ itemId: 'ANCIENT_RELIC', count: 1 }] },
    prerequisites: ['CROP_2'],
    effects: [
      { type: 'GLOBAL_BONUS', stat: 'cropYield', value: 0.25 },
      { type: 'UNLOCK_MECHANIC', mechanicId: 'ELITE_SEEDS' }
    ],
    position: { x: 2, y: 1 },
    researchDuration: 5,
    recommendedPriority: 40
  },

  'SUSTAINABILITY_1': {
    id: 'SUSTAINABILITY_1',
    name: '生态循环',
    description: '解锁堆肥技术，利用废弃物生产肥料。',
    category: 'AGRICULTURE',
    era: 'AGRICULTURAL',
    cost: { gold: 300, wood: 50, researchPoints: 40 },
    prerequisites: ['AGRICULTURE_1'],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'COMPOST' }
    ],
    position: { x: 1, y: 2 },
    researchDuration: 2,
    recommendedPriority: 65
  },

  // ==================== 工业生产 (INDUSTRY) ====================

  'INDUSTRY_1': {
    id: 'INDUSTRY_1',
    name: '初级加工',
    description: '解锁工坊建筑，可将原材料加工成更有价值的商品。',
    category: 'INDUSTRY',
    era: 'PRIMITIVE',
    cost: { gold: 400, wood: 150, researchPoints: 50 },
    prerequisites: [],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'WORKSHOP' }
    ],
    position: { x: 0, y: 3 },
    researchDuration: 2,
    recommendedPriority: 80
  },

  'INDUSTRY_2': {
    id: 'INDUSTRY_2',
    name: '冶金技术',
    description: '解锁铁匠铺，可进行装备锻造和金属加工。',
    category: 'INDUSTRY',
    era: 'AGRICULTURAL',
    cost: { gold: 800, wood: 200, stone: 100, researchPoints: 100 },
    prerequisites: ['INDUSTRY_1'],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'SMITHY' }
    ],
    position: { x: 1, y: 3 },
    researchDuration: 3,
    recommendedPriority: 60
  },

  'INDUSTRY_3': {
    id: 'INDUSTRY_3',
    name: '精密制造',
    description: '提升制造工艺，所有生产建筑效率+30%，解锁高级工具制作。',
    category: 'INDUSTRY',
    era: 'INDUSTRIAL',
    cost: { gold: 1200, wood: 300, researchPoints: 200 },
    prerequisites: ['INDUSTRY_2'],
    effects: [
      { type: 'GLOBAL_BONUS', stat: 'productionEfficiency', value: 0.3 },
      { type: 'UNLOCK_RECIPE', recipeId: 'ADVANCED_TOOLS' }
    ],
    position: { x: 2, y: 3 },
    researchDuration: 4,
    recommendedPriority: 50
  },

  'INDUSTRY_4': {
    id: 'INDUSTRY_4',
    name: '自动化',
    description: '引入自动化技术，减少人工需求，解锁自动收获功能。',
    category: 'INDUSTRY',
    era: 'MODERN',
    cost: { gold: 2000, wood: 500, stone: 200, researchPoints: 400 },
    prerequisites: ['INDUSTRY_3'],
    effects: [
      { type: 'GLOBAL_BONUS', stat: 'workerEfficiency', value: 0.5 },
      { type: 'UNLOCK_MECHANIC', mechanicId: 'AUTO_HARVEST' }
    ],
    position: { x: 3, y: 3 },
    researchDuration: 6,
    recommendedPriority: 30
  },

  // ==================== 基础建设 (INFRASTRUCTURE) ====================

  'LOGISTICS_1': {
    id: 'LOGISTICS_1',
    name: '基础建设',
    description: '学习建造仓库、水井和道路，更好地管理资源。',
    category: 'INFRASTRUCTURE',
    era: 'PRIMITIVE',
    cost: { gold: 200, wood: 50, researchPoints: 20 },
    prerequisites: [],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'WAREHOUSE' },
      { type: 'UNLOCK_BUILDING', buildingId: 'WELL' }
    ],
    position: { x: 0, y: 4 },
    researchDuration: 1,
    recommendedPriority: 95
  },

  'LOGISTICS_2': {
    id: 'LOGISTICS_2',
    name: '高级物流',
    description: '解锁运输站，物流效率+50%，资源运输更加高效。',
    category: 'INFRASTRUCTURE',
    era: 'AGRICULTURAL',
    cost: { gold: 600, wood: 200, researchPoints: 100 },
    prerequisites: ['LOGISTICS_1'],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'TRANSPORT_STATION' },
      { type: 'GLOBAL_BONUS', stat: 'logisticsEfficiency', value: 0.5 }
    ],
    position: { x: 1, y: 4 },
    researchDuration: 3,
    recommendedPriority: 55
  },

  'LOGISTICS_3': {
    id: 'LOGISTICS_3',
    name: '城市规划',
    description: '解锁区域规划功能，可划分不同功能的区域，提升整体效率。',
    category: 'INFRASTRUCTURE',
    era: 'INDUSTRIAL',
    cost: { gold: 1000, wood: 300, stone: 100, researchPoints: 200 },
    prerequisites: ['LOGISTICS_2'],
    effects: [
      { type: 'UNLOCK_MECHANIC', mechanicId: 'ZONE_PLANNING' }
    ],
    position: { x: 2, y: 4 },
    researchDuration: 4,
    recommendedPriority: 45
  },

  'ENERGY_1': {
    id: 'ENERGY_1',
    name: '能源利用',
    description: '解锁风车和水车，利用自然能源提升生产效率。',
    category: 'INFRASTRUCTURE',
    era: 'AGRICULTURAL',
    cost: { gold: 500, wood: 200, researchPoints: 80 },
    prerequisites: ['LOGISTICS_1'],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'WINDMILL' },
      { type: 'UNLOCK_BUILDING', buildingId: 'WATERWHEEL' }
    ],
    position: { x: 1, y: 5 },
    researchDuration: 2,
    recommendedPriority: 60
  },

  'ENERGY_2': {
    id: 'ENERGY_2',
    name: '高级能源',
    description: '解锁更高效的能源建筑，大幅提升生产效率。',
    category: 'INFRASTRUCTURE',
    era: 'INDUSTRIAL',
    cost: { gold: 1500, wood: 400, stone: 200, researchPoints: 250 },
    prerequisites: ['ENERGY_1'],
    effects: [
      { type: 'GLOBAL_BONUS', stat: 'energyEfficiency', value: 0.4 }
    ],
    position: { x: 2, y: 5 },
    researchDuration: 4,
    recommendedPriority: 40
  },

  // ==================== 商业贸易 (COMMERCE) ====================

  'COMMERCE_1': {
    id: 'COMMERCE_1',
    name: '市场交易',
    description: '解锁市场建筑，开启交易系统，可与其他玩家交易资源。',
    category: 'COMMERCE',
    era: 'PRIMITIVE',
    cost: { gold: 300, wood: 100, researchPoints: 50 },
    prerequisites: [],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'MARKET' },
      { type: 'UNLOCK_MECHANIC', mechanicId: 'TRADING' }
    ],
    position: { x: 0, y: 6 },
    researchDuration: 2,
    recommendedPriority: 75
  },

  'COMMERCE_2': {
    id: 'COMMERCE_2',
    name: '商业网络',
    description: '建立商业网络，解锁远程贸易，获得更多交易选项。',
    category: 'COMMERCE',
    era: 'AGRICULTURAL',
    cost: { gold: 700, wood: 200, researchPoints: 120 },
    prerequisites: ['COMMERCE_1'],
    effects: [
      { type: 'GLOBAL_BONUS', stat: 'tradeRevenue', value: 0.3 },
      { type: 'UNLOCK_MECHANIC', mechanicId: 'REMOTE_TRADING' }
    ],
    position: { x: 1, y: 6 },
    researchDuration: 3,
    recommendedPriority: 55
  },

  'COMMERCE_3': {
    id: 'COMMERCE_3',
    name: '金融系统',
    description: '解锁银行建筑，可将金币存入银行获得利息。',
    category: 'COMMERCE',
    era: 'INDUSTRIAL',
    cost: { gold: 1200, wood: 300, stone: 100, researchPoints: 200 },
    prerequisites: ['COMMERCE_2'],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'BANK' },
      { type: 'PASSIVE_INCOME', resource: 'gold', amount: 0.02 }
    ],
    position: { x: 2, y: 6 },
    researchDuration: 4,
    recommendedPriority: 45
  },

  'TOURISM_1': {
    id: 'TOURISM_1',
    name: '旅游开发',
    description: '解锁游客建筑，如旅馆、餐厅，开始发展旅游业。',
    category: 'COMMERCE',
    era: 'AGRICULTURAL',
    cost: { gold: 600, wood: 250, researchPoints: 100 },
    prerequisites: ['COMMERCE_1'],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'HOTEL_1' },
      { type: 'UNLOCK_BUILDING', buildingId: 'RESTAURANT' }
    ],
    position: { x: 1, y: 7 },
    researchDuration: 3,
    recommendedPriority: 60
  },

  'TOURISM_2': {
    id: 'TOURISM_2',
    name: '高级服务',
    description: '解锁高级游客设施，游客消费+30%，满意度提升。',
    category: 'COMMERCE',
    era: 'INDUSTRIAL',
    cost: { gold: 1500, wood: 400, researchPoints: 250 },
    prerequisites: ['TOURISM_1'],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'HOTEL_2' },
      { type: 'UNLOCK_BUILDING', buildingId: 'HOTEL_3' },
      { type: 'GLOBAL_BONUS', stat: 'visitorSpending', value: 0.3 }
    ],
    position: { x: 2, y: 7 },
    researchDuration: 4,
    recommendedPriority: 40
  },

  // ==================== 社会文化 (CULTURE) ====================

  'CULTURE_1': {
    id: 'CULTURE_1',
    name: '农耕文化',
    description: '解锁博物馆和训练场，提升文化软实力。',
    category: 'CULTURE',
    era: 'AGRICULTURAL',
    cost: { gold: 1000, wood: 200, researchPoints: 100 },
    prerequisites: ['LOGISTICS_1'],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'MUSEUM' }
    ],
    position: { x: 0, y: 8 },
    researchDuration: 3,
    recommendedPriority: 50
  },

  'CULTURE_2': {
    id: 'CULTURE_2',
    name: '教育体系',
    description: '解锁学校建筑，员工培训速度+50%，新员工初始等级提升。',
    category: 'CULTURE',
    era: 'INDUSTRIAL',
    cost: { gold: 800, wood: 300, researchPoints: 150 },
    prerequisites: ['CULTURE_1'],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'SCHOOL' },
      { type: 'GLOBAL_BONUS', stat: 'trainingSpeed', value: 0.5 }
    ],
    position: { x: 1, y: 8 },
    researchDuration: 3,
    recommendedPriority: 45
  },

  'CULTURE_3': {
    id: 'CULTURE_3',
    name: '娱乐产业',
    description: '解锁酒馆和剧院，大幅提升员工满意度和游客吸引力。',
    category: 'CULTURE',
    era: 'INDUSTRIAL',
    cost: { gold: 1000, wood: 350, researchPoints: 180 },
    prerequisites: ['CULTURE_2'],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'TAVERN' },
      { type: 'GLOBAL_BONUS', stat: 'workerSatisfaction', value: 0.2 },
      { type: 'GLOBAL_BONUS', stat: 'visitorAttraction', value: 0.15 }
    ],
    position: { x: 2, y: 8 },
    researchDuration: 4,
    recommendedPriority: 40
  },

  'SOCIAL_1': {
    id: 'SOCIAL_1',
    name: '社交组织',
    description: '解锁公会系统，员工可以组建公会，获得特殊加成。',
    category: 'CULTURE',
    era: 'AGRICULTURAL',
    cost: { gold: 600, wood: 200, researchPoints: 100 },
    prerequisites: ['CULTURE_1'],
    effects: [
      { type: 'UNLOCK_MECHANIC', mechanicId: 'GUILD_SYSTEM' }
    ],
    position: { x: 1, y: 9 },
    researchDuration: 2,
    recommendedPriority: 50
  },

  'SOCIAL_2': {
    id: 'SOCIAL_2',
    name: '政治制度',
    description: '解锁政策系统，可制定农场政策，影响全局运营。',
    category: 'CULTURE',
    era: 'MODERN',
    cost: { gold: 1500, wood: 300, stone: 100, researchPoints: 300 },
    prerequisites: ['SOCIAL_1'],
    effects: [
      { type: 'UNLOCK_MECHANIC', mechanicId: 'POLICY_SYSTEM' }
    ],
    position: { x: 2, y: 9 },
    researchDuration: 5,
    recommendedPriority: 30
  },

  // ==================== 探索冒险 (EXPLORATION) ====================

  'EXPLORATION_1': {
    id: 'EXPLORATION_1',
    name: '野外探索',
    description: '解锁探险功能，可派遣员工探索未知区域，发现资源和宝藏。',
    category: 'EXPLORATION',
    era: 'PRIMITIVE',
    cost: { gold: 400, wood: 150, researchPoints: 80 },
    prerequisites: [],
    effects: [
      { type: 'UNLOCK_MECHANIC', mechanicId: 'EXPLORATION' }
    ],
    position: { x: 0, y: 10 },
    researchDuration: 2,
    recommendedPriority: 70
  },

  'EXPLORATION_2': {
    id: 'EXPLORATION_2',
    name: '地下城',
    description: '解锁地下城入口，可挑战地下城获得稀有资源和装备。',
    category: 'EXPLORATION',
    era: 'AGRICULTURAL',
    cost: { gold: 800, wood: 200, stone: 100, researchPoints: 150 },
    prerequisites: ['EXPLORATION_1'],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'DUNGEON_ENTRANCE' }
    ],
    position: { x: 1, y: 10 },
    researchDuration: 3,
    recommendedPriority: 50
  },

  'EXPLORATION_3': {
    id: 'EXPLORATION_3',
    name: '远征技术',
    description: '提升远征技术，远征成功率+25%，可探索更远区域。',
    category: 'EXPLORATION',
    era: 'INDUSTRIAL',
    cost: { gold: 1200, wood: 300, researchPoints: 250 },
    prerequisites: ['EXPLORATION_2'],
    effects: [
      { type: 'GLOBAL_BONUS', stat: 'expeditionSuccessRate', value: 0.25 }
    ],
    position: { x: 2, y: 10 },
    researchDuration: 4,
    recommendedPriority: 40
  },

  'COMBAT_1': {
    id: 'COMBAT_1',
    name: '基础战斗',
    description: '解锁战斗技能，员工可进行战斗，保护农场免受怪物侵扰。',
    category: 'EXPLORATION',
    era: 'AGRICULTURAL',
    cost: { gold: 500, wood: 150, researchPoints: 100 },
    prerequisites: ['EXPLORATION_1'],
    effects: [
      { type: 'UNLOCK_MECHANIC', mechanicId: 'COMBAT' }
    ],
    position: { x: 1, y: 11 },
    researchDuration: 2,
    recommendedPriority: 55
  },

  'COMBAT_2': {
    id: 'COMBAT_2',
    name: '高级战术',
    description: '解锁高级装备和技能，大幅提升战斗能力。',
    category: 'EXPLORATION',
    era: 'INDUSTRIAL',
    cost: { gold: 1000, wood: 250, stone: 100, researchPoints: 200 },
    prerequisites: ['COMBAT_1'],
    effects: [
      { type: 'UNLOCK_RECIPE', recipeId: 'ADVANCED_EQUIPMENT' },
      { type: 'GLOBAL_BONUS', stat: 'combatPower', value: 0.3 }
    ],
    position: { x: 2, y: 11 },
    researchDuration: 4,
    recommendedPriority: 40
  }
};

/**
 * 获取科技节点
 */
export function getTech(techId: string): TechNode | undefined {
  return TECHS[techId];
}

/**
 * 获取所有科技节点
 */
export function getAllTechs(): TechNode[] {
  return Object.values(TECHS);
}

/**
 * 按类别获取科技
 */
export function getTechsByCategory(category: string): TechNode[] {
  return Object.values(TECHS).filter(tech => tech.category === category);
}

/**
 * 按时代获取科技
 */
export function getTechsByEra(era: TechEra): TechNode[] {
  return Object.values(TECHS).filter(tech => tech.era === era);
}

/**
 * 获取可解锁的科技
 */
export function getAvailableTechs(unlockedTechs: string[]): TechNode[] {
  return Object.values(TECHS).filter(tech => {
    if (unlockedTechs.includes(tech.id)) return false;
    const prerequisitesMet = tech.prerequisites.every(prereq => 
      unlockedTechs.includes(prereq)
    );
    return prerequisitesMet;
  });
}

/**
 * 获取推荐的科技
 */
export function getRecommendedTechs(unlockedTechs: string[], count: number = 3): TechNode[] {
  return getAvailableTechs(unlockedTechs)
    .sort((a, b) => (b.recommendedPriority || 0) - (a.recommendedPriority || 0))
    .slice(0, count);
}

/**
 * 获取科技依赖关系（用于绘制连线）
 */
export function getTechConnections(): Array<{ from: string; to: string }> {
  const connections: Array<{ from: string; to: string }> = [];
  for (const tech of Object.values(TECHS)) {
    for (const prereq of tech.prerequisites) {
      connections.push({ from: prereq, to: tech.id });
    }
  }
  return connections;
}

/**
 * 注册新科技（用于模组扩展）
 */
export function registerTech(tech: TechNode): void {
  TECHS[tech.id] = tech;
}

/**
 * 覆盖科技数据（用于模组扩展）
 */
export function overrideTechs(newTechs: Record<string, TechNode>): void {
  Object.assign(TECHS, newTechs);
}
