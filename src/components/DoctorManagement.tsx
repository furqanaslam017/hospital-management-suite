import React, { useState, useEffect } from 'react';
import { UserPlus, Edit, Trash2, Stethoscope, Phone, Save, X, DollarSign, Users, TrendingUp, Calendar, Settings, Lock, IdCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { StatCard } from '@/components/shared/StatCard';
import { EmptyState } from '@/components/shared/EmptyState';
import { useDoctors, useCreateDoctor, useUpdateDoctor, useDeleteDoctor, useCreateUser } from '@/hooks/useApi';
import { checkUsernameExists } from '../hooks/useApi';

export interface Doctor {
  _id: string;
  id: string;
  name: string;
  username: string;
  specialization: string;
  phone: string;
  cnic?: string;
  consultationFee: number;
  commissionRate: number;
  totalRevenue?: number;
  totalCommission?: number;
  patientsChecked?: number;
  tokensToday?: number;
  isActive?: boolean;
}

export type UserCreateData = {
  name: string;
  password: string;
  role?: string;
  username: string;
};

type DoctorFormData = UserCreateData & {
  specialization: string;
  phone: string;
  cnic?: string;
  consultationFee: number;
  commissionRate: number;
};

const DoctorManagement = () => {
  // API hooks
  const { data: doctorsData, refetch: refetchDoctors, isFetching } = useDoctors();
  const createDoctorMutation = useCreateDoctor();
  const createUserMutation = useCreateUser();
  const updateDoctorMutation = useUpdateDoctor();
  const deleteDoctorMutation = useDeleteDoctor();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [showCommissionDialog, setShowCommissionDialog] = useState(false);
  const [formData, setFormData] = useState<DoctorFormData>({
    name: '',
    password: '',
    specialization: '',
    phone: '',
    cnic: '',
    consultationFee: 0,
    commissionRate: 0,
    username: ''
  });
  const [cnicError, setCnicError] = useState('');
  const [error, setError] = useState('');
  // Popup/modal state
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteDoctorId, setDeleteDoctorId] = useState<string | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [suggestedUsernames, setSuggestedUsernames] = useState<string[]>([]);
  const [username, setUsername] = useState('');
  const [showFormDialog, setShowFormDialog] = useState(false);

  // Sync doctors from backend
  useEffect(() => {
    if (doctorsData) {
      // Map _id to id for internal usage
      setDoctors((doctorsData as any).map((d: any) => ({ ...d, id: d._id })));
    }
  }, [doctorsData]);

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const { name } = e.currentTarget;
    const value = e.clipboardData.getData('text');
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleNumberPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const { name } = e.currentTarget;
    const value = e.clipboardData.getData('text');
    
    setFormData(prev => ({
      ...prev,
      [name]: value === '' ? 0 : Number(value)
    }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    if (name === 'cnic') {
      const digits = value.replace(/\D+/g, '').slice(0, 13);
      setFormData(prev => ({ ...prev, cnic: digits } as any));
      if (digits.length > 0 && digits.length !== 13) setCnicError('CNIC must be exactly 13 digits (no dashes).');
      else setCnicError('');
      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: value === '' ? 0 : Number(value)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setError('');
      const password = formData.password || Math.random().toString(36).slice(-8);
      
      if (editingDoctor) {
        updateDoctorMutation.mutate({ id: editingDoctor.id, payload: {
          name: formData.name,
          specialization: formData.specialization,
          phone: formData.phone,
          cnic: formData.cnic,
          consultationFee: formData.consultationFee,
          commissionRate: formData.commissionRate,
          ...(formData.password && formData.password.trim() !== '' ? { password: formData.password } : {})
        } }, {
          onSuccess: () => {
            setEditingDoctor(null);
            setFormData({ name: '', password: '', specialization: '', phone: '', cnic: '', consultationFee: 0, commissionRate: 0, username: '' });
            setShowFormDialog(false);
          },
        });
      } else {
        if (cnicError) return;
        // Create user first (no name/email on user)
        await createUserMutation.mutateAsync({
          // Use chosen username for doctor-linked user (email no longer required)
          username: formData.username,
          password,
          role: 'doctor'
        });
        
        // Then create doctor
        await createDoctorMutation.mutateAsync({
          name: formData.name,
          specialization: formData.specialization,
          phone: formData.phone,
          cnic: formData.cnic,
          consultationFee: formData.consultationFee,
          commissionRate: formData.commissionRate,
          username: formData.username,
        });
        
        // Show success
        setSuccessMessage('Doctor added successfully!');
        setShowSuccessModal(true);
        setFormData({ name: '', password: '', specialization: '', phone: '', cnic: '', consultationFee: 0, commissionRate: 0, username: '' });
        setShowFormDialog(false);
      }
    } catch (err) {
      setError(err.message);
      
      // Scroll to error and highlight
      setTimeout(() => {
        const errorElement = document.getElementById('doctor-error');
        if (errorElement) {
          errorElement.scrollIntoView({ behavior: 'smooth' });
          errorElement.style.animation = 'flashError 0.5s 3';
        }
      }, 100);
    }
  }

  const handleCommissionUpdate = (doctorId: string, newCommissionRate: number) => {
    // Persist commission rate change directly to backend; stats will be recalculated once token APIs are integrated
    updateDoctorMutation.mutate({ id: doctorId, payload: { commissionRate: newCommissionRate } });
  };

  const handleEdit = (doctor: Doctor) => {
    // Prevent unnecessary re-renders or double-edit freeze
    if (editingDoctor && editingDoctor.id === doctor.id) return;
    setEditingDoctor(doctor);
    setFormData({
      name: doctor.name || '',
      password: '',
      specialization: doctor.specialization || '',
      phone: doctor.phone || '',
      cnic: (doctor as any).cnic || '',
      consultationFee: doctor.consultationFee ?? (doctor as any).fee ?? 0,
      commissionRate: typeof doctor.commissionRate === 'number' ? doctor.commissionRate : 0,
      username: doctor.username || ''
    });
    setShowFormDialog(true);
  };

  const handleCancelEdit = () => {
    setEditingDoctor(null);
    setFormData({ name: '', password: '', specialization: '', phone: '', cnic: '', consultationFee: 0, commissionRate: 0, username: '' });
    setShowFormDialog(false);
  };

  const handleDelete = (id: string) => {
    setDeleteDoctorId(id);
    setShowDeleteModal(true);
    setDeleteConfirmText('');
  };

  const confirmDeleteDoctor = () => {
    if (deleteDoctorId && deleteConfirmText === 'DELETE') {
      deleteDoctorMutation.mutate(deleteDoctorId, {
        onSuccess: () => {
          setShowDeleteModal(false);
          setDeleteDoctorId(null);
          setDeleteConfirmText('');
          setSuccessMessage('Doctor deleted successfully!');
          setShowSuccessModal(true);
        },
      });
    }
  }

  const generateUsername = async (name: string) => {
    const baseUsername = name.toLowerCase().replace(/\s+/g, '.');
    const suggestions = [baseUsername];
    
    // Check if username exists
    const exists = await checkUsernameExists(baseUsername);
    if (exists) {
      suggestions.push(
        `${baseUsername}${Math.floor(Math.random() * 100)}`,
        `${baseUsername}.md`,
        `${baseUsername}.dr`
      );
    }
    
    setSuggestedUsernames(suggestions);
    setUsername(suggestions[0]);
  };

  return (
    <div className="space-y-6">
      {error && (
        <div 
          id="doctor-error"
          style={{
            backgroundColor: '#ffebee',
            color: '#c62828',
            padding: '1rem',
            marginBottom: '1rem',
            borderRadius: '4px',
            borderLeft: '4px solid #c62828',
            fontSize: '1.1rem'
          }}
        >
          ⚠️ {error}
        </div>
      )}
      
      <style dangerouslySetInnerHTML={{
        __html: `
          @keyframes flashError {
            0%, 100% { background-color: #ffebee; }
            50% { background-color: #ffcdd2; }
          }
        `
      }} />

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-card text-card-foreground rounded-lg shadow-md px-8 py-7 max-w-xs w-full text-center relative border border-border">
            <div className="text-emerald-600 text-3xl mb-2">✓</div>
            <div className="font-semibold text-lg mb-3 text-foreground">{successMessage}</div>
            <Button className="w-full" onClick={() => setShowSuccessModal(false)}>OK</Button>
            <button
              className="absolute top-2 right-3 text-slate-400 hover:text-slate-600 text-xl font-bold"
              onClick={() => setShowSuccessModal(false)}
              aria-label="Close"
              style={{ background: 'none', border: 'none', cursor: 'pointer' }}
            >×</button>
          </div>
        </div>
      )}

      {/* Delete Doctor Double-Check Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-card text-card-foreground rounded-lg shadow-md px-8 py-7 max-w-md w-full text-center relative border border-border">
            <div className="text-rose-600 text-3xl mb-2 font-bold">⚠️</div>
            <div className="font-semibold text-xl mb-2  text-slate-900 dark:text-white">This action is IRREVERSIBLE!</div>
            <div className="mb-4 text-slate-600 dark:text-slate-400 ">This doctor and all associated data will be <b>permanently deleted</b>.</div>
            <div className="mb-3">
              <span className="font-semibold text-rose-600">Type <b>DELETE</b> to confirm:</span>
              <Input
                className="mt-2 border-slate-300 dark:border-slate-700 text-center "
                placeholder="Write DELETE in capital letters"
                value={deleteConfirmText}
                onChange={e => setDeleteConfirmText(e.target.value)}
                autoFocus
              />
            </div>
            <div className="flex gap-3 mt-4">
              <Button
                className=" flex-1"
                disabled={deleteConfirmText !== 'DELETE'}
                onClick={confirmDeleteDoctor}
              >
                Yes, Delete Doctor
              </Button>
              <Button
                className="bg-secondary text-secondary-foreground hover:bg-secondary/80 flex-1"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteDoctorId(null);
                  setDeleteConfirmText('');
                }}
              >Cancel</Button>
            </div>
            <button
              className="absolute top-2 right-3 text-slate-400 hover:text-slate-600 text-xl font-bold"
              onClick={() => {
                setShowDeleteModal(false);
                setDeleteDoctorId(null);
                setDeleteConfirmText('');
              }}
              aria-label="Close"
              style={{ background: 'none', border: 'none', cursor: 'pointer' }}
            >×</button>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex justify-between mb-2">
        <Button
          type="button"
          onClick={() => {
            setEditingDoctor(null);
            setFormData({ name: '', password: '', specialization: '', phone: '', cnic: '', consultationFee: 0, commissionRate: 0, username: '' });
            setShowFormDialog(true);
          }}
          size="sm"
        >
          <UserPlus className="h-4 w-4" />
          Add Doctor
        </Button>
        <Button type="button" variant="outline" onClick={() => refetchDoctors()} size="sm" disabled={isFetching}>
          {isFetching ? 'Refreshing...' : 'Refresh Stats'}
        </Button>
      </div>

      {/* Add/Edit Doctor Dialog */}
      <Dialog open={showFormDialog} onOpenChange={setShowFormDialog}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editingDoctor ? 'Edit Doctor' : 'Add New Doctor'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="flex items-center gap-1.5">
                  <Stethoscope className="h-4 w-4 text-primary" />
                  <span>Doctor Name</span>
                </Label>
                <Input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  onPaste={handlePaste}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
                  placeholder="Enter doctor's full name"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cnic" className="flex items-center gap-1.5">
                  <IdCard className="h-4 w-4 text-primary" />
                  <span>CNIC</span>
                </Label>
                <Input
                  id="cnic"
                  name="cnic"
                  value={formData.cnic || ''}
                  onChange={handleChange}
                  onPaste={handlePaste}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
                  placeholder="13-digit CNIC (no dashes)"
                />
                {cnicError && <div className="text-xs text-destructive">{cnicError}</div>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-primary" />
                  <span>Password</span>
                </Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  onPaste={handlePaste}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
                  placeholder="Enter password"
                  required={!editingDoctor}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="specialization">Specialization</Label>
                <Input
                  id="specialization"
                  name="specialization"
                  value={formData.specialization}
                  onChange={handleChange}
                  onPaste={handlePaste}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
                  placeholder="e.g., Cardiologist, Gynecologist"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone" className="flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-primary" />
                  <span>Phone Number</span>
                </Label>
                <Input
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  onPaste={handlePaste}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
                  placeholder="Enter phone number"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="consultationFee">Consultation Fee (Rs.)</Label>
                <Input
                  id="consultationFee"
                  name="consultationFee"
                  type="number"
                  value={formData.consultationFee}
                  onChange={handleNumberChange}
                  onPaste={handleNumberPaste}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
                  placeholder="Enter consultation fee"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="commissionRate" className="flex items-center gap-1.5">
                  <DollarSign className="h-4 w-4 text-primary" />
                  <span>Share Rate (%)</span>
                </Label>
                <Input
                  id="commissionRate"
                  name="commissionRate"
                  type="number"
                  value={formData.commissionRate}
                  onChange={handleNumberChange}
                  onPaste={handleNumberPaste}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
                  placeholder="Enter share percentage"
                  min="0"
                  max="100"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  onPaste={handlePaste}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
                  placeholder="Enter username"
                  required
                />
              </div>
              {suggestedUsernames.length > 1 && (
                <div className="text-xs text-muted-foreground">
                  Suggested: {suggestedUsernames.join(', ')}
                </div>
              )}
            </div>
            
            <div className="flex gap-2 justify-end">
              <Button type="submit">
                <Save className="h-4 w-4" />
                <span>{editingDoctor ? 'Update Doctor' : 'Add Doctor'}</span>
              </Button>
              <Button
                type="button"
                onClick={handleCancelEdit}
                variant="outline"
              >
                <X className="h-4 w-4" />
                <span>Cancel</span>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Doctors Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Revenue"
          value={`Rs. ${doctors.reduce((sum, doc) => sum + (doc.totalRevenue || 0), 0).toLocaleString()}`}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Total Share"
          value={`Rs. ${doctors.reduce((sum, doc) => sum + (doc.totalCommission || 0), 0).toLocaleString()}`}
          icon={<DollarSign className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Total Patients"
          value={doctors.reduce((sum, doc) => sum + (doc.patientsChecked || 0), 0)}
          icon={<Users className="h-5 w-5" />}
          tone="secondary"
        />
        <StatCard
          label="Active Doctors"
          value={doctors.filter(doc => doc.isActive !== false).length}
          icon={<Stethoscope className="h-5 w-5" />}
          tone="primary"
        />
      </div>

      {/* Doctors List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center justify-between gap-2">
            <span className="tabular-nums">Doctor Performance Overview ({doctors.length})</span>
            <Button
              type="button"
              onClick={() => refetchDoctors()}
              variant="outline"
              size="sm"
            >
              {isFetching ? 'Refreshing...' : 'Refresh Stats'}
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {doctors.length === 0 ? (
            <EmptyState
              icon={<Stethoscope className="h-6 w-6" />}
              title="No doctors registered yet"
              description="Add your first doctor using the button above."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {doctors.map((doctor) => (
                <div key={doctor.id} className="bg-card p-5 rounded-lg border border-border hover:border-primary/40 transition-colors">
                  <div className="space-y-4">
                    {/* Doctor Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-base text-foreground truncate">Dr. {doctor.name}</h3>
                        <p className="text-xs text-muted-foreground font-medium truncate">{doctor.specialization}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              type="button"
                              size="icon"
                              variant="outline"
                              className="h-8 w-8"
                              title="Commission settings"
                              aria-label="Commission settings"
                              onClick={() => setSelectedDoctor(doctor)}
                            >
                              <Settings className="h-3.5 w-3.5" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Manage Commission - Dr. {doctor.name}</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4 pt-4">
                              <div className="space-y-1.5">
                                <Label>Current Share Rate (%)</Label>
                                <Input
                                  type="number"
                                  value={doctor.commissionRate || 0}
                                  onChange={(e) => handleCommissionUpdate(doctor.id, parseInt(e.target.value) || 0)}
                                  min="0"
                                  max="100"
                                />
                              </div>
                              <div className="text-sm text-muted-foreground tabular-nums space-y-1">
                                <p>Current Revenue: Rs. {(doctor.totalRevenue || 0).toLocaleString()}</p>
                                <p>Current Commission: Rs. {(doctor.totalCommission || 0).toLocaleString()}</p>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-8 w-8"
                          title="Edit doctor"
                          aria-label="Edit doctor"
                          onClick={() => handleEdit(doctor)}
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="destructive"
                          className="h-8 w-8"
                          title="Delete doctor"
                          aria-label="Delete doctor"
                          onClick={() => handleDelete(doctor.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Performance Stats */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-muted/40 p-3 rounded-md border border-border">
                        <div className="flex items-center gap-1.5">
                          <TrendingUp className="h-3.5 w-3.5 text-primary" />
                          <span className="text-xs text-muted-foreground font-medium">Revenue</span>
                        </div>
                        <p className="text-sm font-bold text-foreground mt-0.5 tabular-nums">
                          Rs. {(doctor.totalRevenue || 0).toLocaleString()}
                        </p>
                      </div>

                      <div className="bg-muted/40 p-3 rounded-md border border-border">
                        <div className="flex items-center gap-1.5">
                          <DollarSign className="h-3.5 w-3.5 text-primary" />
                          <span className="text-xs text-muted-foreground font-medium">Share</span>
                        </div>
                        <p className="text-sm font-bold text-foreground mt-0.5 tabular-nums">
                          Rs. {(doctor.totalCommission || 0).toLocaleString()}
                        </p>
                      </div>

                      <div className="bg-muted/40 p-3 rounded-md border border-border">
                        <div className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground font-medium">Patients</span>
                        </div>
                        <p className="text-sm font-bold text-foreground mt-0.5 tabular-nums">
                          {doctor.patientsChecked || 0}
                        </p>
                      </div>

                      <div className="bg-muted/40 p-3 rounded-md border border-border">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground font-medium">Today</span>
                        </div>
                        <p className="text-sm font-bold text-foreground mt-0.5 tabular-nums">
                          {doctor.tokensToday || 0}
                        </p>
                      </div>
                    </div>

                    {/* Contact Info */}
                    <div className="space-y-1 text-sm text-muted-foreground tabular-nums">
                      <p>
                        <span className="font-medium text-foreground">Fee:</span> Rs. {(doctor.consultationFee || 0).toLocaleString()}
                      </p>
                      <p>
                        <span className="font-medium text-foreground">Share:</span> {doctor.commissionRate || 0}%
                      </p>
                      <p>
                        <span className="font-medium text-foreground">Phone:</span> {doctor.phone}
                      </p>
                      {(doctor as any).cnic && (
                        <p>
                          <span className="font-medium text-foreground">CNIC:</span> {(doctor as any).cnic}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DoctorManagement;
