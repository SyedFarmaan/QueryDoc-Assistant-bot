'use client';
import { Dispatch, SetStateAction } from 'react';
import { AssistantRuntime } from '@assistant-ui/react';
import ThemeToggle from '../components/ThemeToggle';
import { LogOut } from 'lucide-react';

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
  className = 'inline-flex items-center justify-center rounded-full p-2 border border-gray-300 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800 transition',
}: LogoutButtonProps) {
  const handleLogout = () => {
    localStorage.removeItem('token');
    setIsLoggedIn(false);
    runtime.switchToNewThread();
  };

  return (
    <>
      <ThemeToggle />
      <button
        onClick={handleLogout}
        className={className}
        aria-label={buttonText}
        title={buttonText}
      >
        <LogOut className="h-5 w-5" />
      </button>
    </>
  );
}