
import React, { useState } from 'react';
import { Layers, Check, Palette } from 'lucide-react';

interface SidebarZoneEditorProps {
    selectedCount: number;
    onCreateZone: (name: string, color: string) => void;
}

export const SidebarZoneEditor: React.FC<SidebarZoneEditorProps> = ({ selectedCount, onCreateZone }) => {
    const [name, setName] = useState('');
    const [color, setColor] = useState('#217346');

    const colors = [
        '#217346', // Green
        '#d97706', // Amber
        '#2563eb', // Blue
        '#9333ea', // Purple
        '#dc2626', // Red
        '#0d9488', // Teal
        '#4b5563', // Gray
        '#ec4899', // Pink
    ];

    const handleSubmit = () => {
        if (name.trim()) {
            onCreateZone(name, color);
            setName(''); // Reset
        }
    };

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center gap-3 text-indigo-700 font-bold border-b border-indigo-100 pb-2">
                <Layers size={20}/>
                区域规划工具
            </div>

            <div className="bg-indigo-50 border border-indigo-200 rounded p-3 text-xs text-indigo-800">
                已选中 <strong>{selectedCount}</strong> 个地块。<br/>
                创建一个区域以便统一管理政策。
            </div>

            <div className="space-y-4">
                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">区域名称</label>
                    <input 
                        type="text" 
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="例如：第一工业园"
                        className="w-full p-2 border border-gray-300 rounded text-sm focus:border-indigo-500 outline-none"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-1"><Palette size={12}/> 标识颜色</label>
                    <div className="flex flex-wrap gap-2">
                        {colors.map(c => (
                            <button
                                key={c}
                                onClick={() => setColor(c)}
                                className={`w-6 h-6 rounded-full border-2 transition-all ${color === c ? 'border-gray-600 scale-110' : 'border-transparent hover:scale-105'}`}
                                style={{ backgroundColor: c }}
                            />
                        ))}
                    </div>
                </div>

                <button 
                    onClick={handleSubmit}
                    disabled={!name.trim()}
                    className="w-full py-2 bg-indigo-600 text-white rounded font-bold shadow-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
                >
                    <Check size={16}/> 确认划定区域
                </button>
            </div>
            
            <div className="text-[10px] text-gray-400 italic text-center">
                提示：在地图下方切换视图模式可查看区域覆盖范围。
            </div>
        </div>
    );
};
