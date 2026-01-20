
import React, { useState, useEffect, useRef } from 'react';

export const BossModeOverlay: React.FC = () => {
    const [image, setImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const saved = localStorage.getItem('BOSS_MODE_IMG');
        if (saved) setImage(saved);
    }, []);

    const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
            const result = evt.target?.result as string;
            try {
                localStorage.setItem('BOSS_MODE_IMG', result);
                setImage(result);
            } catch (err) {
                alert("图片太大，无法缓存。请尝试截图更小的区域或压缩图片。");
            }
        };
        reader.readAsDataURL(file);
    };

    const clearImage = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (confirm("清除自定义掩护图？")) {
            localStorage.removeItem('BOSS_MODE_IMG');
            setImage(null);
        }
    }

    if (image) {
        return (
            <div className="fixed inset-0 z-[9999] bg-black cursor-none">
                <img src={image} className="w-full h-full object-cover" alt="Work" />
                {/* Hidden clickable area to clear/reset in top-left corner */}
                <div 
                    className="absolute top-0 left-0 w-20 h-20 cursor-default opacity-0 hover:opacity-100 flex items-start justify-start p-2"
                    title="右键点击清除自定义图片"
                    onContextMenu={clearImage}
                >
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-[9999] bg-white text-black font-sans text-xs flex flex-col select-none cursor-default">
            {/* Fake Title Bar */}
            <div className="h-8 bg-[#217346] flex items-center px-4 justify-between">
                <div className="text-white font-bold flex items-center gap-4">
                    <span>AutoSave</span>
                    <span>OFF</span>
                    <span className="opacity-50">|</span>
                    <span>Annual_Report_2024_Q3_Final_v2.xlsx</span>
                </div>
                <div className="flex gap-2">
                    <div className="w-3 h-1 bg-white opacity-50"></div>
                    <div className="w-3 h-3 border border-white opacity-50"></div>
                    <div className="w-3 h-3 bg-white opacity-50"></div>
                </div>
            </div>
            
            {/* Fake Ribbon */}
            <div className="flex flex-col border-b border-gray-300 bg-[#f3f2f1]">
                <div className="flex px-2 pt-1 gap-4 text-gray-700">
                    <span className="border-b-2 border-transparent hover:border-[#217346] cursor-pointer px-2 py-1">File</span>
                    <span className="border-b-2 border-[#217346] text-[#217346] font-bold px-2 py-1 bg-white rounded-t">Home</span>
                    <span className="border-b-2 border-transparent hover:border-[#217346] cursor-pointer px-2 py-1">Insert</span>
                    <span 
                        className="border-b-2 border-transparent hover:border-[#217346] cursor-pointer px-2 py-1 text-blue-600"
                        onClick={() => fileInputRef.current?.click()}
                        title="上传自定义掩护截图 (Upload Screenshot)"
                    >
                        Data (上传掩护)
                    </span>
                    <span className="border-b-2 border-transparent hover:border-[#217346] cursor-pointer px-2 py-1">Review</span>
                    <span className="border-b-2 border-transparent hover:border-[#217346] cursor-pointer px-2 py-1">View</span>
                </div>
                <div className="h-24 bg-[#f3f2f1] flex items-center px-4 gap-2 border-t border-gray-300">
                    {/* Fake Toolbar Icons */}
                    <div className="w-16 h-16 bg-gray-200 rounded border border-gray-300 flex items-center justify-center text-gray-400">Paste</div>
                    <div className="w-16 h-16 bg-gray-200 rounded border border-gray-300 flex items-center justify-center text-gray-400">Cut</div>
                    <div className="w-px h-16 bg-gray-300 mx-2"></div>
                    <div className="flex flex-col gap-1">
                        <div className="w-32 h-4 bg-white border border-gray-300"></div>
                        <div className="w-32 h-4 bg-white border border-gray-300"></div>
                        <div className="w-32 h-4 bg-white border border-gray-300"></div>
                    </div>
                </div>
                <div className="h-6 bg-white border-t border-gray-300 flex items-center px-2">
                    <span className="font-bold text-gray-500 mr-2">A1</span>
                    <div className="w-px h-4 bg-gray-300 mx-2"></div>
                    <div className="flex-1 bg-white px-2">Cost Breakdown Overview</div>
                </div>
            </div>

            {/* Fake Grid */}
            <div className="flex-1 overflow-hidden bg-white grid grid-cols-[40px_1fr]">
                {/* Row Headers */}
                <div className="bg-[#f3f2f1] border-r border-gray-300 flex flex-col text-center text-gray-500">
                    {[...Array(40)].map((_, i) => (
                        <div key={i} className="h-6 border-b border-gray-300 leading-6">{i + 1}</div>
                    ))}
                </div>
                {/* Cells */}
                <div className="overflow-auto bg-white relative custom-scrollbar">
                    <div className="grid grid-cols-12 w-[2000px]">
                        {/* Col Headers */}
                        {['A','B','C','D','E','F','G','H','I','J','K','L'].map(c => (
                            <div key={c} className="h-6 bg-[#f3f2f1] border-b border-r border-gray-300 text-center font-bold text-gray-600 leading-6">{c}</div>
                        ))}
                        {/* Content Mock */}
                        <div className="col-span-12 grid grid-cols-12 auto-rows-[24px]">
                            {/* Row 1 */}
                            <div className="border-r border-b border-gray-200 px-2 font-bold bg-gray-50">Category</div>
                            <div className="border-r border-b border-gray-200 px-2 font-bold text-right bg-gray-50">Q1 Actual</div>
                            <div className="border-r border-b border-gray-200 px-2 font-bold text-right bg-gray-50">Q2 Actual</div>
                            <div className="border-r border-b border-gray-200 px-2 font-bold text-right bg-gray-50">Q3 Actual</div>
                            <div className="border-r border-b border-gray-200 px-2 font-bold text-right bg-gray-50">Q4 Proj</div>
                            <div className="col-span-7 border-b border-gray-200"></div>

                            {/* Row 2 */}
                            <div className="border-r border-b border-gray-200 px-2">Operational Revenue</div>
                            <div className="border-r border-b border-gray-200 px-2 text-right">1,240,500</div>
                            <div className="border-r border-b border-gray-200 px-2 text-right">1,350,200</div>
                            <div className="border-r border-b border-gray-200 px-2 text-right">1,100,800</div>
                            <div className="border-r border-b border-gray-200 px-2 text-right">1,450,000</div>
                            <div className="col-span-7 border-b border-gray-200"></div>

                            {/* Row 3 */}
                            <div className="border-r border-b border-gray-200 px-2">Cost of Goods Sold</div>
                            <div className="border-r border-b border-gray-200 px-2 text-right text-red-600">(450,000)</div>
                            <div className="border-r border-b border-gray-200 px-2 text-right text-red-600">(480,000)</div>
                            <div className="border-r border-b border-gray-200 px-2 text-right text-red-600">(420,000)</div>
                            <div className="border-r border-b border-gray-200 px-2 text-right text-red-600">(500,000)</div>
                            <div className="col-span-7 border-b border-gray-200"></div>

                            {/* More filler rows */}
                            {[...Array(30)].map((_, i) => (
                                <React.Fragment key={i}>
                                    <div className="border-r border-b border-gray-200 px-2">{['Logistics', 'Marketing', 'R&D', 'Admin', 'Legal', 'Taxes', 'Amortization', 'Interest'][i % 8] || ''}</div>
                                    <div className="border-r border-b border-gray-200 px-2 text-right">{Math.floor(Math.random() * 100000).toLocaleString()}</div>
                                    <div className="border-r border-b border-gray-200 px-2 text-right">{Math.floor(Math.random() * 100000).toLocaleString()}</div>
                                    <div className="border-r border-b border-gray-200 px-2 text-right">{Math.floor(Math.random() * 100000).toLocaleString()}</div>
                                    <div className="border-r border-b border-gray-200 px-2 text-right">{Math.floor(Math.random() * 100000).toLocaleString()}</div>
                                    <div className="col-span-7 border-b border-gray-200"></div>
                                </React.Fragment>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="h-6 bg-[#f3f2f1] border-t border-gray-300 flex items-center px-4 justify-between">
                <div className="flex gap-4">
                    <span className="text-green-700 font-bold">Ready</span>
                </div>
                <div className="flex gap-4">
                    <span>100%</span>
                </div>
            </div>

            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleUpload} 
                className="hidden" 
                accept="image/*"
            />
        </div>
    );
};
