
import React, { useMemo } from 'react';
import { CellData, CellType, VisibilityState, TerrainType, BiomeType, DisasterType, MapOverlay, EffectEvent, HazardType } from '../../types';
import { BUILDINGS, ITEMS } from '../../data/gameData';
import { Flag, Mountain, Trees, Waves, PackageCheck, Utensils, Zap, Flame, Hammer, User, AlertTriangle, Snowflake, Sun } from 'lucide-react';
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
  activeEffects?: EffectEvent[]; 
}

const getLabelCN = (key: string): string => {
  if (BUILDINGS[key]) return BUILDINGS[key].name;
  if (ITEMS[key]) return ITEMS[key].name;
  if (key === CellType.EMPTY) return '';
  if (key === CellType.CONSTRUCTION) return '施工中';
  return key;
};

export const Cell: React.FC<CellProps> = ({ cell, isSelected, onClick, canInteract = true, minimal = false, zoneColor, overlayMode = MapOverlay.NONE, playerId, activeEffects = [] }) => {
  
  const isMerged = !!cell.mergeData;
  const isMaster = cell.mergeData?.isMaster;
  
  const animDelay = minimal ? 0 : ((cell.x * 3 + cell.y * 7) % 20) * 0.2; 
  const delayStyle = { animationDelay: `-${animDelay}s` };

  // Unpack merge dimensions for stable dependencies
  const mergeW = cell.mergeData?.width || 1;
  const mergeH = cell.mergeData?.height || 1;

  // Advanced Visual Randomization
  const visualRandom = useMemo(() => {
      const seed = cell.x * 13 + cell.y * 7; 
      const count = (seed % 3) + 1; 
      const flipMain = (seed % 2) === 0; 
      
      // Herd Generation for Merged Cells
      let herd: {x: number, y: number, flip: boolean, delay: number, widthPct: number, zIndex: number}[] = [];
      
      if (isMerged && isMaster && cell.item) {
          const w = mergeW;
          const h = mergeH;
          const area = w * h;

          // STEP 1: Density Control
          let targetCount = Math.floor(area * 1.5);
          if (targetCount % 2 !== 0) targetCount++;
          if (targetCount < 2) targetCount = 2;

          // STEP 2: Virtual Grid Slicing
          const ratio = w / h;
          let cols = Math.round(Math.sqrt(targetCount * ratio));
          if (cols < 1) cols = 1;
          const rows = Math.ceil(targetCount / cols);

          // STEP 3: Slot Dimensions (Updated for looser spread)
          const paddingX = 3; 
          const usableW = 100 - (paddingX * 2);
          const slotW = usableW / cols;
          
          const verticalSpan = 45; 
          const slotH = verticalSpan / rows;

          let processedCount = 0;
          
          for (let r = 0; r < rows; r++) {
              const remaining = targetCount - processedCount;
              const itemsInRow = Math.min(cols, remaining);
              
              // Row Centering Logic
              const emptySlots = cols - itemsInRow;
              const rowOffsetX = (emptySlots * slotW) / 2;

              for (let c = 0; c < itemsInRow; c++) {
                  const i = processedCount + c;
                  
                  const s = seed + (i * 999);
                  const rX = ((Math.sin(s) * 10000) % 1 + 1) % 1; 
                  const rY = ((Math.cos(s) * 10000) % 1 + 1) % 1;
                  const rFlip = ((Math.sin(s * 55) * 10000) % 1 + 1) % 1;

                  // --- Y Position (Depth) ---
                  const rowFromBottom = (rows - 1) - r; 
                  const bandBottom = (rowFromBottom * slotH) + 2; 
                  
                  // Use fuller range of slot height
                  const randomYInSlot = (0.1 + (rY * 0.8)) * slotH;
                  const finalY = bandBottom + randomYInSlot;

                  // --- Scale (Perspective) ---
                  const depthScale = rows > 1 ? (0.75 + (r / (rows - 1)) * 0.25) : 1.0; 
                  const randomScale = 0.9 + (rX * 0.2);
                  const finalScale = depthScale * randomScale;

                  // --- Width ---
                  const finalWidthPct = slotW * 0.9 * finalScale;

                  // --- X Position (Horizontal) ---
                  const slotStartX = paddingX + rowOffsetX + (c * slotW);
                  
                  // Use full random width of slot
                  const randomXInSlot = rX * slotW;
                  const finalX = slotStartX + randomXInSlot - (finalWidthPct / 2);

                  herd.push({
                      x: finalX,
                      y: finalY,
                      widthPct: finalWidthPct,
                      flip: rFlip > 0.5,
                      delay: rX * 2, // Random delay 0-2s
                      zIndex: r * 100 + c
                  });
              }
              processedCount += itemsInRow;
          }
      }

      return { count, flipMain, herd };
  }, [cell.x, cell.y, mergeW, mergeH, isMerged, isMaster, cell.item]);

  const getCellBg = () => {
    if (minimal) {
        if (cell.terrain === TerrainType.WATER) return 'bg-blue-400';
        if (cell.terrain === TerrainType.MOUNTAIN) return 'bg-gray-500';
        if (cell.terrain === TerrainType.DESERT) return 'bg-orange-300';
        if (cell.terrain === TerrainType.SNOW) return 'bg-white';
        return 'bg-green-400';
    }

    if (cell.visibility === VisibilityState.HIDDEN) return `bg-slate-200`; 
    
    if (playerId && cell.ownerId !== playerId && cell.type === CellType.EMPTY) {
        return "bg-gray-200"; 
    }

    if (cell.type === CellType.CONSTRUCTION) {
        return "bg-[repeating-linear-gradient(45deg,#fcd34d,#fcd34d_10px,#fbbf24_10px,#fbbf24_20px)]"; 
    }

    if (cell.terrain === TerrainType.WATER) return `bg-cyan-100`; 
    if (cell.terrain === TerrainType.MOUNTAIN) return `bg-stone-200`; 
    if (cell.terrain === TerrainType.DESERT) return `bg-orange-100`;
    if (cell.terrain === TerrainType.SNOW) return `bg-slate-100`;

    let base = "bg-white"; 
    if (cell.biome === BiomeType.DESERT) base = "bg-yellow-100";
    else if (cell.biome === BiomeType.FOREST) base = "bg-green-50";
    else if (cell.biome === BiomeType.GRASSLAND) base = "bg-emerald-50/30";
    else if (cell.biome === BiomeType.SNOW) base = "bg-blue-50";

    return base;
  };

  const getCellBorder = () => {
     if (minimal) return "";
     return "border-r border-b border-gray-300"; 
  }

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
    if (isMerged && !isMaster) return null;

    if (cell.type === CellType.CONSTRUCTION && cell.constructionData) {
        const { currentProgress, totalDuration } = cell.constructionData;
        const pct = Math.min(100, Math.floor((currentProgress / totalDuration) * 100));
        return (
            <div className="flex flex-col items-center justify-center w-full h-full p-1 relative z-10 bg-white/80 m-1 rounded shadow-sm">
                <div className="text-[10px] font-bold text-amber-700 flex items-center gap-1">
                    <Hammer size={10} className={cell.workerId ? "animate-hammer" : ""} /> 施工
                </div>
                <div className="w-full h-1.5 bg-gray-200 rounded-full mt-1 overflow-hidden">
                    <div className="h-full bg-amber-500" style={{width: `${pct}%`}}></div>
                </div>
            </div>
        );
    }

    // EMPTY CELLS + HAZARDS
    if (cell.type === CellType.EMPTY) {
      if (cell.isDiscoveryRevealed) {
        return <div className="flex justify-center items-center h-full opacity-60 text-[10px] animate-pulse">?</div>;
      }
      
      if (cell.hazardType && cell.hazardType !== HazardType.NONE) {
          let icon = null;
          let color = "";
          if (cell.hazardType === HazardType.THORNS) { icon = <AlertTriangle size={20}/>; color = "text-purple-800"; }
          if (cell.hazardType === HazardType.BOULDER) { icon = <Mountain size={20}/>; color = "text-gray-600"; }
          if (cell.hazardType === HazardType.QUICKSAND) { icon = <Waves size={20}/>; color = "text-orange-400"; }
          if (cell.hazardType === HazardType.FROST) { icon = <Snowflake size={20}/>; color = "text-blue-400"; }
          
          return (
              <div className={`flex items-center justify-center h-full ${color} animate-pulse`} title={cell.hazardType}>
                  {icon}
              </div>
          );
      }

      if (cell.terrain === TerrainType.MOUNTAIN) return <div className="flex items-center justify-center h-full opacity-20"><Mountain size={24} className="text-stone-600"/></div>;
      if (cell.terrain === TerrainType.DESERT) return <div className="flex items-center justify-center h-full opacity-20"><Sun size={24} className="text-orange-500"/></div>;
      if (cell.terrain === TerrainType.SNOW) return <div className="flex items-center justify-center h-full opacity-20"><Snowflake size={24} className="text-blue-300"/></div>;
      
      if (cell.terrain === TerrainType.WATER) return (
          <div className="flex items-center justify-center h-full opacity-20 animate-float" style={delayStyle}>
              <Waves size={24} className="text-cyan-600"/>
          </div>
      );
      
      if (cell.biome === BiomeType.FOREST) return (
          <div className="flex items-center justify-center h-full opacity-15 animate-sway" style={delayStyle}>
              <Trees size={24} className="text-green-800"/>
          </div>
      );
      
      if (cell.disasterType === DisasterType.FIRE) {
          return <div className="absolute inset-0 flex items-center justify-center bg-red-500/10"><Flame size={24} className="text-red-500 animate-bounce" /></div>;
      }
      return null;
    }

    // BUILDINGS & ITEMS
    let label = getLabelCN(cell.type);
    const itemDef = cell.item ? ITEMS[cell.item] : null;

    if (cell.type === CellType.FARM || cell.type === CellType.BARN) {
      if (cell.item) {
          label = getLabelCN(cell.item);
      } else {
          label = cell.type === CellType.FARM ? '空闲' : '空棚';
      }
    }

    if (cell.type === CellType.FISHING_HUT) {
        if (cell.fishingData) {
            if (cell.fishingData.caughtItem) { label = "有鱼!"; } 
            else if (cell.fishingData.isFishing) { label = "捕鱼中"; } 
            else { label = "需诱饵"; }
        }
    }

    const isReady = cell.readyToHarvest || cell.productReady;
    const isAnimal = cell.item && ITEMS[cell.item].isAnimal;
    const isHungry = isAnimal && !cell.fedToday;
    
    let mainIconClass = "";
    if (isReady) mainIconClass = "animate-breathe";
    else if (cell.type === CellType.FARM && cell.item && !isAnimal) mainIconClass = "animate-sway";
    else if (isAnimal && (cell.happiness || 0) > 50) mainIconClass = "animate-sway";

    // Progress Calculation
    let showProgress = false;
    let progressPct = 0;
    let progressColor = "bg-green-500";

    if (!isReady && cell.type !== CellType.CONSTRUCTION) {
        if (cell.item && cell.growth > 0) {
            showProgress = true;
            progressPct = cell.growth;
            if (isAnimal) progressColor = "bg-orange-500";
        }
        else if (cell.processingData && cell.processingData.isWorking) {
            showProgress = true;
            progressPct = (cell.processingData.currentProgress / cell.processingData.maxProgress) * 100;
            progressColor = "bg-blue-500";
        }
    }

    const sortedEffects = [...activeEffects].sort((a, b) => a.createdAt - b.createdAt);

    return (
      <div 
        className={`flex flex-col items-center justify-center w-full h-full p-1 relative transition-all duration-300`}
        style={isMerged && isMaster ? { 
            width: `${cell.mergeData!.width * 100}%`, 
            height: `${cell.mergeData!.height * 100}%`,
            zIndex: 30, position: 'absolute', top: 0, left: 0,
            background: 'inherit', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
            borderRadius: '0.2rem', border: '2px solid rgba(0,0,0,0.1)',
            backgroundColor: (zoneColor && overlayMode === MapOverlay.ZONES) ? `${zoneColor}20` : '#fff' 
        } : {}}
      >
        <div className={`flex flex-col items-center z-10 relative w-full h-full justify-end ${mainIconClass}`} style={delayStyle}>
            {itemDef?.imageUrl ? (
                // Image Container
                <div className="relative w-full h-full flex items-end justify-center pointer-events-none">
                    {/* Animal Group Logic */}
                    {isAnimal ? (
                        isMerged ? (
                            // MERGED HERD RENDER with VIRTUAL GRID and INDEPENDENT SWAY
                            <>
                                {visualRandom.herd.map((anim, idx) => (
                                    <div 
                                        key={idx}
                                        className="absolute flex items-end justify-center pointer-events-none transition-all duration-500"
                                        style={{
                                            left: `${anim.x}%`,
                                            bottom: `${anim.y}%`,
                                            width: `${anim.widthPct}%`,
                                            zIndex: 10 + anim.zIndex,
                                            transformOrigin: 'bottom center',
                                            // Apply SWAY animation here to the container
                                            animation: (cell.happiness || 0) > 50 ? `sway 4s ease-in-out infinite -${anim.delay}s` : 'none'
                                        }}
                                    >
                                        <img 
                                            src={itemDef.imageUrl} 
                                            alt={label}
                                            className="w-full h-auto object-contain object-bottom select-none filter drop-shadow-sm"
                                            style={{ 
                                                imageRendering: 'pixelated',
                                                // Apply FLIP here to the image (separated from animation)
                                                transform: anim.flip ? `scaleX(-1)` : `none`
                                            }} 
                                        />
                                    </div>
                                ))}
                            </>
                        ) : (
                            // STANDARD 1x1 RENDER
                            <>
                                <img 
                                    src={itemDef.imageUrl} 
                                    alt={label}
                                    className={`absolute bottom-0 w-[100%] h-[150%] object-contain object-bottom select-none filter drop-shadow-sm transition-transform duration-500 pointer-events-none`}
                                    style={{ 
                                        imageRendering: 'pixelated',
                                        zIndex: 10,
                                        transform: visualRandom.flipMain ? 'scaleX(-1)' : 'none' 
                                    }} 
                                />
                                {visualRandom.count >= 2 && (
                                    <img 
                                        src={itemDef.imageUrl} 
                                        className="absolute bottom-2 -right-[10%] w-[50%] h-[75%] object-contain object-bottom select-none filter drop-shadow-sm opacity-90 pointer-events-none"
                                        style={{ imageRendering: 'pixelated', zIndex: 9 }} 
                                    />
                                )}
                                {visualRandom.count >= 3 && (
                                    <img 
                                        src={itemDef.imageUrl} 
                                        className="absolute bottom-0 -left-[10%] w-[40%] h-[60%] object-contain object-bottom select-none filter drop-shadow-sm opacity-95 pointer-events-none"
                                        style={{ 
                                            imageRendering: 'pixelated', 
                                            zIndex: 11,
                                            transform: 'scaleX(-1)' 
                                        }} 
                                    />
                                )}
                            </>
                        )
                    ) : (
                        // Standard Image for non-animal
                        <img 
                            src={itemDef.imageUrl} 
                            alt={label}
                            className="absolute bottom-0 w-[100%] h-[150%] object-contain object-bottom select-none filter drop-shadow-sm pointer-events-none"
                            style={{ imageRendering: 'pixelated' }} 
                        />
                    )}
                    
                    <span 
                        className={`absolute ${showProgress ? 'bottom-2' : 'bottom-1'} text-[10px] font-bold text-slate-700 z-20 whitespace-nowrap pointer-events-none transition-all`}
                    >
                        {label}
                    </span>
                </div>
            ) : (
                // Fallback Text Label
                <span className={`text-[12px] font-bold text-slate-700 truncate ${isReady ? 'text-green-700' : ''} mb-4 pointer-events-none`}>
                    {label}
                </span>
            )}
            {(cell.fertilizerTurns || 0) > 0 && <Zap size={10} className="text-purple-600 fill-purple-600 absolute top-0 right-0 z-30 pointer-events-none" />}
        </div>
        
        {/* Production Progress Bar */}
        {showProgress && (
            <div className="absolute bottom-1 w-[80%] h-1 bg-black/10 rounded-full overflow-hidden z-40 pointer-events-none backdrop-blur-sm shadow-sm ring-1 ring-white/30">
                <div className={`h-full ${progressColor} transition-all duration-500`} style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}></div>
            </div>
        )}
        
        {cell.workerId && (
            <div className="absolute top-1 left-1 z-30 bg-blue-100 rounded-full p-0.5 border border-blue-200 shadow-sm animate-work pointer-events-none" style={delayStyle}>
                <User size={8} className="text-blue-600" />
            </div>
        )}

        {/* Indicators */}
        <div className="absolute top-1 right-1 flex flex-col items-end space-y-0.5 z-30 pointer-events-none">
            {cell.readyToHarvest && !isAnimal && <div className="p-0.5 bg-green-100 rounded-full"><PackageCheck size={12} className="text-green-600" /></div>}
            {(cell.productReady || (cell.fishingData?.caughtItem)) && <PackageCheck size={12} className="text-purple-600 animate-bounce" />}
            {isHungry && <Utensils size={12} className="text-red-500 animate-pulse" />}
            {cell.type === CellType.CAMP && <Flag size={12} className="text-blue-600 fill-blue-600" />}
        </div>

        {/* Disaster Overlays */}
        {cell.disasterType === DisasterType.FIRE && <div className="absolute inset-0 flex items-center justify-center bg-red-500/30 z-20 pointer-events-none"><Flame size={24} className="text-red-600 animate-bounce" /></div>}
        
        {sortedEffects.map((eff, index) => (
            <FloatingBubble key={eff.id} effect={eff} index={index} />
        ))}
      </div>
    );
  };

  return (
    <div 
        className={`relative ${getCellBg()} ${getCellBorder()} ${isSelected ? 'ring-2 ring-blue-500 z-40' : ''} transition-colors`}
        style={{ width: '100%', height: '100%' }}
        onClick={onClick}
    >
        {renderZoneOverlay()}
        {renderOverlay()}
        {renderContent()}
    </div>
  );
};
