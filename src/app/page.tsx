'use client';
import { useState, useEffect } from 'react';
import jwt from 'jsonwebtoken';
import { Assistant } from './assistant';
import AuthForm from '../components/authform';
import Footer from '../components/Footer';
import Header from '../components/Header';
export default function Home() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decoded = jwt.decode(token) as { exp?: number } | null;
        const expMs = decoded?.exp ? decoded.exp * 1000 : undefined;
        if (!expMs || expMs > Date.now()) {
          setIsLoggedIn(true);
        } else {
          // expired
          localStorage.removeItem('token');
          setIsLoggedIn(false);
        }
      } catch {
        localStorage.removeItem('token');
        setIsLoggedIn(false);
      }
    }
    setLoading(false);
  }, []);

  // react to global auth logout
  useEffect(() => {
    const onLogout = () => {
      localStorage.removeItem('token');
      setIsLoggedIn(false);
    };
    window.addEventListener('auth:logout', onLogout as EventListener);
    return () => window.removeEventListener('auth:logout', onLogout as EventListener);
  }, []);

  const handleLoginSuccess = (token: string) => {
    localStorage.setItem('token', token);
    setIsLoggedIn(true);
    try { window.dispatchEvent(new Event('auth:login')); } catch {}
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-dvh">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <>
    <Header />
    <main className="flex h-dvh flex-col pb-[64px]">
      
      <div className="flex-1">
        {isLoggedIn ? (
          <Assistant setIsLoggedIn={setIsLoggedIn} />
        ) : (
          <AuthForm onLoginSuccess={handleLoginSuccess} />
        )}
      </div>
      
    </main>
    <Footer />
    </>
  );
}