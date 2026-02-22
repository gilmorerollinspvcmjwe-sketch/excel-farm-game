-- Supabase 水产建筑表更新脚本
-- 添加鱼塘相关建筑到 buildings 表
-- 执行前请备份数据

-- ============================================
-- 1. 添加水产建筑
-- ============================================

-- 蟹笼
INSERT INTO buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config, required_tech_id
) VALUES (
    'CRAB_TRAP', '蟹笼', 'FOOD', '专门用于捕捉螃蟹的陷阱。', '投放诱饵，专门捕捉螃蟹，有更高概率捕获螃蟹。',
    200, 50, 0,
    5, 1, 0,
    2, 0, 0,
    'Anchor', '{"allowed": ["WATER"]}', 'AGRICULTURE_1'
);

-- 渔网
INSERT INTO buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config, required_tech_id
) VALUES (
    'FISHING_NET', '渔网', 'FOOD', '大型渔网，一次可捕获多条鱼。', '使用渔网，有更高的捕获量和效率。',
    300, 100, 30,
    8, 2, 0,
    3, 0, 0,
    'Fish', '{"allowed": ["WATER"]}', 'AGRICULTURE_1'
);

-- 延绳钓
INSERT INTO buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config, required_tech_id
) VALUES (
    'LONGLINE', '延绳钓', 'FOOD', '专业垂钓设备，可捕获大型鱼类。', '专门捕获鲈鱼等大型鱼类的专业设备。',
    400, 120, 0,
    10, 1, 0,
    4, 0, 0,
    'Fish', '{"allowed": ["WATER"]}', 'AGRICULTURE_1'
);

-- 鱼塘
INSERT INTO buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config, required_tech_id
) VALUES (
    'FISH_POND', '鱼塘', 'FOOD', '人工挖掘的鱼塘，用于养殖淡水鱼。', '养殖草鱼，可定期收获，提供稳定的鱼类供应。',
    500, 200, 100,
    10, 1, 0,
    3, 0, 0,
    'Droplets', '{"forbidden": ["MOUNTAIN", "WATER"]}', 'AGRICULTURE_1'
);

-- 网箱
INSERT INTO buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config, required_tech_id
) VALUES (
    'FISH_CAGE', '网箱', 'FOOD', '浮动网箱，在天然水域养殖鲈鱼。', '养殖鲈鱼，生长速度快，品质高。',
    700, 250, 0,
    10, 1, 0,
    3, 0, 0,
    'Droplets', '{"allowed": ["WATER"]}', 'AGRICULTURE_1'
);

-- 蟹池
INSERT INTO buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config, required_tech_id
) VALUES (
    'CRAB_TANK', '蟹池', 'FOOD', '专门养殖螃蟹的水池。', '养殖螃蟹，高价值水产。',
    800, 300, 150,
    12, 1, 0,
    4, 0, 0,
    'Droplets', '{"forbidden": ["MOUNTAIN"]}', 'AGRICULTURE_1'
);

-- ============================================
-- 2. 验证插入结果
-- ============================================

-- 查询所有水产建筑
SELECT id, name, category, cost_gold, cost_wood, cost_stone, maintenance_cost, worker_capacity, required_tech_id
FROM buildings
WHERE id IN ('CRAB_TRAP', 'FISHING_NET', 'LONGLINE', 'FISH_POND', 'FISH_CAGE', 'CRAB_TANK')
ORDER BY cost_gold;

-- ============================================
-- 3. 如果建筑已存在则更新（可选）
-- ============================================

-- 如果需要更新现有建筑，可以使用以下语句：
/*
UPDATE buildings SET
    name = '蟹笼',
    category = 'FOOD',
    description = '专门用于捕捉螃蟹的陷阱。',
    effect_description = '投放诱饵，专门捕捉螃蟹，有更高概率捕获螃蟹。',
    cost_gold = 200,
    cost_wood = 50,
    cost_stone = 0,
    maintenance_cost = 5,
    worker_capacity = 1,
    build_time = 2,
    icon_name = 'Anchor',
    terrain_config = '{"allowed": ["WATER"]}',
    required_tech_id = 'AGRICULTURE_1'
WHERE id = 'CRAB_TRAP';

UPDATE buildings SET
    name = '渔网',
    category = 'FOOD',
    description = '大型渔网，一次可捕获多条鱼。',
    effect_description = '使用渔网，有更高的捕获量和效率。',
    cost_gold = 300,
    cost_wood = 100,
    cost_stone = 30,
    maintenance_cost = 8,
    worker_capacity = 2,
    build_time = 3,
    icon_name = 'Fish',
    terrain_config = '{"allowed": ["WATER"]}',
    required_tech_id = 'AGRICULTURE_1'
WHERE id = 'FISHING_NET';

UPDATE buildings SET
    name = '延绳钓',
    category = 'FOOD',
    description = '专业垂钓设备，可捕获大型鱼类。',
    effect_description = '专门捕获鲈鱼等大型鱼类的专业设备。',
    cost_gold = 400,
    cost_wood = 120,
    cost_stone = 0,
    maintenance_cost = 10,
    worker_capacity = 1,
    build_time = 4,
    icon_name = 'Fish',
    terrain_config = '{"allowed": ["WATER"]}',
    required_tech_id = 'AGRICULTURE_1'
WHERE id = 'LONGLINE';

UPDATE buildings SET
    name = '鱼塘',
    category = 'FOOD',
    description = '人工挖掘的鱼塘，用于养殖淡水鱼。',
    effect_description = '养殖草鱼，可定期收获，提供稳定的鱼类供应。',
    cost_gold = 500,
    cost_wood = 200,
    cost_stone = 100,
    maintenance_cost = 10,
    worker_capacity = 1,
    build_time = 3,
    icon_name = 'Droplets',
    terrain_config = '{"forbidden": ["MOUNTAIN", "WATER"]}',
    required_tech_id = 'AGRICULTURE_1'
WHERE id = 'FISH_POND';

UPDATE buildings SET
    name = '网箱',
    category = 'FOOD',
    description = '浮动网箱，在天然水域养殖鲈鱼。',
    effect_description = '养殖鲈鱼，生长速度快，品质高。',
    cost_gold = 700,
    cost_wood = 250,
    cost_stone = 0,
    maintenance_cost = 10,
    worker_capacity = 1,
    build_time = 3,
    icon_name = 'Droplets',
    terrain_config = '{"allowed": ["WATER"]}',
    required_tech_id = 'AGRICULTURE_1'
WHERE id = 'FISH_CAGE';

UPDATE buildings SET
    name = '蟹池',
    category = 'FOOD',
    description = '专门养殖螃蟹的水池。',
    effect_description = '养殖螃蟹，高价值水产。',
    cost_gold = 800,
    cost_wood = 300,
    cost_stone = 150,
    maintenance_cost = 12,
    worker_capacity = 1,
    build_time = 4,
    icon_name = 'Droplets',
    terrain_config = '{"forbidden": ["MOUNTAIN"]}',
    required_tech_id = 'AGRICULTURE_1'
WHERE id = 'CRAB_TANK';
*/

-- ============================================
-- 4. 删除建筑（如果需要）
-- ============================================

-- 如果需要删除某个建筑：
/*
DELETE FROM buildings WHERE id = 'CRAB_TRAP';
DELETE FROM buildings WHERE id = 'FISHING_NET';
DELETE FROM buildings WHERE id = 'LONGLINE';
DELETE FROM buildings WHERE id = 'FISH_POND';
DELETE FROM buildings WHERE id = 'FISH_CAGE';
DELETE FROM buildings WHERE id = 'CRAB_TANK';
*/
