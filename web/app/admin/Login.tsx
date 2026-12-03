'use client';
import { useActionState } from 'react';
import { login } from './actions';

export function Login() {
  const [state, action, pending] = useActionState(login, null as null | { error: string });
  return (
    <form action={action} className="mt-6 grid gap-4">
      <div><label className="label" htmlFor="pw">Password / Нууц үг</label><input id="pw" name="password" type="password" className="field" autoComplete="current-password" required /></div>
      {state?.error && <p className="text-small text-error" role="alert">{state.error === 'rate' ? 'Too many tries. Wait 15 minutes. / Хэт олон оролдлого.' : 'Wrong password. / Нууц үг буруу.'}</p>}
      <button className="btn-primary" disabled={pending}>Sign in / Нэвтрэх</button>
    </form>
  );
}
