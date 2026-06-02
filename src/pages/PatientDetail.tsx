import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { 
  User, 
  Calendar, 
  MapPin, 
  Phone, 
  Heart, 
  History, 
  Pill, 
  FlaskConical, 
  Plus,
  Loader2,
  ChevronLeft,
  Search,
  FileBox,
  Edit2,
  Trash2,
  X,
  ClipboardList
} from 'lucide-react';
import { format } from 'date-fns';
import { Patient, MedicalRecord, Prescription, LabResult } from '../types';
import { useAuth } from '../contexts/AuthContext';

const PatientDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  
  const [patient, setPatient] = useState<Patient | null>(null);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [labs, setLabs] = useState<LabResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'history' | 'prescriptions' | 'labs'>('history');

  // Modal states
  const [modalType, setModalType] = useState<'record' | 'prescription' | 'lab' | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [recordForm, setRecordForm] = useState({ symptoms: '', diagnosis: '', treatment: '', consultation_date: format(new Date(), 'yyyy-MM-dd') });
  const [prescriptionForm, setPrescriptionForm] = useState({ drug_name: '', dosage: '', duration: '' });
  const [labForm, setLabForm] = useState({ test_type: '', test_result: '', remarks: '', date_conducted: format(new Date(), 'yyyy-MM-dd') });

  useEffect(() => {
    if (id) {
      fetchPatientData();
    }
  }, [id]);

  const fetchPatientData = async () => {
    try {
      setLoading(true);
      
      const [
        { data: patientData },
        { data: recordData },
        { data: prescriptionData },
        { data: labData }
      ] = await Promise.all([
        supabase.from('patients').select('*').eq('id', id).single(),
        supabase.from('medical_records').select('*, profiles!doctor_id(full_name)').eq('patient_id', id).order('created_at', { ascending: false }),
        supabase.from('prescriptions').select('*, profiles!prescribed_by(full_name)').eq('patient_id', id).order('created_at', { ascending: false }),
        supabase.from('laboratory_results').select('*').eq('patient_id', id).order('created_at', { ascending: false })
      ]);

      setPatient(patientData);
      setRecords((recordData || []).map((r: any) => ({ ...r, doctor: r.profiles })));
      setPrescriptions((prescriptionData || []).map((p: any) => ({ ...p, doctor: p.profiles })));
      setLabs(labData || []);
    } catch (error) {
      console.error('Error fetching patient data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !id) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.from('medical_records').insert([{
        ...recordForm,
        patient_id: id,
        doctor_id: profile.id
      }]);
      if (error) throw error;
      setModalType(null);
      fetchPatientData();
    } catch (error) {
      console.error('Error adding record:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddPrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !id) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.from('prescriptions').insert([{
        ...prescriptionForm,
        patient_id: id,
        prescribed_by: profile.id
      }]);
      if (error) throw error;
      setModalType(null);
      fetchPatientData();
    } catch (error) {
      console.error('Error adding prescription:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddLab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !id) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.from('laboratory_results').insert([{
        ...labForm,
        patient_id: id,
        created_by: profile.id
      }]);
      if (error) throw error;
      setModalType(null);
      fetchPatientData();
    } catch (error) {
      console.error('Error adding lab:', error);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  if (!patient) {
    return <div className="text-center p-12 bg-white rounded-xl border border-slate-200">Patient not found.</div>;
  }

  const role = profile?.role;
  const canAddMedical = role === 'admin' || role === 'doctor';
  const canAddLab = role === 'admin' || role === 'doctor' || role === 'nurse';

  return (
    <div className="space-y-6">
      {/* Header */}
      <button 
        onClick={() => navigate('/patients')}
        className="flex items-center gap-1 text-slate-500 hover:text-slate-900 font-medium transition-colors mb-2"
      >
        <ChevronLeft size={20} /> Back to Registry
      </button>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-50 border-b border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-blue-200">
              {patient.full_name.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 leading-tight">{patient.full_name}</h1>
              <div className="flex flex-wrap items-center gap-3 mt-1 text-sm">
                <span className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                  patient.gender === 'Male' ? "bg-blue-100 text-blue-700" : "bg-pink-100 text-pink-700"
                )}>
                  {patient.gender}
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-600 font-medium">{format(new Date(patient.date_of_birth), 'MMM d, yyyy')} ({new Date().getFullYear() - new Date(patient.date_of_birth).getFullYear()} Yrs)</span>
              </div>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-4 md:gap-8">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                <Phone size={16} />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] items-center gap-1 font-bold text-slate-400 uppercase tracking-widest">Contact</span>
                <span className="text-sm font-semibold text-slate-700">{patient.phone_number || 'N/A'}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                <Heart size={16} />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] items-center gap-1 font-bold text-slate-400 uppercase tracking-widest">Next of Kin</span>
                <span className="text-sm font-semibold text-slate-700 truncate max-w-[150px]">{patient.next_of_kin || 'N/A'}</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-start gap-2">
            <MapPin className="text-slate-400 shrink-0 mt-0.5" size={16} />
            <p className="text-sm text-slate-600 line-clamp-1">{patient.address || 'No residential address recorded'}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center px-6 bg-white shrink-0 border-b border-slate-100">
          <button 
            onClick={() => setActiveTab('history')}
            className={cn(
              "px-6 py-4 text-sm font-bold tracking-tight transition-all relative",
              activeTab === 'history' ? "text-blue-600" : "text-slate-500 hover:text-slate-700"
            )}
          >
            <div className="flex items-center gap-2"><History size={18} /> Medical History</div>
            {activeTab === 'history' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 rounded-full"></div>}
          </button>
          <button 
            onClick={() => setActiveTab('prescriptions')}
            className={cn(
              "px-6 py-4 text-sm font-bold tracking-tight transition-all relative",
              activeTab === 'prescriptions' ? "text-blue-600" : "text-slate-500 hover:text-slate-700"
            )}
          >
            <div className="flex items-center gap-2"><Pill size={18} /> Prescriptions</div>
            {activeTab === 'prescriptions' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 rounded-full"></div>}
          </button>
          <button 
            onClick={() => setActiveTab('labs')}
            className={cn(
              "px-6 py-4 text-sm font-bold tracking-tight transition-all relative",
              activeTab === 'labs' ? "text-blue-600" : "text-slate-500 hover:text-slate-700"
            )}
          >
            <div className="flex items-center gap-2"><FlaskConical size={18} /> Lab Results</div>
            {activeTab === 'labs' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 rounded-full"></div>}
          </button>
        </div>

        <div className="p-6">
          {/* Medical History Tab */}
          {activeTab === 'history' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 flex items-center gap-2 tracking-tight uppercase text-xs text-slate-500">
                  Documentation / Clinical Notes
                </h3>
                {canAddMedical && (
                  <button 
                    onClick={() => setModalType('record')}
                    className="flex items-center gap-1 text-sm font-bold text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-all"
                  >
                    <Plus size={16} /> Add Clinical Note
                  </button>
                )}
              </div>

              {records.length > 0 ? (
                <div className="grid gap-4">
                  {records.map(record => (
                    <div key={record.id} className="bg-slate-50 rounded-xl border border-slate-100 p-5 hover:bg-white hover:shadow-sm transition-all border-l-4 border-l-blue-400">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <p className="text-xs font-bold text-blue-600 uppercase tracking-widest">{format(new Date(record.consultation_date), 'MMMM d, yyyy')}</p>
                          <h4 className="font-bold text-slate-900 text-lg mt-1">{record.diagnosis}</h4>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] items-center gap-1 font-bold text-slate-400 uppercase tracking-widest">Consulting Doctor</p>
                          <p className="text-sm font-semibold text-slate-700">{record.doctor?.full_name || 'System Doc'}</p>
                        </div>
                      </div>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-[10px] items-center gap-1 font-bold text-slate-400 uppercase tracking-widest mb-1">Symptoms reported</p>
                          <p className="text-sm text-slate-600 bg-white p-2.5 rounded border border-slate-100">{record.symptoms}</p>
                        </div>
                        <div>
                          <p className="text-[10px] items-center gap-1 font-bold text-slate-400 uppercase tracking-widest mb-1">Recommended Treatment</p>
                          <p className="text-sm text-slate-600 bg-white p-2.5 rounded border border-slate-100">{record.treatment}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center">
                  <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mx-auto mb-3">
                    <History size={24} />
                  </div>
                  <p className="text-slate-400 font-medium">No medical history found for this patient.</p>
                </div>
              )}
            </div>
          )}

          {/* Prescriptions Tab */}
          {activeTab === 'prescriptions' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 flex items-center gap-2 tracking-tight uppercase text-xs text-slate-500">
                  Drug Medications / Orders
                </h3>
                {canAddMedical && (
                  <button 
                    onClick={() => setModalType('prescription')}
                    className="flex items-center gap-1 text-sm font-bold text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-all"
                  >
                    <Plus size={16} /> New Prescription
                  </button>
                )}
              </div>

              {prescriptions.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {prescriptions.map(p => (
                    <div key={p.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
                      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Pill size={48} />
                      </div>
                      <h4 className="font-bold text-slate-900 text-lg leading-tight mb-4 pr-10">{p.drug_name}</h4>
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest w-16">Dosage</span>
                          <span className="text-sm font-semibold text-slate-700">{p.dosage}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest w-16">Duration</span>
                          <span className="text-sm font-semibold text-slate-700">{p.duration}</span>
                        </div>
                      </div>
                      <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400 font-bold uppercase">{format(new Date(p.created_at), 'MMM d, yyyy')}</span>
                        <span className="text-[10px] text-blue-600 font-bold font-mono">DR. {p.doctor?.full_name?.split(' ').pop()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center">
                  <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mx-auto mb-3">
                    <Pill size={24} />
                  </div>
                  <p className="text-slate-400 font-medium">No active prescriptions for this patient.</p>
                </div>
              )}
            </div>
          )}

          {/* Labs Tab */}
          {activeTab === 'labs' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 flex items-center gap-2 tracking-tight uppercase text-xs text-slate-500">
                   Diagnostic Reports / Tests
                </h3>
                {canAddLab && (
                  <button 
                    onClick={() => setModalType('lab')}
                    className="flex items-center gap-1 text-sm font-bold text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-all"
                  >
                    <Plus size={16} /> Log Lab Result
                  </button>
                )}
              </div>

              {labs.length > 0 ? (
                <div className="space-y-4">
                  {labs.map(lab => (
                    <div key={lab.id} className="bg-slate-50 rounded-xl border border-slate-100 overflow-hidden">
                      <div className="px-5 py-3 bg-white border-b border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
                            <FlaskConical size={18} />
                          </div>
                          <span className="font-bold text-slate-900">{lab.test_type}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{format(new Date(lab.date_conducted), 'MMM d, yyyy')}</span>
                      </div>
                      <div className="p-5 grid md:grid-cols-2 gap-6">
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Observation / Result</p>
                          <div className="bg-white px-4 py-3 rounded-lg border border-slate-200 flex items-center gap-2">
                             <div className="w-1.5 h-10 bg-amber-400 rounded-full"></div>
                             <p className="text-sm font-bold text-slate-800 flex-1">{lab.test_result}</p>
                          </div>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Clinical Remarks</p>
                          <p className="text-sm text-slate-600 leading-relaxed italic">"{lab.remarks || 'No additional remarks from laboratory services.'}"</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center">
                  <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mx-auto mb-3">
                    <FlaskConical size={24} />
                  </div>
                  <p className="text-slate-400 font-medium">No diagnostic results found.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                {modalType === 'record' && <><ClipboardList size={20} className="text-blue-600" /> Add Clinical Note</>}
                {modalType === 'prescription' && <><Pill size={20} className="text-blue-600" /> New Prescription</>}
                {modalType === 'lab' && <><FlaskConical size={20} className="text-blue-600" /> Log Lab Result</>}
              </h2>
              <button 
                onClick={() => setModalType(null)}
                className="p-1 text-slate-400 hover:bg-slate-50 rounded-full"
              >
                <X size={20} />
              </button>
            </div>

            <form 
              onSubmit={
                modalType === 'record' ? handleAddRecord : 
                modalType === 'prescription' ? handleAddPrescription : 
                handleAddLab
              }
              className="p-6 space-y-4"
            >
              {modalType === 'record' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Consultation Date</label>
                    <input 
                      type="date" required
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                      value={recordForm.consultation_date}
                      onChange={(e) => setRecordForm({...recordForm, consultation_date: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Symptoms Reported</label>
                    <textarea 
                      required rows={2}
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none"
                      placeholder="High fever, persistent cough, joint pains..."
                      value={recordForm.symptoms}
                      onChange={(e) => setRecordForm({...recordForm, symptoms: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Primary Diagnosis</label>
                    <input 
                      type="text" required
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                      placeholder="Suspected Malaria / Bronchitis"
                      value={recordForm.diagnosis}
                      onChange={(e) => setRecordForm({...recordForm, diagnosis: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Recommended Treatment</label>
                    <textarea 
                      required rows={2}
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none"
                      placeholder="Prescribed Artemether and Bed rest for 3 days"
                      value={recordForm.treatment}
                      onChange={(e) => setRecordForm({...recordForm, treatment: e.target.value})}
                    />
                  </div>
                </div>
              )}

              {modalType === 'prescription' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Medication / Drug Name</label>
                    <input 
                      type="text" required
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-semibold"
                      placeholder="Paracetamol 500mg"
                      value={prescriptionForm.drug_name}
                      onChange={(e) => setPrescriptionForm({...prescriptionForm, drug_name: e.target.value})}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Dosage</label>
                      <input 
                        type="text" required
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                        placeholder="2x daily"
                        value={prescriptionForm.dosage}
                        onChange={(e) => setPrescriptionForm({...prescriptionForm, dosage: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Duration</label>
                      <input 
                        type="text" required
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                        placeholder="5 Days"
                        value={prescriptionForm.duration}
                        onChange={(e) => setPrescriptionForm({...prescriptionForm, duration: e.target.value})}
                      />
                    </div>
                  </div>
                </div>
              )}

              {modalType === 'lab' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Test Conducted Date</label>
                    <input 
                      type="date" required
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                      value={labForm.date_conducted}
                      onChange={(e) => setLabForm({...labForm, date_conducted: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Type of Test</label>
                    <input 
                      type="text" required
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                      placeholder="Blood Culture / Chest X-Ray"
                      value={labForm.test_type}
                      onChange={(e) => setLabForm({...labForm, test_type: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Test Observation / Result</label>
                    <input 
                      type="text" required
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                      placeholder="Positive (Plasmodium Falciparum detected)"
                      value={labForm.test_result}
                      onChange={(e) => setLabForm({...labForm, test_result: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Clinical Remarks</label>
                    <textarea 
                      required rows={2}
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none"
                      placeholder="Patient shows high parasite density, urgent treatment needed."
                      value={labForm.remarks}
                      onChange={(e) => setLabForm({...labForm, remarks: e.target.value})}
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-100">
                <button 
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-lg transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-all flex items-center gap-2 disabled:opacity-70"
                >
                  {submitting ? <Loader2 className="animate-spin" size={18} /> : null}
                  Commit to Records
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}

export default PatientDetail;
