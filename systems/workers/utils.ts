
import { TRAITS, PERSONALITIES } from '../../data/traits';
import { ItemType } from '../../types';

export const BASE_DAILY_CONSUMPTION = 1; 
export const BASE_MAX_SATIETY = 20;
export const HUNGER_THRESHOLD = 10;
export const CRITICAL_HUNGER = 3;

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
