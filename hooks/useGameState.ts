
import { useCallback, useEffect, useRef, useState } from 'react';
import { 
    CellType, 
    LogEntry,
    ToolType,
    VisibilityState,
    GamePhase,
    GameState,
    WorkerData,
    EffectEvent,
    MapOverlay,
    SoilState,
    TransitionStage
} from '../types';
import * as KitchenSystem from '../systems/kitchenSystem'; 
import * as QuestSystem from '../systems/questSystem';
import * as OperationSystem from '../systems/operationSystem';
import * as SaveService from '../services/saveService';
import * as NetworkSystem from '../systems/networkSystem';
import { TECHS } from '../data/gameData';
import { RECIPES } from '../data/recipes'; 

import { useGameInit } from './useGameInit';
import { useGridInteraction } from './useGridInteraction';
import { useEconomy } from './useEconomy';
import { useMultiplayer } from './useMultiplayer'; 
import { useZoneManager } from './useZoneManager';
import { usePlayerTools } from './usePlayerTools';
import { useWorkerManager } from './useWorkerManager';
import { useBuildingManager } from './useBuildingManager';
import { useExpeditionManager } from './useExpeditionManager';
import { useClipboard } from './useClipboard';

// New Sub-hooks
import { useAIEvents } from './useAIEvents';
import { useNetworkSync } from './useNetworkSync';
import { useGameLoop } from './useGameLoop';
import { useMoyuManager } from './useMoyuManager'; // NEW IMPORT

export function useGameState() {
    const { state, setState, initializeGame, startTutorial, hydrateGame, setGamePhase, setAIProvider } = useGameInit();
    
    // Logging Utility
    const addLog = useCallback((message: string, options: Partial<LogEntry> = {}) => {
        const type = options.type || 'system';
        setState(prev => {
            const newLog: LogEntry = {
                id: Date.now().toString() + Math.random().toString().slice(2, 6),
                timestamp: `第 ${prev.day} 天`,
                message,
                type,
                severity: options.severity || 'normal',
                cellId: options.cellId,
                workerId: options.workerId,
                isSticky: options.isSticky
            };
            return {
                ...prev,
                logs: [newLog, ...prev.logs].slice(0, 100)
            };
        });
    }, [setState]);

    // --- SUB-HOOKS COMPOSITION ---

    // 1. Network Synchronization & Presence
    const { syncNetworkCell, syncNetworkWorker } = useNetworkSync(state, setState, addLog, initializeGame);

    // 2. Main Game Loop (Simulation, Time, Reports)
    const { handleNextDay, transitionStage } = useGameLoop(state, setState, addLog);

    // 3. AI Atmospheric Events
    useAIEvents(state, setState);

    // 4. Social System (Moyu Circle) - NEW
    const { handleLikePost, handleReadPosts, handlePostComment, handleToggleFollow, handlePlayerPost, handleVote, handleJoinGroupBuy, handleReplyComment, handleLikeComment } = useMoyuManager(state, setState, addLog);

    // 5. Multiplayer Actions (Join/Create)
    const { handleCreateRoom, handleJoinRoom, handleHoverCell, handleLeaveRoom, fetchRooms, publicRooms, lastSession } = useMultiplayer(
        state,
        setState,
        addLog,
        initializeGame
    );

    // 6. Specific Managers
    const { handleCreateZone, handleUpdateZonePolicy, handleMergeBuildings, handleSplit } = useZoneManager(state, setState, addLog, syncNetworkCell);
    const { handleBuild, handlePlant, handleHarvest, selectTool, selectSeed, handleSetHotbarSlot } = usePlayerTools(setState, addLog);
    
    const { 
        handleRecruitWorker, handleHireWorker, handleAssignWorker, handleFireWorker, 
        handleRenameWorker, handleManualFeed, handlePraiseWorker,
        handleEquipItem, handleUnequipItem, handleTrainWorker,
        handleAssignResident, handleEvictResident, handleAllocateAttribute,
        handleInvestigateCandidate, 
        handleInvestigateWorker,
        handleGenerateAllResumes, 
        loadingWorkerIds,
        confirmHireWorker, 
        cancelInterview 
    } = useWorkerManager(state, setState, addLog, syncNetworkWorker, syncNetworkCell);

    const { handleDemolish, handleRelocateStart, handleUpgrade, handleAssist } = useBuildingManager(state, setState, addLog, syncNetworkCell, syncNetworkWorker);
    const { handleDispatch, handleClaimReward } = useExpeditionManager(state, setState, addLog, syncNetworkWorker);
    const { handleCopy, handlePaste } = useClipboard(state, setState, (msg, type) => addLog(msg, { type }));

    // --- OTHER UI & INTERACTIONS ---

    const handleManualSave = async () => {
        if (state.network.isConnected) return; 
        if (state.userEmail) {
            const res = await SaveService.saveGameToCloud(state.playerId, state);
            if (res.success) {
                addLog("已手动保存至云端。", { type: 'system', severity: 'success' });
            } else {
                addLog(`保存失败: ${res.error}`, { severity: 'critical' });
            }
        } else {
            SaveService.exportSaveToFile(state);
            addLog("已导出存档文件 (.json)。", { type: 'system', severity: 'success' });
        }
    };

    const handleCloseReport = () => {
        setState(prev => ({
            ...prev,
            showReport: false,
            seasonalStartGold: prev.resources.gold 
        }));
    };

    const handleClaimQuest = (questUid: string) => {
        const res = QuestSystem.claimQuestReward(state, questUid);
        if (res.success) {
            setState(res.newState);
            addLog(`任务奖励领取成功：${res.rewards.join(', ')}`, { severity: 'success' });
        } else {
            addLog("领取失败。", { severity: 'warning' });
        }
    };

    const handleRenameAnimal = useCallback((cellId: string, name: string) => {
        setState(prev => {
            const newGrid = prev.grid.map(row => row.map(c => {
                if (c.id === cellId && c.animalState) {
                    return { ...c, animalState: { ...c.animalState, name } };
                }
                return c;
            }));
            const cell = newGrid.flat().find(c => c.id === cellId);
            if (cell) syncNetworkCell(cell);
            return { ...prev, grid: newGrid };
        });
    }, [setState, syncNetworkCell]);

    const onActionSuccess = useCallback((update: GameState | ((prev: GameState) => GameState)) => {
        setState(prev => {
            let next = typeof update === 'function' ? update(prev) : update;
            
            if (next.activeEffects.length > prev.activeEffects.length && next.network.isConnected && next.network.roomId) {
                const newEffects = next.activeEffects.slice(prev.activeEffects.length);
                newEffects.forEach(eff => {
                    NetworkSystem.broadcastEffect(next.network.roomId!, eff);
                });
            }

            if (!next || !next.grid) return next;
            const flatGrid = next.grid.flat();
            const hasBase = flatGrid.some(c => 
                (c.type === CellType.CAMP && c.ownerId === next.playerId) ||
                (c.type === CellType.CONSTRUCTION && c.constructionData?.targetBuildingType === CellType.CAMP && c.ownerId === next.playerId)
            );
            
            if (hasBase !== next.hasBase) {
                next = { ...next, hasBase };
            }
            
            const ownedLand = flatGrid.filter(c => c.ownerId === next.playerId).length;
            next = QuestSystem.checkQuestProgress(next, { type: 'HAVE', targetId: 'LAND_COUNT', amount: ownedLand });

            const tilledLand = flatGrid.filter(c => c.ownerId === next.playerId && c.type === CellType.FARM && c.soilState === SoilState.TILLED).length;
            next = QuestSystem.checkQuestProgress(next, { type: 'HAVE_TILLED_SOIL' as any, targetId: 'FARM', amount: tilledLand });

            return next;
        });
    }, [setState]);

    const handleDevCheat = useCallback(() => {
        setState(prev => {
            const allTechIds = Object.keys(TECHS);
            const newGrid = prev.grid.map(row => row.map(c => ({...c, visibility: VisibilityState.VISIBLE})));
            return {
                ...prev,
                grid: newGrid,
                resources: {
                    ...prev.resources,
                    gold: 99999, 
                    wood: prev.resources.wood + 5000,
                    stamina: prev.resources.maxStamina
                },
                unlockedTechs: Array.from(new Set([...prev.unlockedTechs, ...allTechIds])),
            };
        });
        addLog("DEBUG: 已启用开发者权限。", { severity: 'success', isSticky: true });
    }, [setState, addLog]);

    // Handle Craft (Operation Mode)
    const handleCraft = useCallback((recipeId: string) => {
        setState(prev => {
            const selectedPos = prev.selectedCells[prev.selectedCells.length - 1];
            if (!selectedPos) {
                addLog("请先选择一个工坊 (食堂或铁匠铺)。", { severity: 'warning' });
                return prev;
            }
            
            const cell = prev.grid[selectedPos.y][selectedPos.x];
            if (cell.type !== CellType.KITCHEN && cell.type !== CellType.SMITHY) {
                addLog("选中的设施不支持制作。", { severity: 'warning' });
                return prev;
            }

            if (cell.processingData?.isWorking) {
                addLog("该工坊正在忙碌中。", { severity: 'warning' });
                return prev;
            }

            const recipe = RECIPES[recipeId];
            if (!recipe) return prev;

            const check = KitchenSystem.canCraftRecipe(recipeId, prev.resources);
            if (!check.allowed) {
                addLog(`材料不足: ${check.missing.join(', ')}`, { severity: 'warning' });
                return prev;
            }

            let newRes = { ...prev.resources };
            
            recipe.inputs.forEach(input => {
                const currentCount = newRes.inventory[input.item] || 0;
                const newInventory = { ...newRes.inventory };
                newInventory[input.item] = currentCount - input.count;
                if (newInventory[input.item] === 0) delete newInventory[input.item];
                
                newRes = {
                    ...newRes,
                    inventory: newInventory,
                    storageUsed: newRes.storageUsed - input.count
                };
            });

            // Start Operation
            const duration = recipe.craftTime && recipe.craftTime > 0 ? recipe.craftTime : 20; 
            const newGrid = prev.grid.map(row => row.map(c => ({...c})));
            
            const newCell = OperationSystem.startOperation(
                cell, 
                'CRAFT', 
                recipeId, 
                duration,
                { outputItem: recipe.outputItemId } 
            );
            
            newGrid[selectedPos.y][selectedPos.x] = newCell;
            
            if (prev.network.isConnected && prev.network.roomId) {
                NetworkSystem.syncCell(prev.network.roomId, newCell);
            }

            addLog(`开始制作: ${recipe.name}`, { severity: 'success' });
            
            return {
                ...prev,
                grid: newGrid,
                resources: newRes
            };
        });
    }, [setState, addLog]);

    const { handleCellClick, handleSpawnSelect, handleExplore, handleBoxSelect } = useGridInteraction(
        state, 
        (update) => {
            onActionSuccess(update);
        },
        (msg, type) => addLog(msg, {type: type as any}), 
        syncNetworkCell
    );
    
    const { 
        handleBuyItem, handleSellItem, handleBuyLand, handleBatchBuyLand, handleUnlockTech, 
        handleToggleFoodPolicy, handlePlaceOrder, handleFillOrder, handleCancelOrder, handleClaimEarnings
    } = useEconomy(
        state, (update) => onActionSuccess(update), 
        (msg, typeOrOptions) => {
            if (typeof typeOrOptions === 'string') {
                addLog(msg, { type: typeOrOptions as any });
            } else {
                addLog(msg, typeOrOptions);
            }
        }, 
        syncNetworkCell
    );

    // --- CLEANUP EFFECTS (BUBBLE TIMEOUT) ---
    useEffect(() => {
        const timer = setInterval(() => {
            setState(prev => {
                if (prev.activeEffects.length === 0) return prev;
                const now = Date.now();
                const active = prev.activeEffects.filter(e => now - e.createdAt < 3000);
                if (active.length === prev.activeEffects.length) return prev;
                return { ...prev, activeEffects: active };
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [setState]);

    // --- EXIT PERSISTENCE (HOST) ---
    useEffect(() => {
        const handleBeforeUnload = () => {
            if (state.network.isHost && state.network.roomId) {
                NetworkSystem.uploadEnvironment(state.network.roomId, state.environment);
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [state.network.isHost, state.network.roomId, state.environment]);

    return {
        state, initializeGame, hydrateGame, startTutorial, setGamePhase, handleCellClick, handleBuild, 
        handlePlant,
        handleHarvest,
        handleUnlockTech, handleAssignWorker, handleRecruitWorker, handleNextDay,
        handleSpawnSelect, handleBuyItem, handleSellItem, selectTool, 
        selectSeed,
        handleDevCheat, handleExplore, handleDemolish, handleCreateZone, handleUpdateZonePolicy, handleBuyLand, handleToggleFoodPolicy,
        handleRenameWorker, handleFireWorker, handleManualFeed, handleHireWorker, 
        handlePraiseWorker, handleEquipItem, handleUnequipItem, handleTrainWorker, 
        handleAllocateAttribute,
        handleInvestigateCandidate, 
        handleInvestigateWorker,
        handleGenerateAllResumes, 
        loadingWorkerIds,
        confirmHireWorker, 
        cancelInterview, 
        handleLikePost, 
        handleReadPosts, 
        handlePostComment,
        handleToggleFollow, 
        handlePlayerPost, 
        handleVote, 
        handleJoinGroupBuy, 
        handleReplyComment, 
        handleLikeComment, 
        handleJumpToCell: (id: any) => {
             const element = document.getElementById(`cell-${id}`);
             if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 
        handleMergeBuildings, 
        handleSplit,
        handleSetPreferredSeed: (id: any, s: any) => {
            setState(prev => {
                const newGrid = prev.grid.map(r => r.map(c => c.id === id ? { ...c, preferredSeed: s } : c));
                const cell = newGrid.flat().find(c => c.id === id);
                if (cell) syncNetworkCell(cell);
                return { ...prev, grid: newGrid };
            });
        }, 
        handleSetHotbarSlot, handleBoxSelect, handleBatchBuyLand, handleJumpToCamp: () => {
            const flatGrid = state.grid?.flat() || [];
            const camp = flatGrid.find(c => c.type === CellType.CAMP && c.ownerId === state.playerId);
            if (camp) {
                const element = document.getElementById(`cell-${camp.id}`);
                if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 
        handleRenameAnimal,
        handleAssignResident,
        handleEvictResident,
        handleRelocateStart, 
        handleUpgrade,
        handleAssist, 
        setAIProvider, handleCreateRoom, handleJoinRoom, handleLeaveRoom, 
        handleHoverCell, fetchRooms, publicRooms, lastSession,
        handlePlaceOrder, handleFillOrder, handleCancelOrder, handleClaimEarnings,
        handleManualSave, handleCloseReport, handleCraft, handleClaimQuest,
        setOverlayMode: (mode: MapOverlay) => setState(prev => ({ ...prev, overlayMode: mode })),
        addLog, 
        setState,
        transitionStage,
        handleCopy, 
        handlePaste 
    };
}
