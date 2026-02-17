
import { GoogleGenAI } from "@google/genai";
import { ItemType, CellType, TerrainType, BiomeType, DiscoveryType, AIModPack, AIProvider, SeasonType, SeasonalStats, WorkerData } from '../types';
import { DIALECTS } from '../data/narrativeData';

// SAFE ENVIRONMENT VARIABLE ACCESS
const getEnvVar = (key: string): string => {
    try {
        // Vite / Browser
        // @ts-ignore
        if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
             // @ts-ignore
             return import.meta.env[key];
        }
        // Node / Process
        if (typeof process !== 'undefined' && process.env && process.env[key]) {
            return process.env[key] || '';
        }
    } catch (e) {
        return '';
    }
    return '';
};

// GET API KEY BASED ON PROVIDER
const getApiKey = (provider: AIProvider): string => {
    switch (provider) {
        case AIProvider.GEMINI:
            // Fallback chain for Gemini to maintain backward compatibility
            // GUIDELINE: The API key must be obtained exclusively from the environment variable process.env.API_KEY.
            return process.env.API_KEY || '';
        case AIProvider.DEEPSEEK:
            return getEnvVar('VITE_DEEPSEEK_API_KEY');
        case AIProvider.QWEN:
            return getEnvVar('VITE_QWEN_API_KEY');
        default:
            return '';
    }
};

interface ProviderConfig {
    url?: string;
    model: string;
}

// PROVIDERS CONFIGS
const PROVIDERS: Record<AIProvider, ProviderConfig> = {
    [AIProvider.GEMINI]: {
        model: 'gemini-3-flash-preview',
    },
    [AIProvider.DEEPSEEK]: {
        url: 'https://api.deepseek.com/chat/completions',
        model: 'deepseek-chat'
    },
    [AIProvider.QWEN]: {
        // Example Compatible Endpoint (Aliyun DashScope)
        url: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
        model: 'qwen-plus' 
    }
};

// HELPER: Fetch for OpenAI-Compatible APIs (DeepSeek, Qwen)
const fetchOpenAICompatible = async (provider: AIProvider, prompt: string, jsonMode: boolean = false): Promise<string> => {
    const config = PROVIDERS[provider];
    const apiKey = getApiKey(provider);

    if (!config || !config.url) return "AI Configuration Error";
    if (!apiKey) {
        console.warn(`Missing API Key for ${provider}. Please check your environment variables.`);
        return ""; 
    }

    try {
        const response = await fetch(config.url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: config.model,
                messages: [
                    { role: "system", content: "You are a helpful assistant for a game." },
                    { role: "user", content: prompt }
                ],
                response_format: jsonMode ? { type: "json_object" } : undefined
            })
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();
        return data.choices?.[0]?.message?.content || "";
    } catch (error) {
        console.error(`${provider} API call failed:`, error);
        return "";
    }
};

// HELPER: Unified Generation
export const generateContent = async (prompt: string, provider: AIProvider = AIProvider.DEEPSEEK, jsonMode: boolean = false): Promise<string> => {
    // GEMINI
    if (provider === AIProvider.GEMINI) {
        // GUIDELINE: Always use const ai = new GoogleGenAI({apiKey: process.env.API_KEY});.
        // GUIDELINE: The API key must be obtained exclusively from the environment variable process.env.API_KEY.
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const response = await ai.models.generateContent({
                model: PROVIDERS[AIProvider.GEMINI].model!,
                contents: prompt,
                config: jsonMode ? { responseMimeType: "application/json" } : undefined
            });
            // GUIDELINE: use the .text property directly (not as a method)
            return response.text || "";
        } catch (e) {
            console.error("Gemini API Error:", e);
            return "";
        }
    }
    
    // DEEPSEEK / QWEN
    return fetchOpenAICompatible(provider, prompt, jsonMode);
};

// NEW HELPER: Safe JSON Parse to handle AI markdown or extra text
export const safeParseJSON = <T>(text: string): T => {
    if (!text || typeof text !== 'string') {
        throw new Error("Invalid input: empty or not a string");
    }

    try {
        let cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
        // Some models output "Here is the JSON: \n { ... }" or other noise
        const firstBrace = cleanText.indexOf('{');
        const lastBrace = cleanText.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace !== -1) {
            cleanText = cleanText.substring(firstBrace, lastBrace + 1);
        }
        return JSON.parse(cleanText);
    } catch (e) {
        // Just throw it so caller knows. Caller (socialAIService) already has try-catch.
        // But throwing specific error helps debugging.
        throw new Error(`JSON Parse Failed: ${text.substring(0, 100)}...`);
    }
};


const getItemNameCN = (item: string) => {
    const map: Record<string, string> = {
        'WHEAT': '小麦', 'CORN': '玉米', 'CARROT': '胡萝卜', 'CHICKEN': '鸡', 'COW': '牛',
        'FARM': '农田', 'BARN': '畜棚', 'HOUSE': '农舍', 
        'WAREHOUSE': '仓库', 'COMPOST': '堆肥场', 'MARKET': '集市', 'WELL': '水井'
    };
    return map[item] || item;
};

const getTerrainNameCN = (t: string) => {
    const map: Record<string, string> = {
        'PLAINS': '平原', 'MOUNTAIN': '山脉', 'WATER': '湖泊/河流',
        'GRASSLAND': '草原', 'FOREST': '森林', 'DESERT': '荒漠'
    };
    return map[t] || t;
};

// --- FALLBACK GENERATORS (When AI Fails) ---

export const getFallbackResume = () => ({
    pastJobs: [],
    leaveReason: "背景调查受阻（数据连接超时），具体情况不详。",
    motto: "...",
    secrets: ["暂无秘密"],
    backstory: ["一片空白..."],
    isFallback: true
});

export const getFallbackInterview = (workerName: string) => ([
    { speaker: 'BOSS', text: '请做一下自我介绍。' },
    { speaker: workerName, text: '你好，我是来应聘的。正如你所见，我的简历因为系统故障没能加载出来。但我保证我很能干。' },
    { speaker: 'BOSS', text: '（系统连接超时，面试转为人工审核模式）' }
]);

// ---------------------------------------------

export const generateHarvestDescription = async (item: string, amount: number, provider: AIProvider = AIProvider.DEEPSEEK): Promise<string> => {
  const itemCN = getItemNameCN(item);
  const prompt = `
      你是一个伪装成Excel表格的种田游戏的旁白。
      用户刚刚收获了 ${amount} 单位的 ${itemCN}。
      请用中文写一句非常简短、幽默或者带有企业风格（Corporate Style）的成功消息。
      例如：
      - “协同效应达成：玉米资产成功清算。”
      - “Q3 季度小麦产量超出预期。”
      - “今天的鸡产出率惊人。”
      请保持在15个字以内。
    `;

  const text = await generateContent(prompt, provider);
  return text.trim() || `收获了 ${amount} ${itemCN}。`;
};

export const generateRandomEvent = async (provider: AIProvider = AIProvider.DEEPSEEK): Promise<{ title: string; effect: string }> => {
    const prompt = `
      为模拟经营游戏创建一个微小的随机事件。
      输出必须是包含 'title' (字符串) 和 'effect' (字符串) 的有效 JSON 对象。
      内容必须是中文。
      'effect' 描述对产量或生长的微小影响（仅叙事）。
      保持办公室/电子表格主题或乡村主题。
      例如：{ "title": "表格错误", "effect": "由于舍入误差，作物生长速度提高了2%。" }
    `;

    const text = await generateContent(prompt, provider, true);
    try {
        return safeParseJSON(text);
    } catch (e) {
        return { title: "平静的一天", effect: "农场很宁静。" };
    }
};

export const generateBuildDescription = async (structure: string, provider: AIProvider = AIProvider.DEEPSEEK): Promise<string> => {
    const structCN = getItemNameCN(structure);
    const prompt = `
          用户在游戏中建造了一个 ${structCN}。
          请用中文写一条简短的、听起来很专业的日志条目（10个字以内），描述这笔资本支出。
        `;
    const text = await generateContent(prompt, provider);
    return text.trim() || `建造了${structCN}。`;
}

export const generateDiscoveryLore = async (type: DiscoveryType, biome: BiomeType, provider: AIProvider = AIProvider.DEEPSEEK): Promise<{ name: string; desc: string }> => {
    const typeMap: Record<string, string> = {
        'RUIN': '古代办公室废墟/打卡机遗迹',
        'WONDER': '自然奇观/数据流瀑布',
        'RESOURCE_CACHE': '被遗忘的物资/秘密小金库',
        'ANOMALY': '数据异常点/时空裂缝'
    };

    const targetType = typeMap[type] || '神秘地点';
    const biomeName = getTerrainNameCN(biome);

    const prompt = `
            玩家在电子表格风格的策略游戏中，在${biomeName}发现了一个${targetType}。
            请生成一个有趣的 JSON 对象，包含 'name' (名称) 和 'desc' (描述)。
            风格要求：结合自然探险和企业职场黑话（如：KPI神庙、无限循环沙漠）。
            描述限制在40字以内。
            例如：{ "name": "404 纪念碑", "desc": "一座从未被找到的石碑，上面刻着上个季度的未完成目标。" }
    `;
        
    const text = await generateContent(prompt, provider, true);
    try {
        return safeParseJSON(text);
    } catch(e) {
        return { name: "未知地点", desc: "迷雾中隐约可见的轮廓。" };
    }
}

export const generateModPack = async (userPrompt: string, provider: AIProvider = AIProvider.DEEPSEEK): Promise<AIModPack | null> => {
    const prompt = `
            You are a Game Designer for a resource management game.
            The user wants to add a new content pack based on this theme: "${userPrompt}".
            
            Please generate a JSON object representing this "Mod Pack".
            
            IMPORTANT: Use standard Lucide Icon names.
            
            It should contain:
            1. 'packId' (string): Unique ID.
            2. 'packName' (string): Name.
            3. 'items' (Array): 
               - type (string): Upper snake_case unique ID. e.g. "COFFEE_BEAN"
               - name (string): Display name in Chinese.
               - category: MUST BE ONE OF ['SEED', 'CROP', 'ANIMAL', 'PRODUCT', 'MATERIAL', 'CRAFTED', 'FOOD'].
                 * USE 'SEED' for items to be planted in 'FARM'.
                 * USE 'ANIMAL' for items to be placed in 'BARN'.
                 * USE 'MATERIAL' or 'CRAFTED' for trade goods.
               - description (string): Chinese.
               - buyPrice (number): Cost to buy in market.
               - sellPrice (number): Value when sold.
               - iconName (string): A valid Lucide Icon name (e.g. "Coffee", "Bean", "Hammer", "Fish", "Carrot").
               - If it is a SEED/CROP: provide 'daysToGrow' (int, 2-10), 'regrows' (boolean), 'harvestItem' (string ID of the crop itself).
               - If it is a PRODUCT: provide 'productItem' (should be ID of product).
            4. 'buildings' (Array):
               - type (string): Upper snake_case unique ID.
               - name (string): Display name in Chinese.
               - category: MUST BE ONE OF ['INDUSTRY', 'FOOD', 'RESOURCE', 'CIVIC', 'COMMERCIAL'].
               - description (string): Chinese.
               - cost: { gold: number, wood: number }
               - workerCapacity: 1
               - iconName (string): Valid Lucide Icon.
               - processingRecipe (optional): { inputs: [{item: string, count: number}], outputs: [{item: string, count: number}], actionLogPrefix: string }.
            5. 'techs' (Array):
               - id (string).
               - name (string).
               - description (string).
               - cost: { gold: number, wood: number }.
               - prerequisites: [] (Empty for simplicity).
            
            Rules:
            - Keep numbers balanced.
            - Output purely JSON.
            - Limit to max 3 items, 2 buildings, 1 tech.
        `;

    const text = await generateContent(prompt, provider, true);
    try {
        return safeParseJSON<AIModPack>(text);
    } catch (error) {
        console.error("Failed to generate mod pack:", error);
        return null;
    }
};

export const generateWorkerDialogue = async (name: string, personality: string = "普通", context: string = "", provider: AIProvider = AIProvider.DEEPSEEK, styleId?: string): Promise<string> => {
    let stylePrompt = "";
    if (styleId && DIALECTS[styleId]) {
        stylePrompt = `说话风格要求必须严格遵守此设定：${DIALECTS[styleId].promptSnippet}`;
    }

    const prompt = `
            你是一个RPG游戏中的NPC工人。
            名字：${name}
            性格：${personality}
            当前情况：${context || "正在工作"}
            ${stylePrompt}
            
            请用中文写一句简短的（15字以内）、符合你性格的吐槽或自言自语。
            例如如果是“摸鱼大师”，可能会说“老板不在，休息一下。”
            如果是“卷王”，可能会说“今天我要种满这片地！”
            直接返回内容，不要引号。
        `;

    const text = await generateContent(prompt, provider);
    return text.trim() || "干活干活...";
};

// Updated: Resume Generation with Fallback handling in logic
export const generateWorkerResume = async (worker: WorkerData, provider: AIProvider = AIProvider.DEEPSEEK) => {
    // Calculate logical job count based on age: (Age - 16) / 5, roughly
    const maxJobs = Math.max(1, Math.min(5, Math.floor((worker.age - 16) / 5)));
    
    // Determine secret count based on rarity
    const rarityMap = { 'R': 1, 'SR': 2, 'SSR': 3, 'UR': 4 };
    const fragmentCount = rarityMap[worker.rarity] || 1;

    const prompt = `
    你是一个擅长写人物小传的 RPG 游戏设计师。
    请为一名 ${worker.age} 岁的${worker.gender}性角色生成一份有趣的履历。
    
    角色属性：
    - 职业倾向：${worker.rpg?.jobId || 'Novice'}
    - 性格：${worker.personality}
    - 稀有度: ${worker.rarity}
    
    请生成 JSON 格式，包含以下字段（使用中文）：
    1. 'pastJobs' (Array): 生成 1 到 ${maxJobs} 段过往经历。
       - 'company': 公司/组织名称
       - 'title': 职位
       - 'duration': 时长
       - 'desc': 简短描述。
    2. 'leaveReason' (string): 离职/来到农场的原因 (幽默、真实)。
    3. 'motto' (string): 座右铭/口头禅。
    4. 'secrets' (Array<string>): 生成 ${fragmentCount} 个小秘密。
    5. 'backstory' (Array<string>): 生成 ${fragmentCount} 段关于该角色不为人知的“隐藏身世”或“黑暗过去”。
       - 内容应逐渐深入，第一段比较浅显，最后一段揭示某种反转或深刻背景。
       - 风格：可以是奇幻、科幻或职场惊悚。
       - 例如：R级可能只是“小时候被鹅追过”，UR级可能是“前世是魔王军干部”。
    
    JSON 示例：
    {
        "pastJobs": [{"company": "A", "title": "B", "duration": "1y", "desc": "C"}],
        "leaveReason": "...",
        "motto": "...",
        "secrets": ["...", "..."],
        "backstory": ["...", "..."]
    }
    `;
    
    // 30s Timeout Wrapper for Resume (Increased from 15s)
    const fetchAI = generateContent(prompt, provider, true);
    const timeout = new Promise<string>((_, reject) => setTimeout(() => reject("TIMEOUT"), 30000));

    try {
        const text = await Promise.race([fetchAI, timeout]);
        const res = safeParseJSON<any>(text);
        // Fallback for missing backstory
        if (!res.backstory || !Array.isArray(res.backstory)) {
            res.backstory = ["这段记忆似乎模糊不清..."];
        }
        res.isFallback = false; // Mark as successful AI gen
        return res;
    } catch(e) {
        return getFallbackResume();
    }
};

// NEW: Interview Script Generation
export const generateInterviewScript = async (worker: WorkerData, provider: AIProvider = AIProvider.DEEPSEEK) => {
    const prompt = `
    你是一个游戏编剧。请生成一段“BOSS”(玩家)与求职者“${worker.name}”的面试对话。
    
    求职者档案：
    - 性格：${worker.personality}
    - 简历摘要：${worker.profile?.bio?.motto || "普通人"}
    
    要求：
    1. 生成 3 到 6 轮对话。
    2. BOSS 的话语简短有力，带有资本家或面试官的风格。
    3. ${worker.name} 的回答必须强烈体现其【${worker.personality}】性格特征（例如卷王要激进，摸鱼大师要懒散，刺头要怼人）。
    4. 返回 JSON 格式：{ "script": [ {"speaker": "BOSS", "text": "..."}, {"speaker": "${worker.name}", "text": "..."} ] }
    `;

    // 15s Timeout Wrapper for Dialogue
    const fetchAI = generateContent(prompt, provider, true);
    const timeout = new Promise<string>((_, reject) => setTimeout(() => reject("TIMEOUT"), 15000));

    try {
        const text = await Promise.race([fetchAI, timeout]);
        const res = safeParseJSON<any>(text);
        if (res.script && Array.isArray(res.script)) {
            return res.script;
        }
        throw new Error("Invalid format");
    } catch(e) {
        return getFallbackInterview(worker.name);
    }
};

export const generateNewspaperContent = async (
    season: SeasonType, 
    day: number, 
    goldDelta: number, 
    stats: SeasonalStats, 
    provider: AIProvider = AIProvider.DEEPSEEK,
    workersSample: WorkerData[] = []
): Promise<{ headline: string; gossip: string; luckyTip: string; employeeVoices: {name: string, quote: string}[] }> => {
    const seasonCN = season === 'SPRING' ? '春' : season === 'SUMMER' ? '夏' : season === 'AUTUMN' ? '秋' : '冬';
    const performance = goldDelta > 500 ? "盈利丰厚" : goldDelta > 0 ? "小有盈余" : "亏损严重";
    
    // Abstract Summary based on stats
    const statsSummary = `
        本季新建: ${stats.buildingsConstructed}, 拆除: ${stats.buildingsDemolished}, 扩地: ${stats.landExpanded}。
        人事: 招聘 ${stats.workersHired}, 解雇 ${stats.workersFired}。
        产出: 作物 ${stats.tier1Crops+stats.tier2Crops}, 动物产品 ${stats.husbandryYield}。
    `;

    // Construct Workers Context
    let workersContext = "";
    if (workersSample.length > 0) {
        workersContext = workersSample.map(w => {
            const diaries = w.diaryHistory.slice(0, 10).map(d => d.content).join(" ");
            const narrativeStr = w.narrative ? `Style: ${w.narrative.styleId}` : "";
            return `员工[${w.name}](${w.personality}, ${narrativeStr}): "${diaries}"`;
        }).join("\n");
    }

    const prompt = `
        你是一份名为《摸鱼日报》的农场内刊编辑。
        当前季节：${seasonCN}季。
        财务表现：${performance} (净利 ${goldDelta}G)。
        关键数据：${statsSummary}
        
        员工近期日记摘要：
        ${workersContext}
        
        请生成一个 JSON 对象，包含：
        1. 'headline' (string): 夸张的、新闻体头条 (20字内)。
        2. 'gossip' (string): 阴阳怪气的职场黑话总结本季表现 (60字内)。
        3. 'luckyTip' (string): 下季运势建议 (15字内)。
        4. 'employeeVoices' (Array): 针对提供的员工（最多3个），根据其日记总结出一句“职场黑话”或“神吐槽”作为他的心声。
           格式: [{ "name": "员工名字", "quote": "吐槽内容(20字内)" }, ...]
           如果没提供员工，返回空数组。
        
        只返回 JSON。
    `;

    const text = await generateContent(prompt, provider, true);
    try {
        const res = safeParseJSON<any>(text);
        return {
            headline: res.headline || "季度报告",
            gossip: res.gossip || "农场运营平稳。",
            luckyTip: res.luckyTip || "宜：努力工作。",
            employeeVoices: res.employeeVoices || []
        };
    } catch (e) {
        return {
            headline: "农场季度报告出炉",
            gossip: "大家都在努力工作...大概吧。",
            luckyTip: "宜：保持微笑。",
            employeeVoices: []
        };
    }
};

export const generateShareCopy = async (
    day: number,
    gold: number,
    workersCount: number,
    landCount: number,
    provider: AIProvider = AIProvider.DEEPSEEK
): Promise<string> => {
    const prompt = `
        用户正在玩一款上班摸鱼的种田游戏（伪装成 Excel）。
        现在是第 ${day} 天，资产 ${gold}，员工 ${workersCount} 人，领地 ${landCount} 格。
        
        请生成一条发朋友圈的文案（30字以内），风格要非常“凡尔赛”或者“社畜自嘲”，或者“职场黑话”。
        例如：
        - “老板还在看 Q3 财报，我已经完成了第 45 次秋收。#摸鱼大亨”
        - “现实里我是牛马，在这里我是拥有 12 名员工的资本家。别叫醒我。”
        - “今日产出：小麦 50 吨，PPT 0 页。效率 Max。”
        
        只需返回这一句话。不要带引号。
    `;
    const text = await generateContent(prompt, provider);
    return text.trim() || `第 ${day} 天，资产 ${gold}。摸鱼快乐！`;
};
// NEW: Generate Narrative Text
export const generateNarrativeText = async (
    workerName: string, 
    triggerName: string, 
    context: string, // e.g. "AI Context: EXCITED"
    styleId: string,
    provider: AIProvider = AIProvider.DEEPSEEK
): Promise<string> => {
    let stylePrompt = "";
    if (styleId && DIALECTS[styleId]) {
        stylePrompt = `说话风格要求：${DIALECTS[styleId].promptSnippet}`;
    }

    const prompt = `
        你是一个游戏叙事AI。
        角色名：${workerName}
        触发事件：${triggerName}
        上下文提示：${context}
        ${stylePrompt}

        请以第一人称（角色视角）写一段简短的内心独白或日记（30字以内），表达此刻的感受。
    `;

    const text = await generateContent(prompt, provider);
    return text.trim() || "...";
};
