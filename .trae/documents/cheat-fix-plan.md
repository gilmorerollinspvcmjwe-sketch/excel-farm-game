# 作弊功能修复与科技文化连通性计划

## 问题1: 作弊功能"解锁全部科技"不可用

### 分析
- `handleCheatUnlockAllTech` 函数存在，但缺少以下功能：
  - 解锁后应同时解锁政策系统
  - 应同时解锁所有文化建筑
  - 应给予足够的文化和研究点数

### 修复方案
在 `hooks/useGameState.ts` 的 `handleCheatUnlockAllTech` 函数中添加：
```typescript
const handleCheatUnlockAllTech = useCallback(() => {
    setState(prev => ({
        ...prev,
        unlockedTechs: Object.keys(TECHS),
        // 解锁政策系统
        unlockedMechanics: [...(prev.unlockedMechanics || []), 'POLICY_SYSTEM'],
        // 给予文化值和研究点
        cultureState: { current: 1000, dailyIncome: 10, totalEarned: 0, totalSpent: 0 },
        researchPoints: { current: 1000, dailyIncome: 10, totalEarned: 0, totalSpent: 0 }
    }));
    addLog("ADMIN: 已解锁所有科技和文化系统。", { type: 'system', severity: 'success' });
}, [setState, addLog]);
```

---

## 问题2: 科技和文化是否打通了？

### 当前连通性分析

```
科技 → 文化 (已连通 ✓)
  │
  └─ 科技 SOCIAL_2 (政治制度)
       │
       ├─→ 解锁 unlockedMechanics: POLICY_SYSTEM
       │
       ├─→ 解锁文化建筑 (MUSEUM, THEATER, CULTURAL_SQUARE)
       │
       └─→ 解锁后可研究政策
```

**现有连接**：
- ✅ 科技 SOCIAL_2 解锁"政策系统"机制
- ✅ 解锁后才能建造文化建筑产出文化值
- ✅ 解锁后才能解锁和激活政策

**缺失连接**：
- ❌ 作弊功能没有同步解锁政策系统
- ❌ 文化值目前没有解锁科技的功能（单向）

---

## 实施任务

### Task 1: 修复作弊功能
- [ ] 修改 `handleCheatUnlockAllTech` 函数
- [ ] 添加解锁政策系统
- [ ] 添加文化值和研究点

### Task 2: 验证科技-文化连通性
- [ ] 确认科技树中有"政治制度"科技
- [ ] 确认解锁后可以使用文化系统
