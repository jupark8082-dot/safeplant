import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import Layout from './components/Layout';

import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import WorkOrdersPage from './pages/WorkOrdersPage';
import WorkOrderDetailPage from './pages/WorkOrderDetailPage';
import SupervisorPage from './pages/SupervisorPage';
import RegisterPage from './pages/RegisterPage';
import GatePage from './pages/GatePage';
import UnauthorizedPage from './pages/UnauthorizedPage';

function AppRoutes() {
  return (
    <Routes>
      {/* 공개 라우트 */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* 보호된 라우트 — Layout 안에 렌더링 */}
      <Route path="/dashboard" element={
        <PrivateRoute allowedRoles={['admin']}>
          <Layout><DashboardPage /></Layout>
        </PrivateRoute>
      } />
      <Route path="/work-orders" element={
        <PrivateRoute>
          <Layout><WorkOrdersPage /></Layout>
        </PrivateRoute>
      } />
      <Route path="/work-orders/:id" element={
        <PrivateRoute>
          <Layout><WorkOrderDetailPage /></Layout>
        </PrivateRoute>
      } />
      <Route path="/supervisor" element={
        <PrivateRoute allowedRoles={['supervisor', 'admin']}>
          <Layout><SupervisorPage /></Layout>
        </PrivateRoute>
      } />
      <Route path="/register" element={
        <PrivateRoute allowedRoles={['subcontractor', 'admin']}>
          <Layout><RegisterPage /></Layout>
        </PrivateRoute>
      } />
      <Route path="/gate" element={
        <PrivateRoute allowedRoles={['gate', 'admin']}>
          <Layout><GatePage /></Layout>
        </PrivateRoute>
      } />

      {/* 기본 리다이렉트 */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
