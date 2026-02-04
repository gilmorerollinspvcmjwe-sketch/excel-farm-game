
import { generateContent } from './geminiService';
import { WorkerData, GameState, AIProvider, PostIntent, PostType, MoyuPost } from '../types';
import { DIALECTS } from '../data/narrativeData';
import { PERSONALITY_DEFS } from '../data/traits';

// Helper to build the rich context for the AI
const buildWorkerContext = (worker: WorkerData, gameState: GameState, intent: PostIntent, recentPosts: MoyuPost[]): string => {
    const pDef = PERSONALITY_DEFS[worker.personality];
    const dialect = worker.narrative?.styleId ? DIALECTS[worker.narrative.styleId] : null;
    
    // Extract recent relevant logs (last 3 days)
    const recentLogs = gameState.logs
        .slice(0, 10)
        .filter(l => l.workerId === worker.id || l.severity === 'critical')
        .map(l => `[Day ${l.timestamp}]: ${l.message}`)
        .join("\n");

    // Extract social context (what others are talking about)
    const socialContext = recentPosts.length > 0 
        ? recentPosts.slice(0, 3).map(p => `- ${p.authorName}: ${p.content.slice(0, 30)}...`).join("\n")
        : "暂无热门话题";

    // Extract OWN previous posts (Memory)
    const myHistory = gameState.social.posts
        .filter(p => p.authorId === worker.id)
        .slice(0, 5)
        .map(p => `"${p.content.slice(0, 20)}..."`)
        .join(", ");

    const financialStatus = gameState.resources.gold > 5000 ? "公司很有钱" : (gameState.resources.gold < 100 ? "公司快破产了" : "公司运营正常");
    const moodDesc = worker.mood > 80 ? "非常开心" : (worker.mood < 30 ? "极度愤怒" : "平静");
    const healthDesc = worker.health < 50 ? "身体抱恙" : "健康";

    // Conditional Resume Injection (Only for FLEX/REVEAL)
    let resumeContext = "";
    if ((intent === 'FLEX' || intent === 'REVEAL') && worker.profile?.bio) {
        const bio = worker.profile.bio;
        const jobs = bio.pastJobs && bio.pastJobs.length > 0 
            ? bio.pastJobs.map(j => `${j.title} @ ${j.company}`).join("; ") 
            : "普通职员";
            
        resumeContext = `
    【过往履历 (素材)】
    曾任职: ${jobs}
    座右铭: "${bio.motto}"
    (请在发帖时巧妙引用这些经历来${intent === 'FLEX' ? '凡尔赛/吹牛' : '讲故事/忆当年'}，但不要像在背简历，要自然融合)`;
    }

    let context = `
    【角色档案】
    姓名: ${worker.name}
    职位: ${worker.assignedCellId ? "在职员工" : "待业/摸鱼中"}
    性格: ${pDef?.name || worker.personality} (${pDef?.description || ''})
    说话风格: ${dialect ? dialect.name + " (" + dialect.promptSnippet + ")" : "普通"}
    当前状态: 心情${moodDesc}, ${healthDesc}。
    ${resumeContext}
    
    【记忆 (不要重复以下内容)】
    你最近发过: ${myHistory || "无"}
    
    【公司环境】
    当前第 ${gameState.day} 天。${financialStatus}。
    近期记忆:
    ${recentLogs || "无特殊事件"}

    【职场舆论】
    大家正在讨论:
    ${socialContext}
    
    【发帖动机】
    ${intent} (请根据此动机决定内容方向)
    `;

    return context;
};

export const generateMoyuPost = async (
    worker: WorkerData, 
    gameState: GameState, 
    intent: PostIntent, 
    recentPosts: MoyuPost[] = [],
    provider: AIProvider = AIProvider.DEEPSEEK
): Promise<{ title: string, content: string, type: PostType, tags: string[], payload?: any, isAnonymous?: boolean }> => {
    
    const context = buildWorkerContext(worker, gameState, intent, recentPosts);
    
    const prompt = `
    你是一个名为“摸鱼职场”的虚拟社交平台的内容生成引擎。
    你的目标是扮演一名真实、立体、有性格缺陷的打工人，发布一条社交动态。
    
    ${context}

    【任务要求】
    1. 生成一个 JSON 对象。
    2. 'type' 字段必须根据【发帖动机】智能选择:
       - 'VOTE': 发起投票 (如: 午饭吃啥/老板是不是傻)。
       - 'GROUP_BUY': 发起拼单/团购 (如: 奶茶/咖啡/零食)。
       - 'GOSSIP': 匿名爆料 (用于 REVEAL/VENT)。
       - 'HELP': 求助/借物 (用于 SEEK)。
       - 'ARTICLE': 长文 (用于 FLEX/OBSERVE，字数 > 150)。
       - 'TWEET': 普通短文 (默认)。
    
    3. 根据 type 提供相应的 'payload':
       - VOTE: { "options": ["选项1", "选项2", "..."] } (必须生成 2 到 6 个有趣的选项)
       - GROUP_BUY: { "targetItem": "奶茶", "cost": 15, "minParticipants": 3, "maxParticipants": 10 }
       - HELP: { "reward": 50 } (金币悬赏)
       - ARTICLE: 必须包含 'title' 字段。如果是长文，**严禁使用"无题"**，必须起一个"震惊体"或"文艺风"的标题。
       - GOSSIP: 设置 "isAnonymous": true.

    4. 内容(content)风格:
       - 必须口语化，严禁 AI 腔。
       - 长文(ARTICLE)要有起承转合，要有干货或情感煽动。
       - 匿名爆料(GOSSIP)要神秘兮兮，不要指名道姓但暗示性强。
       - 拼单(GROUP_BUY)要说明为什么要拼（例如：第二杯半价、满减）。
       - **绝对不要重复【记忆】中列出的最近发过的内容。**

    请直接返回 JSON。
    `;

    const response = await generateContent(prompt, provider, true);
    
    try {
        const data = JSON.parse(response);
        
        // 标题兜底逻辑
        let finalTitle = data.title;
        if (data.type === 'ARTICLE') {
            if (!finalTitle || finalTitle === '无题' || finalTitle.trim() === '') {
                // 如果 AI 没给标题，截取内容前 15 个字
                finalTitle = data.content.slice(0, 15) + '...';
            }
        }

        return {
            title: finalTitle || "",
            content: data.content || "...",
            type: data.type || "TWEET",
            tags: data.tags || [],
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
    你扮演员工 ${worker.name} (性格: ${worker.personality}, 风格: ${dialect ? dialect.name : "普通"})。
    你正在浏览同事 ${targetPost.isAnonymous ? "某神秘人" : targetPost.authorName} 的帖子：
    "${targetPost.content}"

    请写一条简短的评论（20字以内）。
    可以是：附和、抬杠、嘲讽、安慰、或者单纯的“哈哈”。
    直接返回评论内容，不要引号。
    `;

    const text = await generateContent(prompt, provider);
    return text.trim() || "已阅。";
};

export const generateTrendingTitle = async (
    recentPosts: { content: string, tags: string[] }[],
    provider: AIProvider = AIProvider.DEEPSEEK
): Promise<string> => {
    if (recentPosts.length === 0) return "#摸鱼农场今日无事#";

    const snippets = recentPosts.map(p => p.content.slice(0, 50)).join("\n");
    const tags = recentPosts.flatMap(p => p.tags).join(", ");

    const prompt = `
    基于以下社交平台的近期帖子摘要和标签，生成一个“热搜榜”标题 (Hashtag 格式)。
    
    帖子摘要:
    ${snippets}
    
    标签池:
    ${tags}
    
    要求:
    1. 必须简短有力 (10字以内)。
    2. 概括当前最热门的话题或情绪 (如 "#农场拖欠工资#", "#阿强发疯#")。
    3. 只返回这一个字符串，不要 JSON。
    `;

    const text = await generateContent(prompt, provider);
    return text.trim().replace(/^#|#$/g, '') || "农场日常";
};
