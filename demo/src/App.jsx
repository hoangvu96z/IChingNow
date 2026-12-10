import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import HomePage from './pages/HomePage';
import FirmPage from './pages/FirmPage';
import ExpertisePage from './pages/ExpertisePage';
import PracticeDetailPage from './pages/PracticeDetailPage';
import InsightsPage from './pages/InsightsPage';
import ArticleDetailPage from './pages/ArticleDetailPage';
import ActivitiesPage from './pages/ActivitiesPage';
import FirmProfilePage from './pages/FirmProfilePage';
import ContactPage from './pages/ContactPage';

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

  return (
    <BrowserRouter basename={basename}>
      <ScrollToTop />
      <Navbar />
      <main id="main-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/firm" element={<FirmPage />} />
          <Route path="/expertise" element={<ExpertisePage />} />
          <Route path="/expertise/:slug" element={<PracticeDetailPage />} />
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="/insights/:slug" element={<ArticleDetailPage />} />
          <Route path="/activities" element={<ActivitiesPage />} />
          <Route path="/profile" element={<FirmProfilePage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </BrowserRouter>
  );
}
