
import { supabase } from './supabaseClient';
import { ItemDef, BuildingDef, TechNode, TraitDef } from '../types';
import { overrideItems } from '../data/items';
import { overrideBuildings, overrideTechs } from '../data/gameData';
import { overrideTraits } from '../data/traits';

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
    rarity: row.rarity, // New
    tier: row.tier,     // New
    ...(row.config || {}) // Flatten JSONB config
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

export const loadGameConfig = async (): Promise<{ success: boolean; message?: string }> => {
    try {
        console.log("Fetching config from Supabase...");
        
        // Parallel Fetch
        const [itemsRes, buildingsRes, techsRes, traitsRes] = await Promise.all([
            supabase.from('game_items').select('*'),
            supabase.from('game_buildings').select('*'),
            supabase.from('game_techs').select('*'),
            supabase.from('game_traits').select('*')
        ]);

        if (itemsRes.error) throw itemsRes.error;
        if (buildingsRes.error) throw buildingsRes.error;
        if (techsRes.error) throw techsRes.error;
        if (traitsRes.error) throw traitsRes.error;

        // Process Items
        const newItems: Record<string, ItemDef> = {};
        itemsRes.data.forEach(row => {
            const item = mapItem(row);
            newItems[item.type] = item;
        });
        overrideItems(newItems);

        // Process Buildings
        const newBuildings: Record<string, BuildingDef> = {};
        buildingsRes.data.forEach(row => {
            const b = mapBuilding(row);
            newBuildings[b.type] = b;
        });
        overrideBuildings(newBuildings);

        // Process Techs
        const newTechs: Record<string, TechNode> = {};
        techsRes.data.forEach(row => {
            const t = mapTech(row);
            newTechs[t.id] = t;
        });
        overrideTechs(newTechs);

        // Process Traits
        const newTraits: Record<string, TraitDef> = {};
        traitsRes.data.forEach(row => {
            const t = mapTrait(row);
            newTraits[t.id] = t;
        });
        overrideTraits(newTraits);

        console.log("Config loaded successfully:", { 
            items: Object.keys(newItems).length, 
            buildings: Object.keys(newBuildings).length,
            traits: Object.keys(newTraits).length
        });

        return { success: true };

    } catch (error: any) {
        console.error("Failed to load config from Supabase:", error);
        return { success: false, message: error.message || "Unknown error" };
    }
};
