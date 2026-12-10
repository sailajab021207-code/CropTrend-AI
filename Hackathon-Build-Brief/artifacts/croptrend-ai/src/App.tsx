import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { Link, Route, Switch, useLocation } from 'wouter';
import {
  setAuthTokenGetter, useRegister, useLogin, useGetCurrentUser, useGetPrices,
  useCreatePrice, useUpdatePrice, useDeletePrice, useGetPredictions,
  useCreatePrediction, useGetDashboardSummary, getGetCurrentUserQueryKey,
  getGetPricesQueryKey, getGetPredictionsQueryKey, getGetDashboardSummaryQueryKey,
} from '@workspace/api-client-react';
import type { CropPrice, Prediction, PriceInput, PriceUpdate, User } from '@workspace/api-client-react';
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, Check,
  CircleAlert, Clock3, CloudSun, Database, Leaf, LoaderCircle, LogOut,
  Menu, Plus, RefreshCw, Sprout, TrendingUp, X, Pencil, Trash2,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const TOKEN_KEY = 'croptrend.session';
setAuthTokenGetter(() => localStorage.getItem(TOKEN_KEY));

const client = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

const disclaimer = 'AI-based estimate — not a guaranteed future price.';
const currency = (value?: number | null) => value == null ? '—' : `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const dateLabel = (value?: string | null) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'No records yet';
const today = () => new Date().toISOString().slice(0, 10);
const textError = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong. Please try again.';

function App() {
  return <QueryClientProvider client={client}>
    <div className="grain min-h-[100dvh] bg-background text-foreground">
      <Switch>
        <Route path="/" component={AuthPage} />
        <Route path="/dashboard"><ProtectedPage><DashboardPage /></ProtectedPage></Route>
        <Route path="/predictions"><ProtectedPage><PredictionsPage /></ProtectedPage></Route>
        <Route><NotFound /></Route>
      </Switch>
    </div>
  </QueryClientProvider>;
}

function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const hasToken = !!localStorage.getItem(TOKEN_KEY);
  const current = useGetCurrentUser({ query: { enabled: hasToken, queryKey: getGetCurrentUserQueryKey() } });
  const login = useLogin();
  const register = useRegister();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const pending = login.isPending || register.isPending;
  useEffect(() => { if (hasToken && current.data) navigate('/dashboard'); }, [hasToken, current.data, navigate]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mode === 'register') {
      register.mutate({ data: { name: name.trim(), email: email.trim(), password } }, { onSuccess: (session) => enterSession(session.token, session.user) });
    } else {
      login.mutate({ data: { email: email.trim(), password } }, { onSuccess: (session) => enterSession(session.token, session.user) });
    }
  };
  const enterSession = (token: string, user: User) => {
    queryClient.clear();
    localStorage.setItem(TOKEN_KEY, token);
    queryClient.setQueryData(getGetCurrentUserQueryKey(), user);
    navigate('/dashboard');
  };

  return <main className="min-h-[100dvh] grid lg:grid-cols-[minmax(420px,1fr)_minmax(440px,1fr)]">
    <section className="relative hidden overflow-hidden bg-[#1d3c32] px-12 py-10 text-[#f2efdf] lg:flex lg:flex-col lg:justify-between">
      <div className="absolute -right-28 -top-16 h-[530px] w-[530px] rounded-full border border-[#93a99b]/20" />
      <div className="absolute -right-4 top-14 h-[390px] w-[390px] rounded-full border border-[#93a99b]/20" />
      <div className="absolute right-16 top-36 h-[260px] w-[260px] rounded-full bg-[#e7c36e]/[.08]" />
      <div className="relative flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#e6c46f] text-[#19392f]"><Sprout size={22} /></div>
        <span className="font-[var(--app-font-serif)] text-xl font-extrabold tracking-tight">CropTrend<span className="text-[#e6c46f]"> AI</span></span>
      </div>
      <div className="relative max-w-xl pb-5">
        <div className="mb-8 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[.22em] text-[#cfbb7b]"><span className="h-px w-8 bg-[#cfbb7b]" />Mandi notes for the working day</div>
        <h1 className="font-[var(--app-font-serif)] text-5xl font-bold leading-[1.08] tracking-[-.04em] xl:text-[64px]">Know the market.<br /><span className="text-[#d6bd74]">Plan the harvest.</span></h1>
        <p className="mt-7 max-w-md text-[15px] leading-7 text-[#d6dfd8]/80">Keep your mandi price history close, compare markets at a glance, and use cautious short-term estimates as one more input to your decision.</p>
        <div className="mt-12 flex items-center gap-5 border-t border-white/15 pt-5">
          <div className="flex -space-x-2">{['MP', 'RJ', 'KA'].map((s) => <span key={s} className="grid h-9 w-9 place-items-center rounded-full border-2 border-[#1d3c32] bg-[#d9c78c] text-[10px] font-bold text-[#233b30]">{s}</span>)}</div>
          <span className="text-xs text-[#d6dfd8]/75">Built for growers and small traders</span>
        </div>
      </div>
      <div className="relative flex justify-between font-mono text-[10px] uppercase tracking-[.14em] text-[#c6d0c8]/55"><span>Crop markets / India</span><span>Independent estimates</span></div>
    </section>
    <section className="flex min-h-[100dvh] items-center justify-center px-5 py-10 sm:px-10">
      <div className="w-full max-w-[410px] fade-up">
        <div className="mb-10 flex items-center gap-3 lg:hidden">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground"><Sprout size={22} /></div>
          <span className="font-[var(--app-font-serif)] text-xl font-extrabold">CropTrend<span className="text-primary"> AI</span></span>
        </div>
        <div className="mb-8">
          <div className="mb-3 flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[.18em] text-primary"><span className="h-1.5 w-1.5 rounded-full bg-primary" />Your market desk</div>
          <h2 className="font-[var(--app-font-serif)] text-3xl font-bold tracking-tight">{mode === 'login' ? 'Good to have you back.' : 'Start with your first market.'}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{mode === 'login' ? 'Sign in to see your price book.' : 'Create an account to keep your mandi notes together.'}</p>
        </div>
        <div className="mb-6 grid grid-cols-2 rounded-lg border border-border bg-secondary/60 p-1">
          {(['login', 'register'] as const).map((tab) => <button key={tab} data-testid={`tab-${tab}`} onClick={() => { setMode(tab); }} className={`rounded-md py-2.5 text-sm font-semibold capitalize transition ${mode === tab ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>{tab === 'login' ? 'Sign in' : 'Create account'}</button>)}
        </div>
        <form onSubmit={submit} className="space-y-4">
          {mode === 'register' && <label className="block text-sm font-semibold">Your name<input data-testid="input-name" value={name} onChange={(e) => setName(e.target.value)} required minLength={1} maxLength={100} autoComplete="name" placeholder="e.g. Kavita Patil" className="field mt-2" /></label>}
          <label className="block text-sm font-semibold">Email address<input data-testid="input-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} autoComplete="email" placeholder="you@example.in" className="field mt-2" /></label>
          <label className="block text-sm font-semibold">Password<input data-testid="input-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={mode === 'register' ? 8 : 1} maxLength={128} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="At least 8 characters" className="field mt-2" /></label>
          {(login.error || register.error) && <div data-testid="status-auth-error" className="flex gap-2 rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive"><CircleAlert size={18} className="shrink-0" />{textError(login.error || register.error)}</div>}
          <button data-testid="button-auth-submit" disabled={pending} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3.5 text-sm font-bold text-primary-foreground transition hover:brightness-110 disabled:opacity-60">{pending ? <LoaderCircle className="animate-spin" size={17} /> : null}{mode === 'login' ? 'Sign in to CropTrend' : 'Create your account'}<ArrowRight size={16} /></button>
        </form>
        <div className="mt-8 border-t border-border pt-5 text-xs leading-5 text-muted-foreground"><span className="font-semibold text-foreground">A note on data:</span> New accounts begin with clearly marked DEMO/SAMPLE prices. They are not live government data.</div>
      </div>
    </section>
  </main>;
}

function ProtectedPage({ children }: { children: ReactNode }) {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const hasToken = !!localStorage.getItem(TOKEN_KEY);
  const userQuery = useGetCurrentUser({ query: { enabled: hasToken, queryKey: getGetCurrentUserQueryKey() } });
  useEffect(() => {
    if (hasToken && userQuery.isError) {
      localStorage.removeItem(TOKEN_KEY);
      queryClient.clear();
    }
  }, [hasToken, userQuery.isError, queryClient]);
  if (!hasToken) { navigate('/'); return <LoadingScreen label="Opening your market desk" />; }
  if (userQuery.isLoading) return <LoadingScreen label="Checking your session" />;
  if (userQuery.isError || !userQuery.data) {
    localStorage.removeItem(TOKEN_KEY);
    return <SessionError message={textError(userQuery.error)} onRetry={() => userQuery.refetch()} />;
  }
  return <AppShell user={userQuery.data}>{children}</AppShell>;
}

function AppShell({ user, children }: { user: User; children: ReactNode }) {
  const [loc] = useLocation();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [mobileNav, setMobileNav] = useState(false);
  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    queryClient.clear();
    navigate('/');
  };
  return <div className="min-h-[100dvh] md:grid md:grid-cols-[238px_1fr]">
    <aside className={`${mobileNav ? 'fixed inset-0 z-40 flex' : 'hidden'} flex-col bg-sidebar text-sidebar-foreground md:sticky md:top-0 md:flex md:h-[100dvh]`}>
      <div className="flex h-[76px] items-center justify-between border-b border-sidebar-border px-6">
        <div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground"><Sprout size={20} /></div><span className="font-[var(--app-font-serif)] text-[17px] font-extrabold tracking-tight">CropTrend<span className="text-sidebar-primary"> AI</span></span></div>
        <button className="md:hidden" data-testid="button-close-menu" onClick={() => setMobileNav(false)} aria-label="Close navigation"><X size={19} /></button>
      </div>
      <div className="px-5 pt-7">
        <div className="mb-3 px-2 font-mono text-[9px] uppercase tracking-[.2em] text-sidebar-foreground/40">Workspace</div>
        <nav className="space-y-1">
          <Link href="/dashboard" data-testid="link-dashboard" onClick={() => setMobileNav(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${loc === '/dashboard' ? 'bg-sidebar-accent text-sidebar-primary' : 'text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground'}`}><BarChart3 size={17} />Price overview</Link>
          <Link href="/predictions" data-testid="link-predictions" onClick={() => setMobileNav(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${loc === '/predictions' ? 'bg-sidebar-accent text-sidebar-primary' : 'text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground'}`}><TrendingUp size={17} />Estimate history</Link>
        </nav>
      </div>
      <div className="mt-auto p-5">
        <div className="mb-5 rounded-xl border border-sidebar-border bg-sidebar-accent/70 p-4">
          <div className="mb-2 flex items-center gap-2 text-sidebar-primary"><CloudSun size={15} /><span className="font-mono text-[9px] uppercase tracking-[.16em]">Market note</span></div>
          <p className="text-xs leading-5 text-sidebar-foreground/75">Estimates are a guide for comparing scenarios, not a promise of tomorrow’s rate.</p>
        </div>
        <div className="flex items-center gap-3 border-t border-sidebar-border pt-4">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#d9c78c] text-xs font-bold text-[#233b30]">{user.name.split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase()}</div>
          <div className="min-w-0 flex-1"><div data-testid="text-user-name" className="truncate text-sm font-semibold">{user.name}</div><div className="truncate text-[11px] text-sidebar-foreground/50">{user.email}</div></div>
          <button data-testid="button-logout" onClick={logout} className="rounded-md p-2 text-sidebar-foreground/50 hover:bg-sidebar-accent hover:text-sidebar-foreground" title="Sign out" aria-label="Sign out"><LogOut size={16} /></button>
        </div>
      </div>
    </aside>
    <div className="min-w-0">
      <header className="sticky top-0 z-30 flex h-[66px] items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur sm:px-7">
        <div className="flex items-center gap-3">
          <button data-testid="button-open-menu" onClick={() => setMobileNav(true)} className="rounded-md p-2 hover:bg-secondary md:hidden" aria-label="Open navigation"><Menu size={19} /></button>
          <span className="font-mono text-[10px] uppercase tracking-[.16em] text-muted-foreground">India / Mandi tracker</span>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-[#ded4ad] bg-[#f4eed8] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.12em] text-[#695a2e]" data-testid="badge-demo-data"><span className="h-1.5 w-1.5 rounded-full bg-[#b7933f]" />Demo / Sample data</div>
      </header>
      <main className="mx-auto max-w-[1440px] px-4 pb-12 pt-7 sm:px-7 lg:px-10">{children}</main>
    </div>
  </div>;
}

function DashboardPage() {
  const queryClient = useQueryClient();
  const [cropFilter, setCropFilter] = useState('');
  const [marketFilter, setMarketFilter] = useState('');
  const params = useMemo(() => ({ ...(cropFilter ? { cropName: cropFilter } : {}), ...(marketFilter ? { market: marketFilter } : {}) }), [cropFilter, marketFilter]);
  const pricesQuery = useGetPrices(params, { query: { queryKey: getGetPricesQueryKey(params) } });
  const summaryQuery = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });
  const predictionsQuery = useGetPredictions({ query: { queryKey: getGetPredictionsQueryKey() } });
  const createPrice = useCreatePrice();
  const updatePrice = useUpdatePrice();
  const deletePrice = useDeletePrice();
  const makePrediction = useCreatePrediction();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CropPrice | null>(null);
  const [priceError, setPriceError] = useState('');
  const [cropName, setCropName] = useState('');
  const [market, setMarket] = useState('');
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('quintal');
  const [recordDate, setRecordDate] = useState(today());
  const [forecastCrop, setForecastCrop] = useState('');
  const [forecastMarket, setForecastMarket] = useState('');
  const [forecastError, setForecastError] = useState('');
  const prices = pricesQuery.data ?? [];
  const allCrops = Array.from(new Set(prices.map((p) => p.cropName))).sort();
  const allMarkets = Array.from(new Set(prices.map((p) => p.market))).sort();
  const chartRows = [...prices].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const savedPrediction = [...(predictionsQuery.data ?? [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
  const summary = summaryQuery.data;
  const pending = createPrice.isPending || updatePrice.isPending;

  const invalidatePrices = () => {
    queryClient.invalidateQueries({ queryKey: getGetPricesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
  };
  const startCreate = () => {
    setEditing(null); setCropName(''); setMarket(''); setLocation(''); setPrice(''); setUnit('quintal'); setRecordDate(today()); setPriceError(''); setFormOpen(true);
  };
  const startEdit = (item: CropPrice) => {
    setEditing(item); setCropName(item.cropName); setMarket(item.market); setLocation(item.location); setPrice(String(item.price)); setUnit(item.unit); setRecordDate(item.date.slice(0, 10)); setPriceError(''); setFormOpen(true);
  };
  const savePrice = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!cropName.trim() || !market.trim() || !location.trim() || !unit.trim() || Number(price) <= 0) { setPriceError('Add each market detail and enter a price above zero.'); return; }
    const body: PriceInput | PriceUpdate = { cropName: cropName.trim(), market: market.trim(), location: location.trim(), price: Number(price), unit: unit.trim(), date: recordDate };
    const options = { onSuccess: () => { invalidatePrices(); setFormOpen(false); }, onError: (error: unknown) => setPriceError(textError(error)) };
    if (editing) updatePrice.mutate({ id: editing.id, data: body }, options);
    else createPrice.mutate({ data: body }, options);
  };
  const removePrice = (item: CropPrice) => {
    if (!window.confirm(`Delete the ${item.cropName} record from ${item.market}?`)) return;
    deletePrice.mutate({ id: item.id }, { onSuccess: invalidatePrices });
  };
  const requestForecast = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setForecastError('');
    if (!forecastCrop.trim() || !forecastMarket.trim()) { setForecastError('Choose a crop and market first.'); return; }
    makePrediction.mutate({ data: { cropName: forecastCrop.trim(), market: forecastMarket.trim() } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetPredictionsQueryKey() }),
      onError: (error: unknown) => setForecastError(textError(error)),
    });
  };

  return <div className="fade-up">
    <div className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div><div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[.19em] text-primary"><span className="h-px w-7 bg-primary" />Your crop book</div><h1 className="font-[var(--app-font-serif)] text-3xl font-bold tracking-[-.04em] sm:text-[38px]">Price overview</h1><p className="mt-2 text-sm text-muted-foreground">A working record of the markets you follow.</p></div>
      <button data-testid="button-add-price" onClick={startCreate} className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-110"><Plus size={17} />Add price record</button>
    </div>
    {(pricesQuery.isError || summaryQuery.isError) && <ErrorNotice message={textError(pricesQuery.error || summaryQuery.error)} onRetry={() => { pricesQuery.refetch(); summaryQuery.refetch(); }} />}
    <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label="Price records" value={summary?.totalRecords ?? '—'} note="In your price book" icon={<Database size={17} />} loading={summaryQuery.isLoading} />
      <Metric label="Crops followed" value={summary?.activeCrops ?? '—'} note="Distinct crops" icon={<Leaf size={17} />} loading={summaryQuery.isLoading} />
      <Metric label="Markets compared" value={summary?.markets ?? '—'} note="Across your records" icon={<BarChart3 size={17} />} loading={summaryQuery.isLoading} />
      <Metric label="Average recorded rate" value={summary?.averagePrice == null ? '—' : currency(summary.averagePrice)} note={`Latest entry · ${dateLabel(summary?.latestRecordDate)}`} icon={<TrendingUp size={17} />} loading={summaryQuery.isLoading} />
    </div>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,.85fr)]">
      <section className="overflow-hidden rounded-xl border border-card-border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-5 py-5 sm:px-6">
          <div><div className="flex items-center gap-2"><h2 className="font-[var(--app-font-serif)] text-lg font-bold">Price movement</h2><span className="rounded bg-[#f3ecd3] px-2 py-1 font-mono text-[9px] font-bold tracking-[.12em] text-[#756231]">SAMPLE</span></div><p className="mt-1 text-xs text-muted-foreground">Your saved rates · ₹ per recorded unit</p></div>
          <div className="flex gap-2">
            <select data-testid="select-filter-crop" value={cropFilter} onChange={(e) => setCropFilter(e.target.value)} className="select"><option value="">All crops</option>{allCrops.map((crop) => <option key={crop}>{crop}</option>)}</select>
            <select data-testid="select-filter-market" value={marketFilter} onChange={(e) => setMarketFilter(e.target.value)} className="select"><option value="">All markets</option>{allMarkets.map((m) => <option key={m}>{m}</option>)}</select>
          </div>
        </div>
        {pricesQuery.isLoading ? <ChartSkeleton /> : pricesQuery.isError ? <div className="grid h-[260px] place-items-center text-sm text-muted-foreground">Could not load your price history.</div> : prices.length ? <div className="px-3 pb-3 pt-6 sm:px-5"><div className="h-[250px] w-full" data-testid="chart-price-history"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartRows} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
          <defs><linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#397659" stopOpacity={0.19} /><stop offset="100%" stopColor="#397659" stopOpacity={0.01} /></linearGradient></defs>
          <CartesianGrid vertical={false} stroke="#e8e2d5" strokeDasharray="3 5" />
          <XAxis dataKey="date" tickFormatter={(value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} tickLine={false} axisLine={false} tick={{ fill: '#888b7d', fontSize: 10 }} dy={10} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: '#888b7d', fontSize: 10 }} tickFormatter={(v) => `₹${v}`} />
          <Tooltip content={<PriceTooltip />} />
          <Area type="monotone" dataKey="price" stroke="#397659" strokeWidth={2.5} fill="url(#priceFill)" activeDot={{ r: 5, fill: '#d2b15c', stroke: '#fff', strokeWidth: 2 }} />
        </AreaChart></ResponsiveContainer></div><div className="mt-3 flex items-center gap-2 px-2 font-mono text-[9px] uppercase tracking-[.13em] text-muted-foreground"><span className="h-2 w-2 rounded-full bg-primary" />Recorded mandi price <span className="ml-auto">Sample dataset</span></div></div> : <EmptyState title="No prices in this view" detail={prices.length === 0 && (cropFilter || marketFilter) ? 'Try another crop or market filter, or add a new record.' : 'Add your first market rate to start building a useful history.'} actionLabel="Add a price record" onAction={startCreate} />}
      </section>
      <section className="rounded-xl border border-card-border bg-[#e9eddf] p-5 sm:p-6">
        <div className="mb-6 flex items-start justify-between"><div><div className="mb-2 flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[.16em] text-primary"><span className="h-1.5 w-1.5 rounded-full bg-primary" />Short-term outlook</div><h2 className="font-[var(--app-font-serif)] text-xl font-bold">Ask for an estimate</h2></div><div className="grid h-10 w-10 place-items-center rounded-full bg-[#d9e1d2] text-primary"><TrendingUp size={18} /></div></div>
        <p className="mb-5 text-xs leading-5 text-muted-foreground">Select a crop and mandi. Your estimate is generated from your saved market context.</p>
        <form onSubmit={requestForecast} className="space-y-3">
          <label className="block text-xs font-semibold">Crop<select data-testid="select-forecast-crop" value={forecastCrop} onChange={(e) => setForecastCrop(e.target.value)} required className="field mt-1.5 bg-card"><option value="">Choose crop</option>{(allCrops.length ? allCrops : ['Wheat', 'Soybean', 'Onion', 'Cotton']).map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="block text-xs font-semibold">Market<select data-testid="select-forecast-market" value={forecastMarket} onChange={(e) => setForecastMarket(e.target.value)} required className="field mt-1.5 bg-card"><option value="">Choose market</option>{(allMarkets.length ? allMarkets : ['Indore', 'Lasalgaon', 'Kota']).map((item) => <option key={item}>{item}</option>)}</select></label>
          {forecastError && <p data-testid="status-forecast-error" className="text-xs text-destructive">{forecastError}</p>}
          <button data-testid="button-request-forecast" disabled={makePrediction.isPending} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#264b3d] px-4 py-3 text-sm font-bold text-[#f3f0df] transition hover:bg-[#1e4034] disabled:opacity-60">{makePrediction.isPending ? <LoaderCircle className="animate-spin" size={16} /> : <TrendingUp size={16} />}{makePrediction.isPending ? 'Preparing estimate' : 'Request estimate'}<ArrowRight size={15} /></button>
        </form>
        <p className="mt-4 flex gap-2 border-t border-[#cbd5c6] pt-4 text-[10px] leading-4 text-[#5c695d]"><CircleAlert size={13} className="mt-0.5 shrink-0" />{disclaimer}</p>
        {savedPrediction && <PredictionPreview prediction={savedPrediction} />}
      </section>
    </div>
    <section className="mt-5 overflow-hidden rounded-xl border border-card-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6"><div><h2 className="font-[var(--app-font-serif)] text-lg font-bold">Recent price records</h2><p className="mt-1 text-xs text-muted-foreground">Your entries and clearly labeled sample records.</p></div><span className="font-mono text-[10px] text-muted-foreground">{prices.length} shown</span></div>
      {pricesQuery.isLoading ? <ListSkeleton /> : pricesQuery.isError ? <div className="p-8 text-center text-sm text-muted-foreground">Price records did not load. Use the retry control above.</div> : prices.length ? <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left"><thead><tr className="bg-secondary/45 font-mono text-[9px] uppercase tracking-[.14em] text-muted-foreground"><th className="px-6 py-3">Crop</th><th className="px-4 py-3">Market / location</th><th className="px-4 py-3">Rate</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Source</th><th className="px-5 py-3 text-right">Manage</th></tr></thead><tbody>{[...prices].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((item) => <tr data-testid={`row-price-${item.id}`} key={item.id} className="border-t border-border/75 transition hover:bg-secondary/25"><td className="px-6 py-4 font-semibold">{item.cropName}</td><td className="px-4 py-4"><div className="text-sm font-medium">{item.market}</div><div className="mt-0.5 text-[11px] text-muted-foreground">{item.location}</div></td><td className="px-4 py-4 font-mono text-sm font-medium">{currency(item.price)}<span className="ml-1 text-[10px] text-muted-foreground">/ {item.unit}</span></td><td className="px-4 py-4 text-xs text-muted-foreground">{dateLabel(item.date)}</td><td className="px-4 py-4"><span data-testid={`badge-source-${item.id}`} className={`rounded px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-[.1em] ${item.isDemo ? 'bg-[#f2ecd5] text-[#776333]' : 'bg-[#e0eee5] text-[#326049]'}`}>{item.isDemo ? 'Demo / sample' : 'User entry'}</span></td><td className="px-5 py-4"><div className="flex justify-end gap-1"><button data-testid={`button-edit-price-${item.id}`} onClick={() => startEdit(item)} className="rounded-md p-2 text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label={`Edit ${item.cropName}`}><Pencil size={15} /></button><button data-testid={`button-delete-price-${item.id}`} onClick={() => removePrice(item)} className="rounded-md p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label={`Delete ${item.cropName}`}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div> : <EmptyState title="Your price book is ready" detail="Add a mandi rate or start with one of the sample markets your account provides." actionLabel="Add a price record" onAction={startCreate} />}
    </section>
    <p className="mt-4 text-center text-[10px] text-muted-foreground">Prices are user-entered or DEMO/SAMPLE data. They are not live government data.</p>
    {formOpen && <Modal onClose={() => setFormOpen(false)} title={editing ? 'Edit price record' : 'Add price record'}><form onSubmit={savePrice} className="grid gap-4 sm:grid-cols-2">
      <label className="block text-xs font-semibold">Crop name<input data-testid="input-price-crop" value={cropName} onChange={(e) => setCropName(e.target.value)} required maxLength={100} className="field mt-1.5" placeholder="e.g. Soybean" /></label>
      <label className="block text-xs font-semibold">Market / mandi<input data-testid="input-price-market" value={market} onChange={(e) => setMarket(e.target.value)} required maxLength={150} className="field mt-1.5" placeholder="e.g. Indore" /></label>
      <label className="block text-xs font-semibold">Location<input data-testid="input-price-location" value={location} onChange={(e) => setLocation(e.target.value)} required maxLength={150} className="field mt-1.5" placeholder="District, state" /></label>
      <label className="block text-xs font-semibold">Price (₹)<input data-testid="input-price-value" type="number" min="0.01" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required className="field mt-1.5" placeholder="0.00" /></label>
      <label className="block text-xs font-semibold">Unit<input data-testid="input-price-unit" value={unit} onChange={(e) => setUnit(e.target.value)} required maxLength={50} className="field mt-1.5" placeholder="quintal" /></label>
      <label className="block text-xs font-semibold">Record date<input data-testid="input-price-date" type="date" value={recordDate} onChange={(e) => setRecordDate(e.target.value)} required className="field mt-1.5" /></label>
      {priceError && <p data-testid="status-price-error" className="sm:col-span-2 text-xs text-destructive">{priceError}</p>}
      <div className="mt-1 flex justify-end gap-2 sm:col-span-2"><button type="button" data-testid="button-cancel-price" onClick={() => setFormOpen(false)} className="rounded-lg border border-border px-4 py-2.5 text-sm font-semibold hover:bg-secondary">Cancel</button><button disabled={pending} data-testid="button-save-price" className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-60">{pending && <LoaderCircle size={15} className="animate-spin" />}{editing ? 'Save changes' : 'Add record'}</button></div>
    </form></Modal>}
  </div>;
}

function PredictionsPage() {
  const [, navigate] = useLocation();
  const query = useGetPredictions({ query: { queryKey: getGetPredictionsQueryKey() } });
  const predictions = [...(query.data ?? [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return <div className="fade-up">
    <div className="mb-8"><div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[.19em] text-primary"><span className="h-px w-7 bg-primary" />Saved estimates</div><h1 className="font-[var(--app-font-serif)] text-3xl font-bold tracking-[-.04em] sm:text-[38px]">Estimate history</h1><p className="mt-2 text-sm text-muted-foreground">A record of requested short-term crop market outlooks.</p></div>
    <div className="mb-6 flex items-start gap-3 rounded-xl border border-[#d7d0b8] bg-[#f2eedf] p-4 text-xs leading-5 text-[#625d4b]"><CircleAlert className="mt-0.5 shrink-0 text-[#8e7636]" size={17} /><div><strong className="text-[#4c4737]">{disclaimer}</strong><p>Estimates are not live prices or a substitute for local market checks. Review their factors and consider your own context.</p></div></div>
    {query.isLoading ? <div className="grid gap-4 md:grid-cols-2"><ChartSkeleton /><ChartSkeleton /></div> : query.isError ? <ErrorNotice message={textError(query.error)} onRetry={() => query.refetch()} /> : predictions.length ? <div className="grid gap-4 lg:grid-cols-2">{predictions.map((item) => <PredictionCard key={item.id} prediction={item} />)}</div> : <div className="rounded-xl border border-card-border bg-card"><EmptyState title="No saved estimates yet" detail="Request an estimate from your price overview. Each completed request will appear here." actionLabel="Go to price overview" onAction={() => navigate('/dashboard')} /></div>}
    <p className="mt-6 text-center text-[10px] text-muted-foreground">CropTrend estimates are decision support, not guarantees.</p>
  </div>;
}

function PredictionCard({ prediction }: { prediction: Prediction }) {
  const isRising = prediction.trend === 'Rising';
  const isFalling = prediction.trend === 'Falling';
  const Icon = isRising ? ArrowUpRight : isFalling ? ArrowDownRight : ArrowRight;
  return <article data-testid={`card-prediction-${prediction.id}`} className="rounded-xl border border-card-border bg-card p-5 sm:p-6">
    <div className="flex items-start justify-between gap-3"><div><span className="mb-2 inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[.13em] text-muted-foreground"><Clock3 size={11} />{prediction.timeHorizon}</span><h2 className="font-[var(--app-font-serif)] text-xl font-bold">{prediction.cropName}</h2><p className="mt-1 text-xs text-muted-foreground">{prediction.market} mandi · requested {dateLabel(prediction.createdAt)}</p></div>
      <div className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold ${isRising ? 'bg-[#e2eee2] text-[#376746]' : isFalling ? 'bg-[#f5e6de] text-[#a2533d]' : 'bg-[#e7e9dc] text-[#667047]'}`}><Icon size={15} />{prediction.trend}</div></div>
    <div className="my-5 grid grid-cols-2 gap-3"><div className="rounded-lg bg-secondary/55 p-3"><div className="font-mono text-[9px] uppercase tracking-[.13em] text-muted-foreground">Estimated price</div><div data-testid={`text-estimated-price-${prediction.id}`} className="mt-1 font-[var(--app-font-serif)] text-2xl font-bold">{currency(prediction.predictedPrice)}</div></div><div className="rounded-lg bg-secondary/55 p-3"><div className="font-mono text-[9px] uppercase tracking-[.13em] text-muted-foreground">Confidence</div><div className="mt-1 font-[var(--app-font-serif)] text-2xl font-bold">{prediction.confidence}<span className="text-sm">%</span></div></div></div>
    <p className="text-sm leading-6 text-foreground/80">{prediction.summary}</p>
    {prediction.factors.length > 0 && <div className="mt-4 border-t border-border pt-4"><p className="mb-2 font-mono text-[9px] font-bold uppercase tracking-[.13em] text-muted-foreground">Factors considered</p><ul className="space-y-1.5">{prediction.factors.map((factor, i) => <li key={`${prediction.id}-${i}`} className="flex items-start gap-2 text-xs leading-5 text-muted-foreground"><Check size={13} className="mt-1 shrink-0 text-primary" />{factor}</li>)}</ul></div>}
    <p className="mt-4 text-[10px] text-muted-foreground">{disclaimer}</p>
  </article>;
}

function PredictionPreview({ prediction }: { prediction: Prediction }) {
  return <div data-testid="panel-latest-estimate" className="mt-5 rounded-lg border border-[#c8d5c5] bg-[#f3f4eb] p-4">
    <div className="flex items-center justify-between"><div className="font-mono text-[9px] font-bold uppercase tracking-[.13em] text-primary">Latest estimate · {prediction.cropName}</div><span className="text-[10px] text-muted-foreground">{prediction.timeHorizon}</span></div>
    <div className="mt-2 flex items-end justify-between"><div><strong className="font-[var(--app-font-serif)] text-2xl">{currency(prediction.predictedPrice)}</strong><span className="ml-2 text-xs text-muted-foreground">{prediction.market}</span></div><span className="text-xs font-bold text-primary">{prediction.trend} · {prediction.confidence}%</span></div>
    <p className="mt-2 text-[10px] leading-4 text-[#5c695d]">{disclaimer}</p>
  </div>;
}

function Metric({ label, value, note, icon, loading }: { label: string; value: string | number; note: string; icon: ReactNode; loading: boolean }) {
  return <div className="rounded-xl border border-card-border bg-card p-4 sm:p-5"><div className="flex items-center justify-between"><span className="font-mono text-[9px] uppercase tracking-[.14em] text-muted-foreground">{label}</span><span className="text-primary">{icon}</span></div>{loading ? <div className="mt-4 h-8 w-24 animate-pulse rounded bg-secondary" /> : <div data-testid={`metric-${label.toLowerCase().replaceAll(' ', '-')}`} className="mt-3 font-[var(--app-font-serif)] text-[27px] font-bold tracking-tight">{value}</div>}<div className="mt-2 truncate text-[10px] text-muted-foreground">{note}</div></div>;
}

function PriceTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: CropPrice }> }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return <div className="rounded-lg border border-border bg-card px-3 py-2.5 shadow-lg"><div className="text-xs font-semibold">{item.cropName} · {item.market}</div><div className="mt-1 font-mono text-sm font-bold text-primary">{currency(item.price)} / {item.unit}</div><div className="mt-1 text-[10px] text-muted-foreground">{dateLabel(item.date)}</div></div>;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#17231d]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><section role="dialog" aria-modal="true" aria-label={title} className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-border bg-card p-5 shadow-2xl sm:rounded-2xl sm:p-7">
    <div className="mb-5 flex items-center justify-between"><div><div className="mb-1 font-mono text-[9px] uppercase tracking-[.16em] text-primary">Mandi price book</div><h2 className="font-[var(--app-font-serif)] text-xl font-bold">{title}</h2></div><button data-testid="button-close-modal" onClick={onClose} className="rounded-md p-2 text-muted-foreground hover:bg-secondary" aria-label="Close"><X size={18} /></button></div>{children}
  </section></div>;
}

function EmptyState({ title, detail, actionLabel, onAction }: { title: string; detail: string; actionLabel: string; onAction: () => void }) {
  return <div className="flex min-h-[220px] flex-col items-center justify-center px-6 py-10 text-center"><div className="mb-4 grid h-12 w-12 place-items-center rounded-full bg-secondary text-primary"><Sprout size={22} /></div><h3 className="font-[var(--app-font-serif)] text-lg font-bold">{title}</h3><p className="mt-2 max-w-sm text-xs leading-5 text-muted-foreground">{detail}</p><button data-testid="button-empty-action" onClick={onAction} className="mt-5 flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2.5 text-xs font-bold hover:bg-secondary">{actionLabel}<ArrowRight size={14} /></button></div>;
}

function ErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <div data-testid="status-data-error" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm"><div className="flex items-center gap-2 text-destructive"><CircleAlert size={17} />{message}</div><button data-testid="button-retry" onClick={onRetry} className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs font-semibold"><RefreshCw size={13} />Retry</button></div>;
}

function ChartSkeleton() {
  return <div className="animate-pulse rounded-xl border border-card-border bg-card p-6"><div className="h-4 w-36 rounded bg-secondary" /><div className="mt-6 h-[205px] rounded-lg bg-secondary/70" /><div className="mt-4 h-3 w-28 rounded bg-secondary" /></div>;
}

function ListSkeleton() {
  return <div className="space-y-4 p-6">{[0, 1, 2].map((row) => <div key={row} className="flex gap-6 animate-pulse"><div className="h-8 flex-1 rounded bg-secondary" /><div className="h-8 w-32 rounded bg-secondary" /><div className="h-8 w-24 rounded bg-secondary" /></div>)}</div>;
}

function LoadingScreen({ label }: { label: string }) {
  return <div data-testid="status-loading" className="grid min-h-[100dvh] place-items-center"><div className="w-full max-w-sm animate-pulse rounded-xl border border-border bg-card p-7"><div className="h-3 w-28 rounded bg-secondary" /><div className="mt-5 h-8 w-48 rounded bg-secondary" /><div className="mt-3 h-3 w-40 rounded bg-secondary" /><p className="mt-6 text-xs text-muted-foreground">{label}</p></div></div>;
}

function SessionError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <div className="grid min-h-[100dvh] place-items-center px-5"><div className="max-w-md rounded-xl border border-border bg-card p-7 text-center"><CircleAlert className="mx-auto text-destructive" /><h1 className="mt-4 font-[var(--app-font-serif)] text-xl font-bold">We couldn’t confirm this session</h1><p className="mt-2 text-sm text-muted-foreground">{message}</p><div className="mt-5 flex justify-center gap-2"><button data-testid="button-session-retry" onClick={onRetry} className="rounded-lg border border-border px-4 py-2 text-sm font-semibold">Try again</button><Link href="/" data-testid="link-session-login" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Sign in</Link></div></div></div>;
}

function NotFound() {
  return <div className="grid min-h-[100dvh] place-items-center p-6 text-center"><div><div className="font-mono text-xs uppercase tracking-[.2em] text-primary">CropTrend AI</div><h1 className="mt-3 font-[var(--app-font-serif)] text-3xl font-bold">Page not found</h1><Link href="/" data-testid="link-not-found-home" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">Back to sign in<ArrowRight size={15} /></Link></div></div>;
}

export default App;
