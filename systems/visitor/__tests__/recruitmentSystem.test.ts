/**
 * 招募系统单元测试
 *
 * [Phase 5 Task 12]
 * 测试招募逻辑系统的核心函数
 */

import {
  calculateRecruitmentCost,
  calculateStartingSalary,
  checkRecruitmentEligibility,
  checkPlayerRequirements,
  RecruitmentCheckResult,
} from '../recruitmentSystem';
import { VisitorData, RecruitmentError } from '../../../type/visitor';
import { GameState } from '../../../type/state';
import { ItemType } from '../../../type/enums';

// ============================================================================
// 辅助函数：创建模拟数据
// ============================================================================

/**
 * 创建模拟游客数据
 */
function createMockVisitor(overrides: Partial<VisitorData> = {}): VisitorData {
  return {
    id: 'test-visitor',
    name: 'Test Visitor',
    rarity: 'R',
    level: 1,
    traits: [],
    satisfaction: 80,
    stayDays: 2,
    isRecruitable: true,
    rpg: {
      level: 1,
      exp: 0,
      strength: 10,
      agility: 10,
      intelligence: 10,
      vitality: 10,
    },
    personality: 'FRIENDLY',
    gender: 'MALE',
    age: 25,
    birthday: 1,
    height: 170,
    weight: 65,
    hairColor: 'BLACK',
    recruitCost: 100,
    avatarRef: 'test-avatar',
    profile: {
      background: 'Test background',
      motivation: 'Test motivation',
      goals: 'Test goals',
    },
    narrative: {
      introduction: 'Test introduction',
      diary: [],
    },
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
    status: 'VISITOR',
    favoriteFood: 'BREAD',
    likedTags: [],
    dislikedTags: [],
    diaryHistory: [],
    statHistory: [],
    dialogueQueue: [],
    currentLocation: null,
    moneySpent: 0,
    itemsPurchased: 0,
    maxStayDays: 5,
    currentActivity: 'EXPLORING',
    activityTimer: 0,
    pathQueue: [],
    visitDate: 1,
    lastInteractionDay: 1,
    ...overrides,
  } as VisitorData;
}

/**
 * 创建模拟游戏状态
 */
function createMockGameState(overrides: Partial<GameState> = {}): GameState {
  const inventory: Record<ItemType, number> = {} as Record<ItemType, number>;

  return {
    grid: [],
    resources: {
      gold: 1000,
      wood: 100,
      stone: 100,
      food: 100,
      population: 10,
      maxPopulation: 20,
      inventory: inventory,
      water: 100,
    },
    selectedCells: [],
    logs: [],
    day: 1,
    tickCount: 0,
    resourceHistory: [],
    gamePhase: 'PLAYING',
    playerId: 'test-player',
    unlockedTechs: [],
    selectedTool: 'CURSOR',
    selectedSeed: null,
    selectedBuilding: null,
    movingSourceId: null,
    mapConfig: {
      width: 50,
      height: 50,
      terrainType: 'PLAINS',
    },
    hasBase: true,
    workers: [],
    candidates: [],
    lastTavernRefreshDay: 1,
    tavernManualRefreshCount: 0,
    interviewTarget: null,
    targetAssignmentCellId: null,
    quests: [],
    completedQuestIds: [],
    activeExpeditions: [],
    social: {
      friends: [],
      messages: [],
      notifications: [],
    },
    merchant: null,
    visitors: [],
    visitorEconomy: {
      totalRevenue: 0,
      totalExpenses: 0,
      totalProfit: 0,
      taxCollected: 0,
      revenueByCategory: {},
      totalVisitors: 0,
      visitorsByRarity: {},
      averageSpending: 0,
      averageSatisfaction: 0,
    },
    visitorQuests: [],
    recruitCandidates: [],
    visitorRequests: [],
    visitorStatistics: {
      today: {
        visitorCount: 0,
        totalRevenue: 0,
        averageSatisfaction: 0,
        occupancyRate: 0,
        trend: 'STABLE',
      },
      thisWeek: {
        visitorCount: 0,
        totalRevenue: 0,
        averageSatisfaction: 0,
        occupancyRate: 0,
        trend: 'STABLE',
      },
      thisMonth: {
        visitorCount: 0,
        totalRevenue: 0,
        averageSatisfaction: 0,
        occupancyRate: 0,
        trend: 'STABLE',
      },
    },
    buildingStorages: {
      storages: [],
      dailyConsumption: {},
      lastUpdateDay: 1,
    },
    cheatMode: {
      enabled: false,
      uiOpen: false,
      infiniteStamina: false,
    },
    network: {
      isConnected: false,
      latency: 0,
      lastSyncTime: 0,
    },
    activeMods: [],
    environment: {
      weather: 'SUNNY',
      temperature: 20,
      season: 'SPRING',
      dayOfSeason: 1,
    },
    clipboard: null,
    zones: [],
    activeEffects: [],
    hotbar: [],
    aiProvider: 'GEMINI',
    overlayMode: 'NONE',
    showReport: false,
    seasonalStartGold: 1000,
    currentSeasonStats: {
      workersHired: 0,
      workersFired: 0,
      totalWages: 0,
      totalRevenue: 0,
      totalExpenses: 0,
      netProfit: 0,
      buildingsBuilt: 0,
      buildingsUpgraded: 0,
      itemsCrafted: 0,
      cropsHarvested: 0,
      expeditionsCompleted: 0,
    },
    statsHistory: [],
    tutorial: {
      isActive: false,
      scriptId: '',
      stepIndex: 0,
      isComplete: true,
    },
    ...overrides,
  } as GameState;
}

// ============================================================================
// 测试套件：calculateRecruitmentCost
// ============================================================================

describe('recruitmentSystem', () => {
  describe('calculateRecruitmentCost', () => {
    it('R稀有度游客成本应为100', () => {
      const visitor = createMockVisitor({ rarity: 'R', level: 1, traits: [] });
      expect(calculateRecruitmentCost(visitor)).toBe(100);
    });

    it('UR稀有度游客成本应为500+特质成本+等级成本', () => {
      // UR基础成本: 100 * 5 = 500
      const visitor = createMockVisitor({ rarity: 'UR', level: 1, traits: [] });
      expect(calculateRecruitmentCost(visitor)).toBe(500);
    });

    it('有特质的游客成本应增加特质数量×50', () => {
      // R基础成本: 100
      // 2个特质: 2 * 50 = 100
      // 总计: 200
      const visitor = createMockVisitor({
        rarity: 'R',
        level: 1,
        traits: ['HARDWORKING', 'CHEERFUL'],
      });
      expect(calculateRecruitmentCost(visitor)).toBe(200);
    });

    it('等级成本应正确计算', () => {
      // R基础成本: 100
      // 等级3: (3-1) * 30 = 60
      // 总计: 160
      const visitor = createMockVisitor({
        rarity: 'R',
        level: 3,
        traits: [],
        rpg: { level: 3, exp: 0, strength: 10, agility: 10, intelligence: 10, vitality: 10 },
      });
      expect(calculateRecruitmentCost(visitor)).toBe(160);
    });

    it('SR稀有度成本应为基础成本的1.5倍', () => {
      // SR基础成本: 100 * 1.5 = 150
      const visitor = createMockVisitor({ rarity: 'SR', level: 1, traits: [] });
      expect(calculateRecruitmentCost(visitor)).toBe(150);
    });

    it('SSR稀有度成本应为基础成本的2.5倍', () => {
      // SSR基础成本: 100 * 2.5 = 250
      const visitor = createMockVisitor({ rarity: 'SSR', level: 1, traits: [] });
      expect(calculateRecruitmentCost(visitor)).toBe(250);
    });

    it('综合成本计算应正确', () => {
      // UR基础成本: 100 * 5 = 500
      // 3个特质: 3 * 50 = 150
      // 等级5: (5-1) * 30 = 120
      // 总计: 770
      const visitor = createMockVisitor({
        rarity: 'UR',
        level: 5,
        traits: ['HARDWORKING', 'CHEERFUL', 'SMART'],
        rpg: { level: 5, exp: 0, strength: 10, agility: 10, intelligence: 10, vitality: 10 },
      });
      expect(calculateRecruitmentCost(visitor)).toBe(770);
    });
  });

  // ============================================================================
  // 测试套件：calculateStartingSalary
  // ============================================================================

  describe('calculateStartingSalary', () => {
    it('基础薪资计算应为10+稀有度中值', () => {
      // R稀有度: minSalary=4, maxSalary=8, 中值=6
      // 基础: 10 + 6 = 16
      const visitor = createMockVisitor({ rarity: 'R', level: 1, traits: [] });
      expect(calculateStartingSalary(visitor)).toBe(16);
    });

    it('稀有度加成应正确应用', () => {
      // UR稀有度: minSalary=12, maxSalary=24, 中值=18
      // 基础: 10 + 18 = 28
      const visitor = createMockVisitor({ rarity: 'UR', level: 1, traits: [] });
      expect(calculateStartingSalary(visitor)).toBe(28);
    });

    it('等级加成应正确计算', () => {
      // R稀有度中值: 6
      // 基础: 10 + 6 = 16
      // 等级3加成: (3-1) * 2 = 4
      // 总计: 20
      const visitor = createMockVisitor({
        rarity: 'R',
        level: 3,
        traits: [],
        rpg: { level: 3, exp: 0, strength: 10, agility: 10, intelligence: 10, vitality: 10 },
      });
      expect(calculateStartingSalary(visitor)).toBe(20);
    });

    it('特质加成应正确计算', () => {
      // R稀有度中值: 6
      // 基础: 10 + 6 = 16
      // 2个特质: 2 * 1 = 2
      // 总计: 18
      const visitor = createMockVisitor({
        rarity: 'R',
        level: 1,
        traits: ['HARDWORKING', 'CHEERFUL'],
      });
      expect(calculateStartingSalary(visitor)).toBe(18);
    });

    it('综合薪资计算应正确', () => {
      // UR稀有度中值: 18
      // 基础: 10 + 18 = 28
      // 等级5加成: (5-1) * 2 = 8
      // 3个特质: 3 * 1 = 3
      // 总计: 39
      const visitor = createMockVisitor({
        rarity: 'UR',
        level: 5,
        traits: ['HARDWORKING', 'CHEERFUL', 'SMART'],
        rpg: { level: 5, exp: 0, strength: 10, agility: 10, intelligence: 10, vitality: 10 },
      });
      expect(calculateStartingSalary(visitor)).toBe(39);
    });
  });

  // ============================================================================
  // 测试套件：checkRecruitmentEligibility
  // ============================================================================

  describe('checkRecruitmentEligibility', () => {
    it('满意度>=80且停留>=2天应返回true（概率检查）', () => {
      const visitor = createMockVisitor({ satisfaction: 80, stayDays: 2 });
      // 由于有随机概率检查，我们多次测试确保有返回true的情况
      let trueCount = 0;
      for (let i = 0; i < 100; i++) {
        if (checkRecruitmentEligibility(visitor)) {
          trueCount++;
        }
      }
      // 基础概率30%，100次测试中应该至少有几次成功
      expect(trueCount).toBeGreaterThan(0);
    });

    it('满意度<80应返回false', () => {
      const visitor = createMockVisitor({ satisfaction: 79, stayDays: 2 });
      expect(checkRecruitmentEligibility(visitor)).toBe(false);
    });

    it('停留<2天应返回false', () => {
      const visitor = createMockVisitor({ satisfaction: 80, stayDays: 1 });
      expect(checkRecruitmentEligibility(visitor)).toBe(false);
    });

    it('满意度100时概率应更高', () => {
      const visitor = createMockVisitor({ satisfaction: 100, stayDays: 2 });
      let trueCount = 0;
      for (let i = 0; i < 100; i++) {
        if (checkRecruitmentEligibility(visitor)) {
          trueCount++;
        }
      }
      // 满意度100时概率: 30% + (100-80)*2% = 70%
      // 100次测试中应该大部分成功
      expect(trueCount).toBeGreaterThan(50);
    });
  });

  // ============================================================================
  // 测试套件：checkPlayerRequirements
  // ============================================================================

  describe('checkPlayerRequirements', () => {
    it('金币足够且未达上限应返回canRecruit=true', () => {
      const state = createMockGameState({ resources: { ...createMockGameState().resources, gold: 1000 } });
      const result = checkPlayerRequirements(state, 100);
      expect(result.canRecruit).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('金币不足应返回INSUFFICIENT_GOLD错误', () => {
      const state = createMockGameState({ resources: { ...createMockGameState().resources, gold: 50 } });
      const result = checkPlayerRequirements(state, 100);
      expect(result.canRecruit).toBe(false);
      expect(result.error).toBe(RecruitmentError.INSUFFICIENT_GOLD);
    });

    it('达到每日上限应返回DAILY_LIMIT_REACHED错误', () => {
      // 设置已达到每日招募上限（3人）
      const state = createMockGameState({
        currentSeasonStats: {
          workersHired: 3,
          workersFired: 0,
          totalWages: 0,
          totalRevenue: 0,
          totalExpenses: 0,
          netProfit: 0,
          buildingsBuilt: 0,
          buildingsUpgraded: 0,
          itemsCrafted: 0,
          cropsHarvested: 0,
          expeditionsCompleted: 0,
        },
      });
      const result = checkPlayerRequirements(state, 100);
      expect(result.canRecruit).toBe(false);
      expect(result.error).toBe(RecruitmentError.DAILY_LIMIT_REACHED);
    });

    it('金币刚好足够时应返回canRecruit=true', () => {
      const state = createMockGameState({ resources: { ...createMockGameState().resources, gold: 100 } });
      const result = checkPlayerRequirements(state, 100);
      expect(result.canRecruit).toBe(true);
    });

    it('金币为0时应返回INSUFFICIENT_GOLD错误', () => {
      const state = createMockGameState({ resources: { ...createMockGameState().resources, gold: 0 } });
      const result = checkPlayerRequirements(state, 100);
      expect(result.canRecruit).toBe(false);
      expect(result.error).toBe(RecruitmentError.INSUFFICIENT_GOLD);
    });
  });
});
