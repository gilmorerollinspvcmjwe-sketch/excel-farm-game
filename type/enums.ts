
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
  FISHING_HUT: 'FISHING_HUT', // New
} as const;
export type CellType = typeof CellType[keyof typeof CellType] | string;

export const BuildingCategory = {
  FOOD: 'FOOD',
  RESOURCE: 'RESOURCE',
  INFRA: 'INFRA',
  COMMERCIAL: 'COMMERCIAL',
  INDUSTRY: 'INDUSTRY',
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

  // --- Crops ---
  WHEAT: 'WHEAT',
  CORN: 'CORN',
  CARROT: 'CARROT',
  
  // --- Seeds ---
  WHEAT_SEED: 'WHEAT_SEED',
  CORN_SEED: 'CORN_SEED',
  CARROT_SEED: 'CARROT_SEED',

  // --- Animals ---
  CHICKEN: 'CHICKEN',
  DUCK: 'DUCK',
  SHEEP: 'SHEEP',
  PIG: 'PIG',
  COW: 'COW',

  // --- Products ---
  EGG: 'EGG',
  DUCK_FEATHER: 'DUCK_FEATHER',
  WOOL: 'WOOL',
  MILK: 'MILK',
  TRUFFLE: 'TRUFFLE',
  
  // --- Consumables ---
  FEED: 'FEED',
  FERTILIZER: 'FERTILIZER',

  // --- Fishing (New) ---
  GRASS_CARP: 'GRASS_CARP',
  BASS: 'BASS',
  CRAB: 'CRAB',
  
  // --- Baits (New) ---
  DOUGH_BAIT: 'DOUGH_BAIT',
  WORM_BAIT: 'WORM_BAIT',
  STINKY_BAIT: 'STINKY_BAIT'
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
  BAIT: 'BAIT' // New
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
  BUILD = 'BUILD'
}

export enum SoilState {
  UNTILLED = 'UNTILLED', 
  TILLED = 'TILLED',     
}

export enum TerrainType {
  PLAINS = 'PLAINS',
  MOUNTAIN = 'MOUNTAIN',
  WATER = 'WATER'
}

export enum BiomeType {
  GRASSLAND = 'GRASSLAND',
  FOREST = 'FOREST',
  DESERT = 'DESERT'
}

export enum VisibilityState {
  HIDDEN = 'HIDDEN',
  VISIBLE = 'VISIBLE'
}

export enum GamePhase {
  MAIN_MENU = 'MAIN_MENU',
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
    ZONES = 'ZONES'
}

export enum ZonePolicy {
    NONE = 'NONE',
    AGRICULTURE_SUPPORT = 'AGRICULTURE_SUPPORT',
    INDUSTRY_SUPPORT = 'INDUSTRY_SUPPORT'
}
