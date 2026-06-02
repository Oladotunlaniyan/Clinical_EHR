import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import { ShieldAlert } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="flex flex-col items-center">
          <div className="w-8 h-8 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin mb-4"></div>
          <p className="text-slate-500 text-sm font-medium">Verifying access...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If roles are restricted and user has no profile (trigger failed) or wrong role
  if (allowedRoles && (!profile || !allowedRoles.includes(profile.role))) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg border border-slate-200 p-8 text-center">
          <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center text-amber-600 mx-auto mb-6">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            {!profile ? 'Profile Not Set Up' : 'Access Denied'}
          </h2>
          <p className="text-slate-600 mb-6 font-medium">
            {!profile 
              ? 'Your staff profile has not been created yet. Please ensure the Supabase triggers are set up.' 
              : 'Your account does not have permission to view this section.'}
          </p>
          <div className="flex flex-col gap-3">
            <button 
              onClick={() => window.location.href = '/'}
              className="w-full bg-slate-900 text-white font-bold py-2.5 rounded-lg hover:bg-slate-800 transition-all"
            >
              Go to Dashboard
            </button>
            {!profile && (
              <a 
                href="https://supabase.com" 
                target="_blank" 
                rel="noreferrer"
                className="text-sm font-bold text-blue-600 hover:underline"
              >
                Help: Set up database triggers
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;
