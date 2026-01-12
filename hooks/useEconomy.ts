
import React from 'react';
import { GameState, ItemType, LogEntry, CellType, VisibilityState } from '../types';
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
        handleBatchBuyLand([{x, y}]);
    };

    const handleBatchBuyLand = (cells: {x: number, y: number}[]) => {
        const LAND_COST = 100;
        
        setState(prev => {
            let currentGold = prev.resources.gold;
            const newGrid = prev.grid.map(row => row.map(c => ({...c})));
            let boughtCount = 0;
            
            // Sort cells by distance to center or simply iterate multiple times to handle chains
            // Simple approach: Sort by x/y to have deterministic order, but chain buying 
            // works best if we check adjacency dynamically.
            
            // We'll try to buy as many as possible. 
            // In a batch, some might be valid only AFTER others are bought.
            // A simple multi-pass loop resolves this.
            
            let changed = true;
            const pendingCells = [...cells]; // Copy
            
            while(changed && pendingCells.length > 0) {
                changed = false;
                for (let i = pendingCells.length - 1; i >= 0; i--) {
                    const target = pendingCells[i];
                    const cell = newGrid[target.y][target.x];
                    
                    if (cell.ownerId === prev.playerId) {
                        pendingCells.splice(i, 1); // Already owned (shouldn't happen but safety)
                        continue;
                    }

                    // Check adjacency in NEW GRID state
                    const neighbors = [{dx:0, dy:1}, {dx:0, dy:-1}, {dx:1, dy:0}, {dx:-1, dy:0}];
                    let hasOwnedNeighbor = false;
                    for (const n of neighbors) {
                        const ny = target.y + n.dy;
                        const nx = target.x + n.dx;
                        if (newGrid[ny] && newGrid[ny][nx] && newGrid[ny][nx].ownerId === prev.playerId) {
                            hasOwnedNeighbor = true;
                            break;
                        }
                    }

                    if (hasOwnedNeighbor) {
                        if (currentGold >= LAND_COST) {
                            newGrid[target.y][target.x].ownerId = prev.playerId;
                            newGrid[target.y][target.x].visibility = VisibilityState.VISIBLE; // Make visible immediately upon purchase
                            currentGold -= LAND_COST;
                            boughtCount++;
                            pendingCells.splice(i, 1);
                            changed = true; // Something changed, re-evaluate remaining list
                        }
                    }
                }
            }

            if (boughtCount > 0) {
                addLog(`购买了 ${boughtCount} 块新土地。`, 'system');
                return {
                    ...prev,
                    grid: newGrid,
                    resources: { ...prev.resources, gold: currentGold }
                };
            } else {
                if (cells.length === 1) addLog("无法购买：资金不足或必须与领地相邻。", 'system');
                return prev;
            }
        });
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
        handleBatchBuyLand, // Exported
        handleUnlockTech,
        handleToggleFoodPolicy
    };
}
