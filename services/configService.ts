
import { supabase } from './supabaseClient';
import { ItemDef, BuildingDef, TechNode, TraitDef, RecipeDef, FoodTagDef, QuestDef, AnimalTagDef, SkillDef, MonsterDef, DungeonDef, LootEntry, PersonalityDef, EquipmentDef } from '../types';
import { overrideItems } from '../data/items';
import { overrideBuildings, overrideTechs } from '../data/gameData';
import { overrideTraits, overridePersonalities } from '../data/traits';
import { overrideRecipes, overrideTags } from '../data/recipes';
import { overrideQuests } from '../data/quests';
import { overrideAnimalTags } from '../data/animalTags';
import { overrideSkills } from '../data/skills';
import { overrideMonsters } from '../data/monsters';
import { overrideDungeons } from '../data/dungeons';
import { overrideLootTables } from '../systems/lootSystem';
import { overrideEquipment } from '../data/equipment';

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
    baseItem: row.base_item_id,
    // Unified Equipment Fields
    slot: row.slot,
    baseStats: row.base_stats,
    bonusStats: row.bonus_stats,
    efficiency: row.efficiency,
    warmth: row.warmth,
    ...(row.config || {}) 
});

const mapBuilding = (row: any): BuildingDef => ({
    type: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    effectDescription: row.effect_description,
    cost: { gold: row.cost_gold, wood: row.cost_wood },
    maintenanceCost: row.maintenance_cost || 0,
    workerCapacity: row.worker_capacity,
    storageBonus: row.storage_bonus,
    buildTime: row.build_time,
    requiredTech: row.required_tech_id,
    iconName: row.icon_name,
    allowedTerrains: row.terrain_config?.allowed,
    forbiddenTerrains: row.terrain_config?.forbidden,
    residentCapacity: row.resident_capacity,
    popCapBonus: row.pop_cap_bonus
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

const mapPersonality = (row: any): PersonalityDef => ({
    id: row.id,
    name: row.name,
    description: row.description,
    behaviorFlags: row.behavior_flags || {},
    mbtiOptions: row.mbti_options || [] 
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
    craftTime: row.craft_time,
    category: row.category || 'KITCHEN' 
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

const mapSkill = (row: any): SkillDef => ({
    id: row.id,
    name: row.name,
    description: row.description,
    type: row.type,
    cost: row.cost,
    power: row.power,
    cooldown: row.cooldown,
    target: row.target,
    iconName: row.icon_name,
    ...(row.config || {}) 
});

const mapMonster = (row: any): MonsterDef => ({
    id: row.id,
    name: row.name,
    type: row.type,
    level: row.level,
    description: row.description,
    xpReward: row.xp_reward,
    baseStats: row.base_stats || {},
    combatStats: row.combat_stats || {},
    skills: row.skills || [],
    lootTable: row.loot_table || [],
    imageUrl: row.image_url
});

const mapDungeon = (row: any): DungeonDef => ({
    id: row.id,
    name: row.name,
    description: row.description,
    theme: row.theme,
    recommendedLevel: row.recommended_level,
    minTeamSize: row.team_config?.min || 1,
    maxTeamSize: row.team_config?.max || 3,
    cost: row.cost || { stamina: 0, gold: 0 },
    stages: [], 
    enemyPool: row.enemy_pool || [],
    bossPool: row.boss_pool || [],
    rewardsPreview: row.rewards_preview || []
});

export const loadGameConfig = async (): Promise<{ success: boolean; message?: string }> => {
    try {
        console.group("📊 Supabase Config Sync");
        console.time("DB Fetch");
        
        // Removed separate equipment table fetch
        const [
            itemsRes, buildingsRes, techsRes, traitsRes, recipesRes, 
            tagsRes, questsRes, animalTagsRes, skillsRes, monstersRes, 
            dungeonsRes, lootRes, personalitiesRes
        ] = await Promise.all([
            supabase.from('game_items').select('*'),
            supabase.from('game_buildings').select('*'),
            supabase.from('game_techs').select('*'),
            supabase.from('game_traits').select('*'),
            supabase.from('game_recipes').select('*'),
            supabase.from('game_food_tags').select('*'),
            supabase.from('game_quests').select('*'),
            supabase.from('game_animal_tags').select('*'),
            supabase.from('game_skills').select('*'),
            supabase.from('game_monsters').select('*'),
            supabase.from('game_dungeons').select('*'),
            supabase.from('game_loot_tables').select('*'),
            supabase.from('game_personalities').select('*')
        ]);

        console.timeEnd("DB Fetch");

        // --- Helper to log and return data ---
        const processData = (res: any, name: string) => {
            if (res.error) {
                console.error(`❌ Error loading ${name}:`, res.error.message);
                return [];
            }
            if (!res.data || res.data.length === 0) {
                console.warn(`⚠️ Warning: ${name} table is empty or access denied (RLS).`);
                return [];
            }
            console.log(`✅ Loaded ${res.data.length} ${name}`);
            return res.data;
        };

        // Process Items & Extract Equipment
        const items = processData(itemsRes, "Items");
        if (items.length > 0) {
            const newItems: Record<string, ItemDef> = {};
            const newEquipment: Record<string, EquipmentDef> = {};

            items.forEach((row: any) => { 
                const item = mapItem(row);
                newItems[row.id] = item;
                
                // If it has a slot or is category EQUIPMENT, treat as equipment def too
                if (item.slot || item.category === 'EQUIPMENT') {
                    newEquipment[item.type] = {
                        id: item.type,
                        name: item.name,
                        type: (item.baseStats && item.baseStats.atk) ? 'WEAPON' : 'ARMOR', // Basic inference
                        slot: item.slot || 'ACC', // Fallback
                        rarity: item.rarity || 'COMMON',
                        baseStats: item.baseStats || {},
                        bonusStats: item.bonusStats || {},
                        efficiency: item.efficiency,
                        warmth: item.warmth,
                        iconName: item.iconName,
                        description: item.description,
                        cost: item.buyPrice || 0
                    } as EquipmentDef;
                }
            });
            
            overrideItems(newItems);
            overrideEquipment(newEquipment);
        }

        // Process Buildings
        const buildings = processData(buildingsRes, "Buildings");
        if (buildings.length > 0) {
            const newBuildings: Record<string, BuildingDef> = {};
            buildings.forEach((row: any) => { newBuildings[row.id] = mapBuilding(row); });
            overrideBuildings(newBuildings);
        }

        // Process Techs
        const techs = processData(techsRes, "Techs");
        if (techs.length > 0) {
            const newTechs: Record<string, TechNode> = {};
            techs.forEach((row: any) => { newTechs[row.id] = mapTech(row); });
            overrideTechs(newTechs);
        }

        // Process Traits
        const traits = processData(traitsRes, "Traits");
        if (traits.length > 0) {
            const newTraits: Record<string, TraitDef> = {};
            traits.forEach((row: any) => { newTraits[row.id] = mapTrait(row); });
            overrideTraits(newTraits);
        }

        // Process Personalities
        const personalities = processData(personalitiesRes, "Personalities");
        if (personalities.length > 0) {
            const newPersonalities: Record<string, PersonalityDef> = {};
            personalities.forEach((row: any) => { newPersonalities[row.id] = mapPersonality(row); });
            overridePersonalities(newPersonalities);
        }

        // Process Recipes
        const recipes = processData(recipesRes, "Recipes");
        if (recipes.length > 0) {
            const newRecipes: Record<string, RecipeDef> = {};
            recipes.forEach((row: any) => { newRecipes[row.id] = mapRecipe(row); });
            overrideRecipes(newRecipes);
        }

        // Process Food Tags
        const tags = processData(tagsRes, "Food Tags");
        if (tags.length > 0) {
            const newTags: Record<string, FoodTagDef> = {};
            tags.forEach((row: any) => { newTags[row.id] = mapTag(row); });
            overrideTags(newTags);
        }

        // Process Quests
        const quests = processData(questsRes, "Quests");
        if (quests.length > 0) {
            const newQuests: Record<string, QuestDef> = {};
            quests.forEach((row: any) => { newQuests[row.id] = mapQuest(row); });
            overrideQuests(newQuests);
        }

        // Process Animal Tags
        const animalTags = processData(animalTagsRes, "Animal Tags");
        if (animalTags.length > 0) {
            const newAnimalTags: Record<string, AnimalTagDef> = {};
            animalTags.forEach((row: any) => { newAnimalTags[row.id] = mapAnimalTag(row); });
            overrideAnimalTags(newAnimalTags);
        }

        // Process Skills
        const skills = processData(skillsRes, "Skills");
        if (skills.length > 0) {
            const newSkills: Record<string, SkillDef> = {};
            skills.forEach((row: any) => { newSkills[row.id] = mapSkill(row); });
            overrideSkills(newSkills);
        }

        // Process Monsters
        const monsters = processData(monstersRes, "Monsters");
        if (monsters.length > 0) {
            const newMonsters: Record<string, MonsterDef> = {};
            monsters.forEach((row: any) => { newMonsters[row.id] = mapMonster(row); });
            overrideMonsters(newMonsters);
        }

        // Process Dungeons
        const dungeons = processData(dungeonsRes, "Dungeons");
        if (dungeons.length > 0) {
            const newDungeons: Record<string, DungeonDef> = {};
            dungeons.forEach((row: any) => { newDungeons[row.id] = mapDungeon(row); });
            overrideDungeons(newDungeons);
        }

        // Process Loot Tables
        const loot = processData(lootRes, "Loot Tables");
        if (loot.length > 0) {
            const newLootTables: Record<string, LootEntry[]> = {};
            loot.forEach((row: any) => {
                if (!newLootTables[row.box_item_id]) {
                    newLootTables[row.box_item_id] = [];
                }
                newLootTables[row.box_item_id].push({
                    itemId: row.loot_item_id,
                    min: row.min_amount,
                    max: row.max_amount,
                    chance: row.chance
                });
            });
            overrideLootTables(newLootTables);
        }

        console.log("✅ All configs synchronized successfully.");
        console.groupEnd();
        
        return { success: true };

    } catch (error: any) {
        console.error("Failed to load config from Supabase:", error);
        console.groupEnd();
        return { success: false, message: error.message || "Unknown error" };
    }
};
