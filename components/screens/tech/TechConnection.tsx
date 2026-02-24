/**
 * 科技连线组件
 * 
 * 使用SVG绘制科技之间的依赖关系连线
 */

import React from 'react';

interface TechConnectionProps {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  isUnlocked?: boolean;
  isActive?: boolean;
}

export const TechConnection: React.FC<TechConnectionProps> = ({
  fromX,
  fromY,
  toX,
  toY,
  isUnlocked = false,
  isActive = false
}) => {
  const nodeWidth = 128 + 16;
  const nodeHeight = 80 + 12;

  const startX = fromX * nodeWidth + nodeWidth;
  const startY = fromY * nodeHeight + nodeHeight / 2;
  const endX = toX * nodeWidth;
  const endY = toY * nodeHeight + nodeHeight / 2;

  const midX = (startX + endX) / 2;

  const path = `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`;

  const strokeColor = isUnlocked 
    ? '#22c55e' 
    : isActive 
      ? '#eab308' 
      : '#d1d5db';

  return (
    <path
      d={path}
      stroke={strokeColor}
      strokeWidth={2}
      fill="none"
      strokeDasharray={isUnlocked ? 'none' : '4,4'}
      markerEnd={`url(#arrow-${isUnlocked ? 'green' : isActive ? 'yellow' : 'gray'})`}
    />
  );
};

interface TechConnectionsProps {
  connections: Array<{ from: { x: number; y: number }; to: { x: number; y: number }; isUnlocked: boolean; isActive: boolean }>;
}

export const TechConnections: React.FC<TechConnectionsProps> = ({ connections }) => {
  return (
    <svg className="absolute inset-0 pointer-events-none" style={{ width: '100%', height: '100%' }}>
      <defs>
        <marker id="arrow-green" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
          <path d="M0,0 L0,6 L9,3 z" fill="#22c55e" />
        </marker>
        <marker id="arrow-yellow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
          <path d="M0,0 L0,6 L9,3 z" fill="#eab308" />
        </marker>
        <marker id="arrow-gray" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
          <path d="M0,0 L0,6 L9,3 z" fill="#d1d5db" />
        </marker>
      </defs>
      {connections.map((conn, index) => (
        <TechConnection
          key={index}
          fromX={conn.from.x}
          fromY={conn.from.y}
          toX={conn.to.x}
          toY={conn.to.y}
          isUnlocked={conn.isUnlocked}
          isActive={conn.isActive}
        />
      ))}
    </svg>
  );
};

export default TechConnections;
