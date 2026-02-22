/**
 * 游客生成系统
 * 
 * [设计原则]
 * 游客 = 未被招募的员工
 * 完全复用员工生成逻辑，使用相同的命名、特质、性格、RPG系统
 */

import { 
    VisitorData, 
    VisitorActivity,
    AttractionParams,
    VisitorGenerationResult
} from '../../type/visitor';
import { GameState } from '../../type/state';
import { WorkerRarity, WorkerProfile, SeasonType } from '../../types';
import { 
    DEFAULT_VISITOR_CONFIG, 
    RARITY_CONFIG,
    STAY_DAYS_CONFIG
} from '../../config/visitorConfig';
import { BIO_DATA, getRandomTrait, PERSONALITY_DEFS } from '../../data/traits';
import { calculateMaxSatiety, getRandomPersonality, getRandomFood } from '../workers/utils';
import { createInitialRPGData } from '../rpg/rpgSystem';
import { DIALECTS, LIFE_GOALS } from '../../data/narrativeData';

const pickRandom = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

/**
 * 生成每日游客
 * @param state 游戏状态
 * @param currentDay 当前天数
 * @returns 生成结果
 */
export function generateDailyVisitors(
    state: GameState,
    currentDay: number
): VisitorGenerationResult {
    const visitors: VisitorData[] = [];
    const logs: string[] = [];
    
    // 计算区域吸引力
    const attraction = calculateAttraction(state);
    
    // 计算应生成游客数量
    const visitorCount = calculateVisitorCount(attraction);
    
    // 生成游客 - 复用员工生成逻辑
    for (let i = 0; i < visitorCount; i++) {
        const visitor = generateSingleVisitor(currentDay);
        visitors.push(visitor);
        logs.push(`新游客到访: ${visitor.name} (${visitor.rarity})`);
    }
    
    if (visitors.length > 0) {
        logs.push(`今日共到访 ${visitors.length} 位游客`);
    }
    
    return { visitors, logs };
}

/**
 * 生成单个游客 - 完全复用员工生成逻辑
 * @param currentDay 当前天数
 * @returns 游客数据
 */
export function generateSingleVisitor(currentDay: number): VisitorData {
    // 1. 抽取稀有度（复用员工稀有度逻辑）
    const rarity = rollRarity();
    const config = RARITY_CONFIG[rarity];
    
    // 2. 生成基础信息 - 复用BIO_DATA命名系统
    const gender = Math.random() > 0.5 ? '男' : '女';
    const surname = pickRandom(BIO_DATA.surnames);
    
    const isDoubleName = Math.random() > 0.5;
    const namePool = gender === '男' 
        ? (isDoubleName ? BIO_DATA.male.double : BIO_DATA.male.single)
        : (isDoubleName ? BIO_DATA.female.double : BIO_DATA.female.single);
    
    const givenName = pickRandom(namePool);
    const name = `${surname}${givenName}`;
    
    const age = Math.floor(Math.random() * (55 - 18) + 18);
    const height = gender === '男' ? Math.floor(Math.random() * (190 - 165) + 165) : Math.floor(Math.random() * (175 - 150) + 150);
    const weight = Math.floor((height - 100) * (Math.random() * 0.4 + 0.8));
    const hairColor = BIO_DATA.hairColors[Math.floor(Math.random() * BIO_DATA.hairColors.length)];
    
    // 生日逻辑
    const seasons: SeasonType[] = [SeasonType.SPRING, SeasonType.SUMMER, SeasonType.AUTUMN, SeasonType.WINTER];
    const birthday = {
        season: pickRandom(seasons),
        day: Math.floor(Math.random() * 10) + 1
    };

    // 3. 特质 - 复用getRandomTrait
    let minTraits = 0;
    if (rarity === 'UR') minTraits = 3;
    else if (rarity === 'SSR') minTraits = 2;
    else if (rarity === 'SR') minTraits = 1;

    const maxTraits = rarity === 'R' ? 1 : rarity === 'SR' ? 2 : rarity === 'SSR' ? 3 : 4;
    const traitCount = Math.floor(Math.random() * (maxTraits - minTraits + 1)) + minTraits;
    const traits: string[] = [];
    while(traits.length < traitCount) {
        const t = getRandomTrait();
        if (!traits.includes(t)) traits.push(t);
    }

    const maxSatiety = calculateMaxSatiety(traits);
    
    // 4. 起始等级
    const startLevel = Math.floor(Math.random() * config.startLevel) + 1;
    
    // 5. 招募成本计算（复用员工逻辑）
    const rarityCost = rarity === 'UR' ? 2000 : (rarity === 'SSR' ? 800 : (rarity === 'SR' ? 300 : 0));
    const levelCost = (startLevel - 1) * 50;
    const recruitCost = 100 + rarityCost + levelCost + (traits.length * 50) + Math.floor(Math.random() * 20);

    // 6. RPG数据 - 复用createInitialRPGData
    const rpgData = createInitialRPGData('NOVICE');
    rpgData.level = startLevel;
    rpgData.pendingPoints = (startLevel - 1) * 2;

    // 7. 性格 - 复用getRandomPersonality
    const personality = getRandomPersonality();
    
    // 8. 生成WorkerProfile（MBTI、简历等）
    const profile = generateVisitorProfile(personality, traits, rpgData, age);

    // 9. 叙事数据
    const dialectKeys = Object.keys(DIALECTS);
    const goalKeys = Object.keys(LIFE_GOALS);
    const styleId = dialectKeys[Math.floor(Math.random() * dialectKeys.length)];
    const lifeGoalId = goalKeys[Math.floor(Math.random() * goalKeys.length)];

    // 10. 生成停留天数
    const maxStayDays = generateStayDays(rarity);

    // 构建VisitorData - 扩展WorkerData
    const visitor: VisitorData = {
        // WorkerData基础字段
        id: `visitor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name,
        assignedCellId: null,
        homeCellId: null,
        personality,
        rarity: rarity as WorkerRarity,
        profile,
        gender,
        age,
        birthday,
        height,
        weight,
        hairColor,
        traits,
        recruitCost,
        avatarRef: Math.floor(Math.random() * 39) + 1,
        stamina: 10 + (Math.floor(startLevel/2)),
        maxStamina: 10 + (Math.floor(startLevel/2)),
        satiety: maxSatiety,
        maxSatiety: maxSatiety,
        starvationDays: 0,
        health: 100,
        maxHealth: 100,
        mood: 80,
        consecutiveWorkDays: 0,
        daysEmployed: 0,
        status: 'ACTIVE',
        favoriteFood: getRandomFood(),
        likedTags: [],
        dislikedTags: [],
        diaryHistory: [{ day: currentDay, content: "来到农场旅游，期待美好的体验。" }],
        statHistory: [],
        rpg: rpgData,
        narrative: {
            styleId,
            lifeGoalId,
            unlockedFragments: [],
            triggerHistory: [],
            relationships: {},
            following: [],
            lifeGoalProgress: 0,
            tastedFoods: [],
            stats: {
                buildingsBuilt: 0,
                expeditionsCompleted: 0,
                artifactsFound: 0
            }
        },
        
        // VisitorData特有字段
        currentLocation: null,
        satisfaction: DEFAULT_VISITOR_CONFIG.satisfaction.baseSatisfaction,
        moneySpent: 0,
        itemsPurchased: 0,
        stayDays: 0,
        maxStayDays,
        isRecruitable: false,
        currentActivity: 'ARRIVING',
        activityTimer: 0,
        pathQueue: [],
        visitDate: currentDay,
        lastInteractionDay: currentDay
    };

    return visitor;
}

/**
 * 生成游客档案（MBTI、简历等）
 * 复用员工档案生成逻辑
 */
function generateVisitorProfile(
    personality: string, 
    traits: string[], 
    rpg: any,
    age: number
): WorkerProfile {
    // MBTI从性格定义中获取
    const def = PERSONALITY_DEFS[personality];
    const options = def?.mbtiOptions && def.mbtiOptions.length > 0 
        ? def.mbtiOptions 
        : ['ISTJ', 'ISFJ', 'ESTJ', 'ESFJ'];
    
    const mbti = pickRandom(options) + (Math.random() > 0.5 ? '-A' : '-T');

    // 生成简历（简化版，游客没有工作经历）
    const pastJobs = [];
    if (age > 25) {
        pastJobs.push({
            company: '前雇主',
            title: '普通职员',
            duration: `${Math.floor((age - 20) / 2)}年`,
            desc: '在寻找新机会时来到农场旅游。'
        });
    }

    return {
        mbti,
        bio: {
            pastJobs,
            leaveReason: '希望在农场放松身心，寻找工作机会。',
            motto: '生活不止眼前的苟且，还有诗和远方。',
            secrets: [],
            backstory: [],
            isFallback: true
        }
    };
}

/**
 * 抽取稀有度 - 复用员工稀有度概率
 * @returns 稀有度
 */
export function rollRarity(): string {
    const rand = Math.random();
    
    if (rand < DEFAULT_VISITOR_CONFIG.rarity.UR) return 'UR';
    if (rand < DEFAULT_VISITOR_CONFIG.rarity.UR + DEFAULT_VISITOR_CONFIG.rarity.SSR) return 'SSR';
    if (rand < DEFAULT_VISITOR_CONFIG.rarity.UR + DEFAULT_VISITOR_CONFIG.rarity.SSR + DEFAULT_VISITOR_CONFIG.rarity.SR) return 'SR';
    return 'R';
}

/**
 * 生成停留天数
 * @param rarity 稀有度
 * @returns 停留天数
 */
function generateStayDays(rarity: string): number {
    const baseDays = Math.floor(
        Math.random() * (STAY_DAYS_CONFIG.max - STAY_DAYS_CONFIG.min + 1)
    ) + STAY_DAYS_CONFIG.min;
    
    const bonus = STAY_DAYS_CONFIG.rarityBonus[rarity as keyof typeof STAY_DAYS_CONFIG.rarityBonus] || 0;
    return baseDays + bonus;
}

/**
 * 计算区域吸引力
 * @param state 游戏状态
 * @returns 吸引力参数
 */
export function calculateAttraction(state: GameState): AttractionParams {
    const infrastructureScore = calculateInfrastructureScore(state);
    const beautyScore = calculateBeautyScore(state);
    const serviceQuality = calculateServiceQuality(state);
    
    return {
        infrastructureScore,
        beautyScore,
        serviceQuality
    };
}

/**
 * 计算应生成游客数量
 * @param attraction 吸引力参数
 * @returns 游客数量
 */
export function calculateVisitorCount(attraction: AttractionParams): number {
    const config = DEFAULT_VISITOR_CONFIG.generation;
    
    let count = config.baseVisitorCount;
    
    // 基础设施加成
    count *= (1 + attraction.infrastructureScore * config.infrastructureMultiplier);
    
    // 美观度加成
    count *= (1 + attraction.beautyScore * config.beautyMultiplier);
    
    // 随机波动 ±20%
    const randomFactor = 0.8 + Math.random() * 0.4;
    count *= randomFactor;
    
    return Math.floor(Math.max(0, Math.min(count, config.maxVisitorsPerDay)));
}

/**
 * 计算基础设施评分
 * @param state 游戏状态
 * @returns 评分 0-100
 */
function calculateInfrastructureScore(state: GameState): number {
    let score = 0;
    let buildingCount = 0;
    
    for (const row of state.grid) {
        for (const cell of row) {
            if (cell && cell.type !== 'EMPTY') {
                buildingCount++;
                if (cell.type.includes('HOTEL')) score += 5;
                if (cell.type.includes('RESTAURANT')) score += 3;
                if (cell.type.includes('SHOP')) score += 2;
            }
        }
    }
    
    return Math.min(100, score / Math.max(1, buildingCount) * 10);
}

/**
 * 计算美观评分
 * @param state 游戏状态
 * @returns 评分 0-100
 */
function calculateBeautyScore(state: GameState): number {
    let score = 30;
    
    for (const row of state.grid) {
        for (const cell of row) {
            if (cell) {
                if (cell.type.includes('DECORATION')) score += 2;
                if (cell.type.includes('TREE')) score += 1;
                if (cell.type.includes('FLOWER')) score += 1;
            }
        }
    }
    
    return Math.min(100, score);
}

/**
 * 计算服务质量
 * @param state 游戏状态
 * @returns 评分 0-100
 */
function calculateServiceQuality(state: GameState): number {
    let totalQuality = 0;
    let serviceBuildingCount = 0;
    
    for (const row of state.grid) {
        for (const cell of row) {
            if (cell && (cell.type.includes('HOTEL') || cell.type.includes('RESTAURANT'))) {
                serviceBuildingCount++;
                const level = cell.level || 1;
                totalQuality += 40 + level * 10;
            }
        }
    }
    
    return serviceBuildingCount > 0 ? totalQuality / serviceBuildingCount : 50;
}
