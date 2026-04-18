'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Search, 
  Stethoscope, 
  Smile, 
  Sparkles, 
  Clock, 
  ChevronRight,
  Filter,
  ArrowRight,
  Plus,
  Edit2,
  Trash2,
  AlertTriangle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import Dialog from '@/components/Dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

import { useAuth } from '@/hooks/use-auth';
import { supabase } from '@/lib/supabase';

const serviceSchema = z.object({
  nome: z.string().min(3, 'Nome do serviço deve ter pelo menos 3 caracteres'),
  categoria: z.string().min(1, 'Selecione uma categoria'),
  descricao: z.string().min(10, 'Descrição detalhada é necessária'),
  preco: z.string().min(1, 'Preço é obrigatório'),
  duracao: z.string().min(1, 'Duração estimada é obrigatória'),
  tag: z.string().min(1, 'Tag obrigatória'),
});

type ServiceFormValues = z.infer<typeof serviceSchema>;

const categories = [
  { id: 'geral', name: 'Clínica Geral', icon: Stethoscope },
  { id: 'orto', name: 'Ortodontia', icon: Smile },
  { id: 'estetica', name: 'Estética', icon: Sparkles },
];

export default function ServicesPage() {
  const { profile, loading: authLoading } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeModal, setActiveModal] = useState<'create' | 'edit' | 'delete' | null>(null);
  const [selectedService, setSelectedService] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const form = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceSchema),
  });

  const fetchServices = React.useCallback(async () => {
    if (!profile?.clinica_id) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('servicos')
        .select('*')
        .eq('clinica_id', profile.clinica_id)
        .order('nome');

      if (error) console.error('Error fetching services:', error);
      else setServices(data || []);
    } finally {
      setLoading(false);
    }
  }, [profile?.clinica_id]);

  React.useEffect(() => {
    if (!authLoading && profile?.clinica_id) {
      fetchServices();
    }
  }, [authLoading, profile?.clinica_id, fetchServices]);

  const onSubmit = async (data: ServiceFormValues) => {
    if (!profile?.clinica_id) return;

    // Convert price string to numeric if needed, or keep as string if DB allows
    // In schema.sql, preco is numeric(15,2)
    const priceNumeric = parseFloat(data.preco.replace('R$ ', '').replace('.', '').replace(',', '.'));

    const serviceData = {
      ...data,
      clinica_id: profile.clinica_id,
      preco: priceNumeric,
    };

    if (activeModal === 'edit' && selectedService?.id) {
      const { error } = await supabase
        .from('servicos')
        .update(serviceData)
        .eq('id', selectedService.id);
      if (error) alert('Erro ao atualizar: ' + error.message);
    } else {
      const { error } = await supabase
        .from('servicos')
        .insert([serviceData]);
      if (error) alert('Erro ao criar: ' + error.message);
    }

    fetchServices();
    setActiveModal(null);
  };

  const handleDelete = async () => {
    if (!selectedService?.id) return;
    const { error } = await supabase
      .from('servicos')
      .delete()
      .eq('id', selectedService.id);

    if (error) alert('Erro ao excluir: ' + error.message);
    else fetchServices();
    
    setActiveModal(null);
  };

  const filteredServices = services.filter(service => {
    const matchesCategory = selectedCategory === 'all' || service.categoria === selectedCategory;
    const matchesSearch = service.nome.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (service.descricao && service.descricao.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });


  if (authLoading || (loading && services.length === 0)) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-surface">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-black text-on-surface-variant uppercase tracking-[0.3em] text-[10px]">
             {authLoading ? "Autenticando..." : "Puxando Catálogo..."}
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
    <div className="p-4 lg:p-10 space-y-10 bg-surface min-h-screen text-on-surface">
      {/* Header */}
      <section>
        <p className="text-[11px] font-black text-primary tracking-[0.3em] uppercase mb-2">Procedimentos & Tabelas</p>
        <h1 className="text-3xl lg:text-5xl font-black text-on-surface tracking-tighter">Catálogo de Serviços</h1>
      </section>

      {/* Control Bar */}
      <div className="flex flex-col lg:flex-row gap-6 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-2xl group">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-primary transition-colors" size={20} />
          <input 
            type="text" 
            placeholder="O que você está procurando?" 
            className="w-full pl-14 pr-6 py-5 bg-card border border-border rounded-2xl focus:ring-2 focus:ring-primary/20 transition-all font-bold text-on-surface placeholder:text-on-surface-variant/40 outline-none"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <div className="flex gap-2 p-2 bg-card rounded-full border border-border overflow-x-auto whitespace-nowrap scrollbar-hide">
          <button 
            onClick={() => setSelectedCategory('all')}
            className={cn(
              "px-8 py-3 rounded-full text-xs font-black uppercase tracking-widest transition-all",
              selectedCategory === 'all' ? "bento-gradient text-white shadow-lg" : "text-on-surface-variant hover:text-on-surface"
            )}
          >
            Todos
          </button>
          {categories.map((cat) => (
            <button 
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={cn(
                "px-8 py-3 rounded-full text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2",
                selectedCategory === cat.id ? "bento-gradient text-white shadow-lg" : "text-on-surface-variant hover:text-on-surface"
              )}
            >
              <cat.icon size={16} />
              <span>{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Modals */}
      <Dialog 
        isOpen={activeModal === 'create' || activeModal === 'edit'} 
        onClose={() => setActiveModal(null)}
        title={activeModal === 'create' ? 'Configurar Novo Procedimento' : 'Editar Procedimento'}
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Nome do Procedimento</label>
              <input {...form.register('nome')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" placeholder="Ex: Canal em Molar" />
              {form.formState.errors.nome && <p className="text-[10px] text-rose-500 font-bold ml-1">{form.formState.errors.nome.message}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Categoria</label>
              <select {...form.register('categoria')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none appearance-none">
                <option value="">Selecione...</option>
                <option value="geral">Clínica Geral</option>
                <option value="orto">Ortodontia</option>
                <option value="estetica">Estética</option>
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Descrição</label>
            <textarea {...form.register('descricao')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none min-h-[100px] resize-none" placeholder="O que este procedimento envolve?" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Valor</label>
              <input {...form.register('preco')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" placeholder="R$ 380" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Duração</label>
              <input {...form.register('duracao')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" placeholder="60 min" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-1">Tag</label>
              <input {...form.register('tag')} className="w-full px-4 py-3 bg-slate-50 border border-border rounded-xl font-bold text-on-surface focus:ring-2 focus:ring-primary/20 outline-none" placeholder="Clínico" />
            </div>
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
        title="Excluir Procedimento"
      >
        <div className="space-y-6">
          <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex gap-4 text-rose-700">
            <AlertTriangle className="shrink-0" />
            <p className="text-sm font-medium leading-relaxed">
              Você está prestes a remover <strong>{selectedService?.nome}</strong> do catálogo oficial. Esta ação afetará relatórios futuros.
            </p>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setActiveModal(null)} className="px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-widest text-on-surface-variant hover:bg-slate-100 transition-colors">Cancelar</button>
            <button onClick={handleDelete} className="bg-rose-600 text-white px-8 py-3 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-rose-600/20 hover:bg-rose-700 transition-all">Excluir</button>
          </div>
        </div>
      </Dialog>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
        {filteredServices.map((service, i) => (
          <motion.div
            key={service.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className={cn(
              "p-8 rounded-2xl border transition-all group flex flex-col justify-between relative overflow-hidden",
              service.featured 
                ? "bento-hero text-white" 
                : "bg-card text-on-surface border-border hover:border-primary/30"
            )}
          >
            {service.featured && <div className="absolute -right-10 -top-10 w-32 h-32 bg-primary/20 rounded-full blur-3xl" />}
            
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-6">
                <span className={cn(
                  "px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-[0.2em]",
                  service.featured ? "bg-white/10 text-white border border-white/20" : "bg-primary/5 text-primary border border-primary/10"
                )}>
                  {service.tag}
                </span>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => {
                      setSelectedService(service);
                      form.reset({
                        nome: service.nome,
                        categoria: service.categoria,
                        descricao: service.descricao,
                        preco: String(service.preco),
                        duracao: service.duracao,
                        tag: service.tag,
                      });
                      setActiveModal('edit');
                    }}
                    className={cn(
                      "p-2.5 rounded-xl transition-all border",
                      service.featured 
                        ? "bg-white/10 border-white/20 text-white hover:bg-white/20" 
                        : "bg-surface border-border text-on-surface-variant hover:text-primary hover:border-primary/30"
                    )}
                  >
                    <Edit2 size={16} />
                  </button>
                  <button 
                    onClick={() => {
                      setSelectedService(service);
                      setActiveModal('delete');
                    }}
                    className={cn(
                      "p-2.5 rounded-xl transition-all border",
                      service.featured 
                        ? "bg-white/10 border-white/20 text-white hover:bg-rose-500/30" 
                        : "bg-surface border-border text-on-surface-variant hover:text-rose-500 hover:border-rose-500/30"
                    )}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              
              <h3 className="text-2xl font-black tracking-tighter mb-4 group-hover:text-primary transition-colors leading-none">{service.nome}</h3>
              <p className={cn(
                "text-sm font-medium leading-relaxed mb-10",
                service.featured ? "text-indigo-200/70" : "text-on-surface-variant"
              )}>
                {service.descricao}
              </p>
            </div>

            <div className={cn(
              "pt-8 border-t flex items-center justify-between relative z-10",
              service.featured ? "border-white/10" : "border-border"
            )}>
              <div className="flex items-center gap-3 text-on-surface-variant font-bold text-xs uppercase tracking-widest">
                <Clock size={16} className="text-primary" />
                <span>{service.duracao}</span>
              </div>
              <div className="flex flex-col items-end">
                <span className={cn(
                  "text-[9px] uppercase font-black tracking-[0.2em] mb-1",
                  service.featured ? "text-indigo-300" : "text-on-surface-variant"
                )}>Estimativa</span>
                <span className={cn(
                  "text-2xl font-black italic tracking-tighter",
                  service.featured ? "text-white" : "text-on-surface"
                )}>
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(service.preco)}
                </span>
              </div>
            </div>
          </motion.div>
        ))}
        
        {/* Add New Service Card Placeholder */}
        <button 
          onClick={() => {
            form.reset({ nome: '', categoria: '', descricao: '', preco: '', duracao: '', tag: '' });
            setActiveModal('create');
          }}
          className="p-10 rounded-2xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-6 text-on-surface-variant hover:border-primary hover:text-primary hover:bg-primary/5 transition-all group"
        >
          <div className="w-20 h-20 rounded-2xl bg-card border border-border flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all shadow-xl">
            <Plus size={32} />
          </div>
          <div className="text-center">
            <p className="font-black text-xl tracking-tighter text-on-surface">Configurar Procedimento</p>
            <p className="text-sm font-medium text-on-surface-variant mt-2 max-w-[200px] mx-auto">Adicione novas tabelas de valores e tempos operacionais.</p>
          </div>
        </button>

        {/* New CTA: Go to Finance */}
        <Link href="/financeiro" className="bento-hero p-10 rounded-2xl flex flex-col justify-between group overflow-hidden relative">
          <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/5 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-1000" />
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-indigo-300 mb-3">Retorno de Investimento</p>
              <h3 className="text-3xl font-black text-white tracking-tighter leading-none">Análise Financeira</h3>
            </div>
            <div className="flex items-center justify-between mt-auto">
              <p className="text-xs font-medium text-indigo-100/60 max-w-[150px]">Monitore a lucratividade por serviço.</p>
              <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-white border border-white/20">
                <ArrowRight size={20} />
              </div>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
