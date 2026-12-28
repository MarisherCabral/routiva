import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { api } from '../lib/api';
import { Logo } from '../components/brand/Logo';

const email = z.string().trim().email('Enter a valid email address.');
const login = z.object({ displayName: z.string(), email, password: z.string().min(1, 'Enter your password.') });
const register = z.object({ displayName: z.string().trim().min(2, 'Enter at least 2 characters.').max(60), email, password: z.string().min(10, 'Use at least 10 characters.').max(128) });

export default function AuthPage({ mode }: { mode: 'signin' | 'register' }) {
  const isNew = mode === 'register';
  const [shown, setShown] = useState(false);
  const navigate = useNavigate();
  const client = useQueryClient();
  const form = useForm<z.infer<typeof register>>({ resolver: zodResolver(isNew ? register : login), defaultValues: { displayName: '', email: '', password: '' } });
  const submit = useMutation({
    mutationFn: ({ displayName, email, password }: z.infer<typeof register>) => (isNew ? api.register({ displayName, email, password }) : api.login({ email, password })),
    onSuccess: (user) => { client.setQueryData(['me'], user); navigate('/'); },
  });
  const field = (name: 'displayName' | 'email' | 'password', label: string, type: string, autoComplete: string) => {
    const error = form.formState.errors[name]?.message;
    return (
      <div>
        <label htmlFor={name} className="mb-1 block text-sm font-medium">{label}</label>
        <input id={name} type={type} autoComplete={autoComplete} className="field" aria-invalid={!!error} aria-describedby={error ? `${name}-error` : undefined} {...form.register(name)} />
        {error && <p id={`${name}-error`} className="mt-1 text-sm text-red-700 dark:text-red-300">{error}</p>}
      </div>
    );
  };
  return (
    <div className="wrap grid gap-8 py-10 lg:grid-cols-2 lg:py-16">
      <aside className="hidden flex-col justify-center gap-10 rounded-3xl bg-emerald-900 p-10 text-white lg:flex">
        <p className="font-head text-3xl font-extrabold">Every route, within reach.</p>
        <ul className="space-y-4 text-mint">
          <li>Report flooding, closures and changed terminals.</li>
          <li>Confirm what other riders are seeing.</li>
          <li>Earn points when your reports are accepted.</li>
        </ul>
        <p className="text-sm text-mint">You can plan trips and check fares without an account.</p>
      </aside>
      <div className="mx-auto w-full max-w-md self-center">
        <Logo iconOnly className="h-14" />
        <h1 className="mt-4 text-3xl font-extrabold">{isNew ? 'Create your account' : 'Sign in'}</h1>
        <form className="mt-6 space-y-4" noValidate onSubmit={form.handleSubmit((v) => submit.mutate(v))}>
          {isNew && field('displayName', 'Display name', 'text', 'nickname')}
          {field('email', 'Email', 'email', 'email')}
          {field('password', 'Password', shown ? 'text' : 'password', isNew ? 'new-password' : 'current-password')}
          <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={shown} onChange={(e) => setShown(e.target.checked)} />Show password{isNew && <span className="text-muted">(use 10 characters or more)</span>}</label>
          {!isNew && <Link className="inline-block text-sm font-semibold text-primary underline" to="/forgot">Forgot your password?</Link>}
          {submit.error && <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">{submit.error.message}</p>}
          <button className="btn-primary w-full" disabled={submit.isPending}>{submit.isPending ? 'Please wait…' : isNew ? 'Create account' : 'Sign in'}</button>
        </form>
        <p className="mt-4 text-sm text-muted">
          {isNew ? 'Already registered? ' : 'New to Routiva? '}
          <Link className="font-semibold text-primary underline" to={isNew ? '/signin' : '/register'}>{isNew ? 'Sign in' : 'Create an account'}</Link>
        </p>
      </div>
    </div>
  );
}
