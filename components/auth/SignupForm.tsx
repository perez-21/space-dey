"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import storeganise from '@/lib/storeganise-api';

export default function SignupForm() {
  const router = useRouter();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!firstName || !lastName || !email || !password || !confirm) {
      setError('Please complete all fields.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }


    const userData = {
      email,
      firstName,
      lastName,
      password,
    }

    const response = await storeganise.register(userData);
    
    if (response) {
      setSuccess(true);
      router.push('/login');
    }

    console.log(JSON.parse(response));
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-md p-6">
      {error && <div className="mb-4 text-sm text-red-600">{error}</div>}
      {success && <div className="mb-4 text-sm text-green-600">Account created — redirecting...</div>}

      <label className="block mb-3">
        <span className="text-sm font-medium text-gray-700">First name</span>
        <input value={firstName} onChange={(e) => setFirstName(e.target.value)} className="text-gray-600 mt-1 block w-full border rounded-lg px-3 py-2" placeholder="Jane" />
      </label>

      <label className="block mb-3">
        <span className="text-sm font-medium text-gray-700">Last name</span>
        <input value={lastName} onChange={(e) => setLastName(e.target.value)} className="text-gray-600 mt-1 block w-full border rounded-lg px-3 py-2" placeholder="Doe" />
      </label>

      <label className="block mb-3">
        <span className="text-sm font-medium text-gray-700">Email</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="text-gray-600 mt-1 block w-full border rounded-lg px-3 py-2" placeholder="you@example.com" />
      </label>

      <label className="block mb-3">
        <span className="text-sm font-medium text-gray-700">Password</span>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="text-gray-600 mt-1 block w-full border rounded-lg px-3 py-2" placeholder="Choose a password" />
      </label>

      <label className="block mb-4">
        <span className="text-sm font-medium text-gray-700">Confirm password</span>
        <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="text-gray-600 mt-1 block w-full border rounded-lg px-3 py-2" placeholder="Repeat password" />
      </label>

      <button type="submit" className="w-full bg-[#1642F0] text-white font-semibold py-2 rounded-lg">Create account</button>
    </form>
  );
}
