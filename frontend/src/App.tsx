import { useState } from 'react';
import LandingPage from './components/LandingPage';
import BuilderPage from './components/BuilderPage';

function App() {
  const [currentPage, setCurrentPage] = useState<'landing' | 'builder'>('landing');
  const [prompt, setPrompt] = useState('');

  const handlePromptSubmit = (userPrompt: string) => {
    setPrompt(userPrompt);
    setCurrentPage('builder');
  };

  return (
    <>
      {currentPage === 'landing' && (
        <LandingPage onSubmit={handlePromptSubmit} />
      )}
      {currentPage === 'builder' && (
        <BuilderPage prompt={prompt} />
      )}
    </>
  );
}

export default App;
