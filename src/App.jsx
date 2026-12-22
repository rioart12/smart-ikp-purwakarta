import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { DataProvider, useData } from './context/DataContext';
import { ScraperProvider } from './context/ScraperContext';
import Layout from './components/Layout';
import LandingPage from './pages/LandingPage';
import TentangPage from './pages/TentangPage';
import Dashboard from './pages/Dashboard';
import SentimenPage from './pages/SentimenPage';
import TopikPage from './pages/TopikPage';
import LaporanPage from './pages/LaporanPage';

import ScraperPage from './pages/ScraperPage';
import EvaluasiPage from './pages/EvaluasiPage';

// Bridge component to connect ScraperProvider with DataContext's refreshData
function ScraperBridge({ children }) {
    const { refreshData } = useData();
    return (
        <ScraperProvider onScrapingDone={refreshData}>
            {children}
        </ScraperProvider>
    );
}

function App() {
  return (
    <DataProvider>
      <ScraperBridge>
        <BrowserRouter>
          <Routes>
            {/* Landing & standalone pages */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/tentang" element={<TentangPage />} />

            {/* Dashboard pages with sidebar layout */}
            <Route path="/dashboard" element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="sentimen" element={<SentimenPage />} />
              <Route path="topik" element={<TopikPage />} />
              <Route path="laporan" element={<LaporanPage />} />
              <Route path="evaluasi" element={<EvaluasiPage />} />
              <Route path="scraper" element={<ScraperPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ScraperBridge>
    </DataProvider>
  );
}

export default App;
