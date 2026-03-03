import { Routes, Route } from 'react-router-dom';
import LandingPage from './components/LandingPage';
import BuilderPage from './components/BuilderPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/builder" element={<BuilderPage />} />
    </Routes>
  );
}

export default App;
