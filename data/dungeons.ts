
import { DungeonDef, ItemType } from '../types';

export const DUNGEONS: Record<string, DungeonDef> = {
    'DUNGEON_SLIME_PLAINS': {
        id: 'DUNGEON_SLIME_PLAINS',
        name: '史莱姆平原',
        description: '充满了各色史莱姆的广阔平原。虽然它们看起来很可爱，但成群结队时非常危险。适合新手冒险家。',
        theme: 'NATURE',
        recommendedLevel: 3,
        minTeamSize: 1,
        maxTeamSize: 3,
        cost: {
            stamina: 15,
            gold: 0
        },
        stages: [], // Legacy static stages (unused by dynamic gen if pools exist)
        enemyPool: [
            { mobId: 'SLIME_TINY', weight: 30, minDifficulty: 'NORMAL' },
            { mobId: 'SLIME_JELLY', weight: 20, minDifficulty: 'NORMAL' },
            { mobId: 'SLIME_WIND', weight: 15, minDifficulty: 'NORMAL' },
            { mobId: 'SLIME_WATER', weight: 15, minDifficulty: 'NORMAL' },
            { mobId: 'SLIME_ANGRY', weight: 10, minDifficulty: 'NORMAL' },
            { mobId: 'SLIME_ROCK', weight: 10, minDifficulty: 'HARD' },
            { mobId: 'SLIME_FIRE', weight: 10, minDifficulty: 'HARD' },
            { mobId: 'SLIME_POISON', weight: 10, minDifficulty: 'HARD' }
        ],
        bossPool: [
            { mobId: 'BOSS_SLIME_RAINBOW', weight: 100 }
        ],
        rewardsPreview: [ItemType.SLIME_GEL, ItemType.SLIME_KING_BOX]
    },
    'DUNGEON_OLD_SERVER': {
        id: 'DUNGEON_OLD_SERVER',
        name: '废弃服务器机房',
        description: '一座上世纪的机房，里面游荡着狂暴的“僵尸进程”和“野生Bug”。',
        theme: 'TECH',
        recommendedLevel: 1,
        minTeamSize: 1,
        maxTeamSize: 3,
        cost: {
            stamina: 20,
            gold: 50
        },
        stages: [
            // Static backup
            {
                id: 'STAGE_01',
                type: 'COMBAT',
                name: '机房入口',
                enemies: [{ mobId: 'BUG_SLIME', count: 2 }]
            },
            {
                id: 'STAGE_BOSS',
                type: 'BOSS',
                name: '核心机柜',
                enemies: [{ mobId: 'DATA_GHOST', count: 1 }]
            }
        ],
        enemyPool: [
            { mobId: 'BUG_SLIME', weight: 60, minDifficulty: 'NORMAL' },
            { mobId: 'ZOMBIE_PROCESS', weight: 40, minDifficulty: 'NORMAL' }
        ],
        bossPool: [
            { mobId: 'DATA_GHOST', weight: 100 }
        ],
        rewardsPreview: [ItemType.IRON_ORE, ItemType.COAL]
    }
};

export const overrideDungeons = (newDungeons: Record<string, DungeonDef>) => {
    Object.assign(DUNGEONS, newDungeons);
};
