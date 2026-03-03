import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import StepsPanel, { type Step } from './StepsPanel';
import DirectoryTree, { type FileNode } from './DirectoryTree';
import CodeEditor from './CodeEditor';
import Terminal from './Terminal';

const mockSteps: Step[] = [
  { id: '1', title: 'Analyzing prompt', status: 'completed' },
  { id: '2', title: 'Creating project structure', status: 'completed' },
  { id: '3', title: 'Generating components', status: 'in_progress' },
  { id: '4', title: 'Installing dependencies', status: 'pending' },
  { id: '5', title: 'Building application', status: 'pending' },
];

const mockFiles: FileNode[] = [
  {
    name: 'src',
    type: 'folder',
    path: '/src',
    children: [
      {
        name: 'components',
        type: 'folder',
        path: '/src/components',
        children: [
          {
            name: 'Header.tsx',
            type: 'file',
            path: '/src/components/Header.tsx',
            content: `import React from 'react';

export default function Header() {
  return (
    <header className="bg-white shadow">
      <div className="max-w-7xl mx-auto py-6 px-4">
        <h1 className="text-3xl font-bold text-gray-900">
          My Website
        </h1>
      </div>
    </header>
  );
}`,
          },
          {
            name: 'Footer.tsx',
            type: 'file',
            path: '/src/components/Footer.tsx',
            content: `import React from 'react';

export default function Footer() {
  return (
    <footer className="bg-gray-800 text-white py-6">
      <div className="max-w-7xl mx-auto px-4 text-center">
        <p>&copy; 2024 My Website. All rights reserved.</p>
      </div>
    </footer>
  );
}`,
          },
        ],
      },
      {
        name: 'App.tsx',
        type: 'file',
        path: '/src/App.tsx',
        content: `import Header from './components/Header';
import Footer from './components/Footer';

function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <div className="max-w-7xl mx-auto py-12 px-4">
          <h2 className="text-2xl font-semibold mb-4">
            Welcome to My Website
          </h2>
          <p className="text-gray-600">
            This is a sample website created with AI.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default App;`,
      },
      {
        name: 'main.tsx',
        type: 'file',
        path: '/src/main.tsx',
        content: `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);`,
      },
    ],
  },
  {
    name: 'package.json',
    type: 'file',
    path: '/package.json',
    content: `{
  "name": "my-website",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.1",
    "vite": "^5.4.2"
  }
}`,
  },
];

const mockTerminalLines = [
  { type: 'command' as const, text: 'npm install' },
  { type: 'output' as const, text: 'Installing dependencies...' },
  { type: 'output' as const, text: 'added 234 packages in 12s' },
  { type: 'command' as const, text: 'npm run dev' },
  { type: 'output' as const, text: 'VITE v5.4.2 ready in 432 ms' },
  { type: 'output' as const, text: '➜  Local:   http://localhost:5173/' },
];

export default function BuilderPage() {
  const [selectedFile, setSelectedFile] = useState<FileNode | null>(null);
  const location = useLocation();
  const prompt = (location.state?.prompt as string);
  const template = (location.state?.template as string);

  return (
    <div className="h-screen flex flex-col bg-slate-900">
      <header className="h-14 bg-slate-800 border-b border-slate-700 flex items-center px-6 flex-shrink-0">
        <h1 className="text-lg font-semibold text-white">Building: {prompt} | {template} application</h1>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-80 flex-shrink-0">
          <StepsPanel steps={mockSteps} />
        </div>

        <div className="w-72 flex-shrink-0">
          <DirectoryTree
            files={mockFiles}
            onFileSelect={setSelectedFile}
            selectedFile={selectedFile?.path || null}
          />
        </div>

        <div className="flex-1 flex flex-col">
          <div className="flex-1 overflow-hidden">
            <CodeEditor file={selectedFile} />
          </div>

          <div className="h-64 flex-shrink-0 border-t border-slate-700">
            <Terminal lines={mockTerminalLines} />
          </div>
        </div>
      </div>
    </div>
  );
}
