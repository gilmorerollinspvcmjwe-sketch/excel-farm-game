
import React from 'react';
import { RecruitCandidate } from '../../type/visitor';
import { RARITY_CONFIG } from '../../config/visitorConfig';
import { 
  X, 
  Star, 
  Coins, 
  User, 
  Calendar, 
  Ruler, 
  Weight, 
  Palette, 
  Heart,
  Sparkles,
  TrendingUp,
  Shield,
  Sword,
  Zap,
  Target,
  Wind,
  Briefcase,
  Quote,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface VisitorDetailModalProps {
  candidate: RecruitCandidate | null;
  isOpen: boolean;
  onClose: () => void;
  onRecruit: (candidate: RecruitCandidate) => void;
  playerGold: number;
  canRecruit: boolean;
}

export const VisitorDetailModal: React.FC<VisitorDetailModalProps> = ({
  candidate,
  isOpen,
  onClose,
  onRecruit,
  playerGold,
  canRecruit
}) => {
  if (!candidate) return null;

  const visitor = candidate.visitor;
  const rarityConfig = RARITY_CONFIG[visitor.rarity];
  
  const hasEnoughGold = playerGold >= candidate.requiredGold;
  const isRecruitable = canRecruit && hasEnoughGold;

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'UR': return 'text-yellow-600 bg-yellow-50 border-yellow-300';
      case 'SSR': return 'text-purple-600 bg-purple-50 border-purple-300';
      case 'SR': return 'text-blue-600 bg-blue-50 border-blue-300';
      default: return 'text-gray-600 bg-gray-50 border-gray-300';
    }
  };

  const getRarityStarColor = (rarity: string) => {
    switch (rarity) {
      case 'UR': return 'text-yellow-500';
      case 'SSR': return 'text-purple-500';
      case 'SR': return 'text-blue-500';
      default: return 'text-gray-400';
    }
  };

  const getRarityBgColor = (rarity: string) => {
    switch (rarity) {
      case 'UR': return 'bg-yellow-500';
      case 'SSR': return 'bg-purple-500';
      case 'SR': return 'bg-blue-500';
      default: return 'bg-gray-400';
    }
  };

  const getTraitColor = (index: number) => {
    const colors = [
      'bg-red-100 text-red-700 border-red-200',
      'bg-blue-100 text-blue-700 border-blue-200',
      'bg-green-100 text-green-700 border-green-200',
      'bg-yellow-100 text-yellow-700 border-yellow-200',
      'bg-purple-100 text-purple-700 border-purple-200',
      'bg-pink-100 text-pink-700 border-pink-200',
      'bg-indigo-100 text-indigo-700 border-indigo-200',
      'bg-teal-100 text-teal-700 border-teal-200'
    ];
    return colors[index % colors.length];
  };

  const formatBirthday = (birthday?: { season: string; day: number }) => {
    if (!birthday) return '未知';
    const seasonNames: Record<string, string> = {
      'SPRING': '春季',
      'SUMMER': '夏季',
      'AUTUMN': '秋季',
      'WINTER': '冬季'
    };
    return `${seasonNames[birthday.season] || birthday.season} 第${birthday.day}天`;
  };

  const getExpProgress = () => {
    const { level, exp } = visitor.rpg;
    const expNeeded = level * 100;
    return Math.min((exp / expNeeded) * 100, 100);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 头部区域 */}
            <div className="relative bg-gradient-to-br from-gray-50 to-gray-100 p-6 border-b border-gray-200">
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 hover:bg-gray-200 rounded-full transition-colors"
              >
                <X size={20} className="text-gray-500" />
              </button>

              <div className="flex items-center gap-4">
                {/* 大头像 */}
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-4xl shadow-inner">
                  {visitor.gender === '男' ? '👨' : '👩'}
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h2 className="text-2xl font-bold text-gray-900">{visitor.name}</h2>
                    <span className={`px-2 py-1 rounded-lg text-sm font-bold border flex items-center gap-1 ${getRarityColor(visitor.rarity)}`}>
                      <Star size={14} className={getRarityStarColor(visitor.rarity)} fill="currentColor" />
                      {visitor.rarity}
                    </span>
                  </div>
                  <p className="text-gray-500 mt-1">
                    {visitor.personality} · {visitor.age}岁
                  </p>
                </div>
              </div>
            </div>

            {/* 可滚动内容区域 */}
            <div className="overflow-y-auto max-h-[calc(90vh-200px)] p-6 space-y-6">
              {/* 基础信息区域 */}
              <section>
                <div className="bg-gray-100 px-3 py-1.5 rounded text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">
                  基础信息
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <User size={16} className="text-gray-400" />
                    <span className="text-sm text-gray-600">性别:</span>
                    <span className="text-sm font-medium text-gray-900">{visitor.gender}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={16} className="text-gray-400" />
                    <span className="text-sm text-gray-600">年龄:</span>
                    <span className="text-sm font-medium text-gray-900">{visitor.age}岁</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Ruler size={16} className="text-gray-400" />
                    <span className="text-sm text-gray-600">身高:</span>
                    <span className="text-sm font-medium text-gray-900">{visitor.height}cm</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Weight size={16} className="text-gray-400" />
                    <span className="text-sm text-gray-600">体重:</span>
                    <span className="text-sm font-medium text-gray-900">{visitor.weight}kg</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Palette size={16} className="text-gray-400" />
                    <span className="text-sm text-gray-600">发色:</span>
                    <span className="text-sm font-medium text-gray-900">{visitor.hairColor}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={16} className="text-gray-400" />
                    <span className="text-sm text-gray-600">生日:</span>
                    <span className="text-sm font-medium text-gray-900">{formatBirthday(visitor.birthday)}</span>
                  </div>
                  <div className="flex items-center gap-2 col-span-2">
                    <Heart size={16} className="text-gray-400" />
                    <span className="text-sm text-gray-600">性格:</span>
                    <span className="text-sm font-medium text-gray-900">{visitor.personality}</span>
                  </div>
                </div>
              </section>

              {/* RPG属性区域 */}
              <section>
                <div className="bg-gray-100 px-3 py-1.5 rounded text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">
                  RPG属性
                </div>
                
                {/* 等级和经验 */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <TrendingUp size={16} className="text-blue-500" />
                      <span className="text-sm font-medium text-gray-900">等级 {visitor.rpg.level}</span>
                    </div>
                    <span className="text-xs text-gray-500">
                      {visitor.rpg.exp} / {visitor.rpg.level * 100} EXP
                    </span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all ${getRarityBgColor(visitor.rarity)}`}
                      style={{ width: `${getExpProgress()}%` }}
                    />
                  </div>
                </div>

                {/* 战斗属性 */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <Sword size={16} className="mx-auto mb-1 text-red-500" />
                    <div className="text-xs text-gray-500">攻击力</div>
                    <div className="text-sm font-bold text-gray-900">{visitor.rpg.baseStats.str}</div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <Shield size={16} className="mx-auto mb-1 text-blue-500" />
                    <div className="text-xs text-gray-500">防御力</div>
                    <div className="text-sm font-bold text-gray-900">{visitor.rpg.baseStats.vit}</div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <Heart size={16} className="mx-auto mb-1 text-green-500" />
                    <div className="text-xs text-gray-500">生命值</div>
                    <div className="text-sm font-bold text-gray-900">{visitor.rpg.baseStats.vit * 10}</div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <Target size={16} className="mx-auto mb-1 text-orange-500" />
                    <div className="text-xs text-gray-500">暴击率</div>
                    <div className="text-sm font-bold text-gray-900">{visitor.rpg.baseStats.dex}%</div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <Wind size={16} className="mx-auto mb-1 text-cyan-500" />
                    <div className="text-xs text-gray-500">闪避率</div>
                    <div className="text-sm font-bold text-gray-900">{visitor.rpg.baseStats.agi}%</div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <Zap size={16} className="mx-auto mb-1 text-purple-500" />
                    <div className="text-xs text-gray-500">属性点</div>
                    <div className="text-sm font-bold text-gray-900">{visitor.rpg.pendingPoints}</div>
                  </div>
                </div>
              </section>

              {/* 特质列表 */}
              {visitor.traits.length > 0 && (
                <section>
                  <div className="bg-gray-100 px-3 py-1.5 rounded text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">
                    特质
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {visitor.traits.map((trait, index) => (
                      <span
                        key={index}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${getTraitColor(index)}`}
                      >
                        {trait}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* 简历信息 */}
              {visitor.profile && (
                <section>
                  <div className="bg-gray-100 px-3 py-1.5 rounded text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">
                    简历信息
                  </div>
                  
                  {/* MBTI */}
                  <div className="mb-4">
                    <div className="text-sm text-gray-600 mb-1">MBTI类型</div>
                    <div className="inline-block px-3 py-1 bg-indigo-100 text-indigo-700 rounded-lg font-bold">
                      {visitor.profile.mbti}
                    </div>
                  </div>

                  {/* 过往工作经历 */}
                  {visitor.profile.bio?.pastJobs && visitor.profile.bio.pastJobs.length > 0 && (
                    <div className="mb-4">
                      <div className="text-sm text-gray-600 mb-2">过往工作经历</div>
                      <div className="space-y-2">
                        {visitor.profile.bio.pastJobs.map((job, index) => (
                          <div key={index} className="bg-gray-50 rounded-lg p-3">
                            <div className="flex items-center gap-2 mb-1">
                              <Briefcase size={14} className="text-gray-400" />
                              <span className="font-medium text-gray-900">{job.company}</span>
                              <ArrowRight size={12} className="text-gray-400" />
                              <span className="text-gray-700">{job.title}</span>
                            </div>
                            <div className="text-xs text-gray-500 ml-5">
                              任职时长: {job.duration}
                            </div>
                            {job.desc && (
                              <div className="text-xs text-gray-400 mt-1 ml-5 italic">
                                {job.desc}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 离职原因 */}
                  {visitor.profile.bio?.leaveReason && (
                    <div className="mb-4">
                      <div className="text-sm text-gray-600 mb-1">离职原因</div>
                      <p className="text-sm text-gray-800 bg-amber-50 border border-amber-100 rounded-lg p-3">
                        {visitor.profile.bio.leaveReason}
                      </p>
                    </div>
                  )}

                  {/* 座右铭 */}
                  {visitor.profile.bio?.motto && (
                    <div>
                      <div className="text-sm text-gray-600 mb-1">座右铭</div>
                      <div className="flex items-start gap-2 bg-purple-50 border border-purple-100 rounded-lg p-3">
                        <Quote size={16} className="text-purple-400 mt-0.5 flex-shrink-0" />
                        <p className="text-sm text-purple-800 italic">
                          "{visitor.profile.bio.motto}"
                        </p>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* 招募信息区域 */}
              <section>
                <div className="bg-gray-100 px-3 py-1.5 rounded text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">
                  招募信息
                </div>

                {/* 招募成本 - 大字体突出显示 */}
                <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-xl p-4 mb-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Coins size={24} className="text-amber-500" />
                      <span className="text-gray-600">招募成本</span>
                    </div>
                    <div className="text-3xl font-bold text-amber-600">
                      {candidate.requiredGold}G
                    </div>
                  </div>
                </div>

                {/* 起始薪资 */}
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm text-gray-600">起始薪资</span>
                  <span className="text-lg font-semibold text-gray-900">
                    {candidate.salaryRequirement}G/天
                  </span>
                </div>

                {/* 成本明细 */}
                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                    成本明细
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">基础成本</span>
                    <span className="text-gray-900">{Math.round(candidate.requiredGold * 0.4)}G</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">稀有度加成 ({visitor.rarity})</span>
                    <span className="text-gray-900">{Math.round(candidate.requiredGold * 0.25)}G</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">特质加成 ({visitor.traits.length}个)</span>
                    <span className="text-gray-900">{Math.round(candidate.requiredGold * 0.2)}G</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">等级加成 (Lv.{visitor.rpg.level})</span>
                    <span className="text-gray-900">{Math.round(candidate.requiredGold * 0.15)}G</span>
                  </div>
                  <div className="border-t border-gray-200 pt-2 mt-2">
                    <div className="flex justify-between font-semibold">
                      <span className="text-gray-900">总计</span>
                      <span className="text-amber-600">{candidate.requiredGold}G</span>
                    </div>
                  </div>
                </div>

                {/* 金币不足提示 */}
                {!hasEnoughGold && (
                  <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex items-center gap-2 text-red-600 text-sm">
                      <Coins size={16} />
                      <span>金币不足 (当前: {playerGold}G)</span>
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* 底部操作栏 */}
            <div className="border-t border-gray-200 p-4 bg-gray-50 flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 px-4 py-3 bg-white border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
              >
                返回
              </button>
              <button
                onClick={() => onRecruit(candidate)}
                disabled={!isRecruitable}
                className={`flex-1 px-4 py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
                  isRecruitable
                    ? 'bg-purple-600 text-white hover:bg-purple-700 shadow-lg shadow-purple-200'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                <Sparkles size={18} />
                {hasEnoughGold ? '招募' : '金币不足'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
