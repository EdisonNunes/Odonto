'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  BadgeDollarSign, 
  ShoppingBag,
  ShoppingCart,
  Bell,
  Settings,
  Plus,
  Home,
  Wrench,
  ChevronDown
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '@/hooks/use-auth';
import ZoomableImage from './ZoomableImage';

const navItems = [
  { name: 'Painel', icon: LayoutDashboard, href: '/' },
  { name: 'Agenda', icon: Calendar, href: '/agenda' },
  { name: 'Pacientes', icon: Users, href: '/pacientes' },
  { name: 'Catálogo', icon: ShoppingBag, href: '/servicos' },
  { name: 'Financeiro', icon: BadgeDollarSign, href: '/financeiro' },
];

const manutencaoSubItems = [
  { name: 'Compras', icon: ShoppingCart, href: '/manutencao/compras', adminOnly: false },
  { name: 'Usuários', icon: Users, href: '/manutencao/usuarios', adminOnly: true },
];

export function Navbar() {
  const pathname = usePathname();
  const { profile, signOut } = useAuth();
  const [manutencaoOpen, setManutencaoOpen] = useState(pathname.startsWith('/manutencao'));

  const isAdmin = profile?.role === 'Administrador';
  const isManutencaoActive = pathname.startsWith('/manutencao');

  if (pathname === '/login') return null;

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-surface border-r border-border hidden lg:flex flex-col z-50">
        <Link href="/" className="px-6 py-8 flex flex-col items-center gap-4 hover:opacity-80 transition-opacity text-center">
          {profile?.clinica_logo ? (
            <img src={profile.clinica_logo} alt="Logo" className="w-20 h-20 rounded-2xl object-cover shadow-sm" />
          ) : (
            <div className="w-20 h-20 rounded-2xl bento-gradient shadow-sm" />
          )}
          <span className="font-heading font-black text-xl text-on-surface tracking-tight leading-tight break-words w-full">
            {profile?.clinica_nome || 'Clínica'}
          </span>
        </Link>

        <nav className="flex-1 px-4 py-6 space-y-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-4 px-6 py-4 rounded-2xl transition-all font-semibold text-sm",
                  isActive 
                    ? "bg-primary/5 text-primary border border-primary/10" 
                    : "text-slate-500 hover:text-primary hover:bg-slate-50"
                )}
              >
                <item.icon size={18} />
                <span>{item.name}</span>
              </Link>
            );
          })}

          {/* Manutenção com submenu */}
          <div>
            <button
              onClick={() => setManutencaoOpen(!manutencaoOpen)}
              className={cn(
                "w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all font-semibold text-sm",
                isManutencaoActive
                  ? "bg-primary/5 text-primary border border-primary/10"
                  : "text-slate-500 hover:text-primary hover:bg-slate-50"
              )}
            >
              <Wrench size={18} />
              <span className="flex-1 text-left">Manutenção</span>
              <motion.span
                animate={{ rotate: manutencaoOpen ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronDown size={14} />
              </motion.span>
            </button>

            <AnimatePresence>
              {manutencaoOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="ml-4 mt-1 space-y-1 border-l-2 border-primary/10 pl-4">
                    {manutencaoSubItems
                      .filter((sub) => !sub.adminOnly || isAdmin)
                      .map((sub) => {
                        const isSubActive = pathname === sub.href;
                        return (
                          <Link
                            key={sub.href}
                            href={sub.href}
                            className={cn(
                              "flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm",
                              isSubActive
                                ? "bg-primary/5 text-primary border border-primary/10"
                                : "text-slate-500 hover:text-primary hover:bg-slate-50"
                            )}
                          >
                            <sub.icon size={16} />
                            <span>{sub.name}</span>
                          </Link>
                        );
                      })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>

        <div className="p-4 mt-auto space-y-4">
          <button 
            onClick={() => signOut()}
            className="w-full flex items-center gap-4 px-6 py-4 rounded-2xl text-rose-500 font-bold text-sm hover:bg-rose-50 transition-all border border-transparent hover:border-rose-100"
          >
            <span>Sair do Sistema</span>
          </button>
          <div className="flex items-center gap-3 bg-slate-50 p-2 pr-4 rounded-full border border-border">
            <div className="w-8 h-8 rounded-full bg-slate-200 overflow-hidden relative border border-border shrink-0">
              <ZoomableImage 
                src="https://picsum.photos/seed/doctor/200" 
                alt={profile?.apelido || 'User'} 
                fill
                className="object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="overflow-hidden">
              <p className="text-[10px] font-black text-on-surface leading-none truncate">{profile?.apelido || 'Usuário'}</p>
              <p className="text-[9px] font-bold text-on-surface-variant leading-none mt-1 uppercase tracking-widest">{profile?.role || 'Clinico'}</p>
            </div>
          </div>
        </div>
      </aside>


      {/* Top Header for Mobile & Desktop (notifications/etc) */}
      <header className="lg:pl-64 h-20 bg-surface/80 backdrop-blur-md sticky top-0 border-b border-border z-40 flex items-center justify-between px-8">
        <Link href="/" className="lg:hidden flex items-center gap-2 hover:opacity-80 transition-opacity">
          {profile?.clinica_logo ? (
            <img src={profile.clinica_logo} alt="Logo" className="w-8 h-8 rounded-lg object-cover" />
          ) : (
            <div className="w-8 h-8 rounded-lg bento-gradient" />
          )}
          <span className="font-heading font-black text-lg text-on-surface tracking-tighter">{profile?.clinica_nome || 'Clínica'}</span>
        </Link>
        
        <div className="hidden lg:flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-card border border-border text-on-surface-variant hover:text-on-surface transition-colors">
            <Home size={14} className="text-primary" />
            <span className="text-xs font-black uppercase tracking-widest">Início</span>
          </Link>
          <div className="w-1 h-1 rounded-full bg-border" />
          <div className="text-on-surface-variant font-medium text-sm">
            {pathname === '/' ? 'Painel de Controle' : pathname.split('/')[1].charAt(0).toUpperCase() + pathname.split('/')[1].slice(1)}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button className="p-2 rounded-xl bg-card border border-border text-on-surface-variant hover:text-on-surface transition-colors relative">
            <Bell size={18} />
            <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-primary" />
          </button>
          <button className="p-2 rounded-xl bg-card border border-border text-on-surface-variant hover:text-on-surface transition-colors">
            <Settings size={18} />
          </button>
        </div>
      </header>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-md h-16 bg-card/90 backdrop-blur-xl border border-border lg:hidden z-50 px-6 rounded-full flex items-center justify-between shadow-2xl">
        {navItems.slice(0, 4).map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-1 transition-all",
                isActive ? "text-primary" : "text-on-surface-variant"
              )}
            >
              <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} />
            </Link>
          );
        })}
      </nav>
    </>
  );
}
