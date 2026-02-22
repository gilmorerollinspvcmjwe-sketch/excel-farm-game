/**
 * 物流系统单元测试
 *
 * [Phase 5 Task 12]
 * 测试建筑物流系统的核心函数
 */

import {
  calculateStorageCapacity,
  checkRestockNeeded,
  calculateRestockAmount,
} from '../logisticsSystem';
import { BuildingStorage, ConsumerBuildingType, StoredItem } from '../../../type/visitor';
import { ItemType } from '../../../type/enums';

// ============================================================================
// 辅助函数：创建模拟数据
// ============================================================================

function createMockStorage(overrides: Partial<BuildingStorage> = {}): BuildingStorage {
  const defaultItems: StoredItem[] = [
    {
      itemType: 'BREAD' as ItemType,
      quantity: 50,
      maxQuantity: 100,
      dailyConsumption: 5,
      lastConsumed: 0,
    },
    {
      itemType: 'WATER' as ItemType,
      quantity: 50,
      maxQuantity: 100,
      dailyConsumption: 10,
      lastConsumed: 0,
    },
  ];

  return {
    storageId: 'test-storage',
    buildingId: 'test-building',
    buildingType: 'HOTEL_1' as ConsumerBuildingType,
    capacity: 500,
    usedCapacity: 100,
    items: defaultItems,
    canStore: true,
    canRetrieve: true,
    lastRestock: 0,
    restockThreshold: 30,
    autoRestock: true,
    consumptionRate: 1.0,
    restockStrategy: 'THRESHOLD',
    ...overrides,
  } as BuildingStorage;
}

// ============================================================================
// 测试套件：calculateStorageCapacity
// ============================================================================

describe('logisticsSystem', () => {
  describe('calculateStorageCapacity', () => {
    it('住宿类建筑基础容量应为500', () => {
      const capacity = calculateStorageCapacity('HOTEL_1' as ConsumerBuildingType, 1);
      expect(capacity).toBe(500);
    });

    it('餐饮类建筑基础容量应为300', () => {
      const capacity = calculateStorageCapacity('RESTAURANT' as ConsumerBuildingType, 1);
      expect(capacity).toBe(300);
    });

    it('购物类建筑基础容量应为400', () => {
      const capacity = calculateStorageCapacity('EQUIPMENT_SHOP' as ConsumerBuildingType, 1);
      expect(capacity).toBe(400);
    });

    it('每升一级增加20%', () => {
      const level1Capacity = calculateStorageCapacity('HOTEL_1' as ConsumerBuildingType, 1);
      const level2Capacity = calculateStorageCapacity('HOTEL_1' as ConsumerBuildingType, 2);
      const level3Capacity = calculateStorageCapacity('HOTEL_1' as ConsumerBuildingType, 3);

      // 等级1: 500
      // 等级2: 500 * 1.2 = 600
      // 等级3: 500 * 1.4 = 700
      expect(level1Capacity).toBe(500);
      expect(level2Capacity).toBe(600);
      expect(level3Capacity).toBe(700);
    });

    it('等级5容量计算应正确', () => {
      const capacity = calculateStorageCapacity('HOTEL_1' as ConsumerBuildingType, 5);
      // 等级5: 500 * (1 + 4 * 0.2) = 500 * 1.8 = 900
      expect(capacity).toBe(900);
    });

    it('不同建筑类型等级提升应正确', () => {
      const hotelLevel3 = calculateStorageCapacity('HOTEL_2' as ConsumerBuildingType, 3);
      const restaurantLevel3 = calculateStorageCapacity('RESTAURANT' as ConsumerBuildingType, 3);
      const shopLevel3 = calculateStorageCapacity('SOUVENIR_SHOP' as ConsumerBuildingType, 3);

      // 等级3: 基础 * 1.4
      expect(hotelLevel3).toBe(700);      // 500 * 1.4
      expect(restaurantLevel3).toBe(420); // 300 * 1.4
      expect(shopLevel3).toBe(560);       // 400 * 1.4
    });
  });

  // ============================================================================
  // 测试套件：checkRestockNeeded
  // ============================================================================

  describe('checkRestockNeeded', () => {
    it('库存低于阈值返回true', () => {
      const storage = createMockStorage({
        items: [
          {
            itemType: 'BREAD' as ItemType,
            quantity: 20, // 低于30%阈值 (max=100)
            maxQuantity: 100,
            dailyConsumption: 5,
            lastConsumed: 0,
          },
        ],
        restockThreshold: 30,
        autoRestock: true,
      });

      expect(checkRestockNeeded(storage)).toBe(true);
    });

    it('库存高于阈值返回false', () => {
      const storage = createMockStorage({
        items: [
          {
            itemType: 'BREAD' as ItemType,
            quantity: 50, // 高于30%阈值 (max=100)
            maxQuantity: 100,
            dailyConsumption: 5,
            lastConsumed: 0,
          },
        ],
        restockThreshold: 30,
        autoRestock: true,
      });

      expect(checkRestockNeeded(storage)).toBe(false);
    });

    it('刚好在阈值时应返回false', () => {
      const storage = createMockStorage({
        items: [
          {
            itemType: 'BREAD' as ItemType,
            quantity: 30, // 刚好30%阈值 (max=100)
            maxQuantity: 100,
            dailyConsumption: 5,
            lastConsumed: 0,
          },
        ],
        restockThreshold: 30,
        autoRestock: true,
      });

      expect(checkRestockNeeded(storage)).toBe(false);
    });

    it('关闭自动补货时返回false', () => {
      const storage = createMockStorage({
        items: [
          {
            itemType: 'BREAD' as ItemType,
            quantity: 10, // 低于阈值
            maxQuantity: 100,
            dailyConsumption: 5,
            lastConsumed: 0,
          },
        ],
        restockThreshold: 30,
        autoRestock: false,
      });

      expect(checkRestockNeeded(storage)).toBe(false);
    });

    it('多物品时任一低于阈值返回true', () => {
      const storage = createMockStorage({
        items: [
          {
            itemType: 'BREAD' as ItemType,
            quantity: 50, // 高于阈值
            maxQuantity: 100,
            dailyConsumption: 5,
            lastConsumed: 0,
          },
          {
            itemType: 'WATER' as ItemType,
            quantity: 20, // 低于阈值
            maxQuantity: 100,
            dailyConsumption: 10,
            lastConsumed: 0,
          },
        ],
        restockThreshold: 30,
        autoRestock: true,
      });

      expect(checkRestockNeeded(storage)).toBe(true);
    });

    it('空存储区返回false', () => {
      const storage = createMockStorage({
        items: [],
        restockThreshold: 30,
        autoRestock: true,
      });

      expect(checkRestockNeeded(storage)).toBe(false);
    });

    it('不同阈值设置应正确工作', () => {
      const storage = createMockStorage({
        items: [
          {
            itemType: 'BREAD' as ItemType,
            quantity: 45, // 45% of 100
            maxQuantity: 100,
            dailyConsumption: 5,
            lastConsumed: 0,
          },
        ],
        restockThreshold: 50, // 50%阈值
        autoRestock: true,
      });

      expect(checkRestockNeeded(storage)).toBe(true);
    });
  });

  // ============================================================================
  // 测试套件：calculateRestockAmount
  // ============================================================================

  describe('calculateRestockAmount', () => {
    it('计算到90%max的补货量', () => {
      // 目标: 100 * 0.9 = 90
      // 当前: 50
      // 需要: 90 - 50 = 40
      const amount = calculateRestockAmount(50, 100, 5);
      expect(amount).toBe(40);
    });

    it('库存已满时应返回0', () => {
      const amount = calculateRestockAmount(90, 100, 5);
      expect(amount).toBe(0);
    });

    it('库存超过90%时应返回0', () => {
      const amount = calculateRestockAmount(95, 100, 5);
      expect(amount).toBe(0);
    });

    it('库存为0时应补到90%', () => {
      // 目标: 100 * 0.9 = 90
      // 当前: 0
      // 需要: 90
      const amount = calculateRestockAmount(0, 100, 5);
      expect(amount).toBe(90);
    });

    it('不同max值应正确计算', () => {
      // 目标: 200 * 0.9 = 180
      // 当前: 50
      // 需要: 130
      const amount = calculateRestockAmount(50, 200, 10);
      expect(amount).toBe(130);
    });

    it('消耗参数不影响计算（仅用于参考）', () => {
      const amount1 = calculateRestockAmount(50, 100, 5);
      const amount2 = calculateRestockAmount(50, 100, 50);
      expect(amount1).toBe(amount2);
      expect(amount1).toBe(40);
    });

    it('刚好90%时返回0', () => {
      const amount = calculateRestockAmount(90, 100, 5);
      expect(amount).toBe(0);
    });

    it('大数值计算应正确', () => {
      // 目标: 1000 * 0.9 = 900
      // 当前: 200
      // 需要: 700
      const amount = calculateRestockAmount(200, 1000, 50);
      expect(amount).toBe(700);
    });
  });
});
