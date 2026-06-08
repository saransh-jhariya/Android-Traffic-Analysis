'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Shield, Loader2, Wifi } from 'lucide-react';
import { login } from '@/lib/api/auth';
import toast from 'react-hot-toast';

const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      await login(data);
      toast.success('Welcome back!');
      router.push('/dashboard');
    } catch (err: any) {
      toast.error(err?.message || 'Invalid credentials');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-8 px-4">
      {/* Branding */}
      <div className="text-center animate-fade-in">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="relative">
            <Shield className="w-12 h-12 text-brand-500" />
            <div className="absolute inset-0 animate-pulse-glow rounded-full" />
          </div>
          <h1 className="text-5xl font-extrabold tracking-tight">
            <span className="text-brand-500">Traff</span>
            <span className="text-slate-200">IQ</span>
          </h1>
        </div>
        <p className="text-slate-400 text-lg font-light">
          Network Traffic Intelligence Platform
        </p>
      </div>

      {/* Login Card */}
      <div className="w-full max-w-md glass-card p-8 animate-fade-in" style={{ animationDelay: '100ms' }}>
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-slate-200">Sign In</h2>
          <p className="text-sm text-slate-400 mt-1">
            Access your research workspace
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label htmlFor="login-username" className="block text-sm font-medium text-slate-300 mb-2">
              Username
            </label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              className="w-full h-11 px-4 rounded-lg bg-navy-900 border border-navy-600 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all duration-200"
              placeholder="Enter username"
              {...register('username')}
            />
            {errors.username && (
              <p className="text-danger-400 text-xs mt-1">{errors.username.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-slate-300 mb-2">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              className="w-full h-11 px-4 rounded-lg bg-navy-900 border border-navy-600 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all duration-200"
              placeholder="Enter password"
              {...register('password')}
            />
            {errors.password && (
              <p className="text-danger-400 text-xs mt-1">{errors.password.message}</p>
            )}
          </div>

          <button
            id="login-submit"
            type="submit"
            disabled={isLoading}
            className="w-full h-11 rounded-lg bg-brand-500 hover:bg-brand-600 text-navy-950 font-semibold transition-all duration-200 hover:shadow-lg hover:shadow-brand-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-navy-600/30">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Wifi className="w-3.5 h-3.5" />
            <span>Local-only • No cloud dependency</span>
          </div>
        </div>
      </div>
    </div>
  );
}
