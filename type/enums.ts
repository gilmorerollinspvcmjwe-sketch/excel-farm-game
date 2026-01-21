
export const CellType = {
  EMPTY: 'EMPTY',
  CONSTRUCTION: 'CONSTRUCTION',
  FARM: 'FARM',
  BARN: 'BARN',
  HOUSE: 'HOUSE',
  WAREHOUSE: 'WAREHOUSE',
  COMPOST: 'COMPOST',
  MARKET: 'MARKET',
  WELL: 'WELL',
  CAMP: 'CAMP',
  SAWMILL: 'SAWMILL',
  TAVERN: 'TAVERN',
  FISHING_HUT: 'FISHING_HUT', 
  MUSEUM: 'MUSEUM', 
  CLINIC: 'CLINIC', 
  KITCHEN: 'KITCHEN',
} as const;
export type CellType = typeof CellType[keyof typeof CellType] | string;

export const BuildingCategory = {
  FOOD: 'FOOD',
  RESOURCE: 'RESOURCE',
  INFRA: 'INFRA',
  COMMERCIAL: 'COMMERCIAL',
  INDUSTRY: 'INDUSTRY',
  CIVIC: 'CIVIC', 
} as const;
export type BuildingCategory = typeof BuildingCategory[keyof typeof BuildingCategory] | string;

export const ItemType = {
  // --- Basic Resources ---
  WOOD: 'WOOD',
  STONE: 'STONE',
  BERRY: 'BERRY',
  WATER: 'WATER',
  COAL: 'COAL',
  IRON_ORE: 'IRON_ORE',
  HERB: 'HERB',
  FIBER: 'FIBER',
  MANURE: 'MANURE', 
  
  // --- Animal Byproducts (New) ---
  LEATHER: 'LEATHER',
  FEATHER: 'FEATHER',
  BONE: 'BONE',

  // --- Crops ---
  WHEAT: 'WHEAT',
  CORN: 'CORN',
  CARROT: 'CARROT',
  
  // --- New Biome Crops ---
  YUCCA: 'YUCCA',           // Desert Material/Food
  FIRE_PEPPER: 'FIRE_PEPPER', // Desert Crop
  SNOW_LOTUS: 'SNOW_LOTUS',   // Snow Medicine
  FROZEN_FRUIT: 'FROZEN_FRUIT', // Snow Food
  
  // --- Premium Crops (Tier 2) ---
  WHEAT_PREM: 'WHEAT_PREM',
  CORN_PREM: 'CORN_PREM',
  CARROT_PREM: 'CARROT_PREM',
  BERRY_PREM: 'BERRY_PREM',

  // --- Desert Evolution (Tier 2 & 3) ---
  FIBER_PREM: 'FIBER_PREM',
  FIBER_ELITE: 'FIBER_ELITE',
  FIRE_PEPPER_PREM: 'FIRE_PEPPER_PREM',
  FIRE_PEPPER_ELITE: 'FIRE_PEPPER_ELITE',

  // --- Snow Evolution (Tier 2 & 3) ---
  SNOW_LOTUS_PREM: 'SNOW_LOTUS_PREM',
  SNOW_LOTUS_ELITE: 'SNOW_LOTUS_ELITE',
  FROZEN_FRUIT_PREM: 'FROZEN_FRUIT_PREM',
  FROZEN_FRUIT_ELITE: 'FROZEN_FRUIT_ELITE',

  // --- Seeds ---
  WHEAT_SEED: 'WHEAT_SEED',
  CORN_SEED: 'CORN_SEED',
  CARROT_SEED: 'CARROT_SEED',
  
  // --- New Seeds ---
  YUCCA_SEED: 'YUCCA_SEED',
  PEPPER_SEED: 'PEPPER_SEED',
  LOTUS_SEED: 'LOTUS_SEED',
  FROZEN_SEED: 'FROZEN_SEED', 

  // --- Animals ---
  CHICKEN: 'CHICKEN',
  DUCK: 'DUCK',
  SHEEP: 'SHEEP',
  PIG: 'PIG',
  COW: 'COW',

  // --- Products ---
  EGG: 'EGG',
  DUCK_FEATHER: 'DUCK_FEATHER', // Kept for compat, mapped to FEATHER in loot
  WOOL: 'WOOL',
  MILK: 'MILK',
  TRUFFLE: 'TRUFFLE',

  // --- Meats (New) ---
  CHICKEN_MEAT: 'CHICKEN_MEAT',
  DUCK_MEAT: 'DUCK_MEAT',
  PORK: 'PORK',
  BEEF: 'BEEF',
  MUTTON: 'MUTTON',

  // --- Premium Products (Tier 2) ---
  EGG_PREM: 'EGG_PREM',
  MILK_PREM: 'MILK_PREM',
  WOOL_PREM: 'WOOL_PREM',
  TRUFFLE_PREM: 'TRUFFLE_PREM',
  
  // --- Consumables ---
  FEED: 'FEED',
  FERTILIZER: 'FERTILIZER',

  // --- Medicines ---
  HERB_PREM: 'HERB_PREM',
  POTION: 'POTION',

  // --- Fishing ---
  GRASS_CARP: 'GRASS_CARP',
  BASS: 'BASS',
  CRAB: 'CRAB',
  
  // --- Baits ---
  DOUGH_BAIT: 'DOUGH_BAIT',
  WORM_BAIT: 'WORM_BAIT',
  STINKY_BAIT: 'STINKY_BAIT',

  // --- Cuisines ---
  CUISINE_VEG_SOUP: 'CUISINE_VEG_SOUP',
  CUISINE_STEAK: 'CUISINE_STEAK',
  CUISINE_SALAD: 'CUISINE_SALAD',
  CUISINE_FISH_SOUP: 'CUISINE_FISH_SOUP',
  CUISINE_EGG_TART: 'CUISINE_EGG_TART',
  CUISINE_SPICY_POT: 'CUISINE_SPICY_POT'
} as const;
export type ItemType = typeof ItemType[keyof typeof ItemType] | string;

export const ItemCategory = {
  SEED: 'SEED',
  CROP: 'CROP',
  ANIMAL: 'ANIMAL',
  PRODUCT: 'PRODUCT',
  CONSUMABLE: 'CONSUMABLE',
  MATERIAL: 'MATERIAL',
  FOOD: 'FOOD',
  BAIT: 'BAIT',
  ARTIFACT: 'ARTIFACT',
  MEDICINE: 'MEDICINE',
  CUISINE: 'CUISINE'
} as const;
export type ItemCategory = typeof ItemCategory[keyof typeof ItemCategory] | string;

export enum ToolType {
  CURSOR = 'CURSOR',
  HOE = 'HOE',        
  WATER = 'WATER',    
  SEED = 'SEED',      
  FEED = 'FEED',      
  FERTILIZE = 'FERTILIZE', 
  GATHER = 'GATHER',     
  INTERACT = 'INTERACT', 
  HARVEST = 'HARVEST', 
  DESTROY = 'DESTROY',
  BUILD = 'BUILD',
  ZONE = 'ZONE', 
  MERGE = 'MERGE' 
}

export enum SoilState {
  UNTILLED = 'UNTILLED', 
  TILLED = 'TILLED',     
}

export enum TerrainType {
  PLAINS = 'PLAINS',
  MOUNTAIN = 'MOUNTAIN',
  WATER = 'WATER',
  DESERT = 'DESERT',
  SNOW = 'SNOW'
}

export enum BiomeType {
  GRASSLAND = 'GRASSLAND',
  FOREST = 'FOREST',
  DESERT = 'DESERT',
  SNOW = 'SNOW'
}

export enum HazardType {
    NONE = 'NONE',
    THORNS = 'THORNS',      
    BOULDER = 'BOULDER',    
    QUICKSAND = 'QUICKSAND',
    FROST = 'FROST'         
}

export enum VisibilityState {
  HIDDEN = 'HIDDEN',
  VISIBLE = 'VISIBLE'
}

export enum GamePhase {
  MAIN_MENU = 'MAIN_MENU',
  LOBBY = 'LOBBY',
  GAME_SETUP = 'GAME_SETUP',
  LOADING = 'LOADING',
  SPAWN_SELECTION = 'SPAWN_SELECTION',
  PLAYING = 'PLAYING'
}

export enum DiscoveryType {
  NONE = 'NONE',
  RUIN = 'RUIN',
  WONDER = 'WONDER',
  RESOURCE_CACHE = 'RESOURCE_CACHE',
  ANOMALY = 'ANOMALY'
}

export enum WeatherType {
  SUNNY = 'SUNNY',
  RAIN = 'RAIN',
  CLOUDY = 'CLOUDY',
  DROUGHT = 'DROUGHT',
  SNOW = 'SNOW' 
}

export enum SeasonType {
    SPRING = 'SPRING',
    SUMMER = 'SUMMER',
    AUTUMN = 'AUTUMN',
    WINTER = 'WINTER'
}

export enum DisasterType {
  NONE = 'NONE',
  FIRE = 'FIRE',
  PEST = 'PEST'
}

export enum MapOverlay {
    NONE = 'NONE',
    FERTILITY = 'FERTILITY',
    RICHNESS = 'RICHNESS',
    OWNERSHIP = 'OWNERSHIP',
    ZONES = 'ZONES',
    ELEVATION = 'ELEVATION' // NEW
}

export enum ZonePolicy {
    NONE = 'NONE',
    AGRICULTURE_SUPPORT = 'AGRICULTURE_SUPPORT',
    INDUSTRY_SUPPORT = 'INDUSTRY_SUPPORT'
}

export enum AIProvider {
    GEMINI = 'GEMINI',
    DEEPSEEK = 'DEEPSEEK',
    QWEN = 'QWEN'
}

export enum FoodTag {
    SPICY = 'SPICY',
    SWEET = 'SWEET',
    SALTY = 'SALTY',
    SOUR = 'SOUR',
    BITTER = 'BITTER',
    HOT = 'HOT',
    COLD = 'COLD',
    CRISPY = 'CRISPY',
    SOFT = 'SOFT',
    MEAT = 'MEAT',
    VEGGIE = 'VEGGIE',
    SEAFOOD = 'SEAFOOD',
    DAIRY = 'DAIRY',
    SOUP = 'SOUP',
    STAPLE = 'STAPLE', 
    SNACK = 'SNACK',
    FANCY = 'FANCY',
    HEARTY = 'HEARTY', 
    FRUIT = 'FRUIT'
}

// --- NEW ANIMAL TAGS ---
export enum AnimalTag {
    MAMMAL = 'MAMMAL', // 哺乳类
    BIRD = 'BIRD',     // 鸟类
    HERD = 'HERD',     // 群居
    SOLITARY = 'SOLITARY', // 独居
    FORAGER = 'FORAGER', // 觅食者
    LARGE = 'LARGE',   // 大型
    SMALL = 'SMALL',   // 小型
    CUTE = 'CUTE',     // 可爱
    DIRTY = 'DIRTY'    // 喜脏
}
