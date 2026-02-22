-- Supabase 建筑表更新脚本
-- 添加游客消费建筑到 buildings 表
-- 执行前请备份数据

-- ============================================
-- 1. 添加游客消费建筑
-- ============================================

-- 简易旅馆
INSERT INTO buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config
) VALUES (
    'HOTEL_1', '简易旅馆', 'CONSUMER', '提供基础住宿服务，吸引普通游客。', '可容纳2名游客，提供基础住宿收入。',
    500, 200, 0,
    10, 1, 0,
    2, 0, 0,
    'Home', '{"forbidden": ["WATER", "MOUNTAIN"]}'
);

-- 舒适旅馆
INSERT INTO buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config
) VALUES (
    'HOTEL_2', '舒适旅馆', 'CONSUMER', '提供舒适的住宿体验，吸引中高端游客。', '可容纳4名游客，提供更高住宿收入。',
    1500, 400, 200,
    25, 2, 0,
    3, 0, 0,
    'Home', '{"forbidden": ["WATER", "MOUNTAIN"]}'
);

-- 豪华旅馆
INSERT INTO buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config
) VALUES (
    'HOTEL_3', '豪华旅馆', 'CONSUMER', '提供奢华的住宿服务，吸引高端游客。', '可容纳8名游客，提供高额住宿收入。',
    5000, 1000, 500,
    50, 4, 0,
    5, 0, 0,
    'Home', '{"forbidden": ["WATER", "MOUNTAIN"]}'
);

-- 餐厅
INSERT INTO buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config
) VALUES (
    'RESTAURANT', '餐厅', 'CONSUMER', '提供各类美食，满足游客的餐饮需求。', '可同时服务6名游客，提供餐饮收入。',
    800, 300, 100,
    15, 2, 0,
    2, 0, 0,
    'UtensilsCrossed', '{"forbidden": ["WATER", "MOUNTAIN"]}'
);

-- 小吃摊
INSERT INTO buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config
) VALUES (
    'SNACK_STAND', '小吃摊', 'CONSUMER', '提供快捷小吃，价格实惠。', '可同时服务3名游客，提供小吃收入。',
    200, 100, 0,
    5, 1, 0,
    1, 0, 0,
    'Cookie', '{"forbidden": ["WATER", "MOUNTAIN"]}'
);

-- 装备商店
INSERT INTO buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config
) VALUES (
    'EQUIPMENT_SHOP', '装备商店', 'CONSUMER', '出售各类装备，满足游客购物需求。', '可同时服务4名游客，提供装备销售收入。',
    1200, 400, 200,
    20, 2, 0,
    3, 0, 0,
    'ShoppingBag', '{"forbidden": ["WATER", "MOUNTAIN"]}'
);

-- 纪念品店
INSERT INTO buildings (
    id, name, category, description, effect_description,
    cost_gold, cost_wood, cost_stone,
    maintenance_cost, worker_capacity, storage_bonus,
    build_time, resident_capacity, pop_cap_bonus,
    icon_name, terrain_config
) VALUES (
    'SOUVENIR_SHOP', '纪念品店', 'CONSUMER', '出售特色纪念品，让游客带走美好回忆。', '可同时服务5名游客，提供纪念品收入。',
    600, 200, 100,
    12, 1, 0,
    2, 0, 0,
    'Gift', '{"forbidden": ["WATER", "MOUNTAIN"]}'
);

-- ============================================
-- 2. 验证插入结果
-- ============================================

-- 查询所有消费建筑
SELECT id, name, category, cost_gold, cost_wood, cost_stone, maintenance_cost, worker_capacity
FROM buildings
WHERE category = 'CONSUMER'
ORDER BY cost_gold;

-- ============================================
-- 3. 如果建筑已存在则更新（可选）
-- ============================================

-- 如果需要更新现有建筑，可以使用以下语句：
/*
UPDATE buildings SET
    name = '简易旅馆',
    category = 'CONSUMER',
    description = '提供基础住宿服务，吸引普通游客。',
    effect_description = '可容纳2名游客，提供基础住宿收入。',
    cost_gold = 500,
    cost_wood = 200,
    cost_stone = 0,
    maintenance_cost = 10,
    worker_capacity = 1,
    build_time = 2,
    icon_name = 'Home',
    terrain_config = '{"forbidden": ["WATER", "MOUNTAIN"]}'
WHERE id = 'HOTEL_1';
-- 其他建筑类似...
*/

-- ============================================
-- 4. 删除建筑（如果需要）
-- ============================================

-- 如果需要删除某个建筑：
/*
DELETE FROM buildings WHERE id = 'HOTEL_1';
DELETE FROM buildings WHERE id = 'HOTEL_2';
DELETE FROM buildings WHERE id = 'HOTEL_3';
DELETE FROM buildings WHERE id = 'RESTAURANT';
DELETE FROM buildings WHERE id = 'SNACK_STAND';
DELETE FROM buildings WHERE id = 'EQUIPMENT_SHOP';
DELETE FROM buildings WHERE id = 'SOUVENIR_SHOP';
*/
