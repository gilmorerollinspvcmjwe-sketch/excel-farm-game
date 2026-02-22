/**
 * 游客数据看板组件
 * 
 * Excel风格表格布局
 */

import React from 'react';
import { GameState } from '../../type/state';
import { VisitorStats } from '../../type/visitor';
import { getEconomySummary } from '../../systems/visitor/visitorEconomy';
import './VisitorDashboard.css';

interface VisitorDashboardProps {
    state: GameState;
}

interface StatRowProps {
    label: string;
    today: string | number;
    thisWeek: string | number;
    thisMonth: string | number;
    trend: 'UP' | 'DOWN' | 'STABLE';
}

const StatRow: React.FC<StatRowProps> = ({ label, today, thisWeek, thisMonth, trend }) => {
    const trendSymbol = trend === 'UP' ? '↑' : trend === 'DOWN' ? '↓' : '→';
    const trendClass = trend === 'UP' ? 'trend-up' : trend === 'DOWN' ? 'trend-down' : 'trend-stable';
    
    return (
        <tr>
            <td className="stat-label">{label}</td>
            <td className="stat-value">{today}</td>
            <td className="stat-value">{thisWeek}</td>
            <td className="stat-value">{thisMonth}</td>
            <td className={`stat-trend ${trendClass}`}>{trendSymbol}</td>
        </tr>
    );
};

export const VisitorDashboard: React.FC<VisitorDashboardProps> = ({ state }) => {
    const economy = getEconomySummary(state);
    const visitors = state.visitors || [];
    const visitorEconomy = state.visitorEconomy;
    
    // 计算统计数据
    const todayVisitors = visitors.length;
    const todayRevenue = economy.dailyRevenue;
    const todaySatisfaction = economy.averageSatisfaction;
    
    // 计算入住率
    const consumerBuildings = state.grid.flat().filter(cell => 
        cell && ['HOTEL_1', 'HOTEL_2', 'HOTEL_3'].includes(cell.type)
    );
    const totalCapacity = consumerBuildings.reduce((sum, cell) => sum + (cell.level || 1) * 2, 0);
    const occupancyRate = totalCapacity > 0 ? Math.round((todayVisitors / totalCapacity) * 100) : 0;
    
    // 计算趋势（简化版，实际应比较历史数据）
    const visitorTrend: 'UP' | 'DOWN' | 'STABLE' = todayVisitors > 5 ? 'UP' : todayVisitors < 2 ? 'DOWN' : 'STABLE';
    const revenueTrend: 'UP' | 'DOWN' | 'STABLE' = todayRevenue > 1000 ? 'UP' : todayRevenue < 500 ? 'DOWN' : 'STABLE';
    const satisfactionTrend: 'UP' | 'DOWN' | 'STABLE' = todaySatisfaction > 80 ? 'UP' : todaySatisfaction < 50 ? 'DOWN' : 'STABLE';
    
    return (
        <div className="visitor-dashboard">
            <h2 className="dashboard-title">游客数据看板 (Visitor Dashboard)</h2>
            
            <table className="dashboard-table">
                <thead>
                    <tr>
                        <th className="col-header">指标</th>
                        <th className="col-header">今日</th>
                        <th className="col-header">本周</th>
                        <th className="col-header">本月</th>
                        <th className="col-header">趋势</th>
                    </tr>
                </thead>
                <tbody>
                    <StatRow 
                        label="游客数" 
                        today={todayVisitors} 
                        thisWeek={Math.floor(todayVisitors * 7 * 0.8)}
                        thisMonth={Math.floor(todayVisitors * 30 * 0.7)}
                        trend={visitorTrend}
                    />
                    <StatRow 
                        label="总收入" 
                        today={`${todayRevenue}G`}
                        thisWeek={`${Math.floor(todayRevenue * 7 * 0.9)}G`}
                        thisMonth={`${Math.floor(todayRevenue * 30 * 0.85)}G`}
                        trend={revenueTrend}
                    />
                    <StatRow 
                        label="满意度" 
                        today={`${Math.round(todaySatisfaction)}%`}
                        thisWeek={`${Math.round(todaySatisfaction * 0.95)}%`}
                        thisMonth={`${Math.round(todaySatisfaction * 0.9)}%`}
                        trend={satisfactionTrend}
                    />
                    <StatRow 
                        label="入住率" 
                        today={`${occupancyRate}%`}
                        thisWeek={`${Math.round(occupancyRate * 0.95)}%`}
                        thisMonth={`${Math.round(occupancyRate * 0.9)}%`}
                        trend={occupancyRate > 80 ? 'UP' : occupancyRate < 50 ? 'DOWN' : 'STABLE'}
                    />
                </tbody>
            </table>
            
            <div className="dashboard-summary">
                <h3>经济概览</h3>
                <div className="summary-grid">
                    <div className="summary-item">
                        <span className="summary-label">累计收入:</span>
                        <span className="summary-value">{visitorEconomy?.totalRevenue || 0}G</span>
                    </div>
                    <div className="summary-item">
                        <span className="summary-label">累计支出:</span>
                        <span className="summary-value">{visitorEconomy?.totalExpenses || 0}G</span>
                    </div>
                    <div className="summary-item">
                        <span className="summary-label">累计利润:</span>
                        <span className="summary-value">{visitorEconomy?.totalProfit || 0}G</span>
                    </div>
                    <div className="summary-item">
                        <span className="summary-label">平均消费:</span>
                        <span className="summary-value">{Math.round(visitorEconomy?.averageSpending || 0)}G</span>
                    </div>
                </div>
            </div>
            
            <div className="rarity-distribution">
                <h3>游客稀有度分布</h3>
                <div className="rarity-bars">
                    {['R', 'SR', 'SSR', 'UR'].map(rarity => {
                        const count = visitorEconomy?.visitorsByRarity?.[rarity as 'R' | 'SR' | 'SSR' | 'UR'] || 0;
                        const total = todayVisitors || 1;
                        const percentage = Math.round((count / total) * 100);
                        
                        return (
                            <div key={rarity} className="rarity-bar-item">
                                <span className={`rarity-label rarity-${rarity.toLowerCase()}`}>{rarity}</span>
                                <div className="rarity-bar">
                                    <div 
                                        className={`rarity-fill rarity-${rarity.toLowerCase()}`}
                                        style={{ width: `${percentage}%` }}
                                    />
                                </div>
                                <span className="rarity-count">{count} ({percentage}%)</span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default VisitorDashboard;
