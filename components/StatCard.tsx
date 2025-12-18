import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  color?: 'primary' | 'secondary' | 'green' | 'amber';
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, color = 'primary' }) => {
  const colorClasses = {
    primary: 'bg-primary-50 text-primary-600',
    secondary: 'bg-secondary-50 text-secondary-700',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
  };

  return (
    <div className="h-full bg-white px-8 py-8 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between hover:shadow-md transition-all duration-200 min-h-[180px]">
      <div className="flex flex-col justify-center h-full gap-3">
        <p className="text-base font-bold text-slate-400 uppercase tracking-wider">{title}</p>
        <h3 className="text-5xl font-extrabold text-slate-800 tracking-tight leading-none">{value}</h3>
      </div>
      <div className={`p-5 rounded-2xl ${colorClasses[color]} bg-opacity-60 flex-shrink-0`}>
        <Icon size={40} strokeWidth={2} />
      </div>
    </div>
  );
};

export default StatCard;