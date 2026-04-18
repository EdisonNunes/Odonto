'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  TrendingUp, 
  Users, 
  UserPlus, 
  AlertCircle, 
  ChevronRight,
  TrendingDown,
  Activity,
  CalendarCheck,
  ShieldCheck,
  Clock,
  ArrowRight
} from 'lucide-react';
import Link from 'next/link';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

import { useAuth } from '@/hooks/use-auth';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';

export default function Dashboard() {
  const { profile, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any[]>([]);
  const [todayAppointments, setTodayAppointments] = useState<any[]>([]);
  const [revenueData, setRevenueData] = useState<any[]>([]);

  const fetchDashboardData = React.useCallback(async () => {
    if (!profile?.clinica_id) return;
    setLoading(true);

    const todayStr = new Date().toISOString().split('T')[0];

    try {
      const { data: transData } = await supabase
        .from('transacoes')
        .select('valor, tipo, data')
        .eq('clinica_id', profile.clinica_id);

      const totalRevenue = transData?.reduce((acc, c) => c.tipo === 'Receita' ? acc + Number(c.valor) : acc, 0) || 0;

      const { count: patientCount } = await supabase
        .from('pacientes')
        .select('*', { count: 'exact', head: true })
        .eq('clinica_id', profile.clinica_id);

      const { data: aptData } = await supabase
        .from('agendamentos')
        .select('*, pacientes(nome)')
        .eq('clinica_id', profile.clinica_id)
        .eq('data', todayStr);

      setTodayAppointments(aptData || []);

      const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
      const last7Days = [...Array(7)].map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        const dateStr = d.toISOString().split('T')[0];
        const rev = transData?.filter(t => t.data === dateStr && t.tipo === 'Receita')
          .reduce((acc, c) => acc + Number(c.valor), 0) || 0;
        return { name: days[d.getDay()], revenue: rev };
      });
      setRevenueData(last7Days);

      setStats([
        { title: 'Receita Total', value: new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalRevenue), trend: '+12.4%', up: true, icon: TrendingUp },
        { title: 'Total Pacientes', value: String(patientCount || 0), trend: '+8.2%', up: true, icon: UserPlus },
        { title: 'Consultas Hoje', value: String(aptData?.length || 0), trend: '-2.1%', up: false, icon: CalendarCheck },
        { title: 'Satisfação', value: '98%', trend: '+0.5%', up: true, icon: Activity },
      ]);
    } catch (error) {
       console.error(error);
    } finally {
      setLoading(false);
    }
  }, [profile?.clinica_id]);

  React.useEffect(() => {
    if (!authLoading && profile?.clinica_id) {
      fetchDashboardData();
    }
  }, [authLoading, profile?.clinica_id, fetchDashboardData]);

  if (authLoading || (loading && stats.length === 0)) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-surface">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-black text-on-surface-variant uppercase tracking-[0.3em] text-[10px]">
            {authLoading ? "Autenticando..." : "Sincronizando Sistema..."}
          </p>
        </div>
      </div>
    );
  }

  if (!authLoading && !profile) {
    window.location.href = '/login';
    return null;
  }


  return (
    <div className="p-4 lg:p-10 space-y-8 bg-surface min-h-screen text-on-surface">
      {/* Header Greeting */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold text-primary tracking-[0.2em] uppercase mb-2">Sincronização Ativa</p>
          <h1 className="text-3xl md:text-5xl font-black text-on-surface tracking-tighter">
            Bom dia, {profile?.nome?.split(' ')[0] || 'Doutor'}
          </h1>
          <p className="text-on-surface-variant mt-1 font-medium">Aqui está o resumo da sua operação hoje.</p>
        </div>
        <button className="flex items-center gap-2 bg-card border border-border text-on-surface px-6 py-4 rounded-2xl font-bold hover:border-primary transition-all self-start md:self-auto group">
          <span>Relatórios</span>
          <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform text-primary" />
        </button>
      </section>

      {/* Stats Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat, i) => (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={stat.title}
            className="bento-card flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-8">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant">{stat.title}</p>
              <div className={cn(
                "w-1.5 h-1.5 rounded-full shadow-[0_0_8px_currentColor]",
                stat.up ? "text-emerald-500" : "text-rose-500"
              )} />
            </div>
            <div>
              <p className="text-3xl font-black text-on-surface tracking-tighter mb-2">{stat.value}</p>
              <div className="flex items-center gap-2">
                <span className={cn(
                  "text-xs font-bold",
                  stat.up ? "text-emerald-500" : "text-rose-500"
                )}>
                  {stat.trend}
                </span>
                <span className="text-xs font-medium text-on-surface-variant">vs ontem</span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Primary Links / Calls to Action */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <Link href="/agenda" className="bento-card group hover:bg-primary transition-all duration-500 p-6 flex flex-col justify-between min-h-[160px]">
          <div className="flex justify-between items-start">
            <div className="w-10 h-10 rounded-xl bg-primary/10 group-hover:bg-white/20 flex items-center justify-center text-primary group-hover:text-white transition-colors">
              <CalendarCheck size={20} />
            </div>
            <ArrowRight size={20} className="text-on-surface-variant group-hover:text-white transition-all group-hover:translate-x-1" />
          </div>
          <div>
            <h3 className="text-xl font-black text-on-surface group-hover:text-white tracking-tight">Agendar Consulta</h3>
            <p className="text-xs font-medium text-on-surface-variant group-hover:text-white/70 mt-1">Organize sua semana de trabalho.</p>
          </div>
        </Link>

        <Link href="/pacientes" className="bento-card group hover:bg-indigo-600 transition-all duration-500 p-6 flex flex-col justify-between min-h-[160px]">
          <div className="flex justify-between items-start">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 group-hover:bg-white/20 flex items-center justify-center text-indigo-500 group-hover:text-white transition-colors">
              <Users size={20} />
            </div>
            <ArrowRight size={20} className="text-on-surface-variant group-hover:text-white transition-all group-hover:translate-x-1" />
          </div>
          <div>
            <h3 className="text-xl font-black text-on-surface group-hover:text-white tracking-tight">Novo Paciente</h3>
            <p className="text-xs font-medium text-on-surface-variant group-hover:text-white/70 mt-1">Cadastre e gerencie prontuários.</p>
          </div>
        </Link>

        <Link href="/servicos" className="bento-card group hover:bg-emerald-600 transition-all duration-500 p-6 flex flex-col justify-between min-h-[160px]">
          <div className="flex justify-between items-start">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 group-hover:bg-white/20 flex items-center justify-center text-emerald-500 group-hover:text-white transition-colors">
              <Activity size={20} />
            </div>
            <ArrowRight size={20} className="text-on-surface-variant group-hover:text-white transition-all group-hover:translate-x-1" />
          </div>
          <div>
            <h3 className="text-xl font-black text-on-surface group-hover:text-white tracking-tight">Catálogo</h3>
            <p className="text-xs font-medium text-on-surface-variant group-hover:text-white/70 mt-1">Veja procedimentos e preços.</p>
          </div>
        </Link>

        <Link href="/financeiro" className="bento-card group hover:bg-amber-600 transition-all duration-500 p-6 flex flex-col justify-between min-h-[160px]">
          <div className="flex justify-between items-start">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 group-hover:bg-white/20 flex items-center justify-center text-amber-500 group-hover:text-white transition-colors">
              <TrendingUp size={20} />
            </div>
            <ArrowRight size={20} className="text-on-surface-variant group-hover:text-white transition-all group-hover:translate-x-1" />
          </div>
          <div>
            <h3 className="text-xl font-black text-on-surface group-hover:text-white tracking-tight">Financeiro</h3>
            <p className="text-xs font-medium text-on-surface-variant group-hover:text-white/70 mt-1">Relatórios de faturamento e lucro.</p>
          </div>
        </Link>
      </section>

      {/* Analytics & Appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Revenue Chart */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="lg:col-span-8 bento-hero p-8 lg:p-10"
        >
          <div className="flex items-start justify-between mb-12">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/70 mb-2">Fluxo de Caixa</p>
              <h3 className="text-3xl font-black text-white tracking-tighter">Performance de Pico</h3>
              <p className="text-white/60 mt-2 max-w-sm text-sm font-medium">Sua produtividade atingiu o ápice recentes. Faturamento dinâmico baseado em transações.</p>
            </div>
          </div>
          
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueData}>
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#818cf8', fontSize: 12, fontWeight: 700 }}
                  dy={10}
                />
                <Tooltip 
                  cursor={{ fill: 'rgba(99,102,241,0.1)' }}
                  contentStyle={{ 
                    backgroundColor: '#18181b', 
                    borderRadius: '20px', 
                    border: '1px solid #27272a',
                    boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.5)' 
                  }}
                />
                <Bar dataKey="revenue" radius={[6, 6, 0, 0]} barSize={40}>
                  {revenueData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.revenue > 0 ? '#818cf8' : 'rgba(99,102,241,0.2)'} 
                      className="transition-all hover:opacity-100 opacity-80"
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Today's Appointments */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-4 bento-card flex flex-col"
        >
          <div className="flex items-center justify-between mb-8">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant">Próximos Hoje</p>
            <Link href="/agenda" className="text-primary text-xs font-bold hover:underline">Ver Agenda</Link>
          </div>

          <div className="space-y-4 flex-1 overflow-y-auto max-h-[400px] pr-2 scrollbar-hide">
            {todayAppointments.length === 0 ? (
              <div className="p-8 text-center bg-surface rounded-2xl border border-dashed border-border">
                <p className="text-xs font-bold text-on-surface-variant">Nenhum agendamento para hoje.</p>
              </div>
            ) : (
              todayAppointments.map((apt) => (
                <div key={apt.id} className="flex gap-4 p-4 rounded-2xl bg-surface border border-border group hover:border-outline transition-all">
                  <div className="flex flex-col items-center justify-center w-12 border-r border-border pr-4 shrink-0">
                    <span className="text-xs font-black text-on-surface">{apt.horario?.substring(0, 5)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-1">
                      <p className="font-bold text-on-surface text-sm truncate">{apt.pacientes?.nome}</p>
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        apt.tipo_consulta === 'Consulta' ? "bg-emerald-500" : "bg-amber-500"
                      )} />
                    </div>
                    <p className="text-[11px] text-on-surface-variant font-medium truncate">{apt.tipo_consulta}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Quick Stats Mini */}
          <div className="mt-8 grid grid-cols-2 gap-3">
            <div className="bg-surface p-4 rounded-2xl border border-border">
              <p className="text-[9px] font-black uppercase tracking-widest text-on-surface-variant mb-1">Foco</p>
              <p className="text-lg font-black text-on-surface">84%</p>
            </div>
            <div className="bg-surface p-4 rounded-2xl border border-border">
              <p className="text-[9px] font-black uppercase tracking-widest text-on-surface-variant mb-1">Status</p>
              <p className="text-[11px] font-bold text-emerald-500">Operacional</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* System Footer Bar */}
      <section className="bento-card p-1 items-center justify-between flex flex-wrap lg:rounded-full px-8 py-4 gap-4">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-xs font-bold text-on-surface-variant">Cloud Backup v2</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck size={14} className="text-primary" />
            <span className="text-xs font-bold text-on-surface-variant">Criptografia Ponta-a-Ponta</span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-on-surface-variant">
          <Clock size={14} />
          <span className="text-xs font-bold">Última atualização: agora mesmo</span>
        </div>
      </section>
    </div>
  );
}
