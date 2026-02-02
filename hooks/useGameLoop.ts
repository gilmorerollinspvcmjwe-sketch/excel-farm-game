
import { useState, useRef, useEffect } from 'react';
import { GameState, EnvironmentState, LogEntry, CellType, ItemType, TransitionStage, SoilState, SeasonalStats } from '../types';
import * as FarmingSystem from '../systems/farmingSystem';
import * as EnvironmentSystem from '../systems/environmentSystem';
import * as NetworkSystem from '../systems/networkSystem';
import * as WorkerSystem from '../systems/workerSystem';
import * as QuestSystem from '../systems/questSystem';
import * as SaveService from '../services/saveService';
import { processDailyExpeditions } from '../systems/rpg/expeditionSystem';
import { generateNewspaperContent } from '../services/geminiService';
import { evaluateWorkerTriggers, processSocialNetwork } from '../systems/narrativeSystem';
import { createEffect } from '../systems/actions/utils';

export function useGameLoop(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, options?: any) => void
) {
    const [transitionStage, setTransitionStage] = useState<TransitionStage>('IDLE');
    const prevTurnNumberRef = useRef<number>(1);

    // --- CORE SIMULATION ---
    const runSimulation = (environmentState: EnvironmentState) => {
        setState(prev => {
            const currentDay = prev.day;
            const nextDay = currentDay + 1;
            const hasAuthority = prev.network.isConnected ? prev.network.isHost : true;
            
            // 1. Process Farming & Base Logic
            const { newGrid, newResources, structuredLogs, updatedWorkers, effects, statsUpdate } = FarmingSystem.processDayCycle(
                prev.grid, prev.resources, environmentState, prev.zones, prev.workers, prev.playerId, hasAuthority 
            );
            
            let currentRes = { ...newResources };

            // NEW: Social Network Emergence (Before Triggers)
            // Updated: processSocialNetwork now returns an object with updated workers and logs
            const socialResult = processSocialNetwork({ ...prev, grid: newGrid }, updatedWorkers);
            const workersWithSocials = socialResult.updatedWorkers;
            const socialLogs = socialResult.logs;

            // NEW: Narrative Processing
            let narrativeLogs: LogEntry[] = [];
            
            // Add Social Logs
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
                // Pass intermediate state to evaluator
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
                             type: 'event', // You might want to define 'story' type in types
                             workerId: updatedWorker.id,
                             severity: 'success'
                         });
                    }
                    // Handle stat mods
                    if (evt.outcome.modifyStat) {
                        const { key, value } = evt.outcome.modifyStat;
                        if (key === 'mood') updatedWorker.mood = Math.min(100, Math.max(0, updatedWorker.mood + value));
                        if (key === 'health') updatedWorker.health = Math.min(updatedWorker.maxHealth, Math.max(0, updatedWorker.health + value));
                    }
                    // Handle Gold Reward (Life Goals)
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

            // 2. Process RPG Expeditions
            let nextState: GameState = {
                ...prev,
                grid: newGrid,
                resources: { ...currentRes, stamina: currentRes.maxStamina }, // Reset Stamina
                workers: workersAfterNarrative, // Use narrative processed workers
                environment: environmentState,
                activeEffects: [...prev.activeEffects, ...effects],
                logs: prev.logs, 
                currentSeasonStats: prev.currentSeasonStats, 
            };

            nextState = processDailyExpeditions(nextState);

            // 3. Network Sync (Host Only)
            if (prev.network.isConnected && prev.network.isHost && prev.network.roomId) {
                nextState.workers.forEach(w => NetworkSystem.syncWorker(prev.network.roomId!, w, prev.playerId));
            }

            // 4. Daily Logs Aggregation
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
            
            // Add narrative logs
            newDayLogs.push(...narrativeLogs);
            
            // 5. Tavern Refresh Logic
            let newCandidates = prev.candidates;
            let newLastRefreshDay = prev.lastTavernRefreshDay;
            const hasTavern = newGrid?.flat().some(c => c.type === CellType.TAVERN);

            if (hasTavern && (nextDay - newLastRefreshDay >= 7 || newLastRefreshDay === 0)) {
                // Find tavern level
                const tavern = newGrid.flat().find(c => c.type === CellType.TAVERN);
                const level = tavern?.level || 1;
                newCandidates = WorkerSystem.generateCandidates(3, nextDay, level);
                newLastRefreshDay = nextDay;
                newDayLogs.push({
                    id: `tavern-refresh-${nextDay}`,
                    timestamp: `第 ${nextDay} 天`,
                    message: "🍻 酒馆里来了一批新的求职者，快去看看吧！",
                    type: 'system',
                    severity: 'success'
                });
            }

            // 6. Stats & Seasonal Report Logic
            const isNewSeason = environmentState.currentSeason !== prev.environment.currentSeason;
            let showReport = prev.showReport;
            let seasonalStartGold = prev.seasonalStartGold;
            let reportData = prev.reportData;
            let currentStats = { ...nextState.currentSeasonStats };
            let statsHistory = [...prev.statsHistory];

            // Aggregate daily stats into season stats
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
                        const k = key as keyof SeasonalStats;
                        // @ts-ignore
                        currentStats[k] = (currentStats[k] || 0) + (val as number);
                    }
                });
            }

            if (isNewSeason) {
                const seasonProfit = nextState.resources.gold - prev.seasonalStartGold;
                showReport = true;
                statsHistory.push({ ...currentStats });
                const finishedSeasonStats = { ...currentStats };
                
                // Reset Current Season Stats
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

                // Async Report Generation (AI)
                generateNewspaperContent(
                    prev.environment.currentSeason, 
                    prev.day, 
                    seasonProfit, 
                    finishedSeasonStats, 
                    prev.aiProvider,
                    workersAfterNarrative // Use updated workers
                ).then(report => {
                    setState(s => ({ 
                        ...s, 
                        reportData: { ...report, stats: finishedSeasonStats } 
                    }));
                });
            }

            // 7. Final State Assembly & Quests
            const flatGrid = newGrid?.flat() || [];
            const hasBase = flatGrid.some(c => c.type === CellType.CAMP && c.ownerId === prev.playerId);
            const ownedLand = flatGrid.filter(c => c.ownerId === prev.playerId).length;
            const tilledLand = flatGrid.filter(c => c.ownerId === prev.playerId && c.type === CellType.FARM && c.soilState === SoilState.TILLED).length;
            const hasWater = newResources.inventory[ItemType.WATER] || 0;

            nextState = {
                ...nextState,
                candidates: newCandidates,
                lastTavernRefreshDay: newLastRefreshDay,
                day: nextDay,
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

            // 8. Auto Save (Offline only)
            if (!prev.network.isConnected && prev.userEmail && prev.playerId) {
                SaveService.saveGameToCloud(prev.playerId, nextState).then(res => {
                    if (!res.success) console.error("Auto-save failed", res.error);
                });
            }

            return nextState;
        });
    };

    // --- DAY TRANSITION UI SEQUENCER ---
    const triggerDayTransition = async (currentEnv: EnvironmentState) => {
        setTransitionStage('TEARING');
        await new Promise(r => setTimeout(r, 600)); 

        setTransitionStage('COMPUTING');
        await new Promise<void>(resolve => {
            setTimeout(() => {
                runSimulation(currentEnv);
                resolve();
            }, 100);
        });

        await new Promise(r => setTimeout(r, 2500)); 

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
