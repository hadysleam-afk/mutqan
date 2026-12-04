import { Navigate, Route, Routes } from 'react-router-dom';
import Home from './pages/Home.jsx';
import SurahPage from './pages/SurahPage.jsx';
import ThemeToggle from './components/ThemeToggle.jsx';

export default function App() {
  return (
    <>
      <ThemeToggle />
      <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/surah/:n" element={<SurahPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
