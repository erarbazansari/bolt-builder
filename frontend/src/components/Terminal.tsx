import { Terminal as TerminalIcon } from 'lucide-react';

interface TerminalLine {
  type: 'command' | 'output' | 'error';
  text: string;
}

interface TerminalProps {
  lines: TerminalLine[];
}

export default function Terminal({ lines }: TerminalProps) {
  return (
    <div className="h-full bg-slate-950 flex flex-col">
      <div className="h-10 bg-slate-900 border-t border-slate-700 flex items-center px-4 gap-2 flex-shrink-0">
        <TerminalIcon className="w-4 h-4 text-slate-400" />
        <span className="text-sm text-slate-400 font-medium">Terminal</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 font-mono text-sm">
        {lines.length === 0 ? (
          <div className="text-slate-600">
            <span className="text-green-400">$</span> Waiting for commands...
          </div>
        ) : (
          lines.map((line, index) => (
            <div
              key={index}
              className={`${
                line.type === 'command'
                  ? 'text-white'
                  : line.type === 'error'
                  ? 'text-red-400'
                  : 'text-slate-400'
              }`}
            >
              {line.type === 'command' && (
                <span className="text-green-400 mr-2">$</span>
              )}
              {line.text}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
