
import React, { useState } from 'react';
import { DUNGEONS } from '../../data/dungeons';
import { MapPin, Skull, Gem, Coins, Zap } from 'lucide-react';

interface MapSelectionProps {
    onSelectDungeon: (id: string) => void;
}

export const MapSelection: React.FC<MapSelectionProps> = ({ onSelectDungeon }) => {
    const [hoveredId, setHoveredId] = useState<string | null>(null);

    // Mock positions for visual variety
    const positions: Record<string, { top: string, left: string, color: string }> = {
        'DUNGEON_OLD_SERVER': { top: '30%', left: '20%', color: 'text-blue-800' },
        // Add more positions as dungeons are added
    };

    return (
        <div className="relative w-full h-full bg-[#e6dfcc] overflow-hidden rounded-lg border-4 border-[#8d6e63] shadow-inner select-none">
            {/* Map Texture */}
            <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/old-map.png')] mix-blend-multiply pointer-events-none"></div>
            
            {/* Decorative Grid Lines */}
            <div className="absolute inset-0 opacity-10 pointer-events-none" 
                style={{backgroundImage: 'linear-gradient(#5d4037 1px, transparent 1px), linear-gradient(90deg, #5d4037 1px, transparent 1px)', backgroundSize: '100px 100px'}}>
            </div>

            <div className="absolute top-6 left-6 z-10">
                <h2 className="text-3xl font-calligraphy text-[#3e2723] tracking-widest drop-shadow-md">探险地图</h2>
                <p className="text-sm font-handwriting text-[#5d4037]">选择一个目的地...</p>
            </div>

            {Object.values(DUNGEONS).map((dungeon, idx) => {
                const pos = positions[dungeon.id] || { top: `${40 + (idx * 15)}%`, left: `${30 + (idx * 20)}%`, color: 'text-red-800' };
                const isHovered = hoveredId === dungeon.id;

                return (
                    <div 
                        key={dungeon.id}
                        className="absolute group"
                        style={{ top: pos.top, left: pos.left }}
                        onMouseEnter={() => setHoveredId(dungeon.id)}
                        onMouseLeave={() => setHoveredId(null)}
                    >
                        {/* Pin */}
                        <button 
                            onClick={() => onSelectDungeon(dungeon.id)}
                            className={`transform transition-all duration-300 ${isHovered ? 'scale-125 -translate-y-2' : 'hover:scale-110'}`}
                        >
                            <MapPin size={48} className={`${pos.color} drop-shadow-lg fill-white/80`} />
                            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-2 bg-black/30 rounded-[100%] blur-[2px] group-hover:w-6 group-hover:blur-[4px] transition-all"></div>
                        </button>

                        {/* Sticky Note Detail */}
                        {isHovered && (
                            <div className="absolute left-12 top-0 w-56 bg-[#fff9c4] p-4 rounded shadow-xl rotate-1 animate-in fade-in zoom-in-95 border border-[#fbc02d] z-20">
                                {/* Pin visual */}
                                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-red-500 shadow-sm border border-red-700"></div>
                                
                                <h3 className="font-bold text-lg text-gray-800 border-b border-yellow-300 pb-1 mb-2 font-serif-sc">{dungeon.name}</h3>
                                <p className="text-xs text-gray-700 mb-3 leading-relaxed font-handwriting text-sm">{dungeon.description}</p>
                                
                                <div className="space-y-1 text-xs">
                                    <div className="flex items-center justify-between text-gray-600">
                                        <span className="flex items-center gap-1"><Skull size={12}/> 危险等级</span>
                                        <span className="font-bold">Lv.{dungeon.recommendedLevel}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-gray-600">
                                        <span className="flex items-center gap-1"><Coins size={12}/> 路费</span>
                                        <span className="font-bold text-red-600">-{dungeon.cost.gold}G</span>
                                    </div>
                                    <div className="flex items-center justify-between text-gray-600">
                                        <span className="flex items-center gap-1"><Zap size={12}/> 体力</span>
                                        <span className="font-bold text-green-600">-{dungeon.cost.stamina}</span>
                                    </div>
                                </div>

                                <div className="mt-3 pt-2 border-t border-yellow-300 flex justify-center">
                                    <span className="text-[10px] text-yellow-700 font-bold uppercase tracking-wider flex items-center gap-1">
                                        <Gem size={10}/> 潜在发现
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};
