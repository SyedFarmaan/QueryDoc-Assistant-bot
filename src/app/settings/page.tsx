'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '../../components/Header';
import Footer from '../../components/Footer';

type UserProfile = {
  id: number;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  occupation: string | null;
  address: string | null;
};

export default function SettingsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        setError(null);
        const token = localStorage.getItem('token');
        if (!token) throw new Error('Not authenticated');
        const res = await fetch('/api/settings', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load profile');
        setProfile(data);
        try {
          const fullName = [data.firstName, data.lastName].filter(Boolean).join(' ').trim();
          if (fullName) {
            localStorage.setItem('displayName', fullName);
          } else {
            localStorage.removeItem('displayName');
          }
        } catch {}
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : 'Error'; // Error on `e.message`
        setError(message);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (field: keyof Omit<UserProfile, 'id' | 'email'>, value: string) => {
    if (!profile) return;
    setProfile({ ...profile, [field]: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Not authenticated');
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          firstName: profile.firstName ?? null,
          lastName: profile.lastName ?? null,
          phoneNumber: profile.phoneNumber ?? null,
          occupation: profile.occupation ?? null,
          address: profile.address ?? null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');
      setProfile(data);
      try {
        const fullName = [data.firstName, data.lastName].filter(Boolean).join(' ').trim();
        if (fullName) {
          localStorage.setItem('displayName', fullName);
        } else {
          localStorage.removeItem('displayName');
        }
      } catch {}
      setSuccess('Saved successfully');
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Error'; // Error on `e.message`
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  return ( 
    <>
    <Header />
    <main className="min-h-dvh flex flex-col pb-[64px]">
      
      <div className="w-full px-4 py-4 md:max-w-2xl md:mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Settings</h1>
          <Link href="/" className="text-sm text-blue-600 hover:underline">Back to Chat</Link>
        </div>

      {loading ? (
        <div>Loading...</div>
      ) : error ? (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>
      ) : profile ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          {success && (
            <div className="p-3 bg-green-100 text-green-700 rounded">{success}</div>
          )}
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input value={profile.email} disabled className="w-full p-2 border rounded bg-gray-100 dark:bg-gray-800" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">First name</label>
              <input
                value={profile.firstName ?? ''}
                onChange={(e) => handleChange('firstName', e.target.value)}
                className="w-full p-2 border rounded"
                placeholder="First name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Last name</label>
              <input
                value={profile.lastName ?? ''}
                onChange={(e) => handleChange('lastName', e.target.value)}
                className="w-full p-2 border rounded"
                placeholder="Last name"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Phone number</label>
              <input
                value={profile.phoneNumber ?? ''}
                onChange={(e) => handleChange('phoneNumber', e.target.value)}
                className="w-full p-2 border rounded"
                placeholder="Phone number"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Occupation</label>
              <input
                value={profile.occupation ?? ''}
                onChange={(e) => handleChange('occupation', e.target.value)}
                className="w-full p-2 border rounded"
                placeholder="Occupation"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Address</label>
            <textarea
              value={profile.address ?? ''}
              onChange={(e) => handleChange('address', e.target.value)}
              className="w-full p-2 border rounded"
              placeholder="Address"
              rows={3}
            />
          </div>
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      ) : null}
      </div>      
    </main>
    <Footer />
    </>
  );
}


