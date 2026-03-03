import { CheckCircle2, Circle, Loader2, Send } from 'lucide-react';
import { useState } from 'react';

export interface Step {
  id: string;
  title: string;
  status: 'pending' | 'in_progress' | 'completed';
}

interface StepsPanelProps {
  steps: Step[];
  onSendMessage?: (message: string) => void;
}

export default function StepsPanel({ steps, onSendMessage }: StepsPanelProps) {
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSendMessage = () => {
    if (message.trim() && !isSending) {
      setIsSending(true);
      onSendMessage?.(message);
      setMessage('');
      setTimeout(() => setIsSending(false), 500);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const completedCount = steps.filter(s => s.status === 'completed').length;
  const progressPercent = steps.length > 0 ? (completedCount / steps.length) * 100 : 0;

  return (
    <div className='flex flex-col h-full bg-slate-900'>
      {/* Header */}
      <div className="border-b border-slate-700">
        <div className="p-5">
          <h2 className="text-lg font-semibold text-white mb-3">Build Progress</h2>
          <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden">
            <div
              className="bg-gradient-to-r from-blue-500 to-blue-400 h-full rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-xs text-slate-400 mt-2">
            {completedCount} of {steps.length} steps completed
          </p>
        </div>
      </div>

      {/* Steps List */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-2">
          {steps.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-slate-500">
              <p className="text-sm">No steps yet</p>
            </div>
          ) : (
            steps.map((step, index) => (
              <div
                key={step.id}
                className={`flex items-start gap-3 p-3 rounded-lg transition-all duration-200 ease-out group hover:translate-x-1 ${step.status === 'in_progress'
                  ? 'bg-gradient-to-r from-blue-500/20 to-blue-600/10 border border-blue-500/40 shadow-lg shadow-blue-500/10'
                  : step.status === 'completed'
                    ? 'bg-slate-800/60 border border-slate-700/50'
                    : 'bg-slate-800/30 border border-slate-700/30'
                  }`}
              >
                <div className="flex-shrink-0 mt-1">
                  {step.status === 'completed' ? (
                    <div className="relative">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 drop-shadow-lg" />
                    </div>
                  ) : step.status === 'in_progress' ? (
                    <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border 2 border-slate-600 bg-slate-800/50" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-mono font-semibold ${step.status === 'completed'
                      ? 'text-emerald-400'
                      : step.status === 'in_progress'
                        ? 'text-blue-400'
                        : 'text-slate-600'
                      }`}>
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3
                      className={`text-sm font-medium transition-colors ${step.status === 'completed'
                        ? 'text-slate-200'
                        : step.status === 'in_progress'
                          ? 'text-white font-semibold'
                          : 'text-slate-500'
                        }`}
                    >
                      {step.title}
                    </h3>
                  </div>
                </div>

                {/* Status Badge */}
                {step.status === 'in_progress' && (
                  <div className="flex-shrink-0 px-2 py-1 bg-blue-500/20 rounded-full border border-blue-500/40">
                    <span className="text-xs font-medium text-blue-300">Running</span>
                  </div>
                )}
                {step.status === 'completed' && (
                  <div className="flex-shrink-0">
                    <span className="text-xs font-medium text-emerald-400">✓</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Message Input */}
      <div className="border-t border-slate-700 p-4 bg-gradient-to-t from-slate-900 to-slate-900/80">
        <div className="flex gap-2 items-end">
          <div className="flex-1 relative">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type here..."
              className="w-full p-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 resize-none focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition-all duration-200 text-sm"
              rows={1}
            />
            {message && (
              <span className="absolute right-3 bottom-3 text-xs text-slate-500">
                {message.length}
              </span>
            )}
          </div>
          <button
            onClick={handleSendMessage}
            disabled={!message.trim() || isSending}
            className={`flex-shrink-0 p-3 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 ${!message.trim() || isSending
              ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
              : 'bg-blue-500 hover:bg-blue-600 text-white shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 hover:scale-105 active:scale-95'
              }`}
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
