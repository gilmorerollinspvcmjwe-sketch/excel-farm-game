
import { supabase } from './supabaseClient';
import { ItemDef, BuildingDef, TechNode, TraitDef, RecipeDef, FoodTagDef, ItemType, ItemCategory, FoodTag } from '../types';
import { overrideItems, registerItem } from '../data/items';
import { overrideBuildings, overrideTechs } from '../data/gameData';
import { overrideTraits } from '../data/traits';
import { overrideRecipes, overrideTags, registerRecipe } from '../data/recipes';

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

// NEW MAPPERS
const mapRecipe = (row: any): RecipeDef => ({
    id: row.id,
    name: row.name,
    description: row.description,
    inputs: row.inputs, // Expecting JSON structure from DB: [{item: string, count: number}]
    outputItemId: row.output_item_id,
    baseStats: row.base_stats, // Expecting JSON: {calories: number, delicacy: number, cost: number}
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

export const loadGameConfig = async (): Promise<{ success: boolean; message?: string }> => {
    try {
        console.log("Fetching config from Supabase...");
        
        // Parallel Fetch
        const [itemsRes, buildingsRes, techsRes, traitsRes, recipesRes, tagsRes] = await Promise.all([
            supabase.from('game_items').select('*'),
            supabase.from('game_buildings').select('*'),
            supabase.from('game_techs').select('*'),
            supabase.from('game_traits').select('*'),
            supabase.from('game_recipes').select('*'),
            supabase.from('game_food_tags').select('*')
        ]);

        if (itemsRes.error) console.warn("Items fetch error:", itemsRes.error);
        if (buildingsRes.error) console.warn("Buildings fetch error:", buildingsRes.error);
        if (techsRes.error) console.warn("Techs fetch error:", techsRes.error);
        if (traitsRes.error) console.warn("Traits fetch error:", traitsRes.error);
        
        // Don't throw for recipes/tags if table doesn't exist yet (backward compat)
        if (recipesRes.error && recipesRes.error.code !== '42P01') console.warn("Recipes fetch error:", recipesRes.error);

        // Process Items
        if (itemsRes.data) {
            const newItems: Record<string, ItemDef> = {};
            itemsRes.data.forEach(row => {
                const item = mapItem(row);
                newItems[item.type] = item;
            });
            overrideItems(newItems);
        }

        // Process Buildings
        if (buildingsRes.data) {
            const newBuildings: Record<string, BuildingDef> = {};
            buildingsRes.data.forEach(row => {
                const b = mapBuilding(row);
                newBuildings[b.type] = b;
            });
            overrideBuildings(newBuildings);
        }

        // Process Techs
        if (techsRes.data) {
            const newTechs: Record<string, TechNode> = {};
            techsRes.data.forEach(row => {
                const t = mapTech(row);
                newTechs[t.id] = t;
            });
            overrideTechs(newTechs);
        }

        // Process Traits
        if (traitsRes.data) {
            const newTraits: Record<string, TraitDef> = {};
            traitsRes.data.forEach(row => {
                const t = mapTrait(row);
                newTraits[t.id] = t;
            });
            overrideTraits(newTraits);
        }

        // Process Recipes
        if (recipesRes.data) {
            const newRecipes: Record<string, RecipeDef> = {};
            recipesRes.data.forEach(row => {
                const r = mapRecipe(row);
                newRecipes[r.id] = r;
                
                // If output item doesn't exist in ITEMS yet (auto-generated cuisine), register a placeholder
                // This ensures the item can be rendered in UI even if not in `game_items` table
                // Ideally, output items should be in `game_items`, but for dynamic recipes we might need on-the-fly registration.
                /*
                if (!ITEMS[r.outputItemId]) {
                    registerItem({
                        type: r.outputItemId,
                        name: r.name, // Use recipe name as item name
                        category: ItemCategory.CUISINE,
                        buyPrice: r.baseStats.cost * 2,
                        sellPrice: r.baseStats.cost,
                        nutrition: r.baseStats.calories,
                        tags: r.tags,
                        iconName: 'Utensils'
                    });
                }
                */
            });
            overrideRecipes(newRecipes);
        }

        // Process Tags
        if (tagsRes.data) {
            const newTags: Record<string, FoodTagDef> = {};
            tagsRes.data.forEach(row => {
                const t = mapTag(row);
                newTags[t.id] = t;
            });
            overrideTags(newTags);
        }

        console.log("Config loaded successfully.");

        return { success: true };

    } catch (error: any) {
        console.error("Failed to load config from Supabase:", error);
        return { success: false, message: error.message || "Unknown error" };
    }
};
