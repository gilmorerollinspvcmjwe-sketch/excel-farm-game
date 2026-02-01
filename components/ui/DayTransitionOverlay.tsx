
import React, { useState, useEffect } from 'react';
import { Loader2, Calculator, Check, AlertCircle } from 'lucide-react';
import { TransitionStage } from '../../type';

interface DayTransitionOverlayProps {
    stage: TransitionStage;
    day: number;
}

export const DayTransitionOverlay: React.FC<DayTransitionOverlayProps> = ({ stage, day }) => {
    const [statusText, setStatusText] = useState("就绪");
    
    // Status text cycler
    useEffect(() => {
        if (stage === 'COMPUTING') {
            const texts = [
                "正在计算单元格 (45%)...",
                "正在更新外部链接...",
                "正在运行 Auto_Open 宏...",
                "正在生成数据透视表...",
                "正在同步云端数据...",
                "正在优化行高...",
                "正在检查循环引用..."
            ];
            let i = 0;
            setStatusText(texts[0]);
            
            const interval = setInterval(() => {
                i = (i + 1) % texts.length;
                setStatusText(texts[i]);
            }, 300); // Fast cycle

            return () => clearInterval(interval);
        } else if (stage === 'FINISHING') {
            setStatusText("计算完成");
        } else {
            setStatusText("就绪");
        }
    }, [stage]);

    if (stage === 'IDLE') return null;

    return (
        <div className="fixed inset-0 z-[9999] overflow-hidden pointer-events-auto cursor-wait">
            
            {/* 1. FREEZE OVERLAY (White Haze) */}
            <div className={`absolute inset-0 bg-white/50 backdrop-blur-[1px] transition-opacity duration-300 ${stage === 'TEARING' ? 'opacity-0' : 'animate-ghost'}`}></div>

            {/* 2. CENTER DIALOG (Like old Windows/Office Loading) */}
            {stage !== 'FINISHING' && (
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[400px] bg-[#f0f0f0] border border-gray-400 shadow-[2px_2px_10px_rgba(0,0,0,0.2)] p-1 flex flex-col font-sans select-none animate-in zoom-in-95 duration-200">
                    {/* Title Bar */}
                    <div className="bg-white px-2 py-1 flex justify-between items-center mb-4 border border-gray-300 bg-gradient-to-b from-white to-[#e3e3e3]">
                        <span className="text-xs font-bold text-gray-700">Microsoft Excel</span>
                        <div className="flex gap-1">
                            <div className="w-3 h-3 bg-red-400 rounded-sm opacity-50"></div>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="px-4 pb-4 flex items-start gap-4">
                        <Loader2 className="animate-spin text-[#217346]" size={32} />
                        <div className="flex-1">
                            <div className="text-sm text-gray-800 mb-2">正在处理第 {day} 天的数据...</div>
                            <div className="text-xs text-gray-500 mb-3">这可能需要几秒钟时间。请勿关闭浏览器。</div>
                            
                            {/* Progress Bar */}
                            <div className="w-full h-4 bg-white border border-gray-400 shadow-inner p-[1px]">
                                <div className="h-full bg-[#217346] w-full animate-[progress-indet_2s_linear_infinite]"></div>
                            </div>
                        </div>
                    </div>

                    {/* Footer Button (Fake) */}
                    <div className="flex justify-center pb-2">
                        <button className="px-6 py-1 border border-gray-400 bg-[#e1e1e1] text-xs text-gray-500 rounded-sm cursor-not-allowed shadow-sm" disabled>
                            取消
                        </button>
                    </div>
                </div>
            )}

            {/* 3. SCAN LINE (The Refresh Effect) */}
            {stage === 'COMPUTING' && (
                <div className="absolute left-0 w-full h-2 bg-[#217346] shadow-[0_0_20px_#217346] z-50 animate-scan-line opacity-0 pointer-events-none"></div>
            )}

            {/* 4. EXCEL STATUS BAR (Bottom) */}
            <div className="absolute bottom-0 left-0 w-full h-6 bg-[#217346] text-white text-xs flex items-center px-2 justify-between border-t border-[#1e6b41] shadow-lg animate-status-bar z-[10000]">
                <div className="flex items-center gap-4">
                    <span className="font-bold uppercase tracking-wider w-20">{stage === 'FINISHING' ? 'READY' : 'CALCULATE'}</span>
                    <span className="flex items-center gap-2 border-l border-white/20 pl-4">
                        {stage === 'FINISHING' ? <Check size={12}/> : <Calculator size={12} className="animate-pulse"/>}
                        <span className="font-mono">{statusText}</span>
                    </span>
                </div>
                <div className="flex gap-4 opacity-80">
                    <span>NUM</span>
                    <span>CAPS</span>
                    <span>SCRL</span>
                </div>
            </div>

            {/* 5. FINISH FLASH */}
            {stage === 'FINISHING' && (
                <div className="absolute inset-0 bg-green-500/10 pointer-events-none animate-out fade-out duration-500"></div>
            )}
        </div>
    );
};
