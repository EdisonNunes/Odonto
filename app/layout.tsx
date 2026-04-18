import type { Metadata } from 'next';
import { Inter, Manrope } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { AuthProvider } from '@/hooks/use-auth';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-heading',
});

export const metadata: Metadata = {
  title: 'Clinical Curator | Gestão Clínica de Alta Performance',
  description: 'Sistema premium de gestão clínica para profissionais de saúde.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${manrope.variable}`}>
      <body className="antialiased bg-[#f7f9ff]" suppressHydrationWarning>
        <AuthProvider>
          <Navbar />
          <main className="lg:pl-64 min-h-screen pb-20 lg:pb-0">
            {children}
          </main>
        </AuthProvider>
      </body>
    </html>
  );
}
