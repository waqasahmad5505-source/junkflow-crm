import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { DataProvider } from './store/DataContext';
import { AuthProvider } from './store/AuthContext';
import { PublicLayout } from './layouts/PublicLayout';
import { AdminLayout } from './layouts/AdminLayout';

// Public pages
import Home from './pages/public/Home';
import Booking from './pages/public/Booking';
import SharedEstimate from './pages/public/SharedEstimate';
import Portal from './pages/public/Portal';

// Auth pages
import Login from './pages/auth/Login';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

// Admin pages
import Dashboard from './pages/admin/Dashboard';
import Leads from './pages/admin/Leads';
import LeadDetails from './pages/admin/details/LeadDetails';
import Customers from './pages/admin/Customers';
import CustomerDetails from './pages/admin/details/CustomerDetails';
import Jobs from './pages/admin/Jobs';
import JobDetails from './pages/admin/details/JobDetails';
import Schedule from './pages/admin/Schedule';
import Estimates from './pages/admin/Estimates';
import EstimateDetails from './pages/admin/details/EstimateDetails';
import Invoices from './pages/admin/Invoices';
import InvoiceDetails from './pages/admin/details/InvoiceDetails';
import Reports from './pages/admin/Reports';
import Documents from './pages/admin/Documents';
import Settings from './pages/admin/Settings';
import GenericModule from './pages/admin/GenericModule';

import { Toaster } from 'react-hot-toast';

export default function App() {
  return (
    <DataProvider>
      <AuthProvider>
        <Toaster position="top-right" toastOptions={{
          style: {
            background: '#1F2937', // neutral-800
            color: '#fff',
          },
        }} />
        <Router>
          <Routes>
            {/* Public Website Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/book" element={<Booking />} />
            </Route>
            
            <Route path="/estimate/:id" element={<SharedEstimate />} />
            <Route path="/portal/:id" element={<Portal />} />

            {/* Auth Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Internal CRM Routes */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="leads" element={<Leads />} />
              <Route path="leads/:id" element={<LeadDetails />} />
              <Route path="customers" element={<Customers />} />
              <Route path="customers/:id" element={<CustomerDetails />} />
              <Route path="jobs" element={<Jobs />} />
              <Route path="jobs/:id" element={<JobDetails />} />
              <Route path="estimates" element={<Estimates />} />
              <Route path="estimates/:id" element={<EstimateDetails />} />
              <Route path="invoices" element={<Invoices />} />
              <Route path="invoices/:id" element={<InvoiceDetails />} />
              <Route path="reports" element={<Reports />} />
              <Route path="documents" element={<Documents />} />
              <Route path="schedule" element={<Schedule />} />
              <Route path="settings" element={<Settings />} />
              
              {/* Catch-all for other admin routes */}
              <Route path="*" element={<GenericModule title="Module Not Found" />} />
            </Route>
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </DataProvider>
  );
}
