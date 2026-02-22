/**
 * 库存管理系统单元测试
 *
 * [Phase 5 Task 12]
 * 测试库存管理系统的核心函数
 */

import {
  calculateDailyConsumption,
  calculateServiceQuality,
  applyServiceQualityPenalty,
  checkPlayerInventory,
} from '../inventorySystem';
import { ConsumerBuildingType } from '../../../type/visitor';
import { ItemType } from '../../../type/enums';
import { GameState } from '../../../type/state';

// ============================================================================
// 辅助函数：创建模拟游戏状态
// ============================================================================

function createMockGameState(inventory: Partial<Record<ItemType, number>> = {}): GameState {
  const fullInventory: Record<ItemType, number> = {
    WOOD: 100,
    STONE: 100,
    BREAD: 100,
    WATER: 100,
    FIREWOOD: 100,
    MEAT: 100,
    FISH: 100,
    ...inventory,
  } as Record<ItemType, number>;

  return {
    grid: [],
    resources: {
      gold: 1000,
      wood: 100,
      stone: 100,
      food: 100,
      population: 10,
      maxPopulation: 20,
      inventory: fullInventory,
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
    mapConfig: { width: 50, height: 50, terrainType: 'PLAINS' },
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
    social: { friends: [], messages: [], notifications: [] },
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
      today: { visitorCount: 0, totalRevenue: 0, averageSatisfaction: 0, occupancyRate: 0, trend: 'STABLE' },
      thisWeek: { visitorCount: 0, totalRevenue: 0, averageSatisfaction: 0, occupancyRate: 0, trend: 'STABLE' },
      thisMonth: { visitorCount: 0, totalRevenue: 0, averageSatisfaction: 0, occupancyRate: 0, trend: 'STABLE' },
    },
    buildingStorages: { storages: [], dailyConsumption: {}, lastUpdateDay: 1 },
    cheatMode: { enabled: false, uiOpen: false, infiniteStamina: false },
    network: { isConnected: false, latency: 0, lastSyncTime: 0 },
    activeMods: [],
    environment: { weather: 'SUNNY', temperature: 20, season: 'SPRING', dayOfSeason: 1 },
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
    tutorial: { isActive: false, scriptId: '', stepIndex: 0, isComplete: true },
  } as GameState;
}

// ============================================================================
// 测试套件：calculateDailyConsumption
// ============================================================================

describe('inventorySystem', () => {
  describe('calculateDailyConsumption', () => {
    it('餐厅建筑消耗计算应正确', () => {
      const result = calculateDailyConsumption('RESTAURANT' as ConsumerBuildingType, 5, 1);

      // 餐厅配置包含多种物品
      expect(Object.keys(result).length).toBeGreaterThan(0);

      // 验证包含预期物品
      expect(result).toHaveProperty('BREAD');
      expect(result).toHaveProperty('FIREWOOD');
      expect(result).toHaveProperty('WATER');
    });

    it('等级倍率应用应正确', () => {
      const level1Result = calculateDailyConsumption('RESTAURANT' as ConsumerBuildingType, 5, 1);
      const level3Result = calculateDailyConsumption('RESTAURANT' as ConsumerBuildingType, 5, 3);

      // 等级3的消耗应该大于等级1
      const level1Total = Object.values(level1Result).reduce((a, b) => a + b, 0);
      const level3Total = Object.values(level3Result).reduce((a, b) => a + b, 0);

      expect(level3Total).toBeGreaterThan(level1Total);
    });

    it('游客数量影响应正确', () => {
      const result1Visitor = calculateDailyConsumption('RESTAURANT' as ConsumerBuildingType, 1, 1);
      const result5Visitors = calculateDailyConsumption('RESTAURANT' as ConsumerBuildingType, 5, 1);

      // 5个游客的消耗应该大于1个游客的消耗（由于Math.ceil，不一定是严格的5倍）
      const total1 = Object.values(result1Visitor).reduce((a, b) => a + b, 0);
      const total5 = Object.values(result5Visitors).reduce((a, b) => a + b, 0);

      expect(total5).toBeGreaterThan(total1);
      // 验证大致比例（考虑到Math.ceil的影响）
      expect(total5).toBeGreaterThanOrEqual(total1 * 4);
      expect(total5).toBeLessThanOrEqual(total1 * 6);
    });

    it('游客数量低于最小值时应返回空对象', () => {
      const result = calculateDailyConsumption('RESTAURANT' as ConsumerBuildingType, 0, 1);
      expect(Object.keys(result).length).toBe(0);
    });

    it('住宿类建筑消耗计算应正确', () => {
      const result = calculateDailyConsumption('HOTEL_1' as ConsumerBuildingType, 3, 1);

      // 住宿类建筑消耗FIREWOOD和WATER
      expect(result).toHaveProperty('FIREWOOD');
      expect(result).toHaveProperty('WATER');
    });
  });

  // ============================================================================
  // 测试套件：calculateServiceQuality
  // ============================================================================

  describe('calculateServiceQuality', () => {
    it('库存充足(100%)时质量应为100%', () => {
      const required: Record<ItemType, number> = { BREAD: 10, WATER: 10 } as Record<ItemType, number>;
      const available: Record<ItemType, number> = { BREAD: 10, WATER: 10 } as Record<ItemType, number>;

      expect(calculateServiceQuality(required, available)).toBe(100);
    });

    it('库存50%时质量应为50%', () => {
      const required: Record<ItemType, number> = { BREAD: 10, WATER: 10 } as Record<ItemType, number>;
      const available: Record<ItemType, number> = { BREAD: 5, WATER: 5 } as Record<ItemType, number>;

      expect(calculateServiceQuality(required, available)).toBe(50);
    });

    it('多物品时取平均值', () => {
      // 物品A: 10/10 = 100%
      // 物品B: 5/10 = 50%
      // 平均值: (100% + 50%) / 2 = 75%
      const required: Record<ItemType, number> = { BREAD: 10, WATER: 10 } as Record<ItemType, number>;
      const available: Record<ItemType, number> = { BREAD: 10, WATER: 5 } as Record<ItemType, number>;

      expect(calculateServiceQuality(required, available)).toBe(75);
    });

    it('库存为0时质量应为0%', () => {
      const required: Record<ItemType, number> = { BREAD: 10, WATER: 10 } as Record<ItemType, number>;
      const available: Record<ItemType, number> = { BREAD: 0, WATER: 0 } as Record<ItemType, number>;

      expect(calculateServiceQuality(required, available)).toBe(0);
    });

    it('库存超过需求时质量应为100%', () => {
      const required: Record<ItemType, number> = { BREAD: 10, WATER: 10 } as Record<ItemType, number>;
      const available: Record<ItemType, number> = { BREAD: 20, WATER: 30 } as Record<ItemType, number>;

      expect(calculateServiceQuality(required, available)).toBe(100);
    });

    it('没有需求时质量应为100%', () => {
      const required: Record<ItemType, number> = {} as Record<ItemType, number>;
      const available: Record<ItemType, number> = { BREAD: 0 } as Record<ItemType, number>;

      expect(calculateServiceQuality(required, available)).toBe(100);
    });

    it('部分物品缺失时应正确计算', () => {
      // 物品A: 10/10 = 100%
      // 物品B: 0/10 = 0%
      // 平均值: (100% + 0%) / 2 = 50%
      const required: Record<ItemType, number> = { BREAD: 10, WATER: 10 } as Record<ItemType, number>;
      const available: Record<ItemType, number> = { BREAD: 10 } as Record<ItemType, number>;

      expect(calculateServiceQuality(required, available)).toBe(50);
    });
  });

  // ============================================================================
  // 测试套件：applyServiceQualityPenalty
  // ============================================================================

  describe('applyServiceQualityPenalty', () => {
    it('质量>=90%应有10%加成', () => {
      const baseRevenue = 100;
      expect(applyServiceQualityPenalty(baseRevenue, 90)).toBe(110);
      expect(applyServiceQualityPenalty(baseRevenue, 95)).toBe(110);
      expect(applyServiceQualityPenalty(baseRevenue, 100)).toBe(110);
    });

    it('质量80-90%应有5%加成', () => {
      const baseRevenue = 100;
      expect(applyServiceQualityPenalty(baseRevenue, 80)).toBe(105);
      expect(applyServiceQualityPenalty(baseRevenue, 85)).toBe(105);
      expect(applyServiceQualityPenalty(baseRevenue, 89)).toBe(105);
    });

    it('质量60-80%应正常收入', () => {
      const baseRevenue = 100;
      expect(applyServiceQualityPenalty(baseRevenue, 60)).toBe(100);
      expect(applyServiceQualityPenalty(baseRevenue, 70)).toBe(100);
      expect(applyServiceQualityPenalty(baseRevenue, 79)).toBe(100);
    });

    it('质量50-60%应有-20%惩罚', () => {
      const baseRevenue = 100;
      expect(applyServiceQualityPenalty(baseRevenue, 50)).toBe(80);
      expect(applyServiceQualityPenalty(baseRevenue, 55)).toBe(80);
      expect(applyServiceQualityPenalty(baseRevenue, 59)).toBe(80);
    });

    it('质量30-50%应有-50%惩罚', () => {
      const baseRevenue = 100;
      expect(applyServiceQualityPenalty(baseRevenue, 30)).toBe(50);
      expect(applyServiceQualityPenalty(baseRevenue, 40)).toBe(50);
      expect(applyServiceQualityPenalty(baseRevenue, 49)).toBe(50);
    });

    it('质量<30%应有-80%惩罚', () => {
      const baseRevenue = 100;
      expect(applyServiceQualityPenalty(baseRevenue, 0)).toBe(20);
      expect(applyServiceQualityPenalty(baseRevenue, 15)).toBe(20);
      expect(applyServiceQualityPenalty(baseRevenue, 29)).toBe(20);
    });

    it('不同基础收入应正确计算', () => {
      expect(applyServiceQualityPenalty(200, 90)).toBe(220);
      expect(applyServiceQualityPenalty(50, 50)).toBe(40);
      expect(applyServiceQualityPenalty(1000, 30)).toBe(500);
    });
  });

  // ============================================================================
  // 测试套件：checkPlayerInventory
  // ============================================================================

  describe('checkPlayerInventory', () => {
    it('库存足够返回true', () => {
      const state = createMockGameState({
        BREAD: 100,
        WATER: 100,
      });
      const requirements: Record<ItemType, number> = {
        BREAD: 50,
        WATER: 50,
      } as Record<ItemType, number>;

      expect(checkPlayerInventory(state, requirements)).toBe(true);
    });

    it('库存不足返回false', () => {
      const state = createMockGameState({
        BREAD: 10,
        WATER: 100,
      });
      const requirements: Record<ItemType, number> = {
        BREAD: 50,
        WATER: 50,
      } as Record<ItemType, number>;

      expect(checkPlayerInventory(state, requirements)).toBe(false);
    });

    it('库存刚好足够返回true', () => {
      const state = createMockGameState({
        BREAD: 50,
        WATER: 50,
      });
      const requirements: Record<ItemType, number> = {
        BREAD: 50,
        WATER: 50,
      } as Record<ItemType, number>;

      expect(checkPlayerInventory(state, requirements)).toBe(true);
    });

    it('库存为0返回false', () => {
      const state = createMockGameState({
        BREAD: 0,
      });
      const requirements: Record<ItemType, number> = {
        BREAD: 1,
      } as Record<ItemType, number>;

      expect(checkPlayerInventory(state, requirements)).toBe(false);
    });

    it('缺少物品类型返回false', () => {
      // 创建一个库存只包含BREAD的游戏状态（覆盖默认值）
      const state = createMockGameState({
        BREAD: 100,
        WATER: 0,  // 明确设置WATER为0
      });
      const requirements: Record<ItemType, number> = {
        BREAD: 50,
        WATER: 50,
      } as Record<ItemType, number>;

      expect(checkPlayerInventory(state, requirements)).toBe(false);
    });

    it('空需求返回true', () => {
      const state = createMockGameState({});
      const requirements: Record<ItemType, number> = {} as Record<ItemType, number>;

      expect(checkPlayerInventory(state, requirements)).toBe(true);
    });
  });
});
