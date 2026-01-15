
import React, { useState } from 'react';
import { User } from 'lucide-react';
import { WorkerData } from '../../types';

interface AvatarProps {
    worker?: WorkerData; // If worker is provided, use their data
    url?: string;        // Or direct URL
    name?: string;       // For fallback initials
    gender?: '男' | '女';
    size?: number;
    className?: string;
    showStatus?: boolean; // Show visual indicator for sick/hospitalized
}

export const Avatar: React.FC<AvatarProps> = React.memo(({ worker, url, name, gender, size = 48, className = "", showStatus = false }) => {
    const [imgError, setImgError] = useState(false);

    // Resolve Data
    const targetUrl = url || (worker?.avatarRef ? `https://xskonglfdjygjopypipe.supabase.co/storage/v1/object/public/Excel/${worker.avatarRef}.jpg` : null);
    const targetGender = gender || worker?.gender || '男';
    // const targetName = name || worker?.name || "?"; // Unused currently but good for future initials

    return (
        <div 
            className={`relative flex-shrink-0 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-gray-200 overflow-hidden ${className}`}
            style={{ width: size, height: size }}
        >
            {targetUrl && !imgError ? (
                <img 
                    src={targetUrl} 
                    alt="avatar" 
                    className="w-full h-full object-cover"
                    onError={() => setImgError(true)}
                    loading="lazy" 
                />
            ) : (
                <User size={size * 0.6} className={targetGender === '男' ? "text-blue-400" : "text-pink-400"} />
            )}

            {/* Status Overlay */}
            {showStatus && worker && worker.status !== 'ACTIVE' && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <div className="w-2/3 h-2/3 border-2 border-white rounded-full flex items-center justify-center">
                        <span className="text-white font-bold text-[10px]">+</span>
                    </div>
                </div>
            )}
        </div>
    );
});
