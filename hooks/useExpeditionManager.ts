
import React, { useCallback } from 'react';
import { GameState, Expedition, ExpeditionStatus, WorkerData, ItemType, DungeonDifficulty } from '../types';
import { DUNGEONS } from '../data/dungeons';
import { createInitialRPGData } from '../systems/rpg/rpgSystem';
import { createCombatEntityFromWorker } from '../systems/rpg/combatUtils';
import { addToInventory, deductStamina, consumeFromInventory } from '../systems/actions/utils';
import { generateDungeonStages } from '../systems/rpg/dungeonGenerator';

export function useExpeditionManager(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, options?: any) => void,
    syncNetworkWorker?: (worker: WorkerData) => void
) {
    const handleDispatch = useCallback((dungeonId: string, workerIds: string[], difficulty: DungeonDifficulty = 'NORMAL', loadout: { itemId: string, count: number }[] = []) => {
        const dungeon = DUNGEONS[dungeonId];
        if (!dungeon) return;

        if (state.resources.gold < dungeon.cost.gold) {
            addLog("资金不足，无法支付路费。", { severity: 'warning' });
            return;
        }
        if (state.resources.stamina < dungeon.cost.stamina) {
            addLog("体力不足，无法指挥行动。", { severity: 'warning' });
            return;
        }

        // Generate Dynamic Stages
        const dynamicStages = generateDungeonStages(dungeonId, difficulty);

        setState(prev => {
            if (prev.resources.gold < dungeon.cost.gold) return prev;

            // Prepare Workers
            const newWorkers = prev.workers.map(w => {
                if (workerIds.includes(w.id)) {
                    const rpg = w.rpg || createInitialRPGData('NOVICE');
                    return { 
                        ...w, 
                        assignedCellId: 'EXPEDITION', 
                        rpg 
                    };
                }
                return w;
            });

            // Calculate HP snapshot
            const workerHealth: Record<string, number> = {};
            newWorkers.filter(w => workerIds.includes(w.id)).forEach(w => {
                const entity = createCombatEntityFromWorker(w);
                workerHealth[w.id] = entity.maxHp;
            });

            // Consume Items for Loadout
            let newRes = { ...prev.resources };
            // First deduct costs
            newRes = deductStamina({
                ...newRes,
                gold: newRes.gold - dungeon.cost.gold
            }, dungeon.cost.stamina);

            // Then deduct loadout items
            for (const item of loadout) {
                const consume = consumeFromInventory(newRes, item.itemId as ItemType, item.count);
                if (consume.success) {
                    newRes = consume.newResources;
                } else {
                    // Fail safe: if item missing, just don't add to loadout (shouldn't happen with UI checks)
                }
            }

            const newExpedition: Expedition = {
                id: `EXP-${Date.now()}`,
                dungeonId,
                difficulty,
                startTime: prev.day,
                duration: 0,
                workerIds,
                currentStageIndex: 0,
                currentNodeProgress: 0,
                workerHealth,
                dynamicStages, 
                loadout, // Store items
                lootBag: [...loadout], // Add loadout to loot bag initially so they are "carried"
                logs: [{ 
                    tick: 0, 
                    day: 1, 
                    message: `队伍集结完毕，携带了 ${loadout.length} 种补给向${dungeon.name}进发。`, 
                    type: 'SYSTEM' 
                }],
                status: ExpeditionStatus.ONGOING
            };

            if (syncNetworkWorker) {
                newWorkers.filter(w => workerIds.includes(w.id)).forEach(w => syncNetworkWorker(w));
            }

            return {
                ...prev,
                workers: newWorkers,
                resources: newRes,
                activeExpeditions: [...prev.activeExpeditions, newExpedition]
            };
        });
        addLog(`探险队已出发！(${difficulty})`, { severity: 'success' });
    }, [state.resources, setState, addLog, syncNetworkWorker]);

    const handleClaimReward = useCallback((expeditionId: string) => {
        setState(prev => {
            const expIndex = prev.activeExpeditions.findIndex(e => e.id === expeditionId);
            if (expIndex === -1) return prev;

            const exp = prev.activeExpeditions[expIndex];
            let newRes = { ...prev.resources };
            
            exp.lootBag.forEach(loot => {
                const res = addToInventory(newRes, loot.itemId as ItemType, loot.count);
                if (res.success) {
                    newRes = res.newResources;
                }
            });

            const newWorkers = prev.workers.map(w => {
                if (exp.workerIds.includes(w.id)) {
                    return { ...w, assignedCellId: null };
                }
                return w;
            });

            const newExpeditions = [...prev.activeExpeditions];
            newExpeditions.splice(expIndex, 1);

            if (syncNetworkWorker) {
                newWorkers.filter(w => exp.workerIds.includes(w.id)).forEach(w => syncNetworkWorker(w));
            }

            return {
                ...prev,
                resources: newRes,
                workers: newWorkers,
                activeExpeditions: newExpeditions
            };
        });
        addLog("探险结束，全员归队。", { severity: 'success' });
    }, [setState, addLog, syncNetworkWorker]);

    return {
        handleDispatch,
        handleClaimReward
    };
}