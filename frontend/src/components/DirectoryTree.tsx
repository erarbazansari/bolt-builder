import { useState } from 'react';
import { ChevronRight, ChevronDown, Folder, File } from 'lucide-react';

export interface FileNode {
  name: string;
  type: 'file' | 'folder';
  path: string;
  children?: FileNode[];
  content?: string;
}

interface DirectoryTreeProps {
  files: FileNode[];
  onFileSelect: (file: FileNode) => void;
  selectedFile: string | null;
}

interface TreeNodeProps {
  node: FileNode;
  level: number;
  onFileSelect: (file: FileNode) => void;
  selectedFile: string | null;
}

function TreeNode({ node, level, onFileSelect, selectedFile }: TreeNodeProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  const handleClick = () => {
    if (node.type === 'folder') {
      setIsExpanded(!isExpanded);
    } else {
      onFileSelect(node);
    }
  };

  return (
    <div>
      <div
        onClick={handleClick}
        className={`flex items-center gap-2 px-3 py-1.5 cursor-pointer hover:bg-slate-700/50 transition-colors ${
          selectedFile === node.path ? 'bg-blue-500/20 text-blue-400' : 'text-slate-300'
        }`}
        style={{ paddingLeft: `${level * 12 + 12}px` }}
      >
        {node.type === 'folder' ? (
          <>
            {isExpanded ? (
              <ChevronDown className="w-4 h-4 flex-shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 flex-shrink-0" />
            )}
            <Folder className="w-4 h-4 flex-shrink-0 text-blue-400" />
          </>
        ) : (
          <>
            <div className="w-4" />
            <File className="w-4 h-4 flex-shrink-0 text-slate-400" />
          </>
        )}
        <span className="text-sm truncate">{node.name}</span>
      </div>

      {node.type === 'folder' && isExpanded && node.children && (
        <div>
          {node.children.map((child) => (
            <TreeNode
              key={child.path}
              node={child}
              level={level + 1}
              onFileSelect={onFileSelect}
              selectedFile={selectedFile}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function DirectoryTree({ files, onFileSelect, selectedFile }: DirectoryTreeProps) {
  return (
    <div className="h-full bg-slate-800 border-r border-slate-700 overflow-y-auto">
      <div className="p-3 border-b border-slate-700">
        <h2 className="text-sm font-semibold text-white">Files</h2>
      </div>

      <div className="py-2">
        {files.map((node) => (
          <TreeNode
            key={node.path}
            node={node}
            level={0}
            onFileSelect={onFileSelect}
            selectedFile={selectedFile}
          />
        ))}
      </div>
    </div>
  );
}
