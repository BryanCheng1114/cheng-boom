import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { useBusiness } from '../context/BusinessContext';

export default function ForgotPassword() {
  const router = useRouter();
  const { locale } = useTranslation();
  const { settings } = useBusiness();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const isZh = locale === 'zh';
  const text = isZh ? {
    title: '忘记密码了吗？', explain: '点击下方按钮通知管理员，为您的卖家账户准备新的临时密码。', submit: '通知管理员', sending: '正在发送…', back: '返回登录', successTitle: '请求已发送', successText: '管理员已收到您的密码协助请求，将尽快联系您并提供临时密码。', note: '为保护您的账户，请勿与他人分享临时密码。', error: '发送失败，请稍后重试。', missingEmail: '请先返回登录页面并输入您的账户电邮，再点击“忘记密码”。',
  } : {
    title: 'Forgot your password?', explain: 'Tap below to notify the admin to prepare a new temporary password for your seller account.', submit: 'Notify admin', sending: 'Sending request…', back: 'Back to login', successTitle: 'Request received', successText: 'The admin has been notified and will contact you with a temporary password as soon as possible.', note: 'For your security, never share your temporary password with anyone.', error: 'Could not send your request. Please try again.', missingEmail: 'Go back to login, enter your account email, then tap “Forgot password?” again.',
  };

  useEffect(() => {
    if (!router.isReady) return;
    const queryEmail = typeof router.query.email === 'string' ? router.query.email : '';
    const savedEmail = sessionStorage.getItem('sellerLoginEmail') || '';
    setEmail((queryEmail || savedEmail).trim().toLowerCase());
  }, [router.isReady, router.query.email]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!email) {
      setError(text.missingEmail);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        setError(result.message || text.error);
        return;
      }
      setSuccess(true);
    } catch {
      setError(text.error);
    } finally {
      setIsLoading(false);
    }
  };

  return <>
    <Head>
      <title>{`${text.title} - ${settings?.businessName || 'Dolphin Firework'}`}</title>
      <meta name="theme-color" content="#d92e20" />
    </Head>
    <main className="forgot-password-screen flex min-h-screen flex-col bg-transparent font-sans text-slate-900">
      <section className="relative h-[35vh] min-h-[270px] max-h-[390px] shrink-0 bg-transparent">
        <Link href="/login" className="absolute left-6 top-5 z-20 inline-flex items-center gap-2 text-sm font-medium text-white/90 transition hover:text-white md:left-12 md:top-8" style={{ top: 'max(1.25rem, env(safe-area-inset-top, 0px))' }}>
          <ArrowLeft size={17} />{text.back}
        </Link>
      </section>
      <section className="mx-auto flex w-full max-w-[480px] flex-1 flex-col px-6 pb-8 pt-10 sm:px-10">
      <div className="mx-auto w-full max-w-md text-center">
        {success ? (
          <div role="status">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><CheckCircle2 size={32} /></div>
            <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">{text.successTitle}</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">{text.successText}</p>
            <Link href="/login" className="mt-7 inline-flex h-14 w-full items-center justify-center rounded-full bg-[#d92e20] text-sm font-semibold uppercase tracking-wide text-white shadow-[0_6px_14px_rgba(217,46,32,0.22)] transition hover:bg-[#bd251b]">{text.back}</Link>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">{text.title}</h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">{text.explain}</p>
            {error && <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-3.5 text-left text-sm leading-5 text-red-700">{error}</div>}
            <form onSubmit={handleSubmit} className="mt-7">
              {!email && <p className="mb-4 text-sm leading-5 text-slate-500">{text.missingEmail}</p>}
              <label className="relative mb-4 block">
                <span className="sr-only">{isZh ? '电子邮箱' : 'Email address'}</span>
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type="email" required autoComplete="email" aria-label={isZh ? '电子邮箱' : 'Email address'} placeholder={isZh ? '电子邮箱' : 'Email address'} value={email} onChange={(event) => setEmail(event.target.value)} className="h-12 w-full rounded-full border-0 bg-[#f3f3f3] pl-12 pr-5 text-sm text-slate-900 outline-none transition placeholder:text-slate-500 focus:ring-2 focus:ring-[#d92e20]/40" />
              </label>
              <button type="submit" disabled={isLoading} className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#d92e20] text-sm font-semibold uppercase tracking-wide text-white shadow-[0_6px_14px_rgba(217,46,32,0.22)] transition hover:bg-[#bd251b] focus:outline-none focus:ring-4 focus:ring-red-200 disabled:cursor-not-allowed disabled:opacity-60">
                {isLoading ? <Loader2 size={18} className="animate-spin" /> : null}{isLoading ? text.sending : text.submit}
              </button>
            </form>
          </>
        )}
      </div>
      </section>
    </main>
  </>;
}
