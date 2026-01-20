
import React, { useState, useEffect } from 'react';
import { EffectEvent } from '../../types';

interface FloatingBubbleProps {
    effect: EffectEvent;
    index?: number; // Added for sequencing
}

export const FloatingBubble: React.FC<FloatingBubbleProps> = ({ effect, index = 0 }) => {
    const isChat = effect.type === 'CHAT';
    const [displayedText, setDisplayedText] = useState(isChat ? "" : effect.content);
    
    // Sequencing Delay: 0.8s per bubble
    const delayStyle = {
        animationDelay: `${index * 0.8}s`
    };

    // Typewriter effect for CHAT
    useEffect(() => {
        if (!isChat) return;
        
        let i = 0;
        const speed = 50; // ms per char
        const timer = setInterval(() => {
            setDisplayedText(effect.content.slice(0, i + 1));
            i++;
            if (i > effect.content.length) clearInterval(timer);
        }, speed);

        return () => clearInterval(timer);
    }, [effect.content, isChat]);

    if (isChat) {
        return (
            <div 
                className="absolute top-[-45px] left-1/2 transform -translate-x-1/2 z-50 animate-pop-in-out pointer-events-none min-w-[120px] flex justify-center"
                style={{ zIndex: 50 + index }}
            >
                <div className="bg-white border-2 border-gray-800 rounded-xl px-3 py-2 relative shadow-lg">
                    <span className="font-pixel text-[10px] text-gray-900 leading-tight block text-center min-h-[1em]">
                        {displayedText}
                        <span className="animate-pulse">|</span>
                    </span>
                    {/* Speech bubble tail */}
                    <div className="absolute bottom-[-6px] left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-r-2 border-b-2 border-gray-800 transform rotate-45"></div>
                </div>
            </div>
        );
    }

    const colorClass = effect.content.includes('+') ? 'text-green-600' : 'text-amber-600';

    return (
        <div 
            className={`absolute top-0 left-0 w-full flex justify-center z-50 pointer-events-none animate-float-up`}
            style={{ ...delayStyle, zIndex: 50 + index }}
        >
            <span 
                className={`font-pixel text-[10px] ${colorClass} font-bold drop-shadow-md bg-white/80 px-1 rounded`}
                style={{textShadow: '1px 1px 0 #fff, -1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff'}}
            >
                {effect.content}
            </span>
        </div>
    );
};
