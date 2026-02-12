
import React, { useCallback, useState } from 'react';
import { GameState, ItemType, LogEntry, WorkerData, CellData, WorkerEquipment, BaseStats, CellType } from '../types';
import * as WorkerSystem from '../systems/workerSystem';
import * as NetworkSystem from '../systems/networkSystem';
import * as QuestSystem from '../systems/questSystem';
import { equipItem, unequipItem, createEquipmentInstance } from '../systems/rpg/equipmentSystem';
import { learnSkill } from '../systems/rpg/trainingSystem';
import { generateWorkerResume, generateInterviewScript } from '../services/geminiService';
import { EQUIPMENT_DEFS } from '../data/equipment'; 
import { ITEMS } from '../data/items';

export function useWorkerManager(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, options?: Partial<LogEntry>) => void,
    syncNetworkWorker: (worker: WorkerData) => void,
    syncNetworkCell: (cell: CellData) => void
) {
    const [loadingWorkerIds, setLoadingWorkerIds] = useState<Set<string>>(new Set());

    const handleRecruitWorker = useCallback(() => {
        // --- NEW: Exponential Cost Refresh Logic ---
        const manualCount = state.tavernManualRefreshCount || 0;
        const currentCost = 500 * Math.pow(2, manualCount);
        const nextCost = 500 * Math.pow(2, manualCount + 1);

        if (state.resources.gold >= currentCost) {
            // Find Tavern Level
            let tavernLevel = 1;
            const tavern = state.grid.flat().find(c => c.type === CellType.TAVERN);
            if (tavern) tavernLevel = tavern.level || 1;

            const newCandidates = WorkerSystem.generateCandidates(3, state.day, tavernLevel);
            
            setState(prev => ({
                ...prev,
                resources: { ...prev.resources, gold: prev.resources.gold - currentCost },
                candidates: newCandidates,
                tavernManualRefreshCount: manualCount + 1
            }));
            
            addLog(`花费 $${currentCost} 手动刷新了候选人。下次刷新需 $${nextCost}。`, { severity: 'success' });
            addLog(`(自动刷新后价格将重置为 $500)`, { type: 'system' });
        } else {
            addLog(`资金不足，手动刷新酒馆需要 $${currentCost}。`, { severity: 'warning' });
        }
    }, [state.resources.gold, state.day, state.tavernManualRefreshCount, state.grid, setState, addLog]);

    // Globalize: Directly update state.interviewTarget
    const handleHireWorker = useCallback((candidate: WorkerData) => {
        if (candidate) {
            setState(prev => ({ ...prev, interviewTarget: candidate }));
        }
    }, [setState]);

    const confirmHireWorker = useCallback((id: string) => {
        const result = WorkerSystem.hireWorker(state, id);
        if (result.success) {
            setState(prev => {
                const next = QuestSystem.checkQuestProgress(result.newState, { type: 'HIRE', targetId: 'ANY', amount: 1 });
                return {
                    ...next,
                    interviewTarget: null, // Clear modal on success
                    currentSeasonStats: { ...prev.currentSeasonStats, workersHired: prev.currentSeasonStats.workersHired + 1 }
                };
            });
            addLog(result.message, { severity: 'success' });
            const newWorker = result.newState.workers[result.newState.workers.length - 1];
            if(syncNetworkWorker) syncNetworkWorker(newWorker);
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    }, [state, setState, addLog, syncNetworkWorker]);

    const cancelInterview = useCallback(() => {
        setState(prev => ({ ...prev, interviewTarget: null }));
    }, [setState]);

    // NEW: Save generated interview script to candidate
    const handleSaveInterviewScript = useCallback((workerId: string, script: { speaker: string, text: string }[]) => {
        setState(prev => {
            const newCandidates = prev.candidates.map(c => {
                if (c.id === workerId) {
                    return {
                        ...c,
                        profile: {
                            ...c.profile!,
                            interviewScript: script
                        }
                    };
                }
                return c;
            });
            return { ...prev, candidates: newCandidates };
        });
    }, [setState]);

    const handleInvestigateCandidate = useCallback(async (candidateId: string) => {
        const candidate = state.candidates.find(c => c.id === candidateId);
        if (!candidate) return;
        
        addLog(`正在对 ${candidate.name} 进行背景调查...`, { type: 'system' });
        
        const resume = await generateWorkerResume(candidate, state.aiProvider);
        
        if (resume) {
            setState(prev => {
                const newCandidates = prev.candidates.map(c => {
                    if (c.id === candidateId) {
                        return { 
                            ...c, 
                            profile: { 
                                ...c.profile!, 
                                bio: resume 
                            }
                        };
                    }
                    return c;
                });
                return { ...prev, candidates: newCandidates };
            });
            addLog(`调查完成！已更新 ${candidate.name} 的简历。`, { severity: 'success' });
        }
    }, [state.candidates, state.aiProvider, setState, addLog]);

    // NEW: Handle investigation for already hired workers
    const handleInvestigateWorker = useCallback(async (workerId: string) => {
        const worker = state.workers.find(w => w.id === workerId);
        if (!worker) return;
        
        // If already loading, skip
        if (loadingWorkerIds.has(workerId)) return;

        setLoadingWorkerIds(prev => new Set(prev).add(workerId));
        addLog(`正在调取 ${worker.name} 的详细档案...`, { type: 'system' });
        
        try {
            const resume = await generateWorkerResume(worker, state.aiProvider);
            
            if (resume) {
                setState(prev => {
                    const newWorkers = prev.workers.map(w => {
                        if (w.id === workerId) {
                            const updatedWorker = { 
                                ...w, 
                                profile: { 
                                    ...w.profile!, 
                                    bio: resume 
                                }
                            };
                            // Sync update
                            if (syncNetworkWorker) syncNetworkWorker(updatedWorker);
                            return updatedWorker;
                        }
                        return w;
                    });
                    return { ...prev, workers: newWorkers };
                });
                addLog(`档案更新完毕。`, { severity: 'success' });
            }
        } catch (error) {
            console.error(error);
            addLog(`档案生成失败，请重试。`, { severity: 'warning' });
        } finally {
            setLoadingWorkerIds(prev => {
                const next = new Set(prev);
                next.delete(workerId);
                return next;
            });
        }
    }, [state.workers, state.aiProvider, setState, addLog, syncNetworkWorker, loadingWorkerIds]);

    // NEW: Bulk Generate Resumes
    const handleGenerateAllResumes = useCallback(async () => {
        const targets = state.workers.filter(w => !w.profile?.bio);
        if (targets.length === 0) {
            addLog("所有员工已有完整档案。", { type: 'system' });
            return;
        }

        addLog(`启动批量调查：正在为 ${targets.length} 名员工生成档案...`, { type: 'system' });
        
        // Mark all as loading
        setLoadingWorkerIds(prev => {
            const next = new Set(prev);
            targets.forEach(t => next.add(t.id));
            return next;
        });

        const CONCURRENCY = 3;
        let index = 0;

        const processBatch = async () => {
            if (index >= targets.length) {
                addLog("批量档案调查完成。", { severity: 'success' });
                return;
            }

            const batch = targets.slice(index, index + CONCURRENCY);
            index += CONCURRENCY;

            await Promise.all(batch.map(async (worker) => {
                try {
                    const resume = await generateWorkerResume(worker, state.aiProvider);
                    if (resume) {
                         setState(prev => {
                            const newWorkers = prev.workers.map(w => {
                                if (w.id === worker.id) {
                                    const updated = { ...w, profile: { ...w.profile!, bio: resume } };
                                    if (syncNetworkWorker) syncNetworkWorker(updated);
                                    return updated;
                                }
                                return w;
                            });
                            return { ...prev, workers: newWorkers };
                        });
                    }
                } catch (e) {
                    console.error(`Failed to generate for ${worker.id}`, e);
                } finally {
                    setLoadingWorkerIds(prev => {
                        const next = new Set(prev);
                        next.delete(worker.id);
                        return next;
                    });
                }
            }));
            
            // Continue to next batch
            await processBatch();
        };

        processBatch();

    }, [state.workers, state.aiProvider, setState, addLog, syncNetworkWorker]);

    // Updated: Accept explicit workerId to assign specific worker
    const handleAssignWorker = useCallback((cellId: string, workerId?: string) => {
        if (!workerId) {
            setState(prev => ({ ...prev, targetAssignmentCellId: cellId }));
            return;
        }

        const result = WorkerSystem.assignWorkerToCell(state, cellId, workerId);
        if (result.success) {
            setState(prev => ({ ...result.newState, targetAssignmentCellId: null })); // Clear modal target
            addLog(result.message, { severity: 'success' });
            
            const allCells = result.newState.grid?.flat() || [];
            const cellX = allCells.find(c => c.id === cellId);
            if (cellX) syncNetworkCell(cellX);
            
            // Sync all workers involved
            const newWorkers = result.newState.workers.filter(w => w.assignedCellId === cellId);
            newWorkers.forEach(w => syncNetworkWorker(w));
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    }, [state, setState, addLog, syncNetworkCell, syncNetworkWorker]);

    const cancelAssignWorker = useCallback(() => {
        setState(prev => ({ ...prev, targetAssignmentCellId: null }));
    }, [setState]);

    // NEW: Remove specific worker
    const handleRemoveWorker = useCallback((workerId: string) => {
        const result = WorkerSystem.removeWorkerFromCell(state, workerId);
        if (result.success) {
            setState(result.newState);
            addLog(result.message, { severity: 'normal' });
            
            const worker = result.newState.workers.find(w => w.id === workerId);
            if (worker) syncNetworkWorker(worker);
            
            // Sync cell using returned removedCellId for accuracy
            if (result.removedCellId) {
                const allCells = result.newState.grid?.flat() || [];
                const cellX = allCells.find(c => c.id === result.removedCellId);
                if (cellX) syncNetworkCell(cellX);
            }
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    }, [state, setState, addLog, syncNetworkCell, syncNetworkWorker]);

    const handleAssignResident = useCallback((cellId: string, workerId: string) => {
        const result = WorkerSystem.assignResident(state, cellId, workerId);
        if (result.success) {
            setState(result.newState);
            addLog(result.message, { severity: 'success' });
            
            const allCells = result.newState.grid?.flat() || [];
            const cellX = allCells.find(c => c.id === cellId);
            if (cellX) syncNetworkCell(cellX);
            
            const worker = result.newState.workers.find(w => w.id === workerId);
            if (worker) syncNetworkWorker(worker);
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    }, [state, setState, addLog, syncNetworkCell, syncNetworkWorker]);

    const handleEvictResident = useCallback((workerId: string) => {
        const worker = state.workers.find(w => w.id === workerId);
        const oldHomeId = worker?.homeCellId;
        
        const result = WorkerSystem.evictResident(state, workerId);
        if (result.success) {
            setState(result.newState);
            addLog(result.message, { severity: 'normal' });
            
            // Sync cell if we know where they lived
            if (oldHomeId) {
                const allCells = result.newState.grid?.flat() || [];
                const cellX = allCells.find(c => c.id === oldHomeId);
                if (cellX) syncNetworkCell(cellX);
            }
            
            const updatedWorker = result.newState.workers.find(w => w.id === workerId);
            if (updatedWorker) syncNetworkWorker(updatedWorker);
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
                
                // Add Stat Log
                const defId = res.newWorker.rpg.equipment[slot]?.defId;
                const def = defId ? EQUIPMENT_DEFS[defId] : null;
                const newHistory = [{
                     day: prev.day,
                     type: 'EQUIP' as const,
                     change: 0,
                     reason: `装备: ${def?.name || '未知'}`
                }, ...(res.newWorker.statHistory || [])].slice(0, 50);

                const newWorkers = prev.workers.map(w => w.id === workerId ? { ...res.newWorker, statHistory: newHistory } : w);
                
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

            const oldItem = worker.rpg.equipment[slot];
            const oldDef = oldItem ? EQUIPMENT_DEFS[oldItem.defId] : null;

            const res = unequipItem(prev.resources, worker, slot);
            if (res.success) {
                addLog(res.message, { severity: 'success' });

                // Add Stat Log
                const newHistory = [{
                     day: prev.day,
                     type: 'EQUIP' as const,
                     change: 0,
                     reason: `卸下: ${oldDef?.name || '装备'}`
                }, ...(res.newWorker.statHistory || [])].slice(0, 50);

                const newWorkers = prev.workers.map(w => w.id === workerId ? { ...res.newWorker, statHistory: newHistory } : w);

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

    const handleAllocateAttribute = useCallback((workerId: string, attr: keyof BaseStats) => {
        setState(prev => {
            const workerIdx = prev.workers.findIndex(w => w.id === workerId);
            if (workerIdx === -1) return prev;
            
            const worker = prev.workers[workerIdx];
            if (!worker.rpg || (worker.rpg.pendingPoints || 0) <= 0) return prev;

            const nextAttrVal = worker.rpg.baseStats[attr] + 1;
            const newBaseStats = { ...worker.rpg.baseStats, [attr]: nextAttrVal };
            const newRPG = { 
                ...worker.rpg, 
                baseStats: newBaseStats, 
                pendingPoints: worker.rpg.pendingPoints - 1 
            };

            let newMaxStamina = worker.maxStamina;
            let newStamina = worker.stamina;
            
            if (attr === 'vit' && nextAttrVal % 2 === 0) {
                newMaxStamina += 1;
                newStamina += 1;
            }

            const newWorker = { 
                ...worker, 
                rpg: newRPG,
                maxStamina: newMaxStamina,
                stamina: newStamina
            };
            
            const newWorkers = [...prev.workers];
            newWorkers[workerIdx] = newWorker;

            if (syncNetworkWorker) syncNetworkWorker(newWorker);
            
            return { ...prev, workers: newWorkers };
        });
    }, [setState, syncNetworkWorker]);

    return {
        loadingWorkerIds,
        handleRecruitWorker,
        handleHireWorker, 
        confirmHireWorker, 
        cancelInterview, 
        handleInvestigateCandidate,
        handleInvestigateWorker,
        handleGenerateAllResumes,
        handleAssignWorker,
        cancelAssignWorker, // Export
        handleRemoveWorker, 
        handleAssignResident,
        handleEvictResident,
        handleFireWorker,
        handleRenameWorker,
        handleManualFeed,
        handlePraiseWorker,
        handleEquipItem,
        handleUnequipItem,
        handleTrainWorker,
        handleAllocateAttribute,
        handleSaveInterviewScript
    };
}
