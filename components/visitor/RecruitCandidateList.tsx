
import React, { useState } from 'react';
import { RecruitCandidate } from '../../type/visitor';
import { RARITY_CONFIG } from '../../config/visitorConfig';
import { Star, ChevronDown, ChevronUp, Coins, Heart, Briefcase, Sparkles } from 'lucide-react';

interface RecruitCandidateListProps {
  candidates: RecruitCandidate[];
  onRecruit: (candidate: RecruitCandidate) => void;
}

export const RecruitCandidateList: React.FC<RecruitCandidateListProps> = ({
  candidates,
  onRecruit
}) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'UR': return 'text-yellow-600 bg-yellow-50';
      case 'SSR': return 'text-purple-600 bg-purple-50';
      case 'SR': return 'text-blue-600 bg-blue-50';
      default: return 'text-gray-600 bg-gray-50';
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

  if (candidates.length === 0) {
    return (
      <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Briefcase size={18} className="text-gray-400" />
            <span className="font-medium text-gray-600">招募候选人</span>
          </div>
          <span className="text-xs text-gray-400">暂无候选人</span>
        </div>
        <p className="text-xs text-gray-400 mt-2">
          游客满意度达到80%且停留2天以上可能愿意加入
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      {/* 标题栏 */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 bg-gray-50 hover:bg-gray-100 flex items-center justify-between transition-colors"
      >
        <div className="flex items-center gap-2">
          <Briefcase size={18} className="text-purple-500" />
          <span className="font-medium text-gray-700">招募候选人</span>
          <span className="px-2 py-0.5 bg-purple-100 text-purple-600 rounded-full text-xs font-medium">
            {candidates.length}人
          </span>
        </div>
        {isExpanded ? (
          <ChevronUp size={18} className="text-gray-400" />
        ) : (
          <ChevronDown size={18} className="text-gray-400" />
        )}
      </button>

      {/* 候选人列表 */}
      {isExpanded && (
        <div className="divide-y divide-gray-100">
          {candidates.map((candidate) => (
            <div
              key={candidate.visitorId}
              className="p-4 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  {/* 头像 */}
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-lg">
                    {candidate.visitor.gender === '男' ? '👨' : '👩'}
                  </div>
                  
                  {/* 基本信息 */}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-gray-900">{candidate.visitor.name}</span>
                      <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${getRarityColor(candidate.visitor.rarity)}`}>
                        <Star size={10} className={`inline mr-1 ${getRarityStarColor(candidate.visitor.rarity)}`} />
                        {candidate.visitor.rarity}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Heart size={12} className="text-red-400" />
                        满意度 {candidate.visitor.satisfaction.toFixed(0)}%
                      </span>
                      <span className="flex items-center gap-1">
                        <Coins size={12} className="text-amber-400" />
                        薪资 {candidate.salaryRequirement}G/天
                      </span>
                    </div>
                  </div>
                </div>

                {/* 招募按钮 */}
                <button
                  onClick={() => onRecruit(candidate)}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                >
                  <Sparkles size={14} />
                  招募
                </button>
              </div>

              {/* 特质标签 */}
              {candidate.visitor.traits.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2 ml-13">
                  {candidate.visitor.traits.map((trait, index) => (
                    <span
                      key={index}
                      className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs"
                    >
                      {trait}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
