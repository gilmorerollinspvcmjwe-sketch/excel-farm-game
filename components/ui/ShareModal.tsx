
import React, { useState, useEffect, useRef } from 'react';
import { X, RefreshCw, Download, Camera } from 'lucide-react';
import { generateShareCopy } from '../../services/geminiService';
import { AIProvider } from '../../types';

interface ShareModalProps {
    screenshotUrl: string;
    onClose: () => void;
    day: number;
    gold: number;
    workers: number;
    land: number;
    aiProvider: AIProvider;
}

export const ShareModal: React.FC<ShareModalProps> = ({ screenshotUrl, onClose, day, gold, workers, land, aiProvider }) => {
    const [copyText, setCopyText] = useState("正在生成摸鱼语录...");
    const [isGenerating, setIsGenerating] = useState(false);
    const canvasRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        handleRegenerate();
    }, []);

    const handleRegenerate = async () => {
        setIsGenerating(true);
        const text = await generateShareCopy(day, gold, workers, land, aiProvider);
        setCopyText(text);
        setIsGenerating(false);
    };

    const handleDownload = async () => {
        if (!canvasRef.current) return;
        
        // Use html2canvas to capture the composed frame
        // @ts-ignore
        if (typeof html2canvas === 'undefined') {
            alert("导出模块加载中，请稍后再试...");
            return;
        }

        try {
            // @ts-ignore
            const canvas = await html2canvas(canvasRef.current, {
                useCORS: true,
                scale: 2, // High resolution
                backgroundColor: null,
            });
            
            const link = document.createElement('a');
            link.download = `Moyu_Farm_Day${day}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
        } catch (e) {
            console.error("Screenshot failed", e);
            alert("导出图片失败");
        }
    };

    return (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center animate-in fade-in">
            <button 
                onClick={onClose} 
                className="absolute top-6 right-6 text-white/70 hover:text-white transition-colors"
            >
                <X size={32}/>
            </button>

            <div className="flex flex-col gap-6 items-center">
                <div className="text-white text-xl font-bold flex items-center gap-2">
                    <Camera size={24}/> 摸鱼留念
                </div>

                {/* THE FRAME CONTAINER */}
                <div 
                    ref={canvasRef}
                    className="relative bg-[#1a1a1a] p-12 rounded-xl shadow-2xl overflow-visible border-b-8 border-[#0a0a0a]"
                    style={{
                        backgroundImage: 'radial-gradient(circle at center, #2a2a2a 0%, #111 100%)',
                        boxShadow: '0 50px 100px -20px rgba(0,0,0,0.8)'
                    }}
                >
                    {/* Monitor Stand (CSS Mockup) */}
                    <div className="absolute bottom-[-40px] left-1/2 transform -translate-x-1/2 w-32 h-10 bg-[#222] rounded-b-lg shadow-lg z-0 border-t border-gray-700"></div>
                    <div className="absolute bottom-[-50px] left-1/2 transform -translate-x-1/2 w-48 h-2 bg-[#111] rounded-full shadow-xl z-0 opacity-50"></div>

                    {/* Monitor Bezel */}
                    <div className="relative bg-black p-4 rounded-lg shadow-inner border border-gray-800 z-10 w-[720px]">
                        {/* Webcam Dot */}
                        <div className="absolute top-1.5 left-1/2 transform -translate-x-1/2 w-1.5 h-1.5 bg-[#333] rounded-full"></div>
                        
                        {/* Screen Content */}
                        <div className="relative overflow-hidden rounded border border-gray-900 bg-black aspect-video">
                            <img src={screenshotUrl} className="w-full h-full object-cover opacity-90 contrast-110 saturate-110" alt="Screen" />
                            
                            {/* Screen Glare Overlay */}
                            <div className="absolute inset-0 bg-gradient-to-tr from-white/5 to-transparent pointer-events-none"></div>
                            
                            {/* Scanlines Effect */}
                            <div className="absolute inset-0 pointer-events-none opacity-10 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')]"></div>
                        </div>

                        {/* Brand Logo */}
                        <div className="absolute bottom-1.5 left-1/2 transform -translate-x-1/2 text-[8px] font-bold text-gray-600 tracking-widest">MOYU</div>
                    </div>

                    {/* Sticky Note */}
                    <div className="absolute -bottom-4 -right-6 w-48 bg-[#fef08a] p-4 shadow-lg transform rotate-[-2deg] font-handwriting text-lg text-gray-800 leading-tight border border-yellow-200/50 z-20">
                        <div className="w-full h-4 bg-yellow-400/20 absolute top-0 left-0"></div>
                        <p className="mt-2 min-h-[60px] drop-shadow-sm">
                            {copyText}
                        </p>
                        <div className="text-[10px] text-gray-500 text-right mt-2 font-sans opacity-70">
                            — Day {day}
                        </div>
                    </div>

                    {/* Coffee Cup (Simple CSS Circle) */}
                    <div className="absolute top-[-20px] left-[-30px] w-16 h-16 bg-white rounded-full shadow-xl flex items-center justify-center border-4 border-gray-100 z-20">
                        <div className="w-12 h-12 bg-[#3e2723] rounded-full border-2 border-[#d7ccc8] opacity-90"></div>
                        <div className="absolute -right-3 w-6 h-8 border-4 border-gray-100 rounded-r-lg"></div>
                    </div>
                </div>

                {/* Controls */}
                <div className="flex gap-4">
                    <button 
                        onClick={handleRegenerate} 
                        disabled={isGenerating}
                        className="px-6 py-2 bg-white/10 text-white rounded-full hover:bg-white/20 transition-colors flex items-center gap-2 text-sm backdrop-blur-sm"
                    >
                        <RefreshCw size={16} className={isGenerating ? "animate-spin" : ""}/> 换个文案
                    </button>
                    <button 
                        onClick={handleDownload}
                        className="px-8 py-2 bg-green-600 text-white rounded-full hover:bg-green-700 transition-colors flex items-center gap-2 font-bold shadow-lg shadow-green-900/20"
                    >
                        <Download size={16}/> 保存照片
                    </button>
                </div>
            </div>
        </div>
    );
};
