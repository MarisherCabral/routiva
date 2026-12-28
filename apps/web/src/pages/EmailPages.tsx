import { useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../lib/api';
import { PageHeader } from '../components/ui/PageHeader';

const NO_MAIL = 'No email service is connected yet, so the link was printed in the API window instead.';
const tokenFrom = (hash: string) => new URLSearchParams(hash.slice(1)).get('token') ?? '';

const Page = ({ title, intro, children }: { title: string; intro: string; children: ReactNode }) => (
  <><PageHeader title={title} intro={intro} /><div className="wrap max-w-md space-y-4 py-10">{children}</div></>
);
const Problem = ({ error }: { error: Error | null }) => error && <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">{error.message}</p>;

export function Forgot() {
  const send = useMutation({ mutationFn: api.forgotPassword });
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); send.mutate(String(new FormData(e.currentTarget).get('email'))); };
  return (
    <Page title="Forgot your password?" intro="Enter your email and Routiva will send a link to choose a new one.">
      {send.data ? (
        <div role="status" className="card space-y-2"><p>If that email has an account, a reset link is on its way. It works for 30 minutes.</p>
          {!send.data.mailOn && <p className="text-sm text-muted">{NO_MAIL}</p>}</div>
      ) : (
        <form onSubmit={submit} className="card space-y-3">
          <label className="block text-sm font-medium">Email<input name="email" type="email" autoComplete="email" className="field mt-1" required /></label>
          <Problem error={send.error} />
          <button className="btn-primary w-full" disabled={send.isPending}>{send.isPending ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
      <Link to="/signin" className="inline-block text-sm font-semibold text-primary underline">Back to sign in</Link>
    </Page>
  );
}

export function Reset() {
  const token = tokenFrom(useLocation().hash);
  const client = useQueryClient();
  const [shown, setShown] = useState(false);
  const reset = useMutation({ mutationFn: (password: string) => api.resetPassword(token, password), onSuccess: () => client.setQueryData(['me'], null) });
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); reset.mutate(String(new FormData(e.currentTarget).get('password'))); };
  return (
    <Page title="Choose a new password" intro="This signs you out on every device.">
      {reset.isSuccess ? (
        <div role="status" className="card space-y-3"><p>Your password was changed.</p><Link to="/signin" className="btn-primary">Sign in</Link></div>
      ) : !token ? (
        <p className="card">This page needs the link from your email. <Link to="/forgot" className="font-semibold text-primary underline">Ask for a new link</Link></p>
      ) : (
        <form onSubmit={submit} className="card space-y-3">
          <label className="block text-sm font-medium">New password<input name="password" type={shown ? 'text' : 'password'} autoComplete="new-password" minLength={10} maxLength={128} className="field mt-1" required /></label>
          <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={shown} onChange={(e) => setShown(e.target.checked)} />Show password</label>
          <Problem error={reset.error} />
          {reset.error && <Link to="/forgot" className="block text-sm font-semibold text-primary underline">Ask for a new link</Link>}
          <button className="btn-primary w-full" disabled={reset.isPending}>{reset.isPending ? 'Saving…' : 'Save new password'}</button>
        </form>
      )}
    </Page>
  );
}

/** A button, not automatic, because some email scanners open links before the person does. */
export function Verify() {
  const token = tokenFrom(useLocation().hash);
  const client = useQueryClient();
  const verify = useMutation({ mutationFn: () => api.verifyEmail(token), onSuccess: () => client.invalidateQueries({ queryKey: ['me'] }) });
  return (
    <Page title="Confirm your email" intro="One step, so other riders can trust reports.">
      <div className="card space-y-3">
        {verify.isSuccess ? <><p role="status">Your email is confirmed.</p><Link to="/community" className="btn-primary">Go to community reports</Link></>
          : !token ? <p>This page needs the link from your email.</p>
          : <><button type="button" className="btn-primary w-full" onClick={() => verify.mutate()} disabled={verify.isPending}>Confirm my email</button><Problem error={verify.error} /></>}
      </div>
    </Page>
  );
}
