
import React, { useState, useEffect, useRef } from 'react';
import { LogEntry } from '../../types';
import { Bell, ChevronDown, ChevronUp } from 'lucide-react';

interface ChatBoxProps {
    logs: LogEntry[];
}

export const ChatBox: React.FC<ChatBoxProps> = ({ logs }) => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Auto scroll to bottom
    useEffect(() => {
        if (scrollRef.current && !isCollapsed) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [logs, isCollapsed]);

    return (
        <div 
            className={`absolute bottom-0 left-0 bg-white border-t border-r border-gray-300 shadow-lg z-50 font-sans transition-all duration-300 ease-in-out flex flex-col
                ${isCollapsed ? 'w-[300px] h-8' : 'w-[400px] h-[200px] rounded-tr-lg'}
            `}
        >
            {/* Header / Collapse Bar */}
            <div 
                className="flex justify-between items-center px-2 py-1 bg-gray-100 border-b border-gray-200 cursor-pointer hover:bg-gray-200 select-none h-8"
                onClick={() => setIsCollapsed(!isCollapsed)}
            >
                <div className="flex items-center gap-2 text-xs text-gray-600 font-bold">
                    <Bell size={12} />
                    {isCollapsed ? (logs[0]?.message || "系统消息") : "系统日志"}
                </div>
                <button className="text-gray-500">
                    {isCollapsed ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
                </button>
            </div>

            {/* Content */}
            {!isCollapsed && (
                <div className="flex-1 overflow-y-auto p-2 space-y-1 bg-white" ref={scrollRef}>
                    {logs.length > 0 ? (
                        [...logs].reverse().map((log) => (
                            <div key={log.id} className="text-xs break-words border-b border-gray-50 pb-1 mb-1 last:border-0">
                                <span className="text-gray-400 font-mono text-[10px] mr-2">
                                    [{log.timestamp.includes('Day') ? log.timestamp : new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}]
                                </span>
                                <span className={`${log.type === 'event' ? 'text-amber-600 font-bold' : 'text-gray-700'}`}>
                                    {log.message}
                                </span>
                            </div>
                        ))
                    ) : (
                        <div className="text-gray-400 text-xs italic p-2">就绪</div>
                    )}
                </div>
            )}
        </div>
    );
};
