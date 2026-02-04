import { GameState, Expedition, ExpeditionStatus, DungeonDef, CombatLog, WorkerData, CombatEntity, SkillDef, ItemType } from '../../types';
import { DUNGEONS } from '../../data/dungeons';
import { MONSTERS } from '../../data/monsters';
import { SKILLS } from '../../data/skills';
import { STATUS_EFFECTS } from '../../data/statusEffects';
import { createCombatEntityFromWorker, createCombatEntityFromMonster, calculateDamage, calculateHit } from './combatUtils';
import { gainExperience } from './levelingSystem';

// ... (Existing Combat Logic Helpers remain unchanged, omitting for brevity to focus on ProcessDailyExpeditions) ...
// --- LOGIC HELPER: Process Status Effects ---
const processStatusEffects = (entity: CombatEntity, logs: CombatLog[], tick: number, stageIdx: number, day: number) => {
    // 1. Process DoTs
    const dotEffects = entity.statusEffects.filter(e => STATUS_EFFECTS[e.defId].isDot);
    dotEffects.forEach(e => {
        const def = STATUS_EFFECTS[e.defId];
        if (def.dotPower) {
            const dmg = Math.floor(entity.maxHp * def.dotPower);
            entity.currentHp = Math.max(0, entity.currentHp - dmg);
            logs.push({ tick, stageIndex: stageIdx, day, message: `${entity.name} 受到了 ${def.name} 伤害。`, type: 'DAMAGE', value: dmg, targetName: entity.name, targetId: entity.id });
        }
    });

    // 2. Decrement Duration & Expire
    entity.statusEffects.forEach(e => e.duration -= 1);
    const expired = entity.statusEffects.filter(e => e.duration <= 0);
    expired.forEach(e => {
        logs.push({ tick, stageIndex: stageIdx, day, message: `${entity.name} 的 ${STATUS_EFFECTS[e.defId].name} 效果结束了。`, type: 'SYSTEM', targetName: entity.name, targetId: entity.id });
    });
    entity.statusEffects = entity.statusEffects.filter(e => e.duration > 0);
};

// --- LOGIC HELPER: Resolve Single Turn ---
const resolveCombatEncounter = (
    team: CombatEntity[], 
    enemies: CombatEntity[], 
    logs: CombatLog[],
    stageIdx: number,
    day: number
): { win: boolean; teamState: CombatEntity[]; xpPool: number } => {
    
    let tickCounter = 0;
    const MAX_TICKS = 500;
    let activeTeam = [...team];
    let activeEnemies = [...enemies];
    let totalXp = 0;

    // Calc XP pool immediately based on all enemies (even if fled, but here assume kill all for simplicity)
    activeEnemies.forEach(e => {
        const def = MONSTERS[e.defId];
        if (def) totalXp += def.xpReward * (1 + (e.level - def.level) * 0.1);
    });

    const pushLog = (msg: string, type: CombatLog['type'], val?: number, crit?: boolean, src?: CombatEntity, tgt?: CombatEntity) => {
        logs.push({ 
            tick: tickCounter, 
            stageIndex: stageIdx, 
            day,
            message: msg, 
            type, 
            value: val, 
            isCrit: crit,
            sourceName: src?.name,
            targetName: tgt?.name,
            sourceId: src?.id,
            targetId: tgt?.id
        });
    };

    while (activeTeam.some(u => u.currentHp > 0) && activeEnemies.some(u => u.currentHp > 0) && tickCounter < MAX_TICKS) {
        tickCounter++;
        
        const allUnits = [...activeTeam, ...activeEnemies].filter(u => u.currentHp > 0);
        
        // 1. Charge CT
        allUnits.forEach(u => {
            // Speed modification by Status
            let spd = u.stats.spd;
            if (u.statusEffects.some(e => e.defId === 'SPD_UP')) spd *= 1.3;
            u.ct += spd;
        });
        
        // 2. Determine who acts
        const readyUnits = allUnits.filter(u => u.ct >= 1000).sort((a, b) => b.ct - a.ct);

        for (const unit of readyUnits) {
            if (unit.currentHp <= 0) continue; 
            if (activeEnemies.every(e => e.currentHp <= 0) || activeTeam.every(t => t.currentHp <= 0)) break;

            unit.ct -= 1000;
            
            // --- TURN START PHASE ---
            processStatusEffects(unit, logs, tickCounter, stageIdx, day);
            
            // Re-check death after DoT
            if (unit.currentHp <= 0) {
                pushLog(`${unit.name} 倒下了。`, 'DEATH', undefined, undefined, undefined, unit);
                continue;
            }

            // Reduce Cooldowns
            Object.keys(unit.cooldowns).forEach(k => {
                if (unit.cooldowns[k] > 0) unit.cooldowns[k]--;
            });

            // Check Control Effects (Stun)
            if (unit.statusEffects.some(e => STATUS_EFFECTS[e.defId].skipTurn)) {
                pushLog(`${unit.name} 处于眩晕状态，无法行动！`, 'SYSTEM', undefined, undefined, unit);
                continue;
            }

            // --- ACTION PHASE ---
            // Regain TP
            unit.tp = Math.min(100, unit.tp + 10);

            // Determine Skills (AI)
            const possibleSkills: string[] = unit.skills || [];

            // 2. Choose Action
            let chosenSkillId: string | null = null;
            
            if (Math.random() < 0.3) {
                const readySkills = possibleSkills.filter(sid => {
                    const s = SKILLS[sid];
                    return s && unit.tp >= s.cost && (unit.cooldowns[sid] || 0) === 0;
                });
                if (readySkills.length > 0) {
                    chosenSkillId = readySkills[Math.floor(Math.random() * readySkills.length)];
                }
            }

            // Identify Targets
            const allies = unit.isEnemy ? activeEnemies : activeTeam;
            const opponents = unit.isEnemy ? activeTeam : activeEnemies;
            const aliveAllies = allies.filter(u => u.currentHp > 0);
            const aliveOpponents = opponents.filter(u => u.currentHp > 0);

            if (aliveOpponents.length === 0) break;

            if (chosenSkillId) {
                // EXECUTE SKILL
                const skill = SKILLS[chosenSkillId];
                unit.tp -= skill.cost;
                if (skill.cooldown) unit.cooldowns[chosenSkillId] = skill.cooldown;

                let targets: CombatEntity[] = [];
                
                if (skill.target === 'SELF') targets = [unit];
                else if (skill.target === 'SINGLE_ALLY') targets = [aliveAllies.sort((a,b) => a.currentHp - b.currentHp)[0]]; 
                else if (skill.target === 'ALL_ALLY') targets = aliveAllies;
                else if (skill.target === 'SINGLE_ENEMY') targets = [aliveOpponents[Math.floor(Math.random() * aliveOpponents.length)]];
                else if (skill.target === 'ALL_ENEMY') targets = aliveOpponents;

                pushLog(`${unit.name} 使用了 【${skill.name}】!`, 'SKILL', undefined, undefined, unit);

                targets.forEach(t => {
                    if (skill.type === 'HEAL') {
                        const healAmt = Math.floor(unit.stats.matk * skill.power);
                        t.currentHp = Math.min(t.maxHp, t.currentHp + healAmt);
                        pushLog(`${t.name} 恢复了 ${healAmt} 点生命。`, 'HEAL', healAmt, false, unit, t);
                    } else if (skill.type === 'BUFF' || skill.type === 'DEBUFF') {
                        // Just apply effect
                    } else {
                        // Damage
                        if (calculateHit(unit, t)) {
                            const dmg = calculateDamage(unit, t, skill.power, skill.type as any);
                            t.currentHp = Math.max(0, t.currentHp - dmg.value);
                            pushLog(`${t.name} 受到 ${dmg.value} 点伤害。`, 'DAMAGE', dmg.value, dmg.isCrit, unit, t);
                        } else {
                            pushLog(`技能对 ${t.name} 未命中！`, 'DAMAGE', 0, false, unit, t);
                        }
                    }

                    // Apply Status Effect
                    if (skill.statusEffect) {
                        if (Math.random() < skill.statusEffect.chance) {
                            if (!t.statusEffects.some(e => e.defId === skill.statusEffect!.id)) {
                                t.statusEffects.push({
                                    defId: skill.statusEffect.id,
                                    duration: skill.statusEffect.duration,
                                    sourceId: unit.id
                                });
                                const effName = STATUS_EFFECTS[skill.statusEffect.id].name;
                                pushLog(`${t.name} 陷入了 [${effName}] 状态！`, skill.type === 'BUFF' ? 'BUFF' : 'DEBUFF', undefined, undefined, unit, t);
                            }
                        }
                    }

                    if (t.currentHp <= 0) pushLog(`${t.name} 倒下了。`, 'DEATH', undefined, undefined, undefined, t);
                });

            } else {
                // NORMAL ATTACK
                const target = aliveOpponents[Math.floor(Math.random() * aliveOpponents.length)];
                if (calculateHit(unit, target)) {
                    const dmgResult = calculateDamage(unit, target);
                    target.currentHp = Math.max(0, target.currentHp - dmgResult.value);
                    pushLog(
                        `${unit.name} 攻击 ${target.name}，造成 ${dmgResult.value} 点伤害${dmgResult.isCrit ? ' (暴击!)' : ''}。`,
                        'ATTACK',
                        dmgResult.value,
                        dmgResult.isCrit,
                        unit,
                        target
                    );
                    if (target.currentHp <= 0) pushLog(`${target.name} 倒下了。`, 'DEATH', undefined, undefined, undefined, target);
                } else {
                    pushLog(`${unit.name} 攻击 ${target.name}，但是被闪避了！`, 'ATTACK', 0, false, unit, target);
                }
            }
        }
    }

    const win = activeEnemies.every(e => e.currentHp <= 0);
    return { win, teamState: activeTeam, xpPool: win ? Math.floor(totalXp) : Math.floor(totalXp * 0.1) };
};

// --- MAIN FUNCTION: Process Daily Tick ---
export const processDailyExpeditions = (state: GameState): GameState => {
    let newState = { ...state };
    const { activeExpeditions } = newState;

    if (activeExpeditions.length === 0) return newState;

    const newExpeditions: Expedition[] = [];
    const newLogs = [...newState.logs];
    
    // Track worker updates to merge later
    let updatedWorkersMap: Record<string, WorkerData> = {};
    // Hydrate map initially
    state.workers.forEach(w => updatedWorkersMap[w.id] = w);

    activeExpeditions.forEach(exp => {
        let nextExp = { ...exp };
        
        if (nextExp.status !== ExpeditionStatus.ONGOING) {
            newExpeditions.push(nextExp);
            return;
        }

        const dungeon = DUNGEONS[nextExp.dungeonId];
        if (!dungeon) {
            nextExp.status = ExpeditionStatus.RETURNING;
            newExpeditions.push(nextExp);
            return;
        }

        const stages = nextExp.dynamicStages || dungeon.stages;
        const nodesPerDay = Math.max(1, Math.ceil(stages.length / 3));
        const currentExpDay = state.day - nextExp.startTime + 1;

        for (let i = 0; i < nodesPerDay; i++) {
            
            if (nextExp.currentStageIndex >= stages.length) {
                break;
            }

            const currentStageIdx = nextExp.currentStageIndex;
            const stage = stages[currentStageIdx];
            const logPrefix = `[Day ${currentExpDay} - 节点 ${currentStageIdx + 1}]`;

            // Use updated worker state from map to ensure continuous updates if processing multiple stages
            const teamWorkers = nextExp.workerIds.map(id => updatedWorkersMap[id]);
            
            const combatTeam: CombatEntity[] = teamWorkers.map(w => {
                const savedHp = nextExp.workerHealth[w.id];
                if (savedHp !== undefined && savedHp <= 0) return null;
                return createCombatEntityFromWorker(w, savedHp);
            }).filter(Boolean) as CombatEntity[];

            if (combatTeam.length === 0) {
                nextExp.status = ExpeditionStatus.FAILED;
                nextExp.resultSummary = "全军覆没";
                nextExp.logs.push({ tick: 0, stageIndex: currentStageIdx, day: currentExpDay, message: `${logPrefix} 队伍已无作战能力，被迫终止探险。`, type: 'SYSTEM' });
                break;
            }

            let stageCleared = false;

            if (stage.type === 'COMBAT' || stage.type === 'BOSS' || stage.type === 'ELITE') {
                const enemies: CombatEntity[] = (stage.enemies || []).map((spawn, idx) => {
                    const mobDef = MONSTERS[spawn.mobId];
                    if (!mobDef) return null;
                    const mobs = [];
                    for(let k=0; k<spawn.count; k++) {
                        mobs.push(createCombatEntityFromMonster(mobDef, idx * 100 + k, spawn.levelOffset));
                    }
                    return mobs;
                }).flat().filter(Boolean) as CombatEntity[];

                nextExp.logs.push({ tick: 0, stageIndex: currentStageIdx, day: currentExpDay, message: `${logPrefix} 遭遇: ${enemies.map(e=>e.name).join(', ')}`, type: 'SYSTEM' });

                const result = resolveCombatEncounter(combatTeam, enemies, nextExp.logs, currentStageIdx, currentExpDay);
                
                // Distribute XP
                if (result.xpPool > 0) {
                    const aliveCount = result.teamState.filter(u => u.currentHp > 0).length;
                    if (aliveCount > 0) {
                        const xpPerPerson = Math.floor(result.xpPool / aliveCount);
                        result.teamState.forEach(u => {
                            if (u.currentHp > 0) {
                                const worker = updatedWorkersMap[u.id];
                                if (worker) {
                                    const { newWorker, leveledUp } = gainExperience(worker, xpPerPerson);
                                    updatedWorkersMap[u.id] = newWorker;
                                    if (leveledUp) {
                                        nextExp.logs.push({ tick: 0, stageIndex: currentStageIdx, day: currentExpDay, message: `${u.name} 升级到了 Lv.${newWorker.rpg.level}！`, type: 'SYSTEM' });
                                    }
                                }
                            }
                        });
                        nextExp.logs.push({ tick: 0, stageIndex: currentStageIdx, day: currentExpDay, message: `队伍获得 ${result.xpPool} 点经验值。`, type: 'SYSTEM' });
                    }
                }

                result.teamState.forEach(u => {
                    nextExp.workerHealth[u.id] = u.currentHp;
                    const hpPercent = Math.ceil((u.currentHp / u.stats.maxHp) * 100);
                    let w = updatedWorkersMap[u.id];
                    let statusUpdate: Partial<WorkerData> = { health: hpPercent };
                    
                    if (u.currentHp <= 0) {
                        statusUpdate.status = 'HOSPITALIZED';
                        nextExp.logs.push({ tick: 0, stageIndex: currentStageIdx, day: currentExpDay, message: `${u.name} 力竭倒下！`, type: 'DEATH', targetName: u.name, targetId: u.id });
                    } else if (hpPercent < 30) {
                        statusUpdate.status = 'SICK';
                    }
                    updatedWorkersMap[u.id] = { ...w, ...statusUpdate };
                });

                if (result.win) {
                    stageCleared = true;
                    nextExp.logs.push({ tick: 0, stageIndex: currentStageIdx, day: currentExpDay, message: `${logPrefix} 战斗胜利！`, type: 'SYSTEM' });
                    
                    // Loot Generation
                    let lootSummary: string[] = [];
                    enemies.forEach(e => {
                        const def = MONSTERS[e.defId];
                        if (def && def.lootTable) {
                            def.lootTable.forEach(drop => {
                                if (Math.random() < drop.chance) {
                                    const qty = Math.floor(Math.random() * (drop.max - drop.min + 1)) + drop.min;
                                    if (qty > 0) {
                                        const existing = nextExp.lootBag.find(i => i.itemId === drop.itemId);
                                        if (existing) existing.count += qty;
                                        else nextExp.lootBag.push({ itemId: drop.itemId, count: qty });
                                        lootSummary.push(`${drop.itemId} x${qty}`); 
                                    }
                                }
                            });
                        }
                    });
                    
                    if (lootSummary.length > 0) {
                        nextExp.logs.push({ tick: 0, stageIndex: currentStageIdx, day: currentExpDay, message: `获得战利品: ${lootSummary.length} 项物品`, type: 'LOOT' });
                    }

                } else {
                    nextExp.status = ExpeditionStatus.FAILED;
                    nextExp.resultSummary = "战斗失败";
                    break;
                }

            } else if (stage.type === 'RESOURCE') {
                stageCleared = true;
                nextExp.logs.push({ tick: 0, stageIndex: currentStageIdx, day: currentExpDay, message: `${logPrefix} 发现了一处物资点，搜刮中...`, type: 'SYSTEM' });
                nextExp.lootBag.push({ itemId: 'STONE', count: 5 });
                
                // XP for resource node
                combatTeam.forEach(u => {
                    const worker = updatedWorkersMap[u.id];
                    if (worker) {
                        const { newWorker } = gainExperience(worker, 10);
                        updatedWorkersMap[u.id] = newWorker;
                    }
                });

                nextExp.logs.push({ tick: 0, stageIndex: currentStageIdx, day: currentExpDay, message: `搜刮获得: 石块 x5`, type: 'LOOT' });

            } else if (stage.type === 'REST') {
                stageCleared = true;
                nextExp.logs.push({ tick: 0, stageIndex: currentStageIdx, day: currentExpDay, message: `${logPrefix} 队伍进行了短暂的休整。`, type: 'SYSTEM' });
                combatTeam.forEach(u => {
                    if (u.currentHp > 0) {
                        const heal = Math.floor(u.stats.maxHp * 0.3);
                        const newHp = Math.min(u.stats.maxHp, u.currentHp + heal);
                        nextExp.workerHealth[u.id] = newHp;
                        const hpPercent = Math.ceil((newHp / u.stats.maxHp) * 100);
                        let w = updatedWorkersMap[u.id];
                        updatedWorkersMap[u.id] = { ...w, health: hpPercent };
                    }
                });
            }

            if (stageCleared) {
                nextExp.logs.push({ tick: 999, stageIndex: currentStageIdx, day: currentExpDay, message: `${stage.name} 完成`, type: 'SYSTEM' });
                nextExp.currentStageIndex += 1;
                
                // Check if Dungeon Finished
                if (nextExp.currentStageIndex >= stages.length) {
                    nextExp.status = ExpeditionStatus.COMPLETED;
                    nextExp.resultSummary = "探险成功！";
                    nextExp.logs.push({ tick: 0, stageIndex: currentStageIdx, day: currentExpDay, message: `=== 副本通关 ===`, type: 'SYSTEM' });
                    
                    // --- DROP COMPLETION BOXES BASED ON DIFFICULTY ---
                    let boxCount = 1;
                    if (nextExp.difficulty === 'HARD') boxCount = 2; // 精英
                    if (nextExp.difficulty === 'HELL') boxCount = 3; // 困难
                    
                    const boxId = ItemType.SLIME_PLAINS_COMPLETION_BOX;
                    const existing = nextExp.lootBag.find(i => i.itemId === boxId);
                    if (existing) existing.count += boxCount;
                    else nextExp.lootBag.push({ itemId: boxId, count: boxCount });
                    
                    nextExp.logs.push({ tick: 0, stageIndex: currentStageIdx, day: currentExpDay, message: `获得通关奖励: 史莱姆平原通关宝箱 x${boxCount}`, type: 'LOOT' });

                    // Original Reward Preview
                    dungeon.rewardsPreview.forEach(rid => {
                        const existing = nextExp.lootBag.find(i => i.itemId === rid);
                        if (existing) existing.count += 1;
                        else nextExp.lootBag.push({ itemId: rid, count: 1 });
                    });
                    
                    // Huge XP Bonus for completion
                    const completionXp = 200 * (nextExp.difficulty === 'HELL' ? 3 : nextExp.difficulty === 'HARD' ? 2 : 1);
                    const aliveCount = combatTeam.filter(u => u.currentHp > 0).length;
                    if (aliveCount > 0) {
                        const xpPer = Math.floor(completionXp / aliveCount);
                        combatTeam.forEach(u => {
                            if (u.currentHp > 0) {
                                const worker = updatedWorkersMap[u.id];
                                if (worker) {
                                    const { newWorker, leveledUp } = gainExperience(worker, xpPer);
                                    
                                    // NEW: Increment Expedition Counter for Life Goal
                                    if (!newWorker.narrative) newWorker.narrative = { 
                                        styleId: 'NORMAL', 
                                        lifeGoalId: 'WEALTH', 
                                        unlockedFragments: [], 
                                        triggerHistory: [], 
                                        relationships: {}, 
                                        following: [],
                                        tastedFoods: [], 
                                        stats: { buildingsBuilt: 0, expeditionsCompleted: 0, artifactsFound: 0 } 
                                    };
                                    if (newWorker.narrative.stats) {
                                        newWorker.narrative.stats.expeditionsCompleted = (newWorker.narrative.stats.expeditionsCompleted || 0) + 1;
                                    }

                                    updatedWorkersMap[u.id] = newWorker;
                                    if (leveledUp) {
                                        nextExp.logs.push({ tick: 0, stageIndex: currentStageIdx, day: currentExpDay, message: `${u.name} 升级到了 Lv.${newWorker.rpg.level}！`, type: 'SYSTEM' });
                                    }
                                }
                            }
                        });
                    }

                    break;
                }
            }
        }

        newExpeditions.push(nextExp);
    });

    // Update workers array in state
    newState.workers = Object.values(updatedWorkersMap);

    return {
        ...newState,
        activeExpeditions: newExpeditions,
        logs: newLogs
    };
};