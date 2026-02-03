
import { TraitDef, PersonalityDef } from '../types';

// --- PERSONALITIES ---

export const PERSONALITY_DEFS: Record<string, PersonalityDef> = {
    'GRINDER': {
        id: 'GRINDER',
        name: '卷王',
        description: '视加班为福报，看到别人休息就难受。',
        behaviorFlags: { staminaThreshold: 5, workaholic: true, socialNeed: 'NONE' }
    },
    'SLACKER': {
        id: 'SLACKER',
        name: '摸鱼大师',
        description: '能够把1小时的工作拖成8小时完成。',
        behaviorFlags: { slacker: true, staminaThreshold: 50, socialNeed: 'LOW' }
    },
    'VISIONARY': {
        id: 'VISIONARY',
        name: '画饼专家',
        description: '擅长描述未来，但不擅长脚踏实地。',
        behaviorFlags: { socialNeed: 'HIGH' }
    },
    'GEEK': {
        id: 'GEEK',
        name: '技术宅',
        description: '社交恐惧，但对设备和数据异常敏感。',
        behaviorFlags: { socialNeed: 'NONE', environmentPref: 'TECH' }
    },
    'REBEL': {
        id: 'REBEL',
        name: '刺头',
        description: '有20%概率拒绝工作，但受夸奖时心情加倍。',
    },
    'RELIABLE': {
        id: 'RELIABLE',
        name: '全勤奖',
        description: '平平无奇，但从不掉链子。',
    },
    'NEPO': {
        id: 'NEPO',
        name: '关系户',
        description: '自带资金入组(100-500G)，且无法被解雇。',
    },
    'CAFFEINE': {
        id: 'CAFFEINE',
        name: '咖啡因驱动',
        description: '血液里流淌的是浓缩咖啡。',
    },
    'CLEAN': {
        id: 'CLEAN',
        name: '洁癖',
        description: '无法忍受一点污渍。',
        behaviorFlags: { environmentPref: 'CLEAN' }
    },
    'CALCULATOR': {
        id: 'CALCULATOR',
        name: '精算师',
        description: '对数字极其敏感，抠门到极致。',
    }
};

export const PERSONALITIES = Object.keys(PERSONALITY_DEFS);

// --- TRAITS ---

export const TRAITS: Record<string, TraitDef> = {
    // --- 1. EXISTING (Legacy) ---
    'GLUTTON': {
        id: 'GLUTTON',
        name: '大胃王',
        description: '胃口很大，消耗 1.5x 食物，但储存更多能量。',
        effects: { maxSatietyMod: 10, consumptionMod: 1.5 },
        color: 'bg-orange-100 text-orange-700 border-orange-200'
    },
    'ASCETIC': {
        id: 'ASCETIC',
        name: '苦行僧',
        description: '对食物需求很低，消耗 0.7x。',
        effects: { maxSatietyMod: -5, consumptionMod: 0.7 },
        color: 'bg-stone-100 text-stone-700 border-stone-200'
    },
    'WORKAHOLIC': {
        id: 'WORKAHOLIC',
        name: '工作狂',
        description: '工作效率高，体力消耗略快。',
        effects: { workSpeedMod: 1.2, consumptionMod: 1.1 },
        color: 'bg-blue-100 text-blue-700 border-blue-200'
    },
    'FRAGILE': {
        id: 'FRAGILE',
        name: '玻璃心',
        description: '容易情绪低落，生命值较低。',
        effects: { happinessMod: -10, combatStatsMod: { hp: -20 } },
        color: 'bg-purple-100 text-purple-700 border-purple-200'
    },
    'ROBUST': {
        id: 'ROBUST',
        name: '强壮',
        description: '身体素质极佳。',
        effects: { maxSatietyMod: 5, combatStatsMod: { hp: 20, def: 10 } },
        color: 'bg-red-100 text-red-700 border-red-200'
    },

    // --- 2. ECONOMY ---
    'LUXURY': {
        id: 'LUXURY',
        name: '奢侈',
        description: '非依云水不喝，薪资要求高 50%。',
        effects: { salaryMod: 1.5 },
        color: 'bg-yellow-100 text-yellow-700 border-yellow-200'
    },
    'CHEAP': {
        id: 'CHEAP',
        name: '廉价劳力',
        description: '给口饭吃就行，薪资减半。',
        effects: { salaryMod: 0.5 },
        color: 'bg-gray-100 text-gray-700 border-gray-200'
    },
    'CLUMSY': {
        id: 'CLUMSY',
        name: '破坏王',
        description: '经常弄坏设备，维护费飙升，有概率损坏设施。',
        effects: { maintenanceMod: 1.5, breakChance: 0.05 },
        color: 'bg-red-50 text-red-600 border-red-200'
    },
    'HANDY': {
        id: 'HANDY',
        name: '巧手',
        description: '拍两下就能修好电器，维护费降低 30%。',
        effects: { maintenanceMod: 0.7 },
        color: 'bg-teal-100 text-teal-700 border-teal-200'
    },

    // --- PRODUCTIVITY ---
    'NOCTURNAL': {
        id: 'NOCTURNAL',
        name: '夜行性',
        description: '晚上才是灵感的来源。',
        effects: { workSpeedMod: 1.0 }, // Logic to be implemented in Sim
        color: 'bg-indigo-100 text-indigo-700 border-indigo-200'
    },
    'PHOTOSYNTH': {
        id: 'PHOTOSYNTH',
        name: '光合作用',
        description: '晴天时食物消耗减半。',
        effects: {}, // Logic in Consumption Sim
        color: 'bg-green-100 text-green-700 border-green-200'
    },
    'LONER': {
        id: 'LONER',
        name: '独狼',
        description: '独自工作时效率提升。',
        effects: { socialAura: -5 },
        color: 'bg-slate-100 text-slate-700 border-slate-200'
    },
    'EXTROVERT': {
        id: 'EXTROVERT',
        name: '社牛',
        description: '人越多越兴奋，自带社交光环。',
        effects: { socialAura: 5 },
        color: 'bg-pink-100 text-pink-700 border-pink-200'
    },
    'LUCKY': {
        id: 'LUCKY',
        name: '欧皇',
        description: '走路都能捡到钱，幸运值极高。',
        effects: { doubleDropChance: 0.1, combatStatsMod: { crit: 10 } },
        color: 'bg-amber-100 text-amber-700 border-amber-200'
    },
    'UNLUCKY': {
        id: 'UNLUCKY',
        name: '非酋',
        description: '喝凉水都塞牙。',
        effects: { failureChance: 0.05, combatStatsMod: { crit: -5, dodge: -5 } },
        color: 'bg-zinc-100 text-zinc-700 border-zinc-200'
    },

    // --- RPG / SURVIVAL ---
    'GLASS_CANNON': {
        id: 'GLASS_CANNON',
        name: '玻璃大炮',
        description: '输出爆炸，一碰就碎。',
        effects: { combatStatsMod: { atk: 30, hp: -40 } },
        color: 'bg-rose-100 text-rose-700 border-rose-200'
    },
    'TANK': {
        id: 'TANK',
        name: '坦克体质',
        description: '站在队伍最前面让人安心。',
        effects: { combatStatsMod: { def: 20, hp: 20, dodge: -10 } },
        color: 'bg-emerald-100 text-emerald-700 border-emerald-200'
    },
    'BOTANIST': {
        id: 'BOTANIST',
        name: '植物学家',
        description: '精通种植，农田工作体力消耗降低。',
        effects: { workSpeedMod: 1.1 },
        color: 'bg-lime-100 text-lime-700 border-lime-200'
    },
    'TAMER': {
        id: 'TAMER',
        name: '驯兽师',
        description: '受到所有毛茸茸生物的喜爱。',
        effects: {}, // Logic in Interact
        color: 'bg-amber-50 text-amber-800 border-amber-200'
    },
    'COWARD': {
        id: 'COWARD',
        name: '跑路专家',
        description: '遇到危险跑得比谁都快。',
        effects: { combatStatsMod: { dodge: 20, atk: -20 } },
        color: 'bg-cyan-100 text-cyan-700 border-cyan-200'
    }
};

export const BIO_DATA = {
    // 30 Common Surnames
    surnames: [
        '赵', '钱', '孙', '李', '周', '吴', '郑', '王', '冯', '陈', 
        '褚', '卫', '蒋', '沈', '韩', '杨', '朱', '秦', '尤', '许', 
        '何', '吕', '施', '张', '孔', '曹', '严', '华', '金', '魏'
    ],
    male: {
        // 50 Single Character Names
        single: [
            '伟', '刚', '勇', '毅', '俊', '峰', '强', '军', '平', '保', 
            '东', '文', '辉', '力', '明', '永', '健', '世', '广', '志', 
            '义', '兴', '良', '海', '山', '仁', '波', '宁', '贵', '福', 
            '生', '龙', '元', '全', '国', '胜', '学', '祥', '才', '发', 
            '武', '新', '利', '清', '飞', '彬', '富', '顺', '信', '子'
        ],
        // 50 Double Character Names
        double: [
            '浩然', '子轩', '宇航', '梓豪', '子墨', '俊杰', '宇轩', '浩宇', '雨泽', '子涵', 
            '浩轩', '梓睿', '梓轩', '俊驰', '煜城', '烨伟', '苑博', '伟泽', '熠彤', '鸿煊', 
            '博涛', '烨霖', '烨华', '煜祺', '智宸', '正豪', '昊然', '明杰', '立诚', '立轩', 
            '立辉', '峻熙', '弘文', '哲瀚', '鑫鹏', '致远', '俊楠', '鸿涛', '伟祺', '荣轩', 
            '越泽', '瑾瑜', '皓轩', '擎苍', '擎宇', '志泽', '建国', '建华', '国强', '和平'
        ]
    },
    female: {
        // 50 Single Character Names
        single: [
            '秀', '娟', '英', '华', '慧', '巧', '美', '娜', '静', '淑', 
            '惠', '珠', '翠', '雅', '芝', '玉', '萍', '红', '娥', '玲', 
            '芬', '芳', '燕', '彩', '春', '菊', '兰', '凤', '洁', '梅', 
            '琳', '素', '云', '莲', '真', '环', '雪', '荣', '爱', '妹', 
            '霞', '香', '月', '莺', '媛', '艳', '瑞', '凡', '佳', '嘉'
        ],
        // 50 Double Character Names
        double: [
            '梦洁', '梦柏', '雅柏', '静香', '诗涵', '雅静', '雅淳', '雨嘉', '明美', '可馨', 
            '惠茜', '漫妮', '香茹', '月婵', '嫦曦', '凌薇', '美莲', '雅娜', '依娜', '雅芙', 
            '雨婷', '怡香', '珺瑶', '梦瑶', '婉婷', '睿婕', '雅琳', '静琪', '彦妮', '馨蕊', 
            '静宸', '雪慧', '淑颖', '乐姗', '玥婷', '芸萱', '馨彤', '沛玲', '语嫣', '凌菲', 
            '羽馨', '靖瑶', '瑾萱', '欣妍', '玉珍', '茹雪', '正梅', '美琳', '思雨', '晓萱'
        ]
    },
    hairColors: ['黑色', '棕色', '金色', '银灰', '红色', '地中海', '光头', '挑染']
};

export const getRandomTrait = (): string => {
    const keys = Object.keys(TRAITS);
    return keys[Math.floor(Math.random() * keys.length)];
};

export const overrideTraits = (newTraits: Record<string, TraitDef>) => {
    Object.assign(TRAITS, newTraits);
};

export const overridePersonalities = (newPersonalities: Record<string, PersonalityDef>) => {
    Object.assign(PERSONALITY_DEFS, newPersonalities);
};
