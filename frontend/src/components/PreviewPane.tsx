import { useEffect, useRef, useState } from 'react';
import { FileNode } from './DirectoryTree';
import { AlertCircle, Loader } from 'lucide-react';

interface PreviewPaneProps {
    files: FileNode[];
}

// Global WebContainer instance to prevent multiple boots
let webContainerInstance: any = null;
let isBooting = false;

export default function PreviewPane({ files }: PreviewPaneProps) {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [serverUrl, setServerUrl] = useState<string | null>(null);
    const hasInitialized = useRef(false);

    useEffect(() => {
        if (files.length === 0) {
            setLoading(true);
            return;
        }

        // Only initialize once, prevent re-mounting from causing multiple boots
        if (hasInitialized.current) {
            return;
        }
        hasInitialized.current = true;

        const initWebContainer = async () => {
            try {
                setLoading(true);
                setError(null);
                setServerUrl(null);

                // If WebContainer is already booted, reuse it
                if (webContainerInstance) {
                    await setupFilesAndServer(webContainerInstance);
                    return;
                }

                // Prevent multiple boot attempts
                if (isBooting) {
                    return;
                }
                isBooting = true;

                // Import and boot WebContainer only once
                const { WebContainer } = await import('@webcontainer/api');
                webContainerInstance = await WebContainer.boot();
                isBooting = false;

                await setupFilesAndServer(webContainerInstance);
            } catch (err) {
                isBooting = false;
                const errorMsg = err instanceof Error ? err.message : 'Failed to initialize WebContainer';
                console.error('WebContainer error:', err);
                setError(errorMsg);
                setLoading(false);
            }
        };

        const setupFilesAndServer = async (webcontainer: any) => {
            try {
                // Collect all files
                const fileMap = new Map<string, FileNode>();
                const collectFiles = (node: FileNode) => {
                    if (node.type === 'file') {
                        fileMap.set(node.path, node);
                    }
                    if (node.children) {
                        node.children.forEach(collectFiles);
                    }
                };

                files.forEach(collectFiles);

                // Write files to WebContainer - normalize paths first
                for (const [path, file] of fileMap) {
                    // Remove leading slash from path
                    const normalizedPath = path.startsWith('/') ? path.slice(1) : path;
                    const pathParts = normalizedPath.split('/').filter(Boolean);

                    if (pathParts.length === 0) {
                        console.warn('Skipping invalid path:', path);
                        continue;
                    }

                    // Create directory structure (skip for root files)
                    if (pathParts.length > 1) {
                        for (let i = 1; i < pathParts.length; i++) {
                            const dirPath = pathParts.slice(0, i).join('/');
                            try {
                                await webcontainer.fs.mkdir(dirPath, { recursive: true });
                            } catch (e) {
                                // Directory might already exist
                            }
                        }
                    }

                    // Write file
                    try {
                        await webcontainer.fs.writeFile(normalizedPath, file.content || '');
                    } catch (err) {
                        console.error(`✗ Failed to write file ${normalizedPath}:`, err);
                    }
                }

                // Verify package.json exists
                const hasPackageJson = Array.from(fileMap.keys()).some(p => p.endsWith('package.json'));

                if (!hasPackageJson) {
                    throw new Error('package.json not found in generated files');
                }

                // Install dependencies with timeout
                try {
                    const installProcess = await webcontainer.spawn('npm', [
                        'install',
                        '--prefer-offline',
                        '--no-audit',
                        '--no-fund',
                        '--legacy-peer-deps'
                    ]);

                    // Pipe install output to console, filtering ANSI codes
                    installProcess.output.pipeTo(
                        new WritableStream({
                            write(data: string) {
                                // Filter out ANSI escape codes and control characters
                                const cleaned = data
                                    .replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '')  // Remove ANSI escape sequences
                                    .replace(/[\u0000-\u001F\u007F]/g, '')  // Remove control characters
                                    .trim();
                                
                                if (cleaned && cleaned.length > 2 && !cleaned.match(/^[\s\-/|\\]+$/)) {
                                    console.log('[npm]', cleaned);
                                }
                            }
                        })
                    );

                    // Race between install completion and timeout (180s = 3 minutes for npm install)
                    const installPromise = installProcess.exit;
                    const timeoutPromise = new Promise<number>((_, reject) =>
                        setTimeout(() => reject(new Error('npm install timeout (180s). Installation is taking too long.')), 180000)
                    );

                    // Wait for npm install to complete with timeout protection
                    console.log('[WebContainer] Starting npm install...');
                    try {
                        const installCode = await Promise.race([installPromise, timeoutPromise]);
                        console.log('[WebContainer] npm install completed with code:', installCode);
                    } catch (installErr) {
                        const errorMsg = installErr instanceof Error ? installErr.message : 'Unknown error';
                        console.error('[WebContainer] npm install error:', errorMsg);
                        throw new Error(`npm install failed: ${errorMsg}`);
                    }

                    console.log('[WebContainer] Starting npm run dev...');
                    const devProcess = await webcontainer.spawn('npm', ['run', 'dev']);

                    let serverUrlFromOutput = '';
                    let devTimeoutId: any = null;

                    const serverReadyResolve = new Promise<string>((resolve, reject) => {
                        // Both server-ready event and output parsing
                        const checkServerReady = () => {
                            if (serverUrlFromOutput) {
                                console.log('[WebContainer] ✓ Server ready at:', serverUrlFromOutput);
                                if (devTimeoutId) clearTimeout(devTimeoutId);
                                setServerUrl(serverUrlFromOutput);
                                if (iframeRef.current) {
                                    console.log('[WebContainer] Setting iframe src to:', serverUrlFromOutput);
                                    iframeRef.current.src = serverUrlFromOutput;
                                }
                                setLoading(false);
                                resolve(serverUrlFromOutput);
                            }
                        };

                        // Parse dev server output for URL with comprehensive logging
                        devProcess.output.pipeTo(
                            new WritableStream({
                                write(data: string) {
                                    // Filter ANSI codes FIRST before any processing
                                    const cleaned = data
                                        .replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '') // Remove ANSI escape sequences
                                        .replace(/[\u0000-\u001F\u007F]/g, '') // Remove control characters
                                        .trim();

                                    if (cleaned) {
                                        console.log('[dev-output]', cleaned);
                                    }

                                    // Look for Vite's "Local:" output pattern in CLEANED data
                                    const localMatch = cleaned.match(/Local:\s*(https?:\/\/[^\s]+)/);
                                    if (localMatch && !serverUrlFromOutput) {
                                        serverUrlFromOutput = localMatch[1];
                                        console.log('[WebContainer] ✓ Server detected at:', serverUrlFromOutput);
                                        checkServerReady();
                                        return;
                                    }

                                    // Look for "http://localhost:XXXX" pattern
                                    if (!serverUrlFromOutput) {
                                        const localhostMatch = cleaned.match(/(https?:\/\/localhost:\d+)/);
                                        if (localhostMatch) {
                                            serverUrlFromOutput = localhostMatch[1];
                                            console.log('[WebContainer] ✓ Server detected at:', serverUrlFromOutput);
                                            checkServerReady();
                                            return;
                                        }
                                    }

                                    // Look for "http://127.0.0.1:XXXX" pattern
                                    if (!serverUrlFromOutput) {
                                        const ipMatch = cleaned.match(/(https?:\/\/127\.0\.0\.1:\d+)/);
                                        if (ipMatch) {
                                            serverUrlFromOutput = ipMatch[1];
                                            console.log('[WebContainer] ✓ Server detected at:', serverUrlFromOutput);
                                            checkServerReady();
                                            return;
                                        }
                                    }

                                    // Check for common server indicators
                                    if (!serverUrlFromOutput && (cleaned.includes('VITE') || cleaned.includes('ready in'))) {
                                        console.log('[WebContainer] Server initialization detected...');
                                    }
                                }
                            })
                        );

                        // Also listen for server-ready event as fallback
                        webcontainer.on('server-ready', (_port: number, url: string) => {
                            console.log('[WebContainer] server-ready event fired with URL:', url);
                            if (!serverUrlFromOutput) {
                                serverUrlFromOutput = url;
                                checkServerReady();
                            }
                        });

                        // Timeout for dev server with smart fallback
                        devTimeoutId = setTimeout(() => {
                            if (!serverUrlFromOutput) {
                                console.log('[WebContainer] Dev server timeout - attempting fallback port detection');
                                // Try common ports used by Vite
                                const commonPorts = [5174, 5173, 3000, 8000, 8080];
                                for (const port of commonPorts) {
                                    const testUrl = `http://localhost:${port}`;
                                    serverUrlFromOutput = testUrl;
                                    console.log('[WebContainer] Attempting fallback server at:', testUrl);
                                    checkServerReady();
                                    return;
                                }
                                // If all fallbacks fail
                                const msg = 'Dev server startup timeout. Could not detect server URL.';
                                console.error('[WebContainer]', msg);
                                reject(new Error(msg));
                            }
                        }, 150000); // Increased to 150 seconds
                    });

                    // Wait for server to be ready
                    try {
                        await serverReadyResolve;
                    } catch (serverErr) {
                        const errorMsg = serverErr instanceof Error ? serverErr.message : 'Server failed to start';
                        console.error('[WebContainer] Server startup error:', errorMsg);
                        throw serverErr;
                    }

                    // Handle dev process errors
                    devProcess.exit.then((code: number) => {
                        console.log('[WebContainer] Dev server exited with code:', code);
                        if (code !== 0 && code !== null) {
                            console.error('[WebContainer] Dev server error:', code);
                            if (!serverUrl) {
                                setError(`Dev server failed (exit code: ${code}). Check console for details.`);
                                setLoading(false);
                            }
                        }
                    }).catch((err: any) => {
                        console.error('[WebContainer] Dev process exception:', err);
                        if (!serverUrl) {
                            setError(`Dev process error: ${err.message}`);
                            setLoading(false);
                        }
                    });

                    return;
                } catch (err) {
                    const errorMsg = err instanceof Error ? err.message : 'Failed to install dependencies or start server';
                    console.error('Setup error:', err);
                    setError(errorMsg);
                    setLoading(false);
                }
            } catch (outerErr) {
                const errorMsg = outerErr instanceof Error ? outerErr.message : 'Failed to initialize WebContainer';
                console.error('Initialization error:', outerErr);
                setError(errorMsg);
                setLoading(false);
            }
        };

        initWebContainer();
    }, []);

    if (loading) {
        return (
            <div className="h-full bg-slate-900 flex items-center justify-center">
                <div className="text-center">
                    <Loader className="w-12 h-12 text-blue-400 mx-auto mb-4 animate-spin" />
                    <div className="text-slate-300 text-lg mb-2 font-medium">Starting Preview</div>
                    <div className="text-slate-500 text-sm">Installing dependencies and starting dev server...</div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="h-full bg-slate-900 flex items-center justify-center p-8">
                <div className="text-center max-w-md">
                    <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                    <div className="text-red-400 text-lg mb-2 font-medium">Preview Error</div>
                    <div className="text-slate-400 text-sm mb-4">{error}</div>
                    <div className="text-slate-500 text-xs bg-slate-800 p-3 rounded">
                        WebContainer requires a modern browser with support for Web Workers and SharedArrayBuffer.
                        Try using a recent version of Chrome, Edge, or Firefox.
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="h-full bg-white overflow-hidden">
            <iframe
                ref={iframeRef}
                title="Project Preview"
                className="w-full h-full border-none"
                sandbox="allow-scripts allow-popups allow-forms allow-modals allow-orientation-lock allow-pointer-lock allow-downloads"
            />
        </div>
    );
}
