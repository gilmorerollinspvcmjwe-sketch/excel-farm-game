
import React, { useState, useEffect, useRef } from 'react';
import { CellData, GamePhase, VisibilityState, WeatherType, ZoneData, MapOverlay, EffectEvent } from '../../types';
import { Cell } from './Cell';
import { Layers, Sprout, Pickaxe, Map as MapIcon, Shield, ZoomIn, ZoomOut, Home } from 'lucide-react';

interface GridMapProps {
  grid: CellData[][];
  selectedCell?: { x: number; y: number } | null;
  selectedCells?: { x: number; y: number }[];
  gamePhase: GamePhase;
  onCellClick: (x: number, y: number, isMultiSelect: boolean) => void;
  onSpawnSelect: (x: number, y: number) => void;
  onBoxSelect?: (start: {x: number, y: number}, end: {x: number, y: number}) => void; 
  onJumpToCamp?: () => void; // New Prop
  weather?: WeatherType;
  zones?: ZoneData[];
  playerId?: string;
  activeEffects: EffectEvent[]; 
}

export const GridMap: React.FC<GridMapProps> = ({ 
    grid, selectedCell, selectedCells = [], gamePhase, onCellClick, onSpawnSelect, onBoxSelect, onJumpToCamp, weather, zones = [], playerId = "PLAYER_1", activeEffects = []
}) => {
  const [isCtrlPressed, setIsCtrlPressed] = useState(false);
  const [overlayMode, setOverlayMode] = useState<MapOverlay>(MapOverlay.NONE);
  const [zoomLevel, setZoomLevel] = useState(1.0); // 0.5 to 1.5
  
  // Drag Selection State
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{x: number, y: number} | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{x: number, y: number} | null>(null);

  // Cell Dimensions based on Zoom
  const baseW = 96; // w-24
  const baseH = 64; // h-16
  const cellW = baseW * zoomLevel;
  const cellH = baseH * zoomLevel;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.ctrlKey || e.metaKey) setIsCtrlPressed(true);
    };
    const handleKeyUp = (e: KeyboardEvent) => {
        setIsCtrlPressed(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
    }
  }, []);

  // Stop dragging if mouse leaves the grid area entirely
  useEffect(() => {
      const handleGlobalMouseUp = () => {
          if (isDragging) {
              setIsDragging(false);
              setDragStart(null);
              setDragCurrent(null);
          }
      };
      window.addEventListener('mouseup', handleGlobalMouseUp);
      return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, [isDragging]);

  const getWeatherOverlay = () => {
      switch(weather) {
          case WeatherType.RAIN: 
            return "bg-blue-900/10 pointer-events-none mix-blend-multiply"; 
          case WeatherType.DROUGHT:
            return "bg-orange-500/10 pointer-events-none mix-blend-multiply sepia-[.2]"; 
          case WeatherType.CLOUDY:
            return "bg-gray-800/5 pointer-events-none"; 
          case WeatherType.SNOW:
            return "bg-white/30 pointer-events-none mix-blend-screen contrast-125";
          default: 
            return "";
      }
  }

  // --- MOUSE HANDLERS ---

  const handleMouseDown = (x: number, y: number, e: React.MouseEvent) => {
      if (e.button !== 0) return; // Only left click
      setIsDragging(true);
      setDragStart({x, y});
      setDragCurrent({x, y});
  };

  const handleMouseEnter = (x: number, y: number) => {
      if (isDragging) {
          setDragCurrent({x, y});
      }
  };

  const handleMouseUp = (x: number, y: number, e: React.MouseEvent) => {
      if (e.button !== 0) return;
      
      // Check if it was a click or a drag
      if (dragStart && (dragStart.x !== x || dragStart.y !== y)) {
          // It was a drag
          if (onBoxSelect) {
              onBoxSelect(dragStart, {x, y});
          }
      } else {
          // It was a static click
          const canInteract = gamePhase === GamePhase.PLAYING || (gamePhase === GamePhase.SPAWN_SELECTION && grid[y][x].visibility === VisibilityState.VISIBLE);
          if (canInteract) {
              if (gamePhase === GamePhase.SPAWN_SELECTION) {
                  onSpawnSelect(x, y);
              } else {
                  onCellClick(x, y, isCtrlPressed);
              }
          }
      }
      
      setIsDragging(false);
      setDragStart(null);
      setDragCurrent(null);
  };

  // Helper to determine if a cell is visually inside the drag box
  const isInDragBox = (x: number, y: number) => {
      if (!isDragging || !dragStart || !dragCurrent) return false;
      const minX = Math.min(dragStart.x, dragCurrent.x);
      const maxX = Math.max(dragStart.x, dragCurrent.x);
      const minY = Math.min(dragStart.y, dragCurrent.y);
      const maxY = Math.max(dragStart.y, dragCurrent.y);
      return x >= minX && x <= maxX && y >= minY && y <= maxY;
  };

  const finalSelectedCells = selectedCells.length > 0 ? selectedCells : (selectedCell ? [selectedCell] : []);

  const handleZoomIn = () => setZoomLevel(prev => Math.min(1.5, prev + 0.1));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(0.5, prev - 0.1));

  return (
    <div className="flex-1 overflow-auto bg-[#e2e8f0] relative select-none shadow-inner cursor-cell" id="grid-container">
      
      {weather && <div className={`absolute inset-0 z-40 w-full h-full min-w-max min-h-max ${getWeatherOverlay()} pointer-events-none`}></div>}

      <div className="p-10 min-w-max min-h-max">
          <div className="relative shadow-xl rounded-sm overflow-visible border border-gray-400 bg-white" onMouseLeave={() => setIsDragging(false)}>
            {grid.map((row, r) => (
              <div key={r} className="flex" style={{ height: cellH }}>
                {row.map((cell, c) => {
                  const isSelected = finalSelectedCells.some(s => s.x === c && s.y === r);
                  const isDragSelected = isInDragBox(c, r);
                  
                  // Visual Merge: If either persisted selection OR current drag selection
                  const visuallySelected = isSelected || isDragSelected;

                  const canInteract = gamePhase === GamePhase.PLAYING || (gamePhase === GamePhase.SPAWN_SELECTION && cell.visibility === VisibilityState.VISIBLE);
                  
                  const cellZone = cell.zoneId ? zones.find(z => z.id === cell.zoneId) : null;
                  const effects = activeEffects.filter(e => e.cellId === cell.id);

                  return (
                    <div 
                        key={cell.id}
                        id={`cell-${cell.id}`} // Added ID for scrolling
                        className="flex-shrink-0 relative transition-all duration-200"
                        style={{ width: cellW, height: cellH }}
                        onMouseDown={(e) => handleMouseDown(c, r, e)}
                        onMouseEnter={() => handleMouseEnter(c, r)}
                        onMouseUp={(e) => handleMouseUp(c, r, e)}
                    >
                      <Cell 
                        cell={cell} 
                        isSelected={visuallySelected} 
                        onClick={() => {}} // Handled by parent wrapper now
                        canInteract={canInteract}
                        zoneColor={cellZone?.color}
                        overlayMode={overlayMode}
                        playerId={playerId}
                        activeEffects={effects}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
      </div>

      {/* Map Controls */}
      <div className="fixed bottom-4 right-4 flex gap-2 z-50">
           
           {/* Navigation Controls */}
           <div className="flex gap-1 bg-white/90 p-1 rounded-full shadow-lg border border-gray-200 backdrop-blur mr-2">
               <button onClick={handleZoomOut} className="p-2 rounded-full hover:bg-gray-100 text-gray-600" title="缩小"><ZoomOut size={16}/></button>
               <div className="flex items-center text-[10px] font-mono text-gray-400 w-8 justify-center">{(zoomLevel*100).toFixed(0)}%</div>
               <button onClick={handleZoomIn} className="p-2 rounded-full hover:bg-gray-100 text-gray-600" title="放大"><ZoomIn size={16}/></button>
               <div className="w-[1px] h-6 bg-gray-300 mx-1 self-center"></div>
               <button onClick={onJumpToCamp} className="p-2 rounded-full hover:bg-blue-100 text-blue-600" title="回到基地"><Home size={16}/></button>
           </div>

           {/* Overlay Controls */}
           <div className="flex gap-2 bg-white/90 p-1 rounded-full shadow-lg border border-gray-200 backdrop-blur">
               <button 
                    onClick={() => setOverlayMode(overlayMode === MapOverlay.NONE ? MapOverlay.NONE : MapOverlay.NONE)} 
                    className={`p-2 rounded-full transition-all ${overlayMode === MapOverlay.NONE ? 'bg-gray-200 text-black' : 'hover:bg-gray-100 text-gray-500'}`}
                    title="默认视图"
               >
                   <MapIcon size={16}/>
               </button>
               <button 
                    onClick={() => setOverlayMode(overlayMode === MapOverlay.ZONES ? MapOverlay.NONE : MapOverlay.ZONES)} 
                    className={`p-2 rounded-full transition-all ${overlayMode === MapOverlay.ZONES ? 'bg-indigo-100 text-indigo-600' : 'hover:bg-gray-100 text-gray-500'}`}
                    title="显示区划"
               >
                   <Layers size={16}/>
               </button>
               <button 
                    onClick={() => setOverlayMode(overlayMode === MapOverlay.FERTILITY ? MapOverlay.NONE : MapOverlay.FERTILITY)} 
                    className={`p-2 rounded-full transition-all ${overlayMode === MapOverlay.FERTILITY ? 'bg-green-100 text-green-600' : 'hover:bg-gray-100 text-gray-500'}`}
                    title="显示肥力"
               >
                   <Sprout size={16}/>
               </button>
               <button 
                    onClick={() => setOverlayMode(overlayMode === MapOverlay.RICHNESS ? MapOverlay.NONE : MapOverlay.RICHNESS)} 
                    className={`p-2 rounded-full transition-all ${overlayMode === MapOverlay.RICHNESS ? 'bg-amber-100 text-amber-600' : 'hover:bg-gray-100 text-gray-500'}`}
                    title="显示资源"
               >
                   <Pickaxe size={16}/>
               </button>
               <button 
                    onClick={() => setOverlayMode(overlayMode === MapOverlay.OWNERSHIP ? MapOverlay.NONE : MapOverlay.OWNERSHIP)} 
                    className={`p-2 rounded-full transition-all ${overlayMode === MapOverlay.OWNERSHIP ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100 text-gray-500'}`}
                    title="显示领地"
               >
                   <Shield size={16}/>
               </button>
           </div>
      </div>

    </div>
  );
};
