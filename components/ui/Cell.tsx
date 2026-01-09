
import React from 'react';
import { CellData, CellType, VisibilityState, TerrainType, BiomeType, DiscoveryType, DisasterType, MapOverlay, EffectEvent } from '../../types';
import { BUILDINGS, ITEMS } from '../../data/gameData';
import { Flag, Mountain, Trees, Waves, Sparkles, PackageCheck, Utensils, Zap, Flame, Bug, Lock, Hammer, User, Anchor, Clock } from 'lucide-react';
import { FloatingBubble } from './FloatingBubble';

interface CellProps {
  cell: CellData;
  isSelected: boolean;
  onClick: () => void;
  canInteract?: boolean;
  minimal?: boolean; 
  zoneColor?: string;
  overlayMode?: MapOverlay;
  playerId?: string;
  activeEffects?: EffectEvent[]; // New prop
}

const getLabelCN = (key: string): string => {
  if (BUILDINGS[key]) return BUILDINGS[key].name;
  if (ITEMS[key]) return ITEMS[key].name;
  if (key === CellType.EMPTY) return '';
  if (key === CellType.CONSTRUCTION) return '施工中';
  return key;
};

export const Cell: React.FC<CellProps> = ({ cell, isSelected, onClick, canInteract = true, minimal = false, zoneColor, overlayMode = MapOverlay.NONE, playerId, activeEffects = [] }) => {
  
  // MERGE LOGIC
  const isMerged = !!cell.mergeData;
  const isMaster = cell.mergeData?.isMaster;
  
  // Base Styling
  const getCellBg = () => {
    if (cell.visibility === VisibilityState.HIDDEN && !minimal) return `bg-slate-200`; 
    
    // LOCKED STATE (Unowned)
    if (playerId && cell.ownerId !== playerId && cell.type === CellType.EMPTY && !minimal) {
        return "bg-gray-200"; // Locked Land Color
    }

    if (cell.type === CellType.CONSTRUCTION) {
        return "bg-[repeating-linear-gradient(45deg,#fcd34d,#fcd34d_10px,#fbbf24_10px,#fbbf24_20px)]"; // Warning stripes
    }

    if (cell.terrain === TerrainType.WATER) return `bg-cyan-100`; 
    if (cell.terrain === TerrainType.MOUNTAIN) return `bg-stone-200`; 

    let base = "bg-white"; 
    if (cell.biome === BiomeType.DESERT) base = "bg-yellow-50";
    else if (cell.biome === BiomeType.FOREST) base = "bg-green-50";
    else if (cell.biome === BiomeType.GRASSLAND) base = "bg-emerald-50/30";

    return base;
  };

  const getCellBorder = () => {
     if (minimal) return "";
     return "border-r border-b border-gray-300"; // Excel grid lines
  }

  // Overlay Logic
  const renderOverlay = () => {
      if (overlayMode === MapOverlay.FERTILITY) {
          const opacity = cell.fertility * 0.5;
          return <div className="absolute inset-0 z-20 pointer-events-none bg-green-500" style={{opacity}} />;
      }
      if (overlayMode === MapOverlay.RICHNESS) {
          const opacity = (cell.resourceValue / 200) * 0.5;
          return <div className="absolute inset-0 z-20 pointer-events-none bg-amber-500" style={{opacity}} />;
      }
      if (overlayMode === MapOverlay.OWNERSHIP && cell.ownerId === playerId) {
          return <div className="absolute inset-0 z-20 pointer-events-none border-2 border-blue-500/50 bg-blue-500/10" />;
      }
      return null;
  };

  // Zone Overlay - Only show if mode is ZONES
  const renderZoneOverlay = () => {
      if (!zoneColor || minimal) return null;
      if (overlayMode === MapOverlay.ZONES) {
           return <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" style={{backgroundColor: zoneColor}} />;
      }
      return null;
  };

  const renderContent = () => {
    if (minimal) return null;
    if (cell.visibility === VisibilityState.HIDDEN) return null;

    // MERGED DISPLAY: Only render content on Master
    if (isMerged && !isMaster) return null;

    // CONSTRUCTION SITE
    if (cell.type === CellType.CONSTRUCTION && cell.constructionData) {
        const { currentProgress, totalDuration, targetBuildingType } = cell.constructionData;
        const pct = Math.min(100, Math.floor((currentProgress / totalDuration) * 100));
        const targetName = BUILDINGS[targetBuildingType]?.name || "建筑";
        
        return (
            <div className="flex flex-col items-center justify-center w-full h-full p-1 relative z-10 bg-white/80 m-1 rounded shadow-sm">
                <div className="text-[10px] font-bold text-amber-700 flex items-center gap-1">
                    <Hammer size={10} /> 施工中
                </div>
                <div className="text-[9px] text-gray-500">{targetName}</div>
                
                <div className="w-full h-1.5 bg-gray-200 rounded-full mt-1 overflow-hidden">
                    <div className="h-full bg-amber-500" style={{width: `${pct}%`}}></div>
                </div>
                
                {cell.workerId && <div className="text-[8px] text-blue-600 mt-0.5">工人已就位</div>}
                {!cell.workerId && <div className="text-[8px] text-red-500 mt-0.5 animate-pulse">需分配工人</div>}
            </div>
        );
    }

    // EMPTY CELLS WITH FEATURES
    if (cell.type === CellType.EMPTY) {
      if (cell.isDiscoveryRevealed) {
        return <div className="flex justify-center items-center h-full opacity-60 text-[10px] animate-pulse">?</div>;
      }
      if (cell.terrain === TerrainType.MOUNTAIN) return <div className="flex items-center justify-center h-full opacity-20"><Mountain size={24} className="text-stone-600"/></div>;
      if (cell.terrain === TerrainType.WATER) return <div className="flex items-center justify-center h-full opacity-20"><Waves size={24} className="text-cyan-600"/></div>;
      if (cell.biome === BiomeType.FOREST) return <div className="flex items-center justify-center h-full opacity-15"><Trees size={24} className="text-green-800"/></div>;
      
      if (cell.disasterType === DisasterType.FIRE) {
          return <div className="absolute inset-0 flex items-center justify-center bg-red-500/10"><Flame size={24} className="text-red-500 animate-bounce" /></div>;
      }
      return "";
    }

    // BUILDINGS & ITEMS
    let label = getLabelCN(cell.type);
    let subLabel = "";
    
    // --- FARM / BARN DISPLAY ---
    if (cell.type === CellType.FARM || cell.type === CellType.BARN) {
      if (cell.item) {
          label = getLabelCN(cell.item);
          // Show Stage for detailed view if possible, else %
          if (ITEMS[cell.item].maxStages) {
              const maxS = ITEMS[cell.item].maxStages || 1;
              const curS = cell.currentStage || 0;
              if (curS >= maxS) subLabel = "成熟";
              else subLabel = `${Math.floor(cell.growth)}% (S${curS})`;
          } else {
              subLabel = `${Math.floor(cell.growth)}%`;
          }
      } else {
          label = cell.type === CellType.FARM ? '空闲' : '空棚';
          subLabel = "";
      }
    }

    // --- FISHING HUT DISPLAY ---
    if (cell.type === CellType.FISHING_HUT) {
        if (cell.fishingData) {
            if (cell.fishingData.caughtItem) {
                label = "有鱼上钩!";
                subLabel = "等待收获";
            } else if (cell.fishingData.isFishing) {
                label = "捕鱼中";
                subLabel = `${Math.ceil(cell.fishingData.catchTimer)}天`;
            } else {
                label = "空闲";
                subLabel = "需诱饵";
            }
        }
    }

    const isReady = cell.readyToHarvest || cell.productReady;
    const isAnimal = cell.item && ITEMS[cell.item].isAnimal;
    const isHungry = isAnimal && !cell.fedToday;
    const hasFertilizer = (cell.fertilizerTurns || 0) > 0;
    const hasManure = (cell.manureCount || 0) > 0;

    // Sort active effects to ensure consistent order for animation delay
    const sortedEffects = [...activeEffects].sort((a, b) => a.createdAt - b.createdAt);

    return (
      <div 
        className={`flex flex-col items-center justify-center w-full h-full p-1 relative transition-all duration-300`}
        // Merged Master Logic: Explicit sizing & Inherit Zone
        style={isMerged && isMaster ? { 
            width: `calc(${cell.mergeData!.width * 6}rem)`, 
            height: `calc(${cell.mergeData!.height * 4}rem)`,
            zIndex: 30, // Higher than overlays
            position: 'absolute',
            top: 0,
            left: 0,
            background: 'inherit',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
            borderRadius: '0.2rem',
            border: '2px solid rgba(0,0,0,0.1)',
            backgroundColor: (zoneColor && overlayMode === MapOverlay.ZONES) ? `${zoneColor}20` : '#fff' 
        } : {}}
      >
        <div className="flex flex-col items-center z-10 relative w-full">
            <span className={`text-[12px] font-bold text-slate-700 truncate ${isReady ? 'text-green-700' : ''}`}>
                {label}
            </span>
            {hasFertilizer && <Zap size={10} className="text-purple-600 fill-purple-600 absolute top-0 right-0" />}
        </div>
        
        {subLabel && (
             <div className="w-full text-center">
                 <div className={`w-10 h-1 rounded-full mx-auto mt-1 overflow-hidden relative ${cell.type === CellType.FISHING_HUT ? 'bg-blue-200' : 'bg-gray-200'}`}>
                     <div 
                        className={`h-full ${cell.type === CellType.FISHING_HUT ? 'bg-blue-600' : 'bg-green-500'}`} 
                        style={{width: cell.type === CellType.FISHING_HUT && cell.fishingData?.isFishing ? '100%' : (cell.item ? `${cell.growth}%` : '0%')}}
                     ></div>
                 </div>
                 <div className="text-[7px] text-gray-400 mt-0.5 scale-90">{subLabel}</div>
             </div>
        )}

        {/* Worker Indicator */}
        {cell.workerId && (
            <div className="absolute top-1 left-1 z-10 bg-blue-100 rounded-full p-0.5 border border-blue-200 shadow-sm" title="工人已分配">
                <User size={8} className="text-blue-600" />
            </div>
        )}

        {/* Status Indicators */}
        <div className="absolute top-1 right-1 flex flex-col items-end space-y-0.5 z-10">
            {cell.readyToHarvest && !isAnimal && <div className="p-0.5 bg-green-100 rounded-full"><PackageCheck size={12} className="text-green-600" /></div>}
            {(cell.productReady || (cell.fishingData?.caughtItem)) && <PackageCheck size={12} className="text-purple-600 animate-bounce" />}
            {isHungry && <Utensils size={12} className="text-red-500 animate-pulse" />}
            {cell.type === CellType.CAMP && <Flag size={12} className="text-blue-600 fill-blue-600" />}
            {cell.type === CellType.FISHING_HUT && !cell.fishingData?.isFishing && !cell.fishingData?.caughtItem && <Anchor size={12} className="text-gray-400" />}
            {cell.type === CellType.FISHING_HUT && cell.fishingData?.isFishing && <Clock size={12} className="text-blue-400 animate-pulse" />}
        </div>

        {/* Manure Indicators */}
        {hasManure && (
            <div className="absolute bottom-1 left-1 flex gap-0.5 z-10">
                {Array.from({length: Math.min(3, cell.manureCount || 0)}).map((_, i) => (
                    <div key={i} className="w-1.5 h-1.5 bg-amber-800 rounded-full opacity-80" title="粪便 (需清理)"></div>
                ))}
            </div>
        )}

        {cell.landmarkDescription && <div className="absolute bottom-1 right-1 p-0.5 z-10"><Sparkles size={10} className="text-purple-400" /></div>}

        {/* Disaster Overlays */}
        {cell.disasterType === DisasterType.FIRE && (
            <div className="absolute inset-0 flex items-center justify-center bg-red-500/30 z-20 backdrop-blur-[1px]">
                <Flame size={24} className="text-red-600 animate-pulse" />
            </div>
        )}
        {cell.disasterType === DisasterType.PEST && (
            <div className="absolute inset-0 flex items-center justify-center bg-green-900/20 z-20">
                <Bug size={24} className="text-green-800" />
            </div>
        )}

        {/* Visual Effects (Bubbles) */}
        {sortedEffects.map((eff, index) => (
            <FloatingBubble key={eff.id} effect={eff} index={index} />
        ))}
      </div>
    );
  };

  return (
    <div 
        onClick={onClick}
        className={`w-full h-full relative box-border
            ${getCellBg()} 
            ${getCellBorder()}
            ${isSelected ? 'ring-2 ring-blue-600 z-50' : (canInteract ? 'hover:brightness-95' : '')}
            ${!canInteract ? 'cursor-default' : 'cursor-pointer'}
        `}
    >
        {renderZoneOverlay()}
        {renderOverlay()}
        {renderContent()}
    </div>
  );
};
