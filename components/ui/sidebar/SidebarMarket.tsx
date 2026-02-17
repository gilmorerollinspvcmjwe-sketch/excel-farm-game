
import React, { useState } from 'react';
import { ResourceState, ItemType, ItemCategory, CellType, Merchant, CellData, RoadLevel } from '../../../types';
import { ITEMS } from '../../../data/items';
import { BUILDINGS } from '../../../data/gameData';
import { getMerchantBuyPrice } from '../../../systems/merchantSystem';
import { Coins, ArrowUpCircle, Move, Trash2, ShoppingBag, User, Timer, TrendingUp, AlertTriangle, Flame, Truck } from 'lucide-react';
import { Avatar } from '../Avatar';
import { DynamicIcon } from '../../Icons';
import { SidebarInfrastructurePanel } from './SidebarInfrastructurePanel';
import { CollapsibleSection } from '../CollapsibleSection';

interface SidebarMarketProps {
    cell?: CellData;
    resources: ResourceState;
    merchant?: Merchant | null;
    currentDay: number;
    onBuyItem: (item: ItemType, amount: number) => void;
    onSellItem: (item: ItemType, amount: number) => void;
    onUpgrade?: () => void;
    onRelocate?: () => void;
    onDemolish?: () => void;
    onPaveRoad?: (cellId: string, level: RoadLevel) => void;
    onCancelInfrastructure?: (cellId: string) => void;
    onAssist?: (cellId: string) => void;
    playerId?: string;
    level?: number;
    onAddFuel?: () => void;
}

export const SidebarMarket: React.FC<SidebarMarketProps> = ({ 
    cell, resources, merchant, currentDay, onBuyItem, onSellItem, onUpgrade, onRelocate, onDemolish, onPaveRoad, onCancelInfrastructure, onAssist, playerId, level = 1, onAddFuel 
}) => {
    const [marketTab, setMarketTab] = useState<'BUY' | 'SELL'>('BUY');
    const [tradeAmount, setTradeAmount] = useState<number | 'MAX'>(1);

    const sellableInventory = Object.entries(resources.inventory).filter(([k, v]) => (v as number) > 0);

    const isMaxLevel = level >= 3;
    const def = BUILDINGS[CellType.MARKET];
    
    // Calculate Upgrade Cost
    let upgradeCost = { gold: 0, wood: 0 };
    if (def) {
        if (def.upgradeCosts && def.upgradeCosts[level - 1]) {
            upgradeCost = def.upgradeCosts[level - 1];
        } else {
            upgradeCost = { 
                gold: (def.cost.gold || 100) * (level + 1), 
                wood: (def.cost.wood || 50) * (level + 1)
            };
        }
    }
    const canAffordUpgrade = resources.gold >= upgradeCost.gold && resources.wood >= upgradeCost.wood;
    const daysLeft = merchant ? Math.max(0, merchant.departDay - currentDay) : 0;
    
    const isOwner = playerId && cell?.ownerId === playerId;

    return (
        <div className="flex flex-col h-full bg-white">
            {/* 1. Header */}
            <div className="bg-gray-100 p-3 font-bold text-gray-700 text-sm flex items-center justify-between border-b border-gray-200 shrink-0">
                <div className="flex items-center gap-2">
                    <Coins size={18} /> 交易市场 
                    <span className="text-[10px] bg-gray-200 px-1.5 rounded border border-gray-300 font-normal">Lv.{level}</span>
                </div>
                
                <div className="flex bg-white rounded border border-gray-300 overflow-hidden shadow-sm">
                    {[1, 10, 'MAX'].map(amt => (
                        <button
                            key={amt}
                            onClick={() => setTradeAmount(amt as any)}
                            className={`px-2 py-0.5 text-[10px] font-bold transition-colors ${tradeAmount === amt ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}
                        >
                            {amt === 'MAX' ? 'Max' : `x${amt}`}
                        </button>
                    ))}
                </div>
            </div>

            {/* 2. Admin Toolbar */}
            {isOwner && (
                <div className="flex items-center justify-end gap-1 p-1 border-b border-gray-200 bg-gray-50 shrink-0">
                    <button
                        onClick={onUpgrade}
                        disabled={isMaxLevel || !canAffordUpgrade}
                        className={`p-1.5 rounded transition-all flex items-center gap-1 ${isMaxLevel ? 'text-gray-300' : (canAffordUpgrade ? 'text-blue-600 hover:bg-white hover:shadow-sm' : 'text-gray-400')}`}
                        title={isMaxLevel ? "已满级" : `升级: $${upgradeCost.gold} 🪵${upgradeCost.wood}`}
                    >
                        <ArrowUpCircle size={14}/>
                    </button>
                    <button
                        onClick={onRelocate}
                        className="p-1.5 rounded text-blue-600 hover:bg-white hover:shadow-sm transition-all"
                        title="搬迁设施"
                    >
                        <Move size={14}/>
                    </button>
                    <button 
                        onClick={onDemolish}
                        className="p-1.5 rounded text-red-500 hover:bg-white hover:shadow-sm transition-all"
                        title="拆除建筑"
                    >
                        <Trash2 size={14}/>
                    </button>
                </div>
            )}
            
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                 {/* 3. MERCHANT HEADER CARD */}
                {merchant ? (
                    <div className="p-3 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-100 shrink-0">
                        <div className="flex items-start gap-3">
                            <Avatar url={`https://xskonglfdjygjopypipe.supabase.co/storage/v1/object/public/Excel/${merchant.avatarRef}.jpg`} size={40} className="rounded-lg border-2 border-white shadow-sm" />
                            <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-start">
                                    <div className="font-bold text-xs text-blue-900 truncate">{merchant.name}</div>
                                    <div className={`text-[9px] bg-white px-1.5 py-0.5 rounded border shadow-sm font-bold flex items-center gap-1 shrink-0 ${daysLeft <= 1 ? 'text-red-500 border-red-200 animate-pulse' : 'text-blue-600 border-blue-200'}`}>
                                        <Timer size={10}/> {daysLeft > 0 ? `${daysLeft}天` : "离开"}
                                    </div>
                                </div>
                                <div className="text-[9px] text-blue-800/70 mt-0.5 mb-1 truncate">{merchant.description}</div>
                                <div className="relative bg-white p-1.5 rounded border border-blue-100 text-[9px] text-gray-600 italic truncate">
                                    "{merchant.quote}"
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="p-4 bg-gray-50 border-b border-gray-200 text-center shrink-0">
                        <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-1">
                            <ShoppingBag size={20} className="text-gray-400 opacity-50"/>
                        </div>
                        <h3 className="font-bold text-xs text-gray-500">集市空空如也</h3>
                        <p className="text-[9px] text-gray-400">请等待下一位流浪商人...</p>
                    </div>
                )}

                 {/* 4. Trade Interface (Accordion) */}
                 <CollapsibleSection title="商品交易" icon={ShoppingBag} defaultOpen={true}>
                    <div className="flex border-b border-gray-200 shrink-0 bg-white mb-2">
                        <button onClick={() => setMarketTab('BUY')} className={`flex-1 py-2 text-xs font-bold ${marketTab === 'BUY' ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:bg-gray-50'}`}>
                            选购商品
                        </button>
                        <button onClick={() => setMarketTab('SELL')} className={`flex-1 py-2 text-xs font-bold ${marketTab === 'SELL' ? 'bg-green-50 text-green-600 border-b-2 border-green-600' : 'text-gray-500 hover:bg-gray-50'}`}>
                            出售物资
                        </button>
                    </div>

                     <div className="space-y-2">
                        {marketTab === 'BUY' ? (
                            merchant ? (
                                merchant.inventory.map(tradeItem => {
                                    const itemDef = ITEMS[tradeItem.itemId];
                                    if (!itemDef) return null;

                                    const maxAfford = Math.floor(resources.gold / tradeItem.price);
                                    const spaceLeft = resources.storageCapacity - resources.storageUsed;
                                    const limit = Math.min(maxAfford, spaceLeft, tradeItem.stock);
                                    
                                    const actualAmt = tradeAmount === 'MAX' ? Math.max(1, limit) : tradeAmount;
                                    const totalPrice = tradeItem.price * actualAmt;
                                    const canAfford = resources.gold >= totalPrice && spaceLeft >= actualAmt && tradeItem.stock >= actualAmt;
                                    
                                    // Discount check
                                    const discount = Math.round(((itemDef.buyPrice - tradeItem.price) / itemDef.buyPrice) * 100);

                                    return (
                                        <div key={tradeItem.itemId} className="flex flex-col p-2 border border-gray-200 rounded-lg bg-white shadow-sm hover:border-blue-300 transition-all group">
                                            <div className="flex justify-between items-start mb-2">
                                                <div className="flex items-center gap-2">
                                                    <div className="p-1 bg-gray-100 rounded">
                                                        <DynamicIcon name={itemDef.iconName} size={16} className="text-gray-600"/>
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-xs text-gray-800">{itemDef.name}</div>
                                                        <div className="text-[10px] text-gray-400">剩余: {tradeItem.stock}</div>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="font-mono font-bold text-sm text-blue-700">${tradeItem.price}</div>
                                                    {discount > 0 ? (
                                                        <div className="text-[9px] text-green-600 font-bold">⬇ {discount}% OFF</div>
                                                    ) : discount < 0 ? (
                                                        <div className="text-[9px] text-red-500 font-bold">⬆ {Math.abs(discount)}% 溢价</div>
                                                    ) : (
                                                        <div className="text-[9px] text-gray-400">平价</div>
                                                    )}
                                                </div>
                                            </div>
                                            
                                            <button 
                                                onClick={() => onBuyItem(tradeItem.itemId, actualAmt)}
                                                disabled={!canAfford}
                                                className="w-full py-1.5 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 disabled:opacity-50 disabled:bg-gray-300 transition-colors flex justify-between px-3 items-center"
                                            >
                                                <span className="font-bold">购买 {actualAmt}</span>
                                                <span className="font-mono opacity-80">-${totalPrice}</span>
                                            </button>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                                    <AlertTriangle size={24} className="mb-2 opacity-20"/>
                                    <span className="text-xs">暂时无法购买</span>
                                </div>
                            )
                        ) : (
                            sellableInventory.length > 0 ? (
                            sellableInventory.map(([key, countVal]) => {
                                const count = countVal as number;
                                const item = ITEMS[key as ItemType];
                                const actualAmt = tradeAmount === 'MAX' ? count : Math.min(tradeAmount as number, count);
                                
                                // Use Dynamic Price Logic
                                const unitPrice = getMerchantBuyPrice(merchant, key);
                                const totalValue = unitPrice * actualAmt;
                                
                                // Check for bonus
                                const bonus = unitPrice > item.sellPrice;

                                return (
                                    <div key={key} className={`flex justify-between items-center p-2 border rounded hover:border-green-300 transition-all shadow-sm ${bonus ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'}`}>
                                        <div className="flex-1 min-w-0 mr-2">
                                            <div className="font-bold text-xs truncate flex items-center gap-1">
                                                {item.name}
                                                {bonus && <TrendingUp size={12} className="text-green-600"/>}
                                            </div>
                                            <div className="text-[10px] text-gray-500">库存: {count}</div>
                                        </div>
                                        <button 
                                            onClick={() => onSellItem(key as ItemType, actualAmt)}
                                            className={`px-2 py-1 text-white text-xs rounded flex flex-col items-center min-w-[70px] transition-colors ${bonus ? 'bg-green-600 hover:bg-green-700 shadow-md' : 'bg-gray-50 hover:bg-gray-600'}`}
                                        >
                                            <span>卖出 {actualAmt}</span>
                                            <span className="text-[9px] opacity-90 font-mono">+${totalValue}</span>
                                        </button>
                                    </div>
                                );
                            })
                            ) : <div className="text-center text-xs text-gray-400 py-10">无物品可卖</div>
                        )}
                     </div>
                 </CollapsibleSection>

                 {/* Infrastructure */}
                 {cell && isOwner && (
                     <CollapsibleSection title="基础设施" icon={Truck}>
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
