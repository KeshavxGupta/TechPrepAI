import React, { useEffect, useState } from 'react';
import { useRouter } from '../../context/RouterContext';
import Header from '../../components/landing/Header';
import Hero from '../../components/landing/Hero';
import InteractiveDemo from '../../components/landing/InteractiveDemo';
import Features from '../../components/landing/Features';
import Sections from '../../components/landing/Sections';
import Footer from '../../components/landing/Footer';
import AuthModal from '../../components/landing/AuthModal';

export default function HomePage() {
  const { search } = useRouter();
  const [authMode, setAuthMode] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(search || '');
    const modal = params.get('modal');
    if (modal === 'login' || modal === 'signup') {
      setAuthMode(modal);
    }
  }, [search]);

  return (
    <div className="min-h-screen flex flex-col bg-surface-primary text-neutral-900 dark:text-neutral-100 antialiased selection:bg-blue-500 selection:text-white">
      <Header onOpenAuth={setAuthMode} />
      <main className="flex-1">
        <Hero onOpenAuth={setAuthMode} />
        <InteractiveDemo onOpenAuth={setAuthMode} />
        <Features />
        <Sections />
      </main>
      <Footer />
      <AuthModal
        mode={authMode}
        onClose={() => setAuthMode(null)}
        onSwitchMode={(next) => setAuthMode(next)}
      />
    </div>
  );
}
