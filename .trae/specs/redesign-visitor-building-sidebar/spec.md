# 游客建筑侧边栏重新设计规格

## Why
当前游客建筑侧边栏使用了主题色系统（住宿-靛蓝、餐饮-橙色、购物-翠绿），但用户反馈希望保持与游戏其他建筑侧边栏一致的简洁风格。同时，统计信息以四宫格形式展示过于拥挤，应该简化侧边栏内容，将详细统计放到专门的游客sheet页面中。

## What Changes
- **移除主题色系统**：统一使用与游戏其他建筑一致的简洁风格
- **简化统计展示**：移除四宫格统计面板
- **信息分层**：基础信息保留在侧边栏，详细统计移至游客sheet
- **优化布局**：更清晰的信息层级和视觉分组

## Impact
- 影响文件：`components/ui/sidebar/SidebarConsumerBuilding.tsx`
- 影响文件：`components/ui/sidebar/SidebarConsumerBuilding/utils.ts`
- 影响文件：`components/ui/sidebar/SidebarConsumerBuilding/VisitorCard.tsx`
- 新增文件：游客统计信息展示组件（用于sheet页面）

## ADDED Requirements

### Requirement: 简洁风格侧边栏
侧边栏应该采用与游戏其他建筑一致的简洁白色/灰色风格，不使用主题色区分建筑类型。

#### Scenario: 头部区域
- **GIVEN** 用户查看任意游客建筑侧边栏
- **WHEN** 侧边栏头部展示
- **THEN** 使用统一的灰色/白色背景，不根据建筑类型变色
- **AND** 显示建筑名称、等级、今日收入

#### Scenario: 基础信息展示
- **GIVEN** 用户查看游客建筑侧边栏
- **WHEN** 展示基础信息区域
- **THEN** 显示：当前入住人数/容量、基础价格、维护成本
- **AND** 不使用彩色进度条，使用简洁的文本或灰色进度条

#### Scenario: 入住信息
- **GIVEN** 用户查看游客建筑侧边栏
- **WHEN** 展示入住信息
- **THEN** 显示当前游客列表（简化版）
- **AND** 显示入住率（文本形式或简洁进度条）

### Requirement: 库存管理区域
库存管理保持现有功能，但视觉风格统一为简洁风格。

#### Scenario: 库存展示
- **GIVEN** 用户查看库存区域
- **WHEN** 展示库存物品
- **THEN** 使用简洁的列表形式
- **AND** 容量显示使用灰色进度条
- **AND** 低库存使用标准警告色（红色）提示

#### Scenario: 补货操作
- **GIVEN** 用户需要补货
- **WHEN** 点击补货按钮
- **THEN** 显示简洁的补货反馈

### Requirement: 统计信息迁移
详细统计信息从侧边栏移除，移至游客系统sheet页面。

#### Scenario: 侧边栏简化
- **GIVEN** 用户查看游客建筑侧边栏
- **WHEN** 浏览侧边栏内容
- **THEN** 不显示：服务质量评分、平均满意度趋势、收入对比等详细统计
- **AND** 这些信息在游客sheet中展示

#### Scenario: 游客Sheet统计
- **GIVEN** 用户打开游客系统sheet
- **WHEN** 查看统计页面
- **THEN** 显示完整的统计数据：各建筑收入、入住率趋势、满意度统计等

## MODIFIED Requirements

### Requirement: 游客卡片展示
简化游客卡片，移除稀有度特效，保持简洁。

#### Scenario: 游客列表
- **GIVEN** 侧边栏展示当前游客
- **WHEN** 显示游客卡片
- **THEN** 显示：姓名、满意度、停留天数
- **AND** 不使用彩色边框和发光特效
- **AND** 使用简洁的灰色边框或无边框设计

## REMOVED Requirements

### Requirement: 主题色系统
**Reason**: 用户要求统一简洁风格，不使用主题色区分建筑类型
**Migration**: 移除所有主题色相关代码，统一使用灰色/白色风格

### Requirement: 四宫格统计面板
**Reason**: 统计信息过于拥挤，应移至sheet页面
**Migration**: 移除运营状态面板中的四宫格统计，仅保留最基础的入住信息

### Requirement: 游客稀有度视觉特效
**Reason**: 侧边栏需要简洁风格，特效过于花哨
**Migration**: 在侧边栏中简化游客卡片，特效可在游客列表页面保留
