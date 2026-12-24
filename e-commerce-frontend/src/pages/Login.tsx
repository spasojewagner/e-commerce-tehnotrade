import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { api } from '../api';
import { useSession } from '../api/queries';
import { Field } from '../components/Field';
import { PHONE, useForm } from '../lib/useForm';

export function Login() {
  const { user, setUser } = useSession();
  const { state } = useLocation();
  const from = (state as { from?: string } | null)?.from;
  const [isNew, setIsNew] = useState(false);
  const { form, field, failed, sending } = useForm(async ({ name, surname, email, phone, password, terms }) => {
    setUser(isNew ? await api.signUp({ name, surname, email, phone, password, terms: terms === 'on' }) : await api.signIn(email, password));
  });

  if (user) return <Navigate to={from ?? (user.role === 'admin' ? '/dashboard' : '/profile/orders')} replace />;

  const title = isNew ? 'Novi nalog' : 'Prijava';
  return (
    <div className="wrap min-h-[70vh] pt-10 lg:pt-14">
      <title>{`${title} | TehnoTrade`}</title>
      <div className="mx-auto max-w-lg">
        <h1 className="title">{title}</h1>
        {from === '/checkout' && <p className="mt-4 text-lg text-soft">Za naručivanje treba nalog. Korpa te čeka.</p>}
        <form {...form} key={title} className="mt-8 grid gap-x-5 gap-y-6 sm:grid-cols-2">
          {isNew && (
            <>
              <Field label="Ime" required autoComplete="given-name" {...field('name')} />
              <Field label="Prezime" required autoComplete="family-name" {...field('surname')} />
              <Field label="Telefon" required type="tel" autoComplete="tel" {...PHONE} className="sm:col-span-2" {...field('phone')} />
            </>
          )}
          <Field label="Email" required type="email" autoComplete="email" className="sm:col-span-2" {...field('email')} />
          <Field
            label="Lozinka"
            required
            type="password"
            autoComplete={isNew ? 'new-password' : 'current-password'}
            minLength={isNew ? 6 : undefined}
            title="Lozinka ima bar šest znakova."
            hint={isNew ? 'Bar šest znakova.' : undefined}
            className="sm:col-span-2"
            {...field('password')}
          />
          {isNew && (
            <label className="flex items-start gap-3 sm:col-span-2">
              <input type="checkbox" name="terms" required className="mt-0.5 size-5 shrink-0 accent-ink" />
              <span>
                Prihvatam{' '}
                <Link to="/uslovi-koriscenja-i-prodaje" className="link">
                  uslove korišćenja i prodaje
                </Link>
              </span>
            </label>
          )}
          {failed && (
            <p role="alert" className="font-semibold text-rust sm:col-span-2">
              {failed}
            </p>
          )}
          <button type="submit" disabled={sending} className="btn-main sm:col-span-2">
            {isNew ? 'Napravi nalog' : 'Prijavi se'}
          </button>
        </form>
        <p className="mt-8 text-soft">
          {isNew ? 'Već imaš nalog?' : 'Prvi put kupuješ?'}{' '}
          <button type="button" className="link" onClick={() => setIsNew(!isNew)}>
            {isNew ? 'Prijavi se' : 'Napravi nalog'}
          </button>
        </p>
      </div>
    </div>
  );
}
