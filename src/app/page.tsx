'use client';
import { useState, useEffect } from 'react';
import { Assistant } from './assistant';
import AuthForm from '../components/authform';
import Footer from '../components/Footer';
export default function Home() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // You might want to validate the token here
      setIsLoggedIn(true);
    }
    setLoading(false);
  }, []);

  const handleLoginSuccess = (token: string) => {
    localStorage.setItem('token', token);
    setIsLoggedIn(true);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return isLoggedIn ? (
    <><Assistant setIsLoggedIn={setIsLoggedIn} />
    <Footer />
    </>
  ) : (
    <><AuthForm onLoginSuccess={handleLoginSuccess} /><Footer /></>
  );
}