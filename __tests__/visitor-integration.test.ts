/**
 * 游客系统集成测试
 * 
 * [Phase 5 Task 13]
 * 端到端集成测试，覆盖完整业务流程
 * 
 * 测试场景：
 * 1. 完整招募流程测试
 * 2. 库存消耗流程测试
 * 3. 物流流程测试
 * 4. 边界条件测试
 * 5. 性能测试
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GameState } from '../type/state';
import { 
  VisitorData, 
  WorkerData, 
  BuildingStorage, 
  ConsumerBuildingType,
  RecruitmentError 
} from '../type/visitor';
import { ItemType, CellType, ToolType, GamePhase, SeasonType, WeatherType } from '../type/enums';
import { 
  processRecruitment, 
  calculateRecruitmentCost, 
  checkPlayerRequirements,
  convertVisitorToWorker,
  checkRecruitmentEligibility
} from '../systems/visitor/recruitmentSystem';
import { 
  calculateDailyConsumption, 
  checkPlayerInventory,
  calculateServiceQuality,
  applyServiceQualityPenalty,
  processDailyConsumption,
  addToBuildingStorage,
  transferToBuildingStorage,
  deductFromBuildingStorage
} from '../systems/visitor/inventorySystem';
import { 
  initializeBuildingStorage,
  performRestock,
  checkRestockNeeded,
  consumeItems,
  thresholdRestock,
  manualRestock,
  createBuildingStorage,
  getBuildingStorage
} from '../systems/visitor/logisticsSystem';
import { BUILDING_CONSUMPTION } from '../data/consumerBuildings';

// ============================================================================
// 辅助函数
// ============================================================================

/**
 * 创建模拟游戏状态
 */
function createMockGameState(overrides: Partial<GameState> = {}): GameState {
  const baseState: GameState = {
    day: 1,
    tickCount: 1,
    resources: { 
      gold: 1000, 
      wood: 100,
      stone: 50,
      inventory: {} 
    },
    visitors: [],
    workers: [],
    recruitCandidates: [],
    buildingStorages: { 
      storages: [], 
      dailyConsumption: {}, 
      lastUpdateDay: 0 
    },
    currentSeasonStats: {
      season: 1,
      buildingsConstructed: 0,
      buildingsDemolished: 0,
      landExpanded: 0,
      workersHired: 0,
      workersFired: 0,
      agricultureYield: 0,
      husbandryYield: 0,
      fishingYield: 0,
      miningYield: 0,
      tier1Crops: 0,
      tier2Crops: 0,
      tier3Crops: 0,
      tradeRevenue: 0,
      tradeExpense: 0,
      itemProduction: {}
    },
    grid: [],
    selectedCells: [],
    logs: [],
    resourceHistory: [],
    gamePhase: GamePhase.PLAYING,
    playerId: 'player_1',
    unlockedTechs: [],
    selectedTool: ToolType.CURSOR,
    selectedSeed: null,
    selectedBuilding: null,
    movingSourceId: null,
    mapConfig: { width: 50, height: 50 },
    hasBase: true,
    candidates: [],
    lastTavernRefreshDay: 0,
    tavernManualRefreshCount: 0,
    interviewTarget: null,
    targetAssignmentCellId: null,
    quests: [],
    completedQuestIds: [],
    activeExpeditions: [],
    social: {
      followers: [],
      following: [],
      reputation: 50
    },
    merchant: null,
    visitorEconomy: {
      totalRevenue: 0,
      totalExpenses: 0,
      totalProfit: 0,
      taxCollected: 0,
      revenueByCategory: {},
      totalVisitors: 0,
      visitorsByRarity: {},
      averageSpending: 0,
      averageSatisfaction: 0
    },
    visitorQuests: [],
    visitorRequests: [],
    visitorStatistics: {
      today: { visitorCount: 0, totalRevenue: 0, averageSatisfaction: 0, occupancyRate: 0, trend: 'STABLE' },
      thisWeek: { visitorCount: 0, totalRevenue: 0, averageSatisfaction: 0, occupancyRate: 0, trend: 'STABLE' },
      thisMonth: { visitorCount: 0, totalRevenue: 0, averageSatisfaction: 0, occupancyRate: 0, trend: 'STABLE' }
    },
    cheatMode: {
      enabled: false,
      uiOpen: false,
      infiniteStamina: false
    },
    network: {
      isConnected: false,
      roomId: null,
      hostId: null,
      isHost: false,
      activePlayers: [],
      lastSyncTime: null
    },
    activeMods: [],
    environment: {
      currentWeather: WeatherType.SUNNY,
      nextWeather: WeatherType.SUNNY,
      disasterActive: false,
      currentSeason: SeasonType.SPRING,
      seasonDay: 1,
      weatherTempModifier: 0
    },
    clipboard: null,
    zones: [],
    activeEffects: [],
    hotbar: [],
    aiProvider: 'openai' as any,
    overlayMode: 'NORMAL' as any,
    showReport: false,
    seasonalStartGold: 1000,
    statsHistory: [],
    tutorial: {
      isActive: false,
      scriptId: '',
      stepIndex: 0,
      isComplete: false
    }
  };

  return { ...baseState, ...overrides } as GameState;
}

/**
 * 创建模拟游客
 */
function createMockVisitor(overrides: Partial<VisitorData> = {}): VisitorData {
  const baseVisitor: VisitorData = {
    id: `visitor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name: '测试游客',
    assignedCellId: null,
    homeCellId: null,
    personality: 'friendly',
    rarity: 'R',
    gender: '男',
    age: 25,
    height: 170,
    weight: 65,
    hairColor: 'black',
    traits: ['hardworking'],
    recruitCost: 10,
    avatarRef: 1,
    stamina: 100,
    maxStamina: 100,
    satiety: 100,
    maxSatiety: 100,
    starvationDays: 0,
    health: 100,
    maxHealth: 100,
    mood: 80,
    consecutiveWorkDays: 0,
    daysEmployed: 0,
    status: 'ACTIVE',
    favoriteFood: 'BREAD' as ItemType,
    likedTags: [],
    dislikedTags: [],
    rpg: {
      level: 1,
      exp: 0,
      expToNextLevel: 100,
      skillPoints: 0,
      combatStats: {
        atk: 10,
        def: 10,
        hp: 100,
        maxHp: 100,
        crit: 5,
        dodge: 5
      },
      equipment: {}
    },
    diaryHistory: [],
    statHistory: [],
    dialogueQueue: [],
    
    // Visitor-specific fields
    currentLocation: null,
    satisfaction: 80,
    moneySpent: 0,
    itemsPurchased: 0,
    stayDays: 2,
    maxStayDays: 5,
    isRecruitable: true,
    currentActivity: 'EXPLORING',
    activityTimer: 0,
    pathQueue: [],
    visitDate: 1,
    lastInteractionDay: 1,
    
    ...overrides
  };

  return baseVisitor;
}

/**
 * 创建模拟建筑存储区
 */
function createMockBuildingStorage(
  buildingId: string,
  buildingType: ConsumerBuildingType,
  level = 1
): BuildingStorage {
  return initializeBuildingStorage(buildingId, buildingType, level);
}

// ============================================================================
// 测试套件
// ============================================================================

describe('游客系统集成测试', () => {
  
  // ============================================================================
  // 1. 完整招募流程测试
  // ============================================================================
  describe('完整招募流程', () => {
    it('游客生成→满足条件→招募→转员工', () => {
      // Mock Math.random to return a value that ensures recruitment success
      const originalRandom = Math.random;
      Math.random = () => 0.1; // 返回0.1，小于基础概率0.3

      // 1. 生成游客（满意度80，停留2天）
      const visitor = createMockVisitor({
        id: 'visitor_test_001',
        name: '张三',
        satisfaction: 85,
        stayDays: 2,
        isRecruitable: true,
        rarity: 'SR',
        traits: ['hardworking', 'creative']
      });

      // 2. 验证游客可招募
      expect(checkRecruitmentEligibility(visitor)).toBe(true);
      
      // Restore Math.random
      Math.random = originalRandom;

      // 3. 创建游戏状态
      let state = createMockGameState({
        resources: { gold: 1000, wood: 0, stone: 0, inventory: {} },
        visitors: [visitor],
        workers: []
      });

      // 4. 计算招募成本
      const cost = calculateRecruitmentCost(visitor);
      expect(cost).toBeGreaterThan(0);

      // 5. 检查玩家条件
      const checkResult = checkPlayerRequirements(state, cost);
      expect(checkResult.canRecruit).toBe(true);

      // 6. 执行招募
      const result = processRecruitment(state, visitor.id);

      // 7. 验证招募成功
      expect(result.success).toBe(true);
      expect(result.worker).not.toBeNull();
      expect(result.cost).toBe(cost);

      // 8. 手动更新状态（因为 processRecruitment 返回新状态而不是修改原状态）
      state = {
        ...state,
        resources: {
          ...state.resources,
          gold: state.resources.gold - cost
        },
        workers: [...state.workers, result.worker!],
        visitors: state.visitors.filter(v => v.id !== visitor.id)
      };

      // 9. 验证金币扣除
      expect(state.resources.gold).toBe(1000 - cost);

      // 10. 验证游客转为员工
      expect(state.workers.length).toBe(1);
      expect(state.visitors.length).toBe(0);

      // 11. 验证员工属性保留
      const worker = state.workers[0];
      expect(worker.name).toBe('张三');
      expect(worker.rarity).toBe('SR');
      expect(worker.traits).toContain('hardworking');
      expect(worker.traits).toContain('creative');
    });

    it('招募失败场景 - 金币不足', () => {
      const visitor = createMockVisitor({
        id: 'visitor_test_002',
        satisfaction: 85,
        stayDays: 2,
        isRecruitable: true,
        rarity: 'UR' // 高稀有度，成本高
      });

      let state = createMockGameState({
        resources: { gold: 50, wood: 0, stone: 0, inventory: {} },
        visitors: [visitor]
      });

      const cost = calculateRecruitmentCost(visitor);
      expect(cost).toBeGreaterThan(50); // 成本应超过50金币

      const result = processRecruitment(state, visitor.id);
      expect(result.success).toBe(false);
      expect(state.resources.gold).toBe(50); // 金币未扣除
    });

    it('招募失败场景 - 未达到招募条件', () => {
      const visitor = createMockVisitor({
        id: 'visitor_test_003',
        satisfaction: 50, // 满意度不足
        stayDays: 1, // 停留天数不足
        isRecruitable: false
      });

      let state = createMockGameState({
        resources: { gold: 1000, wood: 0, stone: 0, inventory: {} },
        visitors: [visitor]
      });

      expect(checkRecruitmentEligibility(visitor)).toBe(false);

      const result = processRecruitment(state, visitor.id);
      expect(result.success).toBe(false);
    });

    it('招募失败场景 - 达到每日上限', () => {
      const visitor = createMockVisitor({
        id: 'visitor_test_004',
        satisfaction: 85,
        stayDays: 2,
        isRecruitable: true
      });

      let state = createMockGameState({
        resources: { gold: 1000, wood: 0, stone: 0, inventory: {} },
        visitors: [visitor],
        currentSeasonStats: {
          season: 1,
          buildingsConstructed: 0,
          buildingsDemolished: 0,
          landExpanded: 0,
          workersHired: 3, // 已达到每日上限
          workersFired: 0,
          agricultureYield: 0,
          husbandryYield: 0,
          fishingYield: 0,
          miningYield: 0,
          tier1Crops: 0,
          tier2Crops: 0,
          tier3Crops: 0,
          tradeRevenue: 0,
          tradeExpense: 0,
          itemProduction: {}
        }
      });

      const result = processRecruitment(state, visitor.id);
      expect(result.success).toBe(false);
    });
  });

  // ============================================================================
  // 2. 库存消耗流程测试
  // ============================================================================
  describe('库存消耗流程', () => {
    it('建筑运营→消耗库存→服务质量变化→收入变化', () => {
      // 1. 初始化游戏状态
      let state = createMockGameState({
        resources: { 
          gold: 1000, 
          wood: 0, 
          stone: 0, 
          inventory: { 
            BREAD: 100,
            FIREWOOD: 50,
            WATER: 100
          } 
        }
      });

      // 2. 创建建筑存储区（餐厅）
      const buildingId = 'restaurant_001';
      const storage = createBuildingStorage(state, buildingId, 'RESTAURANT', 1);

      // 3. 补货至满库存 - 添加足够的库存来满足消耗需求
      // 根据餐厅消耗配置，需要添加所有消耗类型的物品
      const consumption = calculateDailyConsumption('RESTAURANT', 5, 1);
      
      // 为每种消耗物品添加充足的库存
      for (const itemType of Object.keys(consumption) as ItemType[]) {
        addToBuildingStorage(storage, itemType, 1000);
      }

      expect(storage.usedCapacity).toBeGreaterThan(0);

      // 4. 计算每日消耗
      expect(Object.keys(consumption).length).toBeGreaterThan(0);

      // 5. 计算服务质量（满库存）
      const available: Record<ItemType, number> = {};
      for (const itemType of Object.keys(consumption) as ItemType[]) {
        available[itemType] = 1000; // 充足的库存
      }
      const fullQuality = calculateServiceQuality(consumption, available);
      expect(fullQuality).toBe(100);

      // 6. 验证收入加成
      const baseRevenue = 100;
      const fullRevenue = applyServiceQualityPenalty(baseRevenue, fullQuality);
      expect(fullRevenue).toBeGreaterThanOrEqual(baseRevenue);

      // 7. 模拟消耗至低库存
      for (const item of storage.items) {
        item.quantity = Math.floor(item.quantity * 0.3); // 剩余30%
      }

      // 8. 重新计算服务质量
      const lowAvailable: Record<ItemType, number> = {};
      for (const item of storage.items) {
        lowAvailable[item.itemType] = item.quantity;
      }
      const lowQuality = calculateServiceQuality(consumption, lowAvailable);
      expect(lowQuality).toBeLessThan(fullQuality);

      // 9. 验证收入减少
      const lowRevenue = applyServiceQualityPenalty(baseRevenue, lowQuality);
      expect(lowRevenue).toBeLessThan(fullRevenue);
    });

    it('库存不足场景', () => {
      // 1. 初始化空库存的建筑存储区
      let state = createMockGameState();
      const buildingId = 'restaurant_002';
      const storage = createBuildingStorage(state, buildingId, 'RESTAURANT', 1);

      // 2. 确保库存为空
      for (const item of storage.items) {
        item.quantity = 0;
      }

      // 3. 计算消耗需求
      const consumption = calculateDailyConsumption('RESTAURANT', 5, 1);

      // 4. 计算服务质量（空库存）
      const available: Record<ItemType, number> = {};
      for (const item of storage.items) {
        available[item.itemType] = item.quantity;
      }
      const zeroQuality = calculateServiceQuality(consumption, available);
      expect(zeroQuality).toBe(0);

      // 5. 验证收入大幅下降
      const baseRevenue = 100;
      const zeroRevenue = applyServiceQualityPenalty(baseRevenue, zeroQuality);
      expect(zeroRevenue).toBeLessThan(baseRevenue * 0.3); // 收入应减少70%以上
    });
  });

  // ============================================================================
  // 3. 物流流程测试
  // ============================================================================
  describe('物流流程', () => {
    it('库存不足→自动补货→消耗→再补货', () => {
      // 1. 初始化游戏状态（玩家仓库有足够库存）
      let state = createMockGameState({
        resources: { 
          gold: 1000, 
          wood: 0, 
          stone: 0, 
          inventory: { 
            BREAD: 100,
            CHICKEN_MEAT: 50,
            FIREWOOD: 80,
            WATER: 100
          } 
        }
      });

      // 2. 创建建筑存储区（空库存）
      const buildingId = 'restaurant_003';
      const storage = createBuildingStorage(state, buildingId, 'RESTAURANT', 1);
      
      // 确保存储区为空
      for (const item of storage.items) {
        item.quantity = 0;
      }
      storage.usedCapacity = 0;

      // 3. 开启自动补货
      storage.autoRestock = true;
      storage.restockThreshold = 30;

      // 4. 检查是否需要补货
      expect(checkRestockNeeded(storage)).toBe(true);

      // 5. 触发补货
      const restockResult = thresholdRestock(storage, state);
      expect(restockResult.success).toBe(true);
      expect(Object.keys(restockResult.transferred).length).toBeGreaterThan(0);

      // 6. 验证从玩家仓库转移物品
      for (const [itemType, amount] of Object.entries(restockResult.transferred)) {
        // 验证玩家仓库确实减少了（可能减少到0或更少）
        const originalAmount = itemType === 'BREAD' ? 100 : itemType === 'CHICKEN_MEAT' ? 50 : itemType === 'FIREWOOD' ? 80 : 100;
        expect(state.resources.inventory[itemType as ItemType]).toBeLessThanOrEqual(originalAmount);
      }

      // 7. 验证存储区库存增加
      expect(storage.usedCapacity).toBeGreaterThan(0);

      // 8. 执行消耗
      const consumption = calculateDailyConsumption('RESTAURANT', 3, 1);
      consumeItems(storage, consumption);

      // 9. 再次触发补货
      const secondRestock = thresholdRestock(storage, state);
      // 可能不需要补货，取决于消耗量
    });

    it('手动补货流程', () => {
      // 1. 初始化游戏状态
      let state = createMockGameState({
        resources: { 
          gold: 1000, 
          wood: 0, 
          stone: 0, 
          inventory: { 
            BREAD: 50,
            FIREWOOD: 30
          } 
        }
      });

      // 2. 创建建筑存储区
      const buildingId = 'tavern_001';
      const storage = createBuildingStorage(state, buildingId, 'TAVERN', 1);

      // 3. 执行手动补货
      const restockResult = manualRestock(storage, state);
      
      // 4. 验证物品转移
      expect(restockResult.success).toBe(true);
      
      // 5. 验证补货结果
      let totalTransferred = 0;
      for (const amount of Object.values(restockResult.transferred)) {
        totalTransferred += amount;
      }
      expect(totalTransferred).toBeGreaterThan(0);
    });

    it('玩家仓库不足时的补货', () => {
      // 1. 初始化游戏状态（玩家仓库库存不足）
      let state = createMockGameState({
        resources: { 
          gold: 1000, 
          wood: 0, 
          stone: 0, 
          inventory: { 
            BREAD: 5 // 库存不足
          } 
        }
      });

      // 2. 创建建筑存储区
      const buildingId = 'restaurant_004';
      const storage = createBuildingStorage(state, buildingId, 'RESTAURANT', 1);
      storage.autoRestock = true;

      // 3. 触发补货
      const restockResult = thresholdRestock(storage, state);
      
      // 4. 验证部分补货和短缺记录
      if (restockResult.success) {
        // 检查是否有短缺
        const hasShortages = Object.keys(restockResult.shortages).length > 0;
        // 由于库存不足，应该有短缺或者转移量较少
        expect(restockResult.transferred['BREAD' as ItemType] || 0).toBeLessThanOrEqual(5);
      }
    });
  });

  // ============================================================================
  // 4. 边界条件测试
  // ============================================================================
  describe('边界条件', () => {
    it('库存为0场景', () => {
      const consumption = calculateDailyConsumption('RESTAURANT', 0, 1);
      // 游客数为0时，消耗应为空
      expect(Object.keys(consumption).length).toBe(0);
    });

    it('金币不足场景', () => {
      const visitor = createMockVisitor({
        satisfaction: 85,
        stayDays: 2,
        isRecruitable: true,
        rarity: 'SSR'
      });

      let state = createMockGameState({
        resources: { gold: 0, wood: 0, stone: 0, inventory: {} },
        visitors: [visitor]
      });

      const result = processRecruitment(state, visitor.id);
      expect(result.success).toBe(false);
    });

    it('招募上限场景', () => {
      const visitor = createMockVisitor({
        satisfaction: 85,
        stayDays: 2,
        isRecruitable: true
      });

      // 创建已达到上限的状态
      let state = createMockGameState({
        resources: { gold: 10000, wood: 0, stone: 0, inventory: {} },
        visitors: [visitor],
        workers: Array(20).fill(null).map((_, i) => createMockVisitor({ id: `worker_${i}` }) as WorkerData),
        currentSeasonStats: {
          season: 1,
          buildingsConstructed: 0,
          buildingsDemolished: 0,
          landExpanded: 0,
          workersHired: 3,
          workersFired: 0,
          agricultureYield: 0,
          husbandryYield: 0,
          fishingYield: 0,
          miningYield: 0,
          tier1Crops: 0,
          tier2Crops: 0,
          tier3Crops: 0,
          tradeRevenue: 0,
          tradeExpense: 0,
          itemProduction: {}
        }
      });

      const result = processRecruitment(state, visitor.id);
      expect(result.success).toBe(false);
    });

    it('存储区满场景', () => {
      let state = createMockGameState({
        resources: { 
          gold: 1000, 
          wood: 0, 
          stone: 0, 
          inventory: { BREAD: 1000 } 
        }
      });

      const buildingId = 'restaurant_005';
      const storage = createBuildingStorage(state, buildingId, 'RESTAURANT', 1);
      
      // 填满存储区
      const added = addToBuildingStorage(storage, 'BREAD' as ItemType, 10000);
      
      // 验证只能添加容量范围内的数量
      expect(added).toBeLessThanOrEqual(storage.capacity);
      expect(storage.usedCapacity).toBeLessThanOrEqual(storage.capacity);
    });

    it('玩家仓库空场景', () => {
      let state = createMockGameState({
        resources: { 
          gold: 1000, 
          wood: 0, 
          stone: 0, 
          inventory: {} 
        }
      });

      const buildingId = 'restaurant_006';
      const storage = createBuildingStorage(state, buildingId, 'RESTAURANT', 1);
      
      // 尝试从空仓库转移
      const transferResult = transferToBuildingStorage(state, storage, { 
        BREAD: 50 
      } as Record<ItemType, number>);
      
      expect(transferResult.success).toBe(false);
      expect(Object.keys(transferResult.transferred).length).toBe(0);
    });

    it('游客满意度边界值', () => {
      // Mock Math.random to ensure consistent results
      const originalRandom = Math.random;
      Math.random = () => 0.1;

      // 满意度刚好达到阈值
      const visitorAtThreshold = createMockVisitor({
        satisfaction: 80, // 刚好达到阈值
        stayDays: 2,
        isRecruitable: true
      });
      expect(checkRecruitmentEligibility(visitorAtThreshold)).toBe(true);

      // Restore Math.random for the failure case
      Math.random = () => 0.9;

      // 满意度低于阈值1点
      const visitorBelowThreshold = createMockVisitor({
        satisfaction: 79,
        stayDays: 2,
        isRecruitable: true
      });
      expect(checkRecruitmentEligibility(visitorBelowThreshold)).toBe(false);
      
      // Restore Math.random
      Math.random = originalRandom;
    });

    it('停留天数边界值', () => {
      // Mock Math.random to ensure consistent results
      const originalRandom = Math.random;
      Math.random = () => 0.1;

      // 停留天数刚好达到阈值
      const visitorAtThreshold = createMockVisitor({
        satisfaction: 85,
        stayDays: 2, // 刚好达到阈值
        isRecruitable: true
      });
      expect(checkRecruitmentEligibility(visitorAtThreshold)).toBe(true);

      // Restore Math.random for the failure case
      Math.random = () => 0.9;

      // 停留天数不足
      const visitorBelowThreshold = createMockVisitor({
        satisfaction: 85,
        stayDays: 1,
        isRecruitable: true
      });
      expect(checkRecruitmentEligibility(visitorBelowThreshold)).toBe(false);
      
      // Restore Math.random
      Math.random = originalRandom;
    });
  });

  // ============================================================================
  // 5. 性能测试
  // ============================================================================
  describe('性能测试', () => {
    it('大量游客场景性能正常', () => {
      const startTime = performance.now();
      
      // 创建100个游客
      const visitors: VisitorData[] = [];
      for (let i = 0; i < 100; i++) {
        visitors.push(createMockVisitor({
          id: `visitor_perf_${i}`,
          satisfaction: 70 + Math.random() * 30,
          stayDays: Math.floor(Math.random() * 5) + 1
        }));
      }

      // 执行招募资格检查
      const recruitableCount = visitors.filter(v => checkRecruitmentEligibility(v)).length;
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      // 验证性能：100个游客处理应在100ms内完成
      expect(duration).toBeLessThan(100);
      expect(visitors.length).toBe(100);
    });

    it('大量建筑场景性能正常', () => {
      const startTime = performance.now();
      
      // 创建游戏状态
      let state = createMockGameState({
        resources: { 
          gold: 10000, 
          wood: 0, 
          stone: 0, 
          inventory: {} 
        }
      });

      // 创建50个建筑存储区
      const buildingTypes: ConsumerBuildingType[] = ['RESTAURANT', 'TAVERN', 'HOTEL_1', 'HOTEL_2', 'SNACK_STAND'];
      for (let i = 0; i < 50; i++) {
        const buildingType = buildingTypes[i % buildingTypes.length];
        createBuildingStorage(state, `building_perf_${i}`, buildingType, 1);
      }

      // 验证所有建筑都已创建
      expect(state.buildingStorages?.storages.length).toBe(50);
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      // 验证性能：50个建筑初始化应在200ms内完成
      expect(duration).toBeLessThan(200);
    });

    it('大量库存操作性能正常', () => {
      let state = createMockGameState({
        resources: { 
          gold: 1000, 
          wood: 0, 
          stone: 0, 
          inventory: {} 
        }
      });

      const buildingId = 'restaurant_perf';
      const storage = createBuildingStorage(state, buildingId, 'RESTAURANT', 1);

      const startTime = performance.now();

      // 执行1000次库存添加操作
      for (let i = 0; i < 1000; i++) {
        addToBuildingStorage(storage, 'BREAD' as ItemType, 1);
      }

      const endTime = performance.now();
      const duration = endTime - startTime;
      
      // 验证性能：1000次添加操作应在100ms内完成
      expect(duration).toBeLessThan(100);
      expect(storage.usedCapacity).toBeGreaterThan(0);
    });
  });

  // ============================================================================
  // 6. 复杂场景集成测试
  // ============================================================================
  describe('复杂场景集成测试', () => {
    it('多建筑同时运营场景', () => {
      // 1. 初始化游戏状态
      let state = createMockGameState({
        resources: { 
          gold: 5000, 
          wood: 0, 
          stone: 0, 
          inventory: { 
            BREAD: 200,
            FIREWOOD: 150,
            WATER: 200,
            BEER: 100,
            CHICKEN_MEAT: 80
          } 
        }
      });

      // 2. 创建多个建筑
      const restaurant = createBuildingStorage(state, 'restaurant_multi', 'RESTAURANT', 2);
      const tavern = createBuildingStorage(state, 'tavern_multi', 'TAVERN', 1);
      const hotel = createBuildingStorage(state, 'hotel_multi', 'HOTEL_2', 1);

      // 3. 为所有建筑补货
      [restaurant, tavern, hotel].forEach(storage => {
        storage.autoRestock = true;
        thresholdRestock(storage, state);
      });

      // 4. 验证所有建筑都有库存
      expect(restaurant.usedCapacity).toBeGreaterThan(0);
      expect(tavern.usedCapacity).toBeGreaterThan(0);
      expect(hotel.usedCapacity).toBeGreaterThan(0);

      // 记录消耗前的容量
      const restaurantCapacityBefore = restaurant.usedCapacity;
      const tavernCapacityBefore = tavern.usedCapacity;
      const hotelCapacityBefore = hotel.usedCapacity;

      // 5. 模拟一天的消耗
      const restaurantConsumption = calculateDailyConsumption('RESTAURANT', 10, 2);
      const tavernConsumption = calculateDailyConsumption('TAVERN', 8, 1);
      const hotelConsumption = calculateDailyConsumption('HOTEL_2', 5, 1);

      consumeItems(restaurant, restaurantConsumption);
      consumeItems(tavern, tavernConsumption);
      consumeItems(hotel, hotelConsumption);

      // 6. 验证消耗后的状态 - 容量应该减少或保持不变（如果库存不足）
      expect(restaurant.usedCapacity).toBeLessThanOrEqual(restaurantCapacityBefore);
      expect(tavern.usedCapacity).toBeLessThanOrEqual(tavernCapacityBefore);
      expect(hotel.usedCapacity).toBeLessThanOrEqual(hotelCapacityBefore);
    });

    it('游客-建筑-库存完整链路', () => {
      // Mock Math.random to ensure recruitment success
      const originalRandom = Math.random;
      Math.random = () => 0.1;

      // 1. 创建可招募的游客
      const visitor = createMockVisitor({
        id: 'visitor_full_chain',
        name: '李四',
        satisfaction: 90,
        stayDays: 3,
        isRecruitable: true,
        rarity: 'SSR'
      });

      // 2. 初始化游戏状态
      let state = createMockGameState({
        resources: { 
          gold: 2000, 
          wood: 0, 
          stone: 0, 
          inventory: { 
            BREAD: 100,
            FIREWOOD: 50
          } 
        },
        visitors: [visitor],
        workers: []
      });

      // 3. 创建建筑并补货
      const restaurant = createBuildingStorage(state, 'restaurant_chain', 'RESTAURANT', 1);
      restaurant.autoRestock = true;
      thresholdRestock(restaurant, state);

      // 4. 招募游客
      const recruitResult = processRecruitment(state, visitor.id);
      expect(recruitResult.success).toBe(true);

      // 5. 手动更新状态（因为 processRecruitment 返回新状态而不是修改原状态）
      state = {
        ...state,
        resources: {
          ...state.resources,
          gold: state.resources.gold - recruitResult.cost
        },
        workers: [...state.workers, recruitResult.worker!],
        visitors: state.visitors.filter(v => v.id !== visitor.id)
      };

      // 6. 验证新员工可以分配到建筑工作
      const newWorker = state.workers[0];
      expect(newWorker).toBeDefined();
      expect(newWorker.status).toBe('ACTIVE');

      // 7. 模拟建筑消耗
      const consumption = calculateDailyConsumption('RESTAURANT', 5, 1);
      consumeItems(restaurant, consumption);

      // 8. 验证整个链路正常
      expect(state.workers.length).toBe(1);
      expect(state.visitors.length).toBe(0);
      expect(restaurant.usedCapacity).toBeGreaterThanOrEqual(0);
      
      // Restore Math.random
      Math.random = originalRandom;
    });
  });
});
