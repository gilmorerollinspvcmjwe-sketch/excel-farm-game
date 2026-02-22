
import { CellType, TerrainType, TechNode, BuildingDef, TerrainDef, BuildingCategory, ItemType } from '../types';
import { ITEMS } from './items';

export { ITEMS };

export const BUILDINGS: Record<string, BuildingDef> = {
  [CellType.CONSTRUCTION]: {
      type: CellType.CONSTRUCTION,
      name: "施工现场",
      category: BuildingCategory.INFRA,
      cost: { gold: 0, wood: 0 },
      maintenanceCost: 0,
      description: "正在施工中...",
      effectDescription: "需要工人才能推进进度。",
      workerCapacity: 1,
      buildTime: 0
  },
  [CellType.CAMP]: {
    type: CellType.CAMP,
    name: "农场主小屋",
    category: BuildingCategory.INFRA,
    cost: { gold: 0, wood: 0 },
    maintenanceCost: 0, // 基地免费
    description: "农场的核心。",
    effectDescription: "自带 200 存储空间。",
    allowedTerrains: [TerrainType.PLAINS, TerrainType.DESERT, TerrainType.SNOW], 
    workerCapacity: 4, // Changed from 0 to 4 to allow Logistics Workers
    residentCapacity: 1, 
    popCapBonus: 1,      
    storageBonus: 200,
    buildTime: 0,
    transportCapacity: 500 // Base logistic power
  },
  [CellType.FARM]: {
    type: CellType.FARM,
    name: "农田",
    category: BuildingCategory.FOOD,
    cost: { gold: 100, wood: 20 },
    maintenanceCost: 0, // 土地无维护费
    description: "种植作物的基础设施。",
    effectDescription: "允许在上面耕作。",
    forbiddenTerrains: [TerrainType.MOUNTAIN, TerrainType.WATER],
    workerCapacity: 1, 
    buildTime: 1,
    transportLoad: 5 // Low load
  },
  [CellType.BARN]: {
    type: CellType.BARN,
    name: "畜棚",
    category: BuildingCategory.FOOD,
    cost: { gold: 400, wood: 150 },
    maintenanceCost: 10,
    description: "饲养动物的地方。",
    effectDescription: "允许放置家禽家畜。",
    requiredTech: "AGRICULTURE_1",
    forbiddenTerrains: [TerrainType.MOUNTAIN, TerrainType.WATER],
    workerCapacity: 1, 
    buildTime: 3,
    transportLoad: 15 // Medium load (Feed + Produce)
  },
  [CellType.COMPOST]: {
    type: CellType.COMPOST,
    name: "堆肥箱",
    category: BuildingCategory.FOOD,
    cost: { gold: 80, wood: 20 },
    maintenanceCost: 2,
    description: "处理有机废弃物。",
    effectDescription: "生产肥料。",
    requiredTech: "SUSTAINABILITY_1",
    workerCapacity: 1, 
    buildTime: 1,
    transportLoad: 5
  },
  [CellType.KITCHEN]: {
    type: CellType.KITCHEN,
    name: "职工食堂",
    category: BuildingCategory.FOOD,
    cost: { gold: 500, wood: 200 },
    maintenanceCost: 15,
    description: "烹饪美味佳肴。",
    effectDescription: "消耗食材制作高级料理，提升员工心情。",
    requiredTech: "LOGISTICS_1",
    workerCapacity: 1,
    buildTime: 2,
    iconName: 'ChefHat',
    transportLoad: 20
  },
  [CellType.HOUSE]: {
    type: CellType.HOUSE,
    name: "木屋",
    category: BuildingCategory.INFRA,
    cost: { gold: 100, wood: 80 },
    maintenanceCost: 5,
    description: "提供居住空间。",
    effectDescription: "增加招募上限并提供床位。",
    forbiddenTerrains: [TerrainType.WATER],
    workerCapacity: 0,
    residentCapacity: 3, 
    popCapBonus: 2,      
    buildTime: 2
  },
  [CellType.WAREHOUSE]: {
    type: CellType.WAREHOUSE,
    name: "仓库",
    category: BuildingCategory.RESOURCE,
    cost: { gold: 200, wood: 100 },
    maintenanceCost: 10,
    description: "物流集散中心。",
    effectDescription: "库存+500，可配置搬运工大幅提升物流范围。",
    requiredTech: "LOGISTICS_1",
    forbiddenTerrains: [TerrainType.WATER],
    workerCapacity: 4, // High worker capacity for Porters
    storageBonus: 500,
    buildTime: 2,
    transportCapacity: 200 // Lower base, scales with workers
  },
  [CellType.WELL]: {
    type: CellType.WELL,
    name: "水井",
    category: BuildingCategory.RESOURCE,
    cost: { gold: 50, wood: 10 },
    maintenanceCost: 2,
    description: "水源设施。",
    effectDescription: "分配工人可生产水。",
    requiredTech: "LOGISTICS_1",
    workerCapacity: 1, 
    buildTime: 1,
    transportLoad: 20 // Heavy water
  },
  [CellType.MARKET]: {
    type: CellType.MARKET,
    name: "集市",
    category: BuildingCategory.COMMERCIAL,
    cost: { gold: 0, wood: 0 }, 
    maintenanceCost: 0,
    description: "交易中心。",
    effectDescription: "点击进入买卖界面。",
    workerCapacity: 0,
    buildTime: 0
  },
  [CellType.SAWMILL]: {
    type: CellType.SAWMILL,
    name: "锯木厂",
    category: BuildingCategory.INDUSTRY,
    cost: { gold: 300, wood: 50 },
    maintenanceCost: 15,
    description: "加工木材。",
    effectDescription: "提高木材加工效率。",
    workerCapacity: 1,
    buildTime: 2,
    transportLoad: 30 // Logs are heavy
  },
  [CellType.SMITHY]: {
    type: CellType.SMITHY,
    name: "铁匠铺",
    category: BuildingCategory.INDUSTRY,
    cost: { gold: 500, wood: 200 }, 
    maintenanceCost: 20,
    description: "打造装备。",
    effectDescription: "解锁装备锻造功能。",
    workerCapacity: 1,
    buildTime: 3,
    iconName: 'Anvil',
    transportLoad: 25
  },
  [CellType.LIBRARY]: {
    type: CellType.LIBRARY,
    name: "训练场",
    category: BuildingCategory.CIVIC,
    cost: { gold: 500, wood: 200 },
    maintenanceCost: 25,
    description: "员工进修技能的场所。",
    effectDescription: "消耗技能书学习战斗技能。",
    requiredTech: "CULTURE_1",
    workerCapacity: 1,
    buildTime: 3,
    iconName: 'BookOpen'
  },
  [CellType.TAVERN]: {
    type: CellType.TAVERN,
    name: "酒馆",
    category: BuildingCategory.COMMERCIAL,
    cost: { gold: 500, wood: 200 },
    maintenanceCost: 30,
    description: "人才招募中心。",
    effectDescription: "升级可招募更高品质(SSR/UR)员工。",
    workerCapacity: 0,
    buildTime: 3,
    upgradeCosts: [
        { gold: 500, wood: 0 }, 
        { gold: 5000, wood: 0 }
    ]
  },
  [CellType.FISHING_HUT]: {
    type: CellType.FISHING_HUT,
    name: "捕鱼屋",
    category: BuildingCategory.FOOD,
    cost: { gold: 150, wood: 50 },
    maintenanceCost: 5,
    description: "建在水上的设施。",
    effectDescription: "投放诱饵，等待收获。",
    allowedTerrains: [TerrainType.WATER],
    requiredTech: "AGRICULTURE_1", 
    workerCapacity: 1,
    buildTime: 2,
    iconName: 'Anchor',
    transportLoad: 10
  },
  [CellType.CLINIC]: {
    type: CellType.CLINIC,
    name: "医疗站",
    category: BuildingCategory.INFRA,
    cost: { gold: 600, wood: 150 },
    maintenanceCost: 50,
    description: "治疗生病的员工。",
    effectDescription: "收容病号，草药治疗效果提升 20%。",
    workerCapacity: 1, 
    buildTime: 3,
    iconName: 'HeartPulse'
  },
  [CellType.MUSEUM]: {
    type: CellType.MUSEUM,
    name: "荣誉展厅",
    category: BuildingCategory.CIVIC,
    cost: { gold: 2000, wood: 500 },
    maintenanceCost: 100, // 奢侈品
    description: "展示你收集到的稀世珍宝。",
    effectDescription: "存放奇珍异宝，提供声望。",
    requiredTech: "CULTURE_1",
    workerCapacity: 1,
    buildTime: 5,
    iconName: 'Landmark'
  },
  [CellType.OPERATIONS_CENTER]: {
    type: CellType.OPERATIONS_CENTER,
    name: "作战部",
    category: BuildingCategory.INFRA,
    cost: { gold: 800, wood: 400 },
    maintenanceCost: 80,
    description: "处理外部业务危机的指挥中心。",
    effectDescription: "允许派遣员工外出探险。",
    requiredTech: "LOGISTICS_1",
    workerCapacity: 0, 
    buildTime: 3,
    iconName: 'Swords'
  },
  [CellType.WORKSHOP]: {
      type: CellType.WORKSHOP,
      name: "工坊",
      category: BuildingCategory.INDUSTRY,
      cost: { gold: 200, wood: 100 },
      maintenanceCost: 10,
      description: "制作基础工具和手工艺品。",
      effectDescription: "提供工具制造能力。",
      workerCapacity: 1,
      buildTime: 2,
      iconName: 'Hammer',
      transportLoad: 15
  },
  [CellType.MILL]: {
      type: CellType.MILL,
      name: "磨坊",
      category: BuildingCategory.FOOD,
      cost: { gold: 300, wood: 150 },
      maintenanceCost: 15,
      description: "加工谷物。",
      effectDescription: "将小麦玉米磨成面粉。",
      requiredTech: "AGRICULTURE_1",
      workerCapacity: 1,
      buildTime: 2,
      iconName: 'Windmill',
      transportLoad: 20
  },
  [CellType.TAILOR]: {
      type: CellType.TAILOR,
      name: "裁缝铺",
      category: BuildingCategory.INDUSTRY,
      cost: { gold: 400, wood: 100 },
      maintenanceCost: 20,
      description: "纺织与制衣。",
      effectDescription: "制作布料和衣物。",
      workerCapacity: 1,
      buildTime: 3,
      iconName: 'Scissors',
      transportLoad: 15
  },
  [CellType.BREWERY]: {
      type: CellType.BREWERY,
      name: "酿造厂",
      category: BuildingCategory.FOOD,
      cost: { gold: 600, wood: 300 },
      maintenanceCost: 40,
      description: "发酵饮品。",
      effectDescription: "将作物转化为高价值酒水。",
      requiredTech: "SUSTAINABILITY_1",
      workerCapacity: 1,
      buildTime: 4,
      iconName: 'Beer',
      transportLoad: 25
  },
  [CellType.PUB]: {
      type: CellType.PUB,
      name: "员工酒吧",
      category: BuildingCategory.COMMERCIAL,
      cost: { gold: 800, wood: 400 },
      maintenanceCost: 50,
      description: "社交与娱乐场所。",
      effectDescription: "员工可在此消费酒水回复心情。",
      workerCapacity: 1,
      buildTime: 3,
      iconName: 'Martini'
  },
  [CellType.LUMBER_YARD]: {
    type: CellType.LUMBER_YARD,
    name: "劈柴院",
    category: BuildingCategory.INDUSTRY,
    cost: { gold: 150, wood: 50 },
    maintenanceCost: 5,
    description: "将原木加工成易燃的柴火。",
    effectDescription: "生产柴火用于供暖。",
    workerCapacity: 1,
    buildTime: 1,
    iconName: 'Axe',
    transportLoad: 20
  },
  [CellType.ROAD_DIRT]: {
    type: CellType.ROAD_DIRT,
    name: "土路",
    category: BuildingCategory.INFRA,
    cost: { gold: 10, wood: 0 },
    maintenanceCost: 0,
    description: "简单的道路。",
    effectDescription: "连接设施，构建物流网络。",
    workerCapacity: 0,
    buildTime: 0
  },
  [CellType.ROAD_STONE]: {
    type: CellType.ROAD_STONE,
    name: "石路",
    category: BuildingCategory.INFRA,
    cost: { gold: 50, wood: 5 },
    maintenanceCost: 1,
    description: "铺设平整的石路。",
    effectDescription: "高效连接设施，降低运输损耗。",
    requiredTech: "LOGISTICS_1",
    workerCapacity: 0,
    buildTime: 0
  },
  // --- AQUACULTURE BUILDINGS ---
  [CellType.CRAB_TRAP]: {
    type: CellType.CRAB_TRAP,
    name: '蟹笼',
    category: BuildingCategory.FOOD,
    cost: { gold: 200, wood: 50 },
    maintenanceCost: 5,
    description: '专门用于捕捉螃蟹的陷阱。',
    effectDescription: '投放诱饵，专门捕捉螃蟹，有更高概率捕获螃蟹。',
    allowedTerrains: [TerrainType.WATER],
    requiredTech: 'AGRICULTURE_1',
    workerCapacity: 1,
    buildTime: 2,
    iconName: 'Anchor',
    transportLoad: 8
  },
  [CellType.FISHING_NET]: {
    type: CellType.FISHING_NET,
    name: '渔网',
    category: BuildingCategory.FOOD,
    cost: { gold: 300, wood: 100, stone: 30 },
    maintenanceCost: 8,
    description: '大型渔网，一次可捕获多条鱼。',
    effectDescription: '使用渔网，有更高的捕获量和效率。',
    allowedTerrains: [TerrainType.WATER],
    requiredTech: 'AGRICULTURE_1',
    workerCapacity: 2,
    buildTime: 3,
    iconName: 'Fish',
    transportLoad: 20
  },
  [CellType.LONGLINE]: {
    type: CellType.LONGLINE,
    name: '延绳钓',
    category: BuildingCategory.FOOD,
    cost: { gold: 400, wood: 120 },
    maintenanceCost: 10,
    description: '专业垂钓设备，可捕获大型鱼类。',
    effectDescription: '专门捕获鲈鱼等大型鱼类的专业设备。',
    allowedTerrains: [TerrainType.WATER],
    requiredTech: 'AGRICULTURE_1',
    workerCapacity: 1,
    buildTime: 4,
    iconName: 'Fish',
    transportLoad: 15
  },
  [CellType.FISH_POND]: {
    type: CellType.FISH_POND,
    name: '鱼塘',
    category: BuildingCategory.FOOD,
    cost: { gold: 500, wood: 200, stone: 100 },
    maintenanceCost: 10,
    description: '人工挖掘的鱼塘，用于养殖淡水鱼。',
    effectDescription: '养殖草鱼，可定期收获，提供稳定的鱼类供应。',
    forbiddenTerrains: [TerrainType.MOUNTAIN, TerrainType.WATER],
    requiredTech: 'AGRICULTURE_1',
    workerCapacity: 1,
    buildTime: 3,
    iconName: 'Droplets',
    transportLoad: 25
  },
  [CellType.FISH_CAGE]: {
    type: CellType.FISH_CAGE,
    name: '网箱',
    category: BuildingCategory.FOOD,
    cost: { gold: 700, wood: 250 },
    maintenanceCost: 10,
    description: '浮动网箱，在天然水域养殖鲈鱼。',
    effectDescription: '养殖鲈鱼，生长速度快，品质高。',
    allowedTerrains: [TerrainType.WATER],
    requiredTech: 'AGRICULTURE_1',
    workerCapacity: 1,
    buildTime: 3,
    iconName: 'Droplets',
    transportLoad: 20
  },
  [CellType.CRAB_TANK]: {
    type: CellType.CRAB_TANK,
    name: '蟹池',
    category: BuildingCategory.FOOD,
    cost: { gold: 800, wood: 300, stone: 150 },
    maintenanceCost: 12,
    description: '专门养殖螃蟹的水池。',
    effectDescription: '养殖螃蟹，高价值水产。',
    forbiddenTerrains: [TerrainType.MOUNTAIN],
    requiredTech: 'AGRICULTURE_1',
    workerCapacity: 1,
    buildTime: 4,
    iconName: 'Droplets',
    transportLoad: 15
  },
  // --- CONSUMER BUILDINGS (游客消费建筑) ---
  [CellType.HOTEL_1]: {
    type: CellType.HOTEL_1,
    name: '简易旅馆',
    category: BuildingCategory.CONSUMER,
    cost: { gold: 500, wood: 200 },
    maintenanceCost: 10,
    description: '提供基础住宿服务，吸引普通游客。',
    effectDescription: '可容纳2名游客，提供基础住宿收入。',
    workerCapacity: 1,
    buildTime: 2,
    iconName: 'Home',
    forbiddenTerrains: [TerrainType.WATER, TerrainType.MOUNTAIN],
    residentCapacity: 0,
    popCapBonus: 0
  },
  [CellType.HOTEL_2]: {
    type: CellType.HOTEL_2,
    name: '舒适旅馆',
    category: BuildingCategory.CONSUMER,
    cost: { gold: 1500, wood: 400, stone: 200 },
    maintenanceCost: 25,
    description: '提供舒适的住宿体验，吸引中高端游客。',
    effectDescription: '可容纳4名游客，提供更高住宿收入。',
    workerCapacity: 2,
    buildTime: 3,
    iconName: 'Home',
    forbiddenTerrains: [TerrainType.WATER, TerrainType.MOUNTAIN],
    residentCapacity: 0,
    popCapBonus: 0
  },
  [CellType.HOTEL_3]: {
    type: CellType.HOTEL_3,
    name: '豪华旅馆',
    category: BuildingCategory.CONSUMER,
    cost: { gold: 5000, wood: 1000, stone: 500 },
    maintenanceCost: 50,
    description: '提供奢华的住宿服务，吸引高端游客。',
    effectDescription: '可容纳8名游客，提供高额住宿收入。',
    workerCapacity: 4,
    buildTime: 5,
    iconName: 'Home',
    forbiddenTerrains: [TerrainType.WATER, TerrainType.MOUNTAIN],
    residentCapacity: 0,
    popCapBonus: 0
  },
  [CellType.RESTAURANT]: {
    type: CellType.RESTAURANT,
    name: '餐厅',
    category: BuildingCategory.CONSUMER,
    cost: { gold: 800, wood: 300, stone: 100 },
    maintenanceCost: 15,
    description: '提供各类美食，满足游客的餐饮需求。',
    effectDescription: '可同时服务6名游客，提供餐饮收入。',
    workerCapacity: 2,
    buildTime: 2,
    iconName: 'UtensilsCrossed',
    forbiddenTerrains: [TerrainType.WATER, TerrainType.MOUNTAIN],
    residentCapacity: 0,
    popCapBonus: 0
  },
  [CellType.SNACK_STAND]: {
    type: CellType.SNACK_STAND,
    name: '小吃摊',
    category: BuildingCategory.CONSUMER,
    cost: { gold: 200, wood: 100 },
    maintenanceCost: 5,
    description: '提供快捷小吃，价格实惠。',
    effectDescription: '可同时服务3名游客，提供小吃收入。',
    workerCapacity: 1,
    buildTime: 1,
    iconName: 'Cookie',
    forbiddenTerrains: [TerrainType.WATER, TerrainType.MOUNTAIN],
    residentCapacity: 0,
    popCapBonus: 0
  },
  [CellType.EQUIPMENT_SHOP]: {
    type: CellType.EQUIPMENT_SHOP,
    name: '装备商店',
    category: BuildingCategory.CONSUMER,
    cost: { gold: 1200, wood: 400, stone: 200 },
    maintenanceCost: 20,
    description: '出售各类装备，满足游客购物需求。',
    effectDescription: '可同时服务4名游客，提供装备销售收入。',
    workerCapacity: 2,
    buildTime: 3,
    iconName: 'ShoppingBag',
    forbiddenTerrains: [TerrainType.WATER, TerrainType.MOUNTAIN],
    residentCapacity: 0,
    popCapBonus: 0
  },
  [CellType.SOUVENIR_SHOP]: {
    type: CellType.SOUVENIR_SHOP,
    name: '纪念品店',
    category: BuildingCategory.CONSUMER,
    cost: { gold: 600, wood: 200, stone: 100 },
    maintenanceCost: 12,
    description: '出售特色纪念品，让游客带走美好回忆。',
    effectDescription: '可同时服务5名游客，提供纪念品收入。',
    workerCapacity: 1,
    buildTime: 2,
    iconName: 'Gift',
    forbiddenTerrains: [TerrainType.WATER, TerrainType.MOUNTAIN],
    residentCapacity: 0,
    popCapBonus: 0
  }
};

export const TECHS: Record<string, TechNode> = {
  'AGRICULTURE_1': {
    id: 'AGRICULTURE_1',
    name: '畜牧业',
    description: '掌握饲养动物和水产养殖的技术。',
    cost: { gold: 100, wood: 0 },
    prerequisites: []
  },
  'LOGISTICS_1': {
    id: 'LOGISTICS_1',
    name: '基础建设',
    description: '学习建造仓库、水井和道路，更好地管理资源。',
    cost: { gold: 200, wood: 50 },
    prerequisites: []
  },
  'SUSTAINABILITY_1': {
    id: 'SUSTAINABILITY_1',
    name: '生态循环',
    description: '解锁堆肥技术，利用废弃物。',
    cost: { gold: 300, wood: 50 },
    prerequisites: ['AGRICULTURE_1']
  },
  'CULTURE_1': {
    id: 'CULTURE_1',
    name: '农耕文化',
    description: '解锁博物馆和训练场，提升文化软实力。',
    cost: { gold: 1000, wood: 200 },
    prerequisites: ['LOGISTICS_1']
  }
};

export const registerBuilding = (def: BuildingDef) => {
    BUILDINGS[def.type] = def;
};

export const registerTech = (def: TechNode) => {
    TECHS[def.id] = def;
};

export const overrideBuildings = (newBuildings: Record<string, BuildingDef>) => {
    Object.assign(BUILDINGS, newBuildings);
};

export const overrideTechs = (newTechs: Record<string, TechNode>) => {
    Object.assign(TECHS, newTechs);
};

export const TERRAINS: Record<string, TerrainDef> = {
  [TerrainType.PLAINS]: {
    type: TerrainType.PLAINS,
    name: "平原",
    buildable: true,
    description: "肥沃的平坦土地。",
    baseTemperature: 0
  },
  [TerrainType.MOUNTAIN]: {
    type: TerrainType.MOUNTAIN,
    name: "山脉",
    buildable: false,
    description: "险峻的岩石地带。",
    baseTemperature: -5
  },
  [TerrainType.WATER]: {
    type: TerrainType.WATER,
    name: "水域",
    buildable: false,
    description: "河流或湖泊。",
    baseTemperature: -2
  },
  [TerrainType.DESERT]: {
    type: TerrainType.DESERT,
    name: "荒漠",
    buildable: true,
    description: "干燥炎热，适合耐旱作物。",
    baseTemperature: 15
  },
  [TerrainType.SNOW]: {
    type: TerrainType.SNOW,
    name: "雪地",
    buildable: true,
    description: "寒冷冻土，作物生长缓慢。",
    baseTemperature: -20
  }
};
