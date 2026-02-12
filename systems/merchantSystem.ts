
import { Merchant, MerchantType, TradeItem, TradeRule } from '../type/merchant';
import { ItemType, ItemCategory, SeasonType } from '../types';
import { ITEMS } from '../data/items';
import { getRandomInt } from './actions/utils';

interface MerchantDef {
    type: MerchantType;
    namePool: string[];
    description: string;
    sellingCategories: string[]; // What they sell
    sellPriceMult: [number, number]; // Min/Max multiplier for selling to player
    buyingRules: TradeRule[];    // What they buy with bonus
    quotes: string[];
}

const MERCHANT_DEFS: Record<MerchantType, MerchantDef> = {
    'SEED_TRADER': {
        type: 'SEED_TRADER',
        namePool: ["老农 杰克", "春婶", "育种专家 袁老", "种子商 汉斯"],
        description: "专营各类优质种子，高价收购成熟作物。",
        sellingCategories: [ItemCategory.SEED],
        sellPriceMult: [0.8, 1.1], // Cheap seeds
        buyingRules: [
            { category: ItemCategory.CROP, multiplier: 1.2 },
            { category: ItemCategory.FOOD, multiplier: 1.1 }
        ],
        quotes: ["春种一粒粟，秋收万颗子！", "看看这成色，都是好种。", "有新鲜的庄稼吗？我出高价。"]
    },
    'LIVESTOCK_TRADER': {
        type: 'LIVESTOCK_TRADER',
        namePool: ["牧场主 汤姆", "牛仔 麦克", "饲养员 凯莉"],
        description: "贩卖幼崽和饲料，喜爱动物制品。",
        sellingCategories: [ItemCategory.ANIMAL, ItemCategory.CONSUMABLE], // Feed is consumable
        sellPriceMult: [0.9, 1.2],
        buyingRules: [
            { category: ItemCategory.PRODUCT, multiplier: 1.25 }, // Eggs, Milk
            { category: ItemCategory.ANIMAL, multiplier: 0.8 }  // Low price for animals (they sell them)
        ],
        quotes: ["听听这小牛的叫声，多健康！", "要买饲料吗？量大优惠。", "新鲜的牛奶，我全都要。"]
    },
    'FISHERMAN': {
        type: 'FISHERMAN',
        namePool: ["老渔夫", "钓鱼佬", "江边蓑笠翁"],
        description: "出售各类鱼饵，收购水产。",
        sellingCategories: [ItemCategory.BAIT],
        sellPriceMult: [0.8, 1.0],
        buyingRules: [
            { category: ItemCategory.FOOD, multiplier: 1.0 }, // Fish are food category usually
            // Specific overrides
            { itemId: ItemType.GRASS_CARP, multiplier: 1.3 },
            { itemId: ItemType.BASS, multiplier: 1.4 },
            { itemId: ItemType.CRAB, multiplier: 1.5 }
        ],
        quotes: ["愿风指引你的鱼钩。", "今天收成怎么样？", "有些鱼只有特定饵料才钓得到。"]
    },
    'GENERAL_TRADER': {
        type: 'GENERAL_TRADER',
        namePool: ["杂货商 金", "行脚商 阿强", "物资员 小美"],
        description: "什么都卖，什么都收。",
        sellingCategories: [ItemCategory.MATERIAL, ItemCategory.CONSUMABLE, ItemCategory.FOOD],
        sellPriceMult: [1.0, 1.4], // Slightly expensive
        buyingRules: [
            { category: ItemCategory.MATERIAL, multiplier: 1.1 } // Needs raw mats
        ],
        quotes: ["只有你想不到，没有我买不到。", "童叟无欺。", "看看这些来自远方的货物。"]
    },
    'SMUGGLER': {
        type: 'SMUGGLER',
        namePool: ["神秘人 X", "黑市中间人", "暗影行者"],
        description: "出售稀有违禁品，价格昂贵。",
        sellingCategories: [ItemCategory.ARTIFACT, ItemCategory.BLUEPRINT, ItemCategory.MEDICINE],
        sellPriceMult: [1.5, 3.0], // Very Expensive
        buyingRules: [
            { category: ItemCategory.ARTIFACT, multiplier: 2.0 },
            { category: ItemCategory.BLUEPRINT, multiplier: 0.5 } // They sell, don't buy
        ],
        quotes: ["嘘...别问这东西哪来的。", "这是非卖品...除非你加钱。", "快点，我赶时间。"]
    }
};

const getWeightedMerchantType = (season: SeasonType): MerchantType => {
    const r = Math.random();
    
    // Seasonal Probabilities
    if (season === 'SPRING') {
        if (r < 0.5) return 'SEED_TRADER';
        if (r < 0.7) return 'LIVESTOCK_TRADER';
        if (r < 0.9) return 'GENERAL_TRADER';
        return 'SMUGGLER';
    }
    if (season === 'SUMMER') {
        if (r < 0.4) return 'FISHERMAN';
        if (r < 0.7) return 'SEED_TRADER';
        return 'GENERAL_TRADER';
    }
    if (season === 'AUTUMN') {
        if (r < 0.5) return 'GENERAL_TRADER'; // Harvest season, sell stuff
        if (r < 0.8) return 'LIVESTOCK_TRADER';
        return 'SMUGGLER';
    }
    // Winter
    if (r < 0.4) return 'LIVESTOCK_TRADER';
    if (r < 0.7) return 'GENERAL_TRADER'; // Food shortages
    if (r < 0.9) return 'FISHERMAN'; // Ice fishing
    return 'SMUGGLER';
};

const generateInventory = (def: MerchantDef): TradeItem[] => {
    const inventory: TradeItem[] = [];
    const allItems = Object.values(ITEMS);
    
    // 1. Filter candidates
    const candidates = allItems.filter(item => {
        // Special case for General Trader: Don't sell rare stuff
        if (def.type === 'GENERAL_TRADER' && (item.rarity === 'RARE' || item.rarity === 'LEGENDARY')) return false;
        
        // Match Category
        if (def.sellingCategories.includes(item.category)) return true;
        
        // Special Case: Feed is Consumable but Rancher sells it
        if (def.type === 'LIVESTOCK_TRADER' && item.type === ItemType.FEED) return true;
        
        return false;
    });

    if (candidates.length === 0) return [];

    // 2. Pick Random Items (3 to 6 slots)
    const slotCount = getRandomInt(3, 6);
    // Shuffle and slice
    const picked = candidates.sort(() => 0.5 - Math.random()).slice(0, slotCount);

    // 3. Generate Details
    picked.forEach(item => {
        const stock = getRandomInt(5, 50); // Random stock
        
        // Dynamic Price
        const mult = def.sellPriceMult[0] + Math.random() * (def.sellPriceMult[1] - def.sellPriceMult[0]);
        let price = Math.ceil(item.buyPrice * mult);
        
        // Round to nice numbers if > 10
        if (price > 10) price = Math.round(price / 5) * 5;
        if (price < 1) price = 1;

        inventory.push({
            itemId: item.type,
            stock,
            price,
            originalPrice: item.buyPrice
        });
    });

    return inventory;
};

export const generateMerchant = (season: SeasonType, day: number, forcedType?: MerchantType): Merchant => {
    const type = forcedType || getWeightedMerchantType(season);
    const def = MERCHANT_DEFS[type];

    const inventory = generateInventory(def);
    const name = def.namePool[Math.floor(Math.random() * def.namePool.length)];
    const quote = def.quotes[Math.floor(Math.random() * def.quotes.length)];
    
    // Duration: 2-4 days
    const duration = getRandomInt(2, 4);

    return {
        id: `MERCHANT-${Date.now()}`,
        type,
        name,
        description: def.description,
        avatarRef: Math.floor(Math.random() * 39) + 1, // Random avatar 1-39
        arrivalDay: day,
        departDay: day + duration,
        inventory,
        buyingRules: def.buyingRules,
        quote
    };
};

export const getMerchantBuyPrice = (merchant: Merchant | null, itemId: string): number => {
    const itemDef = ITEMS[itemId];
    if (!itemDef) return 0;
    
    const basePrice = itemDef.sellPrice;
    
    if (!merchant) return basePrice; // No merchant = Base price (or infinite market low price? UI Logic will handle this)

    // Check Rules
    // 1. Specific Item Match
    const itemRule = merchant.buyingRules.find(r => r.itemId === itemId);
    if (itemRule) return Math.floor(basePrice * itemRule.multiplier);

    // 2. Category Match
    const catRule = merchant.buyingRules.find(r => r.category === itemDef.category);
    if (catRule) return Math.floor(basePrice * catRule.multiplier);

    // 3. No match -> Lowball (0.8x) because they are specific traders
    // General Trader buys at 1.0 (handled by rule usually), others lowball irrelevant stuff
    if (merchant.type === 'GENERAL_TRADER') return basePrice;
    
    return Math.floor(basePrice * 0.8);
};
