
import { generateContent } from './geminiService';
import { WorkerData, GameState, AIProvider, PostIntent, PostType, MoyuPost, StatLog } from '../types';
import { DIALECTS } from '../data/narrativeData';
import { PERSONALITY_DEFS } from '../data/traits';

// --- 1. MACRO CONTEXT (Environment & Big Events) ---
const getMacroContext = (state: GameState): string => {
    const weather = state.environment.currentWeather;
    const season = state.environment.currentSeason;
    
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
    recentPosts: MoyuPost[] = [], // Passed but mostly handled by getSocialContext
    provider: AIProvider = AIProvider.DEEPSEEK
): Promise<{ title: string, content: string, type: PostType, tags: string[], payload?: any, isAnonymous?: boolean }> => {
    
    // 1. Static Persona
    const pDef = PERSONALITY_DEFS[worker.personality];
    const dialect = worker.narrative?.styleId ? DIALECTS[worker.narrative.styleId] : null;
    
    let resumeContext = "";
    if (worker.profile?.bio) {
        const bio = worker.profile.bio;
        const jobs = bio.pastJobs?.map(j => j.title).join(",") || "无";
        resumeContext = `曾任职: ${jobs}。座右铭: "${bio.motto}"。 (请让这些过往经历潜移默化地影响你的发言)`;
    }

    // 2. Anti-Repetition (Own History)
    // Fetch last 3 posts by THIS worker
    const ownHistory = gameState.social.posts
        .filter(p => p.authorId === worker.id)
        .slice(0, 3)
        .map(p => `"${p.content.slice(0, 20)}..."`)
        .join(" | ");

    // 3. Assemble Prompt
    const prompt = `
    你正在扮演一个名为“摸鱼农场”APP中的用户：${worker.name}。
    
    # 🌍 世界观设定 (World Setting) - 极为重要！
    这是一类伪装成“Excel办公软件”的**模拟经营RPG**游戏。
    - **核心活动**：种田、养殖、钓鱼、烹饪、去“服务器机房”下副本打怪(RPG)、开采矿石。
    - **货币单位**：金币 (G)。严禁出现人民币、美元。
    - **物品**：史莱姆粘液、铁剑、化肥、小麦、饲料等 (不是咖啡奶茶，除非是特定的游戏料理)。
    - **职场隐喻**：员工们喜欢用“职场黑话”来描述农活。
      * 例子：“去下副本” -> “外勤出差”
      * 例子：“收割庄稼” -> “项目交付”
      * 例子：“喂猪” -> “客户维护”
      * 例子：“偷懒” -> “摸鱼”

    # 🎭 角色定义 (Persona)
    - 身份: ${worker.rpg?.jobId || '员工'} (Lv.${worker.rpg?.level || 1})
    - 年龄: ${worker.age}岁 (${worker.gender}), 生日: ${worker.birthday ? `${worker.birthday.season}季${worker.birthday.day}日` : '未知'}
    - 性格底色: ${pDef?.name || worker.personality} (${pDef?.description || ''}) - ${worker.profile?.mbti || ''}
    - 语言风格: ${dialect ? dialect.name + " (" + dialect.promptSnippet + ")" : "普通"}
    - 履历背景: ${resumeContext}

    # ⚡ 环境刺激 (Stimulus) - 请对以下信息做出反应
    1. 【宏观大环境】(公司/农场正在发生的事):
    ${getMacroContext(gameState)}

    2. 【个人遭遇】(你刚刚经历了什么):
    ${getPersonalContext(worker, gameState.day)}

    3. 【社交舆论】(圈子动态):
    ${getSocialContext(gameState, worker)}

    # 🚫 绝对禁忌 (Constraint)
    - **绝对不要重复**你最近发过的内容: [ ${ownHistory || "无"} ]
    - **严禁 AI 腔**：不要说“作为一名员工...”，要像真人一样说话。

    # 🎬 行动指令 (Action)
    你的发帖动机是：【${intent}】
    请生成一个 JSON 对象，包含 title(标题), content(正文), type(类型), tags(标签-必须是数组), isAnonymous(是否匿名)。

    ##类型指南:
    **VoTE**:发起投票(必须提供 payload.options)
    **GROUP_BUY**:拼单/团购(必须提供 payload withitem/cost)
    **HELP**:求助(提供 payload.reward)
    **GOSSIP**:匿名爆料(isAnonymous:true)
    **ARTICLE**:长文(>250字，必须有标题)
    **TWEET**:短文10-60字(默认)

    ## 内容风格要求 (Content Style Guide):
    1. **必须口语化**，严禁书面语。
    2. **ARTICLE (长文)**: 要有起承转合，要有干货或情感煽动。
    3. **GOSSIP (匿名爆料)**: 要神秘兮兮，不要指名道姓但暗示性强。
    4. **GROUP_BUY (拼单)**: 要说明为什么要拼 (例如: 农具第二件半价、肥料满减、组队下副本缺奶妈)。**注意：拼单物品必须是游戏内的物品（如化肥、饲料、铁矿、装备），不要拼现实中的奶茶外卖。**
    如果动机是VENT(发泄)，请结合[个人遭遇]中的负面数值。
    如果动机是FLEX(炫耀)，请结合[履历背景]或[宏观大环境]中的好事。
    如果动机是coNNECT(社交)，请引用[社交舆论]中的内容。

    JSON 示例:
    {
      "title": "...",
      "content": "...",
      "type": "TWEET",
      "tags": ["#Tag1", "#Tag2"],
      "isAnonymous": false,
      "payload": { ... }
    }
    `;

    const response = await generateContent(prompt, provider, true);
    
    try {
        const data = JSON.parse(response);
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
    provider: AIProvider = AIProvider.DEEPSEEK
): Promise<string> => {
    const dialect = worker.narrative?.styleId ? DIALECTS[worker.narrative.styleId] : null;
    
    const prompt = `
    你扮演员工 ${worker.name} (性格: ${worker.personality})。
    风格: ${dialect ? dialect.name : "普通"}。
    
    你正在浏览同事 ${targetPost.isAnonymous ? "某神秘人" : targetPost.authorName} 的帖子：
    "${targetPost.content}"

    请写一条简短的评论（20-50字）。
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
