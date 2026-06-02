import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Users, 
  FileText, 
  FlaskConical, 
  ClipboardCheck,
  TrendingUp,
  Clock,
  ArrowRight,
  AlertCircle,
  Database
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { MedicalRecord } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';

const Dashboard: React.FC = () => {
  const { profile, loading: authLoading } = useAuth();
  const [stats, setStats] = useState({
    totalPatients: 0,
    todayRecords: 0,
    pendingLabs: 0,
    totalPrescriptions: 0,
  });
  const [recentRecords, setRecentRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const today = format(new Date(), 'yyyy-MM-dd');

        // Note: Using concurrent requests. If tables don't exist yet, these will catch.
        const [
          patientsRes,
          recordsRes,
          labsRes,
          prescriptionsRes,
          recordsDataRes
        ] = await Promise.allSettled([
          supabase.from('patients').select('*', { count: 'exact', head: true }),
          supabase.from('medical_records').select('*', { count: 'exact', head: true }).eq('consultation_date', today),
          supabase.from('laboratory_results').select('*', { count: 'exact', head: true }),
          supabase.from('prescriptions').select('*', { count: 'exact', head: true }),
          supabase.from('medical_records')
            .select('*, patients(full_name), profiles!doctor_id(full_name)')
            .order('created_at', { ascending: false })
            .limit(5)
        ]);

        const getCount = (res: PromiseSettledResult<any>) => 
          res.status === 'fulfilled' && res.value.count ? res.value.count : 0;

        setStats({
          totalPatients: getCount(patientsRes),
          todayRecords: getCount(recordsRes),
          pendingLabs: getCount(labsRes),
          totalPrescriptions: getCount(prescriptionsRes),
        });

        if (recordsDataRes.status === 'fulfilled' && recordsDataRes.value.data) {
          const mappedRecords: MedicalRecord[] = recordsDataRes.value.data.map((record: any) => ({
            ...record,
            patient: record.patients,
            doctor: record.profiles
          }));
          setRecentRecords(mappedRecords);
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading) {
      fetchDashboardData();
    }
  }, [authLoading]);

  if (loading || authLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-12 bg-slate-100 rounded-lg w-1/3 mb-8"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 bg-white rounded-xl border border-slate-200"></div>
          ))}
        </div>
        <div className="h-64 bg-white rounded-xl border border-slate-200"></div>
      </div>
    );
  }

  const statCards = [
    { name: 'Total Patients', value: stats.totalPatients, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { name: "Today's Consultations", value: stats.todayRecords, icon: ClipboardCheck, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { name: 'Pending Lab Tests', value: stats.pendingLabs, icon: FlaskConical, color: 'text-amber-600', bg: 'bg-amber-50' },
    { name: 'Active Prescriptions', value: stats.totalPrescriptions, icon: FileText, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Clinical Dashboard
          </h1>
          <p className="text-slate-500">
            Welcome back{profile ? `, ${profile.full_name}` : ''}. Here's a snapshot of the facility.
          </p>
        </div>
      </div>

      {!profile && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center shrink-0">
            <Database size={24} />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-amber-900 text-lg flex items-center gap-2">
              <AlertCircle size={18} /> Complete Database Setup
            </h3>
            <p className="text-sm text-amber-700 mt-1">
              Your staff profile was not created automatically. This happens if the Supabase triggers in 
              <code className="bg-amber-100/50 px-1 rounded font-mono">supabase/schema.sql</code> 
              haven't been executed in your project yet.
            </p>
          </div>
          <div className="flex flex-col gap-2 w-full md:w-auto">
            <a 
              href="https://supabase.com/dashboard/project/_/sql" 
              target="_blank" 
              rel="noreferrer"
              className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-bold text-center hover:bg-amber-700 transition-colors"
            >
              Open SQL Editor
            </a>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className={cn("p-2 rounded-lg", stat.bg)}>
                <stat.icon className={stat.color} size={24} />
              </div>
              <span className="text-[10px] items-center gap-1 font-bold text-slate-400 uppercase tracking-widest flex">
                <TrendingUp size={12} /> Live
              </span>
            </div>
            <p className="text-sm font-medium text-slate-500 mb-1">{stat.name}</p>
            <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Recent Activity Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="text-slate-400" size={18} />
            <h2 className="font-bold text-slate-900">Recent Medical Consultations</h2>
          </div>
          <Link to="/patients" className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
            View All Patients <ArrowRight size={14} />
          </Link>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50">
                <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Patient Name</th>
                <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Diagnosis</th>
                <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Doctor</th>
                <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Consultation Date</th>
                <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentRecords.length > 0 ? (
                recentRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4 font-medium text-slate-900">
                      {record.patient?.full_name}
                    </td>
                    <td className="px-6 py-4 text-slate-600 truncate max-w-[200px]">
                      {record.diagnosis}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {record.doctor?.full_name}
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-sm">
                      {format(new Date(record.consultation_date), 'MMM d, yyyy')}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link 
                        to={`/patients/${record.patient_id}`}
                        className="text-blue-600 hover:text-blue-700 font-semibold text-sm transition-opacity opacity-60 group-hover:opacity-100"
                      >
                        View Case
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 font-medium">
                    No recent consultations found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
