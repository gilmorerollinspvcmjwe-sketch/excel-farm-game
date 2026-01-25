
import React from 'react';
import { Expedition, ExpeditionStatus } from '../../types';
import { ITEMS } from '../../data/items';
import { DynamicIcon } from '../Icons';
import { Trophy, AlertTriangle, CheckCircle, Package } from 'lucide-react';

interface ResultModalProps {
    expedition: Expedition;
    onClaim: () => void;
}

export const ResultModal: React.FC<ResultModalProps> = ({ expedition, onClaim }) => {
    const isSuccess = expedition.status === ExpeditionStatus.COMPLETED;

    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white w-[400px] rounded-xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 border-4 border-white">
                {/* Header */}
                <div className={`p-6 text-white text-center ${isSuccess ? 'bg-[#2e7d32]' : 'bg-[#c62828]'}`}>
                    <div className="mb-2 flex justify-center">
                        {isSuccess ? <Trophy size={48} className="text-yellow-300 drop-shadow-md"/> : <AlertTriangle size={48} className="text-white/80"/>}
                    </div>
                    <h2 className="text-2xl font-black tracking-widest uppercase">{isSuccess ? '任务完成' : '行动失败'}</h2>
                    <p className="text-white/80 text-sm mt-1">{isSuccess ? '队伍凯旋归来！' : '全员撤退...'}</p>
                </div>

                {/* Loot Body */}
                <div className="p-6 bg-[#fdfbf7] flex-1">
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-2 justify-center">
                        <Package size={14}/> 战利品清单
                    </div>
                    
                    {expedition.lootBag.length > 0 ? (
                        <div className="grid grid-cols-4 gap-3">
                            {expedition.lootBag.map((loot, idx) => {
                                const item = ITEMS[loot.itemId];
                                return (
                                    <div key={idx} className="flex flex-col items-center p-2 bg-white border border-gray-200 rounded shadow-sm relative">
                                        <div className="text-gray-600 mb-1"><DynamicIcon name={item?.iconName} size={20}/></div>
                                        <span className="text-[10px] text-gray-500 font-bold truncate w-full text-center">{item?.name || loot.itemId}</span>
                                        <span className="absolute -top-2 -right-2 bg-amber-500 text-white text-[9px] px-1.5 rounded-full shadow-sm font-mono">x{loot.count}</span>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="text-center text-gray-400 italic text-sm py-4">本次行动没有获得任何物品。</div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 bg-gray-50 border-t border-gray-200">
                    <button 
                        onClick={onClaim}
                        className={`w-full py-3 rounded-lg font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-transform active:scale-95 text-white
                            ${isSuccess ? 'bg-[#2e7d32] hover:bg-[#1b5e20]' : 'bg-gray-600 hover:bg-gray-700'}
                        `}
                    >
                        <CheckCircle size={16}/>
                        {isSuccess ? '收入仓库并解散队伍' : '确认并召回伤员'}
                    </button>
                </div>
            </div>
        </div>
    );
};
