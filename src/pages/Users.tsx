import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Users as UsersIcon, 
  Shield, 
  ShieldCheck, 
  ShieldAlert, 
  UserCircle,
  MoreVertical,
  AlertTriangle
} from 'lucide-react';
import { format } from 'date-fns';
import { Profile, UserRole } from '../types';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';

const Users: React.FC = () => {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const { profile: currentUserProfile } = useAuth();

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('role', { ascending: true });

      if (error) throw error;
      setProfiles(data || []);
    } catch (error) {
      console.error('Error fetching profiles:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateRole = async (userId: string, newRole: UserRole) => {
    if (currentUserProfile?.role !== 'admin') {
      alert('Only administrators can change staff roles.');
      return;
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);

      if (error) throw error;
      
      // Update local state
      setProfiles(prev => prev.map(p => p.id === userId ? { ...p, role: newRole } : p));
    } catch (error) {
      console.error('Error updating role:', error);
      alert('Failed to update role. Ensure you have proper database permissions.');
    }
  };

  const getRoleIcon = (role: UserRole) => {
    switch (role) {
      case 'admin': return { icon: ShieldCheck, color: 'text-rose-600', bg: 'bg-rose-50' };
      case 'doctor': return { icon: Shield, color: 'text-blue-600', bg: 'bg-blue-50' };
      case 'nurse': return { icon: ShieldAlert, color: 'text-emerald-600', bg: 'bg-emerald-50' };
      case 'records_officer': return { icon: UsersIcon, color: 'text-amber-600', bg: 'bg-amber-50' };
      default: return { icon: UserCircle, color: 'text-slate-600', bg: 'bg-slate-50' };
    }
  };

  const isAdmin = currentUserProfile?.role === 'admin';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Staff Management</h1>
          <p className="text-slate-500">View and manage roles of healthcare professionals in the system.</p>
        </div>
        {!loading && profiles.length === 0 && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-100 rounded-lg text-amber-700 text-xs font-medium">
            <AlertTriangle size={14} />
            Database Setup Required
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Staff Member</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Access Role</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Joined Date</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right text-transparent">Settings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                [...Array(3)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={4} className="px-6 py-8">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-slate-100 rounded-full"></div>
                        <div className="space-y-2 flex-1">
                          <div className="h-4 bg-slate-100 rounded w-1/4"></div>
                          <div className="h-3 bg-slate-100 rounded w-1/3"></div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              ) : profiles.length > 0 ? (
                profiles.map((p) => {
                  const { icon: Icon, color, bg } = getRoleIcon(p.role);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={cn("w-10 h-10 rounded-full flex items-center justify-center font-bold text-slate-600", bg, color)}>
                            {p.full_name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{p.full_name}</p>
                            <p className="text-xs text-slate-400 flex items-center gap-1">
                               Staff ID: {p.id.slice(0, 8)}...
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {isAdmin ? (
                          <div className="relative inline-block">
                            <select 
                              value={p.role}
                              onChange={(e) => updateRole(p.id, e.target.value as UserRole)}
                              className={cn(
                                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-tight border border-slate-200 focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none outline-none pr-8",
                                bg, color
                              )}
                            >
                              <option value="admin">Admin</option>
                              <option value="doctor">Doctor</option>
                              <option value="nurse">Nurse</option>
                              <option value="records_officer">Records Officer</option>
                            </select>
                            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                              <MoreVertical size={12} className={color} />
                            </div>
                          </div>
                        ) : (
                          <div className={cn("inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-tight", bg, color)}>
                            <Icon size={14} />
                            {p.role.replace('_', ' ')}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col text-slate-600">
                          <span className="text-sm font-medium">{format(new Date(p.created_at), 'MMM d, yyyy')}</span>
                          <span className="text-[10px] text-slate-400">At {format(new Date(p.created_at), 'HH:mm')} UTC</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {isAdmin && (
                           <button className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-all">
                            <MoreVertical size={20} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={4} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center max-w-sm mx-auto">
                      <div className="w-12 h-12 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mb-4">
                        <AlertTriangle size={24} />
                      </div>
                      <h3 className="text-slate-900 font-bold text-lg">No Profiles Found</h3>
                      <p className="text-slate-500 text-sm mt-1 mb-6">
                        The <code>profiles</code> table is empty. This usually happens if the Supabase Auth Trigger in <code>supabase/schema.sql</code> hasn't been executed.
                      </p>
                      <div className="w-full bg-slate-50 p-4 rounded-lg border border-slate-200 text-left">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Quick Fix</p>
                        <p className="text-xs text-slate-600 mb-3">Copy the SQL from <code>supabase/schema.sql</code> and run it in the Supabase SQL Editor.</p>
                        <a 
                          href="https://supabase.com/dashboard/project/_/sql" 
                          target="_blank" 
                          rel="noreferrer"
                          className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1"
                        >
                          Go to Supabase SQL Editor
                        </a>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      
      <div className="bg-blue-50 p-6 rounded-xl border border-blue-100 flex items-start gap-4">
        <ShieldCheck className="text-blue-600 shrink-0" size={24} />
        <div>
          <h4 className="font-bold text-blue-900 text-sm italic">Admin Notice</h4>
          <p className="text-sm text-blue-700 mt-1 leading-relaxed">
            Staff roles are currently assigned as 'nurse' by default upon registration (except for the first user). 
            Administrators can upgrade staff members to 'doctor', 'records_officer', or 'admin' using the dropdown settings.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Users;
