
import { supabase } from './supabaseClient';
import { ItemDef, BuildingDef, TechNode, TraitDef, RecipeDef, FoodTagDef, QuestDef, AnimalTagDef } from '../types';
import { overrideItems } from '../data/items';
import { overrideBuildings, overrideTechs } from '../data/gameData';
import { overrideTraits } from '../data/traits';
import { overrideRecipes, overrideTags } from '../data/recipes';
import { overrideQuests } from '../data/quests';
import { overrideAnimalTags } from '../data/animalTags';

// Data mapping helpers to convert Snake Case (DB) to Camel Case (App)
const mapItem = (row: any): ItemDef => ({
    type: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    buyPrice: row.buy_price,
    sellPrice: row.sell_price,
    nutrition: row.nutrition,
    iconName: row.icon_name,
    rarity: row.rarity,
    tier: row.tier,
    tags: row.tags || [], 
    baseItem: row.base_item_id, // NEW: Map database column
    ...(row.config || {}) 
});

const mapBuilding = (row: any): BuildingDef => ({
    type: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    effectDescription: row.effect_description,
    cost: { gold: row.cost_gold, wood: row.cost_wood },
    workerCapacity: row.worker_capacity,
    storageBonus: row.storage_bonus,
    buildTime: row.build_time,
    requiredTech: row.required_tech_id,
    iconName: row.icon_name,
    allowedTerrains: row.terrain_config?.allowed,
    forbiddenTerrains: row.terrain_config?.forbidden,
});

const mapTech = (row: any): TechNode => ({
    id: row.id,
    name: row.name,
    description: row.description,
    cost: { gold: row.cost_gold, wood: row.cost_wood },
    prerequisites: row.prerequisites || []
});

const mapTrait = (row: any): TraitDef => ({
    id: row.id,
    name: row.name,
    description: row.description,
    color: row.color,
    effects: row.effects || {}
});

const mapRecipe = (row: any): RecipeDef => ({
    id: row.id,
    name: row.name,
    description: row.description,
    inputs: row.inputs, 
    outputItemId: row.output_item_id,
    baseStats: row.base_stats, 
    tags: row.tags || [],
    unlockCondition: row.unlock_condition,
    craftTime: row.craft_time
});

const mapTag = (row: any): FoodTagDef => ({
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description
});

const mapQuest = (row: any): QuestDef => ({
    id: row.id,
    category: row.category,
    tags: row.tags || [],
    titleTemplate: row.config?.titleTemplate || "Unknown Quest",
    descTemplate: row.config?.descTemplate || "No description.",
    goals: row.config?.goals || [],
    rewards: row.config?.rewards || [],
    unlockCondition: row.config?.unlockCondition,
    duration: row.config?.duration,
    autoClaim: row.config?.autoClaim
});

const mapAnimalTag = (row: any): AnimalTagDef => ({
    id: row.id,
    name: row.name,
    description: row.description,
    color: row.color,
    effects: row.effects || {}
});

export const loadGameConfig = async (): Promise<{ success: boolean; message?: string }> => {
    try {
        console.log("Fetching config from Supabase...");
        
        // Parallel Fetch
        const [itemsRes, buildingsRes, techsRes, traitsRes, recipesRes, tagsRes, questsRes, animalTagsRes] = await Promise.all([
            supabase.from('game_items').select('*'),
            supabase.from('game_buildings').select('*'),
            supabase.from('game_techs').select('*'),
            supabase.from('game_traits').select('*'),
            supabase.from('game_recipes').select('*'),
            supabase.from('game_food_tags').select('*'),
            supabase.from('game_quests').select('*'),
            supabase.from('game_animal_tags').select('*')
        ]);

        if (itemsRes.error) console.warn("Items fetch error:", itemsRes.error);
        
        // Process Items
        if (itemsRes.data) {
            const newItems: Record<string, ItemDef> = {};
            itemsRes.data.forEach(row => { newItems[row.id] = mapItem(row); });
            overrideItems(newItems);
        }

        // Process Buildings
        if (buildingsRes.data) {
            const newBuildings: Record<string, BuildingDef> = {};
            buildingsRes.data.forEach(row => { newBuildings[row.id] = mapBuilding(row); });
            overrideBuildings(newBuildings);
        }

        // Process Techs
        if (techsRes.data) {
            const newTechs: Record<string, TechNode> = {};
            techsRes.data.forEach(row => { newTechs[row.id] = mapTech(row); });
            overrideTechs(newTechs);
        }

        // Process Traits
        if (traitsRes.data) {
            const newTraits: Record<string, TraitDef> = {};
            traitsRes.data.forEach(row => { newTraits[row.id] = mapTrait(row); });
            overrideTraits(newTraits);
        }

        // Process Recipes
        if (recipesRes.data) {
            const newRecipes: Record<string, RecipeDef> = {};
            recipesRes.data.forEach(row => { newRecipes[row.id] = mapRecipe(row); });
            overrideRecipes(newRecipes);
        }

        // Process Food Tags
        if (tagsRes.data) {
            const newTags: Record<string, FoodTagDef> = {};
            tagsRes.data.forEach(row => { newTags[row.id] = mapTag(row); });
            overrideTags(newTags);
        }

        // Process Quests
        if (questsRes.data) {
            const newQuests: Record<string, QuestDef> = {};
            questsRes.data.forEach(row => { newQuests[row.id] = mapQuest(row); });
            overrideQuests(newQuests);
        }

        // Process Animal Tags
        if (animalTagsRes.data) {
            const newAnimalTags: Record<string, AnimalTagDef> = {};
            animalTagsRes.data.forEach(row => { newAnimalTags[row.id] = mapAnimalTag(row); });
            overrideAnimalTags(newAnimalTags);
        }

        console.log("Config loaded successfully.");
        return { success: true };

    } catch (error: any) {
        console.error("Failed to load config from Supabase:", error);
        return { success: false, message: error.message || "Unknown error" };
    }
};
