import { useState } from 'react';
import { login, useRemote } from '../state/remote';
import { Icon } from '../ui';

export function Login() {
  const rs = useRemote();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const creating = !rs.hasFamily;

  return (
    <div className="screen login">
      <header className="screen-head">
        <p className="sub">Cesta Certa · Mateus Leme</p>
        <h1>{creating ? 'Crie o código da família' : 'Digite o código da família'}</h1>
      </header>
      <p className="sub">
        {creating
          ? 'É o primeiro acesso. O código que você criar agora é o que a família vai usar para entrar, em qualquer celular ou computador.'
          : 'O mesmo código que a família usa. Você só precisa digitar uma vez em cada aparelho.'}
      </p>
      <form
        className="card"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          setBusy(true);
          try {
            await login(code);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Não consegui entrar.');
          } finally {
            setBusy(false);
          }
        }}
      >
        <label htmlFor="family-code">
          <b>Código da família</b>
        </label>
        <input
          id="family-code"
          className="text-input"
          type="password"
          autoComplete={creating ? 'new-password' : 'current-password'}
          minLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Pelo menos 6 caracteres"
        />
        {error && (
          <p className="note warn" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn primary" disabled={busy || code.trim().length < 6}>
          <Icon name="lock" /> {busy ? 'Entrando…' : creating ? 'Criar e entrar' : 'Entrar'}
        </button>
      </form>
    </div>
  );
}
