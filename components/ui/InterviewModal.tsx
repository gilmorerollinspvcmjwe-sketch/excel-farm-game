
import React, { useState, useEffect, useRef } from 'react';
import { WorkerData, AIProvider, ResourceState } from '../../types';
import { Avatar } from './Avatar';
import { generateWorkerResume, generateInterviewScript } from '../../services/geminiService';
import { MessageSquare, User, CheckCircle, XCircle, FileText, Loader2, Sparkles, Coins, Users, Quote, Tag, Dna } from 'lucide-react';
import { TRAITS, PERSONALITY_DEFS } from '../../data/traits';

interface InterviewModalProps {
    worker: WorkerData;
    resources: ResourceState;
    aiProvider: AIProvider;
    onClose: () => void;
    onHire: (workerId: string) => void;
    onReject: () => void;
    onSaveScript?: (workerId: string, script: { speaker: string; text: string }[]) => void;
}

type InterviewState = 'LOADING_BIO' | 'LOADING_CHAT' | 'PLAYING_CHAT' | 'DECISION';

interface DialogueLine {
    speaker: string;
    text: string;
}

const LOADING_TIPS = [
    "正在接入泛银河猎头网络...",
    "正在核实该员工的种地资格证...",
    "检测到该员工曾有摸鱼前科，正在深入挖掘...",
    "正在分析其过往的薪资流水...",
    "正在通过量子纠缠获取前东家评价...",
    "正在计算该员工的生辰八字与农场是否相合...",
    "服务器正在泡咖啡，请稍候..."
];

export const InterviewModal: React.FC<InterviewModalProps> = ({ worker, resources, aiProvider, onClose, onHire, onReject, onSaveScript }) => {
    const [state, setState] = useState<InterviewState>('LOADING_BIO');
    const [resumeData, setResumeData] = useState<any>(null);
    const [script, setScript] = useState<DialogueLine[]>([]);
    const [displayLines, setDisplayLines] = useState<DialogueLine[]>([]);
    const [currentLineIndex, setCurrentLineIndex] = useState(0);
    const [typingText, setTypewriterText] = useState("");
    const [currentLoadingTip, setCurrentLoadingTip] = useState(LOADING_TIPS[0]);
    
    // Auto-scroll ref
    const chatEndRef = useRef<HTMLDivElement>(null);

    // Hiring Constraints
    const canAfford = resources.gold >= worker.recruitCost;
    const hasHousing = resources.population < resources.maxPopulation;
    const canHire = canAfford && hasHousing;

    // Loading Tip Cycle
    useEffect(() => {
        if (state === 'LOADING_BIO') {
            let i = 0;
            const interval = setInterval(() => {
                i = (i + 1) % LOADING_TIPS.length;
                setCurrentLoadingTip(LOADING_TIPS[i]);
            }, 2500);
            return () => clearInterval(interval);
        }
    }, [state]);

    // 1. Initial Load: Bio (Resume)
    useEffect(() => {
        const loadBio = async () => {
            // If already has bio, skip
            if (worker.profile?.bio) {
                setResumeData(worker.profile.bio);
                setState('LOADING_CHAT');
                return;
            }

            // Generate
            const bio = await generateWorkerResume(worker, aiProvider);
            setResumeData(bio);
            // Local update (shallow) for display
            if (worker.profile) {
                worker.profile.bio = bio;
            }
            
            setState('LOADING_CHAT');
        };
        loadBio();
    }, [worker, aiProvider]);

    // 2. Load Chat Script (With Cache Check)
    useEffect(() => {
        if (state === 'LOADING_CHAT') {
            const loadChat = async () => {
                // Check cache first
                if (worker.profile?.interviewScript) {
                    setScript(worker.profile.interviewScript);
                    setState('PLAYING_CHAT');
                    return;
                }

                // Generate new
                const lines = await generateInterviewScript(worker, aiProvider);
                setScript(lines);
                
                // Save if prop provided
                if (onSaveScript) {
                    onSaveScript(worker.id, lines);
                }
                
                setState('PLAYING_CHAT');
            };
            loadChat();
        }
    }, [state, worker, aiProvider, onSaveScript]);

    // 3. Play Chat (Typewriter)
    useEffect(() => {
        if (state === 'PLAYING_CHAT') {
            if (currentLineIndex >= script.length) {
                setState('DECISION');
                return;
            }

            const line = script[currentLineIndex];
            let charIndex = 0;
            setTypewriterText("");

            const timer = setInterval(() => {
                setTypewriterText(line.text.slice(0, charIndex + 1));
                charIndex++;
                if (charIndex > line.text.length) {
                    clearInterval(timer);
                    // Wait a bit then next line
                    setTimeout(() => {
                        setDisplayLines(prev => [...prev, line]);
                        setCurrentLineIndex(prev => prev + 1);
                        setTypewriterText("");
                    }, 800); 
                }
            }, 25); // Faster typing

            return () => clearInterval(timer);
        }
    }, [state, currentLineIndex, script]);

    // Auto scroll
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [displayLines, typingText]);

    const handleSkip = () => {
        setDisplayLines(script);
        setState('DECISION');
    };

    // Use extremely high z-index and fixed inset to ensure it's on top
    return (
        <div className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-md flex items-center justify-center font-sans animate-in fade-in duration-300">
            <div className="bg-white w-[940px] h-[640px] rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.5)] flex overflow-hidden border-4 border-white animate-in zoom-in-95 pointer-events-auto">
                
                {/* LEFT: Resume Panel */}
                <div className="w-[320px] bg-slate-50 border-r border-slate-200 p-8 flex flex-col overflow-y-auto custom-scrollbar shadow-inner">
                    <div className="flex flex-col items-center mb-6">
                        <div className="relative">
                            <Avatar worker={worker} size={110} className="shadow-xl mb-4 rounded-3xl ring-4 ring-white" />
                            <div className="absolute -bottom-1 -right-1 bg-green-500 w-5 h-5 rounded-full border-4 border-white shadow-sm"></div>
                        </div>
                        <h2 className="text-2xl font-black text-slate-800">{worker.name}</h2>
                        <div className="flex gap-2 mt-2">
                            <span className="text-[10px] font-black px-2 py-1 bg-indigo-600 text-white rounded-md shadow-sm uppercase tracking-widest">{worker.rarity}</span>
                            <span className="text-[10px] font-bold px-2 py-1 bg-slate-200 text-slate-600 rounded-md uppercase">{worker.personality}</span>
                        </div>
                    </div>

                    {/* NEW SECTION: Static Details (Always visible) */}
                    <div className="space-y-4 mb-6 border-b border-slate-200 pb-6 animate-in fade-in slide-in-from-left-2">
                        <div className="grid grid-cols-2 gap-4 text-xs">
                            <div className="bg-white p-2 rounded border border-slate-200">
                                <div className="text-[10px] text-slate-400 mb-1">性别/年龄</div>
                                <div className="font-bold text-slate-700">{worker.gender} / {worker.age}岁</div>
                            </div>
                            <div className="bg-white p-2 rounded border border-slate-200">
                                <div className="text-[10px] text-slate-400 mb-1">期望薪资</div>
                                <div className="font-bold text-amber-600">${worker.recruitCost}</div>
                            </div>
                        </div>

                        <div>
                            <div className="text-[10px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1">
                                <Dna size={12}/> 性格特征
                            </div>
                            <div className="text-xs bg-slate-100 p-2 rounded border border-slate-200 text-slate-600 leading-relaxed italic">
                                {PERSONALITY_DEFS[worker.personality]?.description || "普通的性格。"}
                            </div>
                        </div>

                        <div>
                            <div className="text-[10px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1">
                                <Tag size={12}/> 天赋标签
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {worker.traits && worker.traits.length > 0 ? (
                                    worker.traits.map(tid => {
                                        const t = TRAITS[tid];
                                        return t ? (
                                            <span key={tid} className={`text-[10px] px-2 py-0.5 rounded border font-bold ${t.color}`}>
                                                {t.name}
                                            </span>
                                        ) : null;
                                    })
                                ) : (
                                    <span className="text-xs text-slate-300">无特殊天赋</span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex-1 space-y-5">
                        {state === 'LOADING_BIO' ? (
                            <div className="flex flex-col items-center justify-center py-4 text-slate-400 gap-3">
                                <Loader2 className="animate-spin text-indigo-500" size={24}/>
                                <div className="text-xs font-bold animate-pulse uppercase tracking-widest text-center px-4 leading-relaxed h-12 flex items-center">
                                    {currentLoadingTip}
                                </div>
                            </div>
                        ) : (
                            <div className="animate-in slide-in-from-left-4 duration-500 space-y-6">
                                 <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative">
                                    <Quote size={12} className="text-indigo-200 absolute top-2 left-2"/>
                                    <div className="text-[10px] font-black text-slate-400 uppercase mb-2 ml-4">座右铭</div>
                                    <div className="text-sm font-serif-sc italic text-slate-700 pl-4 leading-relaxed">“{resumeData?.motto || "..."}”</div>
                                 </div>
                                 
                                 <div>
                                    <div className="text-[10px] font-black text-slate-400 uppercase mb-3 flex items-center gap-2 px-1">
                                        <FileText size={12} className="text-indigo-500"/> 过往履历
                                    </div>
                                    <div className="space-y-3">
                                        {resumeData?.pastJobs?.map((job: any, idx: number) => (
                                            <div key={idx} className="bg-white p-3 rounded-lg border border-slate-100 shadow-sm">
                                                <div className="font-bold text-slate-800 text-xs">{job.company}</div>
                                                <div className="text-[10px] text-indigo-500 font-bold mb-1">{job.title} <span className="text-slate-300 font-normal">| {job.duration}</span></div>
                                                <div className="text-[10px] text-slate-500 leading-relaxed italic line-clamp-2">“{job.desc}”</div>
                                            </div>
                                        ))}
                                        {(!resumeData?.pastJobs || resumeData.pastJobs.length === 0) && <div className="text-xs text-slate-300 italic px-1">档案库空空如也</div>}
                                    </div>
                                 </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* RIGHT: Interview Room */}
                <div className="flex-1 flex flex-col bg-[#f8fafc] relative">
                    {/* Header */}
                    <div className="h-16 border-b border-slate-200 flex items-center justify-between px-8 bg-white/80 backdrop-blur-md z-10">
                        <div className="font-black text-slate-700 flex items-center gap-3 tracking-widest uppercase text-sm">
                            <div className="p-1.5 bg-blue-500 rounded-lg text-white shadow-blue-200 shadow-lg"><MessageSquare size={16}/></div>
                            面试现场 / INTERVIEW ROOM
                        </div>
                        {(state === 'PLAYING_CHAT' || state === 'LOADING_CHAT') && (
                            <button onClick={handleSkip} className="text-[10px] font-bold text-slate-400 hover:text-blue-600 uppercase tracking-widest flex items-center gap-1 transition-colors">
                                跳过对话 <SkipForward size={10}/>
                            </button>
                        )}
                    </div>

                    {/* Chat Area */}
                    <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar scroll-smooth">
                        {state === 'LOADING_CHAT' && (
                             <div className="flex flex-col items-center gap-4 text-slate-400 justify-center mt-32">
                                 <Sparkles className="animate-spin text-blue-400" size={32}/>
                                 <span className="text-xs font-black uppercase tracking-[0.2em] animate-pulse">正在生成情境对话...</span>
                             </div>
                        )}

                        {displayLines.map((line, idx) => (
                            <div key={idx} className={`flex gap-4 animate-in slide-in-from-bottom-2 duration-300 ${line.speaker === 'BOSS' ? 'flex-row-reverse' : ''}`}>
                                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-lg transition-transform hover:scale-105 ${line.speaker === 'BOSS' ? 'bg-slate-900 text-white' : 'bg-white text-indigo-600 border border-indigo-100'}`}>
                                    {line.speaker === 'BOSS' ? <User size={20}/> : <User size={20}/>}
                                </div>
                                <div className={`max-w-[75%] p-4 rounded-2xl text-sm leading-relaxed shadow-sm relative ${line.speaker === 'BOSS' ? 'bg-slate-800 text-white rounded-tr-none' : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'}`}>
                                    <div className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-1.5">{line.speaker}</div>
                                    <div className="font-medium">{line.text}</div>
                                    {/* Bubble Triangle */}
                                    <div className={`absolute top-0 w-4 h-4 transform ${line.speaker === 'BOSS' ? 'bg-slate-800 -right-2 rotate-45' : 'bg-white border-l border-t border-slate-200 -left-2 rotate-[-45deg]'}`}></div>
                                </div>
                            </div>
                        ))}

                        {/* Typing Bubble */}
                        {state === 'PLAYING_CHAT' && script[currentLineIndex] && (
                            <div className={`flex gap-4 animate-in fade-in duration-200 ${script[currentLineIndex].speaker === 'BOSS' ? 'flex-row-reverse' : ''}`}>
                                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 animate-pulse ${script[currentLineIndex].speaker === 'BOSS' ? 'bg-slate-900 text-white' : 'bg-white text-indigo-600 border border-indigo-100'}`}>
                                    <User size={20}/>
                                </div>
                                <div className={`max-w-[75%] p-4 rounded-2xl text-sm leading-relaxed shadow-sm relative ${script[currentLineIndex].speaker === 'BOSS' ? 'bg-slate-800 text-white rounded-tr-none' : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'}`}>
                                    <div className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-1.5">{script[currentLineIndex].speaker}</div>
                                    <div className="font-medium italic">{typingText}<span className="animate-pulse inline-block w-1.5 h-4 bg-current ml-1 align-middle"></span></div>
                                </div>
                            </div>
                        )}
                        <div ref={chatEndRef} className="h-4" />
                    </div>

                    {/* Footer Actions */}
                    <div className="h-28 border-t border-slate-200 bg-white p-6 flex flex-col justify-center gap-3 shadow-[0_-10px_30px_rgba(0,0,0,0.02)]">
                        {state === 'DECISION' || resumeData?.isFallback ? (
                            <>
                                {/* Error Messages */}
                                {!canHire && (
                                    <div className="flex justify-center gap-6 text-[10px] font-black uppercase tracking-widest text-red-500 mb-1 animate-bounce">
                                        {!canAfford && <span className="flex items-center gap-1.5 bg-red-50 px-2 py-1 rounded border border-red-100"><Coins size={12}/> 资金短缺 (需 ${worker.recruitCost})</span>}
                                        {!hasHousing && <span className="flex items-center gap-1.5 bg-red-50 px-2 py-1 rounded border border-red-100"><Users size={12}/> 职工宿舍已满</span>}
                                    </div>
                                )}
                                
                                <div className="flex justify-between items-center gap-6">
                                    <button 
                                        onClick={onReject}
                                        className="flex-1 py-3.5 bg-slate-100 text-slate-500 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 hover:text-slate-700 transition-all flex items-center justify-center gap-2 border border-slate-200"
                                    >
                                        <XCircle size={18}/> 暂时婉拒
                                    </button>
                                    <button 
                                        onClick={() => onHire(worker.id)}
                                        disabled={!canHire}
                                        className={`flex-1 py-3.5 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-lg active:scale-95
                                            ${canHire ? 'bg-[#217346] text-white hover:bg-[#1a5c38] shadow-green-100' : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'}
                                        `}
                                    >
                                        <CheckCircle size={18}/> 签署雇佣合同 (${worker.recruitCost})
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="w-full text-center text-[10px] font-black text-slate-300 uppercase tracking-[0.3em] flex items-center justify-center gap-3">
                                <div className="h-px w-20 bg-slate-100"></div>
                                请耐心倾听应聘者的发言
                                <div className="h-px w-20 bg-slate-100"></div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// Helper Icon Fix
const SkipForward = (props: any) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>;
