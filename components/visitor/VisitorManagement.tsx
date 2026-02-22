
import React from 'react';
import { GameState } from '../../type/state';
import { VisitorData, RecruitCandidate } from '../../type/visitor';
import { VisitorStats } from './VisitorStats';
import { VisitorCard } from './VisitorCard';
import { RecruitCandidateList } from './RecruitCandidateList';
import { Users } from 'lucide-react';

interface VisitorManagementProps {
  state: GameState;
  onRecruitVisitor?: (candidate: RecruitCandidate) => void;
}

export const VisitorManagement: React.FC<VisitorManagementProps> = ({
  state,
  onRecruitVisitor
}) => {
  const visitors = state.visitors || [];
  const recruitCandidates = state.recruitCandidates || [];
  const visitorEconomy = state.visitorEconomy;

  // 计算统计数据
  const totalVisitors = visitors.length;
  const todayRevenue = visitorEconomy?.totalRevenue 
    ? Math.floor(visitorEconomy.totalRevenue / (state.day || 1))
    : 0;
  const averageSatisfaction = totalVisitors > 0
    ? visitors.reduce((sum, v) => sum + v.satisfaction, 0) / totalVisitors
    : 0;
  const recruitableCount = recruitCandidates.length;

  const handleRecruit = (candidate: RecruitCandidate) => {
    onRecruitVisitor?.(candidate);
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* 标题 */}
      <div className="px-6 py-4 bg-white border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Users size={24} className="text-blue-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">游客管理</h1>
            <p className="text-sm text-gray-500">管理农场游客，招募优秀人才</p>
          </div>
        </div>
      </div>

      {/* 内容区域 */}
      <div className="flex-1 overflow-auto p-6">
        {/* 统计卡片 */}
        <VisitorStats
          totalVisitors={totalVisitors}
          todayRevenue={todayRevenue}
          averageSatisfaction={averageSatisfaction}
          recruitableCount={recruitableCount}
        />

        {/* 游客列表 */}
        <div className="mb-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Users size={18} className="text-blue-500" />
            当前游客 ({totalVisitors}人)
          </h2>
          
          {visitors.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
              <div className="text-4xl mb-3">🏕️</div>
              <h3 className="text-lg font-medium text-gray-700 mb-2">暂无游客</h3>
              <p className="text-sm text-gray-500">
                建造消费建筑（旅馆、餐厅、商店）吸引游客来访
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visitors.map((visitor) => (
                <VisitorCard
                  key={visitor.id}
                  visitor={visitor}
                  onRecruit={(id) => {
                    const candidate = recruitCandidates.find(c => c.visitorId === id);
                    if (candidate) handleRecruit(candidate);
                  }}
                  canRecruit={true}
                />
              ))}
            </div>
          )}
        </div>

        {/* 招募候选人 */}
        <RecruitCandidateList
          candidates={recruitCandidates}
          onRecruit={handleRecruit}
        />
      </div>
    </div>
  );
};
