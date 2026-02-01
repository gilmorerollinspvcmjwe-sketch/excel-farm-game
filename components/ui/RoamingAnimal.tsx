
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
    const isMounted = useRef(true);

    useEffect(() => {
        isMounted.current = true;
        
        // STOP MOVEMENT IF NOT ROAMING
        if (status !== 'ROAMING') {
            setIsMoving(false);
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
            return;
        }

        const scheduleNextMove = (delay: number) => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
            timeoutRef.current = setTimeout(move, delay);
        };

        const move = () => {
            if (!isMounted.current) return;
            if (status !== 'ROAMING') return; // Double check inside closure

            // 1. Decide: Move or Stay?
            // If currently moving, we must stop first.
            if (isMoving) {
                setIsMoving(false);
                setTransitionTime(0);
                // Idle for 2-6 seconds
                scheduleNextMove(2000 + Math.random() * 4000);
                return;
            }

            // 2. Start Moving
            const nextX = PADDING_X + Math.random() * (100 - PADDING_X * 2);
            const nextY = MIN_Y + Math.random() * (MAX_Y - MIN_Y);
            
            // Calculate distance to determine speed
            const dx = nextX - pos.x;
            const dy = nextY - pos.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            // Speed: ~10% per second?
            const speed = 5; // % per sec
            const durationSec = Math.max(1, dist / speed);
            
            setFacingRight(nextX > pos.x);
            setTransitionTime(durationSec);
            setIsMoving(true);
            setPos({ x: nextX, y: nextY });

            // Schedule stop after movement finishes
            scheduleNextMove(durationSec * 1000);
        };

        // Initial Kickoff (only if currently idle)
        if (!isMoving) {
            scheduleNextMove(Math.random() * 3000);
        }

        return () => {
            isMounted.current = false;
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [isMoving, pos, containerW, containerH, status]); // Dependencies include status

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
