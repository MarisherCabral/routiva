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
    <div className="wrap max-w-md py-12">
      <Logo iconOnly className="mx-auto h-14" />
      <h1 className="mt-4 text-center text-3xl font-extrabold">{isNew ? 'Create your account' : 'Sign in'}</h1>
      <form className="card mt-6 space-y-4" noValidate onSubmit={form.handleSubmit((v) => submit.mutate(v))}>
        {isNew && field('displayName', 'Display name', 'text', 'nickname')}
        {field('email', 'Email', 'email', 'email')}
        {field('password', 'Password', 'password', isNew ? 'new-password' : 'current-password')}
        {submit.error && <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">{submit.error.message}</p>}
        <button className="btn-primary w-full" disabled={submit.isPending}>{submit.isPending ? 'Please wait…' : isNew ? 'Create account' : 'Sign in'}</button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        {isNew ? 'Already registered? ' : 'New to Routiva? '}
        <Link className="font-semibold text-primary underline" to={isNew ? '/signin' : '/register'}>{isNew ? 'Sign in' : 'Create an account'}</Link>
      </p>
    </div>
  );
}
