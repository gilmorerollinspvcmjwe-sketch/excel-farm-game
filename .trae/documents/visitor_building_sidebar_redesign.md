# 游客系统建筑侧边栏重新设计计划

## 1. 现有设计分析

### 1.1 现有建筑侧边栏结构对比

| 建筑类型 | 头部设计 | 核心功能区域 | 特色功能 | 操作按钮 |
|---------|---------|-------------|---------|---------|
| **SidebarTavern (酒馆)** | 琥珀色主题背景 + 等级标签 + 管理工具栏 | 求职者列表(带稀有度视觉效果) + 手动刷新按钮 + 概率展示 | 候选人稀有度特效(UR/SSR动画) + MBTI/性格显示 | 升级/搬迁/拆除/添柴 |
| **SidebarMarket (市场)** | 灰色主题 + 数量选择器 + 管理工具栏 | 商人信息卡 + 买卖切换标签页 + 商品列表 | 动态价格显示(折扣/溢价) + 商人倒计时 | 升级/搬迁/拆除 |
| **SidebarInspector (通用检查器)** | 简洁标题 + 建筑图标 | 多类型信息展示(作物/动物/建筑) | 温度计算 + 生长速度修正 + 区域政策 | 根据类型变化 |
| **SidebarConsumerBuilding (当前)** | 白色背景 + 基础信息 | 库存管理 + 自动补货设置 + 消耗统计 + 游客列表 | 库存状态可视化 | 升级/搬迁/拆除 |

### 1.2 设计模式总结

**共同特点：**
- 使用 `CollapsibleSection` 组件组织内容区域
- 头部包含建筑名称、等级、管理工具栏(升级/搬迁/拆除)
- 采用主题色区分建筑类型(酒馆-琥珀色、市场-灰/蓝色)
- 使用 Lucide 图标增强视觉识别
- 信息卡片化展示关键数据

**当前游客建筑问题：**
1. 视觉风格与游戏其他建筑不统一(纯白背景)
2. 缺乏建筑类型主题色
3. 游客展示过于简单，缺少稀有度视觉效果
4. 收入统计不够突出
5. 缺少运营状态总览面板

---

## 2. 重新设计方案

### 2.1 整体视觉风格

**主题色方案：**
- **住宿类 (HOTEL)**：`indigo` (靛蓝) - 代表舒适、休息
- **餐饮类 (RESTAURANT/TAVERN/SNACK_STAND)**：`orange` (橙色) - 代表美食、温暖
- **购物类 (EQUIPMENT_SHOP/SOUVENIR_SHOP)**：`emerald` (翠绿) - 代表商业、财富

### 2.2 新结构布局

```
┌─────────────────────────────────────┐
│  头部区域 (主题色背景)                │
│  - 建筑图标 + 名称 + 等级             │
│  - 今日收入速览 (大字体)              │
│  - 管理工具栏 (升级/搬迁/拆除)        │
├─────────────────────────────────────┤
│  运营状态面板 (可折叠)                │
│  - 入住率/使用率进度条                │
│  - 服务质量评分                       │
│  - 维护成本 vs 今日收入               │
│  - 满意度趋势                         │
├─────────────────────────────────────┤
│  库存管理面板 (可折叠)                │
│  - 总容量可视化进度条                 │
│  - 物品列表 (带图标)                  │
│  - 补货按钮                           │
├─────────────────────────────────────┤
│  自动补货设置 (可折叠, 仅所有者)      │
│  - 开关 + 阈值滑块 + 策略选择         │
├─────────────────────────────────────┤
│  消耗统计 (可折叠)                    │
│  - 今日消耗 + 预计可用天数            │
│  - 库存预警                           │
├─────────────────────────────────────┤
│  当前游客 (可折叠)                    │
│  - 游客卡片 (带稀有度边框特效)        │
│  - 满意度 + 停留天数                  │
├─────────────────────────────────────┤
│  底部操作区                           │
│  - 升级按钮 (大)                      │
│  - 搬迁/拆除按钮 (小)                 │
└─────────────────────────────────────┘
```

### 2.3 关键改进点

#### A. 头部区域增强
```typescript
// 新增收入速览组件
const RevenueQuickView: React.FC<{ revenue: number; trend: 'up' | 'down' | 'stable' }> = 
  ({ revenue, trend }) => (
    <div className="flex items-center gap-2 mt-2">
      <div className="text-2xl font-bold text-white">
        {revenue}G
      </div>
      <div className="text-xs text-white/80">
        今日收入
        {trend === 'up' && <TrendingUp size={14} className="inline ml-1" />}
      </div>
    </div>
  );
```

#### B. 运营状态面板 (新增)
- 整合关键运营指标
- 使用仪表盘风格展示
- 实时反映建筑健康状况

#### C. 游客展示增强
- 采用类似酒馆求职者的卡片设计
- 根据稀有度(R/SR/SSR/UR)显示不同边框颜色
- 添加满意度进度条
- 显示游客偏好标签

#### D. 库存可视化改进
- 使用环形进度条展示容量
- 物品图标使用游戏统一图标库
- 低库存时显示脉冲警告效果

---

## 3. 组件架构

### 3.1 文件结构
```
components/ui/sidebar/
├── SidebarConsumerBuilding.tsx (主组件)
├── SidebarConsumerBuilding/
│   ├── Header.tsx (头部区域)
│   ├── RevenueQuickView.tsx (收入速览)
│   ├── OperationStatusPanel.tsx (运营状态)
│   ├── InventoryPanel.tsx (库存面板)
│   ├── VisitorCard.tsx (游客卡片)
│   └── utils.ts (工具函数)
```

### 3.2 类型定义扩展
```typescript
// 新增游客建筑侧边栏专用类型
interface VisitorBuildingSidebarData {
  buildingId: string;
  category: ConsumerBuildingCategory;
  level: number;
  
  // 运营数据
  occupancy: {
    current: number;
    max: number;
    rate: number;
  };
  quality: number;
  maintenanceCost: number;
  todayRevenue: number;
  revenueTrend: 'up' | 'down' | 'stable';
  
  // 库存数据
  storage: BuildingStorage | null;
  
  // 游客数据
  visitors: VisitorData[];
  averageSatisfaction: number;
}
```

---

## 4. 视觉设计规范

### 4.1 颜色系统
```css
/* 住宿类 - Indigo */
--hotel-bg: bg-indigo-50;
--hotel-header: bg-indigo-500;
--hotel-text: text-indigo-700;
--hotel-border: border-indigo-200;

/* 餐饮类 - Orange */
--food-bg: bg-orange-50;
--food-header: bg-orange-500;
--food-text: text-orange-700;
--food-border: border-orange-200;

/* 购物类 - Emerald */
--shop-bg: bg-emerald-50;
--shop-header: bg-emerald-500;
--shop-text: text-emerald-700;
--shop-border: border-emerald-200;
```

### 4.2 游客稀有度样式
```typescript
const visitorRarityStyles = {
  R: {
    container: 'bg-white border border-gray-200',
    badge: 'bg-gray-100 text-gray-700',
    glow: ''
  },
  SR: {
    container: 'bg-blue-50/50 border border-blue-200',
    badge: 'bg-blue-100 text-blue-700',
    glow: 'shadow-sm shadow-blue-100'
  },
  SSR: {
    container: 'bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-300',
    badge: 'bg-purple-500 text-white',
    glow: 'shadow-md shadow-purple-200'
  },
  UR: {
    container: 'bg-gradient-to-br from-yellow-50 via-white to-yellow-50 border-2 border-yellow-400',
    badge: 'bg-yellow-500 text-white',
    glow: 'shadow-lg shadow-yellow-200 animate-pulse-slow'
  }
};
```

---

## 5. 交互设计

### 5.1 折叠面板行为
- 默认展开：运营状态、库存管理
- 默认折叠：自动补货设置、消耗统计、当前游客
- 记住用户折叠偏好(本地状态)

### 5.2 实时反馈
- 补货按钮点击后显示加载状态
- 库存不足时显示红色脉冲警告
- 收入更新时数字有动画效果

### 5.3 空状态设计
```typescript
// 库存为空
<EmptyState 
  icon={Package}
  title="暂无库存"
  description="点击补货按钮补充物资"
  action={{ label: "立即补货", onClick: handleRestock }}
/>

// 无游客
<EmptyState 
  icon={Users}
  title="暂无游客"
  description="等待游客光临..."
/>
```

---

## 6. 响应式考虑

由于侧边栏宽度固定(320px)，主要考虑：
- 内容区域最大高度限制，超出时滚动
- 关键信息(收入、入住率)始终可见
- 折叠面板在滚动时保持可访问

---

## 7. 实现优先级

### P0 - 核心功能
1. 重构头部区域，添加主题色和收入速览
2. 新增运营状态面板
3. 改进游客卡片展示

### P1 - 体验优化
4. 库存可视化改进
5. 空状态设计
6. 动画效果

### P2 - 增强功能
7. 收入趋势图表
8. 游客偏好标签
9. 运营建议提示

---

## 8. 参考截图/原型

### 当前酒馆侧边栏 (参考)
- 琥珀色头部
- 求职者卡片带稀有度特效
- 概率信息网格

### 目标游客建筑侧边栏
- 类似结构但针对游客场景优化
- 收入作为核心指标突出显示
- 游客卡片参考求职者设计
