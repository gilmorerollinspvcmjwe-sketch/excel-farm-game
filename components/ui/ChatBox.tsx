
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { LogEntry, SocialState } from '../../types';
import { Bell, ChevronDown, ChevronUp, AlertTriangle, Info, Sparkles, Navigation2, MessageCircle } from 'lucide-react';

interface ChatBoxProps {
    logs: LogEntry[];
    social: SocialState;
    onJumpToCell?: (cellId: string) => void;
    onJumpToWorker?: (workerId: string) => void;
    onLikePost: (postId: string) => void;
    onReadPosts: () => void;
    onCommentPost?: (postId: string, content: string, alias: string) => void;
    onSwitchToSocialView?: () => void; // New prop to switch tab
}

export const ChatBox: React.FC<ChatBoxProps> = ({ logs, social, onJumpToCell, onSwitchToSocialView }) => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [height, setHeight] = useState(300); // Shorter default
    const [isResizing, setIsResizing] = useState(false);
    
    const scrollRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Resizing Logic
    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isResizing && containerRef.current) {
                const newHeight = window.innerHeight - e.clientY;
                if (newHeight > 100 && newHeight < 600) {
                    setHeight(newHeight);
                }
            }
        };

        const handleMouseUp = () => {
            setIsResizing(false);
        };

        if (isResizing) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isResizing]);

    // Logs processing
    const { stickyLogs, normalLogs } = useMemo(() => {
        const sticky = logs.filter(l => l.isSticky || l.severity === 'critical');
        const normal = logs.filter(l => !l.isSticky && l.severity !== 'critical');
        return { stickyLogs: sticky, normalLogs: normal };
    }, [logs]);

    const criticalCount = logs.filter(l => l.severity === 'critical').length;

    // Auto scroll logs
    useEffect(() => {
        if (scrollRef.current && !isCollapsed) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [logs, isCollapsed]);

    const getSeverityStyles = (severity?: string) => {
        switch (severity) {
            case 'critical': return 'bg-red-50 border-red-200 text-red-700 font-bold border-l-4 border-l-red-500';
            case 'warning': return 'bg-amber-50 border-amber-200 text-amber-700 border-l-4 border-l-amber-500';
            case 'success': return 'bg-green-50 border-green-200 text-green-700 border-l-4 border-l-green-500';
            default: return 'bg-white border-gray-50 text-gray-700 border-l-4 border-l-gray-300';
        }
    };

    const getIcon = (severity?: string) => {
        switch (severity) {
            case 'critical': return <AlertTriangle size={12} className="text-red-500 animate-pulse" />;
            case 'warning': return <Info size={12} className="text-amber-500" />;
            case 'success': return <Sparkles size={12} className="text-green-500" />;
            default: return null;
        }
    };

    return (
        <div 
            ref={containerRef}
            className={`absolute bottom-0 left-0 border-t border-r border-gray-300 shadow-2xl z-50 font-sans transition-all duration-75 ease-linear flex flex-col bg-white
                ${isCollapsed ? 'w-[300px] h-10' : 'w-[420px] rounded-tr-xl'}
                ${isCollapsed && criticalCount > 0 ? 'ring-2 ring-red-500 ring-inset animate-pulse' : ''}
            `}
            style={{ height: isCollapsed ? 40 : height }}
        >
            {/* Resizer Handle */}
            {!isCollapsed && (
                <div 
                    className="absolute -top-3 left-0 w-full h-4 flex justify-center items-center cursor-row-resize group z-50"
                    onMouseDown={(e) => { e.preventDefault(); setIsResizing(true); }}
                >
                    <div className="w-10 h-1.5 bg-gray-300 rounded-full group-hover:bg-blue-400 transition-colors shadow-sm border border-white"></div>
                </div>
            )}

            {/* Header / Collapse Bar */}
            <div className="flex flex-col h-full overflow-hidden">
                <div 
                    className={`flex justify-between items-center px-2 cursor-pointer hover:bg-gray-100 select-none h-10 flex-shrink-0 border-b border-gray-200 bg-gray-50
                        ${!isCollapsed ? 'rounded-tr-xl' : ''}
                    `}
                    onClick={() => setIsCollapsed(!isCollapsed)}
                >
                    <div className="flex gap-3 items-center">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700">
                            <Bell size={12}/> 系统日志
                            {criticalCount > 0 && <span className="bg-red-500 text-white text-[9px] px-1 rounded-full">{criticalCount}</span>}
                        </div>
                        
                        {/* Social Notification Pill */}
                        {social.unreadCount > 0 && (
                            <button 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (onSwitchToSocialView) onSwitchToSocialView();
                                }}
                                className="flex items-center gap-1 bg-pink-100 text-pink-600 px-2 py-0.5 rounded-full text-[9px] font-bold hover:bg-pink-200 transition-colors animate-pulse"
                            >
                                <MessageCircle size={10}/> {social.unreadCount} 条新动态
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2 pr-1 h-full">
                        {isCollapsed ? <ChevronUp size={16} className="text-gray-500"/> : <ChevronDown size={16} className="text-gray-500"/>}
                    </div>
                </div>

                {/* Content Body */}
                {!isCollapsed && (
                    <div className="flex-1 overflow-hidden bg-gray-50 relative flex flex-col">
                        
                        {/* Sticky Logs */}
                        {stickyLogs.length > 0 && (
                            <div className="bg-red-50/50 border-b border-red-100 max-h-[30%] overflow-y-auto custom-scrollbar shadow-inner flex-shrink-0">
                                <div className="px-2 py-1 text-[9px] font-bold text-red-400 uppercase tracking-tighter">待办事项 / 置顶</div>
                                {stickyLogs.map(log => (
                                    <div 
                                        key={log.id} 
                                        onClick={() => log.cellId && onJumpToCell && onJumpToCell(log.cellId)}
                                        className={`group px-3 py-2 text-xs border-b border-red-100 cursor-pointer hover:bg-red-100 transition-colors flex items-start gap-2 ${getSeverityStyles(log.severity)}`}
                                    >
                                        {getIcon(log.severity)}
                                        <div className="flex-1">
                                            <span className="text-[9px] opacity-60 font-mono mr-2">[{log.timestamp}]</span>
                                            {log.message}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Normal Logs */}
                        <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar" ref={scrollRef}>
                            {normalLogs.length > 0 ? (
                                [...normalLogs].reverse().map((log) => (
                                    <div 
                                        key={log.id} 
                                        onClick={() => log.cellId && onJumpToCell && onJumpToCell(log.cellId)}
                                        className={`group flex items-start gap-2 p-2 text-xs rounded transition-all border border-transparent hover:shadow-sm ${getSeverityStyles(log.severity)} ${log.cellId || log.workerId ? 'cursor-pointer hover:border-gray-300' : ''}`}
                                    >
                                        {getIcon(log.severity)}
                                        <div className="flex-1">
                                            <div className="flex justify-between items-center mb-0.5 opacity-60">
                                                <span className="text-[9px] font-mono">[{log.timestamp}]</span>
                                                {(log.cellId || log.workerId) && <Navigation2 size={10} className="group-hover:text-blue-500" />}
                                            </div>
                                            <div className="leading-relaxed">{log.message}</div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-gray-400 text-xs italic p-4 text-center">系统运行正常，暂无消息。</div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
