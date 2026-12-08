import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Download,
  Eye,
  EyeOff,
  FolderKanban,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  Search,
  Settings as SettingsIcon,
  ShoppingCart,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  FALLBACK_WATCH_PHOTO,
  formatPKR,
  getEffectivePrice,
  normalizeWhatsAppDigits,
} from '../data/watches';
import {
  CategoryItem,
  CustomerOrder,
  OrderStatus,
  StoreSettings,
  WatchProduct,
} from '../types/watch';
import { WatchPhoto } from './WatchPhoto';

type AdminTab = 'overview' | 'products' | 'categories' | 'orders' | 'timer' | 'settings';

interface AdminPanelProps {
  onBackToStore: () => void;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

function isoToDatetimeLocal(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function formatOrderTimestamp(createdAt: unknown): string {
  if (!createdAt) return 'Just now';
  if (typeof createdAt === 'string') {
    const d = new Date(createdAt);
    return Number.isNaN(d.getTime()) ? 'Recent' : d.toLocaleString();
  }
  if (
    typeof createdAt === 'object' &&
    createdAt !== null &&
    'toDate' in createdAt &&
    typeof (createdAt as { toDate: () => Date }).toDate === 'function'
  ) {
    return (createdAt as { toDate: () => Date }).toDate().toLocaleString();
  }
  return 'Recent';
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ onBackToStore }) => {
  const {
    products,
    categories,
    orders,
    settings,
    usingStarterCatalog,
    usingStarterCategories,
    firebaseReady,
    authReady,
    user,
    isAdmin,
    isFirebaseAdmin,
    adminAccountId,
    needsAdminSetup,
    setupAdminAccount,
    loginWithAdminId,
    loginWithGoogle,
    logout,
    seedStarterCatalog,
    saveProduct,
    deleteProduct,
    saveCategory,
    deleteCategory,
    updateOrderStatus,
    deleteOrder,
    saveSettings,
    uploadProductImage,
    hasServerSession,
    downloadWebsiteZip,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Auth form state
  const [adminIdInput, setAdminIdInput] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Global feedback toast/banner
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Products management state
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('All');
  const [editingProduct, setEditingProduct] = useState<WatchProduct | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);

  // Categories management state
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);

  // Orders filter
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');

  // Delete confirmation modal
  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'product' | 'category' | 'order';
    id: string;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Sale Timer local draft
  const [timerDraft, setTimerDraft] = useState({
    saleEnabled: settings.saleEnabled,
    saleMessage: settings.saleMessage,
    saleEndLocal: isoToDatetimeLocal(settings.saleEndIso),
  });
  const [savingTimer, setSavingTimer] = useState(false);

  // Settings local draft
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Sync drafts when switching tabs
  const openTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setErrorBanner(null);
    if (tab === 'timer') {
      setTimerDraft({
        saleEnabled: settings.saleEnabled,
        saleMessage: settings.saleMessage,
        saleEndLocal: isoToDatetimeLocal(settings.saleEndIso),
      });
    }
    if (tab === 'settings') {
      setSettingsDraft(settings);
    }
  };

  const notify = (msg: string) => {
    setErrorBanner(null);
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (needsAdminSetup) {
        await setupAdminAccount(adminIdInput, password);
      } else {
        await loginWithAdminId(adminIdInput, password);
      }
      setPassword('');
    } catch (err: unknown) {
      setAuthError((err as Error)?.message || 'Authentication failed. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await loginWithGoogle();
    } catch (err: unknown) {
      setAuthError((err as Error)?.message || 'Google sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSeedStarter = async () => {
    setSeeding(true);
    setErrorBanner(null);
    try {
      await seedStarterCatalog();
      notify('Published starter 20 watches, 12 categories & store settings to Firestore.');
    } catch (err: unknown) {
      setErrorBanner((err as Error)?.message || 'Failed to publish starter catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      if (confirmDelete.type === 'product') {
        await deleteProduct(confirmDelete.id);
        notify(`Removed "${confirmDelete.label}".`);
      } else if (confirmDelete.type === 'category') {
        await deleteCategory(confirmDelete.id);
        notify(`Removed category "${confirmDelete.label}".`);
      } else {
        await deleteOrder(confirmDelete.id);
        notify(`Deleted order ${confirmDelete.label}.`);
      }
      setConfirmDelete(null);
    } catch (err: unknown) {
      setErrorBanner((err as Error)?.message || 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  };

  // KPI calculations
  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'Cancelled')
        .reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    [orders]
  );

  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'Pending').length,
    [orders]
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      const catMatch =
        productCategoryFilter === 'All' || p.category === productCategoryFilter;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.series || '').toLowerCase().includes(q)
      );
    });
  }, [products, productSearch, productCategoryFilter]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'All') return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  // Loading auth state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#062B22] text-[#FAF6EC] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-[#D4AF37]" />
          <p className="text-xs uppercase tracking-[0.26em] text-[#F4DC8A]">
            Verifying Session
          </p>
        </div>
      </div>
    );
  }

  // Unauthenticated / First-run setup gate
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#062B22] text-[#FAF6EC] flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
        <div className="absolute -top-32 left-1/4 w-96 h-96 rounded-full bg-[#D4AF37]/12 blur-[130px] pointer-events-none" />
        <div className="absolute -bottom-32 right-1/4 w-96 h-96 rounded-full bg-[#0B4A3A]/70 blur-[130px] pointer-events-none" />

        <div className="relative w-full max-w-md bg-[#0B4A3A]/60 backdrop-blur-md border border-[#D4AF37]/35 rounded-sm p-7 sm:p-9 shadow-[0_24px_60px_rgba(6,43,34,0.55)]">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[#F4DC8A] hover:text-[#FAF6EC] mb-6 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Storefront</span>
          </button>

          <div className="text-center mb-7">
            <div className="w-12 h-12 rounded-sm bg-gold-gradient text-[#062B22] flex items-center justify-center mx-auto mb-4">
              <Lock className="w-5 h-5" />
            </div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-[#D4AF37]">
              {settings.storeName || 'ELZORIA'} Atelier
            </p>
            <h1 className="font-serif-luxury text-3xl font-semibold text-[#FAF6EC] mt-1">
              {needsAdminSetup ? 'Set Up Admin Access' : 'Admin Sign In'}
            </h1>
            <p className="mt-2 text-xs text-[#FAF6EC]/75">
              {needsAdminSetup
                ? 'Choose your Admin ID and Password to lock the panel and manage watches, categories, sales, orders, and site settings.'
                : 'Sign in with your Admin ID and Password for full access to manage the ELZORIA storefront.'}
            </p>
          </div>

          {user && !isFirebaseAdmin && (
            <div className="mb-4 p-3 rounded-sm bg-[#062B22]/75 border border-[#D4AF37]/35 text-xs text-[#FAF6EC]/85 flex items-center justify-between gap-2">
              <span className="truncate">
                Signed in as {user.email} (not an admin).
              </span>
              <button
                type="button"
                onClick={() => logout()}
                className="shrink-0 text-[#F4DC8A] underline cursor-pointer"
              >
                Sign out
              </button>
            </div>
          )}

          {authError && (
            <div className="mb-5 p-3.5 rounded-sm bg-[#A61E22]/25 border border-[#A61E22] text-xs text-[#FAF6EC] leading-relaxed">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminAuthSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-id"
                className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F4DC8A] mb-1.5"
              >
                {needsAdminSetup ? 'Create Admin ID' : 'Admin ID'}
              </label>
              <input
                id="admin-id"
                type="text"
                required
                minLength={3}
                maxLength={60}
                autoComplete="username"
                value={adminIdInput}
                onChange={(e) => setAdminIdInput(e.target.value)}
                placeholder="Enter Admin ID"
                className="w-full px-3.5 py-2.5 bg-[#062B22]/80 border border-[#D4AF37]/30 rounded-sm text-sm text-[#FAF6EC] placeholder-[#FAF6EC]/40 focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F4DC8A] mb-1.5"
              >
                {needsAdminSetup ? 'Create Password' : 'Password'}
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  maxLength={128}
                  autoComplete={needsAdminSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-3.5 pr-10 py-2.5 bg-[#062B22]/80 border border-[#D4AF37]/30 rounded-sm text-sm text-[#FAF6EC] placeholder-[#FAF6EC]/40 focus:outline-none focus:border-[#D4AF37]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#FAF6EC]/65 hover:text-[#D4AF37] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 px-4 bg-gold-gradient bg-gold-gradient-hover text-[#062B22] text-xs font-bold uppercase tracking-[0.18em] rounded-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-60"
            >
              {authLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <span>
                  {needsAdminSetup ? 'Save Admin & Open Panel' : 'Open Admin Panel'}
                </span>
              )}
            </button>
          </form>

          <div className="relative my-6 flex items-center justify-center">
            <span className="h-[1px] flex-1 bg-white/15" />
            <span className="px-3 text-[10px] uppercase tracking-[0.22em] text-[#FAF6EC]/60">
              Or Google Sign-In
            </span>
            <span className="h-[1px] flex-1 bg-white/15" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={authLoading}
            className="w-full py-3 border border-[#D4AF37]/70 hover:bg-[#D4AF37] text-[#F4DC8A] hover:text-[#062B22] text-xs font-semibold uppercase tracking-[0.18em] rounded-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

  // Authorized Admin Dashboard
  const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: `Products (${products.length})`, icon: Package },
    { id: 'categories', label: `Categories (${categories.length})`, icon: FolderKanban },
    { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingCart },
    { id: 'timer', label: 'Sale Timer', icon: Clock },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen bg-[#FAF6EC] text-[#1B1B1B]">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 bg-[#062B22] text-[#FAF6EC] border-b border-[#D4AF37]/30 px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-[#D4AF37]/40 hover:border-[#D4AF37] text-xs font-semibold uppercase tracking-[0.14em] text-[#F4DC8A] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </button>
            <div>
              <span className="font-serif-luxury text-lg sm:text-xl font-bold tracking-[0.22em] text-[#D4AF37]">
                {settings.storeName || 'ELZORIA'}
              </span>
              <span className="ml-2 text-[11px] uppercase tracking-[0.18em] text-[#FAF6EC]/70">
                Admin Suite
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="hidden md:inline text-xs text-[#FAF6EC]/80">
              {adminAccountId ? `Admin: ${adminAccountId}` : user?.email || 'Admin'}
            </span>
            <button
              type="button"
              onClick={async () => {
                try {
                  await downloadWebsiteZip();
                  notify('Downloading elzoria-website.zip...');
                } catch (err: unknown) {
                  setErrorBanner(
                    (err as Error)?.message ||
                      'Please sign in with Admin ID & Password to download the ZIP.'
                  );
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-gold-gradient hover:brightness-105 text-[#062B22] text-xs font-bold uppercase tracking-[0.12em] transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download ZIP</span>
            </button>
            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#0B4A3A] hover:bg-[#A61E22] text-[#FAF6EC] text-xs font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-[230px_1fr] gap-8">
        {/* Sidebar / Mobile Tabs */}
        <aside>
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openTab(item.id)}
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-sm text-xs font-semibold uppercase tracking-[0.12em] whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#062B22] text-[#F4DC8A] shadow-sm'
                      : 'bg-[#EFE7D4]/70 hover:bg-[#EFE7D4] text-[#1B1B1B]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 text-[#D4AF37]" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="hidden lg:block mt-6 p-4 rounded-sm bg-[#EFE7D4] border border-[#062B22]/10 text-xs space-y-1.5">
            <p className="font-semibold text-[#062B22] uppercase tracking-[0.12em]">
              Persistence Sync
            </p>
            <p className="text-[#1B1B1B]/75">
              {isFirebaseAdmin && firebaseReady
                ? 'Synced with Store Server & Firebase Cloud.'
                : 'Synced with ELZORIA Store Server.'}
            </p>
          </div>
        </aside>

        {/* Active View Panel */}
        <section className="min-w-0 space-y-6">
          {statusMessage && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-sm bg-[#062B22] text-[#FAF6EC] border border-[#D4AF37] text-xs font-medium">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#D4AF37]" />
                <span>{statusMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                className="text-[#FAF6EC]/70 hover:text-[#FAF6EC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {errorBanner && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-sm bg-[#A61E22] text-[#FAF6EC] text-xs font-medium">
              <span>{errorBanner}</span>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                className="cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {(usingStarterCatalog || usingStarterCategories) && (
                <div className="p-5 sm:p-6 rounded-sm bg-[#062B22] text-[#FAF6EC] border border-[#D4AF37]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#D4AF37] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>Initial Database Setup</span>
                    </p>
                    <p className="mt-1.5 text-sm text-[#FAF6EC]/85">
                      Your storefront is showing the starter catalog ({DEFAULT_PRODUCTS.length}{' '}
                      watches &amp; {DEFAULT_CATEGORIES.length} categories). Publish them to
                      Firestore to customize and persist everything live.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSeedStarter}
                    disabled={seeding}
                    className="shrink-0 px-5 py-3 bg-gold-gradient bg-gold-gradient-hover text-[#062B22] text-xs font-bold uppercase tracking-[0.16em] rounded-sm cursor-pointer disabled:opacity-60"
                  >
                    {seeding ? 'Publishing...' : 'Publish Starter Catalog'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <KpiCard label="Total Products" value={String(products.length)} sub={`${products.filter((p) => p.visible).length} visible`} />
                <KpiCard label="Total Orders" value={String(orders.length)} sub="All time" />
                <KpiCard label="Pending Orders" value={String(pendingOrdersCount)} sub="Awaiting confirmation" highlight={pendingOrdersCount > 0} />
                <KpiCard label="Total Revenue" value={formatPKR(totalRevenue)} sub="Excluding cancelled" />
              </div>

              {hasServerSession && (
                <div className="p-5 rounded-sm bg-[#EFE7D4] border border-[#062B22]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#062B22]">
                      Export Full Website Package
                    </p>
                    <p className="mt-1 text-xs text-[#1B1B1B]/75">
                      Download the complete ELZORIA source code, 120-watch catalog, all studio watch photos, and server configuration as a single ZIP archive.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await downloadWebsiteZip();
                        notify('Downloading elzoria-website.zip...');
                      } catch (err: unknown) {
                        setErrorBanner((err as Error)?.message || 'Export failed.');
                      }
                    }}
                    className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 bg-[#062B22] hover:bg-[#0B4A3A] text-[#F4DC8A] text-xs font-bold uppercase tracking-[0.16em] rounded-sm cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Website ZIP</span>
                  </button>
                </div>
              )}

              <div className="bg-[#EFE7D4]/60 border border-[#062B22]/12 rounded-sm p-5 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-serif-luxury text-xl font-semibold text-[#062B22]">
                    Recent Orders
                  </h2>
                  <button
                    type="button"
                    onClick={() => openTab('orders')}
                    className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0B4A3A] hover:text-[#062B22] cursor-pointer"
                  >
                    Manage All Orders
                  </button>
                </div>

                {orders.length === 0 ? (
                  <p className="text-sm text-[#1B1B1B]/70">
                    No customer orders recorded yet. Orders submitted via the cart drawer will
                    appear here in real time.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {orders.slice(0, 5).map((ord) => (
                      <div
                        key={ord.id}
                        className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-sm bg-[#FAF6EC] border border-[#062B22]/10"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#062B22]">
                            {ord.orderNumber} — {ord.fullName}
                          </p>
                          <p className="text-xs text-[#1B1B1B]/70">
                            {ord.city} · {ord.phone}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-bold text-[#062B22] tabular-nums">
                            {formatPKR(ord.total)}
                          </span>
                          <StatusPill status={ord.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PRODUCTS TAB */}
          {activeTab === 'products' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-serif-luxury text-2xl font-semibold text-[#062B22]">
                  Watch Catalog
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct({
                      id: '',
                      name: '',
                      category: categories[0]?.slug || 'Men',
                      series: 'Heritage',
                      price: 18500,
                      salePrice: null,
                      description: '',
                      badge: 'New',
                      inStock: true,
                      visible: true,
                      featured: false,
                      images: [FALLBACK_WATCH_PHOTO],
                      specs: {
                        caseSize: '40 mm',
                        movement: 'Swiss Quartz',
                        crystal: 'Sapphire Crystal',
                        waterResistance: '50 Meters',
                        strap: 'Stainless Steel / Leather',
                      },
                    });
                    setProductModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gold-gradient bg-gold-gradient-hover text-[#062B22] text-xs font-bold uppercase tracking-[0.16em] rounded-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Watch</span>
                </button>
              </div>

              {/* Search & Filter */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#1B1B1B]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search watches by name, category, series..."
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#062B22]/15 rounded-sm text-sm focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <select
                  value={productCategoryFilter}
                  onChange={(e) => setProductCategoryFilter(e.target.value)}
                  className="px-3.5 py-2.5 bg-white border border-[#062B22]/15 rounded-sm text-xs font-medium text-[#1B1B1B]"
                >
                  <option value="All">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Product List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredProducts.map((product) => {
                  const effective = getEffectivePrice(product);
                  const hasSale =
                    typeof product.salePrice === 'number' &&
                    product.salePrice > 0 &&
                    product.salePrice < product.price;
                  return (
                    <div
                      key={product.id}
                      className="flex gap-4 p-4 rounded-sm bg-white border border-[#062B22]/12 shadow-xs"
                    >
                      <div className="w-24 shrink-0 rounded-sm overflow-hidden">
                        <WatchPhoto
                          src={product.images[0]}
                          alt={product.name}
                          aspectClass="aspect-[4/5]"
                        />
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B4A3A]">
                              {product.category}
                            </p>
                            <div className="flex items-center gap-1">
                              {product.featured && (
                                <span
                                  title="Featured"
                                  className="px-1.5 py-0.5 rounded-sm bg-[#D4AF37]/20 text-[#062B22] text-[10px] font-bold"
                                >
                                  ★
                                </span>
                              )}
                              {!product.visible && (
                                <span className="px-1.5 py-0.5 rounded-sm bg-[#1B1B1B]/10 text-[#1B1B1B] text-[10px] font-semibold">
                                  Hidden
                                </span>
                              )}
                              {!product.inStock && (
                                <span className="px-1.5 py-0.5 rounded-sm bg-[#A61E22]/15 text-[#A61E22] text-[10px] font-semibold">
                                  Sold Out
                                </span>
                              )}
                            </div>
                          </div>

                          <h3 className="font-serif-luxury text-base font-semibold text-[#062B22] truncate mt-0.5">
                            {product.name}
                          </h3>

                          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
                            <span className="text-sm font-bold text-[#062B22]">
                              {formatPKR(effective)}
                            </span>
                            {hasSale && (
                              <span className="text-xs text-[#1B1B1B]/50 line-through">
                                {formatPKR(product.price)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-[#062B22]/10 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(product);
                              setProductModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm bg-[#EFE7D4] hover:bg-[#D4AF37] text-[#062B22] text-[11px] font-semibold cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={async () => {
                              await saveProduct({ ...product, visible: !product.visible });
                              notify(
                                `${product.name} is now ${
                                  !product.visible ? 'visible' : 'hidden'
                                }.`
                              );
                            }}
                            className="px-2.5 py-1.5 rounded-sm border border-[#062B22]/15 hover:border-[#062B22] text-[11px] font-medium cursor-pointer"
                          >
                            {product.visible ? 'Hide' : 'Show'}
                          </button>

                          <button
                            type="button"
                            onClick={async () => {
                              await saveProduct({ ...product, inStock: !product.inStock });
                              notify(
                                `${product.name} marked ${
                                  !product.inStock ? 'in stock' : 'out of stock'
                                }.`
                              );
                            }}
                            className="px-2.5 py-1.5 rounded-sm border border-[#062B22]/15 hover:border-[#062B22] text-[11px] font-medium cursor-pointer"
                          >
                            {product.inStock ? 'Mark Sold Out' : 'Restock'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                type: 'product',
                                id: product.id,
                                label: product.name,
                              })
                            }
                            aria-label={`Delete ${product.name}`}
                            className="ml-auto p-1.5 rounded-sm text-[#A61E22] hover:bg-[#A61E22]/10 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* CATEGORIES TAB */}
          {activeTab === 'categories' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-serif-luxury text-2xl font-semibold text-[#062B22]">
                  Watch Categories
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory({
                      id: '',
                      name: '',
                      slug: '',
                      subtitle: '',
                      image: FALLBACK_WATCH_PHOTO,
                      order: categories.length + 1,
                    });
                    setCategoryModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gold-gradient bg-gold-gradient-hover text-[#062B22] text-xs font-bold uppercase tracking-[0.16em] rounded-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Category</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="rounded-sm bg-white border border-[#062B22]/12 overflow-hidden flex flex-col"
                  >
                    <div className="relative h-40 overflow-hidden bg-[#062B22]">
                      <img
                        src={cat.image || FALLBACK_WATCH_PHOTO}
                        alt={cat.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-sm bg-[#062B22]/85 text-[#F4DC8A] text-[10px] font-bold tabular-nums">
                        #{cat.order}
                      </span>
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-serif-luxury text-lg font-semibold text-[#062B22]">
                          {cat.name}
                        </h3>
                        <p className="text-xs text-[#1B1B1B]/65 mt-0.5">
                          {cat.subtitle || cat.slug}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#062B22]/10 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategory(cat);
                            setCategoryModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm bg-[#EFE7D4] hover:bg-[#D4AF37] text-[#062B22] text-xs font-semibold cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              type: 'category',
                              id: cat.id,
                              label: cat.name,
                            })
                          }
                          aria-label={`Delete category ${cat.name}`}
                          className="ml-auto p-1.5 rounded-sm text-[#A61E22] hover:bg-[#A61E22]/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-serif-luxury text-2xl font-semibold text-[#062B22]">
                  Customer Orders
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {(['All', ...ORDER_STATUSES] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setOrderStatusFilter(status)}
                      className={`px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer ${
                        orderStatusFilter === status
                          ? 'bg-[#062B22] text-[#F4DC8A]'
                          : 'bg-[#EFE7D4] text-[#1B1B1B]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="p-10 text-center bg-white border border-[#062B22]/12 rounded-sm">
                  <p className="font-serif-luxury text-xl text-[#062B22]">
                    No orders in this status
                  </p>
                  <p className="mt-1 text-xs text-[#1B1B1B]/65">
                    Orders placed by shoppers are stored directly in Firestore.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((order: CustomerOrder) => {
                    const waDigits = normalizeWhatsAppDigits(order.phone);
                    const waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(
                      `Hello ${order.fullName}, thank you for ordering from ${
                        settings.storeName || 'ELZORIA'
                      }. Your order ${order.orderNumber} (${formatPKR(
                        order.total
                      )}) is currently ${order.status}.`
                    )}`;

                    return (
                      <div
                        key={order.id}
                        className="p-5 rounded-sm bg-white border border-[#062B22]/12 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#062B22]/10 pb-3">
                          <div>
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="font-serif-luxury text-lg font-bold text-[#062B22]">
                                {order.orderNumber}
                              </span>
                              <StatusPill status={order.status} />
                            </div>
                            <p className="text-xs text-[#1B1B1B]/60 mt-0.5">
                              {formatOrderTimestamp(order.createdAt)}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5">
                            <select
                              aria-label={`Order status for ${order.orderNumber}`}
                              value={order.status}
                              onChange={async (e) => {
                                const next = e.target.value as OrderStatus;
                                await updateOrderStatus(order.id, next);
                                notify(`Order ${order.orderNumber} updated to ${next}.`);
                              }}
                              className="px-3 py-1.5 rounded-sm border border-[#062B22]/25 bg-[#FAF6EC] text-xs font-semibold text-[#062B22]"
                            >
                              {ORDER_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>

                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#062B22] hover:bg-[#0B4A3A] text-[#FAF6EC] text-xs font-semibold"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-[#D4AF37]" />
                              <span>WhatsApp</span>
                            </a>

                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  type: 'order',
                                  id: order.id,
                                  label: order.orderNumber,
                                })
                              }
                              aria-label={`Delete order ${order.orderNumber}`}
                              className="p-1.5 rounded-sm text-[#A61E22] hover:bg-[#A61E22]/10 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div className="space-y-1">
                            <p className="font-semibold uppercase tracking-[0.14em] text-[#0B4A3A]">
                              Customer Details
                            </p>
                            <p className="text-sm font-semibold text-[#1B1B1B]">
                              {order.fullName}
                            </p>
                            <p className="text-[#1B1B1B]/80 tabular-nums">{order.phone}</p>
                            <p className="text-[#1B1B1B]/80">
                              {order.address}, {order.city}
                            </p>
                            {order.notes && (
                              <p className="text-[#1B1B1B]/70 italic">Note: {order.notes}</p>
                            )}
                          </div>

                          <div className="space-y-1.5">
                            <p className="font-semibold uppercase tracking-[0.14em] text-[#0B4A3A]">
                              Items Ordered
                            </p>
                            {order.items.map((item, idx) => (
                              <div
                                key={`${item.productId}-${idx}`}
                                className="flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="truncate">
                                  {item.name} × {item.quantity}
                                </span>
                                <span className="font-semibold tabular-nums shrink-0">
                                  {formatPKR(item.price * item.quantity)}
                                </span>
                              </div>
                            ))}
                            <div className="pt-2 border-t border-[#062B22]/10 flex items-center justify-between font-bold text-sm text-[#062B22]">
                              <span>Order Total (COD)</span>
                              <span className="tabular-nums">{formatPKR(order.total)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SALE TIMER TAB */}
          {activeTab === 'timer' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingTimer(true);
                try {
                  const parsed = timerDraft.saleEndLocal
                    ? new Date(timerDraft.saleEndLocal)
                    : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
                  await saveSettings({
                    saleEnabled: timerDraft.saleEnabled,
                    saleMessage: timerDraft.saleMessage,
                    saleEndIso: parsed.toISOString(),
                  });
                  notify('Sale timer configuration updated live.');
                } catch (err: unknown) {
                  setErrorBanner((err as Error)?.message || 'Failed to update timer.');
                } finally {
                  setSavingTimer(false);
                }
              }}
              className="bg-white border border-[#062B22]/12 rounded-sm p-6 space-y-5 max-w-2xl"
            >
              <div>
                <h2 className="font-serif-luxury text-2xl font-semibold text-[#062B22]">
                  Top Sale Countdown Bar
                </h2>
                <p className="text-xs text-[#1B1B1B]/70 mt-1">
                  Controls the sticky gold countdown strip above the navigation bar. When the
                  timer hits zero, it displays &ldquo;Sale Ended&rdquo; and hides automatically.
                </p>
              </div>

              <label className="flex items-center gap-3 p-3.5 rounded-sm bg-[#FAF6EC] border border-[#062B22]/12 cursor-pointer">
                <input
                  type="checkbox"
                  checked={timerDraft.saleEnabled}
                  onChange={(e) =>
                    setTimerDraft((d) => ({ ...d, saleEnabled: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#062B22]"
                />
                <span className="text-sm font-semibold text-[#062B22]">
                  Enable Top Sale Timer Bar on Storefront
                </span>
              </label>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1.5">
                  Banner Message
                </label>
                <input
                  type="text"
                  required
                  value={timerDraft.saleMessage}
                  onChange={(e) =>
                    setTimerDraft((d) => ({ ...d, saleMessage: e.target.value }))
                  }
                  placeholder="ATELIER CELEBRATION — SALE ENDS IN"
                  className="w-full px-3.5 py-2.5 bg-[#FAF6EC] border border-[#062B22]/15 rounded-sm text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1.5">
                  Sale End Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={timerDraft.saleEndLocal}
                  onChange={(e) =>
                    setTimerDraft((d) => ({ ...d, saleEndLocal: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FAF6EC] border border-[#062B22]/15 rounded-sm text-sm"
                />
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[
                    { label: '+24 Hours', ms: 24 * 60 * 60 * 1000 },
                    { label: '+3 Days', ms: 3 * 24 * 60 * 60 * 1000 },
                    { label: '+7 Days', ms: 7 * 24 * 60 * 60 * 1000 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setTimerDraft((d) => ({
                          ...d,
                          saleEndLocal: isoToDatetimeLocal(
                            new Date(Date.now() + preset.ms).toISOString()
                          ),
                        }))
                      }
                      className="px-3 py-1 rounded-sm bg-[#EFE7D4] hover:bg-[#D4AF37] text-xs font-semibold text-[#062B22] cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingTimer}
                className="px-6 py-3 bg-gold-gradient bg-gold-gradient-hover text-[#062B22] text-xs font-bold uppercase tracking-[0.18em] rounded-sm cursor-pointer disabled:opacity-60"
              >
                {savingTimer ? 'Saving...' : 'Save Sale Timer'}
              </button>
            </form>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingSettings(true);
                try {
                  await saveSettings(settingsDraft);
                  notify('Storefront settings saved to Firestore.');
                } catch (err: unknown) {
                  setErrorBanner((err as Error)?.message || 'Failed to save settings.');
                } finally {
                  setSavingSettings(false);
                }
              }}
              className="bg-white border border-[#062B22]/12 rounded-sm p-6 space-y-5 max-w-2xl"
            >
              <div>
                <h2 className="font-serif-luxury text-2xl font-semibold text-[#062B22]">
                  Storefront &amp; Contact Settings
                </h2>
                <p className="text-xs text-[#1B1B1B]/70 mt-1">
                  Updates apply immediately across the navigation, hero, WhatsApp checkout, and
                  footer.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1.5">
                    Store Name
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsDraft.storeName}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, storeName: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 bg-[#FAF6EC] border border-[#062B22]/15 rounded-sm text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1.5">
                    Hero Tagline
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsDraft.heroTagline}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, heroTagline: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 bg-[#FAF6EC] border border-[#062B22]/15 rounded-sm text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1.5">
                  Hero Background Video URL (.mp4)
                </label>
                <input
                  type="url"
                  value={settingsDraft.heroVideoUrl}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, heroVideoUrl: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FAF6EC] border border-[#062B22]/15 rounded-sm text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1.5">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsDraft.whatsappNumber}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, whatsappNumber: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 bg-[#FAF6EC] border border-[#062B22]/15 rounded-sm text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1.5">
                    Display Phone Number
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsDraft.phoneNumber}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, phoneNumber: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 bg-[#FAF6EC] border border-[#062B22]/15 rounded-sm text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1.5">
                    Instagram URL
                  </label>
                  <input
                    type="url"
                    value={settingsDraft.instagramUrl}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, instagramUrl: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 bg-[#FAF6EC] border border-[#062B22]/15 rounded-sm text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1.5">
                    Facebook URL
                  </label>
                  <input
                    type="url"
                    value={settingsDraft.facebookUrl}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, facebookUrl: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 bg-[#FAF6EC] border border-[#062B22]/15 rounded-sm text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="px-6 py-3 bg-gold-gradient bg-gold-gradient-hover text-[#062B22] text-xs font-bold uppercase tracking-[0.18em] rounded-sm cursor-pointer disabled:opacity-60"
              >
                {savingSettings ? 'Saving...' : 'Save Settings'}
              </button>
            </form>
          )}
        </section>
      </div>

      {/* Add / Edit Product Modal */}
      {productModalOpen && editingProduct && (
        <ProductEditorModal
          initial={editingProduct}
          categories={categories}
          onClose={() => {
            setProductModalOpen(false);
            setEditingProduct(null);
          }}
          onUploadImage={uploadProductImage}
          onSave={async (prod) => {
            await saveProduct(prod);
            setProductModalOpen(false);
            setEditingProduct(null);
            notify(`Saved "${prod.name}".`);
          }}
        />
      )}

      {/* Add / Edit Category Modal */}
      {categoryModalOpen && editingCategory && (
        <CategoryEditorModal
          initial={editingCategory}
          onClose={() => {
            setCategoryModalOpen(false);
            setEditingCategory(null);
          }}
          onUploadImage={uploadProductImage}
          onSave={async (cat) => {
            await saveCategory(cat);
            setCategoryModalOpen(false);
            setEditingCategory(null);
            notify(`Saved category "${cat.name}".`);
          }}
        />
      )}

      {/* Custom Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-[#062B22]/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-[#FAF6EC] text-[#1B1B1B] border border-[#D4AF37] rounded-sm p-6 shadow-2xl">
            <h3 className="font-serif-luxury text-xl font-semibold text-[#062B22]">
              Confirm Deletion
            </h3>
            <p className="mt-2 text-sm text-[#1B1B1B]/80">
              Permanently remove{' '}
              <span className="font-semibold text-[#062B22]">{confirmDelete.label}</span>? This
              cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                disabled={deleting}
                className="px-4 py-2 rounded-sm border border-[#062B22]/25 text-xs font-semibold text-[#062B22] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-2 rounded-sm bg-[#A61E22] hover:bg-[#8a171a] text-[#FAF6EC] text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* --- Helper Subcomponents --- */

const KpiCard: React.FC<{
  label: string;
  value: string;
  sub: string;
  highlight?: boolean;
}> = ({ label, value, sub, highlight }) => (
  <div
    className={`p-5 rounded-sm border ${
      highlight
        ? 'bg-[#062B22] text-[#FAF6EC] border-[#D4AF37]'
        : 'bg-white text-[#1B1B1B] border-[#062B22]/12'
    }`}
  >
    <p
      className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${
        highlight ? 'text-[#D4AF37]' : 'text-[#0B4A3A]'
      }`}
    >
      {label}
    </p>
    <p className="mt-2 font-serif-luxury text-2xl sm:text-3xl font-bold tabular-nums">
      {value}
    </p>
    <p className={`mt-1 text-xs ${highlight ? 'text-[#FAF6EC]/75' : 'text-[#1B1B1B]/60'}`}>
      {sub}
    </p>
  </div>
);

const StatusPill: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const styles: Record<OrderStatus, string> = {
    Pending: 'bg-[#D4AF37]/20 text-[#062B22] border-[#D4AF37]/50',
    Confirmed: 'bg-[#0B4A3A]/15 text-[#062B22] border-[#0B4A3A]/35',
    Shipped: 'bg-[#062B22] text-[#F4DC8A] border-[#062B22]',
    Delivered: 'bg-[#0B4A3A] text-[#FAF6EC] border-[#0B4A3A]',
    Cancelled: 'bg-[#A61E22]/15 text-[#A61E22] border-[#A61E22]/35',
  };
  return (
    <span
      className={`inline-block px-2.5 py-0.5 rounded-sm border text-[11px] font-bold uppercase tracking-wider ${styles[status]}`}
    >
      {status}
    </span>
  );
};

const ProductEditorModal: React.FC<{
  initial: WatchProduct;
  categories: CategoryItem[];
  onClose: () => void;
  onUploadImage: (file: File) => Promise<string>;
  onSave: (prod: WatchProduct) => Promise<void>;
}> = ({ initial, categories, onClose, onUploadImage, onSave }) => {
  const [form, setForm] = useState<WatchProduct>(initial);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files.slice(0, 6)) {
        const url = await onUploadImage(file);
        uploadedUrls.push(url);
      }
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...uploadedUrls].slice(0, 8),
      }));
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await onSave({
        ...form,
        images:
          form.images.length > 0 ? form.images : [FALLBACK_WATCH_PHOTO],
      });
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Failed to save watch.');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#062B22]/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl bg-[#FAF6EC] text-[#1B1B1B] border border-[#D4AF37]/45 rounded-sm shadow-2xl overflow-hidden my-8"
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#062B22] text-[#FAF6EC]">
          <h3 className="font-serif-luxury text-xl font-semibold">
            {form.id ? 'Edit Timepiece' : 'Add New Timepiece'}
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[78vh] overflow-y-auto space-y-4 text-sm">
          {error && (
            <div className="p-3 rounded-sm bg-[#A61E22]/15 border border-[#A61E22] text-xs text-[#A61E22]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1">
                Watch Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2 bg-white border border-[#062B22]/15 rounded-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full px-3 py-2 bg-white border border-[#062B22]/15 rounded-sm"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1">
                Price (PKR)
              </label>
              <input
                type="number"
                min={100}
                required
                value={form.price}
                onChange={(e) =>
                  setForm((f) => ({ ...f, price: Number(e.target.value) || 0 }))
                }
                className="w-full px-3 py-2 bg-white border border-[#062B22]/15 rounded-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1">
                Sale Price (Optional)
              </label>
              <input
                type="number"
                min={0}
                value={form.salePrice ?? ''}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  setForm((f) => ({
                    ...f,
                    salePrice: val ? Number(val) : null,
                  }));
                }}
                placeholder="Leave blank if none"
                className="w-full px-3 py-2 bg-white border border-[#062B22]/15 rounded-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1">
                Badge (e.g. Sale, New)
              </label>
              <input
                type="text"
                value={form.badge ?? ''}
                onChange={(e) =>
                  setForm((f) => ({ ...f, badge: e.target.value || null }))
                }
                placeholder="New / Bestseller"
                className="w-full px-3 py-2 bg-white border border-[#062B22]/15 rounded-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1">
              Description
            </label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
              className="w-full px-3 py-2 bg-white border border-[#062B22]/15 rounded-sm"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#062B22] mb-1">
                Case Size
              </label>
              <input
                type="text"
                value={form.specs.caseSize}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    specs: { ...f.specs, caseSize: e.target.value },
                  }))
                }
                className="w-full px-2.5 py-1.5 bg-white border border-[#062B22]/15 rounded-sm text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#062B22] mb-1">
                Movement
              </label>
              <input
                type="text"
                value={form.specs.movement}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    specs: { ...f.specs, movement: e.target.value },
                  }))
                }
                className="w-full px-2.5 py-1.5 bg-white border border-[#062B22]/15 rounded-sm text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#062B22] mb-1">
                Water Resistance
              </label>
              <input
                type="text"
                value={form.specs.waterResistance}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    specs: { ...f.specs, waterResistance: e.target.value },
                  }))
                }
                className="w-full px-2.5 py-1.5 bg-white border border-[#062B22]/15 rounded-sm text-xs"
              />
            </div>
          </div>

          {/* Images Manager */}
          <div className="space-y-2.5 pt-2 border-t border-[#062B22]/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22]">
                Product Images ({form.images.length})
              </span>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#062B22] text-[#FAF6EC] text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{uploading ? 'Uploading...' : 'Upload Images'}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFiles}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Or paste image URL..."
                className="flex-1 px-3 py-1.5 bg-white border border-[#062B22]/15 rounded-sm text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!imageUrlInput.trim()) return;
                  setForm((f) => ({
                    ...f,
                    images: [...f.images, imageUrlInput.trim()].slice(0, 8),
                  }));
                  setImageUrlInput('');
                }}
                className="px-3 py-1.5 rounded-sm bg-[#EFE7D4] text-xs font-semibold text-[#062B22] cursor-pointer"
              >
                Add URL
              </button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {form.images.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="relative group rounded-sm overflow-hidden border border-[#062B22]/15"
                >
                  <WatchPhoto src={url} alt={`Photo ${idx + 1}`} aspectClass="aspect-square" />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        images: f.images.filter((_, i) => i !== idx),
                      }))
                    }
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#A61E22] text-white flex items-center justify-center text-[10px] cursor-pointer"
                  >
                    ×
                  </button>
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => {
                          const next = [...f.images];
                          const [picked] = next.splice(idx, 1);
                          next.unshift(picked);
                          return { ...f, images: next };
                        })
                      }
                      title="Make primary photo"
                      className="absolute bottom-1 left-1 px-1 py-0.5 rounded-sm bg-[#062B22]/85 text-[#F4DC8A] text-[9px] cursor-pointer"
                    >
                      <Star className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-2">
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={form.inStock}
                onChange={(e) =>
                  setForm((f) => ({ ...f, inStock: e.target.checked }))
                }
                className="accent-[#062B22]"
              />
              <span>In Stock</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={form.visible}
                onChange={(e) =>
                  setForm((f) => ({ ...f, visible: e.target.checked }))
                }
                className="accent-[#062B22]"
              />
              <span>Visible in Storefront</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) =>
                  setForm((f) => ({ ...f, featured: e.target.checked }))
                }
                className="accent-[#062B22]"
              />
              <span>Featured</span>
            </label>
          </div>
        </div>

        <div className="px-6 py-4 bg-[#EFE7D4] flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-sm border border-[#062B22]/25 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="px-6 py-2 rounded-sm bg-gold-gradient text-[#062B22] text-xs font-bold uppercase tracking-[0.16em] cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Watch'}
          </button>
        </div>
      </form>
    </div>
  );
};

const CategoryEditorModal: React.FC<{
  initial: CategoryItem;
  onClose: () => void;
  onUploadImage: (file: File) => Promise<string>;
  onSave: (cat: CategoryItem) => Promise<void>;
}> = ({ initial, onClose, onUploadImage, onSave }) => {
  const [form, setForm] = useState<CategoryItem>(initial);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await onUploadImage(file);
      setForm((f) => ({ ...f, image: url }));
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await onSave({
        ...form,
        slug: form.slug.trim() || form.name.trim(),
      });
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Failed to save category.');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#062B22]/75 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-[#FAF6EC] text-[#1B1B1B] border border-[#D4AF37]/45 rounded-sm shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#062B22] text-[#FAF6EC]">
          <h3 className="font-serif-luxury text-xl font-semibold">
            {form.id ? 'Edit Category' : 'Add Category'}
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-sm">
          {error && (
            <div className="p-3 rounded-sm bg-[#A61E22]/15 border border-[#A61E22] text-xs text-[#A61E22]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1">
              Category Name
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((f) => ({
                  ...f,
                  name,
                  slug: f.id ? f.slug : name,
                }));
              }}
              className="w-full px-3 py-2 bg-white border border-[#062B22]/15 rounded-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1">
                Filter Slug
              </label>
              <input
                type="text"
                required
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                className="w-full px-3 py-2 bg-white border border-[#062B22]/15 rounded-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1">
                Order
              </label>
              <input
                type="number"
                min={1}
                value={form.order}
                onChange={(e) =>
                  setForm((f) => ({ ...f, order: Number(e.target.value) || 1 }))
                }
                className="w-full px-3 py-2 bg-white border border-[#062B22]/15 rounded-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22] mb-1">
              Subtitle
            </label>
            <input
              type="text"
              value={form.subtitle || ''}
              onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
              placeholder="e.g. Precision Chronographs & Dress"
              className="w-full px-3 py-2 bg-white border border-[#062B22]/15 rounded-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold uppercase tracking-[0.14em] text-[#062B22]">
                Tile Image
              </label>
              <label className="text-xs font-semibold text-[#0B4A3A] underline cursor-pointer">
                {uploading ? 'Uploading...' : 'Upload File'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFile}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>
            <input
              type="text"
              required
              value={form.image}
              onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
              className="w-full px-3 py-2 bg-white border border-[#062B22]/15 rounded-sm text-xs"
            />
          </div>
        </div>

        <div className="px-6 py-4 bg-[#EFE7D4] flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-sm border border-[#062B22]/25 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="px-6 py-2 rounded-sm bg-gold-gradient text-[#062B22] text-xs font-bold uppercase tracking-[0.16em] cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Category'}
          </button>
        </div>
      </form>
    </div>
  );
};
