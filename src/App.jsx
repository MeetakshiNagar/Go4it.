import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import AdminPortalPage from './pages/AdminPortalPage.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import CareerAnalysisPage from './pages/CareerAnalysisPage.jsx';
import ComparisonPage from './pages/ComparisonPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ExplorePage from './pages/ExplorePage.jsx';
import LandingPage from './pages/LandingPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import OpportunityDetailPage from './pages/OpportunityDetailPage.jsx';
import ProfileSettingsPage from './pages/ProfileSettingsPage.jsx';
import SavedApplicationsPage from './pages/SavedApplicationsPage.jsx';

function HomeRoute() {
  const { user, authLoading } = useAuth();
  if (authLoading) {
    return <div className="min-h-screen bg-[#F7FAF9]" />;
  }
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }
  return <LandingPage />;
}

function AdminRoute({ children }) {
  const { user, authLoading } = useAuth();
  if (authLoading) {
    return <div className="h-64 bg-white border border-[#DCEAE5] rounded-2xl animate-pulse" />;
  }
  if (!user || user.role !== 'ADMIN') {
    return <Navigate to={user ? '/dashboard' : '/'} replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<HomeRoute />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/opportunities/:idOrSlug" element={<OpportunityDetailPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/analysis" element={<CareerAnalysisPage />} />
            <Route path="/applications" element={<SavedApplicationsPage />} />
            <Route path="/compare" element={<ComparisonPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfileSettingsPage />} />
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminPortalPage />
                </AdminRoute>
              }
            />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </AuthProvider>
    </BrowserRouter>
  );
}
