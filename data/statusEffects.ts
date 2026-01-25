
import { StatusEffectDef } from '../types';

export const STATUS_EFFECTS: Record<string, StatusEffectDef> = {
    'POISON': {
        id: 'POISON',
        name: '中毒',
        description: '每回合损失 5% 最大生命值。',
        type: 'DEBUFF',
        isDot: true,
        dotPower: 0.05
    },
    'STUN': {
        id: 'STUN',
        name: '眩晕',
        description: '无法行动。',
        type: 'CONTROL',
        skipTurn: true
    },
    'DEF_UP': {
        id: 'DEF_UP',
        name: '坚固',
        description: '防御力提升 20%。',
        type: 'BUFF',
        statMod: { def: 20 } // Simplified: flat add for now, logic can be % in system
    },
    'ATK_UP': {
        id: 'ATK_UP',
        name: '狂暴',
        description: '攻击力提升。',
        type: 'BUFF',
        statMod: { atk: 10 }
    },
    'SPD_UP': {
        id: 'SPD_UP',
        name: '疾风',
        description: '速度提升。',
        type: 'BUFF',
        statMod: { spd: 30 }
    }
};
