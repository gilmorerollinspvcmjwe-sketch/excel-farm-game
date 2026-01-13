
import React, { useState, useEffect, useMemo } from 'react';
import { Coins, TrendingUp, TrendingDown, ArrowRightLeft, ShoppingBag, List, Plus, Trash2, Loader2, User, Wallet, History, XCircle, RotateCcw, Filter, ArrowUp, ArrowDown, Wifi } from 'lucide-react';
import { ResourceState, ItemType, MarketOrder, ItemCategory } from '../../types';
import { ITEMS } from '../../data/items';
import * as NetworkSystem from '../../systems/networkSystem';

interface ExchangeViewProps {
    resources: ResourceState;
    onBuyItem: (item: ItemType, amount: number) => void;
    onSellItem: (item: ItemType, amount: number) => void;
    networkRoomId: string | null;
    playerId: string;
    onPlaceOrder: (item: ItemType, amount: number, price: number) => void;
    onFillOrder: (order: MarketOrder) => void;
    onCancelOrder: (order: MarketOrder) => void;
    handleClaimEarnings?: () => void; 
}

type SortMode = 'NEWEST' | 'PRICE_ASC' | 'PRICE_DESC';
type FilterMode = 'ALL' | 'SEED' | 'CROP' | 'MATERIAL' | 'FOOD' | 'OTHER';

export const ExchangeView: React.FC<ExchangeViewProps> = ({ 
    resources, onBuyItem, onSellItem, networkRoomId, playerId, onPlaceOrder, onFillOrder, onCancelOrder, handleClaimEarnings
}) => {
    const [viewMode, setViewMode] = useState<'NPC' | 'P2P' | 'MY_ORDERS'>('NPC');
    const [orders, setOrders] = useState<MarketOrder[]>([]);
    const [myOrders, setMyOrders] = useState<MarketOrder[]>([]);
    const [unclaimedFunds, setUnclaimedFunds] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [isLive, setIsLive] = useState(false);
    
    // Create Order State
    const [showCreate, setShowCreate] = useState(false);
    const [newOrderType, setNewOrderType] = useState<ItemType>(ItemType.WHEAT);
    const [newOrderAmount, setNewOrderAmount] = useState(1);
    const [newOrderPrice, setNewOrderPrice] = useState(10);

    // Filters & Sort
    const [filterMode, setFilterMode] = useState<FilterMode>('ALL');
    const [sortMode, setSortMode] = useState<SortMode>('NEWEST');

    const refreshOrders = async () => {
        if (!networkRoomId) return;
        setIsLoading(true);
        const [publicData, userData] = await Promise.all([
            NetworkSystem.fetchMarketOrders(networkRoomId),
            NetworkSystem.fetchUserOrders(networkRoomId, playerId)
        ]);
        
        setOrders(publicData);
        setMyOrders(userData);
        
        // Calc unclaimed
        const unclaimed = userData
            .filter(o => o.status === 'COMPLETED' && !o.funds_claimed)
            .reduce((sum, o) => sum + (o.amount * o.price_per_unit), 0);
        setUnclaimedFunds(unclaimed);
        
        setIsLoading(false);
    };

    useEffect(() => {
        if (viewMode !== 'NPC') refreshOrders();
        
        // Setup Subscription
        if (networkRoomId) {
            setIsLive(true);
            NetworkSystem.subscribeToMarket(networkRoomId, () => {
                refreshOrders();
            });
        } else {
            setIsLive(false);
        }
        return () => {
            NetworkSystem.unsubscribeMarket();
        };
    }, [viewMode, networkRoomId]);

    const handleClaim = () => {
        if (handleClaimEarnings) {
            handleClaimEarnings();
            setUnclaimedFunds(0); 
            setMyOrders(prev => prev.map(o => o.status === 'COMPLETED' ? { ...o, funds_claimed: true } : o));
        }
    };

    // --- FILTER & SORT LOGIC ---
    const filteredOrders = useMemo(() => {
        let result = orders.filter(o => o.seller_id !== playerId); // Exclude own orders from P2P list

        // 1. Filter
        if (filterMode !== 'ALL') {
            result = result.filter(o => {
                const def = ITEMS[o.item_type];
                if (!def) return false;
                if (filterMode === 'SEED') return def.category === ItemCategory.SEED || def.category === ItemCategory.ANIMAL;
                if (filterMode === 'CROP') return def.category === ItemCategory.CROP || def.category === ItemCategory.PRODUCT;
                if (filterMode === 'MATERIAL') return def.category === ItemCategory.MATERIAL;
                if (filterMode === 'FOOD') return def.category === ItemCategory.FOOD;
                if (filterMode === 'OTHER') return !['SEED', 'ANIMAL', 'CROP', 'PRODUCT', 'MATERIAL', 'FOOD'].includes(def.category);
                return true;
            });
        }

        // 2. Sort
        result.sort((a, b) => {
            if (sortMode === 'NEWEST') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
            if (sortMode === 'PRICE_ASC') return a.price_per_unit - b.price_per_unit;
            if (sortMode === 'PRICE_DESC') return b.price_per_unit - a.price_per_unit;
            return 0;
        });

        return result;
    }, [orders, playerId, filterMode, sortMode]);

    const marketItems = Object.values(ITEMS).filter(i => i.buyPrice < 9999);
    // Fix: Cast count to number for comparison to avoid unknown type error
    const inventoryItems = Object.entries(resources.inventory).filter(([_, count]) => ((count as number) || 0) > 0);

    const sortedMyOrders = [...myOrders].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return (
        <div className="flex-1 bg-white p-6 overflow-y-auto font-sans flex flex-col">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <ArrowRightLeft className="text-blue-600" /> 
                        物资交易中心 (Exchange)
                        {isLive && viewMode !== 'NPC' && (
                            <span className="flex items-center gap-1 text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full animate-pulse border border-red-200">
                                <Wifi size={10}/> LIVE
                            </span>
                        )}
                    </h1>
                    <div className="flex bg-gray-100 p-1 rounded-md mt-2 w-fit border border-gray-200">
                        <button 
                            onClick={() => setViewMode('NPC')}
                            className={`px-4 py-1 text-xs font-bold rounded transition-all flex items-center gap-2 ${viewMode === 'NPC' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            <ShoppingBag size={14}/> 全球直营 (NPC)
                        </button>
                        <button 
                            onClick={() => setViewMode('P2P')}
                            className={`px-4 py-1 text-xs font-bold rounded transition-all flex items-center gap-2 ${viewMode === 'P2P' ? 'bg-white shadow-sm text-purple-600' : 'text-gray-500 hover:text-gray-700'}`}
                            disabled={!networkRoomId}
                        >
                            <List size={14}/> 自由贸易 (P2P)
                            {!networkRoomId && <span className="text-[9px] opacity-50">(离线)</span>}
                        </button>
                        <button 
                            onClick={() => setViewMode('MY_ORDERS')}
                            className={`px-4 py-1 text-xs font-bold rounded transition-all flex items-center gap-2 ${viewMode === 'MY_ORDERS' ? 'bg-white shadow-sm text-amber-600' : 'text-gray-500 hover:text-gray-700'}`}
                            disabled={!networkRoomId}
                        >
                            <Wallet size={14}/> 我的订单
                            {unclaimedFunds > 0 && <span className="bg-red-500 text-white text-[9px] px-1 rounded-full animate-pulse">!</span>}
                        </button>
                    </div>
                </div>
                <div className="text-xl font-mono font-bold text-yellow-600 flex items-center gap-2 bg-yellow-50 px-4 py-2 rounded border border-yellow-200 shadow-sm">
                    <Coins size={20}/> ${resources.gold.toLocaleString()}
                </div>
            </div>

            {viewMode === 'NPC' && (
                <div className="border border-gray-300 rounded-lg overflow-hidden shadow-sm animate-in fade-in slide-in-from-left-2">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-100 text-gray-600 font-bold uppercase text-xs">
                            <tr>
                                <th className="p-4 border-b border-gray-200">商品名称 (Item)</th>
                                <th className="p-4 border-b border-gray-200">类别 (Type)</th>
                                <th className="p-4 border-b border-gray-200 text-right text-red-700">进口价 (Import)</th>
                                <th className="p-4 border-b border-gray-200 text-right text-green-700">回收价 (Export)</th>
                                <th className="p-4 border-b border-gray-200 text-center">价差 (Spread)</th>
                                <th className="p-4 border-b border-gray-200 text-right">库存 (Stock)</th>
                                <th className="p-4 border-b border-gray-200 text-center">操作 (Action)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {marketItems.map(item => {
                                const stock = resources.inventory[item.type] || 0;
                                const spread = Math.round(((item.buyPrice - item.sellPrice) / item.buyPrice) * 100);
                                return (
                                    <tr key={item.type} className="hover:bg-blue-50 transition-colors group">
                                        <td className="p-3 pl-4 font-bold text-gray-800">{item.name}</td>
                                        <td className="p-3 text-gray-500 text-xs">{item.category}</td>
                                        <td className="p-3 text-right font-mono text-red-600 font-bold">${item.buyPrice}</td>
                                        <td className="p-3 text-right font-mono text-green-600 font-bold">${item.sellPrice}</td>
                                        <td className="p-3 text-center text-xs text-gray-400">
                                            {spread}%
                                        </td>
                                        <td className="p-3 text-right font-mono font-bold">{stock > 0 ? stock : '-'}</td>
                                        <td className="p-2 text-center">
                                            <div className="flex justify-center gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                                                <button 
                                                    onClick={() => onBuyItem(item.type, 1)}
                                                    className="px-3 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 disabled:opacity-40"
                                                    disabled={resources.gold < item.buyPrice}
                                                >买入</button>
                                                <button 
                                                    onClick={() => onSellItem(item.type, 1)}
                                                    className="px-3 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700 disabled:opacity-40"
                                                    disabled={stock <= 0}
                                                >卖出</button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {viewMode === 'P2P' && (
                <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-right-2">
                    {/* Toolbar for P2P: Create + Filters */}
                    <div className="flex justify-between items-center bg-purple-50 p-2 rounded-lg border border-purple-100">
                        <div className="flex gap-2 items-center">
                            <button 
                                onClick={() => setShowCreate(!showCreate)}
                                className="bg-purple-600 text-white px-3 py-1.5 rounded text-xs font-bold flex items-center gap-1 hover:bg-purple-700 shadow-sm"
                            >
                                <Plus size={14}/> 发布订单
                            </button>
                            <div className="h-4 w-[1px] bg-purple-200 mx-1"></div>
                            
                            {/* Filter Chips */}
                            <div className="flex gap-1">
                                {[
                                    { k: 'ALL', l: '全部' },
                                    { k: 'SEED', l: '种子/生物' },
                                    { k: 'MATERIAL', l: '建材' },
                                    { k: 'CROP', l: '农产品' },
                                    { k: 'FOOD', l: '食物' }
                                ].map(f => (
                                    <button
                                        key={f.k}
                                        onClick={() => setFilterMode(f.k as FilterMode)}
                                        className={`px-2 py-1 text-[10px] rounded transition-colors border ${filterMode === f.k ? 'bg-white border-purple-400 text-purple-700 font-bold' : 'bg-transparent border-transparent text-gray-500 hover:bg-white hover:border-gray-200'}`}
                                    >
                                        {f.l}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Sort Dropdown */}
                        <div className="flex items-center gap-2 text-xs">
                            <span className="text-purple-400"><Filter size={12}/></span>
                            <select 
                                value={sortMode}
                                onChange={(e) => setSortMode(e.target.value as SortMode)}
                                className="bg-white border border-purple-200 text-gray-700 text-[10px] rounded p-1 outline-none"
                            >
                                <option value="NEWEST">最新发布</option>
                                <option value="PRICE_ASC">价格: 从低到高</option>
                                <option value="PRICE_DESC">价格: 从高到低</option>
                            </select>
                        </div>
                    </div>

                    {/* Create Form */}
                    {showCreate && (
                        <div className="bg-white border-2 border-purple-100 p-4 rounded-lg grid grid-cols-4 gap-4 items-end shadow-lg mb-2 animate-in slide-in-from-top-2">
                            <div>
                                <label className="block text-[10px] font-bold text-purple-700 uppercase mb-1">选择物资</label>
                                <select 
                                    className="w-full p-2 text-xs border border-purple-200 rounded bg-gray-50"
                                    value={newOrderType}
                                    onChange={(e) => setNewOrderType(e.target.value as ItemType)}
                                >
                                    {inventoryItems.map(([type, _]) => (
                                        <option key={type} value={type}>{ITEMS[type].name} (库存: {resources.inventory[type as ItemType]})</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-purple-700 uppercase mb-1">数量</label>
                                <input 
                                    type="number" 
                                    min="1"
                                    value={newOrderAmount}
                                    onChange={(e) => setNewOrderAmount(parseInt(e.target.value) || 1)}
                                    className="w-full p-2 text-xs border border-purple-200 rounded"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-purple-700 uppercase mb-1">单价 ($)</label>
                                <input 
                                    type="number" 
                                    min="1"
                                    value={newOrderPrice}
                                    onChange={(e) => setNewOrderPrice(parseInt(e.target.value) || 1)}
                                    className="w-full p-2 text-xs border border-purple-200 rounded"
                                />
                            </div>
                            <button 
                                onClick={() => {
                                    onPlaceOrder(newOrderType, newOrderAmount, newOrderPrice);
                                    setShowCreate(false);
                                }}
                                className="w-full bg-purple-600 text-white py-2 rounded text-xs font-bold hover:bg-purple-700 shadow-md active:scale-95 transition-all"
                            >
                                确认挂单
                            </button>
                        </div>
                    )}

                    {/* Order List */}
                    <div className="border border-gray-300 rounded-lg overflow-hidden shadow-sm bg-white">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50 text-gray-500 font-bold uppercase text-[10px]">
                                <tr>
                                    <th className="p-3 border-b">发布人 (Seller)</th>
                                    <th className="p-3 border-b">物资 (Item)</th>
                                    <th className="p-3 border-b text-right">数量 (Qty)</th>
                                    <th className="p-3 border-b text-right cursor-pointer hover:bg-gray-100" onClick={() => setSortMode(sortMode === 'PRICE_ASC' ? 'PRICE_DESC' : 'PRICE_ASC')}>
                                        <div className="flex items-center justify-end gap-1">
                                            单价 (Bid)
                                            {sortMode === 'PRICE_ASC' && <ArrowUp size={10}/>}
                                            {sortMode === 'PRICE_DESC' && <ArrowDown size={10}/>}
                                        </div>
                                    </th>
                                    <th className="p-3 border-b text-right">参考价差</th>
                                    <th className="p-3 border-b text-center">操作 (Action)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {isLoading ? (
                                    <tr><td colSpan={6} className="p-10 text-center text-gray-400"><Loader2 className="animate-spin inline mr-2"/> 加载订单中...</td></tr>
                                ) : filteredOrders.length === 0 ? (
                                    <tr><td colSpan={6} className="p-10 text-center text-gray-400 italic">当前没有符合条件的订单</td></tr>
                                ) : (
                                    filteredOrders.map(order => {
                                        const total = order.amount * order.price_per_unit;
                                        const npcBuy = ITEMS[order.item_type].buyPrice;
                                        // Compare P2P Price vs NPC Price
                                        const discount = Math.round(((npcBuy - order.price_per_unit) / npcBuy) * 100);
                                        const isGoodDeal = discount > 20;

                                        return (
                                            <tr key={order.id} className="hover:bg-purple-50/30 transition-colors">
                                                <td className="p-3 font-bold text-gray-700 flex items-center gap-2">
                                                    <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-[10px] border border-gray-300">
                                                        <User size={12}/>
                                                    </div>
                                                    {order.seller_name}
                                                </td>
                                                <td className="p-3">{ITEMS[order.item_type]?.name || order.item_type}</td>
                                                <td className="p-3 text-right font-mono font-bold">{order.amount}</td>
                                                <td className="p-3 text-right font-mono text-purple-600">${order.price_per_unit}</td>
                                                <td className="p-3 text-right text-[10px]">
                                                    {isGoodDeal ? (
                                                        <span className="text-green-600 font-bold">-{discount}% vs NPC</span>
                                                    ) : (
                                                        <span className="text-gray-400">-{discount}%</span>
                                                    )}
                                                </td>
                                                <td className="p-2 text-center">
                                                    <button 
                                                        onClick={() => onFillOrder(order)}
                                                        className="px-3 py-1 bg-purple-600 text-white rounded text-xs hover:bg-purple-700 disabled:opacity-40 shadow-sm"
                                                        disabled={resources.gold < total}
                                                    >
                                                        购买 (${total})
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {viewMode === 'MY_ORDERS' && (
                <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-right-2">
                    
                    {/* Unclaimed Funds Banner */}
                    {unclaimedFunds > 0 && (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex justify-between items-center shadow-sm">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-amber-100 rounded-full text-amber-600"><Wallet size={24}/></div>
                                <div>
                                    <div className="text-sm font-bold text-amber-900">发现未领取的交易收入</div>
                                    <div className="text-xs text-amber-700">您有已完成的订单，资金尚未入账。</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="text-xl font-mono font-bold text-amber-600">+${unclaimedFunds.toLocaleString()}</div>
                                <button 
                                    onClick={handleClaim}
                                    className="px-6 py-2 bg-amber-600 text-white rounded font-bold text-xs hover:bg-amber-700 shadow-md active:scale-95 transition-all"
                                >
                                    立即收款
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Active Orders */}
                        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm flex flex-col h-[400px]">
                            <div className="bg-blue-50 p-3 border-b border-blue-100 font-bold text-blue-800 text-xs flex items-center gap-2">
                                <List size={14}/> 进行中的订单
                            </div>
                            <div className="flex-1 overflow-y-auto">
                                {sortedMyOrders.filter(o => o.status === 'OPEN').length === 0 ? (
                                    <div className="p-10 text-center text-gray-400 italic text-xs">暂无挂单</div>
                                ) : (
                                    <table className="w-full text-xs">
                                        <tbody className="divide-y divide-gray-100">
                                            {sortedMyOrders.filter(o => o.status === 'OPEN').map(order => (
                                                <tr key={order.id} className="hover:bg-gray-50">
                                                    <td className="p-3">
                                                        <div className="font-bold text-gray-700">{ITEMS[order.item_type]?.name}</div>
                                                        <div className="text-[10px] text-gray-400">{new Date(order.created_at).toLocaleTimeString()}</div>
                                                    </td>
                                                    <td className="p-3 text-right">
                                                        <div className="font-mono">x{order.amount}</div>
                                                        <div className="text-purple-600 font-mono text-[10px]">${order.price_per_unit}/unit</div>
                                                    </td>
                                                    <td className="p-3 text-right">
                                                        <button onClick={() => onCancelOrder(order)} className="text-red-500 hover:bg-red-50 p-1.5 rounded"><XCircle size={14}/></button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>

                        {/* Order History */}
                        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm flex flex-col h-[400px]">
                            <div className="bg-gray-50 p-3 border-b border-gray-200 font-bold text-gray-700 text-xs flex items-center gap-2">
                                <History size={14}/> 历史记录 (最近)
                            </div>
                            <div className="flex-1 overflow-y-auto">
                                {sortedMyOrders.filter(o => o.status !== 'OPEN').length === 0 ? (
                                    <div className="p-10 text-center text-gray-400 italic text-xs">暂无历史记录</div>
                                ) : (
                                    <table className="w-full text-xs">
                                        <tbody className="divide-y divide-gray-100">
                                            {sortedMyOrders.filter(o => o.status !== 'OPEN').map(order => (
                                                <tr key={order.id} className="hover:bg-gray-50">
                                                    <td className="p-3">
                                                        <div className="font-bold text-gray-700">{ITEMS[order.item_type]?.name} x{order.amount}</div>
                                                        <div className="text-[10px] text-gray-400">{new Date(order.created_at).toLocaleTimeString()}</div>
                                                    </td>
                                                    <td className="p-3 text-right">
                                                        <div className="font-bold text-gray-800">${order.amount * order.price_per_unit}</div>
                                                        {order.status === 'COMPLETED' ? (
                                                            <div className={`text-[9px] font-bold ${order.funds_claimed ? 'text-green-600' : 'text-amber-500'}`}>
                                                                {order.funds_claimed ? '已入账' : '待收款'}
                                                            </div>
                                                        ) : (
                                                            <div className="text-[9px] text-gray-400 line-through">已取消</div>
                                                        )}
                                                    </td>
                                                    <td className="p-3 text-center w-10">
                                                        {order.status === 'COMPLETED' ? <div className="w-2 h-2 bg-green-500 rounded-full mx-auto"></div> : <div className="w-2 h-2 bg-gray-300 rounded-full mx-auto"></div>}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
