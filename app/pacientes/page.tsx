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
  telefone: z.string().min(10, 'Telefone inválido'),
  idade: z.string().min(1, 'Idade é obrigatória'),
  tipo_sanguineo: z.string().optional(),
  endereco: z.string().min(5, 'Endereço muito curto'),
});

const timelineSchema = z.object({
  titulo: z.string().min(3, 'Título obrigatório'),
  descricao: z.string().min(10, 'Descrição detalhada é necessária'),
  type: z.string().min(1, 'Selecione o tipo'),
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
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const selectedPatient = patients.find(p => p.id === selectedPatientId) || null;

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

  React.useEffect(() => {
    if (!authLoading && profile?.clinica_id) {
      fetchPatients();
    }
  }, [authLoading, profile?.clinica_id, fetchPatients]);

  React.useEffect(() => {
    if (selectedPatientId) {
      fetchTimeline(selectedPatientId);
    }
  }, [selectedPatientId, fetchTimeline]);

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
        idade: String(selectedPatient.idade || ''),
        tipo_sanguineo: selectedPatient.tipo_sanguineo || '',
        endereco: selectedPatient.endereco || '',
      });
    }
  }, [selectedPatient, patientForm]);

  const timelineForm = useForm<TimelineFormValues>({
    resolver: zodResolver(timelineSchema),
  });

  const onPatientSubmit = async (data: PatientFormValues) => {
    if (!profile?.clinica_id) return;

    const patientData = {
      ...data,
      clinica_id: profile.clinica_id,
      idade: parseInt(data.idade),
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
    exportToCSV(timeline, `historico_${selectedPatient.name.replace(/\s+/g, '_').toLowerCase()}`);
  };

  if (loading && patients.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-surface">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-black text-on-surface-variant uppercase tracking-[0.3em] text-[10px]">Carregando Pacientes...</p>
        </div>
      </div>
    );
  }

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
                  patientForm.reset({ nome: '', email: '', telefone: '', idade: '', tipo_sanguineo: '', endereco: '' });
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
      <main className="flex-1 p-4 lg:p-10 space-y-10 overflow-y-auto max-h-screen scrollbar-hide">
        {selectedPatient ? (
          <>
            {/* Patient Profile Header */}
            <section className="flex flex-col lg:flex-row gap-10 items-center lg:items-end justify-between">
              <div className="flex flex-col lg:flex-row gap-10 items-center lg:items-end">
                <div className="relative group">
                  <div className="w-32 h-32 lg:w-56 lg:h-56 rounded-[32px] overflow-hidden shadow-2xl bg-card border border-border group-hover:border-primary transition-all duration-500 relative">
                    <ZoomableImage 
                      src={`https://picsum.photos/seed/${selectedPatient.id}/400`} 
                      alt={selectedPatient.nome} 
                      fill
                      className="object-cover group-hover:scale-105 transition-all duration-700"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="absolute -bottom-2 -right-2 bento-gradient text-white p-3 rounded-2xl shadow-lg border-4 border-surface">
                    <CheckCircle2 size={18} />
                  </div>
                </div>

                <div className="flex-1 space-y-6 text-center lg:text-left">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
                      <h1 className="text-4xl lg:text-6xl font-black text-on-surface tracking-tighter">{selectedPatient.nome}</h1>
                      <span className="bg-primary/10 text-primary px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border border-primary/20">Tratamento Ativo</span>
                    </div>
                    <p className="text-on-surface-variant font-medium flex items-center justify-center lg:justify-start gap-3">
                      <span className="font-black text-on-surface text-[10px] opacity-30 select-all">{selectedPatient.id}</span>
                      <span className="w-1 h-1 rounded-full bg-border" />
                      <span>Na clínica • Bio: {selectedPatient.tipo_sanguineo}</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 max-w-3xl">
                    <div className="bg-card p-4 rounded-3xl border border-border">
                      <p className="text-[9px] font-black text-on-surface-variant uppercase tracking-widest mb-1">Idade</p>
                      <p className="text-xl font-black text-on-surface">{selectedPatient.idade}</p>
                    </div>
                    <div className="bg-card p-4 rounded-3xl border border-border">
                      <p className="text-[9px] font-black text-on-surface-variant uppercase tracking-widest mb-1">Tipo Sanguíneo</p>
                      <p className="text-xl font-black text-on-surface">{selectedPatient.tipo_sanguineo}</p>
                    </div>
                    <div className="bg-card p-4 rounded-3xl border border-border">
                      <p className="text-[9px] font-black text-on-surface-variant uppercase tracking-widest mb-1">Última Visita</p>
                      <p className="text-sm font-black text-on-surface">
                        {selectedPatient.ultima_visita ? new Date(selectedPatient.ultima_visita).toLocaleDateString('pt-BR') : 'Primeira vez'}
                      </p>
                    </div>
                    <div className="bg-card p-4 rounded-3xl border border-border">
                      <p className="text-[9px] font-black text-on-surface-variant uppercase tracking-widest mb-1">Responsável</p>
                      <p className="text-xl font-black text-primary">Julian S.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Global CRUD Actions */}
              <div className="flex lg:flex-col gap-3 self-center lg:self-end">
                <button 
                  onClick={() => setActiveModal('edit')}
                  className="flex items-center justify-center gap-2 bg-card text-on-surface border border-border px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-all active:scale-95"
                >
                  <Edit2 size={18} className="text-primary" />
                  <span className="hidden sm:inline">Editar</span>
                </button>
                <button 
                  onClick={() => setActiveModal('delete')}
                  className="flex items-center justify-center gap-2 bg-card text-rose-600 border border-border px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-rose-50 transition-all active:scale-95"
                >
                  <Trash2 size={18} />
                  <span className="hidden sm:inline">Excluir</span>
                </button>
              </div>
            </section>

            {/* Grid Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Info & Alerts */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bento-card space-y-8">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant border-b border-border pb-4">Info de Contato</p>
                  <div className="space-y-6">
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 rounded-2xl bg-surface border border-border flex items-center justify-center text-primary-container">
                        <Phone size={20} />
                      </div>
                      <p className="text-sm font-bold text-on-surface">{selectedPatient.telefone}</p>
                    </div>
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 rounded-2xl bg-surface border border-border flex items-center justify-center text-primary-container">
                        <Mail size={20} />
                      </div>
                      <p className="text-sm font-bold text-on-surface">{selectedPatient.email}</p>
                    </div>
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 rounded-2xl bg-surface border border-border flex items-center justify-center text-primary-container">
                        <MapPin size={20} />
                      </div>
                      <p className="text-sm font-bold text-on-surface">{selectedPatient.endereco}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-500/5 p-8 rounded-[32px] border border-blue-500/10 space-y-5">
                  <div className="flex items-center gap-3 text-blue-600">
                    <AlertTriangle size={24} />
                    <h3 className="text-lg font-black tracking-tight">Protocolo de Alerta</h3>
                  </div>
                  <p className="text-slate-600 text-sm font-medium leading-relaxed">
                    Sensibilidade à Penicilina e Epinefrina. Monitorar sinais vitais em caso de sedação.
                  </p>
                </div>

                <Link href="/agenda" className="bento-card group hover:bg-primary transition-all duration-500 p-8 flex items-center justify-between mt-6">
                  <div className="space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant group-hover:text-white transition-colors">Próxima Consulta</p>
                    <h4 className="text-xl font-black group-hover:text-white transition-colors">Agendar Retorno</h4>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-surface border border-border flex items-center justify-center text-primary group-hover:bg-white group-hover:text-primary transition-all">
                    <Clock size={22} />
                  </div>
                </Link>
              </div>

              {/* Right Column: Timeline & Photos */}
              <div className="lg:col-span-8 space-y-8">
                <div className="bento-card relative overflow-hidden">
                  <div className="flex justify-between items-center mb-10">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant">Prontuário Evolutivo</p>
                    <div className="flex items-center gap-4">
                      <button 
                        onClick={() => {
                          timelineForm.reset();
                          setActiveModal('timeline');
                        }}
                        className="flex items-center gap-2 bg-slate-50 border border-border text-on-surface-variant px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest hover:text-primary transition-all"
                      >
                        <Plus size={14} />
                        <span>Nova Entrada</span>
                      </button>
                      <button 
                        onClick={handleExportPatientHistory}
                        className="text-primary font-bold text-xs hover:underline flex items-center gap-2"
                      >
                        <span>Exportar CSV</span>
                      </button>
                      <button 
                        onClick={() => exportToPDF()}
                        className="text-primary font-bold text-xs hover:underline flex items-center gap-2"
                      >
                        <span>Imprimir PDF</span>
                        <ArrowUpRight size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="relative pl-8 border-l border-border space-y-12 ml-2">
                    {timeline.length > 0 ? timeline.map((item, i) => (
                      <div key={item.id} className="relative group">
                        <div className={cn(
                          "absolute -left-[41px] top-1.5 w-4 h-4 rounded-full ring-8 ring-card transition-all",
                          i === 0 ? "bg-primary shadow-[0_0_10px_rgba(59,130,246,0.5)]" : "bg-border"
                        )} />
                        <div className="space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <h4 className="font-black text-lg text-on-surface leading-tight transition-colors group-hover:text-primary">{item.titulo}</h4>
                            <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest">
                              {new Date(item.data).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()}
                            </span>
                          </div>
                          <p className="text-on-surface-variant font-medium leading-relaxed max-w-2xl text-sm">{item.descricao}</p>
                          <div className="flex gap-3">
                            <span className="bg-surface text-on-surface-variant px-3 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest border border-border">{item.status}</span>
                            <span className="bg-primary/5 text-primary px-3 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest border border-primary/10">{item.tipo}</span>
                          </div>
                        </div>
                      </div>
                    )) : (
                      <div className="py-10 text-center opacity-30 italic text-sm">Nenhum registro encontrado.</div>
                    )}
                  </div>
                </div>

                <section className="space-y-6">
                  <h3 className="text-xl font-black text-on-surface px-4 tracking-tighter">Galeria de Evolução</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="col-span-2 row-span-2 rounded-[32px] overflow-hidden bg-card border border-border group relative transition-all active:scale-[0.98]">
                      <ZoomableImage 
                        src="https://picsum.photos/seed/evolution/800/800"
                        alt="Clinical Macro"
                        fill
                        className="object-cover transition-transform duration-1000 group-hover:scale-105"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-6 left-6 bg-white/40 backdrop-blur-xl px-4 py-2 rounded-full border border-border pointer-events-none">
                        <p className="text-on-surface text-[9px] font-black uppercase tracking-[0.2em]">Visão Atual</p>
                      </div>
                    </div>
                    <div className="rounded-[24px] overflow-hidden bg-card border border-border aspect-square group relative transition-all active:scale-95">
                      <ZoomableImage 
                        src="https://picsum.photos/seed/step1/400/400"
                        alt="Step 1"
                        fill
                        className="object-cover transition-all duration-700"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="rounded-[24px] overflow-hidden bg-card border border-border aspect-square group relative transition-all active:scale-95">
                      <ZoomableImage 
                        src="https://picsum.photos/seed/step2/400/400"
                        alt="Step 2"
                        fill
                        className="object-cover transition-all duration-700"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="rounded-[24px] overflow-hidden bg-card border border-border aspect-square flex items-center justify-center p-6 text-on-surface-variant hover:text-primary transition-colors cursor-pointer group hover:bg-slate-50">
                      <div className="text-center">
                        <Plus className="mx-auto mb-2" size={24} />
                        <p className="text-[10px] font-black uppercase tracking-widest">Anexar</p>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-full text-on-surface-variant/40">
            <p className="font-black uppercase tracking-widest">Selecione um paciente para ver detalhes</p>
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
              <input {...patientForm.register('telefone')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" placeholder="(00) 00000-0000" />
              {patientForm.formState.errors.telefone && <p className="text-[10px] text-rose-500 font-bold ml-1">{patientForm.formState.errors.telefone.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Idade</label>
                <input {...patientForm.register('idade')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" placeholder="28" />
                {patientForm.formState.errors.idade && <p className="text-[10px] text-rose-500 font-bold ml-1">{patientForm.formState.errors.idade.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Tipo Sanguíneo</label>
                <input {...patientForm.register('tipo_sanguineo')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" placeholder="O+" />
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Endereço</label>
            <input {...patientForm.register('endereco')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" placeholder="Rua, Número, Bairro, Cidade" />
            {patientForm.formState.errors.endereco && <p className="text-[10px] text-rose-500 font-bold ml-1">{patientForm.formState.errors.endereco.message}</p>}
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
