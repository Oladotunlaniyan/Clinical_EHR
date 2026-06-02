import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import PatientDetail from './pages/PatientDetail';
import Users from './pages/Users';
import { isSupabaseConfigured } from './lib/supabase';
import { Settings, ExternalLink, ShieldAlert } from 'lucide-react';

function ConfigRequired() {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const isUrlMalformed = supabaseUrl && !supabaseUrl.startsWith('http');

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-xl border border-slate-200 p-8 text-center">
        <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center text-amber-600 mx-auto mb-6">
          <ShieldAlert size={32} />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Configuration Required</h1>
        
        {isUrlMalformed ? (
          <div className="mb-8 p-4 rounded-lg bg-red-50 border border-red-100 text-left">
            <h2 className="text-red-800 font-bold text-sm mb-1">Invalid URL Format</h2>
            <p className="text-red-700 text-sm leading-relaxed">
              Your <code>VITE_SUPABASE_URL</code> seems to be a key instead of a URL. 
              It should look like <code>https://xyz.supabase.co</code>.
            </p>
          </div>
        ) : (
          <p className="text-slate-600 mb-8 leading-relaxed">
            To start using ClinicalEHR, you need to connect your Supabase project. 
            Please add your credentials to the <strong>Secrets</strong> panel.
          </p>
        )}
        
        <div className="space-y-4 text-left bg-slate-50 p-4 rounded-lg border border-slate-100 mb-8">
          <div className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full text-xs flex items-center justify-center font-bold">1</span>
            <p className="text-sm text-slate-700">Go to your <strong>Supabase Dashboard</strong> &gt; Project Settings &gt; API</p>
          </div>
          <div className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full text-xs flex items-center justify-center font-bold">2</span>
            <p className="text-sm text-slate-700">Add <code>VITE_SUPABASE_URL</code> to AI Studio Secrets</p>
          </div>
          <div className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full text-xs flex items-center justify-center font-bold">3</span>
            <p className="text-sm text-slate-700">Add <code>VITE_SUPABASE_ANON_KEY</code> to AI Studio Secrets</p>
          </div>
        </div>

        <a 
          href="https://supabase.com/dashboard" 
          target="_blank" 
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-blue-600 text-white font-bold py-2.5 px-6 rounded-lg hover:bg-blue-700 transition-all shadow-sm"
        >
          Open Supabase Dashboard <ExternalLink size={18} />
        </a>
      </div>
    </div>
  );
}

export default function App() {
  if (!isSupabaseConfigured) {
    return <ConfigRequired />;
  }
  return (
       <Router>
    <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/patients" element={<Patients />} />
            <Route path="/patients/:id" element={<PatientDetail />} />
            <Route path="/users" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Users />
              </ProtectedRoute>
            } />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    </AuthProvider>
      </Router>
  );
}
