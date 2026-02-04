
import { generateContent, safeParseJSON } from './geminiService';
import { WorkerData, GameState, AIProvider, PostIntent, PostType, MoyuPost, StatLog, SeasonType, WeatherType } from '../types';
import { DIALECTS } from '../data/narrativeData';
import { PERSONALITY_DEFS } from '../data/traits';
import { getWeatherName, getSeasonName } from '../systems/environmentSystem';

const JOB_NAMES: Record<string, string> = {
    'NOVICE': '见习员工',
    'FARMER': '初级农夫',
    'WARRIOR': '保安',
    'ROGUE': '采购员',
    'SCHOLAR': '研究员'
};

// --- 1. MACRO CONTEXT (Environment & Big Events) ---
const getMacroContext = (state: GameState): string => {
    const weather = getWeatherName(state.environment.currentWeather);
    const season = getSeasonName(state.environment.currentSeason);
    
    // Financial Status
    let financial = "公司运营状况一般";
    if (state.resources.gold > 5000) financial = "公司非常富有，老板可能在挥霍";
    if (state.resources.gold < 100) financial = "公司濒临破产，工资可能发不出来";

    // Big Events (Last 10 logs filtered for critical/success)
    const significantLogs = state.logs
        .slice(0, 15)
        .filter(l => l.type === 'system' && (l.severity === 'critical' || l.severity === 'success'))
        .map(l => `- Day ${l.timestamp}: ${l.message}`);

    return `
    - 季节/天气: ${season} / ${weather}
    - 财务: ${financial} (货币单位: 金币/G)
    - 近期大新闻:
    ${significantLogs.length > 0 ? significantLogs.join('\n') : "    (无大事发生)"}
    `;
};

// --- 2. PERSONAL CONTEXT (Stats & Diary) ---
const getPersonalContext = (worker: WorkerData, day: number): string => {
    // A. Physical State
    let status = [];
    if (worker.health < 50) status.push(`身体很差 (生命: ${worker.health}%)`);
    if (worker.satiety < 10) status.push(`极度饥饿 (饱食: ${worker.satiety})`);
    if (worker.mood < 30) status.push(`心情极差`);
    else if (worker.mood > 90) status.push(`心情极好`);
    
    // B. Recent Stat Shocks (From StatHistory)
    // Filter logs from today or yesterday that had big impact
    const recentShocks = worker.statHistory
        .filter(l => (day - l.day) <= 1 && Math.abs(l.change) >= 5)
        .map(l => `- ${l.reason} (${l.change > 0 ? '+' : ''}${l.change} ${l.type})`);

    // C. Inner Monologue (Last Diary)
    const lastDiary = worker.diaryHistory[0]?.content || "发呆中...";

    return `
    - 生理状态: ${status.join(', ') || '正常'}
    - 近期冲击(刺激源):
    ${recentShocks.length > 0 ? recentShocks.join('\n') : "    (生活平淡)"}
    - 内心独白(上一篇日记): "${lastDiary}" (可参考此想法，也可口是心非)
    `;
};

// --- 3. SOCIAL CONTEXT (Following & Trending) ---
const getSocialContext = (state: GameState, worker: WorkerData): string => {
    const following = worker.narrative?.following || [];
    const relationships = worker.narrative?.relationships || {};

    // A. Posts from Following list (excluding Player to avoid licking)
    const followingPosts = state.social.posts
        .filter(p => following.includes(p.authorId) && !p.isAnonymous && p.authorId !== 'PLAYER') 
        .slice(0, 3)
        .map(p => {
            const rel = relationships[p.authorId];
            const relType = rel ? `[关系:${rel.type}]` : '';
            return `- ${p.authorName}${relType}: "${p.content.slice(0, 30)}..."`;
        });

    // B. Trending
    const trending = state.social.trending.length > 0 
        ? state.social.trending.map(t => t.keyword).join(', ') 
        : "无";

    return `
    - 热门话题: ${trending}
    - 关注人的动态:
    ${followingPosts.length > 0 ? followingPosts.join('\n') : "    (朋友圈很安静)"}
    `;
};

// --- 4. MAIN BUILDER ---
export const generateMoyuPost = async (
    worker: WorkerData, 
    gameState: GameState, 
    intent: PostIntent, 
    recentPosts: MoyuPost[] = [], 
    provider: AIProvider = AIProvider.DEEPSEEK,
    forcedType?: PostType 
): Promise<{ title: string, content: string, type: PostType, tags: string[], payload?: any, isAnonymous?: boolean }> => {
    
    // 1. Static Persona
    const pDef = PERSONALITY_DEFS[worker.personality];
    const personalityName = pDef?.name || worker.personality;
    const dialect = worker.narrative?.styleId ? DIALECTS[worker.narrative.styleId] : null;
    const jobName = JOB_NAMES[worker.rpg?.jobId || 'NOVICE'] || worker.rpg?.jobId;
    
    let resumeContext = "";
    if (worker.profile?.bio) {
        const bio = worker.profile.bio;
        const jobs = bio.pastJobs?.map(j => j.title).join(",") || "无";
        resumeContext = `曾任职: ${jobs}。座右铭: "${bio.motto}"。 (请让这些过往经历潜移默化地影响你的发言)`;
    }

    // 2. Anti-Repetition (Own History)
    const ownHistory = gameState.social.posts
        .filter(p => p.authorId === worker.id)
        .slice(0, 3)
        .map(p => `"${p.content.slice(0, 20)}..."`)
        .join(" | ");

    // Check Birthday
    const isBirthday = worker.birthday?.season === gameState.environment.currentSeason && worker.birthday?.day === gameState.environment.seasonDay;
    const birthdayPrompt = isBirthday ? `\n    !!! 重要: 今天是你的生日！请发布一篇关于生日感言的贴子，感谢大家或感慨人生。必须包含"#生日快乐"标签。 !!!` : "";

    // 3. Assemble Prompt
    const prompt = `
    你正在扮演一个名为“摸鱼农场”APP中的用户：${worker.name}。
    
    # 🌍 世界观设定 (World Setting)
    这是一类伪装成“Excel办公软件”的**模拟经营RPG**游戏。
    - **核心活动**：种田、养殖、钓鱼、烹饪、去下副本打怪(RPG相关玩法)、开采矿石、建造、交易等。
    - **货币单位**：金币 (G)。严禁出现人民币、美元。
    - **物品**：各种农作物、动物、渔业产品、建筑物、矿石、rpg相关的材料装备武器图纸等 (你可以自由扩展这些物品种类)。

    # 🎭 角色定义 (Persona)
    - 身份: ${jobName} (Lv.${worker.rpg?.level || 1})
    - 年龄: ${worker.age}岁 (${worker.gender})
    - 性格底色: ${personalityName} (${pDef?.description || ''}) - ${worker.profile?.mbti || ''}
    - 语言风格: ${dialect ? dialect.name + " (" + dialect.promptSnippet + ")" : "普通"}
    - 履历背景: ${resumeContext}

    # ⚡ 环境刺激
    1. 【宏观大环境】: ${getMacroContext(gameState)}
    2. 【个人遭遇】: ${getPersonalContext(worker, gameState.day)}
    3. 【社交舆论】: ${getSocialContext(gameState, worker)}
    ${birthdayPrompt}

    # 🎬 行动指令 (Action)
    你的发帖动机是：【${intent}】
    系统强制要求你生成的帖子类型为：【${forcedType || "TWEET (日常)"}】

    请生成一个 JSON 对象。
    **注意：JSON 中的 "type" 字段必须等于 "${forcedType || 'TWEET'}"。**

    ## 核心类型指南 (Payload Requirements):
    1. **TWEET / GOSSIP / ARTICLE**: 仅需 content, title (Article需), tags.
    
    2. **GROUP_BUY (拼单)**: 
       - **必需字段**: payload.targetItem (String, 如"特级化肥", "进口种子", "屠龙宝刀碎好"), payload.cost (Number), payload.maxParticipants (Number, 2-6之间).
       - **内容要求**: 请**不要**拼奶茶/外卖。要拼农场物资、装备图纸、或者稀有材料。
       - 示例: "发现一批走私的【皇家史莱姆粘液】，50G一份，5人成团！"
       - 不要直接使用示例，示例只作为参考。
    
    3. **HELP (求助)**:
       - **必需字段**: payload.reward (Number).
       - **内容要求**: 遇到困难（如：没钱吃饭、打不过怪、地里长虫），悬赏求助。
       -不要直接使用示例，示例只作为参考。
    4. **VOTE (投票)**:
       - **必需字段**: payload.options (Array<String>, 2-4个简短选项).
       - **内容要求**: 发起一个关于农场生活或、日常工作甚至可以是八卦相关的投票。
       - 示例: { content: "中午食堂吃什么？", payload: { options: ["烤史莱姆", "土豆泥", "不吃了"] } }
       -不要直接使用示例，示例只作为参考。  
    JSON 示例结构:
    {
      "title": "...",
      "content": "...",
      "type": "${forcedType || 'TWEET'}",
      "tags": ["#Tag1"],
      "isAnonymous": ${forcedType === 'GOSSIP'},
      "payload": { 
          "targetItem": "...", "cost": 100, "maxParticipants": 5, "reward": 50, "options": ["A", "B"] 
      }
    }
    `;

    const response = await generateContent(prompt, provider, true);
    
    try {
        const data = safeParseJSON<any>(response); // Use safeParseJSON here
        let finalTitle = data.title;
        if (data.type === 'ARTICLE' && (!finalTitle || finalTitle === '无题')) {
            finalTitle = data.content.slice(0, 10) + '...';
        }

        return {
            title: finalTitle || "",
            content: data.content || "...",
            type: data.type || "TWEET",
            tags: Array.isArray(data.tags) ? data.tags : [], // Ensure array
            payload: data.payload,
            isAnonymous: data.isAnonymous
        };
    } catch (e) {
        console.error("Failed to generate social post", e);
        return {
            title: "",
            content: "今天天气不错...",
            type: "TWEET",
            tags: ["#日常"]
        };
    }
};

export const generateMoyuComment = async (
    worker: WorkerData,
    targetPost: MoyuPost,
    provider: AIProvider = AIProvider.DEEPSEEK,
    context?: string // New context param (e.g., "BIRTHDAY_WISH")
): Promise<string> => {
    const dialect = worker.narrative?.styleId ? DIALECTS[worker.narrative.styleId] : null;
    
    let specialInstruction = "";
    if (context === "BIRTHDAY_WISH") {
        specialInstruction = "这是一条生日祝福评论。请根据你的性格（比如傲娇、热情、冷淡）送上祝福。";
    }

    const prompt = `
    你扮演员工 ${worker.name} (性格: ${PERSONALITY_DEFS[worker.personality]?.name || worker.personality})。
    风格: ${dialect ? dialect.name : "普通"}。
    
    你正在浏览同事 ${targetPost.isAnonymous ? "某神秘人" : targetPost.authorName} 的帖子：
    "${targetPost.content}"
    
    ${specialInstruction}

    请写一条简短的评论（20字以内）。
    不要太客气，要符合你的性格（比如刺头可以怼，卷王可以鄙视，摸鱼怪可以哈哈）。
    直接返回评论内容。
    `;

    const text = await generateContent(prompt, provider);
    return text.trim() || "已阅。";
};

export const generateTrendingTitle = async (
    recentPosts: { content: string, tags: string[] }[],
    provider: AIProvider = AIProvider.DEEPSEEK
): Promise<string> => {
    if (recentPosts.length === 0) return "#摸鱼农场今日无事#";

    const snippets = recentPosts.map(p => p.content.slice(0, 30)).join("\n");
    const tags = recentPosts.flatMap(p => p.tags).join(", ");

    const prompt = `
    根据以下帖子生成一个简短的“热搜Hashtag” (10字内)。
    ${snippets}
    标签: ${tags}
    只返回Hashtag字符串。
    `;

    const text = await generateContent(prompt, provider);
    return text.trim().replace(/^#|#$/g, '') || "农场日常";
};
