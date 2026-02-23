/**
 * 游客管理 Hook
 *
 * [Phase 3 Task 7]
 * 封装所有游客相关操作，包括招募、库存管理、统计查询等
 *
 * 功能：
 * 1. 招募相关 - 招募游客、检查条件、获取信息
 * 2. 库存管理 - 获取建筑库存、手动补货、库存状态
 * 3. 统计查询 - 游客统计、经济报表、服务质量报告
 * 4. 存储管理 - 初始化存储区、升级存储区
 */

import { useState, useCallback, Dispatch, SetStateAction } from 'react';
import { GameState } from '../type/state';
import {
    VisitorData,
    BuildingStorage,
    RecruitmentResult,
    RecruitCandidate,
    RestockResult,
    ConsumerBuildingType,
    VisitorStats,
    VisitorEconomyState,
    VisitorActivity
} from '../type/visitor';
import { ItemType } from '../type/enums';
import { WorkerData } from '../type/systems';
import * as recruitmentSystem from '../systems/visitor/recruitmentSystem';
import * as inventorySystem from '../systems/visitor/inventorySystem';
import * as logisticsSystem from '../systems/visitor/logisticsSystem';

// ============================================================================
// 类型定义
// ============================================================================

/**
 * 招募检查结果
 */
export interface RecruitmentCheckResult {
    /** 是否可招募 */
    canRecruit: boolean;
    /** 游客是否满足条件 */
    visitorEligible: boolean;
    /** 玩家是否满足条件 */
    playerEligible: boolean;
    /** 所需成本 */
    cost: number;
    /** 起始薪资 */
    salary: number;
    /** 成功率 */
    successRate: number;
    /** 失败原因 */
    reason?: string;
}

/**
 * 招募信息
 */
export interface VisitorRecruitmentInfo {
    /** 招募成本 */
    cost: number;
    /** 起始薪资 */
    salary: number;
    /** 是否满足招募条件 */
    isEligible: boolean;
    /** 条件说明 */
    eligibilityReason: string;
    /** 成功率 */
    successRate: number;
}

/**
 * 库存状态
 */
export interface InventoryStatus {
    /** 建筑ID */
    buildingId: string;
    /** 建筑类型 */
    buildingType: ConsumerBuildingType;
    /** 总容量 */
    totalCapacity: number;
    /** 已用容量 */
    usedCapacity: number;
    /** 使用率百分比 */
    usagePercent: number;
    /** 物品列表 */
    items: Array<{
        itemType: ItemType;
        quantity: number;
        maxQuantity: number;
        percent: number;
    }>;
    /** 是否需要补货 */
    needsRestock: boolean;
    /** 最后补货时间 */
    lastRestock: number;
}

/**
 * 经济报表
 */
export interface EconomyReport {
    /** 今日收入 */
    todayRevenue: number;
    /** 今日支出 */
    todayExpenses: number;
    /** 今日利润 */
    todayProfit: number;
    /** 本周收入 */
    weeklyRevenue: number;
    /** 本月收入 */
    monthlyRevenue: number;
    /** 总收入 */
    totalRevenue: number;
    /** 总支出 */
    totalExpenses: number;
    /** 总利润 */
    totalProfit: number;
    /** 税收 */
    taxCollected: number;
    /** 平均消费 */
    averageSpending: number;
    /** 分类收入 */
    revenueByCategory: Record<string, number>;
}

/**
 * 服务质量报告
 */
export interface ServiceQualityReport {
    /** 建筑ID */
    buildingId: string;
    /** 建筑类型 */
    buildingType: ConsumerBuildingType;
    /** 服务质量百分比 */
    serviceQuality: number;
    /** 服务质量等级 */
    qualityLabel: string;
    /** 库存满足率 */
    inventoryFulfillment: number;
    /** 今日收入 */
    todayRevenue: number;
    /** 调整后收入 */
    adjustedRevenue: number;
    /** 收入损失 */
    revenueLoss: number;
    /** 库存状态 */
    inventoryStatus: InventoryStatus;
    /** 短缺物品 */
    shortages: Record<ItemType, number>;
}

// ============================================================================
// Hook 实现
// ============================================================================

export function useVisitorManagement(
    state: GameState,
    setState: Dispatch<SetStateAction<GameState>>
) {
    const [loadingVisitorIds, setLoadingVisitorIds] = useState<Set<string>>(new Set());

    // ============================================================================
    // 招募相关函数
    // ============================================================================

    /**
     * 招募游客
     * @param visitorId 游客ID
     * @returns 招募结果
     */
    const recruitVisitor = useCallback((visitorId: string): RecruitmentResult => {
        // 查找游客
        const visitor = state.visitors.find(v => v.id === visitorId);
        if (!visitor) {
            return {
                success: false,
                message: '找不到该游客',
                worker: null,
                cost: 0
            };
        }

        // 调用招募系统处理招募
        const result = recruitmentSystem.processRecruitment(state, visitorId);

        if (result.success && result.worker) {
            // 更新游戏状态
            setState(prev => ({
                ...prev,
                resources: {
                    ...prev.resources,
                    gold: prev.resources.gold - result.cost
                },
                workers: [...prev.workers, result.worker],
                visitors: prev.visitors.filter(v => v.id !== visitorId),
                recruitCandidates: prev.recruitCandidates?.filter(
                    c => c.visitorId !== visitorId
                ) || [],
                logs: [
                    {
                        id: `log_${Date.now()}`,
                        day: prev.day,
                        tick: prev.tickCount,
                        message: `成功招募游客 ${visitor.name}！花费 ${result.cost} 金币`,
                        severity: 'success',
                        type: 'visitor'
                    },
                    ...prev.logs
                ].slice(0, 100)
            }));
        }

        return result;
    }, [state, setState]);

    /**
     * 获取可招募游客列表
     * @returns 可招募的游客列表
     */
    const getRecruitableVisitors = useCallback((): VisitorData[] => {
        return state.visitors.filter(visitor => {
            return recruitmentSystem.checkRecruitmentEligibility(visitor);
        });
    }, [state.visitors]);

    /**
     * 检查招募条件
     * @param visitorId 游客ID
     * @returns 招募检查结果
     */
    const checkRecruitmentRequirements = useCallback((visitorId: string): RecruitmentCheckResult => {
        const visitor = state.visitors.find(v => v.id === visitorId);

        if (!visitor) {
            return {
                canRecruit: false,
                visitorEligible: false,
                playerEligible: false,
                cost: 0,
                salary: 0,
                successRate: 0,
                reason: '找不到该游客'
            };
        }

        const cost = recruitmentSystem.calculateRecruitmentCost(visitor);
        const salary = recruitmentSystem.calculateStartingSalary(visitor);
        const successRate = recruitmentSystem.calculateRecruitmentSuccessRate(visitor);

        // 检查游客条件
        const visitorEligible = visitor.isRecruitable &&
            recruitmentSystem.checkRecruitmentEligibility(visitor);

        // 检查玩家条件
        const playerCheck = recruitmentSystem.checkPlayerRequirements(state, cost);
        const playerEligible = playerCheck.canRecruit;

        // 构建失败原因
        const reasons: string[] = [];
        if (!visitor.isRecruitable) {
            reasons.push('该游客暂不可招募');
        }
        if (visitor.satisfaction < 80) {
            reasons.push(`满意度不足 (${visitor.satisfaction}/80)`);
        }
        if (visitor.stayDays < 2) {
            reasons.push(`停留天数不足 (${visitor.stayDays}/2天)`);
        }
        if (state.resources.gold < cost) {
            reasons.push(`金币不足 (需要 ${cost})`);
        }

        return {
            canRecruit: visitorEligible && playerEligible,
            visitorEligible,
            playerEligible,
            cost,
            salary,
            successRate,
            reason: reasons.join(', ') || undefined
        };
    }, [state]);

    /**
     * 获取游客招募信息
     * @param visitorId 游客ID
     * @returns 招募信息
     */
    const getVisitorRecruitmentInfo = useCallback((visitorId: string): VisitorRecruitmentInfo | null => {
        const visitor = state.visitors.find(v => v.id === visitorId);

        if (!visitor) {
            return null;
        }

        const info = recruitmentSystem.getVisitorRecruitmentInfo(visitor);
        const successRate = recruitmentSystem.calculateRecruitmentSuccessRate(visitor);

        return {
            cost: info.cost,
            salary: info.salary,
            isEligible: info.isEligible,
            eligibilityReason: info.eligibilityReason,
            successRate
        };
    }, [state.visitors]);

    // ============================================================================
    // 库存管理函数
    // ============================================================================

    /**
     * 获取建筑库存
     * @param buildingId 建筑ID
     * @returns 建筑存储区或null
     */
    const getBuildingInventory = useCallback((buildingId: string): BuildingStorage | null => {
        if (!state.buildingStorages?.storages) {
            return null;
        }

        return state.buildingStorages.storages.find(
            s => s.buildingId === buildingId
        ) || null;
    }, [state.buildingStorages]);

    /**
     * 手动补货
     * @param buildingId 建筑ID
     * @returns 补货结果
     */
    const manualRestock = useCallback((buildingId: string): RestockResult => {
        const storage = getBuildingInventory(buildingId);

        if (!storage) {
            return {
                success: false,
                transferred: {} as Record<ItemType, number>,
                shortages: {} as Record<ItemType, number>,
                totalCost: 0
            };
        }

        // 调用物流系统执行手动补货
        const result = logisticsSystem.manualRestock(storage, state);

        if (result.success) {
            // 更新状态 - 从玩家库存中扣除已转移的物品
            setState(prev => {
                const newInventory = { ...prev.resources.inventory };

                for (const [itemType, amount] of Object.entries(result.transferred)) {
                    const current = newInventory[itemType as ItemType] || 0;
                    newInventory[itemType as ItemType] = Math.max(0, current - amount);
                }

                // 更新建筑存储区
                const newStorages = prev.buildingStorages?.storages.map(s => {
                    if (s.buildingId === buildingId) {
                        return { ...storage };
                    }
                    return s;
                }) || [];

                return {
                    ...prev,
                    resources: {
                        ...prev.resources,
                        inventory: newInventory
                    },
                    buildingStorages: {
                        storages: [],
                        dailyConsumption: {},
                        lastUpdateDay: prev.day,
                        ...prev.buildingStorages,
                        storages: newStorages
                    },
                    logs: [
                        {
                            id: `log_${Date.now()}`,
                            day: prev.day,
                            tick: prev.tickCount,
                            message: `为建筑 ${buildingId} 手动补货完成`,
                            severity: 'success',
                            type: 'system'
                        },
                        ...prev.logs
                    ].slice(0, 100)
                };
            });
        }

        return result;
    }, [state, getBuildingInventory, setState]);

    /**
     * 获取库存状态
     * @param buildingId 建筑ID（可选，不提供则返回所有建筑）
     * @returns 库存状态
     */
    const getInventoryStatus = useCallback((buildingId?: string): InventoryStatus | InventoryStatus[] => {
        if (buildingId) {
            const storage = getBuildingInventory(buildingId);

            if (!storage) {
                return [] as InventoryStatus[];
            }

            const usagePercent = storage.capacity > 0
                ? Math.round((storage.usedCapacity / storage.capacity) * 100)
                : 0;

            const items = storage.items.map(item => ({
                itemType: item.itemType,
                quantity: item.quantity,
                maxQuantity: item.maxQuantity,
                percent: item.maxQuantity > 0
                    ? Math.round((item.quantity / item.maxQuantity) * 100)
                    : 0
            }));

            const needsRestock = items.some(item =>
                item.percent < storage.restockThreshold
            );

            return {
                buildingId: storage.buildingId,
                buildingType: storage.buildingType,
                totalCapacity: storage.capacity,
                usedCapacity: storage.usedCapacity,
                usagePercent,
                items,
                needsRestock,
                lastRestock: storage.lastRestock
            };
        }

        // 返回所有建筑的库存状态
        if (!state.buildingStorages?.storages) {
            return [];
        }

        return state.buildingStorages.storages.map(storage => {
            const usagePercent = storage.capacity > 0
                ? Math.round((storage.usedCapacity / storage.capacity) * 100)
                : 0;

            const items = storage.items.map(item => ({
                itemType: item.itemType,
                quantity: item.quantity,
                maxQuantity: item.maxQuantity,
                percent: item.maxQuantity > 0
                    ? Math.round((item.quantity / item.maxQuantity) * 100)
                    : 0
            }));

            const needsRestock = items.some(item =>
                item.percent < storage.restockThreshold
            );

            return {
                buildingId: storage.buildingId,
                buildingType: storage.buildingType,
                totalCapacity: storage.capacity,
                usedCapacity: storage.usedCapacity,
                usagePercent,
                items,
                needsRestock,
                lastRestock: storage.lastRestock
            };
        });
    }, [state.buildingStorages, getBuildingInventory]);

    // ============================================================================
    // 统计查询函数
    // ============================================================================

    /**
     * 获取游客统计
     * @returns 游客统计数据
     */
    const getVisitorStats = useCallback((): {
        totalVisitors: number;
        averageSatisfaction: number;
        averageSpending: number;
        averageStayDays: number;
        activityDistribution: Record<VisitorActivity, number>;
        recruitableCount: number;
    } => {
        const visitors = state.visitors || [];

        if (visitors.length === 0) {
            return {
                totalVisitors: 0,
                averageSatisfaction: 0,
                averageSpending: 0,
                averageStayDays: 0,
                activityDistribution: {
                    ARRIVING: 0,
                    EXPLORING: 0,
                    EATING: 0,
                    SHOPPING: 0,
                    STAYING: 0,
                    INTERACTING: 0,
                    LEAVING: 0
                },
                recruitableCount: 0
            };
        }

        const totalSatisfaction = visitors.reduce((sum, v) => sum + v.satisfaction, 0);
        const totalSpending = visitors.reduce((sum, v) => sum + v.moneySpent, 0);
        const totalStayDays = visitors.reduce((sum, v) => sum + v.stayDays, 0);

        // 活动分布统计
        const activityDistribution: Record<VisitorActivity, number> = {
            ARRIVING: 0,
            EXPLORING: 0,
            EATING: 0,
            SHOPPING: 0,
            STAYING: 0,
            INTERACTING: 0,
            LEAVING: 0
        };

        visitors.forEach(v => {
            activityDistribution[v.currentActivity]++;
        });

        // 可招募数量
        const recruitableCount = visitors.filter(v =>
            recruitmentSystem.checkRecruitmentEligibility(v)
        ).length;

        return {
            totalVisitors: visitors.length,
            averageSatisfaction: Math.round(totalSatisfaction / visitors.length),
            averageSpending: Math.round(totalSpending / visitors.length),
            averageStayDays: Math.round((totalStayDays / visitors.length) * 10) / 10,
            activityDistribution,
            recruitableCount
        };
    }, [state.visitors]);

    /**
     * 获取经济报表
     * @returns 经济报表
     */
    const getEconomyReport = useCallback((): EconomyReport => {
        const economy = state.visitorEconomy;

        if (!economy) {
            return {
                todayRevenue: 0,
                todayExpenses: 0,
                todayProfit: 0,
                weeklyRevenue: 0,
                monthlyRevenue: 0,
                totalRevenue: 0,
                totalExpenses: 0,
                totalProfit: 0,
                taxCollected: 0,
                averageSpending: 0,
                revenueByCategory: {}
            };
        }

        // 从统计数据中获取今日、本周、本月数据
        const stats = state.visitorStatistics;
        const todayRevenue = stats?.today?.totalRevenue || 0;
        const weeklyRevenue = stats?.thisWeek?.totalRevenue || 0;
        const monthlyRevenue = stats?.thisMonth?.totalRevenue || 0;

        return {
            todayRevenue,
            todayExpenses: economy.totalExpenses,
            todayProfit: todayRevenue - economy.totalExpenses,
            weeklyRevenue,
            monthlyRevenue,
            totalRevenue: economy.totalRevenue,
            totalExpenses: economy.totalExpenses,
            totalProfit: economy.totalProfit,
            taxCollected: economy.taxCollected,
            averageSpending: economy.averageSpending || 0,
            revenueByCategory: economy.revenueByCategory || {}
        };
    }, [state.visitorEconomy, state.visitorStatistics]);

    /**
     * 获取服务质量报告
     * @param buildingId 建筑ID
     * @returns 服务质量报告
     */
    const getServiceQualityReport = useCallback((buildingId: string): ServiceQualityReport | null => {
        const storage = getBuildingInventory(buildingId);

        if (!storage) {
            return null;
        }

        // 获取建筑消耗配置
        const consumptionConfig = inventorySystem.getBuildingConsumptionConfig(storage.buildingType);

        // 计算可用物品
        const available: Record<ItemType, number> = {} as Record<ItemType, number>;
        storage.items.forEach(item => {
            available[item.itemType] = item.quantity;
        });

        // 计算需求（假设游客数为10，等级为1）
        const requirements = consumptionConfig
            ? inventorySystem.calculateDailyConsumption(storage.buildingType, 10, 1)
            : {} as Record<ItemType, number>;

        // 计算服务质量
        const serviceQuality = inventorySystem.calculateServiceQuality(requirements, available);
        const qualityLabel = inventorySystem.getServiceQualityLabel(serviceQuality);

        // 计算库存满足率
        let totalRequired = 0;
        let totalAvailable = 0;
        for (const [itemType, required] of Object.entries(requirements)) {
            totalRequired += required;
            totalAvailable += available[itemType as ItemType] || 0;
        }
        const inventoryFulfillment = totalRequired > 0
            ? Math.round((totalAvailable / totalRequired) * 100)
            : 100;

        // 计算短缺
        const shortages: Record<ItemType, number> = {} as Record<ItemType, number>;
        for (const [itemType, required] of Object.entries(requirements)) {
            const avail = available[itemType as ItemType] || 0;
            if (avail < required) {
                shortages[itemType as ItemType] = required - avail;
            }
        }

        // 假设基础收入为1000
        const baseRevenue = 1000;
        const adjustedRevenue = inventorySystem.applyServiceQualityPenalty(baseRevenue, serviceQuality);

        return {
            buildingId,
            buildingType: storage.buildingType,
            serviceQuality,
            qualityLabel,
            inventoryFulfillment,
            todayRevenue: baseRevenue,
            adjustedRevenue,
            revenueLoss: baseRevenue - adjustedRevenue,
            inventoryStatus: getInventoryStatus(buildingId) as InventoryStatus,
            shortages
        };
    }, [getBuildingInventory, getInventoryStatus]);

    // ============================================================================
    // 建筑存储管理函数
    // ============================================================================

    /**
     * 初始化建筑存储区
     * @param buildingId 建筑ID
     * @param buildingType 建筑类型
     * @param level 建筑等级（可选，默认为1）
     */
    const initializeBuildingStorage = useCallback((
        buildingId: string,
        buildingType: ConsumerBuildingType,
        level: number = 1
    ): void => {
        setState(prev => {
            // 检查是否已存在
            const exists = prev.buildingStorages?.storages?.some(
                s => s.buildingId === buildingId
            );

            if (exists) {
                return prev;
            }

            // 创建新存储区
            const newStorage = logisticsSystem.initializeBuildingStorage(
                buildingId,
                buildingType,
                level
            );

            // 确保 buildingStorages 存在
            const currentStorages = prev.buildingStorages?.storages || [];

            return {
                ...prev,
                buildingStorages: {
                    storages: [...currentStorages, newStorage],
                    dailyConsumption: prev.buildingStorages?.dailyConsumption || {},
                    lastUpdateDay: prev.day
                },
                logs: [
                    {
                        id: `log_${Date.now()}`,
                        day: prev.day,
                        tick: prev.tickCount,
                        message: `建筑 ${buildingId} 的存储区已初始化`,
                        severity: 'info',
                        type: 'system'
                    },
                    ...prev.logs
                ].slice(0, 100)
            };
        });
    }, [setState]);

    /**
     * 升级建筑存储区
     * @param buildingId 建筑ID
     * @param newLevel 新等级
     */
    const upgradeBuildingStorage = useCallback((buildingId: string, newLevel: number): void => {
        setState(prev => {
            const storage = prev.buildingStorages?.storages?.find(
                s => s.buildingId === buildingId
            );

            if (!storage) {
                return prev;
            }

            // 升级存储区
            logisticsSystem.upgradeStorageLevel(storage, newLevel);

            // 更新状态
            const newStorages = prev.buildingStorages?.storages.map(s => {
                if (s.buildingId === buildingId) {
                    return { ...storage };
                }
                return s;
            }) || [];

            return {
                ...prev,
                buildingStorages: {
                    storages: [],
                    dailyConsumption: {},
                    lastUpdateDay: prev.day,
                    ...prev.buildingStorages,
                    storages: newStorages
                },
                logs: [
                    {
                        id: `log_${Date.now()}`,
                        day: prev.day,
                        tick: prev.tickCount,
                        message: `建筑 ${buildingId} 的存储区已升级至等级 ${newLevel}`,
                        severity: 'success',
                        type: 'system'
                    },
                    ...prev.logs
                ].slice(0, 100)
            };
        });
    }, [setState]);

    // ============================================================================
    // 返回对象
    // ============================================================================

    return {
        // 招募
        recruitVisitor,
        getRecruitableVisitors,
        checkRecruitmentRequirements,
        getVisitorRecruitmentInfo,

        // 库存
        getBuildingInventory,
        manualRestock,
        getInventoryStatus,

        // 统计
        getVisitorStats,
        getEconomyReport,
        getServiceQualityReport,

        // 存储管理
        initializeBuildingStorage,
        upgradeBuildingStorage,

        // 数据
        visitors: state.visitors || [],
        recruitCandidates: state.recruitCandidates || [],
        buildingStorages: state.buildingStorages?.storages || [],

        // 加载状态
        loadingVisitorIds
    };
}

export default useVisitorManagement;
