
# Excel Farm - 核心玩法扩展验证清单

## P0 功能验证（核心功能）
- [ ] Checkpoint 1.1: 作物品质系统完整实现，4个品质等级（普通、银、金、铱星）
- [ ] Checkpoint 1.2: 收获时品质随机分布符合预期概率
- [ ] Checkpoint 1.3: 高品质作物售价正确提升 20%-200%
- [ ] Checkpoint 1.4: 品质UI显示清晰可辨识（边框、图标）
- [ ] Checkpoint 2.1: 动物繁殖检查逻辑正确实现
- [ ] Checkpoint 2.2: 成年动物有10%概率每天繁殖
- [ ] Checkpoint 2.3: 幼崽正确生成，畜棚空位检查正确
- [ ] Checkpoint 3.1: 鱼笼/蟹笼建筑可以正确建造在水域
- [ ] Checkpoint 3.2: 每日捕获逻辑正确，有概率获得虾、蟹、贝类
- [ ] Checkpoint 3.3: 捕获物正确加入库存
- [ ] Checkpoint 4.1: 仓库分类过滤UI可用
- [ ] Checkpoint 4.2: 物品只存入对应类型的仓库
- [ ] Checkpoint 4.3: 分类存储操作流畅

## P1 功能验证（重要功能）
- [ ] Checkpoint 5.1: 果园建筑可以正确建造
- [ ] Checkpoint 5.2: 果树生长逻辑正确，3年成熟
- [ ] Checkpoint 5.3: 每年对应季节结果，冬季休眠
- [ ] Checkpoint 6.1: 温室建筑可以正确建造
- [ ] Checkpoint 6.2: 温室内温度恒定25°C，不受外界天气影响
- [ ] Checkpoint 6.3: 任何季节的作物都能在温室内种植
- [ ] Checkpoint 7.1: 洒水器建筑三个等级正确实现
- [ ] Checkpoint 7.2: 自动浇水覆盖范围正确（基础1格、优质3x3、铱星5x5）
- [ ] Checkpoint 7.3: 自动浇水逻辑正确执行
- [ ] Checkpoint 8.1: 奶酪厂、黄油厂、酸奶厂建筑正确实现
- [ ] Checkpoint 8.2: 奶制品加工配方正确
- [ ] Checkpoint 8.3: 产物价值正确提升2-3倍
- [ ] Checkpoint 9.1: 鱼塘建筑可以正确建造在水域
- [ ] Checkpoint 9.2: 鱼类养殖逻辑正确
- [ ] Checkpoint 9.3: 定期收获正确执行
- [ ] Checkpoint 10.1: 手推车、马车、火车正确集成到物流系统
- [ ] Checkpoint 10.2: 效率计算正确（x2、x5、x10）
- [ ] Checkpoint 10.3: 物流效率正确应用
- [ ] Checkpoint 11.1: NPC订单正确生成
- [ ] Checkpoint 11.2: 限时检查逻辑正确
- [ ] Checkpoint 11.3: 订单奖励正确发放，比市价高20%-50%

## P2 功能验证（扩展功能）
- [ ] Checkpoint 12.1: 作物杂交检测逻辑正确
- [ ] Checkpoint 12.2: 相邻不同作物有概率杂交
- [ ] Checkpoint 12.3: 新品种正确生成
- [ ] Checkpoint 13.1: 牧场建筑可以正确建造
- [ ] Checkpoint 13.2: 放牧逻辑正确实现
- [ ] Checkpoint 13.3: 饲料消耗正确减少50%，心情提升
- [ ] Checkpoint 14.1: 动物展览会按时举办
- [ ] Checkpoint 14.2: 评选逻辑正确
- [ ] Checkpoint 14.3: 奖励正确发放，获奖动物价值提升50%
- [ ] Checkpoint 15.1: 宠物可以购买和饲养
- [ ] Checkpoint 15.2: 宠物效果正确（猫减少鼠害、狗看家护院）
- [ ] Checkpoint 15.3: 宠物UI可爱，符合Excel风格
- [ ] Checkpoint 16.1: 钓鱼小游戏正确触发
- [ ] Checkpoint 16.2: 小游戏逻辑正确
- [ ] Checkpoint 16.3: 小游戏体验流畅，表现影响渔获品质
- [ ] Checkpoint 17.1: 月相计算正确（8种月相）
- [ ] Checkpoint 17.2: 月相影响渔获概率（满月时稀有鱼概率翻倍）
- [ ] Checkpoint 17.3: 月相图标清晰可辨识
- [ ] Checkpoint 18.1: 鱼类捕获记录正确保存
- [ ] Checkpoint 18.2: 鱼类图鉴正确解锁
- [ ] Checkpoint 18.3: 图鉴UI美观，收集全部鱼类解锁成就
- [ ] Checkpoint 19.1: 物流动画正确显示
- [ ] Checkpoint 19.2: 热力图计算正确（绿色高效、黄色正常、红色拥堵）
- [ ] Checkpoint 19.3: 可视化清晰直观，符合Excel风格
- [ ] Checkpoint 20.1: 物流科技树正确扩展（LOGISTICS_2到LOGISTICS_6）
- [ ] Checkpoint 20.2: 科技解锁逻辑正确
- [ ] Checkpoint 20.3: 科技效果正确应用

## 整体质量验证
- [ ] Checkpoint Q1: 所有新功能UI符合Excel表格风格
- [ ] Checkpoint Q2: 所有新功能操作简单，摸鱼友好
- [ ] Checkpoint Q3: 新功能随科技树渐进式解锁，避免 overwhelm
- [ ] Checkpoint Q4: 向后兼容，不破坏现有存档
- [ ] Checkpoint Q5: 性能良好，大量动物/物流时无明显卡顿
- [ ] Checkpoint Q6: 代码质量良好，有适当注释
- [ ] Checkpoint Q7: TypeScript类型安全，无any类型滥用

