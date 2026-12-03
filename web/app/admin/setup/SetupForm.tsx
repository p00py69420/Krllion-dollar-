'use client';
import { useState } from 'react';
import bcrypt from 'bcryptjs';

export function SetupForm() {
  const [pw, setPw] = useState('');
  const [hash, setHash] = useState('');
  return (
    <div className="mt-4 grid gap-3">
      <p className="text-small text-muted">Choose a password of 12+ characters. The hash is made in this browser; the password never leaves it.</p>
      <input type="password" className="field" value={pw} onChange={e => setPw(e.target.value)} autoComplete="new-password" aria-label="Password" />
      <button className="btn-primary" disabled={pw.length < 12} onClick={() => setHash(bcrypt.hashSync(pw, 12))}>Make hash</button>
      {hash && <><p className="text-small">Add this in Vercel → Settings → Environment Variables as <b>ADMIN_PASSWORD_HASH</b>, then redeploy:</p><code className="block break-all rounded-btn bg-surface-strong p-3 text-small">{hash}</code></>}
    </div>
  );
}
