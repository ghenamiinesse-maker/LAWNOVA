import React from 'react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

interface PayrollForecastChartProps {
  data: { month: string; amount: number }[];
}

/**
 * GRAPHIQUE PRÉDICTIF - MASSE SALARIALE (Pilier 4)
 */
export const PayrollForecastChart: React.FC<PayrollForecastChartProps> = ({ data }) => {
  return (
    <div className="h-[400px] w-full bg-white rounded-[4rem] p-10 border border-slate-100 shadow-xl overflow-hidden group">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h3 className="text-xl font-black text-slate-900 uppercase">Prévisions Financières</h3>
          <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mt-1">Évolution 2024 (Basée sur l'IA)</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-black uppercase">
          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping"></span>
          Tendance Positive +4.2%
        </div>
      </div>

      <ResponsiveContainer width="100%" height="80%">
        <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2}/>
              <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
          <XAxis 
            dataKey="month" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fontSize: 10, fontWeight: 900, fill: '#94a3b8' }} 
            dy={10}
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fontSize: 10, fontWeight: 900, fill: '#94a3b8' }} 
            tickFormatter={(value) => `${(value / 1000000).toFixed(1)}M`}
          />
          <Tooltip 
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-800">
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-1">{payload[0].payload.month}</p>
                    <p className="text-lg font-black">{payload[0].value?.toLocaleString()} <span className="text-[10px]">DA</span></p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Area 
            type="monotone" 
            dataKey="amount" 
            stroke="#2563eb" 
            strokeWidth={4} 
            fillOpacity={1} 
            fill="url(#colorAmount)" 
            animationDuration={2000}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
