
# Excel Farm - 游戏开发文档 (PRD)

## 目录
1. [项目概述](#项目概述)
2. [技术架构](#技术架构)
3. [核心系统模块](#核心系统模块)
4. [数据结构设计](#数据结构设计)
5. [业务逻辑流程](#业务逻辑流程)
6. [UI交互规范](#ui交互规范)
7. [API接口说明](#api接口说明)

---

## 项目概述

### 简介
Excel Farm 是一个面向职场人士的模拟经营农场游戏，采用类似 Excel 表格的界面设计，让玩家可以在工作间隙轻松游玩。游戏融合了农场经营、员工管理、冒险探索等多种玩法，同时具有 AI 驱动的叙事系统和多人联机功能。

### 设计理念
- **摸鱼友好**：Excel 风格界面，在工作环境中不易被察觉
- **深度玩法**：包含种植、养殖、工业、贸易、RPG 探索等多种系统
- **AI 驱动**：使用 Google Gemini 等 AI 生成角色背景和叙事内容
- **多人协作**：支持联机共同经营农场

### 技术栈
- **前端框架**：React 19.2.3 + TypeScript 5.8.2
- **构建工具**：Vite 6.2.0
- **UI 库**：Lucide React 0.562.0（图标）
- **AI 服务**：Google Gemini 1.34.0
- **后端服务**：Supabase 2（云存储和联机功能）

---

## 技术架构

### 项目结构
```
Excel/
├── components/          # React 组件
│   ├── rpg/           # RPG 相关组件
│   ├── screens/       # 游戏视图页面
│   └── ui/            # UI 通用组件
├── data/               # 游戏数据定义
├── hooks/              # React Hooks（状态管理和业务逻辑）
├── services/           # 外部服务集成
├── systems/            # 游戏核心系统
│   ├── actions/       # 操作处理
│   ├── rpg/           # RPG 系统
│   └── simulation/    # 模拟系统
├── type/               # TypeScript 类型定义
└── App.tsx             # 应用入口
```

### 核心设计模式

#### 1. Hook 组合模式
游戏状态管理通过多个专用 Hook 组合实现，每个 Hook 负责特定功能域：

- `useGameInit`：初始化游戏状态
- `useGameLoop`：游戏主循环和时间推进
- `useGridInteraction`：地图交互处理
- `useEconomy`：经济系统（买卖、交易）
- `useWorkerManager`：员工管理
- `useBuildingManager`：建筑管理
- `useExpeditionManager`：探险管理
- `useMoyuManager`：社交系统（摸鱼圈）

#### 2. 系统与操作分离
- `systems/` 目录包含纯函数式的游戏逻辑
- `actions/` 目录包含玩家操作的处理函数
- 状态更新通过 `setState` 回调完成，遵循不可变数据模式

---

## 核心系统模块

### 1. 游戏状态系统（GameState）

**文件位置**：`type/state.ts`

```typescript
interface GameState {
  grid: CellData[][];              // 地图网格
  resources: ResourceState;         // 资源状态
  selectedCells: { x: number; y: number }[];
  day: number;                      // 当前天数
  gamePhase: GamePhase;             // 游戏阶段
  workers: WorkerData[];            // 员工列表
  quests: QuestInstance[];          // 任务列表
  environment: EnvironmentState;    // 环境状态
  // ... 更多字段
}
```

### 2. 地图系统（Map System）

**核心文件**：
- `systems/mapGenerator.ts`
- `type/map.ts`
- `components/ui/GridMap.tsx`

地图采用 20x15 的网格布局（可配置），每个单元格包含：
- 地形类型（平原、山脉、水域、荒漠、雪地）
- 建筑类型（农田、仓库、住房等）
- 土壤状态（未耕地、已耕地）
- 生长数据（作物生长进度）
- 员工分配
- 物流信息

### 3. 种植系统（Farming System）

**核心文件**：
- `systems/actions/farmingActions.ts`
- `systems/simulation/growthSystem.ts`
- `data/items_seeds.ts`

**种植流程**：
1. 选择耕地工具（HOE）
2. 点击空地创建农田
3. 选择种子工具（SEED）
4. 在农田上播种
5. 选择浇水工具（WATER）浇水
6. 作物每天生长（受季节、天气、土壤肥力影响）
7. 成熟后使用收获工具（HARVEST）收获

**作物生长公式**：
```
生长速度 = 基础速度 × 季节系数 × 天气系数 × 肥力系数
```

### 4. 建筑系统（Building System）

**核心文件**：
- `systems/buildingSystem.ts`
- `data/gameData.ts`（BUILDINGS 定义）
- `hooks/useBuildingManager.ts`

**建筑分类**：
- FOOD（食品类）：农田、畜棚、厨房等
- RESOURCE（资源类）：仓库、水井、锯木厂等
- INFRA（基建类）：住房、道路等
- COMMERCIAL（商业类）：集市、酒馆等
- INDUSTRY（工业类）：铁匠铺、工坊等
- CIVIC（公共类）：医疗站、博物馆等

**建筑建造流程**：
1. 选择建造工具（BUILD）
2. 选择建筑类型
3. 在可建造地形上放置
4. 消耗金币和木材
5. 进入建造阶段（需要工人推进进度）
6. 建造完成后可使用

### 5. 员工系统（Worker System）

**核心文件**：
- `systems/workerSystem.ts`
- `type/systems.ts`（WorkerData）
- `hooks/useWorkerManager.ts`

**员工属性**：
- 稀有度：R, SR, SSR, UR
- 个性：影响工作行为和心情
- 特质：提供各种增益/减益效果
- 体力、饱食度、健康、心情
- RPG 属性：等级、经验、战斗属性

**员工招募流程**：
1. 建造酒馆
2. 等待新候选人刷新（每7天）
3. 查看候选人简历（AI 生成）
4. 进行面试（可选）
5. 支付招募费用雇佣
6. 分配住房和工作

### 6. 经济系统（Economy System）

**核心文件**：
- `hooks/useEconomy.ts`
- `data/items.ts`
- `systems/merchantSystem.ts`

**交易方式**：
1. NPC 商人：定期出现，买卖物品
2. 集市：玩家自由买卖
3. 联机交易：与其他玩家交易

**物价波动**：
- 受供需关系影响
- 受季节影响
- 稀有物品有溢价

### 7. 环境系统（Environment System）

**核心文件**：
- `systems/environmentSystem.ts`
- `type/enums.ts`（WeatherType, SeasonType）

**季节系统**：
- 春季（SPRING）：适合种植，雨水多
- 夏季（SUMMER）：生长快，可能干旱
- 秋季（AUTUMN）：收获季节，温度适宜
- 冬季（WINTER）：生长慢，需要供暖

**天气系统**：
- 晴天（SUNNY）：最佳生长天气
- 雨天（RAIN）：自动浇水
- 多云（CLOUDY）：正常生长
- 干旱（DROUGHT）：需要频繁浇水
- 热浪（HEAT_WAVE）：可能烧死作物
- 下雪（SNOW）：覆盖土地
- 寒潮（COLD_WAVE）：冻伤作物

### 8. 任务系统（Quest System）

**核心文件**：
- `systems/questSystem.ts`
- `type/quests.ts`
- `data/quests.ts`

**任务类型**：
- 建设任务：建造特定建筑
- 生产任务：生产特定数量物品
- 收集任务：收集特定资源
- 探索任务：探索特定区域

### 9. RPG 探险系统（RPG Expedition System）

**核心文件**：
- `systems/rpg/`
- `components/rpg/`
- `type/rpg.ts`

**探险流程**：
1. 建造作战部
2. 组建探险队（1-4名员工）
3. 选择地牢
4. 进行战斗（回合制）
5. 获得战利品
6. 返回基地

### 10. 社交系统（Moyu System）

**核心文件**：
- `systems/moyuSystem.ts`
- `type/social.ts`
- `components/screens/SocialMediaView.tsx`

功能包括：
- 发帖和评论
- 关注其他玩家
- 点赞
- 投票
- 拼团购

### 11. 物流系统（Logistics System）

**核心文件**：
- `systems/logisticsSystem.ts`
- `type/buildings.ts`（LogisticsData）

**物流网络**：
- 仓库作为物流枢纽
- 道路连接设施
- 搬运工负责运输
- 效率受距离和道路等级影响

---

## 数据结构设计

### 1. 枚举类型（Enums）

**文件位置**：`type/enums.ts`

```typescript
// 单元格类型
CellType = { EMPTY, FARM, BARN, HOUSE, WAREHOUSE, ... }

// 工具类型
ToolType = { CURSOR, HOE, WATER, SEED, HARVEST, BUILD, ... }

// 天气类型
WeatherType = { SUNNY, RAIN, CLOUDY, DROUGHT, ... }

// 季节类型
SeasonType = { SPRING, SUMMER, AUTUMN, WINTER }
```

### 2. 地图单元格数据（CellData）

**文件位置**：`type/buildings.ts`

```typescript
interface CellData {
  id: string;
  x: number;
  y: number;
  type: CellType;
  level: number;
  
  // 农业相关
  soilState: SoilState;
  isWatered: boolean;
  item?: ItemType;
  growth: number;
  currentStage: number;
  readyToHarvest: boolean;
  
  // 建筑相关
  workerId?: string;
  workerIds?: string[];
  constructionData?: ConstructionData;
  processingData?: ProcessingData;
  
  // 地形和环境
  terrain: TerrainType;
  biome: BiomeType;
  fertility: number;
  resourceValue: number;
  
  // 所有权
  ownerId: string | null;
  visibility: VisibilityState;
  
  // 物流
  logistics?: LogisticsData;
  outputSlots?: OutputSlot[];
  roadLevel: RoadLevel;
}
```

### 3. 员工数据（WorkerData）

**文件位置**：`type/systems.ts`

```typescript
interface WorkerData {
  id: string;
  name: string;
  assignedCellId: string | null;  // 工作地点
  homeCellId: string | null;      // 居住地点
  
  // 基础属性
  personality: string;
  rarity: WorkerRarity;  // R, SR, SSR, UR
  gender: '男' | '女';
  age: number;
  traits: string[];
  
  // 状态属性
  stamina: number;
  maxStamina: number;
  satiety: number;
  maxSatiety: number;
  health: number;
  maxHealth: number;
  mood: number;
  status: 'ACTIVE' | 'SICK' | 'HOSPITALIZED' | 'UNPAID';
  
  // 偏好
  favoriteFood: ItemType;
  likedTags: FoodTag[];
  dislikedTags: FoodTag[];
  
  // RPG
  rpg: WorkerRPGData;
  
  // AI 生成的档案
  profile?: WorkerProfile;
}
```

### 4. 资源状态（ResourceState）

**文件位置**：`type/items.ts`

```typescript
interface ResourceState {
  gold: number;
  wood: number;
  maxPopulation: number;
  inventory: Record&lt;ItemType, number&gt;;
  storageUsed: number;
  storageCapacity: number;
}
```

### 5. 建筑定义（BuildingDef）

**文件位置**：`type/buildings.ts`

```typescript
interface BuildingDef {
  type: CellType;
  name: string;
  category: BuildingCategory;
  cost: { gold: number; wood: number };
  maintenanceCost: number;
  workerCapacity: number;
  residentCapacity?: number;
  popCapBonus?: number;
  storageBonus?: number;
  buildTime: number;
  requiredTech?: string;
  allowedTerrains?: TerrainType[];
  forbiddenTerrains?: TerrainType[];
}
```

---

## 业务逻辑流程

### 1. 游戏主循环流程

**文件位置**：`hooks/useGameLoop.ts`

```
玩家点击"下一天"
    ↓
DayTransitionOverlay 显示过渡动画
    ↓
1. 环境更新
   - 季节推进
   - 天气变化
   - 温度计算
    ↓
2. 作物生长
   - 应用生长公式
   - 检查是否成熟
   - 检查是否枯萎
    ↓
3. 动物生产
   - 产蛋/产奶
   - 生成粪便
    ↓
4. 员工状态更新
   - 体力恢复
   - 饱食度下降
   - 心情变化
   - 工作执行
    ↓
5. 建筑运作
   - 加工进度推进
   - 产出物品
    ↓
6. 物流运输
   - 搬运工运输物品
    ↓
7. 维护费用扣除
    ↓
8. 任务进度检查
    ↓
9. 生成季节报告（每30天）
    ↓
天数 + 1
```

### 2. 种植操作流程

**文件位置**：`systems/actions/farmingActions.ts`

```
选择 HOE 工具
    ↓
点击 EMPTY 单元格
    ↓
检查：是否拥有土地？
    ↓
消耗：金币 100 + 木材 20
    ↓
创建 FARM 类型单元格
    ↓
soilState = UNTILLED
    ↓
选择 HOE 工具点击农田
    ↓
soilState = TILLED
    ↓
选择 SEED 工具
    ↓
选择种子类型
    ↓
点击已耕地
    ↓
设置 cell.item = 种子类型
    ↓
growth = 0
currentStage = 0
    ↓
选择 WATER 工具
    ↓
点击农田
    ↓
isWatered = true
    ↓
每天生长...
```

### 3. 员工工作流程

**文件位置**：`systems/workers/workerSimulation.ts`

```
新的一天开始
    ↓
遍历所有 ACTIVE 员工
    ↓
员工有分配的工作？
    ├─ 否 → 闲逛/休息
    │
    └─ 是 → 检查状态
           ├─ 体力 &lt; 20% → 休息
           ├─ 饱食度 &lt; 30% → 饥饿，不工作
           ├─ 生病 → 不工作
           └─ 正常 → 开始工作
                  ↓
           工作类型判断：
           ├─ 农田 → 自动浇水/收获
           ├─ 畜棚 → 喂食/收集产品
           ├─ 建筑 → 推进建造/加工
           └─ 物流 → 搬运物品
                  ↓
           消耗体力
           增加工作进度
           可能产出物品
```

### 4. 建造流程

**文件位置**：`hooks/useBuildingManager.ts`

```
选择 BUILD 工具
    ↓
选择建筑类型
    ↓
点击目标单元格
    ↓
检查：
  - 地形是否允许？
  - 是否拥有该土地？
  - 资源是否足够？
  - 前置科技是否解锁？
    ↓
扣除金币和木材
    ↓
创建 CONSTRUCTION 类型单元格
    ↓
constructionData = {
  targetBuildingType: 目标类型,
  currentProgress: 0,
  totalDuration: 建造时间
}
    ↓
分配员工到该单元格
    ↓
员工工作推进进度
    ↓
进度达到 100%
    ↓
转换为目标建筑类型
    ↓
建筑可用！
```

---

## UI交互规范

### 1. 界面布局

```
┌─────────────────────────────────────────────────┐
│  TopBar (资源、天气、日期)                      │
├─────────────────────────────────────────────────┤
│  Ribbon (快捷操作栏)                             │
├─────────────────────────────────────────────────┤
│  StatsBar (统计信息)                             │
├─────────────────┬──────────────────┬────────────┤
│                 │                  │            │
│   Sidebar       │    GridMap       │  Toolbar   │
│  (右侧面板)     │    (主地图)      │  (工具栏)  │
│                 │                  │            │
├─────────────────┴──────────────────┴────────────┤
│  SheetTabs (视图切换)                            │
├─────────────────────────────────────────────────┤
│  ChatBox (日志和聊天)                            │
└─────────────────────────────────────────────────┘
```

### 2. 主要视图（Sheet Views）

| 视图名称 | 组件文件 | 功能 |
|---------|---------|------|
| MAP | GridMap.tsx | 主地图视图 |
| DASHBOARD | DashboardView.tsx | 数据仪表盘 |
| EXCHANGE | ExchangeView.tsx | 交易市场 |
| LOGISTICS | LogisticsView.tsx | 物流管理 |
| MANAGEMENT | FacilityManager.tsx | 设施管理 |
| STAFF | StaffView.tsx | 员工管理 |
| EXPLORATION | ExplorationView.tsx | 探险视图 |
| SMITHY | SmithyView.tsx | 铁匠铺 |
| COMMUNITY | SocialMediaView.tsx | 社交圈 |

### 3. 快捷键

| 按键 | 功能 |
|-----|------|
| ESC | 老板键（显示 Excel 伪装界面） |
| U | 打开作弊菜单（需先开启作弊模式） |
| 1-9 | 快捷栏工具选择 |

### 4. 老板模式（Boss Mode）

按 ESC 键立即切换到伪装界面，看起来像真实的 Excel 表格，适合在工作环境中使用。

---

## API接口说明

### 1. Supabase 服务

**文件位置**：`services/supabaseClient.ts`

用于：
- 用户认证
- 云存档存储
- 多人联机房间管理
- 实时数据同步

### 2. Gemini AI 服务

**文件位置**：`services/geminiService.ts`

用于：
- 生成员工简历和背景故事
- 生成面试对话
- 生成季节报告内容
- 生成社交帖子

### 3. 存档服务

**文件位置**：`services/saveService.ts`

```typescript
// 保存到云端
saveGameToCloud(playerId: string, state: GameState)

// 从云端加载
loadGameFromCloud(playerId: string)

// 导出到本地文件
exportSaveToFile(state: GameState)

// 从本地文件导入
importSaveFromFile(file: File)
```

---

## 核心常量

**文件位置**：`constants.ts`

```typescript
GRID_ROWS = 20;          // 地图行数
GRID_COLS = 15;          // 地图列数
TICK_RATE_MS = 2000;     // 游戏刷新间隔（毫秒）
```

**季节时长**：`systems/environmentSystem.ts`
- 每个季节持续 30 天

---

## 扩展指南

### 添加新建筑

1. 在 `type/enums.ts` 的 `CellType` 中添加新类型
2. 在 `data/gameData.ts` 的 `BUILDINGS` 中添加定义
3. 在 `components/ui/sidebar/` 中添加对应的侧边栏组件
4. 在 `components/ui/Cell.tsx` 中添加渲染逻辑

### 添加新物品

1. 在 `type/enums.ts` 的 `ItemType` 中添加新类型
2. 在 `data/items.ts` 的 `ITEMS` 中添加定义
3. 如需要，在 `data/recipes.ts` 中添加配方

### 添加新系统

1. 在 `systems/` 中创建新的系统文件
2. 在 `hooks/` 中创建对应的 Hook
3. 在 `type/` 中添加类型定义
4. 在 `useGameState` 中集成

---

## 注意事项

1. **不可变数据**：所有状态更新都应创建新对象，不要直接修改
2. **网络同步**：修改 `grid` 或 `workers` 后记得调用 `syncNetworkCell` 或 `syncNetworkWorker`
3. **日志记录**：重要操作使用 `addLog` 记录
4. **类型安全**：充分利用 TypeScript 类型系统，避免 `any` 类型
5. **性能优化**：地图渲染使用虚拟滚动，避免一次性渲染所有单元格

---

## 相关文件速查表

| 功能模块 | 主要文件 |
|---------|---------|
| 游戏入口 | App.tsx |
| 状态管理 | hooks/useGameState.ts |
| 地图交互 | hooks/useGridInteraction.ts |
| 员工管理 | hooks/useWorkerManager.ts, systems/workerSystem.ts |
| 种植系统 | systems/actions/farmingActions.ts, systems/simulation/growthSystem.ts |
| 建筑系统 | hooks/useBuildingManager.ts, systems/buildingSystem.ts |
| 经济系统 | hooks/useEconomy.ts, systems/merchantSystem.ts |
| 环境系统 | systems/environmentSystem.ts |
| 任务系统 | systems/questSystem.ts |
| RPG系统 | systems/rpg/ |
| 社交系统 | systems/moyuSystem.ts |
| 物流系统 | systems/logisticsSystem.ts |
| 数据定义 | data/gameData.ts, data/items.ts, data/recipes.ts |
| 类型定义 | type/ |

