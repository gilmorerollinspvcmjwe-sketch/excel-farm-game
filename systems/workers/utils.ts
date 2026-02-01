
import { TRAITS, PERSONALITIES } from '../../data/traits';
import { ItemType, WorkerData } from '../../types';

export const BASE_DAILY_CONSUMPTION = 1; 
export const BASE_MAX_SATIETY = 20;
export const HUNGER_THRESHOLD = 10;
export const CRITICAL_HUNGER = 3;
export const STAMINA_RESERVE_DEFAULT = 5; 

export const FOOD_PREFERENCES = [
    ItemType.CORN, ItemType.EGG, ItemType.WHEAT, ItemType.BERRY, ItemType.CARROT, ItemType.MILK
];

export const getRandomPersonality = () => PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)];
export const getRandomFood = () => FOOD_PREFERENCES[Math.floor(Math.random() * FOOD_PREFERENCES.length)];

export const calculateMaxSatiety = (traits: string[]): number => {
    let max = BASE_MAX_SATIETY;
    traits.forEach(tid => {
        const t = TRAITS[tid];
        if (t && t.effects.maxSatietyMod) max += t.effects.maxSatietyMod;
    });
    return max;
};

export const calculateConsumption = (traits: string[]): number => {
    let cons = BASE_DAILY_CONSUMPTION;
    traits.forEach(tid => {
        const t = TRAITS[tid];
        if (t && t.effects.consumptionMod) cons *= t.effects.consumptionMod;
    });
    return parseFloat(cons.toFixed(1)); 
};

/**
 * 薪资计算 (New Salary Formula)
 * 基础日薪(3) + (等级 - 1) + (特质数量 + 1(性格))
 */
export const calculateWorkerSalary = (worker: WorkerData): number => {
    const baseSalary = 3;
    const levelBonus = Math.max(0, (worker.rpg?.level || 1) - 1);
    const traitBonus = (worker.traits?.length || 0) + 1; // +1 for Personality which is always present
    
    let total = baseSalary + levelBonus + traitBonus;
    
    // Apply Trait Modifiers (e.g., Cheap Labor, Luxury)
    let modifier = 1.0;
    worker.traits?.forEach(tid => {
        const t = TRAITS[tid];
        if (t && t.effects.salaryMod) {
            modifier *= t.effects.salaryMod;
        }
    });

    return Math.floor(total * modifier);
};

/**
 * 重构体力消耗算法 (平衡调整版)
 * 每 5 点对应属性减少 1 点消耗，保底消耗为原先的 50%
 */
export const getAdjustedStaminaCost = (baseCost: number, attrValue: number = 0): number => {
    const minCost = Math.ceil(baseCost * 0.5);
    const discount = Math.floor(attrValue / 5);
    const finalCost = Math.max(minCost, baseCost - discount);
    return finalCost;
};
