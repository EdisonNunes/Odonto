'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  ArrowRight, 
  FileText, 
  Settings2, 
  Calculator,
  Lightbulb,
  ChevronRight,
  FileSpreadsheet,
  Download
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { exportToCSV, exportToPDF } from '@/lib/export-utils';

import { useAuth } from '@/hooks/use-auth';
import { supabase } from '@/lib/supabase';

export default function FinancePage() {
  const { profile, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [stats, setStats] = useState({ receita: 0, despesas: 0, lucro: 0, margem: 0 });

  const fetchFinanceData = React.useCallback(async () => {
    if (!profile?.clinica_id) return;
    setLoading(true);

    try {
      // Fetch transactions
      const { data: transData, error: transError } = await supabase
        .from('transacoes')
        .select('*')
        .eq('clinica_id', profile.clinica_id)
        .order('data', { ascending: true });

      if (transError) console.error('Error fetching transactions:', transError);
      else {
        setTransactions(transData || []);
        
        // Calculate stats
        const totalRec = transData?.reduce((acc, curr) => curr.tipo === 'Receita' ? acc + Number(curr.valor) : acc, 0) || 0;
        const totalDes = transData?.reduce((acc, curr) => curr.tipo === 'Despesa' ? acc + Number(curr.valor) : acc, 0) || 0;
        const profit = totalRec - totalDes;
        const margin = totalRec > 0 ? (profit / totalRec) * 100 : 0;
        
        setStats({ receita: totalRec, despesas: totalDes, lucro: profit, margem: margin });

        // Group by month for chart
        const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
        const grouped = (transData || []).reduce((acc: any, curr) => {
          const date = new Date(curr.data);
          const monthName = months[date.getMonth()];
          if (!acc[monthName]) acc[monthName] = { name: monthName, receita: 0, despesas: 0 };
          if (curr.tipo === 'Receita') acc[monthName].receita += Number(curr.valor);
          else acc[monthName].despesas += Number(curr.valor);
          return acc;
        }, {});
        
        const chartArr = months.map(m => grouped[m] || { name: m, receita: 0, despesas: 0 }).filter((_, i) => i <= new Date().getMonth());
        setChartData(chartArr);
      }

      // Fetch pending budgets
      setBudgets([
        { id: 1, title: 'Suprimentos Ortodônticos', value: 'R$ 12.400', date: 'há 2h', status: 'Revisão', icon: Calculator },
        { id: 2, title: 'Nova Esterilização', value: 'R$ 4.250', date: 'Ontem', status: 'Auditado', icon: Settings2 },
      ]);
    } finally {
      setLoading(false);
    }
  }, [profile?.clinica_id]);

  React.useEffect(() => {
    if (!authLoading && profile?.clinica_id) {
      fetchFinanceData();
    }
  }, [authLoading, profile?.clinica_id, fetchFinanceData]);

  const handleExportFinance = () => {
    const exportData = [
      ...chartData.map(d => ({ tipo: 'Fluxo Mensal', ...d })),
      ...transactions.map(t => ({ tipo: 'Transação Direta', ...t }))
    ];
    exportToCSV(exportData, 'financeiro_clinica_odonto');
  };


  if (authLoading || (loading && transactions.length === 0)) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-surface">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-black text-on-surface-variant uppercase tracking-[0.3em] text-[10px]">
            {authLoading ? "Autenticando..." : "Auditando Contas..."}
          </p>
        </div>
      </div>
    );
  }

  if (!authLoading && !profile) {
    if (typeof window !== 'undefined') window.location.href = '/login';
    return null;
  }

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  return (
    <div className="p-4 lg:p-10 space-y-10 bg-surface min-h-screen text-on-surface">
      {/* Header & Quick Actions */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-[11px] font-black text-primary tracking-[0.2em] uppercase mb-2">Relatórios Trimestrais</p>
          <h1 className="text-3xl md:text-5xl font-black text-on-surface tracking-tighter">Gestão Financeira</h1>
        </div>

        <div className="flex flex-wrap gap-3">
          <button 
            onClick={handleExportFinance}
            title="Exportar Financeiro CSV"
            className="bg-card text-on-surface border border-border px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-3 hover:bg-surface transition-all active:scale-95 shadow-sm"
          >
            <FileSpreadsheet size={18} className="text-primary" />
            <span>Relatórios</span>
          </button>
          <button className="bg-primary text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-3 shadow-lg shadow-primary/20 hover:opacity-90 active:scale-95 transition-all">
            <Plus size={18} />
            <span>Orçamento</span>
          </button>
        </div>
      </section>

      {/* Main Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Revenue Chart */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:col-span-8 bg-card p-10 rounded-[32px] shadow-sm border border-border overflow-hidden relative"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-12">
            <div>
              <p className="text-[10px] font-black text-on-surface-variant uppercase tracking-[0.2em] mb-2">Fluxo de Caixa</p>
              <h3 className="text-2xl font-black text-on-surface tracking-tighter">Receita vs Saídas</h3>
            </div>
            <div className="flex gap-8 bg-surface p-2 rounded-2xl border border-border">
              <div className="flex items-center gap-3 px-3 border-r border-border">
                <div className="w-2 h-2 rounded-full bg-primary" />
                <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest">Ganhos</span>
              </div>
              <div className="flex items-center gap-3 px-3">
                <div className="w-2 h-2 rounded-full bg-slate-400" />
                <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest">Custos</span>
              </div>
            </div>
          </div>

          <div className="h-80 w-full -ml-8">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ left: 0, right: 20, top: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRec" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="8 8" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }}
                  dy={10}
                />
                <YAxis hide />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#ffffff', 
                    borderRadius: '16px', 
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    padding: '12px'
                  }}
                  itemStyle={{ fontWeight: 700, fontSize: '12px', color: '#0f172a' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="receita" 
                  stroke="#2563eb" 
                  strokeWidth={4}
                  fillOpacity={1} 
                  fill="url(#colorRec)" 
                />
                <Area 
                  type="monotone" 
                  dataKey="despesas" 
                  stroke="#94a3b8" 
                  strokeWidth={2}
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-10 pt-10 border-t border-border mt-6">
            <div className="group cursor-pointer">
              <p className="text-[10px] font-black text-on-surface-variant uppercase tracking-[0.2em] mb-2 group-hover:text-primary transition-colors">Receita Acumulada</p>
              <div className="flex items-baseline gap-3">
                <p className="text-4xl font-black text-on-surface tracking-tighter">{formatCurrency(stats.receita)}</p>
                <span className="text-emerald-500 text-xs font-black">+12%</span>
              </div>
            </div>
            <div className="group cursor-pointer">
              <p className="text-[10px] font-black text-on-surface-variant uppercase tracking-[0.2em] mb-2 group-hover:text-indigo-400 transition-colors">Gastos Operacionais</p>
              <div className="flex items-baseline gap-3">
                <p className="text-4xl font-black text-on-surface tracking-tighter">{formatCurrency(stats.despesas)}</p>
                <span className="text-on-surface-variant text-[10px] font-bold uppercase tracking-widest italic opacity-40">Saudável</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Profit Highlight */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="md:col-span-4 bento-hero p-10 rounded-[32px] text-white flex flex-col justify-between relative overflow-hidden group shadow-lg shadow-blue-500/10"
        >
          <div className="absolute -right-20 -top-20 w-80 h-80 bg-white/20 rounded-full blur-[100px] group-hover:scale-125 transition-transform duration-1000" />
          
          <div className="relative z-10">
            <p className="text-[10px] font-black text-white/70 uppercase tracking-[0.2em] mb-6">Eficiência de Lucro</p>
            <h3 className="text-5xl font-black italic tracking-tighter mb-4">{formatCurrency(stats.lucro)}</h3>
            <p className="text-sm font-black text-white/90 bg-black/10 px-4 py-2 rounded-full inline-block border border-white/20 backdrop-blur-md italic tracking-tight">
              {stats.margem.toFixed(1)}% de Margem Bruta
            </p>
          </div>

          <div className="relative z-10 bg-white/10 backdrop-blur-3xl p-8 rounded-[24px] border border-white/20">
            <div className="flex justify-between items-center mb-4">
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/80">Meta Q2</span>
              <span className="text-xl font-black italic tracking-tighter text-white">84%</span>
            </div>
            <div className="w-full bg-white/20 h-3 rounded-full overflow-hidden">
              <div className="bg-white h-full w-[84%] rounded-full shadow-[0_0_20px_rgba(255,255,255,0.8)] transition-all duration-1000" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Secondary Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Pending Budgets */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex justify-between items-center px-4">
            <h3 className="text-2xl font-black text-on-surface tracking-tighter">Aguardando Aprovação</h3>
            <button className="text-primary font-black text-[10px] uppercase tracking-widest hover:underline">Auditar Todos</button>
          </div>

          <div className="space-y-4">
            {budgets.map((budget) => (
              <motion.div 
                whileHover={{ x: 8 }}
                key={budget.id} 
                className="bg-card p-6 rounded-[32px] border border-border shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6 hover:border-primary/30 transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-6 w-full sm:w-auto">
                  <div className="w-16 h-16 rounded-[24px] bg-surface border border-border flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all shadow-inner">
                    <budget.icon size={28} />
                  </div>
                  <div>
                    <h4 className="font-black text-lg text-on-surface leading-tight transition-colors group-hover:text-primary">{budget.title}</h4>
                    <p className="text-[9px] font-black text-on-surface-variant mt-2 uppercase tracking-[0.2em] leading-none px-3 py-1 bg-surface rounded-lg border border-border inline-block">Status: {budget.status}</p>
                  </div>
                </div>
                <div className="flex items-center gap-10 w-full sm:w-auto justify-between sm:justify-end">
                  <div className="text-right">
                    <p className="text-2xl font-black text-on-surface tracking-tighter">{budget.value}</p>
                    <p className="text-[10px] font-black text-primary uppercase tracking-widest mt-1 italic">{budget.date}</p>
                  </div>
                  <div className="p-4 bg-surface rounded-2xl text-on-surface-variant group-hover:text-primary transition-colors border border-border">
                    <ChevronRight size={20} />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Financial Insights */}
        <div className="lg:col-span-4 space-y-6">
          <h3 className="text-2xl font-black text-on-surface tracking-tighter px-4">Analytics Avançado</h3>
          <div className="bg-card p-10 rounded-[40px] border border-border space-y-10">
            <div className="space-y-4">
              <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-[0.3em] text-on-surface-variant">
                <span>Eficiência de Custos</span>
                <span className="text-emerald-500">Peak</span>
              </div>
              <div className="w-full bg-surface h-2 rounded-full overflow-hidden border border-border">
                <div className="bg-primary h-full w-[45%] rounded-full shadow-[0_0_10px_rgba(59,130,246,0.3)]" />
              </div>
            </div>

            <div className="space-y-4 pt-6 border-t border-border">
              <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-[0.3em] text-on-surface-variant">
                <span>Endividamento</span>
                <span className="text-emerald-500">Low</span>
              </div>
              <div className="w-full bg-surface h-2 rounded-full overflow-hidden border border-border">
                <div className="bg-emerald-500 h-full w-[20%] rounded-full" />
              </div>
            </div>

            <div className="pt-8 border-t border-border">
              <div className="flex items-start gap-4 p-5 bg-surface rounded-[24px] border border-border">
                <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Lightbulb size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-on-surface uppercase tracking-widest mb-1 italic">Strategist Insight:</p>
                  <p className="text-xs text-on-surface-variant font-medium leading-relaxed">Sua receita de implantes subiu 22%. Recomendamos alocar R$ 15k para marketing focado em estética no Q3.</p>
                </div>
              </div>
            </div>
          </div>

          <Link href="/servicos" className="bento-card group hover:bg-slate-900 transition-all duration-500 p-8 flex items-center justify-between">
            <div className="space-y-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant group-hover:text-primary transition-colors">Tabelas de Preços</p>
              <h4 className="text-xl font-black group-hover:text-white transition-colors">Ver Serviços</h4>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-surface border border-border flex items-center justify-center text-on-surface-variant group-hover:text-primary transition-all">
              <FileText size={22} />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
