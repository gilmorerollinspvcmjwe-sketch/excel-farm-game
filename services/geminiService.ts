
import { GoogleGenAI } from "@google/genai";
import { ItemType, CellType, TerrainType, BiomeType, DiscoveryType, AIModPack } from '../types';

let ai: GoogleGenAI | null = null;

if (process.env.API_KEY) {
  ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
} else {
  console.warn("API_KEY not found in environment variables.");
}

const MODEL_NAME = 'gemini-3-flash-preview';

// ... existing helper functions (getItemNameCN, getTerrainNameCN) ...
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

export const generateHarvestDescription = async (item: string, amount: number): Promise<string> => {
  const itemCN = getItemNameCN(item);
  if (!ai) return `收获了 ${amount} ${itemCN}。`;

  try {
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

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
    });

    return response.text || `收获了 ${itemCN}。`;
  } catch (error) {
    return `收获了 ${amount} ${itemCN}。(AI 连接失败)`;
  }
};

export const generateRandomEvent = async (): Promise<{ title: string; effect: string }> => {
  if (!ai) return { title: "市场波动", effect: "没什么特别的事情发生。" };

  try {
    const prompt = `
      为模拟经营游戏创建一个微小的随机事件。
      输出必须是包含 'title' (字符串) 和 'effect' (字符串) 的有效 JSON 对象。
      内容必须是中文。
      'effect' 描述对产量或生长的微小影响（仅叙事）。
      保持办公室/电子表格主题或乡村主题。
      例如：{ "title": "表格错误", "effect": "由于舍入误差，作物生长速度提高了2%。" }
    `;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text;
    if (!text) throw new Error("No text returned");
    
    return JSON.parse(text);
  } catch (error) {
    return { title: "平静的一天", effect: "农场很宁静。" };
  }
};

export const generateBuildDescription = async (structure: string): Promise<string> => {
    const structCN = getItemNameCN(structure);
    if (!ai) return `建造了新的${structCN}。`;
    
    try {
        const prompt = `
          用户在游戏中建造了一个 ${structCN}。
          请用中文写一条简短的、听起来很专业的日志条目（10个字以内），描述这笔资本支出。
        `;
        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: prompt,
        });
        return response.text || `建造了${structCN}。`;
    } catch (e) {
        return `建造了${structCN}。`;
    }
}

export const generateLandmarkDescription = async (terrain: TerrainType, biome: BiomeType): Promise<string> => {
    if (!ai) return "一个未知的地方。";
    const tName = getTerrainNameCN(terrain);
    const bName = getTerrainNameCN(biome);

    try {
        const prompt = `
            玩家在一个4X风格的游戏中发现了一块新的区域：${bName} ${tName}。
            请为这个地点生成一段非常简短的（30字以内）“地块历史”或“传说”。
            风格可以是神秘的，或者是带有讽刺意味的办公室职场隐喻。
            例如：“这片森林曾是‘无限会议’的举办地，至今仍能听到回声。”
            不需要标题，直接返回内容。
        `;
        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: prompt,
        });
        return response.text || `这片${bName}看起来很平静。`;
    } catch(e) {
        return `古老的${bName}。`;
    }
}

export const generateDiscoveryLore = async (type: DiscoveryType, biome: BiomeType): Promise<{ name: string; desc: string }> => {
    if (!ai) return { name: "未知遗迹", desc: "这里似乎有些古老的东西。" };
    
    const typeMap: Record<string, string> = {
        'RUIN': '古代办公室废墟/打卡机遗迹',
        'WONDER': '自然奇观/数据流瀑布',
        'RESOURCE_CACHE': '被遗忘的物资/秘密小金库',
        'ANOMALY': '数据异常点/时空裂缝'
    };

    const targetType = typeMap[type] || '神秘地点';
    const biomeName = getTerrainNameCN(biome);

    try {
        const prompt = `
            玩家在电子表格风格的策略游戏中，在${biomeName}发现了一个${targetType}。
            请生成一个有趣的 JSON 对象，包含 'name' (名称) 和 'desc' (描述)。
            风格要求：结合自然探险和企业职场黑话（如：KPI神庙、无限循环沙漠）。
            描述限制在40字以内。
            例如：{ "name": "404 纪念碑", "desc": "一座从未被找到的石碑，上面刻着上个季度的未完成目标。" }
        `;
        
        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: prompt,
            config: { responseMimeType: "application/json" }
        });
        
        return JSON.parse(response.text || '{}');
    } catch(e) {
        return { name: "未知地点", desc: "迷雾中隐约可见的轮廓。" };
    }
}

// --- NEW: Mod Pack Generator ---
export const generateModPack = async (userPrompt: string): Promise<AIModPack | null> => {
    if (!ai) return null;

    try {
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

        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt,
            config: {
                responseMimeType: "application/json"
            }
        });

        const text = response.text;
        if (!text) return null;
        return JSON.parse(text) as AIModPack;

    } catch (error) {
        console.error("Failed to generate mod pack:", error);
        return null;
    }
};

// --- NEW: Worker Banter ---
export const generateWorkerDialogue = async (name: string, personality: string = "普通", context: string = ""): Promise<string> => {
    if (!ai) return "今天天气不错。";

    try {
        const prompt = `
            你是一个RPG游戏中的NPC工人。
            名字：${name}
            性格：${personality}
            当前情况：${context || "正在工作"}
            
            请用中文写一句简短的（15字以内）、符合你性格的吐槽或自言自语。
            例如如果是“摸鱼大师”，可能会说“老板不在，休息一下。”
            如果是“卷王”，可能会说“今天我要种满这片地！”
            直接返回内容，不要引号。
        `;

        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: prompt,
        });

        return response.text?.trim() || "干活干活...";
    } catch (e) {
        return "干活干活...";
    }
};
