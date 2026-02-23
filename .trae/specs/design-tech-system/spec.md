# 科技系统设计规格

## Why

当前游戏已有基础科技系统（`techSystem.ts`），但仅有4个简单科技节点，缺乏深度和策略性。为了丰富游戏玩法，需要设计一套完整的科技树系统，让玩家在游戏进程中逐步解锁新建筑、新功能和新机制，形成有意义的选择和长期目标。

## What Changes

- **扩展科技树**: 从4个节点扩展到约30-40个科技节点，分为6大类别
- **科技效果系统**: 科技不仅解锁建筑，还提供被动加成、解锁配方、提升效率等
- **科技前置可视化**: 科技树UI展示前置依赖关系
- **多维度科技成本**: 除金币木材外，增加研究点数、特殊材料等成本
- **科技分支选择**: 部分科技形成互斥分支，增加策略深度

## Impact

- Affected specs: 建筑系统、生产系统、RPG系统、游客系统
- Affected code: `data/gameData.ts`, `systems/techSystem.ts`, `components/ui/`, `type/systems.ts`

## ADDED Requirements

### Requirement: 科技树结构设计

The system SHALL provide a multi-branched tech tree with the following categories:

#### Category: 基础农业 (Basic Agriculture)
- **AGRICULTURE_1** (已有): 畜牧业 - 解锁畜棚
- **AGRICULTURE_2**: 高级畜牧 - 解锁高级饲料配方，动物繁殖率+20%
- **AGRICULTURE_3**: 水产养殖 - 解锁水产建筑（鱼塘、蟹笼）
- **CROP_1**: 作物改良 - 解锁高级种子，作物生长速度+15%
- **CROP_2**: 温室技术 - 解锁温室建筑，全年种植
- **CROP_3**: 基因优化 - 作物产量+25%，解锁精英种子

#### Category: 工业生产 (Industry)
- **INDUSTRY_1**: 初级加工 - 解锁工坊，可加工原材料
- **INDUSTRY_2**: 冶金技术 - 解锁铁匠铺，装备锻造
- **INDUSTRY_3**: 精密制造 - 解锁高级工具，生产效率+30%
- **INDUSTRY_4**: 自动化 - 建筑自动化程度提升，减少人工需求

#### Category: 基础建设 (Infrastructure)
- **LOGISTICS_1** (已有): 基础建设 - 解锁仓库、道路
- **LOGISTICS_2**: 高级物流 - 解锁运输站，物流效率+50%
- **LOGISTICS_3**: 城市规划 - 解锁区域规划功能
- **ENERGY_1**: 能源利用 - 解锁风车、水车
- **ENERGY_2**: 高级能源 - 解锁更高效的能源建筑

#### Category: 商业贸易 (Commerce)
- **COMMERCE_1**: 市场交易 - 解锁市场建筑，开启交易系统
- **COMMERCE_2**: 商业网络 - 解锁远程贸易，更多交易选项
- **COMMERCE_3**: 金融系统 - 解锁银行建筑，利息系统
- **TOURISM_1**: 旅游开发 - 解锁游客建筑（旅馆、餐厅）
- **TOURISM_2**: 高级服务 - 解锁高级游客设施，游客消费+30%

#### Category: 社会文化 (Culture)
- **CULTURE_1** (已有): 农耕文化 - 解锁博物馆
- **CULTURE_2**: 教育体系 - 解锁学校，员工培训加速
- **CULTURE_3**: 娱乐产业 - 解锁酒馆、剧院，员工满意度提升
- **SOCIAL_1**: 社交组织 - 解锁公会系统
- **SOCIAL_2**: 政治制度 - 解锁政策系统，可制定农场政策

#### Category: 探索冒险 (Exploration)
- **EXPLORATION_1**: 野外探索 - 解锁探险功能
- **EXPLORATION_2**: 地下城 - 解锁地下城入口
- **EXPLORATION_3**: 远征技术 - 远征成功率+25%
- **COMBAT_1**: 基础战斗 - 解锁战斗技能
- **COMBAT_2**: 高级战术 - 解锁高级装备和技能

### Requirement: 科技效果类型

The system SHALL support multiple types of tech effects:

#### Scenario: 解锁建筑
- **WHEN** 玩家解锁某个科技
- **THEN** 相应建筑在建造菜单中可用

#### Scenario: 被动加成
- **WHEN** 科技被解锁
- **THEN** 提供全局或特定类别的被动加成（如生产效率+10%）

#### Scenario: 解锁配方
- **WHEN** 科技被解锁
- **THEN** 新的制作配方在相应建筑中可用

#### Scenario: 解锁机制
- **WHEN** 科技被解锁
- **THEN** 新的游戏机制可用（如自动收获、批量操作等）

### Requirement: 科技成本系统

The system SHALL support multiple cost types:

#### Cost Type: 基础资源
- 金币、木材、石材等基础资源

#### Cost Type: 研究点数
- 新增"研究点数"资源，通过研究建筑或完成任务获得
- 高级科技需要大量研究点数

#### Cost Type: 特殊材料
- 部分科技需要特定材料（如古代遗物、稀有矿石等）
- 这些材料通过探险、任务获得

### Requirement: 科技UI系统

The system SHALL provide a tech tree UI:

#### UI Feature: 科技树可视化
- 显示所有科技节点及其连接关系
- 已解锁、可解锁、未满足条件的科技用不同颜色标识

#### UI Feature: 科技详情面板
- 显示科技名称、描述、成本、效果
- 显示前置科技要求

#### UI Feature: 解锁确认
- 解锁科技前显示确认对话框
- 显示解锁后将获得的具体收益

### Requirement: 科技互斥与分支

The system SHALL support mutually exclusive tech branches:

#### Scenario: 分支选择
- **GIVEN** 某些科技形成分支（如"有机农业"vs"工业化农业"）
- **WHEN** 玩家选择其中一个
- **THEN** 另一个分支被锁定，无法解锁

#### Scenario: 分支效果
- 不同分支提供不同的全局加成
- 影响后续可解锁的科技

## MODIFIED Requirements

### Requirement: 现有科技系统扩展

The existing `TechNode` interface SHALL be extended:

```typescript
interface TechNode {
  id: string;
  name: string;
  description: string;
  category: TechCategory; // 新增：科技类别
  cost: {
    gold?: number;
    wood?: number;
    stone?: number;
    researchPoints?: number; // 新增：研究点数
    specialItems?: { itemId: string; count: number }[]; // 新增：特殊材料
  };
  prerequisites: string[];
  effects: TechEffect[]; // 新增：科技效果列表
  mutuallyExclusive?: string[]; // 新增：互斥科技
  icon?: string; // 新增：图标
  position?: { x: number; y: number }; // 新增：科技树位置
}

type TechEffect =
  | { type: 'UNLOCK_BUILDING'; buildingId: string }
  | { type: 'UNLOCK_RECIPE'; recipeId: string }
  | { type: 'GLOBAL_BONUS'; stat: string; value: number }
  | { type: 'CATEGORY_BONUS'; category: string; stat: string; value: number }
  | { type: 'UNLOCK_MECHANIC'; mechanicId: string }
  | { type: 'PASSIVE_INCOME'; resource: string; amount: number };
```

## REMOVED Requirements

None - 完全向后兼容，现有科技节点继续有效。
