import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import AdminPortalPage from './pages/AdminPortalPage.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import CareerAnalysisPage from './pages/CareerAnalysisPage.jsx';
import ComparisonPage from './pages/ComparisonPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ExplorePage from './pages/ExplorePage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import OpportunityDetailPage from './pages/OpportunityDetailPage.jsx';
import ProfileSettingsPage from './pages/ProfileSettingsPage.jsx';
import SavedApplicationsPage from './pages/SavedApplicationsPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/opportunities/:idOrSlug" element={<OpportunityDetailPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/analysis" element={<CareerAnalysisPage />} />
            <Route path="/applications" element={<SavedApplicationsPage />} />
            <Route path="/compare" element={<ComparisonPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfileSettingsPage />} />
            <Route path="/admin" element={<AdminPortalPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </AuthProvider>
    </BrowserRouter>
  );
}
