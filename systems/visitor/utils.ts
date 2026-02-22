/**
 * 游客系统工具函数
 */

import { LogEntry } from '../../type/systems';

/**
 * 创建日志条目
 * @param message 消息内容
 * @param severity 严重程度
 * @returns 日志条目
 */
export function createLogEntry(
    message: string,
    severity: 'normal' | 'warning' | 'critical' | 'success' = 'normal'
): LogEntry {
    return {
        id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date().toISOString(),
        message,
        type: 'event',
        severity
    };
}

/**
 * 添加日志到状态
 * @param logs 现有日志数组
 * @param message 消息
 * @param severity 严重程度
 * @returns 更新后的日志数组
 */
export function addLog(
    logs: LogEntry[],
    message: string,
    severity: 'normal' | 'warning' | 'critical' | 'success' = 'normal'
): LogEntry[] {
    return [...logs, createLogEntry(message, severity)];
}
