import React from 'react';
import { CheckCircle2, Circle, Clock, CheckCircle } from 'lucide-react';

interface Step {
  id: string;
  label: string;
  ar: string;
  responsible: string;
}

interface Props {
  currentStep: string;
  steps: Step[];
}

const MissionWorkflow: React.FC<Props> = ({ currentStep, steps }) => {
  const currentIdx = steps.findIndex(s => s.id === currentStep);

  return (
    <div className="bg-white rounded-3xl p-8 mb-10 shadow-sm border border-slate-100 overflow-x-auto">
      <div className="flex justify-between items-center min-w-[800px] relative px-10">
        <div className="absolute top-1/2 left-0 w-full h-[3px] bg-slate-100 -translate-y-1/2 rounded-full"></div>
        <div 
          className="absolute top-1/2 left-0 h-[3px] bg-[#006233] -translate-y-1/2 transition-all duration-700 rounded-full" 
          style={{ width: `${(currentIdx / (steps.length - 1)) * 100}%` }}
        ></div>
        
        {steps.map((step, idx) => {
          const isCompleted = currentIdx > idx;
          const isCurrent = currentStep === step.id;
          const isUpcoming = currentIdx < idx;

          return (
            <div key={step.id} className="relative z-10 flex flex-col items-center gap-3">
              <div 
                className={`w-12 h-12 rounded-full flex items-center justify-center border-4 transition-all duration-500 
                ${isCurrent ? 'bg-[#c8973a] border-white scale-125 shadow-xl shadow-amber-900/20' : 
                  isCompleted ? 'bg-[#006233] border-white' : 'bg-white border-slate-200'}`}
              >
                {isCompleted ? (
                  <CheckCircle2 size={24} className="text-white" />
                ) : isCurrent ? (
                  <Clock size={24} className="text-white animate-spin-slow" />
                ) : (
                  <span className="text-slate-400 font-black text-sm">{idx + 1}</span>
                )}
              </div>
              <div className="text-center group-hover:scale-105 transition-transform">
                <p className={`text-[10px] font-black uppercase tracking-widest ${isCurrent ? 'text-slate-900' : 'text-slate-400'}`}>
                  {step.label}
                </p>
                <p className={`text-base font-black ${isCurrent ? 'text-[#c8973a] font-arabic' : 'text-slate-400 font-arabic'}`}>
                  {step.ar}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MissionWorkflow;
