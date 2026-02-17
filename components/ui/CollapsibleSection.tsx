
import React, { useState } from 'react';
import { ChevronDown, ChevronRight, LucideIcon } from 'lucide-react';

interface CollapsibleSectionProps {
    title: string;
    icon?: LucideIcon;
    defaultOpen?: boolean;
    children: React.ReactNode;
    className?: string;
    headerClassName?: string;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({ 
    title, icon: Icon, defaultOpen = false, children, className = "", headerClassName = "" 
}) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <div className={`border-b border-gray-200 last:border-b-0 ${className}`}>
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full flex items-center justify-between p-3 text-xs font-bold text-gray-700 bg-gray-50 hover:bg-gray-100 transition-colors select-none ${headerClassName}`}
            >
                <div className="flex items-center gap-2 text-indigo-800/80">
                    {Icon && <Icon size={14} />}
                    <span>{title}</span>
                </div>
                {isOpen ? <ChevronDown size={14} className="text-gray-400"/> : <ChevronRight size={14} className="text-gray-400"/>}
            </button>
            
            {isOpen && (
                <div className="bg-white animate-in slide-in-from-top-1 duration-200">
                    {children}
                </div>
            )}
        </div>
    );
};
