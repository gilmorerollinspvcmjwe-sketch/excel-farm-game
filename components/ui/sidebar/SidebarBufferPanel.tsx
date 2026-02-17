
import React from 'react';
import { CellData } from '../../../types';
import { AlertCircle } from 'lucide-react';
import { DynamicIcon } from '../../Icons';
import { ITEMS } from '../../../data/items';

export const SidebarBufferPanel: React.FC<{ cell: CellData }> = ({ cell }) => {
    const slots = cell.outputSlots || [];
    const maxSlots = 10;
    const isFull = slots.length >= maxSlots;

    return (
        <div className="p-3 bg-white">
            <div className="flex justify-between items-center mb-2">
                <span className="text-[10px] text-gray-500 font-bold uppercase">缓存容量 ({slots.length}/{maxSlots})</span>
                {isFull && <span className="text-[10px] text-red-500 font-bold flex items-center gap-1 animate-pulse"><AlertCircle size={10}/> 已满-暂停生产</span>}
            </div>
            
            <div className="grid grid-cols-5 gap-2">
                {Array.from({ length: maxSlots }).map((_, i) => {
                    const slot = slots[i];
                    return (
                        <div key={i} className={`aspect-square rounded border flex flex-col items-center justify-center relative ${slot ? 'bg-white border-slate-300 shadow-sm' : 'bg-slate-50 border-slate-100'}`} title={slot ? `${ITEMS[slot.item]?.name} x${slot.count}` : '空闲槽位'}>
                            {slot ? (
                                <>
                                    <DynamicIcon name={ITEMS[slot.item]?.iconName || 'Box'} size={16} className="text-slate-700"/>
                                    <span className="absolute bottom-0.5 right-0.5 text-[8px] font-bold bg-slate-100 px-1 rounded text-slate-600 leading-none shadow-sm border border-slate-200">{slot.count}</span>
                                </>
                            ) : (
                                <div className="w-1.5 h-1.5 rounded-full bg-slate-200"></div>
                            )}
                        </div>
                    );
                })}
            </div>
            
            <div className="text-[9px] text-gray-400 mt-2 text-center border-t border-slate-100 pt-1">
                {slots.length > 0 ? "点击顶部 [收获] 按钮即可提取" : "等待生产..."}
            </div>
        </div>
    );
};
