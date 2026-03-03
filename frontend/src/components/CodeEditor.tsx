import Editor from '@monaco-editor/react';
import { FileNode } from './DirectoryTree';

interface CodeEditorProps {
  file: FileNode | null;
}

const getLanguageFromFilename = (filename: string): string => {
  const ext = filename.split('.').pop()?.toLowerCase();
  const languageMap: Record<string, string> = {
    'ts': 'typescript',
    'tsx': 'typescript',
    'js': 'javascript',
    'jsx': 'javascript',
    'json': 'json',
    'css': 'css',
    'html': 'html',
    'md': 'markdown',
    'py': 'python',
    'java': 'java',
    'cpp': 'cpp',
    'c': 'c',
    'go': 'go',
    'rs': 'rust',
  };
  return languageMap[ext || ''] || 'plaintext';
};

export default function CodeEditor({ file }: CodeEditorProps) {
  if (!file) {
    return (
      <div className="h-full bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-slate-500 text-lg mb-2">No file selected</div>
          <div className="text-slate-600 text-sm">
            Select a file from the directory tree to view its contents
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-slate-900">
      <div className="h-12 bg-slate-800 border-b border-slate-700 flex items-center px-4">
        <span className="text-sm text-slate-300">{file.name}</span>
      </div>
      <div className="h-[calc(100%-3rem)]">
        <Editor
          height="100%"
          language={getLanguageFromFilename(file.name)}
          value={file.content || ''}
          theme="vs-dark"
          options={{
            readOnly: true,
            minimap: { enabled: false },
            fontSize: 14,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
          }}
        />
      </div>
    </div>
  );
}
