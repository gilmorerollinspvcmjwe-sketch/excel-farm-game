
import React, { useCallback } from 'react';
import { GameState, Expedition, ExpeditionStatus, WorkerData, ItemType, DungeonDifficulty } from '../types';
import { DUNGEONS } from '../../data/dungeons';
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

        // 检查队员体力
        const team = state.workers.filter(w => workerIds.includes(w.id));
        const exhausted = team.find(w => w.stamina < 8);
        if (exhausted) {
            addLog(`派遣失败：${exhausted.name} 体力不足 8 点。`, { severity: 'warning' });
            return;
        }

        if (state.resources.gold < dungeon.cost.gold) {
            addLog("资金不足，无法支付路费。", { severity: 'warning' });
            return;
        }

        const dynamicStages = generateDungeonStages(dungeonId, difficulty);

        setState(prev => {
            // Prepare Workers & Deduct Stamina
            const newWorkers = prev.workers.map(w => {
                if (workerIds.includes(w.id)) {
                    const rpg = w.rpg || createInitialRPGData('NOVICE');
                    return { 
                        ...w, 
                        assignedCellId: 'EXPEDITION', 
                        stamina: w.stamina - 8, // 副本消耗：8点 (Stamina 2.0)
                        rpg 
                    };
                }
                return w;
            });

            const workerHealth: Record<string, number> = {};
            newWorkers.filter(w => workerIds.includes(w.id)).forEach(w => {
                const entity = createCombatEntityFromWorker(w);
                workerHealth[w.id] = entity.maxHp;
            });

            let newRes = { ...prev.resources };
            newRes.gold -= dungeon.cost.gold;

            for (const item of loadout) {
                const consume = consumeFromInventory(newRes, item.itemId as ItemType, item.count);
                if (consume.success) newRes = consume.newResources;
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
                loadout,
                lootBag: [...loadout],
                logs: [{ tick: 0, day: 1, message: `队伍消耗 8 点体力进入了 ${dungeon.name}。`, type: 'SYSTEM' }],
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
        addLog(`探险队已出发！消耗队员 8 点体力。`, { severity: 'success' });
    }, [state.resources, state.workers, setState, addLog, syncNetworkWorker]);

    const handleClaimReward = useCallback((expeditionId: string) => {
        setState(prev => {
            const expIndex = prev.activeExpeditions.findIndex(e => e.id === expeditionId);
            if (expIndex === -1) return prev;
            const exp = prev.activeExpeditions[expIndex];
            let newRes = { ...prev.resources };
            exp.lootBag.forEach(loot => {
                const res = addToInventory(newRes, loot.itemId as ItemType, loot.count);
                if (res.success) newRes = res.newResources;
            });
            const newWorkers = prev.workers.map(w => {
                if (exp.workerIds.includes(w.id)) return { ...w, assignedCellId: null };
                return w;
            });
            const newExpeditions = [...prev.activeExpeditions];
            newExpeditions.splice(expIndex, 1);
            return { ...prev, resources: newRes, workers: newWorkers, activeExpeditions: newExpeditions };
        });
        addLog("探险结束，全员归队。", { severity: 'success' });
    }, [setState, addLog, syncNetworkWorker]);

    return { handleDispatch, handleClaimReward };
}
