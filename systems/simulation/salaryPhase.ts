
import { SimulationContext } from './dayCycleTypes';
import { calculateWorkerSalary } from '../workers/utils';

/**
 * 处理薪水扣除阶段
 * 计算并扣除工人薪水，处理资金不足时的罢工逻辑
 */
export function processSalaryDeduction(ctx: SimulationContext): void {
    const { workers, resources, stats } = ctx;

    // 计算总薪水
    let totalSalary = 0;
    workers.forEach(w => {
        if (w.status !== 'HOSPITALIZED' && w.status !== 'SICK') {
            totalSalary += calculateWorkerSalary(w);
        }
    });

    if (totalSalary === 0) return;

    // 扣除薪水
    if (resources.gold >= totalSalary) {
        resources.gold -= totalSalary;
        stats.tradeExpense = (stats.tradeExpense || 0) + totalSalary;
        ctx.logs.push({ message: `支付了员工薪水: $${totalSalary}`, severity: 'normal' });

        // 恢复罢工工人状态
        workers.forEach(w => {
            if (w.status === 'UNPAID') w.status = 'ACTIVE';
        });
    } else {
        ctx.logs.push({ message: `资金不足 (需 $${totalSalary})！无法支付薪水。员工罢工。`, severity: 'critical' });

        // 所有工人罢工
        workers.forEach(w => {
            w.status = 'UNPAID';
            w.mood = Math.max(0, w.mood - 20);
        });
    }
}
