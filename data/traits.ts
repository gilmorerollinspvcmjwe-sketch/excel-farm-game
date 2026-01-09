
export interface TraitDef {
    id: string;
    name: string;
    description: string;
    effects: {
        maxSatietyMod?: number; // Additive
        consumptionMod?: number; // Multiplier
        workSpeedMod?: number; // Multiplier (Future use)
        happinessMod?: number; // Additive base
    };
    color: string;
}

export const PERSONALITIES = [
    '乐天派', '卷王', '摸鱼大师', '悲观主义', '吃货', '哲学家', '社恐', '数据狂', '完美主义', '暴躁老哥'
];

export const TRAITS: Record<string, TraitDef> = {
    'GLUTTON': {
        id: 'GLUTTON',
        name: '大胃王',
        description: '胃口很大，每天消耗更多食物，但能储存更多能量。',
        effects: { maxSatietyMod: 10, consumptionMod: 1.5 },
        color: 'bg-orange-100 text-orange-700 border-orange-200'
    },
    'ASCETIC': {
        id: 'ASCETIC',
        name: '苦行僧',
        description: '对食物需求很低。',
        effects: { maxSatietyMod: -5, consumptionMod: 0.7 },
        color: 'bg-stone-100 text-stone-700 border-stone-200'
    },
    'WORKAHOLIC': {
        id: 'WORKAHOLIC',
        name: '工作狂',
        description: '工作效率高，但如果不工作心情会变差。',
        effects: { workSpeedMod: 1.2 },
        color: 'bg-blue-100 text-blue-700 border-blue-200'
    },
    'FRAGILE': {
        id: 'FRAGILE',
        name: '玻璃心',
        description: '容易情绪低落。',
        effects: { happinessMod: -10 },
        color: 'bg-purple-100 text-purple-700 border-purple-200'
    },
    'ROBUST': {
        id: 'ROBUST',
        name: '强壮',
        description: '身体素质极佳。',
        effects: { maxSatietyMod: 5 },
        color: 'bg-red-100 text-red-700 border-red-200'
    }
};

export const BIO_DATA = {
    firstNames: {
        male: ['阿强', '伟', '建国', '迈克', '约翰', '大卫', '龙', '杰克', '托尼', '刚'],
        female: ['小美', '丽', '秀英', '露西', '安娜', '玛丽', '静', '凯特', '琳达', '芳']
    },
    lastNames: ['李', '王', '张', '刘', '陈', '杨', '赵', '黄', '周', '吴', '史密斯', '强森', '威廉姆斯'],
    hairColors: ['黑色', '棕色', '金色', '银灰', '红色', '地中海', '光头'],
    genders: ['男', '女']
};

export const getRandomTrait = (): string => {
    const keys = Object.keys(TRAITS);
    return keys[Math.floor(Math.random() * keys.length)];
};
