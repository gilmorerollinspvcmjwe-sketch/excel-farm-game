# 游客系统架构缺口分析 Spec

## Why

游客系统虽然已完成基础功能实现，但从数据层到UI展示层存在多处架构缺口，影响系统的完整性、可玩性和用户体验。需要进行系统性分析和修复。

## What Changes

### 数据层缺口修复
- **BREAKING**: 修复BUILDING_PRODUCTS商品类型与ItemType不匹配问题
- 添加游客历史记录数据模型
- 完善游客评价/反馈数据结构

### 逻辑层缺口修复
- 实现完整的招募处理流程（onRecruitVisitor）
- 修复供应链断裂（餐厅食材与农场产出关联）
- 完善经济计算（moneySpent累积逻辑）

### 封装层缺口修复
- 创建useVisitorManager专用Hook
- 实现游客任务操作函数

### UI层缺口修复
- 添加游客详情弹窗组件
- 实现筛选/排序功能
- 添加库存管理界面

## Impact

- **Affected specs**: implement-visitor-system
- **Affected code**: 
  - type/visitor.ts, type/enums.ts
  - data/consumerBuildings.ts
  - systems/visitor/recruitmentGenerator.ts
  - systems/visitor/consumerSupply.ts
  - hooks/useGameState.ts
  - components/visitor/*

## ADDED Requirements

### Requirement: 商品类型一致性
The system SHALL ensure all product types in BUILDING_PRODUCTS exist in ItemType enum.

#### Scenario: 商品类型验证
- **WHEN** 系统加载消费建筑配置
- **THEN** 所有商品类型必须在ItemType中有对应定义
- **AND** 不存在的类型应该被标记或移除

### Requirement: 招募流程完整性
The system SHALL provide complete visitor-to-worker recruitment flow.

#### Scenario: 招募操作
- **WHEN** 玩家点击招募按钮
- **THEN** 系统应该调用onRecruitVisitor处理函数
- **AND** 游客应该从visitors数组移除
- **AND** 员工应该被添加到workers数组
- **AND** 招募成本应该从玩家金币扣除

### Requirement: 供应链连接
The system SHALL connect consumer building consumption to farm production.

#### Scenario: 餐厅食材供应
- **WHEN** 餐厅每日结算时
- **THEN** 系统应该检查玩家库存中的食材
- **AND** 从库存中扣除相应数量的食材
- **AND** 如果库存不足，服务质量应该下降

## MODIFIED Requirements

### Requirement: VisitorEconomy 经济计算
**Current**: 只计算当日消费，不修改moneySpent
**Modified**: 累积记录游客总消费到moneySpent字段

#### Scenario: 消费记录累积
- **WHEN** 游客每日消费计算完成
- **THEN** 消费金额应该累加到visitor.moneySpent
- **AND** 经济报表应该显示累积消费

### Requirement: VisitorCard 信息展示
**Current**: 只显示基础信息
**Modified**: 添加详情入口，展示完整RPG属性和互动历史

## REMOVED Requirements

### Requirement: 文化系统相关功能
**Reason**: 文化系统未实现，相关功能已暂存
**Migration**: 保留类型定义但标记为可选，待文化系统实现后启用
