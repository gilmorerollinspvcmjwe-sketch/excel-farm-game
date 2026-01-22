
import React, { useState, useEffect, useRef } from 'react';
import { IconSheet } from '../Icons';
import { Play, Users, Cpu, Settings, Cloud, LogOut, Mail, Loader2, CheckCircle, ArrowRight, KeyRound, RefreshCw, Save, Trash2, Calendar, Coins, Clock, Upload, GraduationCap, ChevronDown } from 'lucide-react';
import { AIProvider } from '../../types';
import { signInWithEmail, verifyEmailOtp, signOut } from '../../services/authService';
import { loadSaveFromCloud, deleteSaveFromCloud } from '../../services/saveService';
import { useGameInit } from '../../hooks/useGameInit'; // Import to access startTutorial if we pass it down

interface MainMenuProps {
  onNewGame: () => void;
  onLoadGame: (saveData: any) => void;
  version: string;
  aiProvider: AIProvider;
  setAIProvider: (p: AIProvider) => void;
  onMultiplayer: () => void;
  userEmail?: string | null; 
  userId?: string; 
  onStartTutorial: (scriptId: string) => void; // New Prop
}

export const MainMenu: React.FC<MainMenuProps> = ({ onNewGame, onLoadGame, version, aiProvider, setAIProvider, onMultiplayer, userEmail, userId, onStartTutorial }) => {
  const [showLogin, setShowLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [step, setStep] = useState<'EMAIL' | 'OTP'>('EMAIL'); 
  const [errorMsg, setErrorMsg] = useState('');
  
  // Tutorial Menu State
  const [showTutorialMenu, setShowTutorialMenu] = useState(false);

  // Save State
  const [hasSave, setHasSave] = useState(false);
  const [saveMeta, setSaveMeta] = useState<{ day: number, gold: number, time: string } | null>(null);
  const [isLoadingSave, setIsLoadingSave] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
      if (userEmail && userId) {
          checkCloudSave();
      }
  }, [userEmail, userId]);

  const checkCloudSave = async () => {
      if (!userId) return;
      setIsLoadingSave(true);
      const res = await loadSaveFromCloud(userId);
      if (res.success && res.data) {
          setHasSave(true);
          setSaveMeta({
              day: res.data.day || 1,
              gold: res.data.resources?.gold || 0,
              time: res.updatedAt ? new Date(res.updatedAt).toLocaleString() : '未知时间'
          });
      }
      setIsLoadingSave(false);
  };

  const handleContinue = async () => {
      if (!userId) return;
      setIsLoadingSave(true);
      const res = await loadSaveFromCloud(userId);
      if (res.success && res.data) {
          onLoadGame(res.data);
      }
      setIsLoadingSave(false);
  };

  const handleDeleteSave = async () => {
      if (!userId || !confirm("确定要删除云端存档吗？此操作无法撤销。")) return;
      setIsLoadingSave(true);
      const res = await deleteSaveFromCloud(userId);
      if (res.success) {
          setHasSave(false);
          setSaveMeta(null);
      }
      setIsLoadingSave(false);
  };

  const handleSendCode = async () => {
      if (!email.includes('@')) {
          setErrorMsg("请输入有效的邮箱地址");
          return;
      }
      setIsSending(true);
      setErrorMsg('');
      
      const { error } = await signInWithEmail(email);
      setIsSending(false);
      
      if (!error) {
          setStep('OTP');
      } else {
          setErrorMsg(error.message);
      }
  };

  const handleVerifyCode = async () => {
      if (otp.length < 6) {
          setErrorMsg("验证码格式错误");
          return;
      }
      setIsSending(true);
      setErrorMsg('');

      const { data, error } = await verifyEmailOtp(email, otp);
      setIsSending(false);

      if (!error) {
          setShowLogin(false);
      } else {
          setErrorMsg("验证失败: " + error.message);
      }
  };

  const handleLogout = async () => {
      await signOut();
      window.location.reload(); 
  };

  const handleResetIdentity = () => {
      if (confirm("确定要重置本地身份吗？\n这将清除你的游客 ID 和本地进度，并生成一个新的 ID。\n（用于在同一浏览器模拟多人联机）")) {
          localStorage.removeItem('EXCEL_FARM_PLAYER_ID');
          localStorage.removeItem('EXCEL_FARM_GAME_SAVE');
          window.location.reload();
      }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
          try {
              const json = JSON.parse(event.target?.result as string);
              if (json.grid && json.resources) {
                  onLoadGame(json);
              } else {
                  alert("无效的存档文件格式。");
              }
          } catch (error) {
              alert("读取存档失败。");
          }
      };
      reader.readAsText(file);
  };

  const resetModal = () => {
      setShowLogin(false);
      setStep('EMAIL');
      setOtp('');
      setErrorMsg('');
  };

  return (
    <div className="flex h-screen w-screen bg-[#f3f2f1] items-center justify-center font-sans">
      <div className="bg-white shadow-xl w-[850px] h-[550px] flex flex-col border border-gray-300 relative rounded-lg overflow-hidden">
        
        {/* HEADER */}
        <div className="bg-[#217346] h-14 flex items-center px-4 text-white font-bold justify-between shadow-md z-10">
          <div className="flex items-center gap-2 text-lg">
            <IconSheet /> 
            <span>摸鱼农场</span>
            <span className="text-xs opacity-60 font-normal border-l border-white/30 pl-2 ml-1">电子表格版</span>
          </div>
          
          <div className="flex items-center gap-4">
              {/* AI Selector */}
              <div className="flex bg-black/20 rounded px-2 py-1 items-center gap-2 border border-white/10">
                  <Cpu size={12} className="opacity-70"/>
                  <select 
                      value={aiProvider} 
                      onChange={(e) => setAIProvider(e.target.value as AIProvider)}
                      className="text-xs bg-transparent text-white border-none focus:ring-0 cursor-pointer font-mono outline-none py-0"
                  >
                      <option value={AIProvider.DEEPSEEK} className="text-black">DeepSeek V3 (Rec)</option>
                      <option value={AIProvider.QWEN} className="text-black">Qwen Plus (Aliyun)</option>
                      <option value={AIProvider.GEMINI} className="text-black">Google Gemini 2.0</option>
                  </select>
              </div>

              {/* Login Status (Top Right) */}
              {userEmail ? (
                  <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded text-xs transition-colors hover:bg-white/20">
                      <span className="font-bold">{userEmail.split('@')[0]}</span>
                      <button onClick={handleLogout} className="ml-1 text-red-200 hover:text-white" title="登出"><LogOut size={12}/></button>
                  </div>
              ) : (
                  <button 
                    onClick={() => setShowLogin(true)} 
                    className="flex items-center gap-1 bg-white text-[#217346] px-3 py-1.5 rounded text-xs font-bold shadow-sm hover:bg-gray-100 transition-colors"
                  >
                      <Cloud size={12}/> 登录
                  </button>
              )}
          </div>
        </div>

        <div className="flex flex-1 relative">
          {/* Login Modal Overlay */}
          {showLogin && (
              <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center backdrop-blur-sm animate-in fade-in p-4">
                  <div className="bg-white p-8 rounded-xl shadow-2xl w-[360px] border border-gray-200 relative animate-in zoom-in-95">
                      <button onClick={resetModal} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><Settings size={16} className="rotate-45"/></button>
                      
                      <div className="flex flex-col items-center mb-6">
                          <div className="p-4 bg-green-100 text-green-700 rounded-full mb-4 shadow-inner">
                              {step === 'EMAIL' ? <Mail size={28}/> : <KeyRound size={28}/>}
                          </div>
                          <h3 className="text-xl font-bold text-gray-800">云端身份认证</h3>
                          <p className="text-xs text-gray-500 mt-2 text-center leading-relaxed">
                              {step === 'EMAIL' ? '登录以启用云存档和高级联机功能。\n请输入您的邮箱地址。' : `验证码已发送至 ${email}`}
                          </p>
                      </div>

                      {step === 'EMAIL' ? (
                          <div className="space-y-4">
                              <div>
                                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">邮箱地址 (Email)</label>
                                  <input 
                                      type="email" 
                                      placeholder="name@company.com"
                                      value={email}
                                      onChange={(e) => setEmail(e.target.value)}
                                      onKeyDown={(e) => e.key === 'Enter' && handleSendCode()}
                                      className="w-full p-3 border border-gray-300 rounded text-sm focus:border-green-500 outline-none transition-colors"
                                      autoFocus
                                  />
                              </div>
                              <button 
                                  onClick={handleSendCode} 
                                  disabled={isSending || !email}
                                  className="w-full py-3 bg-[#217346] text-white rounded font-bold text-sm hover:bg-[#1a5c38] flex items-center justify-center gap-2 disabled:opacity-50 transition-all shadow-md active:scale-95"
                              >
                                  {isSending ? <Loader2 size={16} className="animate-spin"/> : <>发送验证码 <ArrowRight size={16}/></>}
                              </button>
                          </div>
                      ) : (
                          <div className="space-y-4 animate-in slide-in-from-right-4">
                              <div>
                                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">验证码 (Code)</label>
                                  <input 
                                      type="text" 
                                      placeholder="123456"
                                      value={otp}
                                      onChange={(e) => setOtp(e.target.value)}
                                      onKeyDown={(e) => e.key === 'Enter' && handleVerifyCode()}
                                      className="w-full p-3 border border-gray-300 rounded text-lg focus:border-green-500 outline-none font-mono tracking-[0.5em] text-center transition-colors"
                                      maxLength={8}
                                      autoFocus
                                  />
                              </div>
                              <button 
                                  onClick={handleVerifyCode} 
                                  disabled={isSending || otp.length < 6}
                                  className="w-full py-3 bg-blue-600 text-white rounded font-bold text-sm hover:bg-blue-700 flex items-center justify-center gap-2 disabled:opacity-50 transition-all shadow-md active:scale-95"
                              >
                                  {isSending ? <Loader2 size={16} className="animate-spin"/> : "验证并登录"}
                              </button>
                              <button onClick={() => setStep('EMAIL')} className="w-full text-center text-xs text-gray-400 hover:text-gray-600 underline mt-2">
                                  返回修改邮箱
                              </button>
                          </div>
                      )}

                      {errorMsg && (
                          <div className="mt-4 p-3 bg-red-50 text-red-600 text-xs rounded border border-red-100 flex items-center gap-2 animate-pulse">
                              <CheckCircle size={14} className="rotate-45 flex-shrink-0"/> {errorMsg}
                          </div>
                      )}
                  </div>
              </div>
          )}

          {/* LEFT SIDEBAR */}
          <div className="w-[280px] bg-[#f8f9fa] p-6 space-y-3 border-r border-gray-200 flex flex-col">
            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 pl-1">游戏模式 (GAME MODES)</div>
            
            {/* NEW: TUTORIAL BUTTON */}
            <div className="relative group/tut">
                <button 
                    onClick={() => setShowTutorialMenu(!showTutorialMenu)}
                    className="w-full py-3 px-4 bg-orange-50 border border-orange-200 text-orange-800 rounded-lg hover:border-orange-400 hover:shadow-md flex items-center gap-3 transition-all text-left"
                >
                    <div className="p-2 bg-orange-100 text-orange-600 rounded-md"><GraduationCap size={20} /></div>
                    <div className="flex-1">
                        <div className="text-sm font-bold flex justify-between items-center">
                            入职培训 <ChevronDown size={14} className={`transform transition-transform ${showTutorialMenu ? 'rotate-180' : ''}`}/>
                        </div>
                        <div className="text-[10px] text-orange-600/70">新手教学关卡</div>
                    </div>
                </button>
                
                {showTutorialMenu && (
                    <div className="mt-2 ml-4 space-y-1 border-l-2 border-orange-200 pl-2 animate-in slide-in-from-top-2">
                        <button onClick={() => onStartTutorial('FARMING')} className="block w-full text-left px-3 py-2 text-xs text-gray-600 hover:bg-orange-100 hover:text-orange-800 rounded">1. 土地的艺术 (种植)</button>
                        <button onClick={() => onStartTutorial('RANCHING')} className="block w-full text-left px-3 py-2 text-xs text-gray-600 hover:bg-orange-100 hover:text-orange-800 rounded">2. 生命的循环 (养殖)</button>
                        <button onClick={() => onStartTutorial('HR')} className="block w-full text-left px-3 py-2 text-xs text-gray-600 hover:bg-orange-100 hover:text-orange-800 rounded">3. 资本的力量 (招募)</button>
                    </div>
                )}
            </div>

            <button onClick={onNewGame} className="w-full py-4 px-4 bg-white border border-gray-200 text-gray-700 rounded-lg hover:border-green-500 hover:text-green-700 hover:shadow-md flex items-center gap-3 transition-all group text-left">
              <div className="p-2 bg-green-50 text-green-600 rounded-md group-hover:bg-green-100"><Play size={20} /></div>
              <div>
                <div className="text-sm font-bold">开始新游戏</div>
                <div className="text-[10px] text-gray-400">单人经营模式</div>
              </div>
            </button>
            
            <button onClick={onMultiplayer} className="w-full py-4 px-4 bg-white border border-gray-200 text-gray-700 rounded-lg hover:border-blue-500 hover:text-blue-700 hover:shadow-md flex items-center gap-3 transition-all group text-left">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-md group-hover:bg-blue-100"><Users size={20} /></div>
              <div>
                <div className="text-sm font-bold">多人联机</div>
                <div className="text-[10px] text-gray-400">在线协作/交易 (Alpha)</div>
              </div>
            </button>

            <div className="flex-1"></div>
            
            {/* Stick Figure Farmer */}
            <div className="flex justify-center pb-2 opacity-30 hover:opacity-100 transition-opacity duration-700 select-none pointer-events-none">
                <svg width="100" height="60" viewBox="0 0 100 60" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500">
                    <path d="M10 55 H90" stroke="#cbd5e1" />
                    <circle cx="30" cy="25" r="4" />
                    <path d="M30 29 V 40" />
                    <path d="M30 40 L 25 55" />
                    <path d="M30 40 L 35 55" />
                    <path d="M30 32 L 22 38" />
                    <path d="M30 32 L 38 38" />
                    <path d="M38 38 L 48 55" />
                    <path d="M48 55 L 44 57" strokeWidth="3" />
                    <path d="M65 55 Q 65 45 60 40" className="text-green-600" stroke="currentColor" />
                    <path d="M65 55 Q 65 45 70 40" className="text-green-600" stroke="currentColor" />
                    <path d="M65 55 V 35" className="text-green-600" stroke="currentColor" />
                    <circle cx="85" cy="15" r="5" className="text-amber-400" stroke="currentColor" strokeDasharray="1 2" />
                </svg>
            </div>
            
            <div className="pt-4 border-t border-gray-200">
                <div className="flex justify-between items-end">
                    <div className="text-[10px] text-gray-400">
                        {version}<br />
                        <span className="opacity-70">模型: {aiProvider}</span>
                    </div>
                    {/* RESET ID BUTTON for Testing */}
                    <button 
                        onClick={handleResetIdentity} 
                        className="text-[9px] text-gray-400 flex items-center gap-1 hover:text-red-500 transition-colors"
                        title="用于测试：清除本地ID以模拟新玩家"
                    >
                        <RefreshCw size={10}/> 重置本地身份
                    </button>
                </div>
            </div>
          </div>

          {/* RIGHT CONTENT */}
          <div className="flex-1 p-10 flex flex-col justify-center items-start bg-[url('https://www.transparenttextures.com/patterns/graphy.png')] relative">
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white via-white/80 to-transparent pointer-events-none"></div>
            
            <div className="relative z-10 max-w-lg w-full">
                <h1 className="text-4xl font-light text-gray-800 mb-6 tracking-tight">
                    早上好，<span className="font-bold text-[#217346]">农场主</span>
                </h1>
                <p className="text-gray-500 mb-8 leading-relaxed text-sm">
                  欢迎回到摸鱼农场。这里表面上是一个枯燥的 Excel 表格，实际上却是属于你的私人天地。<br/><br/>
                  无论是独自耕耘，还是与同事（在老板眼皮底下）联机协作，这里都是你逃离 996 的最佳去处。
                </p>
                
                <div className="grid grid-cols-2 gap-4 w-full">
                  
                  {/* Save Card */}
                  <div className={`p-4 border rounded-lg shadow-sm transition-all ${hasSave ? 'bg-emerald-50 border-emerald-200 hover:shadow-md' : 'bg-white border-gray-200'}`}>
                    <div className="flex justify-between items-center mb-2">
                        <h3 className={`font-bold text-xs flex items-center gap-2 ${hasSave ? 'text-emerald-700' : 'text-gray-700'}`}>
                            {isLoadingSave ? <Loader2 size={12} className="animate-spin"/> : <Save size={12}/>} 最近存档
                        </h3>
                        {hasSave && (
                            <button onClick={handleDeleteSave} className="text-gray-400 hover:text-red-500" title="删除存档">
                                <Trash2 size={12}/>
                            </button>
                        )}
                    </div>
                    
                    {hasSave && saveMeta ? (
                        <div className="animate-in fade-in">
                            <div className="text-lg font-mono font-bold text-gray-800 flex items-center gap-2 mb-1">
                                <Calendar size={14}/> Day {saveMeta.day}
                            </div>
                            <div className="flex justify-between items-end">
                                <div className="text-xs text-gray-500 flex flex-col gap-1">
                                    <span className="flex items-center gap-1"><Coins size={10}/> ${saveMeta.gold.toLocaleString()}</span>
                                    <span className="flex items-center gap-1 text-[9px] opacity-70"><Clock size={10}/> {saveMeta.time.split(' ')[0]}</span>
                                </div>
                                <button 
                                    onClick={handleContinue}
                                    className="bg-emerald-600 text-white px-3 py-1.5 rounded text-xs font-bold shadow-sm hover:bg-emerald-700 flex items-center gap-1 transition-colors"
                                >
                                    继续 <ArrowRight size={12}/>
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-xs text-gray-400 italic py-4 text-center">
                            {userEmail ? "云端暂无记录" : (
                                <div className="flex flex-col items-center gap-2">
                                    <span>登录后启用云存档</span>
                                    <span className="text-[10px] opacity-50">- 或 -</span>
                                    <button 
                                        onClick={() => fileInputRef.current?.click()}
                                        className="text-blue-500 hover:underline flex items-center gap-1"
                                    >
                                        <Upload size={10}/> 导入本地存档
                                    </button>
                                    <input 
                                        type="file" 
                                        ref={fileInputRef} 
                                        className="hidden" 
                                        accept=".json" 
                                        onChange={handleFileImport}
                                    />
                                </div>
                            )}
                        </div>
                    )}
                  </div>

                  <div className={`p-4 border rounded-lg shadow-sm hover:shadow-md transition-shadow ${userEmail ? 'bg-blue-50 border-blue-200' : 'bg-amber-50 border-amber-200'}`}>
                    <h3 className={`font-bold text-xs mb-2 flex items-center gap-2 ${userEmail ? 'text-blue-700' : 'text-amber-700'}`}>
                        {userEmail ? <CheckCircle size={12}/> : <Cloud size={12}/>} 账户状态
                    </h3>
                    <div className="text-xs text-gray-600">
                        {userEmail ? (
                            <div className="flex flex-col gap-1">
                                <span>✅ 云端同步已激活</span>
                                <span className="opacity-70 text-[10px]">存档将自动上传</span>
                            </div>
                        ) : "⚠️ 游客模式 (存档仅在本地)"}
                    </div>
                  </div>
                </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
