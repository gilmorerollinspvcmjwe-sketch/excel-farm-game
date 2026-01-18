
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { CellData, GamePhase, VisibilityState, WeatherType, ZoneData, MapOverlay, EffectEvent, OnlinePlayer } from '../../types';
import { Cell } from './Cell';
import { Home, MousePointer2, BookOpen } from 'lucide-react';

interface GridMapProps {
  grid: CellData[][];
  selectedCell?: { x: number; y: number } | null;
  selectedCells?: { x: number; y: number }[];
  gamePhase: GamePhase;
  onCellClick: (x: number, y: number, isMultiSelect: boolean) => void;
  onSpawnSelect: (x: number, y: number) => void;
  onBoxSelect?: (start: {x: number, y: number}, end: {x: number, y: number}) => void; 
  onJumpToCamp?: () => void; 
  onHoverCell?: (x: number, y: number) => void; 
  onOpenQuestLog?: () => void; // New
  hasPendingRewards?: boolean; // New
  weather?: WeatherType;
  zones?: ZoneData[];
  playerId?: string;
  activeEffects: EffectEvent[]; 
  onlinePlayers?: OnlinePlayer[]; 
  zoomLevel: number; 
  overlayMode: MapOverlay; 
}

// Generate consistent color from string
const stringToColor = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const c = (hash & 0x00ffffff).toString(16).toUpperCase();
  return '#' + '00000'.substring(0, 6 - c.length) + c;
}

export const GridMap: React.FC<GridMapProps> = ({ 
    grid, selectedCell, selectedCells = [], gamePhase, onCellClick, onSpawnSelect, onBoxSelect, onJumpToCamp, onHoverCell, onOpenQuestLog, hasPendingRewards, weather, zones = [], playerId = "PLAYER_1", activeEffects = [], onlinePlayers = [], zoomLevel, overlayMode
}) => {
  const [isCtrlPressed, setIsCtrlPressed] = useState(false);
  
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

  // Calculate Zone Labels
  const zoneLabels = useMemo(() => {
      if (overlayMode !== MapOverlay.ZONES || zones.length === 0) return [];
      
      const labels: { x: number, y: number, name: string, color: string }[] = [];
      
      zones.forEach(zone => {
          let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
          let hasCells = false;

          // Find bounds
          grid.forEach((row, r) => {
              row.forEach((cell, c) => {
                  if (cell.zoneId === zone.id) {
                      minX = Math.min(minX, c);
                      maxX = Math.max(maxX, c);
                      minY = Math.min(minY, r);
                      maxY = Math.max(maxY, r);
                      hasCells = true;
                  }
              });
          });

          if (hasCells) {
              // Center coordinates in grid units
              labels.push({
                  x: (minX + maxX + 1) / 2,
                  y: (minY + maxY + 1) / 2,
                  name: zone.name,
                  color: zone.color
              });
          }
      });
      return labels;
  }, [grid, zones, overlayMode]);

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
      if (onHoverCell) onHoverCell(x, y);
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

                  // Ghost Cursors for this cell
                  const activeGhosts = onlinePlayers.filter(p => 
                      p.uid !== playerId && 
                      p.cursorX === c && 
                      p.cursorY === r
                  );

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
                        zoneName={cellZone?.name} // Pass Zone Name
                        overlayMode={overlayMode}
                        playerId={playerId}
                        activeEffects={effects}
                      />
                      
                      {/* Ghost Cursors Layer */}
                      {activeGhosts.map(ghost => {
                          const color = stringToColor(ghost.uid);
                          return (
                              <div key={ghost.uid} className="absolute inset-0 z-50 pointer-events-none border-2 border-dashed flex flex-col items-end justify-end p-1 animate-pulse" style={{ borderColor: color }}>
                                  <div className="flex items-center gap-1 bg-white/90 px-1 rounded shadow-sm scale-75 origin-bottom-right" style={{ color: color }}>
                                      <MousePointer2 size={10} fill={color} />
                                      <span className="text-[8px] font-bold whitespace-nowrap">{ghost.nickname}</span>
                                  </div>
                              </div>
                          );
                      })}
                    </div>
                  );
                })}
              </div>
            ))}

            {/* ZONE LABELS OVERLAY */}
            {zoneLabels.map((lbl, idx) => (
                <div 
                    key={idx}
                    className="absolute z-30 pointer-events-none flex items-center justify-center transform -translate-x-1/2 -translate-y-1/2"
                    style={{
                        left: lbl.x * cellW,
                        top: lbl.y * cellH,
                    }}
                >
                    <div 
                        className="bg-white/90 border-2 px-4 py-2 rounded-lg shadow-lg backdrop-blur-sm flex flex-col items-center"
                        style={{ borderColor: lbl.color, color: lbl.color }}
                    >
                        <span className="text-lg font-black tracking-widest whitespace-nowrap">{lbl.name}</span>
                        <span className="text-[10px] font-bold bg-gray-100 px-1 rounded text-gray-500 uppercase tracking-widest mt-1">ZONE</span>
                    </div>
                </div>
            ))}

          </div>
      </div>

      {/* Floating Controls */}
      <div className="fixed bottom-12 right-4 flex gap-2 z-50">
           {/* QUEST BOOK */}
           <div className="relative group">
                <button 
                    onClick={onOpenQuestLog} 
                    className="flex gap-1 bg-amber-50 p-2 rounded-full shadow-lg border border-amber-200 backdrop-blur text-[#3e2723] hover:bg-amber-100 hover:scale-110 transition-all" 
                    title="开拓者年鉴 (Quests)"
                >
                    <BookOpen size={16}/>
                </button>
                {hasPendingRewards && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-bounce shadow-sm border border-white"></span>
                )}
           </div>

           {/* CAMP JUMP */}
           <div className="flex gap-1 bg-white/90 p-1 rounded-full shadow-lg border border-gray-200 backdrop-blur mr-2">
               <button onClick={onJumpToCamp} className="p-2 rounded-full hover:bg-blue-100 text-blue-600" title="回到基地"><Home size={16}/></button>
           </div>
      </div>

    </div>
  );
};
