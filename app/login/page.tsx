'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Plus, 
  Mail, 
  Lock, 
  Eye, 
  ShieldCheck, 
  LockKeyhole,
  ArrowRight
} from 'lucide-react';
import Link from 'next/link';
import ZoomableImage from '@/components/ZoomableImage';
import { cn } from '@/lib/utils';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { supabase } from '@/lib/supabase';


const loginSchema = z.object({
  email: z.string().email('Insira um e-mail válido').min(1, 'O e-mail é obrigatório'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const [clinicaNome, setClinicaNome] = useState('Clínica');

  useEffect(() => {
    supabase.from('clinicas').select('nome').limit(1).single()
      .then(({ data }) => { if (data?.nome) setClinicaNome(data.nome); });
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });

      if (error) {
        alert('Erro ao entrar: ' + error.message);
        return;
      }

      window.location.href = '/';
    } catch (error) {
      console.error('Login error:', error);
      alert('Erro inesperado ao tentar entrar.');
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4 lg:p-10 selection:bg-primary selection:text-white">
      <motion.main 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-3xl bg-card border border-border shadow-2xl"
      >
        {/* Left Side: Brand / Hero */}
        <aside className="hidden lg:flex lg:col-span-7 bento-hero relative p-20 flex-col justify-between overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full opacity-20 pointer-events-none">
            <div className="absolute top-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-white blur-[120px]" />
            <div className="absolute bottom-[-20%] left-[-20%] w-[500px] h-[500px] rounded-full bg-blue-400/30 blur-[100px]" />
          </div>

          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-20">
              <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-xl flex items-center justify-center border border-white/20 shadow-xl">
                <Plus size={32} className="text-white" />
              </div>
              <span className="font-heading font-black text-3xl text-white tracking-tighter">{clinicaNome}</span>
            </div>

            <h1 className="text-6xl lg:text-7xl font-black text-white leading-[0.95] tracking-[-0.05em] mb-10">
              Gerencie com <span className="italic text-blue-100">Precisão</span> Profissional.
            </h1>
            <p className="text-blue-50/70 text-xl max-w-sm font-medium leading-relaxed tracking-tight">
              A plataforma definitiva para clínicas odontológicas de alto padrão. Prontuários, agenda e financeiro em um só lugar.
            </p>
          </div>

          <div className="relative z-10 mt-auto">
            <div className="p-8 rounded-2xl bg-white/10 backdrop-blur-2xl border border-white/10 flex items-center gap-6 group cursor-default">
              <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-white/20 shadow-2xl transition-transform duration-500 group-hover:scale-110 relative">
                <ZoomableImage 
                  src="https://picsum.photos/seed/doc/100" 
                  alt="Testimony" 
                  fill
                  className="object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div>
                <p className="text-white font-black text-base leading-tight italic tracking-tight mb-1">&quot;Incomparável em usabilidade e performance.&quot;</p>
                <p className="text-blue-200 text-[10px] font-black uppercase tracking-[0.2em]">Dr. Julian S. • Diretor Clínico</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Side: Login Form */}
        <section className="lg:col-span-5 p-10 md:p-16 lg:p-20 flex flex-col justify-center bg-white border-l border-border/50">
          <div className="w-full max-w-sm mx-auto space-y-12">
            <div className="lg:hidden flex items-center gap-3 mb-12">
              <Plus size={28} className="text-primary" />
              <span className="font-heading font-black text-2xl text-on-surface tracking-tighter">{clinicaNome}</span>
            </div>

            <header>
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-primary mb-3">Portal Administrativo</p>
              <h2 className="text-4xl font-black text-on-surface tracking-tighter mb-4 leading-none">Bem-vindo</h2>
              <p className="text-on-surface-variant font-medium text-sm">Autentique-se para gerenciar sua unidade.</p>
            </header>

            <form className="space-y-8" onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-[0.3em] text-on-surface-variant/60 ml-1">ID de Acesso</label>
                <div className="relative group" suppressHydrationWarning>
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                    <Mail size={18} className={cn("text-on-surface-variant/40 group-focus-within:text-primary transition-colors", errors.email && "text-rose-500")} />
                  </div>
                  <input 
                    type="email" 
                    placeholder="email@clinica.com.br"
                    {...register('email')}
                    suppressHydrationWarning
                    className={cn(
                      "w-full pl-14 pr-6 py-5 bg-slate-50 rounded-2xl border border-border font-bold text-on-surface focus:ring-2 focus:ring-primary/20 transition-all outline-none placeholder:text-on-surface-variant/20",
                      errors.email && "border-rose-500 focus:ring-rose-500/10"
                    )}
                  />
                </div>
                {errors.email && <p className="text-[10px] font-bold text-rose-500 ml-4 uppercase tracking-widest">{errors.email.message}</p>}
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center px-1">
                  <label className="text-[10px] font-black uppercase tracking-[0.3em] text-on-surface-variant/60">Senha Master</label>
                  <button type="button" className="text-[10px] font-black uppercase tracking-widest text-primary hover:text-blue-500 transition-colors">Perdeu?</button>
                </div>
                <div className="relative group" suppressHydrationWarning>
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                    <Lock size={18} className={cn("text-on-surface-variant/40 group-focus-within:text-primary transition-colors", errors.password && "text-rose-500")} />
                  </div>
                  <input 
                    type="password" 
                    placeholder="••••••••••••"
                    {...register('password')}
                    suppressHydrationWarning
                    className={cn(
                      "w-full pl-14 pr-14 py-5 bg-slate-50 rounded-2xl border border-border font-bold text-on-surface focus:ring-2 focus:ring-primary/20 transition-all outline-none placeholder:text-on-surface-variant/20",
                      errors.password && "border-rose-500 focus:ring-rose-500/10"
                    )}
                  />
                  <button 
                    type="button" 
                    suppressHydrationWarning
                    className="absolute inset-y-0 right-0 pr-5 flex items-center text-on-surface-variant/40 hover:text-on-surface transition-colors"
                  >
                    <Eye size={18} />
                  </button>
                </div>
                {errors.password && <p className="text-[10px] font-bold text-rose-500 ml-4 uppercase tracking-widest">{errors.password.message}</p>}
              </div>

              <div className="flex items-center gap-4 py-2">
                <input 
                  type="checkbox" 
                  id="remember"
                  suppressHydrationWarning
                  className="w-6 h-6 rounded-lg border border-border bg-slate-50 text-primary focus:ring-primary/20 cursor-pointer appearance-none checked:bg-primary checked:border-primary transition-all relative after:content-[''] after:absolute after:hidden checked:after:block after:left-2 after:top-1 after:w-1.5 after:h-3 after:border-white after:border-r-2 after:border-b-2 after:rotate-45"
                />
                <label htmlFor="remember" className="text-xs font-black text-on-surface-variant/80 cursor-pointer select-none uppercase tracking-widest">Manter sessão ativa</label>
              </div>

              <button 
                type="submit"
                disabled={isSubmitting}
                className={cn(
                  "w-full bg-primary text-white py-5 rounded-2xl font-black text-base shadow-xl shadow-primary/20 hover:bg-blue-600 active:scale-95 transition-all flex items-center justify-center gap-3 group",
                  isSubmitting && "opacity-70 cursor-not-allowed scale-100"
                )}
              >
                <span>{isSubmitting ? 'Autenticando...' : 'Entrar no Sistema'}</span>
                {!isSubmitting && <ArrowRight size={20} className="group-hover:translate-x-1.5 transition-transform" />}
              </button>
            </form>

            <footer className="pt-12 border-t border-border flex flex-col gap-8 text-center">
              <div className="flex items-center justify-center gap-8 opacity-20 group">
                <div className="flex items-center gap-2 group-hover:text-primary transition-colors">
                  <ShieldCheck size={16} />
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] leading-none">Security Protocol</span>
                </div>
                <div className="w-1 h-1 rounded-full bg-on-surface-variant" />
                <div className="flex items-center gap-2 group-hover:text-primary transition-colors">
                  <LockKeyhole size={16} />
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] leading-none">SSL Encrypted</span>
                </div>
              </div>

              <p className="text-on-surface-variant text-xs font-bold uppercase tracking-widest">
                Dúvidas?{' '}
                <button className="text-primary font-black hover:text-indigo-400 decoration-primary decoration-2 underline-offset-4 hover:underline">Support</button>
              </p>
            </footer>
          </div>
        </section>
      </motion.main>
      
      <div className="fixed bottom-8 text-[10px] font-black text-on-surface-variant/20 uppercase tracking-[0.5em] pointer-events-none">
        System 4.0 // Build 2026.4
      </div>
    </div>
  );
}
