import React from 'react';
import { RecruitCandidate } from '../../type/visitor';
import { RARITY_CONFIG } from '../../config/visitorConfig';
import { Star, Coins, User, Briefcase, AlertCircle, Info, Sparkles, Eye } from 'lucide-react';

interface RecruitmentPanelProps {
  candidates: RecruitCandidate[];
  playerGold: number;
  onRecruit: (candidate: RecruitCandidate) => void;
  onViewDetail: (candidate: RecruitCandidate) => void;
  dailyRecruitCount: number;
  maxDailyRecruits: number;
}

export const RecruitmentPanel: React.FC<RecruitmentPanelProps> = ({
  candidates,
  playerGold,
  onRecruit,
  onViewDetail,
  dailyRecruitCount,
  maxDailyRecruits
}) => {
  const isDailyLimitReached = dailyRecruitCount >= maxDailyRecruits;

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

  const getRarityTextColor = (rarity: string) => {
    switch (rarity) {
      case 'UR': return 'text-yellow-600';
      case 'SSR': return 'text-purple-600';
      case 'SR': return 'text-blue-600';
      default: return 'text-gray-600';
    }
  };

  const handleRecruit = (candidate: RecruitCandidate) => {
    if (playerGold < candidate.requiredGold || isDailyLimitReached) {
      return;
    }
    onRecruit(candidate);
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
      {/* 面板头部 */}
      <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Briefcase size={20} className="text-purple-600" />
            <h2 className="font-semibold text-gray-800">可招募游客</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">今日招募:</span>
            <span className={`text-sm font-medium ${isDailyLimitReached ? 'text-red-500' : 'text-purple-600'}`}>
              {dailyRecruitCount}/{maxDailyRecruits}
            </span>
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-1">
          满意度达到80%且停留2天以上的游客可能成为候选人
        </p>
      </div>

      {/* 金币不足警告 */}
      {candidates.some(c => c.requiredGold > playerGold) && (
        <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 flex items-center gap-2">
          <AlertCircle size={16} className="text-amber-500" />
          <span className="text-xs text-amber-700">部分候选人招募所需金币不足</span>
        </div>
      )}

      {/* 达到招募上限提示 */}
      {isDailyLimitReached && (
        <div className="px-4 py-2 bg-red-50 border-b border-red-200 flex items-center gap-2">
          <Info size={16} className="text-red-500" />
          <span className="text-xs text-red-700">今日招募次数已达上限，请明天再来</span>
        </div>
      )}

      {/* 候选人列表 */}
      {candidates.length > 0 ? (
        <div className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {candidates.map((candidate) => {
              const canAfford = playerGold >= candidate.requiredGold;
              const canRecruit = canAfford && !isDailyLimitReached;

              return (
                <div
                  key={candidate.visitorId}
                  className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow"
                >
                  {/* 头部：头像和基本信息 */}
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-2xl flex-shrink-0">
                      {candidate.visitor.gender === '男' ? '👨' : '👩'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-gray-900 truncate">
                          {candidate.visitor.name}
                        </h3>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium border ${getRarityColor(candidate.visitor.rarity)}`}>
                          <Star size={10} className={`inline mr-1 ${getRarityStarColor(candidate.visitor.rarity)}`} />
                          {candidate.visitor.rarity}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Lv.{candidate.visitor.rpg?.level || 1} · {candidate.visitor.age}岁 · {candidate.visitor.personality}
                      </p>
                    </div>
                  </div>

                  {/* 招募成本 */}
                  <div className="flex items-center justify-between mb-3 p-2 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Coins size={14} className="text-amber-500" />
                      <span className="text-xs text-gray-600">招募成本:</span>
                    </div>
                    <span className={`text-sm font-semibold ${canAfford ? 'text-amber-600' : 'text-red-500'}`}>
                      {candidate.requiredGold}G
                    </span>
                  </div>

                  {/* 起始薪资 */}
                  <div className="flex items-center justify-between mb-3 p-2 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <User size={14} className="text-blue-500" />
                      <span className="text-xs text-gray-600">起始薪资:</span>
                    </div>
                    <span className="text-sm font-semibold text-blue-600">
                      {candidate.salaryRequirement}G/天
                    </span>
                  </div>

                  {/* 特质标签 */}
                  {candidate.visitor.traits.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-4">
                      {candidate.visitor.traits.slice(0, 2).map((trait, index) => (
                        <span
                          key={index}
                          className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-xs"
                        >
                          {trait}
                        </span>
                      ))}
                      {candidate.visitor.traits.length > 2 && (
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded text-xs">
                          +{candidate.visitor.traits.length - 2}
                        </span>
                      )}
                    </div>
                  )}

                  {/* 按钮组 */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => onViewDetail(candidate)}
                      className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1"
                    >
                      <Eye size={14} />
                      查看详情
                    </button>
                    <button
                      onClick={() => handleRecruit(candidate)}
                      disabled={!canRecruit}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1 ${
                        canRecruit
                          ? 'bg-purple-600 hover:bg-purple-700 text-white'
                          : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      <Sparkles size={14} />
                      招募
                    </button>
                  </div>

                  {/* 金币不足提示 */}
                  {!canAfford && (
                    <p className="text-xs text-red-500 text-center mt-2">
                      金币不足 (还需 {candidate.requiredGold - playerGold}G)
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* 空状态 */
        <div className="p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
            <User size={32} className="text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-700 mb-2">
            暂无符合条件的游客
          </h3>
          <p className="text-sm text-gray-500 max-w-sm mx-auto">
            游客需要满足以下条件才能成为候选人：
            <br />
            1. 满意度达到80%以上
            <br />
            2. 在农场停留2天以上
            <br />
            3. 有意愿加入农场工作
          </p>
        </div>
      )}
    </div>
  );
};
