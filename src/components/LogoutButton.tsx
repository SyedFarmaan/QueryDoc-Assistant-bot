'use client';
import { Dispatch, SetStateAction } from 'react';
import { AssistantRuntime } from '@assistant-ui/react';
import ThemeToggle from '../components/ThemeToggle';

interface LogoutButtonProps {
  setIsLoggedIn: Dispatch<SetStateAction<boolean>>;
  runtime: AssistantRuntime;
  buttonText?: string;
  className?: string;
}

export default function LogoutButton({
  setIsLoggedIn,
  runtime,
  buttonText = 'Log Out',
  className = 'px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition',
}: LogoutButtonProps) {
  const handleLogout = () => {
    localStorage.removeItem('token');
    setIsLoggedIn(false);
    runtime.switchToNewThread();
  };

  return (
    <>
      <ThemeToggle />
    
    <button onClick={handleLogout} className={className}>
      {buttonText}
    </button>
    </>
  );
}