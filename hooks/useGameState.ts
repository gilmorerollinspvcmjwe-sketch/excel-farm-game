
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
    TransitionStage,
    ItemType,
    WeatherType,
    SeasonType
} from '../types';
import * as KitchenSystem from '../systems/kitchenSystem'; 
import * as QuestSystem from '../systems/questSystem';
import * as OperationSystem from '../systems/operationSystem';
import * as SaveService from '../services/saveService';
import * as NetworkSystem from '../systems/networkSystem';
import * as EnvironmentSystem from '../systems/environmentSystem'; // Ensure this is imported for constants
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
import { useMoyuManager } from './useMoyuManager';
import { addToInventory } from '../systems/actions/utils'; // Import utils
import { processRecruitment } from '../systems/visitor/recruitmentSystem';
import { RecruitCandidate } from '../type/visitor';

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

    // 4. Social System (Moyu Circle)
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
        handleRecruitWorker, handleHireWorker, handleAssignWorker, cancelAssignWorker, handleFireWorker, 
        handleRenameWorker, handleManualFeed, handlePraiseWorker,
        handleEquipItem, handleUnequipItem, handleTrainWorker,
        handleAssignResident, handleEvictResident, handleAllocateAttribute,
        handleInvestigateCandidate, 
        handleInvestigateWorker,
        handleGenerateAllResumes, 
        loadingWorkerIds,
        confirmHireWorker, 
        cancelInterview,
        handleRemoveWorker
    } = useWorkerManager(state, setState, addLog, syncNetworkWorker, syncNetworkCell);

    const { handleDemolish, handleRelocateStart, handleUpgrade, handleAssist, handleAddFuel, handlePaveRoad } = useBuildingManager(state, setState, addLog, syncNetworkCell, syncNetworkWorker);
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

    // Handle Recruit Visitor
    const handleRecruitVisitor = useCallback((candidate: RecruitCandidate) => {
        const result = processRecruitment(state, candidate.visitorId);
        if (result.success && result.worker) {
            setState(prev => ({
                ...prev,
                resources: {
                    ...prev.resources,
                    gold: prev.resources.gold - result.cost
                },
                workers: [...prev.workers, result.worker],
                visitors: prev.visitors.filter(v => v.id !== candidate.visitorId),
                recruitCandidates: prev.recruitCandidates.filter(
                    c => c.visitorId !== candidate.visitorId
                ),
                // 更新统计
                currentSeasonStats: {
                    ...prev.currentSeasonStats,
                    workersHired: (prev.currentSeasonStats?.workersHired || 0) + 1
                }
            }));
            addLog(`成功招募 ${result.worker.name}！花费 ${result.cost} 金币`, { severity: 'success' });
        } else {
            addLog(`招募失败: ${result.message}`, { severity: 'warning' });
        }
    }, [state, setState, addLog]);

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

    const handleCancelCraft = useCallback((cellId: string) => {
        setState(prev => {
            let cellX = -1, cellY = -1;
            let cell = null;
            // Find cell
            for(let r=0; r<prev.grid.length; r++) {
                for(let c=0; c<prev.grid[0].length; c++) {
                    if (prev.grid[r][c].id === cellId) {
                        cell = prev.grid[r][c];
                        cellX = c; cellY = r;
                        break;
                    }
                }
                if (cell) break;
            }

            if (!cell || !cell.processingData || !cell.processingData.isWorking) {
                return prev;
            }

            const recipeId = cell.processingData.recipeId;
            const recipe = RECIPES[recipeId];
            let newRes = { ...prev.resources };
            let refundMsg = "";

            if (recipe) {
                // Refund ingredients
                for (const input of recipe.inputs) {
                    const currentCount = newRes.inventory[input.item] || 0;
                    const newInventory = { ...newRes.inventory };
                    newInventory[input.item] = currentCount + input.count;
                    // Force add (ignoring minimal overfill potential for refund UX)
                    newRes = { 
                        ...newRes, 
                        inventory: newInventory, 
                        storageUsed: newRes.storageUsed + input.count 
                    };
                }
                refundMsg = `已取消制作: ${recipe.name}，材料已返还。`;
            } else if (recipeId === 'SLAUGHTER') {
                 refundMsg = `已停止宰杀。`;
            } else {
                refundMsg = `已取消当前任务。`;
            }

            const newGrid = prev.grid.map(row => row.map(c => ({...c})));
            newGrid[cellY][cellX] = {
                ...cell,
                processingData: undefined
            };
            
            if (prev.network.isConnected && prev.network.roomId) {
                NetworkSystem.syncCell(prev.network.roomId, newGrid[cellY][cellX]);
            }

            addLog(refundMsg, { severity: 'normal' });

            return {
                ...prev,
                grid: newGrid,
                resources: newRes
            };
        });
    }, [setState, addLog]);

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

    // --- CHEAT FUNCTIONS ---

    const handleDevCheat = useCallback(() => {
        setState(prev => ({
            ...prev,
            cheatMode: { ...prev.cheatMode, enabled: true }
        }));
        addLog("SYSTEM: 开发者权限已激活。按 'U' 打开控制台。", { severity: 'success', isSticky: true });
    }, [setState, addLog]);

    const toggleCheatMenu = useCallback(() => {
        setState(prev => ({
            ...prev,
            cheatMode: { ...prev.cheatMode, uiOpen: !prev.cheatMode.uiOpen }
        }));
    }, [setState]);

    const toggleInfiniteStamina = useCallback(() => {
        setState(prev => ({
            ...prev,
            cheatMode: { ...prev.cheatMode, infiniteStamina: !prev.cheatMode.infiniteStamina }
        }));
        addLog(state.cheatMode.infiniteStamina ? "无限体力已关闭。" : "无限体力已开启。", { type: 'system' });
    }, [state.cheatMode.infiniteStamina, setState, addLog]);

    const handleCheatAddResource = useCallback((type: 'GOLD' | 'WOOD' | 'POP', amount: number) => {
        setState(prev => {
            const newRes = { ...prev.resources };
            if (type === 'GOLD') newRes.gold += amount;
            if (type === 'WOOD') newRes.wood += amount;
            if (type === 'POP') newRes.maxPopulation += amount;
            return { ...prev, resources: newRes };
        });
    }, [setState]);

    const handleCheatAddItem = useCallback((itemId: string, amount: number) => {
        setState(prev => {
            const res = addToInventory(prev.resources, itemId as ItemType, amount);
            // Force add even if full? For now standard add, but increase capacity if needed or ignore check?
            // Let's rely on standard logic but maybe increase capacity if cheat mode is on? 
            // Nah, just standard add.
            return { ...prev, resources: res.newResources };
        });
        addLog(`ADMIN: 添加了 ${itemId} x${amount}`, { type: 'system' });
    }, [setState, addLog]);

    const handleRevealMap = useCallback(() => {
        setState(prev => {
             const newGrid = prev.grid.map(row => row.map(c => ({...c, visibility: VisibilityState.VISIBLE})));
             return { ...prev, grid: newGrid };
        });
        addLog("ADMIN: 地图全开。", { type: 'system' });
    }, [setState, addLog]);

    const handleCheatUnlockAllTech = useCallback(() => {
        setState(prev => ({
            ...prev,
            unlockedTechs: Object.keys(TECHS),
            unlockedMechanics: [...(prev.unlockedMechanics || []), 'POLICY_SYSTEM'],
            cultureState: prev.cultureState ? {
                ...prev.cultureState,
                current: prev.cultureState.current + 1000,
                totalEarned: prev.cultureState.totalEarned + 1000
            } : { current: 1000, dailyIncome: 10, totalEarned: 1000, totalSpent: 0 },
            researchPoints: prev.researchPoints ? {
                ...prev.researchPoints,
                current: prev.researchPoints.current + 1000,
                totalEarned: prev.researchPoints.totalEarned + 1000
            } : { current: 1000, dailyIncome: 10, totalEarned: 1000, totalSpent: 0 }
        }));
        addLog("ADMIN: 已解锁所有科技和文化系统，赠送1000研究点和文化值。", { type: 'system', severity: 'success' });
    }, [setState, addLog]);

    const handleCheatSetDay = useCallback((newDay: number) => {
        setState(prev => {
            // Recalculate season based on new day (Sync with environmentSystem logic)
            const seasonIndex = Math.floor((newDay - 1) / EnvironmentSystem.SEASON_DURATION) % 4;
            const seasonDay = ((newDay - 1) % EnvironmentSystem.SEASON_DURATION) + 1;
            
            const seasons = [SeasonType.SPRING, SeasonType.SUMMER, SeasonType.AUTUMN, SeasonType.WINTER];
            const newSeason = seasons[seasonIndex];

            return {
                ...prev,
                day: newDay,
                environment: {
                    ...prev.environment,
                    currentSeason: newSeason,
                    seasonDay: seasonDay
                }
            };
        });
        addLog(`ADMIN: 时间跳跃至第 ${newDay} 天`, { type: 'system' });
    }, [setState, addLog]);

    const handleCheatSetWeather = useCallback((w: WeatherType) => {
        setState(prev => ({
            ...prev,
            environment: { 
                ...prev.environment, 
                currentWeather: w,
                weatherTempModifier: EnvironmentSystem.getRandomTempModifier(w) // Force new temp for new weather
            }
        }));
        addLog(`ADMIN: 天气强制更改为 ${w}`, { type: 'system' });
    }, [setState, addLog]);

    // Handle Craft (Operation Mode)
    const handleCraft = useCallback((recipeId: string) => {
        setState(prev => {
            const selectedPos = prev.selectedCells[prev.selectedCells.length - 1];
            if (!selectedPos) {
                addLog("请先选择一个工坊。", { severity: 'warning' });
                return prev;
            }
            
            const cell = prev.grid[selectedPos.y][selectedPos.x];
            // SUPPORT FOR ALL CRAFTING BUILDINGS
            const validBuildings = [
                CellType.KITCHEN, 
                CellType.SMITHY, 
                CellType.WORKSHOP, 
                CellType.TAILOR, 
                CellType.MILL, 
                CellType.BREWERY,
                CellType.LUMBER_YARD
            ];

            if (!validBuildings.includes(cell.type as any)) {
                addLog("选中的设施不支持制作。", { severity: 'warning' });
                return prev;
            }

            if (cell.processingData?.isWorking) {
                addLog("该设施正在忙碌中。", { severity: 'warning' });
                return prev;
            }

            const recipe = RECIPES[recipeId];
            if (!recipe) {
                addLog("配方数据丢失或未定义。", { severity: 'warning' });
                return prev;
            }

            const check = KitchenSystem.canCraftRecipe(recipeId, prev.resources);
            if (!check.allowed) {
                addLog(`无法制作: ${check.missing.join(', ')}`, { severity: 'warning' });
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
        cancelAssignWorker, 
        handleRemoveWorker, 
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
        handleAddFuel, // Export added
        handlePaveRoad, // Export added
        handleCancelCraft, 
        setAIProvider, handleCreateRoom, handleJoinRoom, handleLeaveRoom, 
        handleHoverCell, fetchRooms, publicRooms, lastSession,
        handlePlaceOrder, handleFillOrder, handleCancelOrder, handleClaimEarnings,
        handleManualSave, handleCloseReport, handleCraft, handleClaimQuest,
        handleRecruitVisitor,
        setOverlayMode: (mode: MapOverlay) => setState(prev => ({ ...prev, overlayMode: mode })),
        addLog,
        setState,
        transitionStage,
        handleCopy, 
        handlePaste,
        // Cheat Exports
        toggleCheatMenu,
        toggleInfiniteStamina,
        handleCheatAddItem,
        handleCheatAddResource,
        handleRevealMap,
        handleCheatUnlockAllTech,
        handleCheatSetDay,
        handleCheatSetWeather
    };
}
