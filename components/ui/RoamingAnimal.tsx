
import React, { useState, useEffect, useRef } from 'react';

export type AnimalStatus = 'ROAMING' | 'SLAUGHTERING' | 'DEAD';

interface RoamingAnimalProps {
    src: string;
    label: string;
    containerW: number; // In grid units (e.g. 1 or 2)
    containerH: number; // In grid units
    seed: number;
    happiness?: number;
    status?: AnimalStatus; // NEW PROP
}

export const RoamingAnimal: React.FC<RoamingAnimalProps> = ({ src, label, containerW, containerH, seed, happiness = 100, status = 'ROAMING' }) => {
    // Determine bounds (percent)
    // Padding to prevent walking on walls or too high up
    const PADDING_X = 10; 
    const MIN_Y = 30; // Moved down from 20 to avoid "walking on walls"
    const MAX_Y = 95; // Extended down to 95

    // Helper: deterministic-ish random start
    const getInitialPos = () => {
        const rX = ((Math.sin(seed) * 10000) % 1 + 1) % 1;
        const rY = ((Math.cos(seed) * 10000) % 1 + 1) % 1;
        return {
            x: PADDING_X + rX * (100 - PADDING_X * 2),
            y: MIN_Y + rY * (MAX_Y - MIN_Y)
        };
    };

    const [pos, setPos] = useState(getInitialPos());
    const [isMoving, setIsMoving] = useState(false);
    const [facingRight, setFacingRight] = useState((seed % 2) === 0);
    const [transitionTime, setTransitionTime] = useState(0);
    
    // Refs for timeout management to avoid leaks
    const timeoutRef = useRef<any>(null);

    useEffect(() => {
        // Clear any existing timer on dependency change/cleanup
        if (timeoutRef.current) clearTimeout(timeoutRef.current);

        // 1. STOP LOGIC: If not roaming, ensure we stop and do nothing
        if (status !== 'ROAMING') {
            setIsMoving(false);
            return;
        }

        // 2. STATE MACHINE LOGIC
        if (isMoving) {
            // --- STATE: MOVING ---
            // Calculate distance to current target (pos is already updated to target by the time we are here)
            // But we need the previous pos to calculate speed? 
            // Actually, in this logic flow, 'pos' is the TARGET. 
            // We need to wait for the transition time (which was set previously) to finish.
            
            // Wait for transition to finish, then stop
            timeoutRef.current = setTimeout(() => {
                setIsMoving(false);
                setTransitionTime(0); // Reset for instant turn if needed
            }, transitionTime * 1000);

        } else {
            // --- STATE: IDLE ---
            // Wait for a random delay, then pick a new target and start moving
            const idleTime = 2000 + Math.random() * 4000; // 2-6s idle

            timeoutRef.current = setTimeout(() => {
                // Calculate new Target
                const nextX = PADDING_X + Math.random() * (100 - PADDING_X * 2);
                const nextY = MIN_Y + Math.random() * (MAX_Y - MIN_Y);

                // Calculate Speed/Duration
                const dx = nextX - pos.x;
                const dy = nextY - pos.y;
                const dist = Math.sqrt(dx*dx + dy*dy);
                const speed = 5; // % per sec
                const durationSec = Math.max(1, dist / speed);

                // Update State -> Triggers Re-render -> Triggers Effect(isMoving=true)
                setFacingRight(nextX > pos.x);
                setTransitionTime(durationSec);
                setPos({ x: nextX, y: nextY });
                setIsMoving(true);

            }, idleTime);
        }

        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [isMoving, status, containerW, containerH, seed]); // Removed 'pos' from dep array to avoid loop during calculation, but 'pos' is stable in idle block

    // Dynamic Z-Index based on Y (simple depth sort)
    // Higher Y (lower on screen) = Higher Z
    const zIndex = 10 + Math.floor(pos.y);

    // Image Scale logic (Perspective)
    const scale = 1.0 + (pos.y / 100) * 0.5; // 1.0 to 1.5

    const widthPct = 65 / containerW;
    const heightPct = 97.5 / containerH;

    // Visual Transforms based on Status
    let outerTransform = 'translate(-50%, -60%)';
    let filterStyle = 'drop-shadow-sm';
    let animationClass = '';

    if (status === 'DEAD') {
        // Rotate 90deg (lying down). 
        // NOTE: Since transform-origin is bottom center, 90deg moves the top to the right.
        outerTransform += ' rotate(90deg)';
        filterStyle += ' grayscale(100%) opacity(0.8)';
    } else if (status === 'SLAUGHTERING') {
        filterStyle += ' sepia(0.5)';
        animationClass = 'animate-pulse'; // Shake/Pulse in fear
    } else {
        // Normal Roaming
        if (isMoving) animationClass = 'animate-walk';
        else if (happiness > 50) animationClass = 'animate-sway';
    }

    return (
        <div 
            className="absolute flex flex-col items-center justify-end pointer-events-none select-none transition-all duration-500"
            style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                width: `${widthPct}%`,
                height: `${heightPct}%`,
                transform: outerTransform,
                transition: status === 'ROAMING' ? `top ${transitionTime}s linear, left ${transitionTime}s linear` : 'transform 0.5s ease-out',
                zIndex
            }}
        >
            <div 
                className={`relative w-full h-full flex items-end justify-center ${animationClass}`}
                style={{
                    transform: `scale(${scale})`, // Apply perspective scale here
                    transformOrigin: 'bottom center'
                }}
            >
                <img 
                    src={src} 
                    alt={label}
                    className={`w-full h-auto object-contain filter ${filterStyle}`}
                    style={{ 
                        imageRendering: 'pixelated',
                        transform: facingRight ? 'scaleX(-1)' : 'none' // Flip logic separate
                    }}
                />
            </div>
        </div>
    );
};
