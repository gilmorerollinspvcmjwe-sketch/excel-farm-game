
import { DialectDef, LifeGoalDef, NarrativeTriggerDef, RelationshipDef } from '../type/narrative';

// --- 1. DIALECTS (Language Styles) ---
export const DIALECTS: Record<string, DialectDef> = {
    'NE_CN': { id: 'NE_CN', name: '东北豪爽', promptSnippet: '说话带东北大碴子味，多用“哎呀妈呀”、“干仗”、“贼好”，语气热络且幽默。' },
    'CANTO_CN': { id: 'CANTO_CN', name: '港式粤语', promptSnippet: '夹杂中英文，多用“唔该”、“射波”、“顶唔顺”，语气像老派港片里的打工人。' },
    'SICHUAN_CN': { id: 'SICHUAN_CN', name: '川渝麻辣', promptSnippet: '多用“要得”、“安逸”、“巴适得板”，语气火辣直接，带点调侃。' },
    'SH_CN': { id: 'SH_CN', name: '吴依软语', promptSnippet: '语气考究、精明，夹杂“阿拉”、“伐晓得”，对细节很挑剔。' },
    'TW_CN': { id: 'TW_CN', name: '台式机车', promptSnippet: '多用语气词“诶”、“机车咧”、“真的假的”，语气软糯但带点小抱怨。' },
    'CORP_BS': { id: 'CORP_BS', name: '大厂黑话', promptSnippet: '多用“赋能”、“对齐”、“闭环”、“抓手”，语气专业且虚伪。' },
    'GEN_Z': { id: 'GEN_Z', name: '00后抽象', promptSnippet: '多用“瑞思拜”、“绝绝子”、“CPU我”，语气跳跃，情绪非常外露。' },
    'JIANGHU': { id: 'JIANGHU', name: '武侠豪杰', promptSnippet: '自称“草民”或“某某”，多用“少侠”、“切磋”、“江湖救急”，语气侠义。' },
    'CYBER': { id: 'CYBER', name: '赛博朋克', promptSnippet: '多用“协议”、“延迟”、“非法指令”，语气冰冷且带点反社会倾向。' },
    'SHAKESPEARE': { id: 'SHAKESPEARE', name: '咏叹戏剧', promptSnippet: '词藻华丽夸张，多用“啊！”、“命运呵”，语气像在舞台上朗诵。' },
    'ROBOT': { id: 'ROBOT', name: '机械呆板', promptSnippet: '说话像程序输出：“错误：体力不足。建议：关机重启。状态：执行中。”' },
    'TSUNDERE': { id: 'TSUNDERE', name: '傲娇属性', promptSnippet: '语气倔强：“哼，才不是为了帮你才努力的呢！”，说话带“哈？”。' },
    'FORMAL_CN': { id: 'FORMAL_CN', name: '文绉绉', promptSnippet: '多用四字成语或古文辞藻，语气端庄、严谨。' },
    'SLACKER': { id: 'SLACKER', name: '极度丧/废', promptSnippet: '多用“躺平”、“算了”、“无所谓”，语气极其消极且渴望下班。' },
    'FANATIC': { id: 'FANATIC', name: '狂热信徒', promptSnippet: '对老板极度崇拜，称老板为“圣光”，语气高亢且忠诚得可怕。' },
    'OTA': { id: 'OTA', name: '二次元宅', promptSnippet: '语气带翻译腔，多用“既然你诚心诚意地发问了”、“搜嘎”。' },
    'ACADEMIC': { id: 'ACADEMIC', name: '学院派', promptSnippet: '多用数据说话：“基于 80% 的概率，我认为此项工作具有可行性。”' },
    'KID': { id: 'KID', name: '童真幼稚', promptSnippet: '语气单纯，多用“糖果”、“大怪兽”，喜欢给工具起名字。' },
    'MYSTIC': { id: 'MYSTIC', name: '神棍神启', promptSnippet: '语气玄学：“我在这些麦穗里看到了未来的征兆...”' },
    'PEASANT': { id: 'PEASANT', name: '淳朴乡民', promptSnippet: '语气老实、勤恳，关注天气和庄稼，说话带点土话。' },
    'NORMAL': { id: 'NORMAL', name: '普通职员', promptSnippet: '语气正常，偶尔抱怨工作，关注薪水和午饭。' }
};

// --- 2. LIFE GOALS ---
export const LIFE_GOALS: Record<string, LifeGoalDef> = {
    'WEALTH': {
        id: 'WEALTH',
        name: '衣锦还乡',
        description: '累计获得工资达到 $10,000。',
        condition: { key: 'metrics.totalSalary', op: '>=', value: 10000 }
    },
    'MASTERY': {
        id: 'MASTERY',
        name: '一代宗师',
        description: '自身等级达到 20 级。',
        condition: { key: 'worker.rpg.level', op: '>=', value: 20 }
    },
    'GOURMET': {
        id: 'GOURMET',
        name: '寻味人间',
        description: '品尝过 10 种不同的高级料理/食材。',
        condition: { key: 'narrative.tastedFoods', op: 'LENGTH_GE', value: 10 }
    },
    'EXPLORER': {
        id: 'EXPLORER',
        name: '征服荒野',
        description: '成功完成 15 次副本探险。',
        condition: { key: 'narrative.stats.expeditionsCompleted', op: '>=', value: 15 }
    },
    'ARCHITECT': {
        id: 'ARCHITECT',
        name: '大兴土木',
        description: '参与建设或升级 10 座建筑。',
        condition: { key: 'narrative.stats.buildingsBuilt', op: '>=', value: 10 }
    },
    'SOCIAL': {
        id: 'SOCIAL',
        name: '高朋满座',
        description: '拥有 3 个以上的朋友(或死对头)关系。',
        condition: { key: 'narrative.relationships', op: 'LENGTH_GE', value: 3 }
    },
    'COLLECTOR': {
        id: 'COLLECTOR',
        name: '收藏名家',
        description: '为农场贡献 1 件传说级(Legendary)资产。',
        condition: { key: 'narrative.stats.artifactsFound', op: '>=', value: 1 }
    },
    'RETENTION': {
        id: 'RETENTION',
        name: '逃离过去',
        description: '在农场工作满 100 天，寻求安稳。',
        condition: { key: 'worker.daysEmployed', op: '>=', value: 100 }
    }
};

// --- 3. RELATIONSHIP TYPES ---
export const RELATIONSHIP_TYPES: Record<string, RelationshipDef> = {
    'HATE': { id: 'HATE', name: '宿命死对头', description: '互相看不顺眼', isPositive: false, effects: { moodMod: 0.8, efficiencyMod: 1.1 } },
    'RESPECT': { id: 'RESPECT', name: '职场导师', description: '传授经验', isPositive: true, effects: { efficiencyMod: 1.05 } },
    'LOVE': { id: 'LOVE', name: '秘密恋人', description: '偷偷关注', isPositive: true, effects: { moodMod: 1.2 } },
    'BOND': { id: 'BOND', name: '酒肉损友', description: '一起摸鱼', isPositive: true, effects: { moodMod: 1.1, efficiencyMod: 0.9 } },
    'DEBT': { id: 'DEBT', name: '金钱借贷', description: '欠钱的是大爷', isPositive: false, effects: { moodMod: 0.7 } }
};

// --- 4. STORY CONTENT MAPPING (For UI) ---
export const STORY_CONTENT: Record<string, { title: string, desc: string }> = {
    'STORY_FIRST_WEEK': { title: '初来乍到', desc: '入职的第一周，对这个新环境既陌生又充满好奇。' },
    'STORY_FIRST_POT_GOLD': { title: '第一桶金', desc: '看着工资卡上的数字，感觉离梦想又近了一步。' },
    'GOAL_COMPLETE_WEALTH': { title: '达成：衣锦还乡', desc: '终于攒够了钱，是时候考虑买辆拖拉机了？' },
    'GOAL_COMPLETE_MASTERY': { title: '达成：一代宗师', desc: '在工作中领悟了至高奥义。' },
    'GOAL_COMPLETE_GOURMET': { title: '达成：寻味人间', desc: '吃遍了食堂的所有黑暗料理和珍馐。' },
    'GOAL_COMPLETE_EXPLORER': { title: '达成：征服荒野', desc: '外面的世界很危险，但我已经习惯了。' },
    'GOAL_COMPLETE_ARCHITECT': { title: '达成：大兴土木', desc: '看着一栋栋建筑拔地而起，心中充满自豪。' },
    'GOAL_COMPLETE_SOCIAL': { title: '达成：高朋满座', desc: '在这里认识了许多有趣（或讨厌）的人。' },
    'GOAL_COMPLETE_COLLECTOR': { title: '达成：收藏名家', desc: '找到了一件传说中的宝物！' },
    'GOAL_COMPLETE_RETENTION': { title: '达成：逃离过去', desc: '一百天了，这里或许真的可以称之为“家”。' }
};

// --- 5. NARRATIVE TRIGGERS (The Script) ---
export const NARRATIVE_TRIGGERS: NarrativeTriggerDef[] = [
    {
        id: 'TRIGGER_FIRST_WEEK',
        name: '初入职场',
        oncePerWorker: true,
        conditions: {
            logic: 'AND',
            checks: [
                { key: 'worker.daysEmployed', op: '==', value: 7 }
            ]
        },
        outcomes: {
            unlockFragment: 'STORY_FIRST_WEEK',
            showBubble: '这周感觉过得好慢啊...'
        }
    },
    {
        id: 'TRIGGER_WEALTH_REVEAL',
        name: '初尝财富',
        oncePerWorker: true,
        conditions: {
            logic: 'AND',
            checks: [
                { key: 'metrics.totalSalary', op: '>=', value: 1000 },
                { key: 'worker.mood', op: '>=', value: 80 }
            ]
        },
        outcomes: {
            unlockFragment: 'STORY_FIRST_POT_GOLD',
            aiContext: 'EXCITED',
            showBubble: '老板！离我的法拉利又近了一步！'
        }
    },
    {
        id: 'TRIGGER_BURNOUT_WARNING',
        name: '崩溃边缘',
        conditions: {
            logic: 'AND',
            checks: [
                { key: 'worker.mood', op: '<', value: 20 },
                { key: 'worker.consecutiveWorkDays', op: '>', value: 5 }
            ]
        },
        outcomes: {
            aiContext: 'DEPRESSED',
            showBubble: '我真的...真的不想干了...'
        }
    }
];
