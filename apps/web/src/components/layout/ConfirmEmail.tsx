import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';

export function ConfirmEmail() {
  const { data: user } = useQuery({ queryKey: ['me'], queryFn: api.me });
  const send = useMutation({ mutationFn: api.resendVerification });
  if (!user || user.emailVerified !== false) return null;
  return (
    <div className="bg-amber-100 text-amber-900">
      <div className="wrap flex flex-wrap items-center justify-between gap-2 py-2 text-sm font-medium">
        <p role="status">{send.data ? (send.data.mailOn ? 'Sent. Check your inbox.' : 'No email service is connected yet. The link is in the API window.')
          : send.error ? send.error.message : 'Confirm your email address.'}</p>
        {!send.data && <button type="button" className="min-h-[44px] font-semibold underline" onClick={() => send.mutate()} disabled={send.isPending}>Email me the link</button>}
      </div>
    </div>
  );
}
