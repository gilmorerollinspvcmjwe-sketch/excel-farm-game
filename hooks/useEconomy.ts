
import React from 'react';
import { GameState, ItemType, LogEntry, CellType, VisibilityState, CellData, MarketOrder, SeasonalStats } from '../types';
import { ITEMS } from '../data/items';
import * as TechSystem from '../systems/techSystem';
import * as NetworkSystem from '../systems/networkSystem';
import { getMerchantBuyPrice } from '../systems/merchantSystem';

export function useEconomy(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, type?: LogEntry['type'] | Partial<LogEntry>) => void,
    onSyncCell?: (cell: CellData) => void // New Callback
) {
    const handleBuyItem = (item: ItemType, amount: number) => {
        setState(prev => {
            if (!prev.merchant) {
                addLog("集市目前没有人 (请等待商人到来)。", { severity: 'warning' });
                return prev;
            }

            // Find Item in Merchant Inventory
            const tradeItemIdx = prev.merchant.inventory.findIndex(i => i.itemId === item);
            if (tradeItemIdx === -1) {
                addLog(`商人不卖 ${ITEMS[item].name}。`, { severity: 'warning' });
                return prev;
            }
             
            const tradeItem = prev.merchant.inventory[tradeItemIdx];
            if (tradeItem.stock < amount) {
                addLog(`商人库存不足 (剩 ${tradeItem.stock})。`, { severity: 'warning' });
                return prev;
            }

            const cost = tradeItem.price * amount;

            if (prev.resources.gold < cost) {
                addLog("资金不足。", { severity: 'warning' });
                return prev;
            }

            if (prev.resources.storageUsed + amount > prev.resources.storageCapacity) {
                addLog("仓库已满。", { severity: 'warning' });
                return prev;
            }

            // Update Merchant Stock
            const newMerchantInv = [...prev.merchant.inventory];
            newMerchantInv[tradeItemIdx] = { ...tradeItem, stock: tradeItem.stock - amount };
            const newMerchant = { ...prev.merchant, inventory: newMerchantInv };

            const newInventory = { ...prev.resources.inventory };
            newInventory[item] = (newInventory[item] || 0) + amount;

            return {
                ...prev,
                merchant: newMerchant,
                currentSeasonStats: {
                    ...prev.currentSeasonStats,
                    tradeExpense: prev.currentSeasonStats.tradeExpense + cost
                },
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

            // Use Dynamic Price from Merchant
            const price = getMerchantBuyPrice(prev.merchant, item);
            const value = price * amount;
            
            const newInventory = { ...prev.resources.inventory };
            newInventory[item] = current - amount;
            if (newInventory[item] === 0) delete newInventory[item];

            return {
                ...prev,
                currentSeasonStats: {
                    ...prev.currentSeasonStats,
                    tradeRevenue: prev.currentSeasonStats.tradeRevenue + value
                },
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
        const BASE_COST = 100;
        
        setState(prev => {
            let currentGold = prev.resources.gold;
            const newGrid = prev.grid.map(row => row.map(c => ({...c})));
            let boughtCount = 0;
            let totalCost = 0;
            const syncedCells: CellData[] = [];
            
            // Find Base for distance calculation
            const flatGrid = newGrid.flat();
            const base = flatGrid.find(c => c.type === CellType.CAMP && c.ownerId === prev.playerId);
            
            let changed = true;
            const pendingCells = [...cells]; 
            
            while(changed && pendingCells.length > 0) {
                changed = false;
                for (let i = pendingCells.length - 1; i >= 0; i--) {
                    const target = pendingCells[i];
                    const cell = newGrid[target.y][target.x];
                    
                    if (cell.ownerId === prev.playerId) {
                        pendingCells.splice(i, 1);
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
                        // Dynamic Price Logic: Base * (1.5 ^ Distance)
                        let distance = 0;
                        if (base) {
                            distance = Math.abs(cell.x - base.x) + Math.abs(cell.y - base.y);
                        }
                        
                        const dynamicCost = Math.floor(BASE_COST * Math.pow(1.5, Math.max(0, distance - 2))); // -2 buffer for initial circle

                        if (currentGold >= dynamicCost) {
                            // Update Cell
                            newGrid[target.y][target.x].ownerId = prev.playerId;
                            newGrid[target.y][target.x].visibility = VisibilityState.VISIBLE; 
                            
                            // Track for Sync
                            syncedCells.push(newGrid[target.y][target.x]);

                            currentGold -= dynamicCost;
                            totalCost += dynamicCost;
                            boughtCount++;
                            pendingCells.splice(i, 1);
                            changed = true; 
                        }
                    }
                }
            }

            if (onSyncCell) {
                syncedCells.forEach(c => onSyncCell(c));
            }

            if (boughtCount > 0) {
                addLog(`耗资 $${totalCost} 购买了 ${boughtCount} 块新土地。`, 'system');
                return {
                    ...prev,
                    grid: newGrid,
                    currentSeasonStats: {
                        ...prev.currentSeasonStats,
                        landExpanded: prev.currentSeasonStats.landExpanded + boughtCount,
                        tradeExpense: prev.currentSeasonStats.tradeExpense + totalCost
                    },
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

    // --- MARKET P2P ACTIONS ---

    const handlePlaceOrder = async (item: ItemType, amount: number, price: number) => {
        const roomId = state.network.roomId;
        if (!roomId || !state.network.isConnected) {
            addLog("错误：未连接到联机房间，无法发布订单。", { severity: 'warning' });
            return;
        }
        
        // 1. Check Inventory
        const currentCount = state.resources.inventory[item] || 0;
        if (currentCount < amount) {
            addLog(`发布失败：库存不足。需要 ${amount} ${ITEMS[item].name}。`, { severity: 'warning' });
            return;
        }

        // 2. Deduct Item immediately (Escrow)
        setState(prev => {
            const newInv = { ...prev.resources.inventory };
            newInv[item] = (newInv[item] || 0) - amount;
            if (newInv[item] <= 0) delete newInv[item];
            return {
                ...prev,
                resources: {
                    ...prev.resources,
                    inventory: newInv,
                    storageUsed: prev.resources.storageUsed - amount
                }
            };
        });

        // 3. Network Call
        const nickname = state.network.activePlayers.find(p => p.uid === state.playerId)?.nickname || "未知玩家";
        const { error } = await NetworkSystem.createMarketOrder({
            room_code: roomId,
            seller_id: state.playerId,
            seller_name: nickname, 
            item_type: item,
            amount: amount,
            price_per_unit: price
        });

        if (error) {
            // Rollback (Simplified: just notify for now, in prod should revert state)
            addLog(`订单发布失败: ${error.message} (物资已扣除，请联系管理员恢复)`, { severity: 'critical' });
        } else {
            addLog(`已发布订单：出售 ${ITEMS[item].name} x${amount} @ $${price}`, { severity: 'success' });
        }
    };

    const handleFillOrder = async (order: MarketOrder) => {
        const totalCost = order.amount * order.price_per_unit;
        
        // 1. Check Gold
        if (state.resources.gold < totalCost) {
            addLog("交易失败：资金不足。", { severity: 'warning' });
            return;
        }
        
        // 2. Check Space
        if (state.resources.storageUsed + order.amount > state.resources.storageCapacity) {
            addLog("交易失败：仓库已满。", { severity: 'warning' });
            return;
        }

        addLog("正在处理交易...", { type: 'system' });

        // 3. Network Call
        const res = await NetworkSystem.fillMarketOrder(order.id, state.playerId);
        
        if (res.success) {
            setState(prev => {
                const newInv = { ...prev.resources.inventory };
                newInv[order.item_type] = (newInv[order.item_type] || 0) + order.amount;
                
                return {
                    ...prev,
                    currentSeasonStats: {
                        ...prev.currentSeasonStats,
                        tradeExpense: prev.currentSeasonStats.tradeExpense + totalCost
                    },
                    resources: {
                        ...prev.resources,
                        gold: prev.resources.gold - totalCost,
                        inventory: newInv,
                        storageUsed: prev.resources.storageUsed + order.amount
                    }
                };
            });
            addLog(`交易成功：购入 ${ITEMS[order.item_type].name} x${order.amount}`, { severity: 'success' });
        } else {
            addLog("交易失败：订单可能已被抢单或取消。", { severity: 'warning' });
        }
    };

    const handleCancelOrder = async (order: MarketOrder) => {
        const res = await NetworkSystem.cancelMarketOrder(order.id, state.playerId);
        
        if (!res.error) {
             // Refund Items
             setState(prev => {
                const newInv = { ...prev.resources.inventory };
                newInv[order.item_type] = (newInv[order.item_type] || 0) + order.amount;
                return {
                    ...prev,
                    resources: {
                        ...prev.resources,
                        inventory: newInv,
                        storageUsed: prev.resources.storageUsed + order.amount
                    }
                };
            });
            addLog("订单已撤销，物资已退回仓库。", { severity: 'success' });
        } else {
            addLog("撤单失败：订单状态异常。", { severity: 'warning' });
        }
    };

    const handleClaimEarnings = async () => {
        if (!state.network.isConnected || !state.network.roomId) return;
        
        const total = await NetworkSystem.claimSellerFunds(state.network.roomId, state.playerId);
        if (total > 0) {
            setState(prev => ({
                ...prev,
                currentSeasonStats: {
                    ...prev.currentSeasonStats,
                    tradeRevenue: prev.currentSeasonStats.tradeRevenue + total
                },
                resources: {
                    ...prev.resources,
                    gold: prev.resources.gold + total
                }
            }));
            addLog(`资金到账：$${total}`, { severity: 'success' });
        } else {
            addLog("没有可领取的资金。", { severity: 'warning' });
        }
    };

    return {
        handleBuyItem,
        handleSellItem,
        handleBuyLand,
        handleBatchBuyLand, 
        handleUnlockTech,
        handleToggleFoodPolicy,
        handlePlaceOrder,
        handleFillOrder,
        handleCancelOrder,
        handleClaimEarnings
    };
}
