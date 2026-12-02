import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { CanvasProvider } from './context/CanvasContext';
import ProtectedRoute from './components/common/ProtectedRoute';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ProfilePage from './pages/ProfilePage';
import WorkspacesPage from './pages/WorkspacesPage';
import BoardsListPage from './pages/BoardsListPage';
import CanvasWorkspacePage from './pages/CanvasWorkspacePage';
import WorkspaceMembersPage from './pages/WorkspaceMembersPage';
import ReportsPage from './pages/ReportsPage';
import AdminRbacPage from './pages/AdminRbacPage';
import AuditLogsPage from './pages/AuditLogsPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <CanvasProvider>
          <Router>
            <Routes>
              {/* Rutas Públicas de Autenticación */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />

              {/* Rutas Protegidas del Sistema */}
              <Route path="/" element={<Navigate to="/workspaces" replace />} />
              
              <Route path="/profile" element={
                <ProtectedRoute><ProfilePage /></ProtectedRoute>
              } />

              <Route path="/workspaces" element={
                <ProtectedRoute><WorkspacesPage /></ProtectedRoute>
              } />

              <Route path="/workspace/:workspaceId/boards" element={
                <ProtectedRoute><BoardsListPage /></ProtectedRoute>
              } />

              <Route path="/board/:boardId/canvas" element={
                <ProtectedRoute><CanvasWorkspacePage /></ProtectedRoute>
              } />

              <Route path="/workspace/:workspaceId/members" element={
                <ProtectedRoute><WorkspaceMembersPage /></ProtectedRoute>
              } />

              <Route path="/reports" element={
                <ProtectedRoute><ReportsPage /></ProtectedRoute>
              } />

              {/* Rutas Administrativas y Seguridad (RBAC / Auditoría) */}
              <Route path="/admin/roles" element={
                <ProtectedRoute requiredRole="ADMIN"><AdminRbacPage /></ProtectedRoute>
              } />

              <Route path="/admin/audit-logs" element={
                <ProtectedRoute requiredRole="ADMIN"><AuditLogsPage /></ProtectedRoute>
              } />

              {/* Manejo de Rutas Inexistentes */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Router>
        </CanvasProvider>
      </SocketProvider>
    </AuthProvider>
  );
}