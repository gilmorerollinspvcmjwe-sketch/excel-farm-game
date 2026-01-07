
import { CellType, TerrainType, TechNode, BuildingDef, TerrainDef, BuildingCategory, ItemType } from '../types';
import { ITEMS } from './items';

// Re-export ITEMS for compatibility
export { ITEMS };

// --- Buildings Registry ---
export const BUILDINGS: Record<string, BuildingDef> = {
  [CellType.CAMP]: {
    type: CellType.CAMP,
    name: "农场主小屋",
    category: BuildingCategory.CIVIC,
    cost: { gold: 0, wood: 0 },
    description: "农场的核心。",
    effectDescription: "自带 50 存储空间。",
    allowedTerrains: [TerrainType.PLAINS],
    workerCapacity: 0,
    storageBonus: 50
  },
  [CellType.FARM]: {
    type: CellType.FARM,
    name: "农田",
    category: BuildingCategory.FOOD,
    cost: { gold: 100, wood: 20 },
    description: "种植作物的基础设施。",
    effectDescription: "允许在上面耕作。",
    forbiddenTerrains: [TerrainType.MOUNTAIN, TerrainType.WATER],
    workerCapacity: 0
  },
  [CellType.BARN]: {
    type: CellType.BARN,
    name: "畜棚",
    category: BuildingCategory.FOOD,
    cost: { gold: 400, wood: 150 },
    description: "饲养动物的地方。",
    effectDescription: "允许放置家禽家畜。",
    requiredTech: "AGRICULTURE_1",
    forbiddenTerrains: [TerrainType.MOUNTAIN, TerrainType.WATER],
    workerCapacity: 0
  },
  [CellType.COMPOST]: {
    type: CellType.COMPOST,
    name: "堆肥箱",
    category: BuildingCategory.FOOD,
    cost: { gold: 80, wood: 20 },
    description: "处理有机废弃物。",
    effectDescription: "生产肥料。",
    requiredTech: "SUSTAINABILITY_1",
    workerCapacity: 0
  },
  [CellType.HOUSE]: {
    type: CellType.HOUSE,
    name: "木屋",
    category: BuildingCategory.INFRA,
    cost: { gold: 100, wood: 80 },
    description: "提供居住空间。",
    effectDescription: "人口上限 +2",
    forbiddenTerrains: [TerrainType.WATER],
    workerCapacity: 0
  },
  [CellType.WAREHOUSE]: {
    type: CellType.WAREHOUSE,
    name: "仓库",
    category: BuildingCategory.RESOURCE,
    cost: { gold: 200, wood: 100 },
    description: "储存物资。",
    effectDescription: "库存容量 +100",
    requiredTech: "LOGISTICS_1",
    forbiddenTerrains: [TerrainType.WATER],
    workerCapacity: 0,
    storageBonus: 100
  },
  [CellType.WELL]: {
    type: CellType.WELL,
    name: "水井",
    category: BuildingCategory.RESOURCE,
    cost: { gold: 50, wood: 10 },
    description: "水源设施。",
    effectDescription: "方便取水灌溉。",
    requiredTech: "LOGISTICS_1",
    workerCapacity: 0
  },
  [CellType.MARKET]: {
    type: CellType.MARKET,
    name: "集市",
    category: BuildingCategory.COMMERCIAL,
    cost: { gold: 0, wood: 0 }, 
    description: "交易中心。",
    effectDescription: "点击进入买卖界面。",
    workerCapacity: 0
  },
  [CellType.SCHOOL]: {
    type: CellType.SCHOOL,
    name: "图书馆",
    category: BuildingCategory.CIVIC,
    cost: { gold: 800, wood: 400 },
    description: "学习新知识。",
    effectDescription: "解锁高级科技。",
    requiredTech: "MANAGEMENT_1",
    workerCapacity: 0
  },
  [CellType.CLINIC]: {
    type: CellType.CLINIC,
    name: "诊所",
    category: BuildingCategory.CIVIC,
    cost: { gold: 600, wood: 300 },
    description: "治疗疾病。",
    effectDescription: "保障居民健康。",
    requiredTech: "MANAGEMENT_1",
    workerCapacity: 0
  },
  [CellType.PARK]: {
    type: CellType.PARK,
    name: "公园",
    category: BuildingCategory.CIVIC,
    cost: { gold: 300, wood: 150 },
    description: "休闲场所。",
    effectDescription: "增加满意度。",
    forbiddenTerrains: [TerrainType.WATER],
    workerCapacity: 0
  },
  [CellType.SAWMILL]: {
      type: CellType.SAWMILL,
      name: "锯木厂",
      category: BuildingCategory.INDUSTRY,
      cost: { gold: 300, wood: 150 },
      description: "初级加工设施。",
      effectDescription: "将原木加工成木板。",
      requiredTech: "PROCESSING_1",
      forbiddenTerrains: [TerrainType.WATER],
      workerCapacity: 1,
      processingRecipe: {
          inputs: [{ item: ItemType.WOOD, count: 2 }],
          outputs: [{ item: ItemType.PLANK, count: 1 }],
          actionLogPrefix: "加工"
      }
  },
  [CellType.WORKSHOP]: {
      type: CellType.WORKSHOP,
      name: "工坊",
      category: BuildingCategory.INDUSTRY,
      cost: { gold: 500, wood: 200 },
      description: "制造设施。",
      effectDescription: "将木板制造成工具。",
      requiredTech: "MANUFACTURING_1",
      forbiddenTerrains: [TerrainType.WATER],
      workerCapacity: 1,
      processingRecipe: {
          inputs: [{ item: ItemType.PLANK, count: 2 }],
          outputs: [{ item: ItemType.WOODEN_TOOL, count: 1 }],
          actionLogPrefix: "制造"
      }
  }
};

// --- Tech Tree Registry ---
export const TECHS: Record<string, TechNode> = {
  'AGRICULTURE_1': {
    id: 'AGRICULTURE_1',
    name: '畜牧业',
    description: '掌握饲养动物的技术，解锁畜棚。',
    cost: { gold: 100, wood: 0 },
    prerequisites: []
  },
  'LOGISTICS_1': {
    id: 'LOGISTICS_1',
    name: '基础建设',
    description: '学习建造仓库和水井，更好地管理资源。',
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
  'PROCESSING_1': {
      id: 'PROCESSING_1',
      name: '材料加工',
      description: '解锁锯木厂，将原材料加工为建材。',
      cost: { gold: 400, wood: 200 },
      prerequisites: ['LOGISTICS_1']
  },
  'MANUFACTURING_1': {
      id: 'MANUFACTURING_1',
      name: '初级制造',
      description: '解锁工坊，生产高价值商品。',
      cost: { gold: 800, wood: 400 },
      prerequisites: ['PROCESSING_1']
  },
  'MANAGEMENT_1': {
    id: 'MANAGEMENT_1',
    name: '小镇管理',
    description: '解锁图书馆和诊所，提升居民福利。',
    cost: { gold: 1000, wood: 500 },
    prerequisites: ['AGRICULTURE_1', 'LOGISTICS_1']
  }
};

// --- Helper Functions to Register Content ---
export const registerBuilding = (def: BuildingDef) => {
    BUILDINGS[def.type] = def;
};

export const registerTech = (def: TechNode) => {
    TECHS[def.id] = def;
};

// --- Terrain Registry (Metadata) ---
export const TERRAINS: Record<string, TerrainDef> = {
  [TerrainType.PLAINS]: {
    type: TerrainType.PLAINS,
    name: "平原",
    buildable: true,
    description: "肥沃的平坦土地。"
  },
  [TerrainType.MOUNTAIN]: {
    type: TerrainType.MOUNTAIN,
    name: "山脉",
    buildable: false,
    description: "险峻的岩石地带。"
  },
  [TerrainType.WATER]: {
    type: TerrainType.WATER,
    name: "水域",
    buildable: false,
    description: "河流或湖泊。"
  }
};
