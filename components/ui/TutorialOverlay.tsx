
import React, { useEffect, useState } from 'react';
import { GameState } from '../../types';
import { TUTORIAL_SCRIPTS } from '../../data/tutorialScripts';
import { ChevronRight, LogOut } from 'lucide-react';

interface TutorialOverlayProps {
    state: GameState;
    setState: React.Dispatch<React.SetStateAction<GameState>>;
    onComplete: () => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ state, setState, onComplete }) => {
    const { tutorial } = state;
    const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
    const script = TUTORIAL_SCRIPTS[tutorial.scriptId];
    const step = script ? script[tutorial.stepIndex] : null;
    const [displayedText, setDisplayedText] = useState("");
    
    // Typewriter effect
    useEffect(() => {
        if (!step) return;
        let i = 0;
        setDisplayedText("");
        const timer = setInterval(() => {
            setDisplayedText(step.text.slice(0, i + 1));
            i++;
            if (i > step.text.length) clearInterval(timer);
        }, 30);
        return () => clearInterval(timer);
    }, [step]);

    // Locate Target Logic
    useEffect(() => {
        if (!step) return;

        const updateRect = () => {
            if (step.targetId) {
                // Support dynamic target resolution if needed, currently string
                const targetId = typeof step.targetId === 'function' ? step.targetId(state) : step.targetId;
                const el = document.getElementById(targetId);
                if (el) {
                    const rect = el.getBoundingClientRect();
                    setTargetRect(rect);
                } else {
                    setTargetRect(null);
                }
            } else {
                setTargetRect(null);
            }
        };

        const timer = setInterval(updateRect, 200);
        updateRect();
        
        return () => clearInterval(timer);
    }, [step, tutorial.stepIndex, state]);

    // Execute Side Effects
    useEffect(() => {
        if (step && step.onStart) {
            step.onStart(state, setState);
        }
    }, [tutorial.stepIndex]);

    // Check Auto/Wait Conditions
    useEffect(() => {
        if (!step) return;

        const checkCondition = () => {
            if (step.waitForState && step.waitForState(state)) {
                handleNext();
            }
            if (step.trigger === 'AUTO' && !step.waitForState) {
                setTimeout(handleNext, 3000);
            }
        };

        const timer = setInterval(checkCondition, 200);
        return () => clearInterval(timer);
    }, [state, step, tutorial.stepIndex]);

    const handleNext = () => {
        if (!script) return;
        const nextIndex = tutorial.stepIndex + 1;
        if (nextIndex >= script.length) {
            onComplete();
        } else {
            setState(prev => ({
                ...prev,
                tutorial: { ...prev.tutorial, stepIndex: nextIndex }
            }));
        }
    };

    if (!step) return null;

    // Determine Dialog Position
    const isTargetLow = targetRect && targetRect.top > window.innerHeight * 0.6;
    const dialogPositionClass = isTargetLow 
        ? "top-20 slide-in-from-top-10" 
        : "bottom-10 slide-in-from-bottom-10";

    return (
        // ROOT: pointer-events-none allows clicks to pass through empty spaces (the hole)
        <div className="fixed inset-0 z-[9999] pointer-events-none font-sans">
            
            {/* 1. MASK LAYER (Visual + Blocking) */}
            {targetRect ? (
                <>
                    {/* Visual Darkening (No interaction) */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none">
                        <defs>
                            <mask id="hole-mask">
                                <rect width="100%" height="100%" fill="white" />
                                <rect 
                                    x={targetRect.left - 5} 
                                    y={targetRect.top - 5} 
                                    width={targetRect.width + 10} 
                                    height={targetRect.height + 10} 
                                    rx="8" 
                                    fill="black" 
                                />
                            </mask>
                        </defs>
                        <rect 
                            width="100%" 
                            height="100%" 
                            fill="rgba(0,0,0,0.7)" 
                            mask="url(#hole-mask)" 
                        />
                    </svg>
                    
                    {/* BLOCKERS: Explicit divs to block clicks outside the target area. 
                        These must be pointer-events-auto to capture clicks. */}
                    
                    {/* Top */}
                    <div className="absolute top-0 left-0 right-0 bg-transparent pointer-events-auto" style={{height: targetRect.top - 5}} />
                    {/* Bottom */}
                    <div className="absolute left-0 right-0 bottom-0 bg-transparent pointer-events-auto" style={{top: targetRect.bottom + 5}} />
                    {/* Left */}
                    <div className="absolute left-0 bg-transparent pointer-events-auto" style={{top: targetRect.top - 5, height: targetRect.height + 10, width: targetRect.left - 5}} />
                    {/* Right */}
                    <div className="absolute right-0 bg-transparent pointer-events-auto" style={{top: targetRect.top - 5, height: targetRect.height + 10, left: targetRect.right + 5}} />

                    {/* Spotlight Pulse Border (Visual) */}
                    <div 
                        className="absolute pointer-events-none border-2 border-yellow-400 rounded-lg shadow-[0_0_15px_rgba(250,204,21,0.6)] animate-pulse"
                        style={{
                            left: targetRect.left - 5,
                            top: targetRect.top - 5,
                            width: targetRect.width + 10,
                            height: targetRect.height + 10
                        }}
                    />
                </>
            ) : (
                // Full screen blocker if no target OR target not found yet
                // FIX: Only allow click-to-skip if NO targetId is defined in the script.
                // If targetId is defined but not found (e.g. loading view), we block interaction until it appears.
                <div 
                    className="absolute inset-0 bg-black/70 pointer-events-auto transition-colors duration-300"
                    onClick={() => !step.targetId && handleNext()} 
                    style={{ cursor: step.targetId ? 'wait' : 'pointer' }}
                />
            )}

            {/* 2. CHARACTER DIALOG */}
            <div className={`absolute left-1/2 transform -translate-x-1/2 w-[600px] flex items-end gap-4 animate-in pointer-events-auto transition-all duration-300 ${dialogPositionClass}`}>
                {/* Catgirl Avatar */}
                <div className="w-32 h-32 bg-white rounded-full border-4 border-white shadow-lg overflow-hidden flex-shrink-0 relative z-10 -mr-8">
                    <img 
                        src="https://api.dicebear.com/7.x/notionists/svg?seed=Catgirl&backgroundColor=ffdfbf" 
                        alt="Guide" 
                        className="w-full h-full object-cover"
                    />
                </div>
                
                {/* Dialog Box */}
                <div className="bg-white rounded-2xl p-6 shadow-2xl border-2 border-[#217346] flex-1 relative min-h-[120px] flex flex-col">
                    <div className="absolute -top-3 left-10 bg-[#217346] text-white px-3 py-1 rounded-full text-xs font-bold shadow-sm">
                        入职导师 (喵娘)
                    </div>
                    
                    <p className="text-gray-800 text-sm leading-relaxed font-medium mt-2">
                        {displayedText}
                        <span className="animate-pulse inline-block w-1.5 h-4 bg-gray-800 ml-1 align-middle"></span>
                    </p>

                    <div className="mt-auto flex justify-end pt-2">
                        {(!step.waitForState && step.trigger !== 'AUTO') ? (
                            <button 
                                onClick={handleNext}
                                className="flex items-center gap-1 text-xs font-bold text-[#217346] hover:bg-green-50 px-2 py-1 rounded transition-colors animate-bounce"
                            >
                                下一步 <ChevronRight size={14}/>
                            </button>
                        ) : (
                            step.waitForState ? (
                                <span className="text-xs text-gray-400 italic flex items-center gap-1">
                                    {step.targetId && !targetRect ? "等待界面加载..." : "等待操作..."}
                                </span>
                            ) : null
                        )}
                    </div>
                </div>
            </div>

            {/* 3. CONTROL BUTTONS */}
            <button 
                onClick={onComplete}
                className="absolute top-4 left-4 text-white/50 hover:text-white text-xs border border-white/30 rounded px-3 py-1 hover:bg-white/10 transition-colors z-[10000] pointer-events-auto flex items-center gap-1"
            >
                <LogOut size={12} /> 退出教学
            </button>

            <button 
                onClick={onComplete}
                className="absolute top-4 right-4 text-white/50 hover:text-white text-xs border border-white/30 rounded px-3 py-1 hover:bg-white/10 transition-colors z-[10000] pointer-events-auto"
            >
                跳过教程
            </button>
        </div>
    );
};
