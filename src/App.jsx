import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import About from './pages/About';
import Projects from './pages/Projects';
import Listening from './pages/Listening';
import Uses from './pages/Uses';
import { useTheme } from './hooks/useTheme';
import { useNowPlaying } from './hooks/useNowPlaying';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const { data: music, refresh: refreshMusic } = useNowPlaying();

  return (
    <Routes>
      <Route element={<Layout theme={theme} toggleTheme={toggleTheme} music={music} />}>
        <Route path="/" element={<Home music={music} onRefreshMusic={refreshMusic} />} />
        <Route path="/about" element={<About />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/listening" element={<Listening music={music} onRefreshMusic={refreshMusic} />} />
        <Route path="/uses" element={<Uses />} />
        <Route path="*" element={<Home music={music} onRefreshMusic={refreshMusic} />} />
      </Route>
    </Routes>
  );
}
