
import { useState, useRef, useEffect } from 'react';
import { GameState, EnvironmentState, LogEntry, CellType, ItemType, TransitionStage, SoilState, SeasonalStats } from '../types';
import * as FarmingSystem from '../systems/farmingSystem';
import * as EnvironmentSystem from '../systems/environmentSystem';
import * as NetworkSystem from '../systems/networkSystem';
import * as WorkerSystem from '../systems/workerSystem';
import * as QuestSystem from '../systems/questSystem';
import * as SaveService from '../services/saveService';
import * as MoyuSystem from '../systems/moyuSystem';
import * as LogisticsSystem from '../systems/logisticsSystem'; // Import Logistics
import { processDailyExpeditions } from '../systems/rpg/expeditionSystem';
import { generateNewspaperContent } from '../services/geminiService';
import { evaluateWorkerTriggers, processSocialNetwork } from '../systems/narrativeSystem';
import { createEffect } from '../systems/actions/utils';
import { generateMerchant } from '../systems/merchantSystem';
import { processVisitorDailyCycle } from '../systems/visitor';
import { processDailyResearch } from '../systems/researchSystem';
import { addDailyCulturePoints } from '../systems/cultureSystem';

export function useGameLoop(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, options?: any) => void
) {
    const [transitionStage, setTransitionStage] = useState<TransitionStage>('IDLE');
    const prevTurnNumberRef = useRef<number>(1);
    
    // State Ref to access latest state inside async simulation without stale closures
    const stateRef = useRef(state);
    useEffect(() => { stateRef.current = state; }, [state]);

    // --- CORE SIMULATION ---
    const runSimulation = async (environmentState: EnvironmentState) => {
        // Use state from Ref to ensure we build upon the most recent version when simulation starts
        const prev = stateRef.current;
        const currentDay = prev.day;
        const nextDay = currentDay + 1;
        const hasAuthority = prev.network.isConnected ? prev.network.isHost : true;
        
        // 0. Calculate Logistics Network (Before Farming)
        // This ensures the efficiency values are up-to-date for the production tick.
        const stateWithLogistics = LogisticsSystem.calculateLogistics(prev);
        
        // 1. Process Farming & Base Logic (Synchronous Calculation)
        // Pass the grid with logistics efficiency data and tech bonuses
        const { newGrid, newResources, structuredLogs, updatedWorkers, effects, statsUpdate } = FarmingSystem.processDayCycle(
            stateWithLogistics.grid, prev.resources, environmentState, prev.zones, prev.workers, prev.playerId, hasAuthority, prev.techBonuses
        );
        
        let currentRes = { ...newResources };

        // 2. Social Network Emergence (Relationships)
        const socialResult = processSocialNetwork({ ...prev, grid: newGrid }, updatedWorkers);
        const workersWithSocials = socialResult.updatedWorkers;
        const socialLogs = socialResult.logs;

        // 3. Narrative Processing (Triggers)
        let narrativeLogs: LogEntry[] = [];
        
        socialLogs.forEach(msg => {
             narrativeLogs.push({
                 id: `social-${Date.now()}-${Math.random()}`,
                 timestamp: `第 ${nextDay} 天`,
                 message: msg,
                 type: 'event',
                 severity: 'normal'
             });
        });

        const workersAfterNarrative = workersWithSocials.map(w => {
            const intermediateState = { ...prev, grid: newGrid, resources: currentRes, day: nextDay };
            const { updatedWorker, triggeredEvents } = evaluateWorkerTriggers(intermediateState, w);
            
            triggeredEvents.forEach(evt => {
                if (evt.outcome.showBubble) {
                     effects.push(createEffect(updatedWorker.assignedCellId || 'camp', evt.outcome.showBubble, 'CHAT'));
                }
                if (evt.triggerName) {
                     narrativeLogs.push({
                         id: `narrative-${Date.now()}-${Math.random()}`,
                         timestamp: `第 ${nextDay} 天`,
                         message: `${updatedWorker.name} 触发了剧情: ${evt.triggerName}`,
                         type: 'event',
                         workerId: updatedWorker.id,
                         severity: 'success'
                     });
                }
                if (evt.outcome.modifyStat) {
                    const { key, value } = evt.outcome.modifyStat;
                    if (key === 'mood') updatedWorker.mood = Math.min(100, Math.max(0, updatedWorker.mood + value));
                    if (key === 'health') updatedWorker.health = Math.min(updatedWorker.maxHealth, Math.max(0, updatedWorker.health + value));
                }
                if (evt.outcome.rewardGold) {
                    currentRes.gold += evt.outcome.rewardGold;
                    narrativeLogs.push({
                         id: `reward-${Date.now()}-${Math.random()}`,
                         timestamp: `第 ${nextDay} 天`,
                         message: `${updatedWorker.name} 达成目标，获得奖励 $${evt.outcome.rewardGold}！`,
                         type: 'system',
                         severity: 'success'
                     });
                }
            });
            
            return updatedWorker;
        });

        // 4. Construct Next State Object (Draft)
        let nextState: GameState = {
            ...prev,
            grid: newGrid,
            resources: { ...currentRes, stamina: currentRes.maxStamina }, // Reset Stamina
            workers: workersAfterNarrative,
            environment: environmentState,
            activeEffects: [...prev.activeEffects, ...effects],
            logs: prev.logs, 
            currentSeasonStats: prev.currentSeasonStats, 
            day: nextDay, // Advance Day
            tavernManualRefreshCount: prev.tavernManualRefreshCount // Keep by default
        };

        // 5. Process RPG Expeditions
        nextState = processDailyExpeditions(nextState);

        // 6. Network Sync (Host Only)
        if (prev.network.isConnected && prev.network.isHost && prev.network.roomId) {
            nextState.workers.forEach(w => NetworkSystem.syncWorker(prev.network.roomId!, w, prev.playerId));
        }

        // 7. --- SOCIAL GENERATION (Moyu Circle) ---
        // We perform this ASYNC generation while the user sees "COMPUTING"
        try {
            const socialUpdates = await MoyuSystem.processDailySocial(nextState, prev.aiProvider);
            nextState.social = socialUpdates;
            if (socialUpdates.posts.length > nextState.social.posts.length) {
                 // Add a subtle log if posts were generated
            }
        } catch (e) {
            console.error("Social gen failed", e);
        }

        // 8. Logs Assembly
        const newDayLogs: LogEntry[] = [{
            id: `header-${currentDay}-${Date.now()}`,
            timestamp: `第 ${nextDay} 天`,
            message: `=== 第 ${nextDay} 天 (${EnvironmentSystem.getWeatherName(environmentState.currentWeather)}) ===`,
            type: 'system'
        }];

        structuredLogs.forEach((log, i) => newDayLogs.push({
            id: `struct-${currentDay}-${i}`,
            timestamp: `第 ${nextDay} 天`,
            message: log.message,
            type: 'system',
            severity: log.severity,
            workerId: log.workerId,
            cellId: log.cellId
        }));
        
        newDayLogs.push(...narrativeLogs);
        
        // 9. Tavern Refresh
        let newCandidates = prev.candidates;
        let newLastRefreshDay = prev.lastTavernRefreshDay;
        const hasTavern = newGrid?.flat().some(c => c.type === CellType.TAVERN);

        if (hasTavern && (nextDay - newLastRefreshDay >= 7 || newLastRefreshDay === 0)) {
            const tavern = newGrid.flat().find(c => c.type === CellType.TAVERN);
            const level = tavern?.level || 1;
            newCandidates = WorkerSystem.generateCandidates(3, nextDay, level);
            newLastRefreshDay = nextDay;
            // NEW: Reset manual refresh count when auto refresh triggers
            nextState.tavernManualRefreshCount = 0; 
            newDayLogs.push({
                id: `tavern-refresh-${nextDay}`,
                timestamp: `第 ${nextDay} 天`,
                message: "🍻 酒馆里来了一批新的求职者，刷新价格已重置！",
                type: 'system',
                severity: 'success'
            });
        }

        // 10. MERCHANT LIFECYCLE (NEW)
        let currentMerchant = nextState.merchant;
        
        // Departure
        if (currentMerchant) {
            if (nextDay >= currentMerchant.departDay) {
                newDayLogs.push({
                    id: `merchant-depart-${nextDay}`,
                    timestamp: `第 ${nextDay} 天`,
                    message: `商人 ${currentMerchant.name} 离开了农场。`,
                    type: 'system',
                    severity: 'normal'
                });
                currentMerchant = null;
            }
        }

        // Arrival (if empty) - 30% chance per day if no merchant
        if (!currentMerchant) {
            if (Math.random() < 0.3) {
                 currentMerchant = generateMerchant(nextState.environment.currentSeason, nextDay);
                 newDayLogs.push({
                    id: `merchant-arrive-${nextDay}`,
                    timestamp: `第 ${nextDay} 天`,
                    message: `新的商人 ${currentMerchant.name} (${currentMerchant.type}) 到达了集市！`,
                    type: 'system',
                    severity: 'success'
                });
            }
        }
        nextState.merchant = currentMerchant;

        // 11. VISITOR SYSTEM DAILY CYCLE
        nextState = processVisitorDailyCycle(nextState);

        // 11.5. RESEARCH SYSTEM DAILY PROCESSING
        nextState = processDailyResearch(nextState);

        // 11.6. CULTURE SYSTEM DAILY PROCESSING
        nextState = addDailyCulturePoints(nextState);

        // 12. Seasonal Report & Stats
        const isNewSeason = environmentState.currentSeason !== prev.environment.currentSeason;
        let showReport = prev.showReport;
        let seasonalStartGold = prev.seasonalStartGold;
        let reportData = prev.reportData;
        let currentStats = { ...nextState.currentSeasonStats };
        let statsHistory = [...prev.statsHistory];

        if (statsUpdate) {
            Object.entries(statsUpdate).forEach(([key, val]) => {
                if (key === 'itemProduction') {
                    const incoming = val as Record<string, number>;
                    const current = currentStats.itemProduction || {};
                    Object.entries(incoming).forEach(([itemId, count]) => {
                        current[itemId] = (current[itemId] || 0) + count;
                    });
                    currentStats.itemProduction = current;
                } else {
                    // @ts-ignore
                    currentStats[key as keyof SeasonalStats] = (currentStats[key as keyof SeasonalStats] || 0) + (val as number);
                }
            });
        }

        if (isNewSeason) {
            const seasonProfit = nextState.resources.gold - prev.seasonalStartGold;
            showReport = true;
            statsHistory.push({ ...currentStats });
            const finishedSeasonStats = { ...currentStats };
            
            currentStats = {
                season: environmentState.currentSeason as unknown as number,
                buildingsConstructed: 0,
                buildingsDemolished: 0,
                landExpanded: 0,
                workersHired: 0,
                workersFired: 0,
                agricultureYield: 0, husbandryYield: 0, fishingYield: 0, miningYield: 0,
                tier1Crops: 0, tier2Crops: 0, tier3Crops: 0,
                tradeRevenue: 0, tradeExpense: 0, itemProduction: {}
            };
            seasonalStartGold = nextState.resources.gold;

            generateNewspaperContent(
                prev.environment.currentSeason, 
                prev.day, 
                seasonProfit, 
                finishedSeasonStats, 
                prev.aiProvider,
                workersAfterNarrative
            ).then(report => {
                setState(s => ({ 
                    ...s, 
                    reportData: { ...report, stats: finishedSeasonStats } 
                }));
            });
        }

        // 12. Final Assembly
        const flatGrid = newGrid?.flat() || [];
        const hasBase = flatGrid.some(c => c.type === CellType.CAMP && c.ownerId === prev.playerId);
        const ownedLand = flatGrid.filter(c => c.ownerId === prev.playerId).length;
        const tilledLand = flatGrid.filter(c => c.ownerId === prev.playerId && c.type === CellType.FARM && c.soilState === SoilState.TILLED).length;
        const hasWater = newResources.inventory[ItemType.WATER] || 0;

        nextState = {
            ...nextState,
            candidates: newCandidates,
            lastTavernRefreshDay: newLastRefreshDay,
            logs: [...newDayLogs, ...prev.logs].slice(0, 100),
            resourceHistory: [...prev.resourceHistory, { tick: currentDay, gold: newResources.gold, wood: newResources.wood, pop: nextState.workers.length }].slice(-50),
            hasBase: hasBase,
            showReport: showReport,
            seasonalStartGold: seasonalStartGold,
            reportData: reportData,
            currentSeasonStats: currentStats,
            statsHistory: statsHistory
        };

        nextState = QuestSystem.checkQuestProgress(nextState, { type: 'HAVE', targetId: 'LAND_COUNT', amount: ownedLand });
        nextState = QuestSystem.checkQuestProgress(nextState, { type: 'HAVE', targetId: 'WATER', amount: hasWater });
        nextState = QuestSystem.checkQuestProgress(nextState, { type: 'HAVE_TILLED_SOIL' as any, targetId: 'FARM', amount: tilledLand });

        // 13. Auto Save
        if (!prev.network.isConnected && prev.userEmail && prev.playerId) {
            SaveService.saveGameToCloud(prev.playerId, nextState).then(res => {
                if (!res.success) console.error("Auto-save failed", res.error);
            });
        }

        setState(nextState);
    };

    // --- DAY TRANSITION UI SEQUENCER ---
    const triggerDayTransition = async (currentEnv: EnvironmentState) => {
        setTransitionStage('TEARING');
        await new Promise(r => setTimeout(r, 600)); 

        setTransitionStage('COMPUTING');
        
        // Await the entire simulation (now including async AI calls)
        // We add a small delay to ensure UI renders 'COMPUTING' before heavy JS task freezes it briefly (if any)
        await new Promise<void>(resolve => setTimeout(resolve, 100));
        await runSimulation(currentEnv);

        setTransitionStage('FINISHING');
        await new Promise(r => setTimeout(r, 800)); 

        setTransitionStage('IDLE');
    };

    // --- NEXT DAY HANDLER (Manual) ---
    const handleNextDay = () => {
        if (!state.network.isConnected) {
            // Local Mode
            const { newState: newEnvState, logs: envLogs } = EnvironmentSystem.updateEnvironment(state.environment);
            envLogs.forEach(l => addLog(l));
            triggerDayTransition(newEnvState);
            return;
        }
        
        // Network Mode: Vote
        const roomId = state.network.roomId;
        const currentTs = state.network.turnState;
        if (roomId && currentTs) {
            if (currentTs.votes.includes(state.playerId)) return;
            const newVotes = [...currentTs.votes, state.playerId];
            setState(prev => ({ ...prev, network: { ...prev.network, turnState: { ...currentTs, votes: newVotes } } }));
            NetworkSystem.updateTurnState(roomId, { ...currentTs, votes: newVotes });
            addLog("已投下一天，等待其他人...", { type: 'system' });
        }
    };

    // --- EFFECT: NETWORK TURN LISTENER ---
    useEffect(() => {
        if (state.network.isConnected && state.network.turnState) {
            const currentTurn = state.network.turnState.turnNumber;
            if (currentTurn > prevTurnNumberRef.current) {
                prevTurnNumberRef.current = currentTurn;
                triggerDayTransition(state.environment); 
            }
        }
    }, [state.network.turnState?.turnNumber, state.network.isConnected]);

    return {
        handleNextDay,
        transitionStage
    };
}
