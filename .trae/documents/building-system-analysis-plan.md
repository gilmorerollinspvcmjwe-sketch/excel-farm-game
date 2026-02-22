# 建筑系统问题分析计划

## 问题描述

1. 建筑列表中没有新增的游客建筑（旅馆、餐厅、商店等）
2. 无法建造鱼塘等建筑

## 分析目标

1. 分析建筑数据的加载机制（Supabase + 本地data）
2. 找出游客建筑缺失的原因
3. 找出鱼塘等建筑无法建造的原因
4. 提出解决方案

---

## 阶段一：理解建筑数据架构

### 1.1 需要分析的文件
- `data/gameData.ts` - 本地建筑定义（BUILDINGS对象）
- `data/consumerBuildings.ts` - 游客消费建筑定义
- `services/configService.ts` - 配置加载服务（Supabase）
- `components/ui/Ribbon.tsx` - 建筑选择Ribbon
- `hooks/useGameState.ts` - 游戏状态管理
- `types/index.ts` - CellType枚举定义

### 1.2 关键问题
- 建筑数据是如何合并的？
- CellType枚举是否包含新建筑类型？
- Supabase配置是否覆盖了本地建筑数据？

---

## 阶段二：分析建筑数据加载流程

### 2.1 加载流程分析
```
游戏启动
  ↓
loadGameConfig() 调用
  ↓
从Supabase加载配置
  ↓
与本地BUILDINGS合并
  ↓
存储到游戏状态
  ↓
Ribbon显示可建造建筑
```

### 2.2 检查点
- [ ] Supabase配置表中是否有游客建筑？
- [ ] 本地BUILDINGS对象是否包含游客建筑？
- [ ] CellType枚举是否定义了游客建筑类型？
- [ ] Ribbon组件是否正确读取建筑列表？

---

## 阶段三：具体问题排查

### 3.1 游客建筑缺失问题

#### 可能原因A：CellType枚举未定义
检查 `types/index.ts` 中的CellType枚举：
- 是否包含HOTEL_1, HOTEL_2, HOTEL_3？
- 是否包含RESTAURANT, SNACK_STAND, TAVERN？
- 是否包含EQUIPMENT_SHOP, SOUVENIR_SHOP？

#### 可能原因B：BUILDINGS对象未包含
检查 `data/gameData.ts` 中的BUILDINGS对象：
- 是否包含游客建筑定义？
- 建筑属性是否完整？

#### 可能原因C：Supabase配置覆盖
检查 `services/configService.ts`：
- 从Supabase加载的配置是否覆盖了本地建筑？
- 合并逻辑是否正确？

### 3.2 鱼塘无法建造问题

#### 可能原因A：CellType枚举
检查CellType是否包含FISH_POND

#### 可能原因B：BUILDINGS定义
检查BUILDINGS[FISH_POND]是否存在

#### 可能原因C：解锁条件
- 是否需要特定科技解锁？
- 是否有其他前置条件？

---

## 阶段四：代码审查计划

### 4.1 审查CellType枚举
```typescript
// types/index.ts
export enum CellType {
  EMPTY = 'EMPTY',
  CAMP = 'CAMP',
  FARM = 'FARM',
  // ... 其他类型
  // 是否包含以下类型？
  HOTEL_1 = 'HOTEL_1',
  HOTEL_2 = 'HOTEL_2',
  HOTEL_3 = 'HOTEL_3',
  RESTAURANT = 'RESTAURANT',
  SNACK_STAND = 'SNACK_STAND',
  TAVERN = 'TAVERN',
  EQUIPMENT_SHOP = 'EQUIPMENT_SHOP',
  SOUVENIR_SHOP = 'SOUVENIR_SHOP',
  FISH_POND = 'FISH_POND',
}
```

### 4.2 审查BUILDINGS对象
```typescript
// data/gameData.ts
export const BUILDINGS: Record<CellType, BuildingDef> = {
  // ... 其他建筑
  // 是否包含游客建筑定义？
  [CellType.HOTEL_1]: { ... },
  [CellType.FISH_POND]: { ... },
}
```

### 4.3 审查配置合并逻辑
```typescript
// services/configService.ts
export async function loadGameConfig() {
  // 从Supabase加载
  const { data: supabaseConfig } = await supabase...
  
  // 合并逻辑
  // 是否覆盖了本地BUILDINGS？
}
```

### 4.4 审查Ribbon组件
```typescript
// components/ui/Ribbon.tsx
// 如何筛选可显示的建筑？
// 是否有过滤逻辑导致游客建筑不显示？
```

---

## 阶段五：解决方案设计

### 方案1：如果CellType枚举缺失
- 在types/index.ts中添加缺失的CellType枚举值

### 方案2：如果BUILDINGS定义缺失
- 在data/gameData.ts中添加缺失的建筑定义
- 或在data/consumerBuildings.ts中定义并导出

### 方案3：如果Supabase配置覆盖
- 修改configService.ts的合并逻辑
- 确保本地建筑不被Supabase配置完全覆盖

### 方案4：如果Ribbon过滤问题
- 修改Ribbon组件的建筑筛选逻辑
- 确保所有可建造建筑都显示

---

## 阶段六：输出分析报告

### 6.1 问题根因分析
- 确定具体是哪个环节导致建筑缺失

### 6.2 修复方案
- 提供具体的代码修改建议

### 6.3 预防措施
- 如何避免类似问题再次发生

---

## 执行顺序

1. **阶段一** → 读取关键文件（预计20分钟）
2. **阶段二** → 分析加载流程（预计20分钟）
3. **阶段三** → 具体问题排查（预计30分钟）
4. **阶段四** → 代码审查（预计30分钟）
5. **阶段五** → 设计解决方案（预计20分钟）
6. **阶段六** → 输出报告（预计20分钟）

**总计预计时间：约2.5小时**
