import React, { useState, useMemo } from 'react';
import { CellData, ResourceState, GameState, ItemType } from '../../../types';
import { VisitorData, BuildingStorage, StoredItem } from '../../../type/visitor';
import { getConsumerBuildingDef, calculateBuildingCapacity } from '../../../data/consumerBuildings';
import { RARITY_CONFIG } from '../../../config/visitorConfig';
import { 
  Users, Coins, Home, UtensilsCrossed, ShoppingBag, 
  Package, AlertTriangle, RefreshCw, Settings, 
  ArrowUpCircle, Move, Trash2, Flame, User, X
} from 'lucide-react';
import { CollapsibleSection } from '../CollapsibleSection';
import { ITEMS } from '../../../data/items';
import { VisitorCard } from './SidebarConsumerBuilding/VisitorCard';
import { 
  getCategoryName, 
  getInventoryStatusColor, 
  getInventoryStatusText,
  formatNumber
} from './SidebarConsumerBuilding/utils';
import { SidebarInfrastructurePanel } from './SidebarInfrastructurePanel';

interface SidebarConsumerBuildingProps {
  cell: CellData;
  state: GameState;
  resources: ResourceState;
  visitors: VisitorData[];
  onRestock: (buildingId: string, items?: Record<ItemType, number>) => void;
  onSetAutoRestock: (buildingId: string, enabled: boolean) => void;
  onSetRestockThreshold: (buildingId: string, threshold: number) => void;
  onUpgrade?: (cellId: string) => void;
  onDemolish: () => void;
  onRelocate?: (cellId: string) => void;
  onAddFuel?: () => void;
  onPaveRoad?: (cellId: string, level: any) => void;
  onCancelInfrastructure?: (cellId: string) => void;
  onAssist?: (cellId: string) => void;
  playerId: string;
}

// 获取物品定义
const getItemDef = (itemType: ItemType) => ITEMS[itemType];

// 获取物品图标组件
const ItemIcon: React.FC<{ itemType: ItemType; size?: number }> = ({ itemType, size = 16 }) => {
  const itemDef = getItemDef(itemType);
  const iconName = itemDef?.iconName || 'Package';
  
  const iconMap: Record<string, React.ReactNode> = {
    'Trees': <span style={{ fontSize: size }}>🌲</span>,
    'Box': <span style={{ fontSize: size }}>📦</span>,
    'Droplets': <span style={{ fontSize: size }}>💧</span>,
    'Diamond': <span style={{ fontSize: size }}>💎</span>,
    'Flame': <span style={{ fontSize: size }}>🔥</span>,
    'Hexagon': <span style={{ fontSize: size }}>⬡</span>,
    'Triangle': <span style={{ fontSize: size }}>△</span>,
    'Scroll': <span style={{ fontSize: size }}>📜</span>,
    'Cloud': <span style={{ fontSize: size }}>☁️</span>,
    'Wrench': <span style={{ fontSize: size }}>🔧</span>,
    'Hammer': <span style={{ fontSize: size }}>🔨</span>,
    'Settings': <span style={{ fontSize: size }}>⚙️</span>,
    'Shirt': <span style={{ fontSize: size }}>👕</span>,
    'Droplet': <span style={{ fontSize: size }}>💧</span>,
    'Skull': <span style={{ fontSize: size }}>💀</span>,
    'Package': <span style={{ fontSize: size }}>📦</span>,
    'FileText': <span style={{ fontSize: size }}>📄</span>,
    'Book': <span style={{ fontSize: size }}>📖</span>,
    'Swords': <span style={{ fontSize: size }}>⚔️</span>,
    'Shield': <span style={{ fontSize: size }}>🛡️</span>,
    'FlaskConical': <span style={{ fontSize: size }}>🧪</span>,
    'Bone': <span style={{ fontSize: size }}>🦴</span>,
    'Feather': <span style={{ fontSize: size }}>🪶</span>,
    'Ghost': <span style={{ fontSize: size }}>👻</span>,
    'Gem': <span style={{ fontSize: size }}>💎</span>,
    'Sparkles': <span style={{ fontSize: size }}>✨</span>,
    'Heart': <span style={{ fontSize: size }}>❤️</span>,
    'Cookie': <span style={{ fontSize: size }}>🍪</span>,
    'Bug': <span style={{ fontSize: size }}>🐛</span>,
    'Biohazard': <span style={{ fontSize: size }}>☣️</span>,
    'Flower': <span style={{ fontSize: size }}>🌸</span>,
    'CircleDot': <span style={{ fontSize: size }}>🔘</span>,
    'Fish': <span style={{ fontSize: size }}>🐟</span>,
    'Wheat': <span style={{ fontSize: size }}>🌾</span>,
    'Beef': <span style={{ fontSize: size }}>🥩</span>,
    'Egg': <span style={{ fontSize: size }}>🥚</span>,
    'Milk': <span style={{ fontSize: size }}>🥛</span>,
    'Beer': <span style={{ fontSize: size }}>🍺</span>,
    'Wine': <span style={{ fontSize: size }}>🍷</span>,
    'Coffee': <span style={{ fontSize: size }}>☕</span>,
  };
  
  return <>{iconMap[iconName] || <span style={{ fontSize: size }}>📦</span>}</>;
};

// 库存物品项组件
const InventoryItemRow: React.FC<{
  item: StoredItem;
}> = ({ item }) => {
  const itemDef = getItemDef(item.itemType);
  const percentage = item.maxQuantity > 0 ? (item.quantity / item.maxQuantity) * 100 : 0;
  const isLowStock = percentage < 30;
  
  return (
    <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 border border-slate-100">
      <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center">
        <ItemIcon itemType={item.itemType} size={18} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="font-medium text-xs text-slate-700 truncate">
            {itemDef?.name || item.itemType}
          </span>
          <div className="flex items-center gap-1">
            {isLowStock && (
              <AlertTriangle size={12} className="text-red-500" />
            )}
            <span className={`text-[10px] font-medium ${isLowStock ? 'text-red-600' : 'text-slate-600'}`}>
              {item.quantity}/{item.maxQuantity}
            </span>
          </div>
        </div>
        <div className="mt-1">
          <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${getInventoryStatusColor(percentage)}`}
              style={{ width: `${Math.min(100, percentage)}%` }}
            />
          </div>
        </div>
        {item.dailyConsumption > 0 && (
          <div className="text-[9px] text-slate-400 mt-0.5">
            日消耗: {item.dailyConsumption.toFixed(1)}
          </div>
        )}
      </div>
    </div>
  );
};

// 空状态组件
const EmptyState: React.FC<{
  icon: React.ElementType;
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
}> = ({ icon: Icon, title, description, action }) => (
  <div className="text-center py-6">
    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-2">
      <Icon size={24} className="text-slate-400" />
    </div>
    <h3 className="font-medium text-xs text-slate-600">{title}</h3>
    <p className="text-[10px] text-slate-400 mt-1">{description}</p>
    {action && (
      <button
        onClick={action.onClick}
        className="mt-3 px-4 py-1.5 bg-slate-600 text-white text-[10px] rounded hover:bg-slate-700 transition-colors"
      >
        {action.label}
      </button>
    )}
  </div>
);

// 基础信息行组件
const InfoRow: React.FC<{ label: string; value: string | number; suffix?: string }> = ({ 
  label, value, suffix 
}) => (
  <div className="flex justify-between items-center py-2 border-b border-slate-100 last:border-0">
    <span className="text-xs text-slate-600">{label}</span>
    <span className="text-xs font-medium text-slate-800">
      {value}{suffix && <span className="text-slate-500 text-[10px] ml-1">{suffix}</span>}
    </span>
  </div>
);

export const SidebarConsumerBuilding: React.FC<SidebarConsumerBuildingProps> = ({
  cell,
  state,
  resources,
  visitors,
  onRestock,
  onSetAutoRestock,
  onSetRestockThreshold,
  onUpgrade,
  onDemolish,
  onRelocate,
  onAddFuel,
  onPaveRoad,
  onCancelInfrastructure,
  onAssist,
  playerId
}) => {
  const def = getConsumerBuildingDef(cell.type as any);
  const [showRestockFeedback, setShowRestockFeedback] = useState(false);
  const [restockResult, setRestockResult] = useState<{
    success: boolean;
  } | null>(null);
  
  if (!def) return null;

  const level = cell.level || 1;
  const capacity = calculateBuildingCapacity(cell.type as any, level);
  
  // 获取当前建筑中的游客
  const visitorsInBuilding = visitors.filter(v => v.currentLocation === cell.id);
  const currentVisitors = visitorsInBuilding.length;
  const occupancyRate = capacity > 0 ? (currentVisitors / capacity) * 100 : 0;

  // 计算今日收入
  const todayRevenue = visitorsInBuilding.reduce((sum, v) => {
    const basePrice = def.basePrice;
    const rarityMultiplier = RARITY_CONFIG[v.rarity]?.baseMultiplier || 1;
    return sum + Math.floor(basePrice * rarityMultiplier * level * 0.1);
  }, 0);

  // 获取建筑存储数据
  const storage = useMemo(() => {
    return state.buildingStorages?.storages?.find(s => s.buildingId === cell.id);
  }, [state.buildingStorages, cell.id]);

  // 计算库存统计
  const inventoryStats = useMemo(() => {
    if (!storage) return null;
    const totalCapacity = storage.capacity;
    const usedCapacity = storage.usedCapacity;
    const capacityPercentage = totalCapacity > 0 ? (usedCapacity / totalCapacity) * 100 : 0;
    
    let totalDailyConsumption = 0;
    storage.items.forEach(item => {
      totalDailyConsumption += item.dailyConsumption;
    });
    const daysRemaining = totalDailyConsumption > 0 ? usedCapacity / totalDailyConsumption : 999;
    
    return {
      totalCapacity,
      usedCapacity,
      capacityPercentage,
      daysRemaining,
      totalDailyConsumption,
      itemCount: storage.items.length
    };
  }, [storage]);

  // 获取建筑图标
  const getBuildingIcon = () => {
    switch (def.category) {
      case 'ACCOMMODATION': return <Home size={18} className="text-slate-600" />;
      case 'FOOD': return <UtensilsCrossed size={18} className="text-slate-600" />;
      case 'SHOPPING': return <ShoppingBag size={18} className="text-slate-600" />;
      default: return <User size={18} className="text-slate-600" />;
    }
  };

  // 处理补货
  const handleRestock = () => {
    onRestock(cell.id);
    setRestockResult({ success: true });
    setShowRestockFeedback(true);
    setTimeout(() => setShowRestockFeedback(false), 3000);
  };

  // 处理自动补货开关
  const handleAutoRestockToggle = (enabled: boolean) => {
    onSetAutoRestock(cell.id, enabled);
  };

  // 处理阈值调整
  const handleThresholdChange = (threshold: number) => {
    onSetRestockThreshold(cell.id, threshold);
  };

  const isOwner = playerId && cell?.ownerId === playerId;
  const isMaxLevel = level >= 3;

  return (
    <div className="flex flex-col h-full bg-slate-50">
      {/* 头部区域 - 与SidebarInspector一致 */}
      <div className="p-3 border-b border-slate-200 bg-white flex items-center justify-between text-slate-800 shrink-0 shadow-sm">
        <div className="flex items-center gap-2 font-bold truncate">
          {getBuildingIcon()}
          <span className="truncate text-sm">{def.name}</span>
        </div>
        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200 font-mono">
          Lv.{level}
        </span>
      </div>

      {/* 管理工具栏 - 与SidebarInspector一致 */}
      {isOwner && (
        <div className="flex items-center justify-end gap-1 p-1 border-b border-slate-200 bg-slate-100/50 shrink-0">
          {onAddFuel && (
            <button
              onClick={onAddFuel}
              className={`p-1.5 rounded transition-all flex items-center gap-1 ${
                (cell.fuelAmount || 0) > 0 ? 'text-orange-500 hover:bg-orange-50' : 'text-gray-300 hover:text-orange-400'
              }`}
              title={`添加柴火 (当前: ${cell.fuelAmount || 0}/20)`}
            >
              <Flame size={14} className={(cell.fuelAmount || 0) > 0 ? "fill-orange-500" : ""} />
            </button>
          )}

          <button
            onClick={() => onUpgrade && onUpgrade(cell.id)}
            disabled={isMaxLevel}
            className={`p-1.5 rounded transition-all ${isMaxLevel ? 'text-gray-300' : 'text-green-600 hover:bg-white hover:shadow-sm'}`}
            title={isMaxLevel ? "已满级" : "升级建筑"}
          >
            <ArrowUpCircle size={14}/>
          </button>
          <button
            onClick={() => onRelocate && onRelocate(cell.id)}
            className="p-1.5 rounded transition-all text-blue-600 hover:bg-white hover:shadow-sm"
            title="搬迁设施"
          >
            <Move size={14}/>
          </button>
          <button 
            onClick={onDemolish}
            className="p-1.5 rounded transition-all text-slate-500 hover:bg-white hover:shadow-sm hover:text-red-500"
            title="拆除建筑"
          >
            <Trash2 size={14}/>
          </button>
        </div>
      )}

      {/* 主内容区域 */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {/* 基础信息卡片 */}
        <div className="p-3">
          <div className="bg-white rounded-lg p-3 border border-slate-200 shadow-sm">
            <div className="flex justify-between items-start mb-2">
              <div className="text-xs text-slate-500 flex items-center gap-1">
                <User size={12}/> {getCategoryName(def.category)} <span className="opacity-50">|</span> 等级 {level}
              </div>
            </div>
            
            {/* 今日收入和入住人数 */}
            <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <Coins size={16} className="text-slate-500" />
                <div>
                  <div className="text-lg font-bold text-slate-800">{todayRevenue}</div>
                  <div className="text-[10px] text-slate-500">今日收入 (G)</div>
                </div>
              </div>
              <div className="flex-1" />
              <div className="text-right">
                <div className="text-sm font-medium text-slate-800">{currentVisitors}/{capacity}</div>
                <div className="text-[10px] text-slate-500">当前入住</div>
              </div>
            </div>
          </div>
        </div>

        {/* 基础信息区域 */}
        <CollapsibleSection 
          title="基础信息" 
          icon={User} 
          defaultOpen={true}
        >
          <div className="p-3">
            <div className="bg-white rounded-lg border border-slate-200 shadow-sm">
              <InfoRow label="入住人数" value={`${currentVisitors}/${capacity}`} />
              <InfoRow label="入住率" value={`${occupancyRate.toFixed(0)}%`} />
              <InfoRow label="基础价格" value={def.basePrice} suffix="G/人" />
              <InfoRow label="维护成本" value={def.maintenanceCost} suffix="G/天" />
            </div>
          </div>
        </CollapsibleSection>

        {/* 库存面板 */}
        <CollapsibleSection 
          title="存储库存" 
          icon={Package} 
          defaultOpen={true}
        >
          <div className="p-3 space-y-3">
            {storage && inventoryStats ? (
              <>
                {/* 总容量进度条 */}
                <div className="bg-white rounded-lg p-3 border border-slate-200 shadow-sm">
                  <div className="flex justify-between text-xs mb-2">
                    <span className="text-slate-600">总容量</span>
                    <span className="font-medium text-slate-800">
                      {inventoryStats.usedCapacity}/{inventoryStats.totalCapacity}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-500 rounded-full transition-all"
                      style={{ width: `${Math.min(100, inventoryStats.capacityPercentage)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] mt-1">
                    <span className={inventoryStats.capacityPercentage < 30 ? 'text-red-500' : 'text-slate-400'}>
                      {getInventoryStatusText(inventoryStats.capacityPercentage)}
                    </span>
                    <span className="text-slate-400">
                      {inventoryStats.capacityPercentage.toFixed(0)}%
                    </span>
                  </div>
                </div>

                {/* 物品列表 */}
                {storage.items.length > 0 ? (
                  <div className="space-y-2">
                    {storage.items.map((item, index) => (
                      <InventoryItemRow 
                        key={`${item.itemType}-${index}`} 
                        item={item}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState 
                    icon={Package}
                    title="暂无库存"
                    description="点击补货按钮补充物资"
                    action={{ label: "立即补货", onClick: handleRestock }}
                  />
                )}

                {/* 立即补货按钮 */}
                {isOwner && (
                  <button
                    onClick={handleRestock}
                    className="w-full py-2 bg-slate-600 text-white rounded text-xs font-medium hover:bg-slate-700 transition-all flex items-center justify-center gap-2 shadow-sm"
                  >
                    <RefreshCw size={14} />
                    立即补货
                  </button>
                )}

                {/* 补货反馈 */}
                {showRestockFeedback && restockResult && (
                  <div className={`p-2 rounded text-xs ${
                    restockResult.success ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700'
                  }`}>
                    {restockResult.success ? '补货成功' : '补货失败'}
                  </div>
                )}
              </>
            ) : (
              <EmptyState 
                icon={Package}
                title="暂无库存数据"
                description="建筑尚未初始化库存"
              />
            )}
          </div>
        </CollapsibleSection>

        {/* 自动补货设置 */}
        {isOwner && storage && (
          <CollapsibleSection 
            title="自动补货设置" 
            icon={Settings} 
            defaultOpen={false}
          >
            <div className="p-3 space-y-4">
              {/* 自动补货开关 */}
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-700">自动补货</span>
                <button
                  onClick={() => handleAutoRestockToggle(!storage.autoRestock)}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    storage.autoRestock ? 'bg-slate-600' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      storage.autoRestock ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              {/* 补货阈值滑块 */}
              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-slate-700">补货阈值</span>
                  <span className="font-medium text-slate-800">{storage.restockThreshold}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="90"
                  step="5"
                  value={storage.restockThreshold}
                  onChange={(e) => handleThresholdChange(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                  <span>10%</span>
                  <span>50%</span>
                  <span>90%</span>
                </div>
              </div>

              {/* 补货策略选择 */}
              <div>
                <span className="text-xs text-slate-700 block mb-2">补货策略</span>
                <div className="space-y-2">
                  {(['THRESHOLD', 'SCHEDULED', 'MANUAL'] as const).map((strategy) => (
                    <label
                      key={strategy}
                      className={`flex items-center gap-2 p-2 rounded border cursor-pointer transition-colors ${
                        storage.restockStrategy === strategy
                          ? 'border-slate-400 bg-slate-50'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="restockStrategy"
                        checked={storage.restockStrategy === strategy}
                        onChange={() => {}}
                        className="text-slate-600"
                      />
                      <span className="text-xs text-slate-700">
                        {strategy === 'THRESHOLD' && '阈值触发'}
                        {strategy === 'SCHEDULED' && '定时补货'}
                        {strategy === 'MANUAL' && '手动补货'}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </CollapsibleSection>
        )}

        {/* 当前游客 */}
        <CollapsibleSection 
          title={`当前游客 (${currentVisitors}人)`} 
          icon={Users} 
          defaultOpen={false}
        >
          <div className="p-3">
            {visitorsInBuilding.length === 0 ? (
              <EmptyState 
                icon={Users}
                title="暂无游客"
                description="等待游客光临..."
              />
            ) : (
              <div className="space-y-2">
                {visitorsInBuilding.map((visitor) => (
                  <VisitorCard key={visitor.id} visitor={visitor} />
                ))}
              </div>
            )}
          </div>
        </CollapsibleSection>

        {/* 基础设施 */}
        {cell && isOwner && (
          <CollapsibleSection 
            title="基础设施" 
            icon={Settings}
            defaultOpen={false}
          >
            <SidebarInfrastructurePanel
              cell={cell}
              resources={resources}
              onPaveRoad={onPaveRoad}
              onCancelInfrastructure={onCancelInfrastructure}
              onAssist={onAssist}
              isOwner={true}
            />
          </CollapsibleSection>
        )}
      </div>
    </div>
  );
};
