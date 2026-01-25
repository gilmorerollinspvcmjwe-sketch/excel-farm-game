
import { DungeonDef, DungeonDifficulty, DungeonNodeDef } from '../../types';
import { DUNGEONS } from '../../data/dungeons';

const getRandomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

// Helper: Weighted Random Picker
const pickWeighted = <T extends { weight: number }>(pool: T[]): T | null => {
    if (!pool || pool.length === 0) return null;
    
    const totalWeight = pool.reduce((acc, item) => acc + item.weight, 0);
    let roll = Math.random() * totalWeight;
    
    for (const item of pool) {
        if (roll < item.weight) return item;
        roll -= item.weight;
    }
    return pool[0];
};

export const generateDungeonStages = (dungeonId: string, difficulty: DungeonDifficulty): DungeonNodeDef[] => {
    const dungeon = DUNGEONS[dungeonId];
    if (!dungeon) return [];

    // Fallback to static stages if pools are missing
    if (!dungeon.enemyPool || !dungeon.bossPool) return dungeon.stages;

    const stages: DungeonNodeDef[] = [];
    
    // Config based on Difficulty (Matches user request: Normal/Elite/Hard mapped to NORMAL/HARD/HELL)
    let nodeCount = 6;
    let eliteChance = 0.15;
    let bossChance = 0.05;
    
    // Mob scaling
    let mobLevelOffset = 0;
    // Mobs per node: 1-3
    let mobCountMin = 1;
    let mobCountMax = 3;

    switch (difficulty) {
        case 'HARD': // UI: 精英
            nodeCount = 9;
            eliteChance = 0.25;
            bossChance = 0.10;
            mobLevelOffset = 2;
            break;
        case 'HELL': // UI: 困难
            nodeCount = 12;
            eliteChance = 0.40;
            bossChance = 0.20;
            mobLevelOffset = 5;
            break;
    }

    // Filter Mobs by Difficulty
    const tiers = ['NORMAL', 'HARD', 'HELL'];
    const difficultyIdx = tiers.indexOf(difficulty);

    const validMobs = dungeon.enemyPool.filter(m => {
        return tiers.indexOf(m.minDifficulty) <= difficultyIdx;
    });

    const pickMobId = (): string => {
        const selected = pickWeighted(validMobs);
        return selected ? selected.mobId : 'SLIME_TINY'; // Fallback
    };

    // Determine if Boss spawns in this run
    const hasBoss = Math.random() < bossChance;

    // Generate Nodes
    // If hasBoss, the LAST node is Boss. Otherwise last node is Combat/Elite.
    const actualLoopCount = hasBoss ? nodeCount - 1 : nodeCount;

    for (let i = 0; i < actualLoopCount; i++) {
        const id = `STAGE_${i+1}`;
        const rand = Math.random();

        // Safe zone / Event / Resource logic (simplified to focus on combat request)
        // Let's keep a small chance for non-combat to make it playable, or pure combat based on prompt "6 nodes".
        // Prompt implies combat nodes mostly. Let's reserve 1-2 slots for Rest/Resource in longer runs.
        
        let nodeType: 'COMBAT' | 'ELITE' | 'REST' | 'RESOURCE' = 'COMBAT';
        
        if (i > 0 && i < actualLoopCount - 1) {
             if (Math.random() < 0.15) nodeType = 'RESOURCE';
             else if (Math.random() < 0.1) nodeType = 'REST';
        }

        if (nodeType === 'COMBAT' && Math.random() < eliteChance && i > 0) {
            nodeType = 'ELITE';
        }

        if (nodeType === 'REST' || nodeType === 'RESOURCE') {
            stages.push({
                id,
                type: nodeType,
                name: nodeType === 'REST' ? '休息区' : '物资点',
                description: nodeType === 'REST' ? '休整队伍' : '发现补给'
            });
        } else {
            // Combat Generation
            const numMobs = getRandomInt(mobCountMin, mobCountMax);
            const enemies = [];
            for(let m=0; m<numMobs; m++) {
                enemies.push({ mobId: pickMobId(), count: 1, levelOffset: mobLevelOffset });
            }

            stages.push({
                id,
                type: nodeType,
                name: nodeType === 'ELITE' ? '精英战' : `遭遇战 ${i+1}`,
                enemies
            });
        }
    }

    // Boss Node Appending
    if (hasBoss) {
        const bossDef = pickWeighted(dungeon.bossPool);
        // Boss Node: 1 Boss + 3 Minions
        const enemies = [];
        
        // The Boss
        enemies.push({ mobId: bossDef?.mobId || 'BOSS_SLIME_RAINBOW', count: 1, levelOffset: mobLevelOffset + 2 });
        
        // 3 Minions
        for(let m=0; m<3; m++) {
            enemies.push({ mobId: pickMobId(), count: 1, levelOffset: mobLevelOffset });
        }

        stages.push({
            id: 'STAGE_BOSS',
            type: 'BOSS',
            name: '领主挑战',
            description: '强大的气息扑面而来...',
            enemies
        });
    } else {
        // Ensure strictly nodeCount length if no boss (fill remaining)
        while (stages.length < nodeCount) {
             stages.push({
                id: `STAGE_END_${stages.length}`,
                type: 'COMBAT',
                name: '最终防线',
                enemies: [{ mobId: pickMobId(), count: getRandomInt(2, 3), levelOffset: mobLevelOffset + 1 }]
            });
        }
    }

    return stages;
};
