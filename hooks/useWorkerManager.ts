
import React, { useCallback } from 'react';
import { GameState, ItemType, LogEntry, WorkerData, CellData, WorkerEquipment } from '../types';
import * as WorkerSystem from '../systems/workerSystem';
import * as NetworkSystem from '../systems/networkSystem';
import * as QuestSystem from '../systems/questSystem';
import { equipItem, unequipItem } from '../systems/rpg/equipmentSystem';
import { learnSkill } from '../systems/rpg/trainingSystem';

export function useWorkerManager(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, options?: Partial<LogEntry>) => void,
    syncNetworkWorker: (worker: WorkerData) => void,
    syncNetworkCell: (cell: CellData) => void
) {
    const handleRecruitWorker = useCallback(() => {
        const REFRESH_COST = 50;
        if (state.resources.gold >= REFRESH_COST) {
            const newCandidates = WorkerSystem.generateCandidates(3, state.day);
            setState(prev => ({
                ...prev,
                resources: { ...prev.resources, gold: prev.resources.gold - REFRESH_COST },
                candidates: newCandidates
            }));
            addLog(`花费 $${REFRESH_COST} 刷新了猎头酒馆的候选人名单。`, { severity: 'success' });
        } else {
            addLog(`资金不足，刷新酒馆需要 $${REFRESH_COST}。`, { severity: 'warning' });
        }
    }, [state.resources.gold, state.day, setState, addLog]);

    const handleHireWorker = useCallback((id: string) => {
        const result = WorkerSystem.hireWorker(state, id);
        if (result.success) {
            setState(prev => {
                const next = QuestSystem.checkQuestProgress(result.newState, { type: 'HIRE', targetId: 'ANY', amount: 1 });
                return {
                    ...next,
                    currentSeasonStats: { ...prev.currentSeasonStats, workersHired: prev.currentSeasonStats.workersHired + 1 }
                };
            });
            addLog(result.message, { severity: 'success' });
            const newWorker = result.newState.workers[result.newState.workers.length - 1];
            syncNetworkWorker(newWorker);
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    }, [state, setState, addLog, syncNetworkWorker]);

    const handleAssignWorker = useCallback((cellId: string) => {
        const result = WorkerSystem.toggleWorkerAssignment(state, cellId);
        if (result.success) {
            setState(result.newState);
            addLog(result.message, { severity: 'success' });
            
            const allCells = result.newState.grid?.flat() || [];
            const cellX = allCells.find(c => c.id === cellId);
            if (cellX) syncNetworkCell(cellX);
            
            // Sync the worker state as well (assignedCellId changed)
            const worker = result.newState.workers.find(w => w.assignedCellId === cellId || (state.workers.find(oldW => oldW.assignedCellId === cellId)?.id === w.id));
            if (worker) syncNetworkWorker(worker);
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    }, [state, setState, addLog, syncNetworkCell, syncNetworkWorker]);

    const handleFireWorker = useCallback((id: string) => {
        const res = WorkerSystem.dismissWorker(state, id);
        setState(prev => ({
            ...res.newState,
            currentSeasonStats: { ...prev.currentSeasonStats, workersFired: prev.currentSeasonStats.workersFired + 1 }
        }));
        addLog(res.message);
        if (state.network.isConnected && state.network.roomId) {
            NetworkSystem.deleteWorker(state.network.roomId, id);
        }
    }, [state, setState, addLog]);

    const handleRenameWorker = useCallback((id: string, name: string) => {
        const res = WorkerSystem.renameWorker(state, id, name);
        if(res.success) {
            setState(res.newState);
            const worker = res.newState.workers.find(w => w.id === id);
            if (worker) syncNetworkWorker(worker);
        }
    }, [state, setState, syncNetworkWorker]);

    const handleManualFeed = useCallback((workerId: string, foodType: ItemType) => {
        const result = WorkerSystem.manualFeedWorker(state, workerId, foodType);
        if (result.success) {
            setState(prev => {
                let next = QuestSystem.checkQuestProgress(result.newState, { type: 'INTERACT', targetId: 'ANY', amount: 1 });
                next = QuestSystem.checkQuestProgress(next, { type: 'ACTION', targetId: 'FEED', amount: 1 });
                return next;
            });
            addLog(result.message, { severity: 'success' });
            const worker = result.newState.workers.find(w => w.id === workerId);
            if (worker) syncNetworkWorker(worker);
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    }, [state, setState, addLog, syncNetworkWorker]);

    const handlePraiseWorker = useCallback((workerId: string) => {
        const result = WorkerSystem.praiseWorker(state, workerId);
        if (result.success) {
            setState(result.newState);
            addLog(result.message, { severity: 'success' });
            const worker = result.newState.workers.find(w => w.id === workerId);
            if (worker) syncNetworkWorker(worker);
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    }, [state, setState, addLog, syncNetworkWorker]);

    // --- EQUIPMENT HANDLERS ---
    const handleEquipItem = useCallback((workerId: string, equipmentUid: string, slot: keyof WorkerEquipment) => {
        setState(prev => {
            const worker = prev.workers.find(w => w.id === workerId);
            if (!worker) return prev;

            const res = equipItem(prev.resources, worker, equipmentUid, slot);
            if (res.success) {
                addLog(res.message, { severity: 'success' });
                const newWorkers = prev.workers.map(w => w.id === workerId ? res.newWorker : w);
                return {
                    ...prev,
                    resources: res.newResources,
                    workers: newWorkers
                };
            } else {
                addLog(res.message, { severity: 'warning' });
                return prev;
            }
        });
    }, [setState, addLog]);

    const handleUnequipItem = useCallback((workerId: string, slot: keyof WorkerEquipment) => {
        setState(prev => {
            const worker = prev.workers.find(w => w.id === workerId);
            if (!worker) return prev;

            const res = unequipItem(prev.resources, worker, slot);
            if (res.success) {
                addLog(res.message, { severity: 'success' });
                const newWorkers = prev.workers.map(w => w.id === workerId ? res.newWorker : w);
                return {
                    ...prev,
                    resources: res.newResources,
                    workers: newWorkers
                };
            } else {
                addLog(res.message, { severity: 'warning' });
                return prev;
            }
        });
    }, [setState, addLog]);

    const handleTrainWorker = useCallback((workerId: string, bookItemId: string) => {
        const result = learnSkill(state, workerId, bookItemId);
        if (result.success) {
            setState(result.newState);
            addLog(result.message, { severity: 'success' });
            const worker = result.newState.workers.find(w => w.id === workerId);
            if (worker) syncNetworkWorker(worker);
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    }, [state, setState, addLog, syncNetworkWorker]);

    return {
        handleRecruitWorker,
        handleHireWorker,
        handleAssignWorker,
        handleFireWorker,
        handleRenameWorker,
        handleManualFeed,
        handlePraiseWorker,
        handleEquipItem,
        handleUnequipItem,
        handleTrainWorker
    };
}
