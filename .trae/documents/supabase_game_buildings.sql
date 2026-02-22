-- Supabase game_buildings 表更新脚本
-- 添加水产建筑和游客建筑
-- 执行前请备份数据

-- ============================================
-- 1. 添加水产建筑
-- ============================================

-- 蟹笼
INSERT INTO game_buildings (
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
INSERT INTO game_buildings (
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
INSERT INTO game_buildings (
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
INSERT INTO game_buildings (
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
INSERT INTO game_buildings (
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
INSERT INTO game_buildings (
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
-- 2. 添加游客消费建筑
-- ============================================

-- 简易旅馆
INSERT INTO game_buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config, required_tech_id
) VALUES (
    'HOTEL_1', '简易旅馆', 'CONSUMER', '提供基础住宿服务，吸引普通游客。', '可容纳2名游客，提供基础住宿收入。',
    500, 200, 0,
    10, 1, 0,
    2, 0, 0,
    'Home', '{"forbidden": ["WATER", "MOUNTAIN"]}', NULL
);

-- 舒适旅馆
INSERT INTO game_buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config, required_tech_id
) VALUES (
    'HOTEL_2', '舒适旅馆', 'CONSUMER', '提供舒适的住宿体验，吸引中高端游客。', '可容纳4名游客，提供更高住宿收入。',
    1500, 400, 200,
    25, 2, 0,
    3, 0, 0,
    'Home', '{"forbidden": ["WATER", "MOUNTAIN"]}', NULL
);

-- 豪华旅馆
INSERT INTO game_buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config, required_tech_id
) VALUES (
    'HOTEL_3', '豪华旅馆', 'CONSUMER', '提供奢华的住宿服务，吸引高端游客。', '可容纳8名游客，提供高额住宿收入。',
    5000, 1000, 500,
    50, 4, 0,
    5, 0, 0,
    'Home', '{"forbidden": ["WATER", "MOUNTAIN"]}', NULL
);

-- 餐厅
INSERT INTO game_buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config, required_tech_id
) VALUES (
    'RESTAURANT', '餐厅', 'CONSUMER', '提供各类美食，满足游客的餐饮需求。', '可同时服务6名游客，提供餐饮收入。',
    800, 300, 100,
    15, 2, 0,
    2, 0, 0,
    'UtensilsCrossed', '{"forbidden": ["WATER", "MOUNTAIN"]}', NULL
);

-- 小吃摊
INSERT INTO game_buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config, required_tech_id
) VALUES (
    'SNACK_STAND', '小吃摊', 'CONSUMER', '提供快捷小吃，价格实惠。', '可同时服务3名游客，提供小吃收入。',
    200, 100, 0,
    5, 1, 0,
    1, 0, 0,
    'Cookie', '{"forbidden": ["WATER", "MOUNTAIN"]}', NULL
);

-- 装备商店
INSERT INTO game_buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config, required_tech_id
) VALUES (
    'EQUIPMENT_SHOP', '装备商店', 'CONSUMER', '出售各类装备，满足游客购物需求。', '可同时服务4名游客，提供装备销售收入。',
    1200, 400, 200,
    20, 2, 0,
    3, 0, 0,
    'ShoppingBag', '{"forbidden": ["WATER", "MOUNTAIN"]}', NULL
);

-- 纪念品店
INSERT INTO game_buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config, required_tech_id
) VALUES (
    'SOUVENIR_SHOP', '纪念品店', 'CONSUMER', '出售特色纪念品，让游客带走美好回忆。', '可同时服务5名游客，提供纪念品收入。',
    600, 200, 100,
    12, 1, 0,
    2, 0, 0,
    'Gift', '{"forbidden": ["WATER", "MOUNTAIN"]}', NULL
);

-- ============================================
-- 3. 验证插入结果
-- ============================================

-- 查询所有新增建筑
SELECT id, name, category, cost_gold, cost_wood, cost_stone, maintenance_cost, worker_capacity, required_tech_id
FROM game_buildings
WHERE id IN ('CRAB_TRAP', 'FISHING_NET', 'LONGLINE', 'FISH_POND', 'FISH_CAGE', 'CRAB_TANK',
             'HOTEL_1', 'HOTEL_2', 'HOTEL_3', 'RESTAURANT', 'SNACK_STAND', 'EQUIPMENT_SHOP', 'SOUVENIR_SHOP')
ORDER BY category, cost_gold;

-- ============================================
-- 4. 如果建筑已存在则更新（可选）
-- ============================================

-- 如果需要更新现有建筑，取消注释以下语句：

-- 蟹笼
-- UPDATE game_buildings SET name = '蟹笼', category = 'FOOD', description = '专门用于捕捉螃蟹的陷阱。', effect_description = '投放诱饵，专门捕捉螃蟹，有更高概率捕获螃蟹。', cost_gold = 200, cost_wood = 50, cost_stone = 0, maintenance_cost = 5, worker_capacity = 1, build_time = 2, icon_name = 'Anchor', terrain_config = '{"allowed": ["WATER"]}', required_tech_id = 'AGRICULTURE_1' WHERE id = 'CRAB_TRAP';

-- 渔网
-- UPDATE game_buildings SET name = '渔网', category = 'FOOD', description = '大型渔网，一次可捕获多条鱼。', effect_description = '使用渔网，有更高的捕获量和效率。', cost_gold = 300, cost_wood = 100, cost_stone = 30, maintenance_cost = 8, worker_capacity = 2, build_time = 3, icon_name = 'Fish', terrain_config = '{"allowed": ["WATER"]}', required_tech_id = 'AGRICULTURE_1' WHERE id = 'FISHING_NET';

-- 延绳钓
-- UPDATE game_buildings SET name = '延绳钓', category = 'FOOD', description = '专业垂钓设备，可捕获大型鱼类。', effect_description = '专门捕获鲈鱼等大型鱼类的专业设备。', cost_gold = 400, cost_wood = 120, cost_stone = 0, maintenance_cost = 10, worker_capacity = 1, build_time = 4, icon_name = 'Fish', terrain_config = '{"allowed": ["WATER"]}', required_tech_id = 'AGRICULTURE_1' WHERE id = 'LONGLINE';

-- 鱼塘
-- UPDATE game_buildings SET name = '鱼塘', category = 'FOOD', description = '人工挖掘的鱼塘，用于养殖淡水鱼。', effect_description = '养殖草鱼，可定期收获，提供稳定的鱼类供应。', cost_gold = 500, cost_wood = 200, cost_stone = 100, maintenance_cost = 10, worker_capacity = 1, build_time = 3, icon_name = 'Droplets', terrain_config = '{"forbidden": ["MOUNTAIN", "WATER"]}', required_tech_id = 'AGRICULTURE_1' WHERE id = 'FISH_POND';

-- 网箱
-- UPDATE game_buildings SET name = '网箱', category = 'FOOD', description = '浮动网箱，在天然水域养殖鲈鱼。', effect_description = '养殖鲈鱼，生长速度快，品质高。', cost_gold = 700, cost_wood = 250, cost_stone = 0, maintenance_cost = 10, worker_capacity = 1, build_time = 3, icon_name = 'Droplets', terrain_config = '{"allowed": ["WATER"]}', required_tech_id = 'AGRICULTURE_1' WHERE id = 'FISH_CAGE';

-- 蟹池
-- UPDATE game_buildings SET name = '蟹池', category = 'FOOD', description = '专门养殖螃蟹的水池。', effect_description = '养殖螃蟹，高价值水产。', cost_gold = 800, cost_wood = 300, cost_stone = 150, maintenance_cost = 12, worker_capacity = 1, build_time = 4, icon_name = 'Droplets', terrain_config = '{"forbidden": ["MOUNTAIN"]}', required_tech_id = 'AGRICULTURE_1' WHERE id = 'CRAB_TANK';

-- 简易旅馆
-- UPDATE game_buildings SET name = '简易旅馆', category = 'CONSUMER', description = '提供基础住宿服务，吸引普通游客。', effect_description = '可容纳2名游客，提供基础住宿收入。', cost_gold = 500, cost_wood = 200, cost_stone = 0, maintenance_cost = 10, worker_capacity = 1, build_time = 2, icon_name = 'Home', terrain_config = '{"forbidden": ["WATER", "MOUNTAIN"]}', required_tech_id = NULL WHERE id = 'HOTEL_1';

-- 舒适旅馆
-- UPDATE game_buildings SET name = '舒适旅馆', category = 'CONSUMER', description = '提供舒适的住宿体验，吸引中高端游客。', effect_description = '可容纳4名游客，提供更高住宿收入。', cost_gold = 1500, cost_wood = 400, cost_stone = 200, maintenance_cost = 25, worker_capacity = 2, build_time = 3, icon_name = 'Home', terrain_config = '{"forbidden": ["WATER", "MOUNTAIN"]}', required_tech_id = NULL WHERE id = 'HOTEL_2';

-- 豪华旅馆
-- UPDATE game_buildings SET name = '豪华旅馆', category = 'CONSUMER', description = '提供奢华的住宿服务，吸引高端游客。', effect_description = '可容纳8名游客，提供高额住宿收入。', cost_gold = 5000, cost_wood = 1000, cost_stone = 500, maintenance_cost = 50, worker_capacity = 4, build_time = 5, icon_name = 'Home', terrain_config = '{"forbidden": ["WATER", "MOUNTAIN"]}', required_tech_id = NULL WHERE id = 'HOTEL_3';

-- 餐厅
-- UPDATE game_buildings SET name = '餐厅', category = 'CONSUMER', description = '提供各类美食，满足游客的餐饮需求。', effect_description = '可同时服务6名游客，提供餐饮收入。', cost_gold = 800, cost_wood = 300, cost_stone = 100, maintenance_cost = 15, worker_capacity = 2, build_time = 2, icon_name = 'UtensilsCrossed', terrain_config = '{"forbidden": ["WATER", "MOUNTAIN"]}', required_tech_id = NULL WHERE id = 'RESTAURANT';

-- 小吃摊
-- UPDATE game_buildings SET name = '小吃摊', category = 'CONSUMER', description = '提供快捷小吃，价格实惠。', effect_description = '可同时服务3名游客，提供小吃收入。', cost_gold = 200, cost_wood = 100, cost_stone = 0, maintenance_cost = 5, worker_capacity = 1, build_time = 1, icon_name = 'Cookie', terrain_config = '{"forbidden": ["WATER", "MOUNTAIN"]}', required_tech_id = NULL WHERE id = 'SNACK_STAND';

-- 装备商店
-- UPDATE game_buildings SET name = '装备商店', category = 'CONSUMER', description = '出售各类装备，满足游客购物需求。', effect_description = '可同时服务4名游客，提供装备销售收入。', cost_gold = 1200, cost_wood = 400, cost_stone = 200, maintenance_cost = 20, worker_capacity = 2, build_time = 3, icon_name = 'ShoppingBag', terrain_config = '{"forbidden": ["WATER", "MOUNTAIN"]}', required_tech_id = NULL WHERE id = 'EQUIPMENT_SHOP';

-- 纪念品店
-- UPDATE game_buildings SET name = '纪念品店', category = 'CONSUMER', description = '出售特色纪念品，让游客带走美好回忆。', effect_description = '可同时服务5名游客，提供纪念品收入。', cost_gold = 600, cost_wood = 200, cost_stone = 100, maintenance_cost = 12, worker_capacity = 1, build_time = 2, icon_name = 'Gift', terrain_config = '{"forbidden": ["WATER", "MOUNTAIN"]}', required_tech_id = NULL WHERE id = 'SOUVENIR_SHOP';

-- ============================================
-- 5. 删除建筑（如果需要）
-- ============================================

-- 如果需要删除某个建筑，取消注释以下语句：
-- DELETE FROM game_buildings WHERE id = 'CRAB_TRAP';
-- DELETE FROM game_buildings WHERE id = 'FISHING_NET';
-- DELETE FROM game_buildings WHERE id = 'LONGLINE';
-- DELETE FROM game_buildings WHERE id = 'FISH_POND';
-- DELETE FROM game_buildings WHERE id = 'FISH_CAGE';
-- DELETE FROM game_buildings WHERE id = 'CRAB_TANK';
-- DELETE FROM game_buildings WHERE id = 'HOTEL_1';
-- DELETE FROM game_buildings WHERE id = 'HOTEL_2';
-- DELETE FROM game_buildings WHERE id = 'HOTEL_3';
-- DELETE FROM game_buildings WHERE id = 'RESTAURANT';
-- DELETE FROM game_buildings WHERE id = 'SNACK_STAND';
-- DELETE FROM game_buildings WHERE id = 'EQUIPMENT_SHOP';
-- DELETE FROM game_buildings WHERE id = 'SOUVENIR_SHOP';
