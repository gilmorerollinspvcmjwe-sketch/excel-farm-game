
import { useEffect } from 'react';
import { GameState, LogEntry, EffectEvent } from '../types';
import { generateWorkerDialogue } from '../services/geminiService';

export function useAIEvents(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>
) {
    // --- AI BUBBLE TRIGGER ---
    useEffect(() => {
        // Trigger only on specific days (e.g., every 8 days), assuming day > 1
        if (state.day > 1 && state.day % 8 === 0 && state.workers.length > 0) {
            const randomWorker = state.workers[Math.floor(Math.random() * state.workers.length)];
            
            // Call AI Service
            generateWorkerDialogue(
                randomWorker.name, 
                randomWorker.personality, 
                randomWorker.assignedCellId ? "正在工作" : "休息中", 
                state.aiProvider
            ).then(text => {
                setState(prev => {
                    // 1. Create Visual Effect
                    const bubbleEffect: EffectEvent = {
                        id: `chat-${Date.now()}`,
                        cellId: randomWorker.assignedCellId || 'camp',
                        type: 'CHAT',
                        content: text,
                        createdAt: Date.now()
                    };
                    
                    // 2. Update Worker Diary
                    const updatedWorkers = prev.workers.map(w => {
                        if (w.id === randomWorker.id) {
                            return {
                                ...w,
                                diaryHistory: [{ day: prev.day, content: `"${text}"` }, ...w.diaryHistory].slice(0, 10)
                            };
                        }
                        return w;
                    });

                    // 3. Create Log Entry
                    const newLog: LogEntry = {
                        id: `chat-log-${Date.now()}`,
                        timestamp: `第 ${prev.day} 天`,
                        message: `${randomWorker.name}: ${text}`,
                        type: 'ai',
                        workerId: randomWorker.id
                    };

                    return {
                        ...prev,
                        activeEffects: [...prev.activeEffects, bubbleEffect],
                        workers: updatedWorkers,
                        logs: [newLog, ...prev.logs].slice(0, 100)
                    };
                });
            });
        }
    }, [state.day]); // Only re-run when day changes
}
