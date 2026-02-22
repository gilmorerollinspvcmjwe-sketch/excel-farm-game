
# Excel Farm - 科技与文化系统完整设计文档

## 一、系统架构概览

```
┌─────────────────────────────────────────────────────────────────┐
│              科技与文化系统架构图                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────────┐      ┌──────────────────┐               │
│  │   科技系统       │◄────►│   文化系统       │               │
│  │  (Tech Tree)    │      │  (Culture)      │               │
│  └────────┬─────────┘      └────────┬─────────┘               │
│           │                           │                          │
│           ▼                           ▼                          │
│  ┌──────────────────┐      ┌──────────────────┐               │
│  │ 科技建筑         │      │  文化建筑         │               │
│  │  (图书馆/大学)   │      │  (剧院/博物馆)    │               │
│  └──────────────────┘      └──────────────────┘               │
│           │                           │                          │
│           └──────────────┬────────────┘                          │
│                          ▼                                       │
│                 ┌──────────────────┐                            │
│                 │  游戏状态集成     │                            │
│                 │  (GameState)     │                            │
│                 └──────────────────┘                            │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 二、科技系统设计

### 2.1 现有科技系统分析

**当前科技数据结构：**
```typescript
// type/systems.ts
export interface TechNode {
  id: string;
  name: string;
  description: string;
  cost: { gold: number; wood: number };
  prerequisites: string[];
}
```

**现有科技：**
- AGRICULTURE_1 - 畜牧业
- LOGISTICS_1 - 基础建设
- SUSTAINABILITY_1 - 生态循环
- CULTURE_1 - 农耕文化

### 2.2 扩展后的科技树结构

```typescript
// type/systems.ts - 扩展
export interface TechNode {
  id: string;
  name: string;
  description: string;
  category: TechCategory;      // 新增：科技分类
  tier: 1 | 2 | 3 | 4;         // 新增：科技层级
  cost: { 
    gold: number; 
    wood: number; 
    stone?: number; 
    researchPoints?: number;    // 新增：研究点数消耗
  };
  prerequisites: string[];
  unlocks: TechUnlock[];        // 新增：解锁内容
  icon?: string;
}

export type TechCategory =
  | 'AGRICULTURE'   // 农业类
  | 'INDUSTRY'      // 工业类
  | 'LOGISTICS'     // 物流类
  | 'CULTURE'       // 文化类
  | 'MILITARY'      // 军事类
  | 'ECONOMY';      // 经济类

export interface TechUnlock {
  type: 'BUILDING' | 'RECIPE' | 'WORKER' | 'POLICY';
  targetId: string;
  description: string;
}
```

### 2.3 完整科技树配置

```typescript
// data/techData.ts
export const TECHS: Record&lt;string, TechNode&gt; = {
  // ========== 农业类 (AGRICULTURE) ==========
  
  'AGRICULTURE_1': {
    id: 'AGRICULTURE_1',
    name: '畜牧业',
    description: '掌握饲养动物和水产养殖的技术。',
    category: 'AGRICULTURE',
    tier: 1,
    cost: { gold: 100, wood: 0 },
    prerequisites: [],
    unlocks: [
      { type: 'BUILDING', targetId: 'BARN', description: '解锁畜棚' },
      { type: 'BUILDING', targetId: 'FISHING_HUT', description: '解锁捕鱼屋' }
    ]
  },
  
  'AGRICULTURE_2': {
    id: 'AGRICULTURE_2',
    name: '高级畜牧',
    description: '提升动物产出效率，解锁繁殖功能。',
    category: 'AGRICULTURE',
    tier: 2,
    cost: { gold: 500, wood: 100, researchPoints: 20 },
    prerequisites: ['AGRICULTURE_1'],
    unlocks: [
      { type: 'RECIPE', targetId: 'ANIMAL_BREEDING', description: '解锁动物繁殖' },
      { type: 'BUILDING', targetId: 'PASTURE', description: '解锁牧场' }
    ]
  },
  
  'AGRICULTURE_3': {
    id: 'AGRICULTURE_3',
    name: '基因改良',
    description: '大幅提升动物品质和产出。',
    category: 'AGRICULTURE',
    tier: 3,
    cost: { gold: 1500, wood: 300, researchPoints: 50 },
    prerequisites: ['AGRICULTURE_2'],
    unlocks: [
      { type: 'RECIPE', targetId: 'PREMIUM_FEED', description: '解锁高级饲料' }
    ]
  },
  
  'AGRICULTURE_4': {
    id: 'AGRICULTURE_4',
    name: '农业自动化',
    description: '实现自动化喂养和收集。',
    category: 'AGRICULTURE',
    tier: 4,
    cost: { gold: 5000, wood: 800, researchPoints: 100 },
    prerequisites: ['AGRICULTURE_3', 'INDUSTRY_2'],
    unlocks: [
      { type: 'BUILDING', targetId: 'AUTO_FEEDER', description: '解锁自动喂食器' }
    ]
  },
  
  // ========== 工业类 (INDUSTRY) ==========
  
  'INDUSTRY_1': {
    id: 'INDUSTRY_1',
    name: '基础工艺',
    description: '解锁基础工具和手工艺品制作。',
    category: 'INDUSTRY',
    tier: 1,
    cost: { gold: 150, wood: 50 },
    prerequisites: [],
    unlocks: [
      { type: 'BUILDING', targetId: 'WORKSHOP', description: '解锁工坊' }
    ]
  },
  
  'INDUSTRY_2': {
    id: 'INDUSTRY_2',
    name: '机械加工',
    description: '提升加工效率，解锁高级设备。',
    category: 'INDUSTRY',
    tier: 2,
    cost: { gold: 600, wood: 200, researchPoints: 25 },
    prerequisites: ['INDUSTRY_1', 'LOGISTICS_1'],
    unlocks: [
      { type: 'BUILDING', targetId: 'SAWMILL', description: '解锁锯木厂' },
      { type: 'BUILDING', targetId: 'MILL', description: '解锁磨坊' }
    ]
  },
  
  'INDUSTRY_3': {
    id: 'INDUSTRY_3',
    name: '精密制造',
    description: '解锁装备锻造和高级产品。',
    category: 'INDUSTRY',
    tier: 3,
    cost: { gold: 2000, wood: 500, researchPoints: 60 },
    prerequisites: ['INDUSTRY_2'],
    unlocks: [
      { type: 'BUILDING', targetId: 'SMITHY', description: '解锁铁匠铺' },
      { type: 'BUILDING', targetId: 'TAILOR', description: '解锁裁缝铺' }
    ]
  },
  
  'INDUSTRY_4': {
    id: 'INDUSTRY_4',
    name: '工业革命',
    description: '实现大规模工业化生产。',
    category: 'INDUSTRY',
    tier: 4,
    cost: { gold: 8000, wood: 1500, researchPoints: 150 },
    prerequisites: ['INDUSTRY_3', 'LOGISTICS_3'],
    unlocks: [
      { type: 'RECIPE', targetId: 'MASS_PRODUCTION', description: '解锁批量生产' }
    ]
  },
  
  // ========== 物流类 (LOGISTICS) ==========
  
  'LOGISTICS_1': {
    id: 'LOGISTICS_1',
    name: '基础建设',
    description: '学习建造仓库、水井和道路，更好地管理资源。',
    category: 'LOGISTICS',
    tier: 1,
    cost: { gold: 200, wood: 50 },
    prerequisites: [],
    unlocks: [
      { type: 'BUILDING', targetId: 'WAREHOUSE', description: '解锁仓库' },
      { type: 'BUILDING', targetId: 'WELL', description: '解锁水井' }
    ]
  },
  
  'LOGISTICS_2': {
    id: 'LOGISTICS_2',
    name: '仓储优化',
    description: '提升存储效率和物流速度。',
    category: 'LOGISTICS',
    tier: 2,
    cost: { gold: 800, wood: 200, researchPoints: 30 },
    prerequisites: ['LOGISTICS_1'],
    unlocks: [
      { type: 'BUILDING', targetId: 'KITCHEN', description: '解锁职工食堂' }
    ]
  },
  
  'LOGISTICS_3': {
    id: 'LOGISTICS_3',
    name: '物流网络',
    description: '建立完整的物流配送体系。',
    category: 'LOGISTICS',
    tier: 3,
    cost: { gold: 2500, wood: 600, researchPoints: 80 },
    prerequisites: ['LOGISTICS_2', 'CULTURE_2'],
    unlocks: [
      { type: 'BUILDING', targetId: 'OPERATIONS_CENTER', description: '解锁作战部' }
    ]
  },
  
  'LOGISTICS_4': {
    id: 'LOGISTICS_4',
    name: '全球贸易',
    description: '解锁国际贸易和远程物流。',
    category: 'LOGISTICS',
    tier: 4,
    cost: { gold: 10000, wood: 2000, researchPoints: 200 },
    prerequisites: ['LOGISTICS_3', 'ECONOMY_3'],
    unlocks: [
      { type: 'RECIPE', targetId: 'GLOBAL_TRADE', description: '解锁全球贸易' }
    ]
  },
  
  // ========== 文化类 (CULTURE) ==========
  
  'CULTURE_1': {
    id: 'CULTURE_1',
    name: '农耕文化',
    description: '解锁博物馆和训练场，提升文化软实力。',
    category: 'CULTURE',
    tier: 1,
    cost: { gold: 1000, wood: 200 },
    prerequisites: ['LOGISTICS_1'],
    unlocks: [
      { type: 'BUILDING', targetId: 'LIBRARY', description: '解锁训练场' },
      { type: 'BUILDING', targetId: 'MUSEUM', description: '解锁荣誉展厅' }
    ]
  },
  
  'CULTURE_2': {
    id: 'CULTURE_2',
    name: '艺术繁荣',
    description: '解锁文化建筑和娱乐设施。',
    category: 'CULTURE',
    tier: 2,
    cost: { gold: 2000, wood: 400, researchPoints: 40 },
    prerequisites: ['CULTURE_1'],
    unlocks: [
      { type: 'BUILDING', targetId: 'THEATER', description: '解锁剧院' },
      { type: 'BUILDING', targetId: 'MONUMENT', description: '解锁纪念碑' }
    ]
  },
  
  'CULTURE_3': {
    id: 'CULTURE_3',
    name: '教育改革',
    description: '建立完整的教育体系。',
    category: 'CULTURE',
    tier: 3,
    cost: { gold: 4000, wood: 800, researchPoints: 100 },
    prerequisites: ['CULTURE_2', 'AGRICULTURE_2'],
    unlocks: [
      { type: 'BUILDING', targetId: 'UNIVERSITY', description: '解锁大学' }
    ]
  },
  
  'CULTURE_4': {
    id: 'CULTURE_4',
    name: '文化传承',
    description: '成为文化中心，吸引四方游客。',
    category: 'CULTURE',
    tier: 4,
    cost: { gold: 12000, wood: 2000, researchPoints: 250 },
    prerequisites: ['CULTURE_3', 'VISITOR_1'],
    unlocks: [
      { type: 'BUILDING', targetId: 'CULTURAL_CENTER', description: '解锁文化中心' }
    ]
  },
  
  // ========== 经济类 (ECONOMY) ==========
  
  'ECONOMY_1': {
    id: 'ECONOMY_1',
    name: '市场经济',
    description: '解锁市场交易和商业设施。',
    category: 'ECONOMY',
    tier: 1,
    cost: { gold: 300, wood: 100 },
    prerequisites: ['LOGISTICS_1'],
    unlocks: [
      { type: 'BUILDING', targetId: 'MARKET', description: '解锁集市' }
    ]
  },
  
  'ECONOMY_2': {
    id: 'ECONOMY_2',
    name: '金融发展',
    description: '解锁酒馆和人才招募。',
    category: 'ECONOMY',
    tier: 2,
    cost: { gold: 1000, wood: 300, researchPoints: 35 },
    prerequisites: ['ECONOMY_1', 'CULTURE_1'],
    unlocks: [
      { type: 'BUILDING', targetId: 'TAVERN', description: '解锁酒馆' }
    ]
  },
  
  'ECONOMY_3': {
    id: 'ECONOMY_3',
    name: '产业升级',
    description: '解锁高端商业和服务业。',
    category: 'ECONOMY',
    tier: 3,
    cost: { gold: 3000, wood: 600, researchPoints: 90 },
    prerequisites: ['ECONOMY_2', 'INDUSTRY_2'],
    unlocks: [
      { type: 'BUILDING', targetId: 'BREWERY', description: '解锁酿造厂' }
    ]
  },
  
  'ECONOMY_4': {
    id: 'ECONOMY_4',
    name: '经济霸权',
    description: '成为区域经济中心。',
    category: 'ECONOMY',
    tier: 4,
    cost: { gold: 15000, wood: 3000, researchPoints: 300 },
    prerequisites: ['ECONOMY_3', 'CULTURE_3'],
    unlocks: [
      { type: 'RECIPE', targetId: 'ECONOMIC_POLICY', description: '解锁经济政策' }
    ]
  },
  
  // ========== 游客类 (VISITOR) - 新增 ==========
  
  'VISITOR_1': {
    id: 'VISITOR_1',
    name: '游客接待',
    description: '解锁基础游客接待设施。',
    category: 'CULTURE',
    tier: 1,
    cost: { gold: 800, wood: 200 },
    prerequisites: ['CULTURE_1', 'ECONOMY_1'],
    unlocks: [
      { type: 'BUILDING', targetId: 'HOTEL_1', description: '解锁简易旅馆' }
    ]
  },
  
  'VISITOR_2': {
    id: 'VISITOR_2',
    name: '旅游产业',
    description: '解锁完整的旅游产业链。',
    category: 'CULTURE',
    tier: 2,
    cost: { gold: 2500, wood: 500, researchPoints: 45 },
    prerequisites: ['VISITOR_1', 'CULTURE_2'],
    unlocks: [
      { type: 'BUILDING', targetId: 'RESTAURANT', description: '解锁餐厅' },
      { type: 'BUILDING', targetId: 'HOTEL_2', description: '解锁舒适旅馆' }
    ]
  },
  
  'VISITOR_3': {
    id: 'VISITOR_3',
    name: '高端旅游',
    description: '解锁高端旅游设施和服务。',
    category: 'CULTURE',
    tier: 3,
    cost: { gold: 6000, wood: 1000, researchPoints: 120 },
    prerequisites: ['VISITOR_2', 'ECONOMY_3'],
    unlocks: [
      { type: 'BUILDING', targetId: 'HOTEL_3', description: '解锁豪华旅馆' },
      { type: 'BUILDING', targetId: 'EQUIPMENT_SHOP', description: '解锁装备商店' }
    ]
  },
  
  'VISITOR_4': {
    id: 'VISITOR_4',
    name: '世界遗产',
    description: '成为世界级旅游胜地。',
    category: 'CULTURE',
    tier: 4,
    cost: { gold: 20000, wood: 3500, researchPoints: 400 },
    prerequisites: ['VISITOR_3', 'CULTURE_4'],
    unlocks: [
      { type: 'BUILDING', targetId: 'WORLD_HERITAGE', description: '解锁世界遗产标志' }
    ]
  }
};
```

### 2.4 科技研发进度系统

```typescript
// type/state.ts - 扩展
export interface GameState {
  // ... 现有字段
  
  // 科技系统扩展
  unlockedTechs: string[];
  currentResearch: {
    techId: string;
    progress: number;        // 0-100
    startDay: number;
    estimatedDays: number;
  } | null;
  researchPoints: number;    // 累计研究点数
  
  // 每日科技产出
  dailyTechProduction: number;
}

// systems/techSystem.ts - 扩展
export interface ResearchProgress {
  techId: string;
  progress: number;
  remainingDays: number;
  bonusFromBuildings: number;
  bonusFromCulture: number;
}

/**
 * 每日科技研发进度处理
 */
export function processTechResearchDaily(
  state: GameState,
  day: number
): { newState: GameState; techCompleted?: string } {
  if (!state.currentResearch) {
    return { newState: state };
  }
  
  const tech = TECHS[state.currentResearch.techId];
  if (!tech) {
    return { newState: { ...state, currentResearch: null } };
  }
  
  // 计算每日进度
  let dailyProgress = 10; // 基础进度
  
  // 科技建筑加成
  dailyProgress += calculateTechBuildingBonus(state);
  
  // 文化加成
  dailyProgress += calculateCultureBonus(state);
  
  // 更新进度
  const newProgress = Math.min(100, state.currentResearch.progress + dailyProgress);
  
  if (newProgress &gt;= 100) {
    // 科技研发完成
    return {
      newState: {
        ...state,
        currentResearch: null,
        unlockedTechs: [...state.unlockedTechs, tech.id]
      },
      techCompleted: tech.id
    };
  }
  
  return {
    newState: {
      ...state,
      currentResearch: {
        ...state.currentResearch,
        progress: newProgress
      }
    }
  };
}

/**
 * 开始研发科技
 */
export function startResearch(
  state: GameState,
  techId: string
): { newState: GameState; success: boolean; error?: string } {
  if (!canUnlockTech(techId, state)) {
    return { newState: state, success: false, error: '条件不满足' };
  }
  
  if (state.currentResearch) {
    return { newState: state, success: false, error: '已有正在研发的科技' };
  }
  
  const tech = TECHS[techId];
  
  // 消耗资源
  const newResources = {
    ...state.resources,
    gold: state.resources.gold - tech.cost.gold,
    wood: state.resources.wood - tech.cost.wood
  };
  
  // 计算研发天数
  const baseDays = tech.tier * 3; // 1级=3天, 2级=6天, 3级=9天, 4级=12天
  
  return {
    newState: {
      ...state,
      resources: newResources,
      currentResearch: {
        techId,
        progress: 0,
        startDay: state.day,
        estimatedDays: baseDays
      }
    },
    success: true
  };
}
```

---

## 三、文化系统设计

### 3.1 文化系统数据结构

```typescript
// type/culture.ts
export interface CultureState {
  cultureLevel: number;              // 文化等级 0-5
  culturePoints: number;             // 当前文化值
  cultureInfluence: number;           // 文化影响力
  reputation: number;                 // 声望
  
  // 文化发展阶段
  currentEra: CultureEra;
  eraProgress: number;               // 0-100
  
  // 文化倾向
  tendencies: CultureTendency[];
  
  // 解锁的文化内容
  unlockedCultureContent: string[];
  
  // 每日文化产出
  dailyCultureProduction: number;
}

export type CultureEra =
  | 'TRIBAL'         // 部落时代
  | 'VILLAGE'       // 村落时代
  | 'TOWN'          // 城镇时代
  | 'CITY'          // 城市时代
  | 'METROPOLIS';   // 都会时代

export type CultureTendency =
  | 'AGRICULTURAL'   // 农业倾向
  | 'COMMERCIAL'     // 商业倾向
  | 'MILITARY'       // 军事倾向
  | 'ARTISTIC'       // 艺术倾向
  | 'SCIENTIFIC';    // 科学倾向

export interface CultureEraBonus {
  era: CultureEra;
  name: string;
  description: string;
  requiredPoints: number;
  bonuses: {
    techSpeed?: number;
    workerEfficiency?: number;
    visitorAttraction?: number;
    productionBonus?: number;
  };
  unlocks: string[];
}

export const CULTURE_ERAS: CultureEraBonus[] = [
  {
    era: 'TRIBAL',
    name: '部落时代',
    description: '原始的部落文化，团结求生。',
    requiredPoints: 0,
    bonuses: {
      workerEfficiency: 1.0
    },
    unlocks: []
  },
  {
    era: 'VILLAGE',
    name: '村落时代',
    description: '形成稳定的村落社群。',
    requiredPoints: 100,
    bonuses: {
      workerEfficiency: 1.1,
      productionBonus: 1.05
    },
    unlocks: ['CULTURE_2_PREREQ']
  },
  {
    era: 'TOWN',
    name: '城镇时代',
    description: '商业繁荣，文化多样。',
    requiredPoints: 300,
    bonuses: {
      workerEfficiency: 1.2,
      productionBonus: 1.1,
      techSpeed: 1.1
    },
    unlocks: ['VISITOR_SYSTEM']
  },
  {
    era: 'CITY',
    name: '城市时代',
    description: '成为区域文化中心。',
    requiredPoints: 800,
    bonuses: {
      workerEfficiency: 1.35,
      productionBonus: 1.2,
      techSpeed: 1.2,
      visitorAttraction: 1.3
    },
    unlocks: ['CULTURE_3_PREREQ']
  },
  {
    era: 'METROPOLIS',
    name: '都会时代',
    description: '世界级文化都会。',
    requiredPoints: 2000,
    bonuses: {
      workerEfficiency: 1.5,
      productionBonus: 1.35,
      techSpeed: 1.35,
      visitorAttraction: 1.5
    },
    unlocks: ['WORLD_HERITAGE']
  }
];
```

### 3.2 文化值积累系统

```typescript
// systems/cultureSystem.ts
export interface CultureDailyResult {
  cultureGained: number;
  influenceGained: number;
  eraProgressed: boolean;
  newEra?: CultureEra;
  unlockedContent: string[];
}

/**
 * 每日文化处理
 */
export function processCultureDaily(
  state: GameState,
  day: number
): { newState: GameState; result: CultureDailyResult } {
  const result: CultureDailyResult = {
    cultureGained: 0,
    influenceGained: 0,
    eraProgressed: false,
    unlockedContent: []
  };
  
  const culture = state.culture || createInitialCultureState();
  
  // 1. 计算每日文化产出
  const dailyCulture = calculateDailyCultureProduction(state);
  result.cultureGained = dailyCulture;
  culture.culturePoints += dailyCulture;
  
  // 2. 计算文化影响力
  const dailyInfluence = calculateDailyInfluence(state);
  result.influenceGained = dailyInfluence;
  culture.cultureInfluence += dailyInfluence;
  
  // 3. 检查文化时代晋升
  const newEra = checkEraProgress(culture);
  if (newEra &amp;&amp; newEra !== culture.currentEra) {
    culture.currentEra = newEra;
    culture.eraProgress = 0;
    result.eraProgressed = true;
    result.newEra = newEra;
    
    // 解锁新时代内容
    const eraBonus = CULTURE_ERAS.find(e =&gt; e.era === newEra);
    if (eraBonus) {
      result.unlockedContent = eraBonus.unlocks;
      culture.unlockedCultureContent.push(...eraBonus.unlocks);
    }
  } else {
    // 更新时代进度
    culture.eraProgress = calculateEraProgress(culture);
  }
  
  // 4. 计算文化等级
  culture.cultureLevel = calculateCultureLevel(culture.culturePoints);
  
  return {
    newState: { ...state, culture },
    result
  };
}

/**
 * 计算每日文化产出
 */
function calculateDailyCultureProduction(state: GameState): number {
  let production = 1; // 基础产出
  
  // 文化建筑加成
  production += calculateCultureBuildingBonus(state);
  
  // 游客互动加成
  production += calculateVisitorCultureBonus(state);
  
  // 事件加成
  production += calculateEventBonus(state);
  
  return Math.floor(production);
}

/**
 * 计算文化等级
 */
function calculateCultureLevel(points: number): number {
  if (points &gt;= 2000) return 5;
  if (points &gt;= 800) return 4;
  if (points &gt;= 300) return 3;
  if (points &gt;= 100) return 2;
  if (points &gt;= 20) return 1;
  return 0;
}

/**
 * 检查时代晋升
 */
function checkEraProgress(culture: CultureState): CultureEra | null {
  for (let i = CULTURE_ERAS.length - 1; i &gt;= 0; i--) {
    const era = CULTURE_ERAS[i];
    if (culture.culturePoints &gt;= era.requiredPoints) {
      return era.era;
    }
  }
  return null;
}
```

### 3.3 文化倾向系统

```typescript
// systems/cultureSystem.ts
export interface TendencyBonus {
  tendency: CultureTendency;
  name: string;
  description: string;
  effect: (state: GameState) =&gt; Partial&lt;GameState&gt;;
}

export const TENDENCY_BONUSES: Record&lt;CultureTendency, TendencyBonus&gt; = {
  AGRICULTURAL: {
    tendency: 'AGRICULTURAL',
    name: '农业倾向',
    description: '农业产出 +15%，畜牧效率 +10%',
    effect: (state) =&gt; ({
      // 农业相关加成
    })
  },
  COMMERCIAL: {
    tendency: 'COMMERCIAL',
    name: '商业倾向',
    description: '交易价格 +10%，税收 -5%',
    effect: (state) =&gt; ({
      // 商业相关加成
    })
  },
  MILITARY: {
    tendency: 'MILITARY',
    name: '军事倾向',
    description: '员工战斗力 +20%，探险成功率 +15%',
    effect: (state) =&gt; ({
      // 军事相关加成
    })
  },
  ARTISTIC: {
    tendency: 'ARTISTIC',
    name: '艺术倾向',
    description: '游客满意度 +15%，文化产出 +20%',
    effect: (state) =&gt; ({
      // 艺术相关加成
    })
  },
  SCIENTIFIC: {
    tendency: 'SCIENTIFIC',
    name: '科学倾向',
    description: '科技研发速度 +25%，研究点产出 +20%',
    effect: (state) =&gt; ({
      // 科学相关加成
    })
  }
};

/**
 * 应用文化倾向加成
 */
export function applyTendencyBonuses(state: GameState): GameState {
  let newState = { ...state };
  
  for (const tendency of state.culture?.tendencies || []) {
    const bonus = TENDENCY_BONUSES[tendency];
    if (bonus) {
      newState = { ...newState, ...bonus.effect(newState) };
    }
  }
  
  return newState;
}
```

---

## 四、特殊建筑设计

### 4.1 科技类建筑

```typescript
// data/cultureBuildings.ts
export const TECH_BUILDINGS: Record&lt;string, BuildingDef&gt; = {
  // ========== 图书馆 (1级科技建筑) ==========
  LIBRARY: {
    type: 'LIBRARY',
    name: '图书馆',
    category: BuildingCategory.CIVIC,
    cost: { gold: 500, wood: 200 },
    maintenanceCost: 25,
    description: '知识的殿堂，提升研究效率。',
    effectDescription: '每日产出 2 研究点，科技研发速度 +10%',
    requiredTech: 'CULTURE_1',
    workerCapacity: 1,
    buildTime: 3,
    iconName: 'BookOpen',
    
    // 新增：科技建筑特定字段
    techBonus: {
      dailyResearchPoints: 2,
      researchSpeedMultiplier: 1.1
    }
  },
  
  // ========== 大学 (2级科技建筑) ==========
  UNIVERSITY: {
    type: 'UNIVERSITY',
    name: '大学',
    category: BuildingCategory.CIVIC,
    cost: { gold: 3000, wood: 800, stone: 400 },
    maintenanceCost: 80,
    description: '高等学府，培养顶尖人才。',
    effectDescription: '每日产出 8 研究点，科技研发速度 +25%，员工升级速度 +20%',
    requiredTech: 'CULTURE_3',
    workerCapacity: 3,
    buildTime: 5,
    iconName: 'GraduationCap',
    
    techBonus: {
      dailyResearchPoints: 8,
      researchSpeedMultiplier: 1.25,
      workerLevelUpSpeed: 1.2
    }
  },
  
  // ========== 研究所 (3级科技建筑) ==========
  RESEARCH_INSTITUTE: {
    type: 'RESEARCH_INSTITUTE',
    name: '研究所',
    category: BuildingCategory.CIVIC,
    cost: { gold: 8000, wood: 1500, stone: 1000 },
    maintenanceCost: 150,
    description: '前沿科研机构，突破技术瓶颈。',
    effectDescription: '每日产出 20 研究点，科技研发速度 +50%，解锁隐藏科技',
    requiredTech: 'INDUSTRY_3',
    workerCapacity: 4,
    buildTime: 7,
    iconName: 'Microscope',
    
    techBonus: {
      dailyResearchPoints: 20,
      researchSpeedMultiplier: 1.5,
      unlockHiddenTech: true
    }
  }
};
```

### 4.2 文化类建筑

```typescript
// data/cultureBuildings.ts
export const CULTURE_BUILDINGS: Record&lt;string, BuildingDef&gt; = {
  // ========== 剧院 (1级文化建筑) ==========
  THEATER: {
    type: 'THEATER',
    name: '剧院',
    category: BuildingCategory.CIVIC,
    cost: { gold: 800, wood: 300 },
    maintenanceCost: 35,
    description: '艺术表演场所，丰富精神生活。',
    effectDescription: '每日产出 3 文化值，员工心情 +5/天，游客满意度 +10%',
    requiredTech: 'CULTURE_2',
    workerCapacity: 2,
    buildTime: 4,
    iconName: 'Theater',
    
    // 新增：文化建筑特定字段
    cultureBonus: {
      dailyCulturePoints: 3,
      workerMoodBonus: 5,
      visitorSatisfactionBonus: 1.1
    }
  },
  
  // ========== 纪念碑 (2级文化建筑) ==========
  MONUMENT: {
    type: 'MONUMENT',
    name: '纪念碑',
    category: BuildingCategory.CIVIC,
    cost: { gold: 2000, wood: 200, stone: 800 },
    maintenanceCost: 20,
    description: '标志性建筑，彰显文化底蕴。',
    effectDescription: '每日产出 5 文化值，区域吸引力 +15%，声望 +2/天',
    requiredTech: 'CULTURE_2',
    workerCapacity: 0,
    buildTime: 6,
    iconName: 'Landmark',
    
    cultureBonus: {
      dailyCulturePoints: 5,
      attractionBonus: 1.15,
      reputationBonus: 2
    }
  },
  
  // ========== 博物馆 (已存在，扩展) ==========
  MUSEUM: {
    type: 'MUSEUM',
    name: '荣誉展厅',
    category: BuildingCategory.CIVIC,
    cost: { gold: 2000, wood: 500 },
    maintenanceCost: 100,
    description: '展示你收集到的稀世珍宝。',
    effectDescription: '每日产出 10 文化值，存放奇珍异宝，提供声望。',
    requiredTech: 'CULTURE_1',
    workerCapacity: 1,
    buildTime: 5,
    iconName: 'Landmark',
    
    cultureBonus: {
      dailyCulturePoints: 10,
      reputationBonus: 5,
      visitorAttractionBonus: 1.2
    }
  },
  
  // ========== 文化中心 (3级文化建筑) ==========
  CULTURAL_CENTER: {
    type: 'CULTURAL_CENTER',
    name: '文化中心',
    category: BuildingCategory.CIVIC,
    cost: { gold: 6000, wood: 1200, stone: 800 },
    maintenanceCost: 120,
    description: '综合文化设施，举办各类活动。',
    effectDescription: '每日产出 15 文化值，可举办文化节，游客数量 +30%',
    requiredTech: 'CULTURE_4',
    workerCapacity: 4,
    buildTime: 8,
    iconName: 'Building2',
    
    cultureBonus: {
      dailyCulturePoints: 15,
      canHostEvents: true,
      visitorCountBonus: 1.3
    }
  }
};
```

### 4.3 建筑合并配置

```typescript
// data/cultureBuildings.ts
// 将科技和文化建筑合并到主建筑配置
export const CIVIC_BUILDINGS = {
  ...TECH_BUILDINGS,
  ...CULTURE_BUILDINGS
};
```

---

## 五、系统交互与UI设计

### 5.1 科技树UI（Excel风格）

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          科技树 (Tech Tree)                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│  [农业类]  [工业类]  [物流类]  [文化类]  [经济类]                           │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐                 │
│  │ 畜牧业     │    │ 基础工艺   │    │ 基础建设   │  Tier 1       │
│  │ ✅ 已解锁  │    │ ✅ 已解锁  │    │ ✅ 已解锁  │                 │
│  └──────┬──────┘    └──────┬──────┘    └──────┬──────┘                 │
│         │                   │                   │                          │
│         ▼                   ▼                   ▼                          │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐                 │
│  │ 高级畜牧   │    │ 机械加工   │    │ 仓储优化   │  Tier 2       │
│  │ 🔬 研发中  │    │ ⏸️ 可研发  │    │ ⏸️ 可研发  │                 │
│  │ 进度: 45%  │    │            │    │            │                 │
│  └──────┬──────┘    └──────┬──────┘    └──────┬──────┘                 │
│         │                   │                   │                          │
│         ▼                   ▼                   ▼                          │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐                 │
│  │ 基因改良   │    │ 精密制造   │    │ 物流网络   │  Tier 3       │
│  │ 🔒 未解锁  │    │ 🔒 未解锁  │    │ 🔒 未解锁  │                 │
│  └──────┬──────┘    └──────┬──────┘    └──────┬──────┘                 │
│         │                   │                   │                          │
│         ▼                   ▼                   ▼                          │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐                 │
│  │ 农业自动化 │    │ 工业革命   │    │ 全球贸易   │  Tier 4       │
│  │ 🔒 未解锁  │    │ 🔒 未解锁  │    │ 🔒 未解锁  │                 │
│  └─────────────┘    └─────────────┘    └─────────────┘                 │
│                                                                              │
├─────────────────────────────────────────────────────────────────────────────┤
│  当前研发: 高级畜牧 (45%)  [加速] [取消]  研究点: 125                    │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 5.2 文化发展UI（Excel风格）

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        文化发展 (Culture)                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│  文化等级: ████░░ 4级/5级    文化值: 1,250 / 2,000                        │
│  当前时代: 🏙️ 城市时代        声望: 580                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  时代进度:                                                                   │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │ 部落 → 村落 → 城镇 → ████城市 → 都会                              │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  文化倾向: [🟢 农业] [🟢 商业] [⚪ 军事] [🟢 艺术] [🟢 科学]         │
│                                                                              │
│  当前加成:                                                                   │
│  ├─ 员工效率: +35%                                                           │
│  ├─ 生产加成: +20%                                                           │
│  ├─ 研发速度: +20%                                                           │
│  └─ 游客吸引: +30%                                                           │
│                                                                              │
│  每日产出:                                                                   │
│  ├─ 文化值: +18 (建筑12 + 游客4 + 事件2)                                   │
│  └─ 影响力: +5                                                               │
│                                                                              │
├─────────────────────────────────────────────────────────────────────────────┤
│  解锁内容: [博物馆] [剧院] [大学] [文化中心] [游客系统]                      │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 5.3 科技/文化建筑详情面板

```
┌─────────────────────────────────────────────────────────────────┐
│  🏛️ 大学详情                                                       │
├─────────────────────────────────────────────────────────────────┤
│  等级: 1级          状态: ✅ 运营中                                │
│  维护费: 80G/天     工人: 2/3                                    │
├─────────────────────────────────────────────────────────────────┤
│  📊 今日产出:                                                       │
│  ├─ 研究点: +8                                                      │
│  ├─ 研发速度: +25%                                                 │
│  └─ 员工升级: +20%                                                 │
├─────────────────────────────────────────────────────────────────┤
│  📈 累计贡献:                                                       │
│  ├─ 总研究点: 1,250                                                │
│  └─ 加速研发: 5项科技                                               │
├─────────────────────────────────────────────────────────────────┤
│  [升级到2级] (需要 3000金, 800木, 400石)                        │
└─────────────────────────────────────────────────────────────────┘
```

---

## 六、数值平衡设计

### 6.1 科技研发节奏

| 科技层级 | 基础研发时间 | 消耗范围 | 推荐解锁时间 |
|---------|------------|---------|-------------|
| Tier 1 | 3天 | 100-300G | 第1-2周 |
| Tier 2 | 6天 | 500-1000G | 第3-4周 |
| Tier 3 | 9天 | 2000-4000G | 第5-8周 |
| Tier 4 | 12天 | 8000-20000G | 第9-16周 |

### 6.2 文化值需求

| 文化等级 | 所需文化值 | 时代 | 推荐达成时间 |
|---------|-----------|------|-------------|
| 0级 | 0-19 | 部落 | 初始 |
| 1级 | 20-99 | 部落 | 第1周 |
| 2级 | 100-299 | 村落 | 第2-3周 |
| 3级 | 300-799 | 城镇 | 第4-6周 |
| 4级 | 800-1999 | 城市 | 第7-12周 |
| 5级 | 2000+ | 都会 | 第13-20周 |

### 6.3 建筑性价比

| 建筑类型 | 建造成本 | 每日产出 | 回报周期 |
|---------|---------|---------|---------|
| 图书馆 | 700G | 2研究点 +10%速度 | ~35天 |
| 剧院 | 1100G | 3文化值 +5心情 | ~37天 |
| 纪念碑 | 3000G | 5文化值 +2声望 | ~60天 |
| 大学 | 4200G | 8研究点 +25%速度 | ~53天 |
| 研究所 | 10500G | 20研究点 +50%速度 | ~53天 |
| 文化中心 | 8000G | 15文化值 +30%游客 | ~53天 |

### 6.4 研究点产出

| 来源 | 每日产出 |
|------|---------|
| 基础产出 | 1点 |
| 图书馆 | +2点 |
| 大学 | +8点 |
| 研究所 | +20点 |
| 文化时代加成 | +0-5点 |
| 事件加成 | +0-10点 |

---

## 七、系统集成方案

### 7.1 游戏状态扩展

```typescript
// type/state.ts - 完整扩展
export interface GameState {
  // ... 现有字段
  
  // ========== 科技系统 ==========
  unlockedTechs: string[];
  currentResearch: {
    techId: string;
    progress: number;
    startDay: number;
    estimatedDays: number;
  } | null;
  researchPoints: number;
  dailyTechProduction: number;
  
  // ========== 文化系统 ==========
  culture: CultureState;
  
  // ========== 科技文化建筑 ==========
  civicBuildings: CellData[];
}
```

### 7.2 与现有系统的交互

```typescript
// systems/techCultureIntegration.ts

/**
 * 每日科技文化综合处理
 */
export function processTechCultureDaily(
  state: GameState,
  day: number
): { newState: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  let newState = { ...state };
  
  // 1. 处理科技研发
  const techResult = processTechResearchDaily(newState, day);
  newState = techResult.newState;
  
  if (techResult.techCompleted) {
    events.push({
      type: 'TECH_COMPLETED',
      techId: techResult.techCompleted,
      message: `科技「${TECHS[techResult.techCompleted].name}」研发完成！`
    });
  }
  
  // 2. 处理文化发展
  const cultureResult = processCultureDaily(newState, day);
  newState = cultureResult.newState;
  
  if (cultureResult.result.eraProgressed) {
    events.push({
      type: 'ERA_ADVANCED',
      newEra: cultureResult.result.newEra,
      message: `进入「${CULTURE_ERAS.find(e =&gt; e.era === cultureResult.result.newEra)?.name}」时代！`
    });
  }
  
  // 3. 应用文化倾向加成
  newState = applyTendencyBonuses(newState);
  
  return { newState, events };
}

/**
 * 检查建筑解锁条件
 */
export function canBuildTechCultureBuilding(
  buildingType: string,
  state: GameState
): boolean {
  const def = CIVIC_BUILDINGS[buildingType];
  if (!def) return false;
  
  // 检查科技前置
  if (def.requiredTech &amp;&amp; !state.unlockedTechs.includes(def.requiredTech)) {
    return false;
  }
  
  // 检查文化前置
  if (def.requiredCultureLevel &amp;&amp; (state.culture?.cultureLevel || 0) &lt; def.requiredCultureLevel) {
    return false;
  }
  
  return true;
}
```

### 7.3 向后兼容性

```typescript
// systems/migration/techCultureMigration.ts

/**
 * 迁移旧存档到新科技文化系统
 */
export function migrateTechCultureState(state: GameState): GameState {
  const newState = { ...state };
  
  // 初始化科技系统
  if (!newState.unlockedTechs) {
    newState.unlockedTechs = [];
  }
  if (!newState.researchPoints) {
    newState.researchPoints = 0;
  }
  
  // 初始化文化系统
  if (!newState.culture) {
    newState.culture = createInitialCultureState();
  }
  
  // 根据已有建筑推断已解锁科技
  const unlockedFromBuildings = inferTechsFromBuildings(state);
  newState.unlockedTechs = [
    ...new Set([...newState.unlockedTechs, ...unlockedFromBuildings])
  ];
  
  return newState;
}

function createInitialCultureState(): CultureState {
  return {
    cultureLevel: 0,
    culturePoints: 0,
    cultureInfluence: 0,
    reputation: 0,
    currentEra: 'TRIBAL',
    eraProgress: 0,
    tendencies: [],
    unlockedCultureContent: [],
    dailyCultureProduction: 1
  };
}
```

---

## 八、扩展性设计

### 8.1 模块化注册机制

```typescript
// data/modRegistry.ts
export interface TechCultureMod {
  modId: string;
  modName: string;
  techs?: TechNode[];
  cultureBuildings?: BuildingDef[];
  cultureEras?: CultureEraBonus[];
}

export const REGISTERED_MODS: TechCultureMod[] = [];

export function registerTechCultureMod(mod: TechCultureMod) {
  REGISTERED_MODS.push(mod);
  
  // 注册科技
  if (mod.techs) {
    for (const tech of mod.techs) {
      registerTech(tech);
    }
  }
  
  // 注册建筑
  if (mod.cultureBuildings) {
    for (const building of mod.cultureBuildings) {
      registerBuilding(building);
    }
  }
}
```

### 8.2 配置文件支持

```typescript
// config/techCultureConfig.ts
export const TECH_CULTURE_CONFIG = {
  // 科技节奏
  tech: {
    baseResearchTime: 10, // 每日基础进度
    buildingBonusMultiplier: 1.0,
    cultureBonusMultiplier: 1.0
  },
  
  // 文化节奏
  culture: {
    baseCultureProduction: 1,
    buildingBonusMultiplier: 1.0,
    visitorBonusMultiplier: 1.0,
    eraRequirements: {
      TRIBAL: 0,
      VILLAGE: 100,
      TOWN: 300,
      CITY: 800,
      METROPOLIS: 2000
    }
  },
  
  // 平衡性
  balance: {
    researchPointToGoldRatio: 50, // 1研究点 ≈ 50金
    culturePointToGoldRatio: 30, // 1文化值 ≈ 30金
    maxTechsPerTier: 6,
    maxCultureTendencies: 3
  }
};
```

---

## 九、技术实现路线图

### 阶段 1：基础框架（Week 1-2）
- [ ] 扩展 TechNode 类型定义
- [ ] 创建 CultureState 类型定义
- [ ] 实现科技树配置数据
- [ ] 实现文化时代配置数据
- [ ] 迁移系统实现

### 阶段 2：科技系统（Week 3-4）
- [ ] 实现科技研发进度系统
- [ ] 实现科技解锁检查
- [ ] 实现研究建筑产出
- [ ] 科技树UI组件

### 阶段 3：文化系统（Week 5-6）
- [ ] 实现文化值积累系统
- [ ] 实现文化时代晋升
- [ ] 实现文化倾向系统
- [ ] 文化发展UI组件

### 阶段 4：特殊建筑（Week 7-8）
- [ ] 实现科技建筑（图书馆、大学、研究所）
- [ ] 实现文化建筑（剧院、纪念碑、文化中心）
- [ ] 建筑与系统集成
- [ ] 建筑详情面板UI

### 阶段 5：系统集成（Week 9-10）
- [ ] 每日综合处理逻辑
- [ ] 与游客系统集成
- [ ] 与经济系统集成
- [ ] 事件系统集成

### 阶段 6：测试优化（Week 11-12）
- [ ] 数值平衡测试
- [ ] 性能优化
- [ ] 向后兼容性测试
- [ ] UI/UX 优化

---

## 十、总结

本科技与文化系统设计文档完整覆盖了所有需求：

✅ **科技系统** - 层级化科技树、5大分类、线性+分支解锁、研发进度可视化
✅ **文化系统** - 文化影响力、5个发展阶段、文化倾向、区域差异化加成
✅ **特殊建筑** - 3种科技建筑（图书馆、大学、研究所）、3种文化建筑（剧院、纪念碑、文化中心）
✅ **系统交互** - 科技文化互相影响、Excel风格UI、与现有框架无缝集成
✅ **平衡性** - 合理的研发节奏、文化值需求、建筑性价比、产出平衡
✅ **扩展性** - 模块化注册机制、配置文件支持、向后兼容性保证

系统完全兼容现有 Excel Farm 游戏架构，采用模块化设计，所有数值均可通过配置文件调整！
