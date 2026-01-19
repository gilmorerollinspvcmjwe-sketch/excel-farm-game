import React, { useCallback } from 'react';
import { GameState, ToolType, ItemType, CellType, LogEntry } from '../types';
import * as BuildingSystem from '../systems/buildingSystem';

export function usePlayerTools(
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, options?: Partial<LogEntry>) => void
) {
    const handleBuild = useCallback((type: CellType) => {
        setState(prev => ({ 
            ...prev, 
            selectedTool: ToolType.BUILD, 
            selectedBuilding: type 
        }));
        addLog(`已选择: ${BuildingSystem.getBuildingName(type)}，请点击领地内的空地开始建造。`);
    }, [setState, addLog]);

    const handlePlant = useCallback((item: ItemType) => {
        setState(prev => ({ ...prev, selectedTool: ToolType.SEED, selectedSeed: item }));
    }, [setState]);

    const handleHarvest = useCallback(() => {
        setState(prev => ({ ...prev, selectedTool: ToolType.HARVEST }));
    }, [setState]);

    const selectTool = useCallback((tool: ToolType) => {
        setState(prev => ({ ...prev, selectedTool: tool }));
    }, [setState]);

    const selectSeed = useCallback((item: ItemType) => {
        setState(prev => ({ ...prev, selectedSeed: item }));
    }, [setState]);

    const handleSetHotbarSlot = useCallback((index: number, itemId: string | null) => {
        setState(prev => {
            const newHotbar = [...prev.hotbar];
            newHotbar[index] = itemId;
            return { ...prev, hotbar: newHotbar };
        });
    }, [setState]);

    return {
        handleBuild,
        handlePlant,
        handleHarvest,
        selectTool,
        selectSeed,
        handleSetHotbarSlot
    };
}
