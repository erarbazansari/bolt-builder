import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader, Sparkles } from 'lucide-react';
import { api } from '../utils/axios';

export default function LandingPage() {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState<boolean>(false)
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    
    setLoading(true);
    try {
      const response = await api.post("/template", {
        "prompt": prompt
      })
      if (response?.data?.template) {
        const templateData = response.data.template;
        navigate('/builder', { state: { prompt: prompt.trim(), template: templateData } });
      } else {
        alert("Failed to determine template. Please try again.")
        setLoading(false);
      }
    } catch (error) {
      console.error('Error:', error);
      alert("Something went wrong! Please try again.")
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-8">
      <div className="max-w-3xl w-full">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-500 rounded-2xl mb-6">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-5xl font-bold text-white mb-4">
            Build Anything
          </h1>
          <p className="text-xl text-slate-400">
            Describe your website and watch it come to life
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the website you want to build... (e.g., 'Create a modern portfolio website with a hero section, project gallery, and contact form')"
              className="w-full h-40 px-6 py-4 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={!prompt.trim() || loading}
            className="w-full py-4 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors duration-200 flex items-center justify-center gap-2"
          >
            {loading ? <Loader className='animate-spin' /> :
              <>
                <Sparkles className="w-5 h-5" />
                Start Building
              </>
            }
          </button>
        </form>

        <div className="mt-12 grid grid-cols-3 gap-4 text-center">
          <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
            <div className="text-2xl font-bold text-blue-400 mb-1">Fast</div>
            <div className="text-sm text-slate-400">Instant preview</div>
          </div>
          <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
            <div className="text-2xl font-bold text-blue-400 mb-1">Smart</div>
            <div className="text-sm text-slate-400">AI-powered</div>
          </div>
          <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
            <div className="text-2xl font-bold text-blue-400 mb-1">Simple</div>
            <div className="text-sm text-slate-400">No code needed</div>
          </div>
        </div>
      </div>
    </div>
  );
}
