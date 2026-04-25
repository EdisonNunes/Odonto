'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Grid, 
  List, 
  Plus, 
  Search,
  CheckCircle2,
  Clock,
  User,
  Users,
  Edit2,
  Trash2,
  AlertTriangle,
  Calendar as CalendarIcon,
  FileSpreadsheet
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import Dialog from '@/components/Dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { exportToCSV } from '@/lib/export-utils';
import { useAuth } from '@/hooks/use-auth';
import { supabase } from '@/lib/supabase';

const appointmentSchema = z.object({
  paciente_id: z.string().min(3, 'Selecione um paciente'),
  tipo_consulta: z.string().min(1, 'Selecione o tipo de atendimento'),
  data: z.string().min(1, 'Data obrigatória'),
  horario: z.string().min(1, 'Horário obrigatório'),
  duracao: z.string().min(1, 'Duração obrigatória'),
  notas: z.string().optional(),
});

type AppointmentFormValues = z.infer<typeof appointmentSchema>;

const timeSlots = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

export default function CalendarPage() {
  const { profile, loading: authLoading } = useAuth();
  const [activeModal, setActiveModal] = useState<'create' | 'edit' | 'delete' | 'export' | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());

  const todayStr = new Date().toISOString().split('T')[0];
  const firstDayOfMonthStr = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  const [exportStartDate, setExportStartDate] = useState(firstDayOfMonthStr);
  const [exportEndDate, setExportEndDate] = useState(todayStr);

  const form = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentSchema),
  });

  const watchData = form.watch('data');
  const watchDuracao = form.watch('duracao');

  const parseDuration = (dur: any) => {
    if (!dur) return 60;
    const str = String(dur).toLowerCase();
    if (str.includes(':')) {
      const parts = str.split(':').map(Number);
      return (parts[0] * 60) + (parts[1] || 0);
    }
    const val = parseInt(str);
    return isNaN(val) ? 60 : val;
  };

  const timeOptions = React.useMemo(() => {
    if (!watchData) return [];
    const options = [];
    const durationMins = parseDuration(watchDuracao);
    const dayEvents = events.filter(e => e.data === watchData && (activeModal === 'edit' ? e.id !== selectedEvent?.id : true));

    const startHour = 8;
    const endHour = 18;

    for (let h = startHour; h <= endHour; h++) {
      for (let m = 0; m < 60; m += 30) {
        if (h === endHour && m > 0) continue; // max 18:00
        
        const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        const timeMins = h * 60 + m;
        const endTimeMins = timeMins + durationMins;

        const isOccupied = dayEvents.some(e => {
          const [eh, em] = e.horario.split(':').map(Number);
          const eStartMins = eh * 60 + em;
          const eDur = parseDuration(e.duracao);
          const eEndMins = eStartMins + eDur;
          
          return (timeMins < eEndMins && endTimeMins > eStartMins);
        });

        options.push({ timeStr, isOccupied: isOccupied || endTimeMins > endHour * 60 });
      }
    }
    return options;
  }, [watchData, watchDuracao, events, activeModal, selectedEvent]);

  React.useEffect(() => {
    if (activeModal === 'create' && watchData && timeOptions.length > 0) {
      const dayEvents = events.filter(e => e.data === watchData);
      let suggestedTime = timeOptions.find(opt => !opt.isOccupied)?.timeStr;

      if (dayEvents.length > 0) {
        let maxEndMins = 0;
        dayEvents.forEach(e => {
          const [eh, em] = e.horario.split(':').map(Number);
          const eDur = parseDuration(e.duracao);
          const eEndMins = (eh * 60 + em) + eDur;
          if (eEndMins > maxEndMins) maxEndMins = eEndMins;
        });

        // Encontrar o próximo horário livre a partir do fim da última consulta
        const laterOpt = timeOptions.find(opt => {
          const [oh, om] = opt.timeStr.split(':').map(Number);
          const optMins = oh * 60 + om;
          return optMins >= maxEndMins && !opt.isOccupied;
        });

        if (laterOpt) {
          suggestedTime = laterOpt.timeStr;
        }
      }

      if (suggestedTime) {
        form.setValue('horario', suggestedTime);
      }
    }
  }, [watchData, watchDuracao, activeModal, timeOptions, form, events]);

  const fetchAgenda = React.useCallback(async () => {
    if (!profile?.clinica_id) return;
    setLoading(true);

    try {
      // Fetch appointments
      const { data: agendaData, error: agendaError } = await supabase
        .from('agendamentos')
        .select(`
          *,
          pacientes (nome)
        `)
        .eq('clinica_id', profile.clinica_id);

      if (agendaError) console.error('Error fetching agenda:', agendaError);
      else setEvents(agendaData || []);

      // Fetch patients for the select/input
      const { data: patientData } = await supabase
        .from('pacientes')
        .select('id, nome')
        .eq('clinica_id', profile.clinica_id)
        .order('nome');
      
      setPatients(patientData || []);
    } finally {
      setLoading(false);
    }
  }, [profile?.clinica_id]);

  React.useEffect(() => {
    if (!authLoading && profile?.clinica_id) {
      fetchAgenda();
    }
  }, [authLoading, profile?.clinica_id, fetchAgenda]);

  const onSubmit = async (data: AppointmentFormValues) => {
    if (!profile?.clinica_id) return;

    const appointmentData = {
      ...data,
      clinica_id: profile.clinica_id,
    };

    if (activeModal === 'edit' && selectedEvent?.id) {
      const { error } = await supabase
        .from('agendamentos')
        .update(appointmentData)
        .eq('id', selectedEvent.id);
      if (error) alert('Erro ao atualizar agenda: ' + error.message);
    } else {
      const { error } = await supabase
        .from('agendamentos')
        .insert([appointmentData]);
      if (error) alert('Erro ao agendar: ' + error.message);
    }

    fetchAgenda();
    setActiveModal(null);
  };

  const handleCancel = async () => {
    if (!selectedEvent?.id) return;
    
    const { error } = await supabase
      .from('agendamentos')
      .delete()
      .eq('id', selectedEvent.id);

    if (error) alert('Erro ao cancelar: ' + error.message);
    else fetchAgenda();

    setActiveModal(null);
  };

  const handleConfirmExport = () => {
    if (!exportStartDate || !exportEndDate) return;
    const filteredEvents = events.filter(e => e.data >= exportStartDate && e.data <= exportEndDate);
    exportToCSV(filteredEvents, `agenda_clinica_${exportStartDate}_a_${exportEndDate}`);
    setActiveModal(null);
  };

  const handlePreviousWeek = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() - 7);
    setCurrentDate(newDate);
  };

  const handleNextWeek = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + 7);
    setCurrentDate(newDate);
  };

  const realToday = new Date();
  const startOfWeek = new Date(currentDate);
  startOfWeek.setDate(currentDate.getDate() - currentDate.getDay() + 1); // Monday

  const daysArr = [0, 1, 2, 3, 4].map((i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    return {
      day: d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
      date: String(d.getDate()),
      fullDate: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      isToday: d.toDateString() === realToday.toDateString()
    };
  });

  const currentWeekEvents = events.filter(e => daysArr.some(d => d.fullDate === e.data));

  if (authLoading || (loading && events.length === 0)) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-surface">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-black text-on-surface-variant uppercase tracking-[0.3em] text-[10px]">
            {authLoading ? "Autenticando..." : "Sincronizando Agenda..."}
          </p>
        </div>
      </div>
    );
  }

  if (!authLoading && !profile) {
    if (typeof window !== 'undefined') window.location.href = '/login';
    return null;
  }

  return (
    <div className="p-4 lg:p-10 space-y-8 bg-surface min-h-screen text-on-surface">
      {/* Modals */}
      <Dialog 
        isOpen={activeModal === 'create' || activeModal === 'edit'} 
        onClose={() => setActiveModal(null)}
        title={activeModal === 'create' ? 'Novo Agendamento' : 'Editar Agendamento'}
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Paciente</label>
            <select 
              {...form.register('paciente_id')} 
              className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none appearance-none"
            >
              <option value="">Selecione um paciente...</option>
              {patients.map(p => (
                <option key={p.id} value={p.id}>{p.nome}</option>
              ))}
            </select>
            {form.formState.errors.paciente_id && <p className="text-[10px] text-rose-500 font-bold ml-1">{form.formState.errors.paciente_id.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Tipo de Consulta</label>
              <select {...form.register('tipo_consulta')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none appearance-none">
                <option value="">Selecione...</option>
                <option value="Consulta">Consulta</option>
                <option value="Cirurgia">Cirurgia</option>
                <option value="Limpeza">Limpeza</option>
                <option value="Revisão">Revisão</option>
              </select>
              {form.formState.errors.tipo_consulta && <p className="text-[10px] text-rose-500 font-bold ml-1">{form.formState.errors.tipo_consulta.message}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Duração</label>
              <select {...form.register('duracao')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none appearance-none">
                <option value="30 min">30 min</option>
                <option value="60 min">60 min</option>
                <option value="90 min">90 min</option>
                <option value="120 min">120 min</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Data</label>
              <div className="relative">
                <CalendarIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" size={16} />
                <input type="date" {...form.register('data')} className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Horário</label>
              <div className="relative">
                <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" size={16} />
                <select {...form.register('horario')} className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none appearance-none">
                  <option value="">Selecione...</option>
                  {timeOptions.map(opt => (
                    <option key={opt.timeStr} value={opt.timeStr} disabled={opt.isOccupied}>
                      {opt.timeStr} {opt.isOccupied ? '(Ocupado)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Observações (Opcional)</label>
            <textarea {...form.register('notas')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none min-h-[80px] resize-none" placeholder="Detalhes adicionais..." />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setActiveModal(null)} className="px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-widest text-on-surface-variant hover:bg-slate-100 transition-colors">Cancelar</button>
            <button type="submit" className="bg-primary text-white px-8 py-3 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-primary/20 hover:bg-blue-600 transition-all">Confirmar</button>
          </div>
        </form>
      </Dialog>

      <Dialog 
        isOpen={activeModal === 'delete'} 
        onClose={() => setActiveModal(null)}
        title="Cancelar Agendamento"
      >
        <div className="space-y-6">
          <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex gap-4 text-rose-700">
            <AlertTriangle className="shrink-0" />
            <div className="space-y-1">
              <p className="text-sm font-black uppercase tracking-widest leading-none mb-2">Atenção</p>
              <p className="text-sm font-medium leading-relaxed">
                Você deseja realmente cancelar a <strong>{selectedEvent?.tipo_consulta}</strong> de <strong>{selectedEvent?.pacientes?.nome}</strong>? Esta vaga ficará disponível imediatamente.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setActiveModal(null)} className="px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-widest text-on-surface-variant hover:bg-slate-100 transition-colors">Manter Horário</button>
            <button onClick={handleCancel} className="bg-rose-600 text-white px-8 py-3 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-rose-600/20 hover:bg-rose-700 transition-all">Confirmar Cancelamento</button>
          </div>
        </div>
      </Dialog>

      <Dialog 
        isOpen={activeModal === 'export'} 
        onClose={() => setActiveModal(null)}
        title="Exportar Agenda CSV"
      >
        <div className="space-y-6">
          <p className="text-sm font-medium text-on-surface-variant">
            Selecione o período que deseja exportar. Os dados serão gerados em um arquivo CSV para Excel.
          </p>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Data Inicial</label>
              <div className="relative">
                <CalendarIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" size={16} />
                <input 
                  type="date" 
                  value={exportStartDate}
                  onChange={e => setExportStartDate(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" 
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Data Final</label>
              <div className="relative">
                <CalendarIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" size={16} />
                <input 
                  type="date" 
                  value={exportEndDate}
                  onChange={e => setExportEndDate(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" 
                />
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setActiveModal(null)} className="px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-widest text-on-surface-variant hover:bg-slate-100 transition-colors">Cancelar</button>
            <button 
              onClick={handleConfirmExport} 
              disabled={!exportStartDate || !exportEndDate}
              className="bg-primary text-white px-8 py-3 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-primary/20 hover:bg-blue-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Exportar
            </button>
          </div>
        </div>
      </Dialog>

      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-[11px] font-bold text-primary tracking-[0.2em] uppercase mb-2">Agenda Semanal</p>
          <div className="flex items-center gap-4">
            <h1 className="text-3xl md:text-5xl font-black text-on-surface tracking-tighter capitalize py-1">
              {daysArr[0].date} – {daysArr[4].date} {currentDate.toLocaleDateString('pt-BR', { month: 'long' })}
            </h1>
            <div className="flex items-center gap-1">
              <button onClick={handlePreviousWeek} className="p-2 hover:bg-card border border-transparent hover:border-border rounded-xl transition-all"><ChevronLeft size={20} /></button>
              <button onClick={handleNextWeek} className="p-2 hover:bg-card border border-transparent hover:border-border rounded-xl transition-all"><ChevronRight size={20} /></button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => setActiveModal('export')}
            title="Exportar Agenda CSV"
            className="p-3 bg-card border border-border rounded-2xl text-on-surface-variant hover:text-primary transition-all"
          >
            <FileSpreadsheet size={18} />
          </button>
          <div className="bg-card p-1 rounded-2xl border border-border flex gap-1">
            <button className="bg-surface text-primary p-2 rounded-xl border border-border"><Grid size={18} /></button>
            <button className="text-on-surface-variant p-2 rounded-xl hover:bg-surface"><List size={18} /></button>
          </div>
          <button 
            onClick={() => {
              form.reset({ paciente_id: '', tipo_consulta: '', data: new Date().toISOString().split('T')[0], horario: '09:00', duracao: '60 min', notas: '' });
              setActiveModal('create');
            }}
            className="bg-primary text-white px-6 py-4 rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-primary/20 hover:opacity-90 active:scale-95 transition-all"
          >
            <Plus size={20} />
            <span>Agendar</span>
          </button>
        </div>
      </section>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Calendar Grid */}
        <div className="lg:col-span-9 bg-card rounded-2xl border border-border shadow-sm overflow-hidden flex flex-col">
          {/* Days Header */}
          <div className="grid grid-cols-5 border-b border-border bg-slate-50">
            {daysArr.map((d) => (
              <div key={d.fullDate} className={cn(
                "h-24 flex flex-col items-center justify-center gap-2 border-l first:border-l-0 border-border transition-colors",
                d.isToday && "bg-primary/5"
              )}>
                <span className={cn(
                  "text-[10px] font-black uppercase tracking-[0.2em] capitalize",
                  d.isToday ? "text-primary" : "text-on-surface-variant"
                )}>{d.day}</span>
                <span className={cn(
                  "text-2xl font-black",
                  d.isToday ? "text-primary" : "text-on-surface"
                )}>{d.date}</span>
                {d.isToday && <div className="w-1 h-1 rounded-full bg-primary" />}
              </div>
            ))}
          </div>

          {/* Daily Columns & Events */}
          <div className="flex-1 bg-card/50 overflow-y-auto max-h-[800px] scrollbar-hide">
            <div className="grid grid-cols-5 min-h-full">
              {daysArr.map((d) => {
                const dayEvents = currentWeekEvents
                  .filter(e => e.data === d.fullDate)
                  .sort((a, b) => a.horario.localeCompare(b.horario));

                return (
                  <div key={d.fullDate} className="border-l first:border-l-0 border-border/50 p-3 flex flex-col gap-3 min-h-[500px]">
                    {dayEvents.length === 0 ? (
                      <div className="flex-1 flex items-center justify-center">
                        <p className="text-[10px] font-bold text-on-surface-variant/50 uppercase tracking-widest text-center">Livre</p>
                      </div>
                    ) : (
                      dayEvents.map(event => (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          key={event.id}
                          className={cn(
                            "w-full rounded-2xl border p-4 flex flex-col shadow-lg transition-all cursor-pointer group relative overflow-hidden backdrop-blur-md hover:scale-[1.02]",
                            event.tipo_consulta === 'Consulta' ? "bg-blue-500/10 border-blue-200 text-blue-700" : 
                            event.tipo_consulta === 'Cirurgia' ? "bg-amber-500/10 border-amber-200 text-amber-700" :
                            "bg-emerald-500/10 border-emerald-200 text-emerald-700"
                          )}
                        >
                          <div className="flex flex-col gap-1.5">
                            <div className="flex flex-col items-start gap-1 w-full mb-1">
                              <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80 break-words leading-tight">{event.tipo_consulta}</span>
                              <span className="text-[11px] font-black opacity-90 px-2 py-0.5 rounded-md bg-white/50">{event.horario.substring(0, 5)}</span>
                            </div>
                            <p className="text-base font-black leading-tight mt-1" title={event.pacientes?.nome || 'Sem paciente'}>
                              {event.pacientes?.nome || 'Sem paciente'}
                            </p>
                            {event.notas && <p className="text-[11px] opacity-70 font-medium leading-relaxed mt-1">{event.notas}</p>}
                            
                            <div className="flex items-center gap-2 mt-2">
                              <span className="text-[10px] font-bold opacity-60 flex items-center gap-1">
                                <Clock size={10} /> {event.duracao}
                              </span>
                            </div>
                          </div>

                          {/* Hover Actions */}
                          <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 backdrop-blur-md p-1.5 rounded-xl shadow-sm border border-white/50">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedEvent(event);
                                form.reset({
                                  paciente_id: event.paciente_id,
                                  tipo_consulta: event.tipo_consulta,
                                  data: event.data,
                                  horario: event.horario.substring(0, 5),
                                  duracao: event.duracao,
                                  notas: event.notas || '',
                                });
                                setActiveModal('edit');
                              }}
                              className="p-1.5 rounded-lg hover:bg-black/5 transition-all text-current"
                              title="Editar"
                            >
                              <Edit2 size={12} />
                            </button>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedEvent(event);
                                setActiveModal('delete');
                              }}
                              className="p-1.5 rounded-lg hover:bg-rose-500/10 transition-all text-current hover:text-rose-700"
                              title="Cancelar"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </motion.div>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Legend & Summary */}
        <div className="lg:col-span-3 space-y-6">
          {/* Legend */}
          <div className="bento-card space-y-8">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant border-b border-border pb-4">Filtrar Categoria</p>
            <div className="space-y-5">
              <div className="flex items-center justify-between group cursor-pointer">
                <div className="flex items-center gap-4">
                  <div className="w-3 h-3 rounded-full bg-primary shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
                  <span className="text-sm font-bold text-on-surface">Consulta</span>
                </div>
                <span className="text-[10px] font-bold text-on-surface-variant">
                  {currentWeekEvents.filter(e => e.tipo_consulta === 'Consulta').length}
                </span>
              </div>
              <div className="flex items-center justify-between group cursor-pointer">
                <div className="flex items-center gap-4">
                  <div className="w-3 h-3 rounded-full bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]" />
                  <span className="text-sm font-bold text-on-surface">Cirurgia</span>
                </div>
                <span className="text-[10px] font-bold text-on-surface-variant">
                   {currentWeekEvents.filter(e => e.tipo_consulta === 'Cirurgia').length}
                </span>
              </div>
              <div className="flex items-center justify-between group cursor-pointer">
                <div className="flex items-center gap-4">
                  <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                  <span className="text-sm font-bold text-on-surface">Limpeza</span>
                </div>
                <span className="text-[10px] font-bold text-on-surface-variant">
                   {currentWeekEvents.filter(e => e.tipo_consulta === 'Limpeza').length}
                </span>
              </div>
            </div>
          </div>
          
          {/* Productivity etc. */}
          <div className="bento-hero p-10 rounded-2xl space-y-6 text-white overflow-hidden relative group">
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/20 rounded-full blur-3xl transition-transform duration-1000 group-hover:scale-150" />
            <div className="relative z-10">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/70 mb-4">Agenda Semanal</p>
              <div className="flex items-baseline gap-2 mb-6">
                <span className="text-5xl font-black italic tracking-tighter">{currentWeekEvents.length}</span>
                <span className="text-white/60 text-xs font-bold uppercase tracking-widest">Slots Ocupados</span>
              </div>
              <p className="text-[11px] font-medium text-white/60 mt-6 leading-relaxed">Você tem {currentWeekEvents.length} atendimentos marcados para esta semana na clínica.</p>
            </div>
          </div>

          <Link href="/pacientes" className="bento-card group hover:bg-slate-900 transition-all duration-500 flex items-center justify-between p-8">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant group-hover:text-primary transition-colors mb-2">Próximas Etapas</p>
              <h4 className="text-xl font-black group-hover:text-white transition-colors">Ver Pacientes</h4>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-surface border border-border flex items-center justify-center text-on-surface-variant group-hover:text-primary transition-all">
              <Users size={20} />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
