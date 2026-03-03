import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Code, Eye, Send } from 'lucide-react';
import StepsPanel, { type Step } from './StepsPanel';
import DirectoryTree, { type FileNode } from './DirectoryTree';
import CodeEditor from './CodeEditor';
import Terminal from './Terminal';
import PreviewPane from './PreviewPane';

interface TerminalLine {
  type: 'command' | 'output' | 'error';
  text: string;
}

interface ChatMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';

export default function BuilderPage() {
  const [selectedFile, setSelectedFile] = useState<FileNode | null>(null);
  const [steps, setSteps] = useState<Step[]>([
    { id: '1', title: 'Analyzing prompt', status: 'pending' },
    { id: '2', title: 'Creating project structure', status: 'pending' },
    { id: '3', title: 'Generating components', status: 'pending' },
    { id: '4', title: 'Installing dependencies', status: 'pending' },
    { id: '5', title: 'Building application', status: 'pending' },
  ]);
  const [fileMap, setFileMap] = useState<Map<string, FileNode>>(new Map());
  const [files, setFiles] = useState<FileNode[]>([]);
  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'code' | 'preview'>('code');
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  const location = useLocation();
  const prompt = (location.state?.prompt as string);
  const template = (location.state?.template as string);

  // Rebuild file tree from fileMap
  useEffect(() => {
    if (fileMap.size === 0) {
      setFiles([]);
      return;
    }

    const rootFiles: FileNode[] = [];
    const folderMap = new Map<string, FileNode>();

    // First, separate root files from nested files
    Array.from(fileMap.values()).forEach(file => {
      const pathParts = file.path.split('/').filter(Boolean);
      if (pathParts.length === 0) return;

      if (pathParts.length === 1) {
        // Root level file
        rootFiles.push(file);
      } else {
        // Nested file - ensure folder structure exists
        const rootFolderName = pathParts[0];
        if (!folderMap.has(rootFolderName)) {
          folderMap.set(rootFolderName, {
            name: rootFolderName,
            type: 'folder',
            path: '/' + rootFolderName,
            children: []
          });
        }
      }
    });

    // Build nested folder structure for all nested files
    Array.from(fileMap.values()).forEach(file => {
      const pathParts = file.path.split('/').filter(Boolean);
      if (pathParts.length <= 1) return;

      const rootFolderName = pathParts[0];
      const rootFolder = folderMap.get(rootFolderName)!;

      // Navigate/create folder hierarchy
      let current = rootFolder;
      for (let i = 1; i < pathParts.length - 1; i++) {
        const folderName = pathParts[i];
        const fullPath = '/' + pathParts.slice(0, i + 1).join('/');

        let childFolder = current.children?.find(c => c.name === folderName && c.type === 'folder');
        if (!childFolder) {
          childFolder = {
            name: folderName,
            type: 'folder',
            path: fullPath,
            children: []
          };
          if (!current.children) current.children = [];
          current.children.push(childFolder);
        }
        current = childFolder;
      }

      // Add file to current folder
      const fileName = pathParts[pathParts.length - 1];
      if (!current.children) current.children = [];
      const fileExists = current.children.some(c => c.name === fileName);
      if (!fileExists) {
        current.children.push({
          name: fileName,
          type: 'file',
          path: file.path,
          content: file.content
        });
      }
    });

    // Sort root files and folders
    rootFiles.sort((a, b) => a.name.localeCompare(b.name));
    const sortedFolders = Array.from(folderMap.values()).sort((a, b) => a.name.localeCompare(b.name));

    // Combine: root files first, then folders
    const allFiles = [...rootFiles, ...sortedFolders];
    setFiles(allFiles);
  }, [fileMap]);

  useEffect(() => {
    if (!prompt || !template) return;

    const initBuild = async () => {
      setLoading(true);
      try {
        const eventSource = new EventSource(
          `${BACKEND_URL}/chat?prompt=${encodeURIComponent(prompt)}&template=${encodeURIComponent(template)}`
        );

        eventSource.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);

            if (message.type === 'step') {
              setSteps(prev => prev.map(step =>
                step.title === message.title
                  ? { ...step, status: message.status as any }
                  : step
              ));

              addTerminalLine({
                type: 'output',
                text: `➜ ${message.title}...`
              });
            } else if (message.type === 'file') {
              setFileMap(prev => {
                const newMap = new Map(prev);
                newMap.set(message.path, {
                  name: message.path.split('/').pop() || message.path,
                  type: 'file',
                  path: message.path,
                  content: message.content
                });
                return newMap;
              });
              addTerminalLine({
                type: 'output',
                text: `✓ Created: ${message.path}`
              });
            } else if (message.type === 'output') {
              addTerminalLine({
                type: 'output',
                text: message.data
              });
            } else if (message.type === 'complete') {
              addTerminalLine({
                type: 'output',
                text: '✓ Build completed successfully!'
              });
              setLoading(false);
            } else if (message.type === 'error') {
              addTerminalLine({
                type: 'error',
                text: `✗ Error: ${message.message}`
              });
              setLoading(false);
            }
          } catch (err) {
            console.error('Failed to parse message:', err, 'Raw data:', event.data);
          }
        };

        eventSource.onerror = () => {
          eventSource.close();
          addTerminalLine({
            type: 'error',
            text: '✗ Connection closed'
          });
          setLoading(false);
        };

      } catch (error) {
        console.error('Failed to start build:', error);
        addTerminalLine({
          type: 'error',
          text: `✗ Error: ${error instanceof Error ? error.message : 'Unknown error'}`
        });
        setLoading(false);
      }
    };

    initBuild();
  }, [prompt, template]);

  const addTerminalLine = (line: TerminalLine) => {
    setTerminalLines(prev => [...prev, line]);
  };

  const handleChatSubmit = async (message: string) => {
    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: message,
      timestamp: new Date()
    };
    setChatMessages(prev => [...prev, userMessage]);
    setChatLoading(true);

    try {
      const eventSource = new EventSource(
        `${BACKEND_URL}/chat?prompt=${encodeURIComponent(message)}&template=${encodeURIComponent(template)}`
      );

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === 'file') {
            setFileMap(prev => {
              const newMap = new Map(prev);
              newMap.set(data.path, {
                name: data.path.split('/').pop() || data.path,
                type: 'file',
                path: data.path,
                content: data.content
              });
              return newMap;
            });
          } else if (data.type === 'output') {
            addTerminalLine({
              type: 'output',
              text: data.data
            });
          } else if (data.type === 'complete') {
            eventSource.close();
            const assistantMessage: ChatMessage = {
              id: Date.now().toString(),
              type: 'assistant',
              content: 'Changes applied successfully!',
              timestamp: new Date()
            };
            setChatMessages(prev => [...prev, assistantMessage]);
            setChatLoading(false);
          }
        } catch (err) {
          console.error('Failed to parse message:', err);
        }
      };

      eventSource.onerror = () => {
        eventSource.close();
        setChatLoading(false);
      };
    } catch (error) {
      console.error('Chat error:', error);
      setChatLoading(false);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-slate-900">
      <header className="h-14 bg-slate-800 border-b border-slate-700 flex items-center justify-between px-6 flex-shrink-0">
        <h1 className="text-lg font-semibold text-white">
          Building: {prompt} | {template} application
          {loading && <span className="ml-4 text-blue-400 text-sm">Building...</span>}
        </h1>

        {/* Code/Preview Toggle */}
        {!loading && (
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('code')}
              className={`flex items-center gap-2 px-3 py-1 rounded text-sm font-medium transition-colors ${viewMode === 'code'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
            >
              <Code className="w-4 h-4" />
              Code
            </button>
            <button
              onClick={() => setViewMode('preview')}
              className={`flex items-center gap-2 px-3 py-1 rounded text-sm font-medium transition-colors ${viewMode === 'preview'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
            >
              <Eye className="w-4 h-4" />
              Preview
            </button>
            <button
              onClick={() => setShowChat(!showChat)}
              className={`flex items-center gap-2 px-3 py-1 rounded text-sm font-medium transition-colors ${showChat
                ? 'bg-blue-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
            >
              <Send className="w-4 h-4" />
              Chat
            </button>
          </div>
        )}
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-80 flex-shrink-0 overflow-hidden">
          <StepsPanel steps={steps} />
        </div>

        <div className="w-72 flex-shrink-0 overflow-hidden">
          <DirectoryTree
            files={files}
            onFileSelect={setSelectedFile}
            selectedFile={selectedFile?.path || null}
          />
        </div>

        <div className={`flex-1 flex flex-col overflow-hidden ${showChat ? 'bg-slate-900' : ''}`}>
          <div className="flex-1 overflow-hidden">
            {viewMode === 'code' ? (
              <CodeEditor file={selectedFile} />
            ) : (
              <PreviewPane files={files} />
            )}
          </div>

          <div className="h-64 flex-shrink-0 border-t border-slate-700 overflow-hidden">
            <Terminal lines={terminalLines} />
          </div>
        </div>
      </div>
    </div>
  );
}
