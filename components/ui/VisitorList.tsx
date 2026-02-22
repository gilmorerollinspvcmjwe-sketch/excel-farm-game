/**
 * 游客列表组件
 * 
 * Excel风格表格布局
 */

import React, { useState } from 'react';
import { GameState } from '../../type/state';
import { VisitorData, VisitorRarity } from '../../type/visitor';
import { RARITY_CONFIG } from '../../config/visitorConfig';
import { convertVisitorToWorker } from '../../systems/visitor/recruitmentGenerator';
import './VisitorList.css';

interface VisitorListProps {
    state: GameState;
    onRecruit?: (visitorId: string) => void;
}

type SortField = 'name' | 'rarity' | 'satisfaction' | 'moneySpent' | 'stayDays';
type SortOrder = 'asc' | 'desc';

export const VisitorList: React.FC<VisitorListProps> = ({ state, onRecruit }) => {
    const [sortField, setSortField] = useState<SortField>('name');
    const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
    const [filterRarity, setFilterRarity] = useState<VisitorRarity | 'ALL'>('ALL');
    const [selectedVisitor, setSelectedVisitor] = useState<VisitorData | null>(null);
    
    const visitors = state.visitors || [];
    const candidates = state.recruitCandidates || [];
    
    // 过滤和排序
    const filteredVisitors = visitors
        .filter(v => filterRarity === 'ALL' || v.rarity === filterRarity)
        .sort((a, b) => {
            let comparison = 0;
            switch (sortField) {
                case 'name':
                    comparison = a.name.localeCompare(b.name);
                    break;
                case 'rarity':
                    const rarityOrder = { R: 0, SR: 1, SSR: 2, UR: 3 };
                    comparison = rarityOrder[a.rarity] - rarityOrder[b.rarity];
                    break;
                case 'satisfaction':
                    comparison = a.satisfaction - b.satisfaction;
                    break;
                case 'moneySpent':
                    comparison = a.moneySpent - b.moneySpent;
                    break;
                case 'stayDays':
                    comparison = a.stayDays - b.stayDays;
                    break;
            }
            return sortOrder === 'asc' ? comparison : -comparison;
        });
    
    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortOrder('asc');
        }
    };
    
    const getSortIndicator = (field: SortField) => {
        if (sortField !== field) return '⇅';
        return sortOrder === 'asc' ? '↑' : '↓';
    };
    
    const isRecruitable = (visitorId: string) => {
        return candidates.some(c => c.visitorId === visitorId);
    };
    
    const getCandidate = (visitorId: string) => {
        return candidates.find(c => c.visitorId === visitorId);
    };
    
    const getSatisfactionColor = (satisfaction: number) => {
        if (satisfaction >= 80) return 'satisfaction-high';
        if (satisfaction >= 50) return 'satisfaction-medium';
        return 'satisfaction-low';
    };
    
    const getActivityText = (activity: string) => {
        const activityMap: Record<string, string> = {
            'ARRIVING': '到达中',
            'EXPLORING': '探索中',
            'EATING': '就餐中',
            'SHOPPING': '购物中',
            'STAYING': '住宿中',
            'INTERACTING': '互动中',
            'LEAVING': '离开中'
        };
        return activityMap[activity] || activity;
    };
    
    return (
        <div className="visitor-list">
            <h2 className="list-title">游客名单 (Visitors)</h2>
            
            {/* 筛选器 */}
            <div className="filter-bar">
                <label>筛选:</label>
                <select 
                    value={filterRarity} 
                    onChange={(e) => setFilterRarity(e.target.value as VisitorRarity | 'ALL')}
                    className="filter-select"
                >
                    <option value="ALL">全部</option>
                    <option value="R">普通 (R)</option>
                    <option value="SR">稀有 (SR)</option>
                    <option value="SSR">史诗 (SSR)</option>
                    <option value="UR">传说 (UR)</option>
                </select>
                <span className="visitor-count">共 {filteredVisitors.length} 人</span>
            </div>
            
            {/* 游客表格 */}
            <table className="visitor-table">
                <thead>
                    <tr>
                        <th onClick={() => handleSort('name')} className="sortable">
                            姓名 {getSortIndicator('name')}
                        </th>
                        <th onClick={() => handleSort('rarity')} className="sortable">
                            稀有 {getSortIndicator('rarity')}
                        </th>
                        <th onClick={() => handleSort('satisfaction')} className="sortable">
                            满意度 {getSortIndicator('satisfaction')}
                        </th>
                        <th onClick={() => handleSort('moneySpent')} className="sortable">
                            消费 {getSortIndicator('moneySpent')}
                        </th>
                        <th onClick={() => handleSort('stayDays')} className="sortable">
                            停留 {getSortIndicator('stayDays')}
                        </th>
                        <th>状态</th>
                        <th>操作</th>
                    </tr>
                </thead>
                <tbody>
                    {filteredVisitors.map(visitor => (
                        <tr 
                            key={visitor.id} 
                            className={selectedVisitor?.id === visitor.id ? 'selected' : ''}
                            onClick={() => setSelectedVisitor(visitor)}
                        >
                            <td className="visitor-name">{visitor.name}</td>
                            <td>
                                <span className={`rarity-badge rarity-${visitor.rarity.toLowerCase()}`}>
                                    {visitor.rarity}
                                </span>
                            </td>
                            <td className={getSatisfactionColor(visitor.satisfaction)}>
                                {visitor.satisfaction}%
                            </td>
                            <td className="money-spent">{visitor.moneySpent}G</td>
                            <td>{visitor.stayDays}/{visitor.maxStayDays}天</td>
                            <td className="activity">{getActivityText(visitor.currentActivity)}</td>
                            <td>
                                {isRecruitable(visitor.id) && (
                                    <button 
                                        className="recruit-btn"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onRecruit?.(visitor.id);
                                        }}
                                    >
                                        招募
                                    </button>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            
            {/* 游客详情 */}
            {selectedVisitor && (
                <div className="visitor-detail">
                    <h3>游客详情</h3>
                    <div className="detail-grid">
                        <div className="detail-item">
                            <span className="detail-label">姓名:</span>
                            <span className="detail-value">{selectedVisitor.name}</span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">性别:</span>
                            <span className="detail-value">{selectedVisitor.gender}</span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">年龄:</span>
                            <span className="detail-value">{selectedVisitor.age}岁</span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">稀有度:</span>
                            <span className={`detail-value rarity-${selectedVisitor.rarity.toLowerCase()}`}>
                                {RARITY_CONFIG[selectedVisitor.rarity].name} ({selectedVisitor.rarity})
                            </span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">性格:</span>
                            <span className="detail-value">{selectedVisitor.personality}</span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">兴趣:</span>
                            <span className="detail-value">{selectedVisitor.interests.join(', ')}</span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">满意度:</span>
                            <span className={`detail-value ${getSatisfactionColor(selectedVisitor.satisfaction)}`}>
                                {selectedVisitor.satisfaction}%
                            </span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">消费:</span>
                            <span className="detail-value">{selectedVisitor.moneySpent}G</span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">停留:</span>
                            <span className="detail-value">{selectedVisitor.stayDays}/{selectedVisitor.maxStayDays}天</span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">状态:</span>
                            <span className="detail-value">{getActivityText(selectedVisitor.currentActivity)}</span>
                        </div>
                    </div>
                    
                    {isRecruitable(selectedVisitor.id) && (
                        <div className="recruit-info">
                            <h4>招募信息</h4>
                            {(() => {
                                const candidate = getCandidate(selectedVisitor.id);
                                return candidate ? (
                                    <div className="recruit-details">
                                        <p>薪资要求: {candidate.salaryRequirement}G/天</p>
                                        <p>入职奖金: {candidate.startingBonus}G</p>
                                        <p>声望要求: {candidate.requirements.reputation}</p>
                                        {candidate.isNegotiable && <p className="negotiable">可协商</p>}
                                    </div>
                                ) : null;
                            })()}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default VisitorList;
