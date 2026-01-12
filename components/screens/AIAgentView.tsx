
import React from 'react';
import { Bot, Sparkles } from 'lucide-react';

interface AIAgentViewProps {
    // Props kept for future AI logic connectivity
    workers: any[];
    resources: any;
    grid: any[];
}

export const AIAgentView: React.FC<AIAgentViewProps> = (props) => {
    return (
        <div className="flex flex-col h-full bg-[#f3f2f1]">
            <div className="bg-white border-b border-gray-300 px-4 py-2 flex gap-4">
                <div className="text-xs font-bold flex items-center gap-2 text-purple-600 border-b-2 border-purple-600 pb-1">
                    <Bot size={14}/> AI 代理人 (Agent)
                </div>
            </div>

            <div className="flex-1 overflow-hidden relative">
                <div className="flex flex-col items-center justify-center h-full text-gray-400 p-8 text-center">
                    <div className="p-6 bg-purple-50 rounded-full mb-4 shadow-inner border border-purple-100">
                        <Sparkles size={48} className="text-purple-300 animate-pulse"/>
                    </div>
                    <h2 className="text-xl font-bold text-gray-600 mb-2">AI 代理人正在初始化...</h2>
                    <p className="max-w-md text-sm text-gray-500 leading-relaxed">
                        在此页面，AI 将持续监控你的农场数据，并根据运营状况生成“红头文件”或触发叙事事件。
                        <br/>功能深度开发中 (Phase 2)。
                    </p>
                </div>
            </div>
        </div>
    );
};
