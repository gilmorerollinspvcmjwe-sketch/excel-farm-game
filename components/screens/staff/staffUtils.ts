
import { WorkerData, WorkerRarity, CellData } from '../../../types';
import { BUILDINGS } from '../../../data/gameData';

export const RARITY_COLORS: Record<WorkerRarity, string> = {
    'R': 'bg-green-100 text-green-700 border-green-200',
    'SR': 'bg-purple-100 text-purple-700 border-purple-200',
    'SSR': 'bg-yellow-100 text-yellow-700 border-yellow-200 ring-1 ring-yellow-300',
    'UR': 'bg-red-100 text-red-700 border-red-200 ring-1 ring-red-300 shadow-sm'
};

export const ATTRIBUTE_MAP: Record<string, { label: string, formula: string }> = {
    str: { label: '力量', formula: '每5点-1重体活消耗 / 每点+2攻击' },
    vit: { label: '体质', formula: '每2点+1体力上限 / 每点+10生命' },
    dex: { label: '技巧', formula: '每5点-1精细活消耗 / 每点+0.5命中' },
    agi: { label: '敏捷', formula: '每点 +1.5 行动速度 / +0.5 闪避' },
    int: { label: '智力', formula: '每点 +2 魔法攻击 / +1 魔法防御' },
    luk: { label: '幸运', formula: '每点 +0.1 暴击 / +0.1 闪避' }
};

export const ATTR_NAME_CN: Record<string, string> = {
    str: '力量', vit: '体质', dex: '技巧', agi: '敏捷', int: '智力', luk: '幸运',
    hp: '生命', maxHp: '生命上限', atk: '攻击力', def: '防御力', matk: '魔法攻击', mdef: '魔法防御',
    spd: '行动速度', hitRate: '命中率', dodgeRate: '闪避率'
};

export const getStatusLight = (worker: WorkerData) => {
    if (worker.status !== 'ACTIVE' || worker.health < 30 || worker.satiety < 3) return 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]';
    if (worker.stamina < 3 || worker.satiety < 8 || worker.mood < 40) return 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]';
    return 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]';
};

export const getBarColor = (val: number, max: number) => {
    const pct = val / (max || 1);
    if (pct >= 0.7) return "bg-green-500";
    if (pct > 0.3) return "bg-amber-500";
    return "bg-red-500";
};

export const getJobName = (worker: WorkerData, grid: CellData[][]) => {
    if (!worker.assignedCellId) return "待命";
    if (worker.assignedCellId === 'EXPEDITION') return "探险中";
    for (const row of grid) {
        for (const cell of row) {
            if (cell.id === worker.assignedCellId) return BUILDINGS[cell.type]?.name || '野外';
        }
    }
    return "未知岗位";
};

export const getLogBarColor = (type: string, change: number) => {
    if (type === 'EQUIP') return 'bg-purple-500';
    if (type === 'SALARY') return 'bg-yellow-500';
    if (change > 0) return 'bg-green-500';
    if (change < 0) return 'bg-red-500';
    return 'bg-slate-400';
};

export const getLogTypeStyle = (type: string, change: number) => {
    if (type === 'EQUIP') return 'bg-purple-100 text-purple-700';
    if (type === 'SALARY') return 'bg-yellow-100 text-yellow-700';
    if (change > 0) return 'bg-green-100 text-green-700';
    if (change < 0) return 'bg-red-100 text-red-700';
    return 'bg-slate-100 text-slate-700';
};

export const getTypeName = (type: string) => {
    const map: Record<string, string> = {
        'HEALTH': '健康',
        'MOOD': '心情',
        'STAMINA': '体力',
        'SATIETY': '饱食',
        'EQUIP': '装备',
        'SALARY': '薪资'
    };
    return map[type] || type;
};
