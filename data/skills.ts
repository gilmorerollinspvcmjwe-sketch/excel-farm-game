
import { SkillDef } from '../types';

export const SKILLS: Record<string, SkillDef> = {
    // --- PLAYER SKILLS (Placeholder) ---
    'HEAL_SMALL': {
        id: 'HEAL_SMALL',
        name: '急救',
        description: '恢复少量生命值。',
        type: 'HEAL',
        cost: 20,
        power: 2.0, // 200% INT scaling? Or flat? Let's assume % of MATK
        target: 'SINGLE_ALLY'
    },
    
    // --- MONSTER SKILLS ---
    'DOUBLE_STRIKE': {
        id: 'DOUBLE_STRIKE',
        name: '二连击',
        description: '快速攻击两次，但伤害略低。',
        type: 'PHYSICAL',
        cost: 15,
        power: 0.8, // 80% dmg per hit (System needs to handle multi-hit, or just 1 big hit for now)
        target: 'SINGLE_ENEMY',
        cooldown: 2
    },
    'POISON_SPIT': {
        id: 'POISON_SPIT',
        name: '毒液喷射',
        description: '造成伤害并使目标中毒。',
        type: 'MAGICAL',
        cost: 20,
        power: 1.0,
        target: 'SINGLE_ENEMY',
        statusEffect: {
            id: 'POISON',
            chance: 0.8,
            duration: 3
        },
        cooldown: 3
    },
    'HARDEN': {
        id: 'HARDEN',
        name: '硬化',
        description: '提升自身防御力。',
        type: 'BUFF',
        cost: 10,
        power: 0,
        target: 'SELF',
        statusEffect: {
            id: 'DEF_UP',
            chance: 1.0,
            duration: 3
        },
        cooldown: 4
    },
    'KINGS_STOMP': {
        id: 'KINGS_STOMP',
        name: '泰山压顶',
        description: '对全体敌人造成巨大伤害并眩晕。',
        type: 'PHYSICAL',
        cost: 50,
        power: 1.5,
        target: 'ALL_ENEMY',
        statusEffect: {
            id: 'STUN',
            chance: 0.4,
            duration: 1
        },
        cooldown: 5
    }
};

export const overrideSkills = (newSkills: Record<string, SkillDef>) => {
    Object.assign(SKILLS, newSkills);
};
