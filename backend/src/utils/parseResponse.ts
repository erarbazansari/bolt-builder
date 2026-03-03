export interface ParsedFile {
  path: string;
  content: string;
}

export function parseFilesFromResponse(text: string): ParsedFile[] {
  const files: ParsedFile[] = [];
  
  // Match boltAction elements with filePath attribute
  const fileRegex = /<boltAction[^>]*type="file"[^>]*filePath="([^"]*)"[^>]*>([^<]*(?:<(?!\/boltAction)[^<]*)*)<\/boltAction>/g;
  
  let match;
  while ((match = fileRegex.exec(text)) !== null) {
    const filePath = match[1] || '';
    let content = match[2] || '';
    
    // Decode HTML entities
    content = content
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
    
    if (filePath) {
      files.push({ path: filePath, content });
    }
  }
  
  return files;
}

export function extractSteps(index: number, total: number): { id: string; title: string; status: 'pending' | 'in_progress' | 'completed' } {
  const statuses: Array<'pending' | 'in_progress' | 'completed'> = ['in_progress', 'in_progress', 'in_progress', 'pending', 'pending'];
  const titles = [
    'Analyzing prompt',
    'Creating project structure',
    'Generating components',
    'Installing dependencies',
    'Building application'
  ];
  
  const statusIndex = Math.min(index, statuses.length - 1);
  const titleIndex = Math.min(index, titles.length - 1);
  
  return {
    id: String(index + 1),
    title: titles[titleIndex] || 'Building project',
    status: statuses[statusIndex] || 'pending',
  };
}
