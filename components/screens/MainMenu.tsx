
import React, { useState } from 'react';
import { IconSheet } from '../Icons';
import { Play, Users, Cpu, Settings, Cloud, LogOut, Mail, Loader2, CheckCircle, ArrowRight, KeyRound, RefreshCw } from 'lucide-react';
import { AIProvider } from '../../types';
import { signInWithEmail, verifyEmailOtp, signOut } from '../../services/authService';

interface MainMenuProps {
  onNewGame: () => void;
  version: string;
  aiProvider: AIProvider;
  setAIProvider: (p: AIProvider) => void;
  onMultiplayer: () => void;
  userEmail?: string | null; // Pass user info
}

export const MainMenu: React.FC<MainMenuProps> = ({ onNewGame, version, aiProvider, setAIProvider, onMultiplayer, userEmail }) => {
  const [showLogin, setShowLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [step, setStep] = useState<'EMAIL' | 'OTP'>('EMAIL'); // UI State Step
  const [errorMsg, setErrorMsg] = useState('');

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
                                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">Email Address</label>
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
                                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">Verification Code</label>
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
            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 pl-1">Game Modes</div>
            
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
                    {/* Ground */}
                    <path d="M10 55 H90" stroke="#cbd5e1" />
                    
                    {/* Farmer */}
                    <circle cx="30" cy="25" r="4" />
                    <path d="M30 29 V 40" />
                    <path d="M30 40 L 25 55" />
                    <path d="M30 40 L 35 55" />
                    <path d="M30 32 L 22 38" />
                    <path d="M30 32 L 38 38" />
                    
                    {/* Hoe */}
                    <path d="M38 38 L 48 55" />
                    <path d="M48 55 L 44 57" strokeWidth="3" />

                    {/* Crop */}
                    <path d="M65 55 Q 65 45 60 40" className="text-green-600" stroke="currentColor" />
                    <path d="M65 55 Q 65 45 70 40" className="text-green-600" stroke="currentColor" />
                    <path d="M65 55 V 35" className="text-green-600" stroke="currentColor" />
                    
                    {/* Sun */}
                    <circle cx="85" cy="15" r="5" className="text-amber-400" stroke="currentColor" strokeDasharray="1 2" />
                </svg>
            </div>
            
            <div className="pt-4 border-t border-gray-200">
                <div className="flex justify-between items-end">
                    <div className="text-[10px] text-gray-400">
                        {version}<br />
                        <span className="opacity-70">Model: {aiProvider}</span>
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
            
            <div className="relative z-10 max-w-lg">
                <h1 className="text-4xl font-light text-gray-800 mb-6 tracking-tight">
                    早上好，<span className="font-bold text-[#217346]">农场主</span>
                </h1>
                <p className="text-gray-500 mb-10 leading-relaxed text-sm">
                  欢迎回到摸鱼农场。这里表面上是一个枯燥的 Excel 表格，实际上却是属于你的私人天地。<br/><br/>
                  无论是独自耕耘，还是与同事（在老板眼皮底下）联机协作，这里都是你逃离 996 的最佳去处。
                </p>
                
                <div className="grid grid-cols-2 gap-4 w-full">
                  <div className="p-4 bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                    <h3 className="font-bold text-gray-700 text-xs mb-2 flex items-center gap-2"><Settings size={12}/> 最近存档</h3>
                    <div className="text-xs text-gray-400 italic">本地暂无记录</div>
                  </div>
                  <div className={`p-4 border rounded-lg shadow-sm hover:shadow-md transition-shadow ${userEmail ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
                    <h3 className={`font-bold text-xs mb-2 flex items-center gap-2 ${userEmail ? 'text-green-700' : 'text-amber-700'}`}>
                        {userEmail ? <CheckCircle size={12}/> : <Cloud size={12}/>} 账户状态
                    </h3>
                    <div className="text-xs text-gray-600">
                        {userEmail ? "✅ 云端同步已激活" : "⚠️ 游客模式 (存档仅在本地)"}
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
