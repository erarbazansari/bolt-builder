import { CheckCircle2, Circle, Loader2 } from 'lucide-react';

export interface Step {
  id: string;
  title: string;
  status: 'pending' | 'in_progress' | 'completed';
}

interface StepsPanelProps {
  steps: Step[];
}

export default function StepsPanel({ steps }: StepsPanelProps) {
  return (
    <div className="h-full bg-slate-900 border-r border-slate-700 overflow-y-auto">
      <div className="p-4 border-b border-slate-700">
        <h2 className="text-lg font-semibold text-white">Build Steps</h2>
        <p className="text-sm text-slate-400 mt-1">
          {steps.filter(s => s.status === 'completed').length} of {steps.length} completed
        </p>
      </div>

      <div className="p-4 space-y-3">
        {steps.map((step, index) => (
          <div
            key={step.id}
            className={`flex items-start gap-3 p-3 rounded-lg transition-colors ${
              step.status === 'in_progress'
                ? 'bg-blue-500/10 border border-blue-500/30'
                : step.status === 'completed'
                ? 'bg-slate-800/50'
                : 'bg-slate-800/30'
            }`}
          >
            <div className="flex-shrink-0 mt-0.5">
              {step.status === 'completed' ? (
                <CheckCircle2 className="w-5 h-5 text-green-400" />
              ) : step.status === 'in_progress' ? (
                <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
              ) : (
                <Circle className="w-5 h-5 text-slate-600" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-slate-500">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3
                  className={`text-sm font-medium ${
                    step.status === 'completed'
                      ? 'text-slate-300'
                      : step.status === 'in_progress'
                      ? 'text-white'
                      : 'text-slate-500'
                  }`}
                >
                  {step.title}
                </h3>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
