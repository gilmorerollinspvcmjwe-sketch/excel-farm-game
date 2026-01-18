
import React, { useState, useEffect, useRef } from 'react';

interface RoamingAnimalProps {
    src: string;
    label: string;
    containerW: number; // In grid units (e.g. 1 or 2)
    containerH: number; // In grid units
    seed: number;
    happiness?: number;
}

export const RoamingAnimal: React.FC<RoamingAnimalProps> = ({ src, label, containerW, containerH, seed, happiness = 100 }) => {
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
        
        const scheduleNextMove = (delay: number) => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
            timeoutRef.current = setTimeout(move, delay);
        };

        const move = () => {
            if (!isMounted.current) return;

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
            // Merged cells are wider, so visual speed needs normalization?
            // Simplification: Constant speed factor
            const speed = 5; // % per sec
            const durationSec = Math.max(1, dist / speed);
            
            setFacingRight(nextX > pos.x);
            setTransitionTime(durationSec);
            setIsMoving(true);
            setPos({ x: nextX, y: nextY });

            // Schedule stop after movement finishes
            scheduleNextMove(durationSec * 1000);
        };

        // Initial Kickoff
        scheduleNextMove(Math.random() * 3000);

        return () => {
            isMounted.current = false;
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [isMoving, pos, containerW, containerH]); // Dependencies for move logic

    // Dynamic Z-Index based on Y (simple depth sort)
    // Higher Y (lower on screen) = Higher Z
    const zIndex = 10 + Math.floor(pos.y);

    // Image Scale logic (Perspective)
    // Lower on screen = Closer = Larger
    // Increased scale range for visibility
    const scale = 1.0 + (pos.y / 100) * 0.5; // 1.0 to 1.5

    // Dynamic Sizing Logic for Zoom Scaling:
    // Base Cell is 96px x 64px.
    // Target Animal Size is ~64px x 64px.
    // Width % = 64 / 96 = ~67%. Let's use 65% for margin.
    // Height % = 64 / 64 = 100%. Let's use 97.5% to match aspect ratio (65% of 96 is 62.4, 97.5% of 64 is 62.4).
    // We must divide by containerW/H to keep size constant on merged cells.
    const widthPct = 65 / containerW;
    const heightPct = 97.5 / containerH;

    return (
        <div 
            className="absolute flex flex-col items-center justify-end pointer-events-none select-none"
            style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                width: `${widthPct}%`,
                height: `${heightPct}%`,
                // Adjusted transform: -60% Y translation pushes the image DOWN relative to the anchor point
                // This compensates for the transparent pixels at the bottom of the image.
                transform: 'translate(-50%, -60%)', 
                transition: `top ${transitionTime}s linear, left ${transitionTime}s linear`,
                zIndex
            }}
        >
            <div 
                className={`relative w-full h-full flex items-end justify-center ${isMoving ? 'animate-walk' : (happiness > 50 ? 'animate-sway' : '')}`}
                style={{
                    transform: `scale(${scale})`, // Apply perspective scale here
                    transformOrigin: 'bottom center'
                }}
            >
                <img 
                    src={src} 
                    alt={label}
                    className="w-full h-auto object-contain filter drop-shadow-sm"
                    style={{ 
                        imageRendering: 'pixelated',
                        transform: facingRight ? 'scaleX(-1)' : 'none' // Flip logic separate
                    }}
                />
            </div>
        </div>
    );
};
