
import { supabase } from './supabaseClient';
import { GameState } from '../types';

// We filter what we save to avoid bloating the DB or saving UI states
const serializeState = (state: GameState) => {
    return {
        grid: state.grid,
        resources: state.resources,
        day: state.day,
        logs: state.logs.slice(0, 20), // Only keep last 20 logs
        unlockedTechs: state.unlockedTechs,
        workers: state.workers,
        candidates: state.candidates,
        lastTavernRefreshDay: state.lastTavernRefreshDay,
        
        // Quests
        quests: state.quests,
        completedQuestIds: state.completedQuestIds,

        // Merchant (NEW)
        merchant: state.merchant,

        mapConfig: state.mapConfig,
        hasBase: state.hasBase,
        environment: state.environment,
        activeEffects: [], // Reset effects on load
        zones: state.zones,
        social: state.social // Save social state (posts/follows)
        // We do NOT save: gamePhase, selectedCells, clipboard, network state
    };
};

export const saveGameToCloud = async (userId: string, state: GameState) => {
    const saveData = serializeState(state);
    
    const { error } = await supabase
        .from('user_saves')
        .upsert({ 
            user_id: userId, 
            save_data: saveData,
            updated_at: new Date().toISOString()
        });

    if (error) {
        console.error("Save failed:", error);
        return { success: false, error: error.message };
    }
    return { success: true };
};

export const loadSaveFromCloud = async (userId: string) => {
    const { data, error } = await supabase
        .from('user_saves')
        .select('*')
        .eq('user_id', userId)
        .single();

    if (error) return { success: false, error: error.message };
    return { success: true, data: data.save_data, updatedAt: data.updated_at };
};

export const deleteSaveFromCloud = async (userId: string) => {
    const { error } = await supabase
        .from('user_saves')
        .delete()
        .eq('user_id', userId);

    return { success: !error, error: error?.message };
};

export const exportSaveToFile = (state: GameState) => {
    const saveData = serializeState(state);
    const blob = new Blob([JSON.stringify(saveData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ExcelFarm_Save_${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};
