import type { AppProps } from 'next/app';
import { useRouter } from 'next/router';
import '../assets/globals.css';
import { CartProvider } from '../components/cart/CartProvider';
import { FlyToCartProvider } from '../components/ui/FlyToCartProvider';
import { Layout } from '../components/layout/Layout';
import { LanguageProvider } from '../context/LanguageContext';
import { BusinessProvider, useBusiness } from '../context/BusinessContext';
import Head from 'next/head';
import { getPwaIconUrl } from '../utils/pwa';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

function AuthBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-white">
      <div className="absolute inset-x-0 top-0 h-[35vh] min-h-[270px] max-h-[390px] bg-[#d92e20]">
        <div className="absolute inset-x-0 bottom-0 h-[120px] overflow-hidden">
          <svg className="auth-shared-wave absolute -bottom-px left-0 h-[120px] w-[200%]" viewBox="0 0 800 120" preserveAspectRatio="none">
            <path d="M0 52 C50 30 100 30 150 52 S250 74 300 52 S350 30 400 52 C450 30 500 30 550 52 S650 74 700 52 S750 30 800 52 L800 120 L0 120 Z" fill="#fff" opacity="0.32" />
            <path d="M0 68 C50 46 100 46 150 68 S250 90 300 68 S350 46 400 68 C450 46 500 46 550 68 S650 90 700 68 S750 46 800 68 L800 120 L0 120 Z" fill="white" />
          </svg>
        </div>
      </div>
      <style jsx global>{`
        .auth-shared-wave { animation: auth-shared-wave-drift 14s linear infinite; }
        @keyframes auth-shared-wave-drift { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @media (prefers-reduced-motion: reduce) { .auth-shared-wave { animation: none; } }
      `}</style>
    </div>
  );
}

function AppHead() {
  const { settings, isLoading } = useBusiness();
  const router = useRouter();
  const redHeaderRoutes = ['/shop', '/shop/[id]', '/cart', '/profile', '/about', '/contact', '/safety'];
  const hasRedHeader = router.isReady && redHeaderRoutes.includes(router.pathname);
  return (
    <Head>
      <link rel="manifest" href="/api/pwa-manifest" />
      {!isLoading && (settings?.logoUrl || settings?.faviconUrl) && <link rel="icon" href={settings?.logoUrl || settings?.faviconUrl || undefined} />}
      {!isLoading && (settings?.logoUrl || settings?.faviconUrl) && <link rel="apple-touch-icon" href={getPwaIconUrl(settings?.logoUrl || settings?.faviconUrl, 180)} />}
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-title" content={settings?.businessName || 'Dolphin Firework'} />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      <meta name="theme-color" content={hasRedHeader ? '#d52b20' : '#ffffff'} />
    </Head>
  );
}

function CustomerSessionGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [hasVerifiedSession, setHasVerifiedSession] = useState(false);
  const path = router.pathname.replace(/^\/(en|zh)(?=\/|$)/, '') || '/';
  const isAdminPath = path === '/admin' || path.startsWith('/admin/');
  const isPublicPath = ['/', '/login', '/forgot-password', '/reset-password', '/account-request'].includes(path);
  const requiresCustomerSession = !isAdminPath && !isPublicPath;

  useEffect(() => {
    if (!router.isReady || !requiresCustomerSession || hasVerifiedSession) return;
    let active = true;
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((response) => {
        if (!active) return;
        if (!response.ok) {
          const next = encodeURIComponent(router.asPath);
          void router.replace(`/login?next=${next}`);
          return;
        }
        setHasVerifiedSession(true);
      })
      .catch(() => {
        if (active) void router.replace('/login');
      });
    return () => { active = false; };
  }, [router.isReady, requiresCustomerSession, hasVerifiedSession]);

  if (requiresCustomerSession && !hasVerifiedSession) {
    return <main className="flex min-h-screen items-center justify-center bg-white" aria-label="Checking sign-in"><Loader2 className="h-6 w-6 animate-spin text-[#d92e20]" /></main>;
  }
  return <>{children}</>;
}

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  const isAdminPath = router.pathname.startsWith('/admin');
  const isAuthExperience = ['/login', '/forgot-password', '/account-request'].includes(router.pathname);
  const [isEnteringShop, setIsEnteringShop] = useState(false);
  const [authDirection, setAuthDirection] = useState(1);

  useEffect(() => {
    const isMobile = () => window.matchMedia('(max-width: 767px)').matches;
    const handleStart = (url: string) => {
      const destination = new URL(url, window.location.origin).pathname.replace(/^\/(en|zh|ms)(?=\/|$)/, '') || '/';
      const current = new URL(window.location.href).pathname.replace(/^\/(en|zh|ms)(?=\/|$)/, '') || '/';
      if (['/login', '/forgot-password', '/account-request'].includes(destination) && ['/login', '/forgot-password', '/account-request'].includes(current)) {
        setAuthDirection(destination === '/login' ? -1 : 1);
      }
      if (isMobile() && destination === '/shop' && !current.startsWith('/shop')) setIsEnteringShop(true);
    };
    const clear = () => setIsEnteringShop(false);
    router.events.on('routeChangeStart', handleStart);
    router.events.on('routeChangeComplete', clear);
    router.events.on('routeChangeError', clear);
    return () => {
      router.events.off('routeChangeStart', handleStart);
      router.events.off('routeChangeComplete', clear);
      router.events.off('routeChangeError', clear);
    };
  }, [router]);

  return (
    <BusinessProvider>
      <LanguageProvider>
        <AppHead />
        <CartProvider>
          <FlyToCartProvider>
            <CustomerSessionGate>
              {isAuthExperience && <AuthBackdrop />}
              {isAdminPath ? <Component {...pageProps} /> : <Layout>
                {isAuthExperience ? (
                  <AnimatePresence mode="wait" initial={false} custom={authDirection}>
                    <motion.div
                      key={router.pathname}
                      custom={authDirection}
                      variants={{
                        enter: (direction: number) => ({ opacity: 0, x: direction * 28 }),
                        center: { opacity: 1, x: 0 },
                        exit: (direction: number) => ({ opacity: 0, x: direction * -28 }),
                      }}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.24, ease: 'easeOut' }}
                      className="relative z-10 flex w-full flex-1 flex-col"
                    >
                      <Component {...pageProps} />
                    </motion.div>
                  </AnimatePresence>
                ) : <Component {...pageProps} />}
              </Layout>}
            </CustomerSessionGate>
            {isEnteringShop && <div className="fixed inset-0 z-[500] flex items-center justify-center bg-white md:hidden" role="status" aria-label="Loading"><Loader2 className="h-8 w-8 animate-spin text-[#d52b20]" /></div>}
          </FlyToCartProvider>
        </CartProvider>
      </LanguageProvider>
    </BusinessProvider>
  );
}
