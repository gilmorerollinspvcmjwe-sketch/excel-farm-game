
import React from 'react';
import { GameState, ItemType, LogEntry } from '../types';
import { ITEMS } from '../data/items';
import * as TechSystem from '../systems/techSystem';

export function useEconomy(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, type?: LogEntry['type']) => void
) {
    const handleBuyItem = (item: ItemType, amount: number) => {
        setState(prev => {
            const def = ITEMS[item];
            const cost = def.buyPrice * amount;
            if (prev.resources.gold < cost) return prev; 
            if (prev.resources.storageUsed + amount > prev.resources.storageCapacity) return prev;

            const newInventory = { ...prev.resources.inventory };
            newInventory[item] = (newInventory[item] || 0) + amount;

            return {
                ...prev,
                resources: {
                    ...prev.resources,
                    gold: prev.resources.gold - cost,
                    inventory: newInventory,
                    storageUsed: prev.resources.storageUsed + amount
                }
            };
        });
        addLog(`购买了 ${ITEMS[item].name} x${amount}`);
    };

    const handleSellItem = (item: ItemType, amount: number) => {
        setState(prev => {
            const current = prev.resources.inventory[item] || 0;
            if (current < amount) return prev;

            const def = ITEMS[item];
            const value = def.sellPrice * amount;
            const newInventory = { ...prev.resources.inventory };
            newInventory[item] = current - amount;
            if (newInventory[item] === 0) delete newInventory[item];

            return {
                ...prev,
                resources: {
                    ...prev.resources,
                    gold: prev.resources.gold + value,
                    inventory: newInventory,
                    storageUsed: prev.resources.storageUsed - amount
                }
            };
        });
        addLog(`出售了 ${ITEMS[item].name} x${amount}`);
    };

    const handleBuyLand = (x: number, y: number) => {
        const LAND_COST = 100;
        if (state.resources.gold < LAND_COST) {
            addLog("资金不足购买土地。", 'system');
            return;
        }

        setState(prev => {
            const newGrid = prev.grid.map(row => row.map(c => ({...c})));
            newGrid[y][x].ownerId = prev.playerId;
            return {
                ...prev,
                grid: newGrid,
                resources: { ...prev.resources, gold: prev.resources.gold - LAND_COST }
            };
        });
        addLog(`购买了土地 (${x}, ${y})。`, 'system');
    };

    const handleUnlockTech = (techId: string) => {
        const result = TechSystem.unlockTech(techId, state);
        if (result.success) setState(result.newState);
        else addLog(result.error || "无法解锁", 'system');
    };

    const handleToggleFoodPolicy = (item: ItemType) => {
        setState(prev => {
            const currentAllowed = prev.resources.foodAllowList[item] !== false; // Default is true
            const newList = { ...prev.resources.foodAllowList, [item]: !currentAllowed };
            return {
                ...prev,
                resources: {
                    ...prev.resources,
                    foodAllowList: newList
                }
            };
        });
    };

    return {
        handleBuyItem,
        handleSellItem,
        handleBuyLand,
        handleUnlockTech,
        handleToggleFoodPolicy
    };
}
