# 游客建筑侧边栏重新设计任务列表

## 任务依赖关系

```
Task 1: 简化主题色工具函数
  └── Task 2: 重构 SidebarConsumerBuilding 主组件
        ├── Task 3: 简化 VisitorCard 组件
        └── Task 4: 创建游客统计信息组件（用于Sheet）
```

---

## Task 1: 简化主题色工具函数
**优先级**: P0  
**依赖**: None  
**预计工时**: 0.5 天

**描述**:
- 修改 `components/ui/sidebar/SidebarConsumerBuilding/utils.ts`
- 移除 `categoryThemeColors` 配置对象
- 简化 `getThemeColors` 函数，返回统一的灰色/白色风格配置
- 保留 `visitorRarityStyles` 但简化样式
- 保留工具函数：`getInventoryStatusColor`, `getOccupancyColor`, `getSatisfactionColor`, `formatNumber`

**验收标准**:
- [x] 主题色系统完全移除
- [x] 所有建筑类型使用统一的灰色/白色风格
- [x] TypeScript 编译无错误

---

## Task 2: 重构 SidebarConsumerBuilding 主组件
**优先级**: P0  
**依赖**: Task 1  
**预计工时**: 1-2 天

**描述**:
- 修改 `components/ui/sidebar/SidebarConsumerBuilding.tsx`
- **头部区域**:
  - 移除主题色背景，使用白色/浅灰色背景
  - 保留建筑名称、等级、今日收入展示
  - 管理工具栏保持现有功能
  
- **基础信息区域**（新增/替换运营状态面板）:
  - 移除四宫格统计面板
  - 简化为基础信息列表：
    - 入住人数: `current/max`
    - 基础价格: `xxx G`
    - 维护成本: `xxx G/天`
    - 入住率: 简单文本或灰色进度条
  
- **库存管理区域**:
  - 保持现有功能
  - 进度条改为灰色风格
  - 低库存保留红色警告
  
- **当前游客区域**:
  - 简化展示
  - 使用简化版 VisitorCard
  
- **移除/折叠的区域**:
  - 移除详细的运营状态面板（服务质量、满意度趋势等）
  - 这些统计将移至游客Sheet

**验收标准**:
- [x] 侧边栏使用统一简洁风格
- [x] 四宫格统计已移除
- [x] 基础信息清晰展示
- [x] 库存功能正常
- [x] 游客列表正常显示

---

## Task 3: 简化 VisitorCard 组件
**优先级**: P0  
**依赖**: Task 1  
**预计工时**: 0.5 天

**描述**:
- 修改 `components/ui/sidebar/SidebarConsumerBuilding/VisitorCard.tsx`
- 移除稀有度彩色边框和发光特效
- 使用简洁的灰色边框或无边框设计
- 保留显示：姓名、满意度、停留天数
- 满意度进度条改为灰色/单色

**验收标准**:
- [x] 游客卡片简洁无特效
- [x] 信息展示清晰
- [x] 与整体风格一致

---

## Task 4: 创建游客统计信息组件（用于Sheet）
**优先级**: P1  
**依赖**: Task 2  
**预计工时**: 1 天

**描述**:
- 创建 `components/visitor/VisitorBuildingStats.tsx`
- 展示单个建筑的详细统计：
  - 收入统计（今日、本周、本月）
  - 入住率趋势
  - 满意度统计
  - 服务质量评分
  - 维护成本 vs 收入对比
- 使用图表或表格形式展示
- 在游客系统Sheet中集成此组件

**验收标准**:
- [x] 统计组件创建完成
- [x] 数据展示正确
- [x] 在Sheet中正常显示

---

## 总体进度追踪

| 任务 | 优先级 | 状态 | 进度 |
|------|--------|------|------|
| Task 1: 简化主题色工具函数 | P0 | [x] | 100% |
| Task 2: 重构主组件 | P0 | [x] | 100% |
| Task 3: 简化 VisitorCard | P0 | [x] | 100% |
| Task 4: 创建统计组件 | P1 | [x] | 100% |
| **总计** | | **4/4** | **100%** |

---

**文档版本**: v1.0  
**最后更新**: 2026-02-23  
**作者**: AI Assistant
