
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
