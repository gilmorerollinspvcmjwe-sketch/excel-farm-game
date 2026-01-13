
import React, { useState } from 'react';
import { IconSheet } from '../Icons';
import { Play, Users, Cpu, Settings, Cloud, LogOut, Mail, Loader2, CheckCircle, ArrowRight, KeyRound } from 'lucide-react';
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
      // Allow 6 to 8 digits to be flexible, but user requested support for 8
      if (otp.length < 6) {
          setErrorMsg("验证码格式错误");
          return;
      }
      setIsSending(true);
      setErrorMsg('');

      const { data, error } = await verifyEmailOtp(email, otp);
      setIsSending(false);

      if (!error) {
          // Success handled by Auth Listener in App.tsx
          setShowLogin(false);
      } else {
          setErrorMsg("验证失败: " + error.message);
      }
  };

  const handleLogout = async () => {
      await signOut();
      window.location.reload(); // Reload to reset state to guest
  };

  const resetModal = () => {
      setShowLogin(false);
      setStep('EMAIL');
      setOtp('');
      setErrorMsg('');
  };

  return (
    <div className="flex h-screen w-screen bg-[#f3f2f1] items-center justify-center font-sans">
      <div className="bg-white shadow-xl w-[800px] h-[500px] flex flex-col border border-gray-300 relative">
        
        {/* Model Switcher - Top Right */}
        <div className="absolute top-0 right-0 p-2 z-50 flex items-center gap-2">
            <div className="flex bg-white/10 backdrop-blur-sm rounded-lg p-1 border border-white/20 items-center gap-2">
                <span className="text-[10px] font-bold text-white/80 flex items-center gap-1 uppercase">
                    <Cpu size={12}/> AI Model:
                </span>
                <select 
                    value={aiProvider} 
                    onChange={(e) => setAIProvider(e.target.value as AIProvider)}
                    className="text-xs bg-black/20 text-white border-none rounded focus:ring-0 cursor-pointer p-1 font-mono"
                >
                    <option value={AIProvider.DEEPSEEK}>DeepSeek V3 (Rec)</option>
                    <option value={AIProvider.QWEN}>Qwen Plus (Aliyun)</option>
                    <option value={AIProvider.GEMINI}>Google Gemini 2.0</option>
                </select>
            </div>
        </div>

        <div className="bg-[#217346] h-12 flex items-center px-4 text-white font-bold gap-2 justify-between">
          <div className="flex items-center gap-2">
            <IconSheet /> 摸鱼农场: 电子表格版
          </div>
          
          {/* User Account Status */}
          <div className="flex items-center gap-2 text-xs">
              {userEmail ? (
                  <div className="flex items-center gap-2 bg-black/20 px-3 py-1 rounded">
                      <span className="opacity-80">已登录:</span>
                      <span className="font-mono font-bold">{userEmail}</span>
                      <button onClick={handleLogout} className="ml-2 hover:text-red-300" title="登出"><LogOut size={12}/></button>
                  </div>
              ) : (
                  <button onClick={() => setShowLogin(true)} className="flex items-center gap-1 bg-white/20 hover:bg-white/30 px-3 py-1 rounded transition-colors">
                      <Cloud size={12}/> 
                      <span>云端同步</span>
                  </button>
              )}
          </div>
        </div>

        <div className="flex flex-1 relative">
          {/* Login Modal Overlay */}
          {showLogin && (
              <div className="absolute inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm p-8 animate-in fade-in">
                  <div className="bg-white p-6 rounded-lg shadow-2xl w-[320px] border border-gray-300 relative">
                      <button onClick={resetModal} className="absolute top-2 right-2 text-gray-400 hover:text-gray-600"><Settings size={14} className="rotate-45"/></button>
                      
                      <div className="flex flex-col items-center mb-4">
                          <div className="p-3 bg-green-100 text-green-700 rounded-full mb-3">
                              {step === 'EMAIL' ? <Mail size={24}/> : <KeyRound size={24}/>}
                          </div>
                          <h3 className="font-bold text-gray-800">云端身份认证</h3>
                          <p className="text-xs text-gray-500 mt-1 text-center">
                              {step === 'EMAIL' ? '输入企业邮箱，我们将发送验证码。' : `验证码已发送至 ${email}`}
                          </p>
                      </div>

                      {step === 'EMAIL' ? (
                          <div className="space-y-3">
                              <div>
                                  <label className="text-[10px] font-bold text-gray-500 uppercase">Email Address</label>
                                  <input 
                                      type="email" 
                                      placeholder="name@company.com"
                                      value={email}
                                      onChange={(e) => setEmail(e.target.value)}
                                      onKeyDown={(e) => e.key === 'Enter' && handleSendCode()}
                                      className="w-full p-2 border border-gray-300 rounded text-sm focus:border-green-500 outline-none"
                                      autoFocus
                                  />
                              </div>
                              <button 
                                  onClick={handleSendCode} 
                                  disabled={isSending || !email}
                                  className="w-full py-2 bg-[#217346] text-white rounded font-bold text-xs hover:bg-[#1a5c38] flex items-center justify-center gap-2 disabled:opacity-50"
                              >
                                  {isSending ? <Loader2 size={14} className="animate-spin"/> : <>发送验证码 <ArrowRight size={14}/></>}
                              </button>
                          </div>
                      ) : (
                          <div className="space-y-3 animate-in slide-in-from-right-4">
                              <div>
                                  <label className="text-[10px] font-bold text-gray-500 uppercase">Verification Code</label>
                                  <input 
                                      type="text" 
                                      placeholder="12345678"
                                      value={otp}
                                      onChange={(e) => setOtp(e.target.value)}
                                      onKeyDown={(e) => e.key === 'Enter' && handleVerifyCode()}
                                      className="w-full p-2 border border-gray-300 rounded text-sm focus:border-green-500 outline-none font-mono tracking-widest text-center text-lg"
                                      maxLength={8}
                                      autoFocus
                                  />
                              </div>
                              <button 
                                  onClick={handleVerifyCode} 
                                  disabled={isSending || otp.length < 6}
                                  className="w-full py-2 bg-blue-600 text-white rounded font-bold text-xs hover:bg-blue-700 flex items-center justify-center gap-2 disabled:opacity-50"
                              >
                                  {isSending ? <Loader2 size={14} className="animate-spin"/> : "验证登录"}
                              </button>
                              <button onClick={() => setStep('EMAIL')} className="w-full text-center text-xs text-gray-400 hover:text-gray-600 underline">
                                  返回修改邮箱
                              </button>
                          </div>
                      )}

                      {errorMsg && (
                          <div className="mt-3 p-2 bg-red-50 text-red-600 text-xs rounded border border-red-100 flex items-center justify-center gap-1 animate-pulse">
                              <CheckCircle size={12} className="rotate-45"/> {errorMsg}
                          </div>
                      )}
                  </div>
              </div>
          )}

          <div className="w-1/3 bg-[#f3f2f1] p-6 space-y-4 border-r border-gray-200">
            <button onClick={onNewGame} className="w-full py-3 px-4 bg-[#217346] text-white rounded hover:bg-[#1a5c38] flex items-center gap-3 shadow-sm transition-all">
              <div className="p-1 bg-white/20 rounded"><Play size={18} /></div>
              <div className="text-left">
                <div className="text-sm font-bold">开始新游戏</div>
                <div className="text-[10px] opacity-80">单人模式</div>
              </div>
            </button>
            <button onClick={onMultiplayer} className="w-full py-3 px-4 bg-white text-blue-600 rounded border border-gray-300 hover:bg-blue-50 flex items-center gap-3 shadow-sm transition-all">
              <div className="p-1 bg-blue-100 rounded"><Users size={18} /></div>
              <div className="text-left">
                <div className="text-sm font-bold">多人联机</div>
                <div className="text-[10px] opacity-80">协作摸鱼 (Alpha)</div>
              </div>
            </button>
            <div className="mt-auto pt-10 text-xs text-gray-400">
              {version}<br />
              Powered by: {aiProvider}
            </div>
          </div>
          <div className="w-2/3 p-10 flex flex-col justify-center items-start">
            <h1 className="text-3xl font-light text-gray-700 mb-4">早上好，农场主</h1>
            <p className="text-gray-500 mb-8 max-w-sm">
              欢迎回到摸鱼农场。这里看起来像是个Excel表格，但实际上是你的私人天地。
              请点击左侧的“开始新游戏”创建你的世界。
            </p>
            <div className="grid grid-cols-2 gap-4 w-full">
              <div className="p-4 bg-gray-50 border border-gray-200 rounded">
                <h3 className="font-bold text-gray-700 text-sm mb-1">最近存档</h3>
                <div className="text-xs text-gray-400 italic">无最近记录</div>
              </div>
              <div className="p-4 bg-gray-50 border border-gray-200 rounded">
                <h3 className="font-bold text-gray-700 text-sm mb-1">游戏公告</h3>
                <div className="text-xs text-gray-600">
                    {userEmail ? "✅ 已连接云端账户" : "⚠️ 当前为游客身份，建议登录"}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
