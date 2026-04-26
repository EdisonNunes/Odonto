'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Search, 
  MapPin, 
  Phone, 
  Mail, 
  Plus, 
  ChevronRight,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  ArrowRight,
  Sparkles,
  Edit2,
  Trash2,
  UserPlus,
  Calendar,
  Download,
  FileSpreadsheet
} from 'lucide-react';
import { cn } from '@/lib/utils';
import ZoomableImage from '@/components/ZoomableImage';
import Link from 'next/link';
import Dialog from '@/components/Dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { exportToCSV, exportToPDF } from '@/lib/export-utils';
import { useAuth } from '@/hooks/use-auth';
import { supabase } from '@/lib/supabase';

const patientSchema = z.object({
  nome: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  email: z.string().email('E-mail inválido'),
  telefone: z.string().min(14, 'Telefone inválido'),
  data_nascimento: z.string().min(10, 'Data de nascimento obrigatória'),
  tipo_sanguineo: z.string().min(1, 'Selecione o tipo sanguíneo'),
  endereco: z.string().min(5, 'Endereço muito curto'),
  alerta_saude: z.string().optional(),
});

const timelineSchema = z.object({
  titulo: z.string().min(3, 'Título obrigatório'),
  descricao: z.string().min(10, 'Descrição detalhada é necessária'),
  tipo: z.string().min(1, 'Selecione o tipo'),
  status: z.string().min(1, 'Selecione o status'),
});

type PatientFormValues = z.infer<typeof patientSchema>;
type TimelineFormValues = z.infer<typeof timelineSchema>;

export default function PatientsPage() {
  const { profile, loading: authLoading } = useAuth();
  const [activeModal, setActiveModal] = useState<'create' | 'edit' | 'delete' | 'timeline' | null>(null);
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [fotos, setFotos] = useState<any[]>([]);
  const [uploadingFoto, setUploadingFoto] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const selectedPatient = patients.find(p => p.id === selectedPatientId) || null;

  const calculateAgeDetail = (dobString: string) => {
    if (!dobString) return "N/A";
    const birthDate = new Date(dobString);
    const today = new Date();
    
    let years = today.getFullYear() - birthDate.getFullYear();
    let months = today.getMonth() - birthDate.getMonth();
    
    if (months < 0 || (months === 0 && today.getDate() < birthDate.getDate())) {
      years--;
    }

    const lastBirthday = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());
    if (lastBirthday > today) lastBirthday.setFullYear(today.getFullYear() - 1);
    
    const diffTime = Math.abs(today.getTime() - lastBirthday.getTime());
    const days = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    return `${years} anos e ${days} dias`;
  };

  const getTimeElapsed = (dateString: string) => {
    if (!dateString) return "N/A";
    const past = new Date(dateString);
    const now = new Date();
    
    let years = now.getFullYear() - past.getFullYear();
    let months = now.getMonth() - past.getMonth();
    
    if (months < 0 || (months === 0 && now.getDate() < past.getDate())) {
      years--;
      months += 12;
    }
    
    if (years > 0) {
      return years === 1 ? 'Há 1 ano' : `Há ${years} anos`;
    }
    
    if (months > 0) {
      return months === 1 ? 'Há 1 mês' : `Há ${months} meses`;
    }
    
    const diffTime = Math.abs(now.getTime() - past.getTime());
    const days = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (days > 0) {
      return days === 1 ? 'Há 1 dia' : `Há ${days} dias`;
    }
    
    return 'Hoje';
  };

  const applyPhoneMask = (value: string) => {
    const numbers = value.replace(/\D/g, "");
    if (numbers.length <= 11) {
      return numbers
        .replace(/(\d{2})(\d)/, "($1) $2")
        .replace(/(\d{5})(\d)/, "$1-$2")
        .substring(0, 15);
    }
    return value;
  };

  const fetchPatients = React.useCallback(async () => {
    if (!profile?.clinica_id) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('pacientes')
        .select('*')
        .eq('clinica_id', profile.clinica_id)
        .order('nome');

      if (error) console.error('Error fetching patients:', error);
      else {
        setPatients(data || []);
        if (data && data.length > 0 && !selectedPatientId) {
          setSelectedPatientId(data[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [profile?.clinica_id, selectedPatientId]);

  const fetchTimeline = React.useCallback(async (patientId: string) => {
    const { data, error } = await supabase
      .from('historico_clinico')
      .select('*')
      .eq('paciente_id', patientId)
      .order('data', { ascending: false });

    if (error) console.error('Error fetching timeline:', error);
    else setTimeline(data || []);
  }, []);

  const fetchFotos = React.useCallback(async (patientId: string) => {
    const { data, error } = await supabase
      .from('paciente_fotos')
      .select('*')
      .eq('paciente_id', patientId)
      .order('created_at', { ascending: true });

    if (error) console.error('Error fetching photos:', error);
    else setFotos(data || []);
  }, []);

  const handleUploadFoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      if (!event.target.files || event.target.files.length === 0 || !selectedPatientId) return;
      const file = event.target.files[0];
      setUploadingFoto(true);

      const fileExt = file.name.split('.').pop();
      const fileName = `${selectedPatientId}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('fotos_pacientes')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('fotos_pacientes')
        .getPublicUrl(filePath);

      const { error: dbError } = await supabase
        .from('paciente_fotos')
        .insert([{
          paciente_id: selectedPatientId,
          url: publicUrl,
          file_path: filePath
        }]);

      if (dbError) throw dbError;

      fetchFotos(selectedPatientId);
    } catch (error: any) {
      alert('Erro ao fazer upload da foto: ' + error.message);
    } finally {
      setUploadingFoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteFoto = async (fotoId: string, filePath: string) => {
    if (!window.confirm('Tem certeza que deseja excluir esta foto?')) return;
    try {
      const { error: dbError } = await supabase
        .from('paciente_fotos')
        .delete()
        .eq('id', fotoId);
        
      if (dbError) throw dbError;

      if (filePath) {
        await supabase.storage
          .from('fotos_pacientes')
          .remove([filePath]);
      }

      if (selectedPatientId) fetchFotos(selectedPatientId);
    } catch (error: any) {
      alert('Erro ao excluir a foto: ' + error.message);
    }
  };

  React.useEffect(() => {
    if (!authLoading && profile?.clinica_id) {
      fetchPatients();
    }
  }, [authLoading, profile?.clinica_id, fetchPatients]);

  React.useEffect(() => {
    if (selectedPatientId) {
      fetchTimeline(selectedPatientId);
      fetchFotos(selectedPatientId);
    }
  }, [selectedPatientId, fetchTimeline, fetchFotos]);

  const filteredPatients = patients.filter(p => 
    p.nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.email && p.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (p.telefone && p.telefone.includes(searchQuery))
  );

  const patientForm = useForm<PatientFormValues>({
    resolver: zodResolver(patientSchema),
  });

  // Update form when selected patient changes
  React.useEffect(() => {
    if (selectedPatient) {
      patientForm.reset({
        nome: selectedPatient.nome,
        email: selectedPatient.email || '',
        telefone: selectedPatient.telefone || '',
        data_nascimento: selectedPatient.data_nascimento || '',
        tipo_sanguineo: selectedPatient.tipo_sanguineo || '',
        endereco: selectedPatient.endereco || '',
        alerta_saude: selectedPatient.alerta_saude || '',
      });
    }
  }, [selectedPatient, patientForm]);

  const timelineForm = useForm<TimelineFormValues>({
    resolver: zodResolver(timelineSchema),
  });

  if (authLoading || (loading && patients.length === 0)) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-surface">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-black text-on-surface-variant uppercase tracking-[0.3em] text-[10px]">
            {authLoading ? "Autenticando..." : "Sincronizando Pacientes..."}
          </p>
        </div>
      </div>
    );
  }

  const onPatientSubmit = async (data: PatientFormValues) => {
    if (!profile?.clinica_id) return;

    const birthDate = new Date(data.data_nascimento);
    const today = new Date();
    let calculatedAge = today.getFullYear() - birthDate.getFullYear();
    if (today.getMonth() < birthDate.getMonth() || (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())) {
      calculatedAge--;
    }

    const patientData = {
      ...data,
      clinica_id: profile.clinica_id,
      idade: calculatedAge,
    };

    if (activeModal === 'edit' && selectedPatientId) {
      const { error } = await supabase
        .from('pacientes')
        .update(patientData)
        .eq('id', selectedPatientId);
      if (error) alert('Erro ao atualizar: ' + error.message);
    } else {
      const { error } = await supabase
        .from('pacientes')
        .insert([patientData]);
      if (error) alert('Erro ao criar: ' + error.message);
    }

    fetchPatients();
    setActiveModal(null);
  };

  const onTimelineSubmit = async (data: TimelineFormValues) => {
    if (!selectedPatientId || !profile?.clinica_id) return;

    const { error } = await supabase
      .from('historico_clinico')
      .insert([{
        ...data,
        paciente_id: selectedPatientId,
        clinica_id: profile.clinica_id,
        data: new Date().toISOString()
      }]);

    if (error) alert('Erro ao adicionar histórico: ' + error.message);
    else fetchTimeline(selectedPatientId);
    
    setActiveModal(null);
  };

  const handleDelete = async () => {
    if (!selectedPatientId) return;
    const { error } = await supabase
      .from('pacientes')
      .delete()
      .eq('id', selectedPatientId);

    if (error) alert('Erro ao excluir: ' + error.message);
    else {
      setSelectedPatientId(null);
      fetchPatients();
    }
    setActiveModal(null);
  };


  const handleExportPatients = () => {
    // Export all patients metadata
    const exportData = patients.map(({ timeline, ...rest }) => rest);
    exportToCSV(exportData, 'pacientes_clinica');
  };

  const handleExportPatientHistory = () => {
    // Export selected patient timeline
    if (!selectedPatient) return;
    exportToCSV(timeline, `historico_${selectedPatient.nome.replace(/\s+/g, '_').toLowerCase()}`);
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-surface">
      {/* Search Sidebar */}
      <aside className="w-full lg:w-96 border-r border-border bg-card flex flex-col">
        <div className="p-8 border-b border-border space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black text-on-surface tracking-tighter">Pacientes</h2>
            <div className="flex gap-2">
              <button 
                onClick={handleExportPatients}
                title="Exportar Lista CSV"
                className="p-3 text-on-surface-variant hover:text-primary transition-all"
              >
                <FileSpreadsheet size={20} />
              </button>
              <button 
                onClick={() => {
                  patientForm.reset({ nome: '', email: '', telefone: '', data_nascimento: '', tipo_sanguineo: '', endereco: '', alerta_saude: '' });
                  setActiveModal('create');
                }}
                className="p-3 bg-primary/10 text-primary rounded-2xl hover:bg-primary/20 transition-all border border-primary/20"
              >
                <UserPlus size={20} />
              </button>
            </div>
          </div>
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-primary transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="Nome, e-mail ou telefone..." 
              className="w-full pl-12 pr-4 py-4 bg-surface border border-border rounded-2xl focus:ring-2 focus:ring-primary/20 transition-all font-bold text-on-surface outline-none placeholder:text-on-surface-variant/40"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-hide py-4 px-3 space-y-2">
          {filteredPatients.length > 0 ? (
            filteredPatients.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedPatientId(p.id)}
                className={cn(
                  "w-full text-left p-5 rounded-2xl flex items-center gap-4 transition-all group",
                  selectedPatientId === p.id 
                    ? "bg-primary text-white shadow-lg shadow-primary/20" 
                    : "hover:bg-slate-50 text-on-surface border border-transparent"
                )}
              >
                <div className={cn(
                  "w-12 h-12 rounded-xl flex items-center justify-center font-black text-sm",
                  selectedPatientId === p.id ? "bg-white/20" : "bg-card border border-border"
                )}>
                  {p.nome.charAt(0)}
                </div>
                <div className="flex-1 truncate">
                  <p className="font-black truncate leading-none mb-1">{p.nome}</p>
                  <p className={cn(
                    "text-[10px] font-bold truncate opacity-60",
                    selectedPatientId === p.id ? "text-white" : "text-on-surface-variant"
                  )}>{p.email}</p>
                </div>
                <ChevronRight size={16} className={cn(
                  "opacity-30 group-hover:opacity-100 transition-opacity",
                  selectedPatientId === p.id && "opacity-100"
                )} />
              </button>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center h-40 text-on-surface-variant/40">
              <Search size={32} className="mb-2 opacity-20" />
              <p className="text-xs font-bold uppercase tracking-widest">Nenhum resultado</p>
            </div>
          )}
        </div>
      </aside>
          {/* Profile Detail */}
      <main className="flex-1 p-4 lg:p-8 space-y-8 overflow-y-auto max-h-screen scrollbar-hide bg-slate-50/50">
        {selectedPatient ? (
          <div className="max-w-6xl mx-auto space-y-8">
            {/* 1. Header & Actions - Linear & Professional */}
            <div className="bg-white border border-border rounded-xl p-6 shadow-sm flex flex-col gap-6">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-6">
                  <div className="relative h-20 w-20 shrink-0">
                    <div className="h-full w-full rounded-2xl overflow-hidden border border-border bg-slate-100">
                      <ZoomableImage 
                        src={`https://picsum.photos/seed/${selectedPatient.id}/200`} 
                        alt={selectedPatient.nome} 
                        fill
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="absolute -bottom-1 -right-1 bg-emerald-500 h-6 w-6 rounded-full border-2 border-white flex items-center justify-center text-white">
                      <CheckCircle2 size={12} />
                    </div>
                  </div>
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col items-start gap-1.5">
                      <h1 className="text-2xl font-black text-on-surface tracking-tight leading-none">{selectedPatient.nome}</h1>
                      <span className="bg-emerald-50 text-emerald-600 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border border-emerald-100 w-fit">Prontuário Ativo</span>
                    </div>
                    <div className="flex flex-col items-start gap-0.5 text-on-surface-variant text-sm font-medium">
                      <span className="font-mono text-xs opacity-70">
                        Cliente desde {new Date(selectedPatient.created_at).toLocaleDateString('pt-BR').replace(/\//g, '-')}
                      </span>
                      <span className="text-xs">{getTimeElapsed(selectedPatient.created_at)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button 
                    onClick={() => setActiveModal('edit')}
                    className="flex items-center gap-2 bg-white text-on-surface border border-border px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-slate-50 transition-all border-b-2 active:translate-y-px active:border-b-0"
                  >
                    <Edit2 size={14} className="text-primary" />
                    Editar Perfil
                  </button>
                  <button 
                    onClick={() => setActiveModal('delete')}
                    className="flex items-center gap-2 bg-rose-50 text-rose-600 border border-rose-100 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-rose-100 transition-all border-b-2 border-b-rose-200 active:translate-y-px active:border-b-0"
                  >
                    <Trash2 size={14} />
                    Excluir
                  </button>
                </div>
              </div>

              {/* Patient Information */}
              <div className="pt-6 border-t border-border space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest block">Idade</span>
                    <p className="text-sm font-black text-on-surface">{calculateAgeDetail(selectedPatient.data_nascimento)}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest block">Tipo Sanguíneo</span>
                    <p className="text-sm font-black text-primary">{selectedPatient.tipo_sanguineo}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest block">Última Visita</span>
                    <p className="text-sm font-black text-on-surface">
                      {selectedPatient.ultima_visita ? new Date(selectedPatient.ultima_visita).toLocaleDateString('pt-BR') : 'Sem histórico'}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-dashed border-border/50">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest block">Telefone</span>
                    <p className="text-sm font-black text-on-surface">{selectedPatient.telefone}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest block">E-mail</span>
                    <p className="text-sm font-black text-on-surface truncate" title={selectedPatient.email}>{selectedPatient.email || 'Não informado'}</p>
                  </div>
                  {selectedPatient.alerta_saude && (
                    <div className="space-y-1 col-span-1 sm:col-span-2 pt-2 border-t border-dashed border-border/50 text-rose-600">
                      <span className="text-[10px] font-black uppercase tracking-widest block flex items-center gap-1">
                        <AlertTriangle size={12} />
                        Alerta de Saúde
                      </span>
                      <p className="text-sm font-bold">{selectedPatient.alerta_saude}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 2. Quick Summary Bar - Removed */}

            {/* 3. Clinical Record */}
            <div className="space-y-6">
                <div className="bg-white border border-border rounded-xl shadow-sm overflow-hidden">
                  <div className="bg-slate-50 px-6 py-4 border-b border-border flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calendar className="text-primary" size={18} />
                      <h3 className="text-sm font-black uppercase tracking-widest text-on-surface">Prontuário Evolutivo</h3>
                    </div>
                    <div className="flex gap-4">
                      <button 
                        onClick={() => {
                          timelineForm.reset();
                          setActiveModal('timeline');
                        }}
                        className="text-primary font-black text-[10px] uppercase tracking-widest flex items-center gap-1.5 hover:underline"
                      >
                        <Plus size={14} />
                        Nova Entrada
                      </button>
                      <button 
                        onClick={handleExportPatientHistory}
                        className="text-on-surface-variant font-bold text-[10px] uppercase tracking-widest hover:text-primary transition-colors"
                      >
                        Download CSV
                      </button>
                    </div>
                  </div>
                  <div className="p-8">
                    <div className="relative pl-8 border-l-2 border-slate-100 space-y-10">
                      {timeline.length > 0 ? timeline.map((item, i) => (
                        <div key={item.id} className="relative">
                          <div className={cn(
                            "absolute -left-[41px] top-1 w-4 h-4 rounded-full border-4 border-white transition-all",
                            i === 0 ? "bg-primary shadow-sm" : "bg-slate-300"
                          )} />
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <h4 className="font-black text-on-surface">{item.titulo}</h4>
                              <span className="text-[10px] font-bold text-on-surface-variant bg-slate-100 px-2 py-0.5 rounded uppercase">{new Date(item.data).toLocaleDateString('pt-BR')}</span>
                            </div>
                            <p className="text-sm text-on-surface-variant leading-relaxed">{item.descricao}</p>
                            <div className="flex gap-2">
                              <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-blue-50 text-blue-600 border border-blue-100">{item.tipo}</span>
                              <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-slate-50 text-slate-500 border border-slate-200">{item.status}</span>
                            </div>
                          </div>
                        </div>
                      )) : (
                        <div className="text-center py-10">
                          <p className="text-on-surface-variant/40 italic text-sm">Nenhum registro clínico encontrado.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>


            {/* 4. Photo Gallery - Moved to the end */}
            <div className="bg-white border border-border rounded-xl shadow-sm overflow-hidden">
              <div className="bg-slate-50 px-6 py-4 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="text-primary" size={18} />
                  <h3 className="text-sm font-black uppercase tracking-widest text-on-surface">Galeria de Evolução Clínica</h3>
                </div>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleUploadFoto} 
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingFoto}
                  className="text-[10px] font-black uppercase tracking-widest bg-white border border-border px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {uploadingFoto ? 'Enviando...' : 'Adicionar Fotos'}
                </button>
              </div>
              <div className="p-8">
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {fotos.map((foto) => (
                    <div key={foto.id} className="aspect-square rounded-xl overflow-hidden bg-slate-100 relative group border border-border">
                      <ZoomableImage src={foto.url} alt="Evolução Clínica" fill className="object-cover group-hover:scale-110 transition-transform duration-500 cursor-pointer" />
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDeleteFoto(foto.id, foto.file_path); }}
                        className="absolute top-2 right-2 p-1.5 bg-rose-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-rose-600 z-10"
                        title="Excluir Foto"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingFoto}
                    className="aspect-square rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-2 hover:bg-slate-50 hover:border-primary transition-all group disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Plus className="text-slate-300 group-hover:text-primary transition-colors" size={24} />
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 group-hover:text-primary transition-colors">
                      {uploadingFoto ? 'Aguarde...' : 'Anexar'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-on-surface-variant/40 space-y-4">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center">
              <UserPlus size={32} className="opacity-20" />
            </div>
            <p className="font-black uppercase tracking-[0.2em] text-xs">Selecione um paciente para ver o prontuário</p>
          </div>
        )}
      </main>

      {/* Modals */}
      <Dialog 
        isOpen={activeModal === 'create' || activeModal === 'edit'} 
        onClose={() => setActiveModal(null)}
        title={activeModal === 'create' ? 'Novo Paciente' : 'Editar Paciente'}
      >
        <form onSubmit={patientForm.handleSubmit(onPatientSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Nome Completo</label>
              <input {...patientForm.register('nome')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" placeholder="Nome do paciente" />
              {patientForm.formState.errors.nome && <p className="text-[10px] text-rose-500 font-bold ml-1">{patientForm.formState.errors.nome.message}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">E-mail</label>
              <input {...patientForm.register('email')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" placeholder="email@exemplo.com" />
              {patientForm.formState.errors.email && <p className="text-[10px] text-rose-500 font-bold ml-1">{patientForm.formState.errors.email.message}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Telefone</label>
              <input 
                {...patientForm.register('telefone')} 
                onChange={(e) => {
                  const masked = applyPhoneMask(e.target.value);
                  patientForm.setValue('telefone', masked);
                }}
                className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" 
                placeholder="(00) 00000-0000" 
              />
              {patientForm.formState.errors.telefone && <p className="text-[10px] text-rose-500 font-bold ml-1">{patientForm.formState.errors.telefone.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Data de Nascimento</label>
                <input type="date" {...patientForm.register('data_nascimento')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" />
                {patientForm.formState.errors.data_nascimento && <p className="text-[10px] text-rose-500 font-bold ml-1">{patientForm.formState.errors.data_nascimento.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Tipo Sanguíneo</label>
                <select {...patientForm.register('tipo_sanguineo')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none appearance-none bg-white">
                  <option value="">Selecione...</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                {patientForm.formState.errors.tipo_sanguineo && <p className="text-[10px] text-rose-500 font-bold ml-1">{patientForm.formState.errors.tipo_sanguineo.message}</p>}
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Endereço</label>
            <input {...patientForm.register('endereco')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" placeholder="Rua, Número, Bairro, Cidade" />
            {patientForm.formState.errors.endereco && <p className="text-[10px] text-rose-500 font-bold ml-1">{patientForm.formState.errors.endereco.message}</p>}
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-rose-500 ml-1">Alerta de Saúde (Opcional)</label>
            <textarea {...patientForm.register('alerta_saude')} className="w-full px-4 py-3 bg-slate-50 border border-rose-100 rounded-xl font-bold text-rose-600 focus:ring-2 focus:ring-rose-500/20 outline-none min-h-[80px] resize-none" placeholder="Condições médicas, alergias, medicações de uso contínuo..." />
            {patientForm.formState.errors.alerta_saude && <p className="text-[10px] text-rose-500 font-bold ml-1">{patientForm.formState.errors.alerta_saude.message}</p>}
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setActiveModal(null)} className="px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-widest text-on-surface-variant hover:bg-slate-100 transition-colors">Cancelar</button>
            <button type="submit" className="bg-primary text-white px-8 py-3 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-primary/20 hover:bg-blue-600 transition-all">Salvar</button>
          </div>
        </form>
      </Dialog>

      <Dialog 
        isOpen={activeModal === 'delete'} 
        onClose={() => setActiveModal(null)}
        title="Confirmar Exclusão"
      >
        <div className="space-y-6">
          <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex gap-4 text-rose-700">
            <AlertTriangle className="shrink-0" />
            <p className="text-sm font-medium leading-relaxed">
              Você está prestes a excluir permanentemente os dados de <strong>{selectedPatient?.nome}</strong>. Esta ação não pode ser desfeita.
            </p>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setActiveModal(null)} className="px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-widest text-on-surface-variant hover:bg-slate-100 transition-colors">Cancelar</button>
            <button onClick={handleDelete} className="bg-rose-600 text-white px-8 py-3 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-rose-600/20 hover:bg-rose-700 transition-all">Excluir Agora</button>
          </div>
        </div>
      </Dialog>

      <Dialog 
        isOpen={activeModal === 'timeline'} 
        onClose={() => setActiveModal(null)}
        title="Nova Entrada no Prontuário"
      >
        <form onSubmit={timelineForm.handleSubmit(onTimelineSubmit)} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Título do Procedimento</label>
            <input {...timelineForm.register('titulo')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" placeholder="Ex: Limpeza Profilática" />
            {timelineForm.formState.errors.titulo && <p className="text-[10px] text-rose-500 font-bold ml-1">{timelineForm.formState.errors.titulo.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Tipo</label>
              <select {...timelineForm.register('tipo')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none appearance-none">
                <option value="">Selecione...</option>
                <option value="Presencial">Presencial</option>
                <option value="Telemetria">Telemetria</option>
                <option value="Emergência">Emergência</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Status</label>
              <select {...timelineForm.register('status')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none appearance-none">
                <option value="">Selecione...</option>
                <option value="Finalizado">Finalizado</option>
                <option value="Em Andamento">Em Andamento</option>
                <option value="Revisão">Revisão</option>
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Descrição Detalhada</label>
            <textarea {...timelineForm.register('descricao')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none min-h-[120px] resize-none" placeholder="Descreva os detalhes clínicos do atendimento..." />
            {timelineForm.formState.errors.descricao && <p className="text-[10px] text-rose-500 font-bold ml-1">{timelineForm.formState.errors.descricao.message}</p>}
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setActiveModal(null)} className="px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-widest text-on-surface-variant hover:bg-slate-100 transition-colors">Cancelar</button>
            <button type="submit" className="bg-primary text-white px-8 py-3 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-primary/20 hover:bg-blue-600 transition-all">Adicionar</button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
