import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import PublicLayout from './components/PublicLayout';
import Login from './pages/Login';
import Register from './pages/auth/Register';
import Home from './pages/Home';
import PublicHome from './pages/PublicHome';
import Bookings from './pages/Bookings';
import Family from './pages/Family';
import Packages from './pages/Packages';
import Profile from './pages/Profile';
import AdminDashboard from './pages/admin/Dashboard';
import AdminBookings from './pages/admin/Bookings';
import AdminPricing from './pages/admin/Pricing';
import AdminAvailability from './pages/admin/Availability';
import AdminUsers from './pages/admin/Users';
import AdminInstructors from './pages/admin/Instructors';
import AdminBoats from './pages/admin/Boats';
import InstructorDashboard from './pages/instructor/Dashboard';
import InstructorSchedule from './pages/instructor/Schedule';
import InstructorBookings from './pages/instructor/Bookings';

// Protected Route Component
const ProtectedRoute: React.FC<{ children: React.ReactNode; roles?: string[] }> = ({ 
  children, 
  roles 
}) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

// Main App Component
const AppContent: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          {/* Public routes */}
          <Route path="/" element={
            <PublicLayout>
              <PublicHome />
            </PublicLayout>
          } />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected routes */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Layout>
                <Home />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/bookings" element={
            <ProtectedRoute>
              <Layout>
                <Bookings />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/family" element={
            <ProtectedRoute>
              <Layout>
                <Family />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/packages" element={
            <ProtectedRoute>
              <Layout>
                <Packages />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/profile" element={
            <ProtectedRoute>
              <Layout>
                <Profile />
              </Layout>
            </ProtectedRoute>
          } />

          {/* Admin routes */}
          <Route path="/admin" element={
            <ProtectedRoute roles={['admin']}>
              <Layout>
                <AdminDashboard />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/admin/bookings" element={
            <ProtectedRoute roles={['admin']}>
              <Layout>
                <AdminBookings />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/admin/pricing" element={
            <ProtectedRoute roles={['admin']}>
              <Layout>
                <AdminPricing />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/admin/availability" element={
            <ProtectedRoute roles={['admin']}>
              <Layout>
                <AdminAvailability />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/admin/users" element={
            <ProtectedRoute roles={['admin']}>
              <Layout>
                <AdminUsers />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/admin/instructors" element={
            <ProtectedRoute roles={['admin']}>
              <Layout>
                <AdminInstructors />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/admin/boats" element={
            <ProtectedRoute roles={['admin']}>
              <Layout>
                <AdminBoats />
              </Layout>
            </ProtectedRoute>
          } />

          {/* Instructor routes */}
          <Route path="/instructor" element={
            <ProtectedRoute roles={['instructor']}>
              <Layout>
                <InstructorDashboard />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/instructor/schedule" element={
            <ProtectedRoute roles={['instructor']}>
              <Layout>
                <InstructorSchedule />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/instructor/bookings" element={
            <ProtectedRoute roles={['instructor']}>
              <Layout>
                <InstructorBookings />
              </Layout>
            </ProtectedRoute>
          } />

          {/* Catch all route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#363636',
              color: '#fff',
            },
            success: {
              duration: 3000,
              iconTheme: {
                primary: '#22c55e',
                secondary: '#fff',
              },
            },
            error: {
              duration: 5000,
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
      </div>
    </Router>
  );
};

// App wrapper with providers
const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;

