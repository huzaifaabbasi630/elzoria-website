import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  DEFAULT_STORE_SETTINGS,
} from '../data/watches';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  storage,
  testFirestoreConnection,
} from '../firebase';
import {
  CategoryItem,
  CustomerOrder,
  OrderStatus,
  StoreSettings,
  WatchProduct,
} from '../types/watch';

interface StoreContextValue {
  products: WatchProduct[];
  categories: CategoryItem[];
  orders: CustomerOrder[];
  settings: StoreSettings;
  usingStarterCatalog: boolean;
  usingStarterCategories: boolean;
  firebaseReady: boolean;
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  isFirebaseAdmin: boolean;
  adminAccountId: string | null;
  needsAdminSetup: boolean;
  envAdminConfigured: boolean;
  setupAdminAccount: (adminId: string, password: string) => Promise<void>;
  loginWithAdminId: (adminId: string, password: string) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  seedStarterCatalog: () => Promise<void>;
  saveProduct: (
    product: Omit<WatchProduct, 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  saveCategory: (
    category: Omit<CategoryItem, 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  placeOrder: (
    order: Omit<CustomerOrder, 'id' | 'status' | 'createdAt' | 'updatedAt'>
  ) => Promise<string>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<void>;
  saveSettings: (nextSettings: Partial<StoreSettings>) => Promise<void>;
  uploadProductImage: (file: File) => Promise<string>;
  hasServerSession: boolean;
  downloadWebsiteZip: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  // Server-backed store state (survives reload for all storefront visitors)
  const [serverProducts, setServerProducts] = useState<WatchProduct[] | null>(null);
  const [serverCategories, setServerCategories] = useState<CategoryItem[] | null>(
    null
  );
  const [serverSettings, setServerSettings] = useState<StoreSettings | null>(null);
  const [serverOrders, setServerOrders] = useState<CustomerOrder[]>([]);

  // Firestore-backed store state
  const [firestoreProducts, setFirestoreProducts] = useState<WatchProduct[] | null>(
    null
  );
  const [firestoreCategories, setFirestoreCategories] = useState<
    CategoryItem[] | null
  >(null);
  const [firestoreSettings, setFirestoreSettings] = useState<StoreSettings | null>(
    null
  );
  const [firestoreOrders, setFirestoreOrders] = useState<CustomerOrder[]>([]);

  const [firebaseReady, setFirebaseReady] = useState(false);

  // Firebase Auth state
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [hasAdminDoc, setHasAdminDoc] = useState(false);

  // Server Admin ID + Password Bearer token (held strictly in React memory)
  const [serverAuthReady, setServerAuthReady] = useState(false);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [envAdminConfigured, setEnvAdminConfigured] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminAccountId, setAdminAccountId] = useState<string | null>(null);

  const isFirebaseAdmin = Boolean(
    user &&
      ((user.email === 'usaid027@gmail.com' && user.emailVerified) || hasAdminDoc)
  );
  const isAdmin = Boolean(adminToken || isFirebaseAdmin);
  const authReady = firebaseAuthReady && serverAuthReady;

  // Startup connection & server store hydration
  useEffect(() => {
    testFirestoreConnection().then((ok) => setFirebaseReady(ok));

    fetch('/api/store')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            products?: WatchProduct[] | null;
            categories?: CategoryItem[] | null;
            settings?: Partial<StoreSettings> | null;
          } | null
        ) => {
          if (!data) return;
          if (Array.isArray(data.products)) setServerProducts(data.products);
          if (Array.isArray(data.categories)) setServerCategories(data.categories);
          if (data.settings) {
            setServerSettings({ ...DEFAULT_STORE_SETTINGS, ...data.settings });
          }
        }
      )
      .catch(() => {
        // Fallback silently to Firestore / starter catalog
      });

    fetch('/api/admin/status')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          status: {
            needsSetup?: boolean;
            envConfigured?: boolean;
          } | null
        ) => {
          if (status) {
            setNeedsAdminSetup(Boolean(status.needsSetup));
            setEnvAdminConfigured(Boolean(status.envConfigured));
          }
        }
      )
      .catch(() => {
        // Ignore
      })
      .finally(() => setServerAuthReady(true));
  }, []);

  // Fetch server orders whenever adminToken is set
  useEffect(() => {
    if (!adminToken) {
      setServerOrders([]);
      return;
    }

    fetch('/api/admin/orders', {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { orders?: CustomerOrder[] } | null) => {
        if (data && Array.isArray(data.orders)) {
          setServerOrders(data.orders);
        }
      })
      .catch(() => {
        // Ignore fetch errors
      });
  }, [adminToken]);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setFirebaseAuthReady(true);
    });
    return unsub;
  }, []);

  // Check admins/{uid} document if Firebase user is signed in
  useEffect(() => {
    if (!firebaseAuthReady || !user) {
      setHasAdminDoc(false);
      return;
    }
    const adminRef = doc(db, 'admins', user.uid);
    const unsub = onSnapshot(
      adminRef,
      (snap) => setHasAdminDoc(snap.exists()),
      () => setHasAdminDoc(false)
    );
    return unsub;
  }, [firebaseAuthReady, user]);

  // Real-time Firestore Products listener
  useEffect(() => {
    const q = query(collection(db, 'products'), limit(250));
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) {
          setFirestoreProducts(null);
        } else {
          setFirestoreProducts(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<WatchProduct, 'id'>),
            }))
          );
        }
      },
      (err) => {
        console.warn('Products snapshot fallback:', err.message);
      }
    );
    return unsub;
  }, []);

  // Real-time Firestore Categories listener
  useEffect(() => {
    const q = query(collection(db, 'categories'), orderBy('order', 'asc'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) {
          setFirestoreCategories(null);
        } else {
          setFirestoreCategories(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<CategoryItem, 'id'>),
            }))
          );
        }
      },
      (err) => {
        console.warn('Categories snapshot fallback:', err.message);
      }
    );
    return unsub;
  }, []);

  // Real-time Firestore Store Settings listener
  useEffect(() => {
    const settingsRef = doc(db, 'settings', 'store');
    const unsub = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          setFirestoreSettings({
            ...DEFAULT_STORE_SETTINGS,
            ...(snap.data() as Partial<StoreSettings>),
          });
        }
      },
      (err) => {
        console.warn('Settings snapshot fallback:', err.message);
      }
    );
    return unsub;
  }, []);

  // Real-time Firestore Orders listener (Firebase Admin only)
  useEffect(() => {
    if (!firebaseAuthReady || !isFirebaseAdmin) {
      setFirestoreOrders([]);
      return;
    }

    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setFirestoreOrders(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CustomerOrder, 'id'>),
          }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );
    return unsub;
  }, [firebaseAuthReady, isFirebaseAdmin]);

  const products = serverProducts ?? firestoreProducts ?? DEFAULT_PRODUCTS;
  const categories = serverCategories ?? firestoreCategories ?? DEFAULT_CATEGORIES;
  const settings = serverSettings ?? firestoreSettings ?? DEFAULT_STORE_SETTINGS;

  const usingStarterCatalog = serverProducts === null && firestoreProducts === null;
  const usingStarterCategories =
    serverCategories === null && firestoreCategories === null;

  const orders = useMemo(() => {
    const map = new Map<string, CustomerOrder>();
    for (const o of firestoreOrders) {
      map.set(o.id, o);
    }
    for (const o of serverOrders) {
      if (!map.has(o.id)) {
        map.set(o.id, o);
      }
    }
    return Array.from(map.values());
  }, [firestoreOrders, serverOrders]);

  const setupAdminAccount = async (adminId: string, password: string) => {
    const res = await fetch('/api/admin/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminId: adminId.trim(), password }),
    });
    const data = (await res.json()) as {
      token?: string;
      adminId?: string;
      error?: string;
    };
    if (!res.ok || !data.token) {
      throw new Error(data.error || 'Could not initialize admin account.');
    }
    setAdminToken(data.token);
    setAdminAccountId(data.adminId || adminId.trim());
    setNeedsAdminSetup(false);
  };

  const loginWithAdminId = async (adminId: string, password: string) => {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminId: adminId.trim(), password }),
    });
    const data = (await res.json()) as {
      token?: string;
      adminId?: string;
      error?: string;
      needsSetup?: boolean;
    };
    if (!res.ok || !data.token) {
      if (data.needsSetup) setNeedsAdminSetup(true);
      throw new Error(data.error || 'Invalid Admin ID or password.');
    }
    setAdminToken(data.token);
    setAdminAccountId(data.adminId || adminId.trim());
  };

  const loginWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const loginWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const logout = async () => {
    setAdminToken(null);
    setAdminAccountId(null);
    setServerOrders([]);
    if (user) {
      await signOut(auth);
    }
  };

  const adminFetch = async (url: string, options: RequestInit = {}) => {
    if (!adminToken) {
      throw new Error('Admin session token is missing.');
    }
    const headers = new Headers(options.headers);
    headers.set('Authorization', `Bearer ${adminToken}`);
    if (options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const res = await fetch(url, { ...options, headers });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (res.status === 401) {
      setAdminToken(null);
      setAdminAccountId(null);
      throw new Error(data.error || 'Session expired. Please sign in again.');
    }
    if (!res.ok) {
      throw new Error(data.error || 'Server request failed.');
    }
    return data;
  };

  const seedStarterCatalog = async () => {
    if (adminToken) {
      await adminFetch('/api/admin/seed', {
        method: 'POST',
        body: JSON.stringify({
          products: DEFAULT_PRODUCTS,
          categories: DEFAULT_CATEGORIES,
          settings: DEFAULT_STORE_SETTINGS,
        }),
      });
      setServerProducts(DEFAULT_PRODUCTS);
      setServerCategories(DEFAULT_CATEGORIES);
      setServerSettings(DEFAULT_STORE_SETTINGS);
    }

    if (isFirebaseAdmin) {
      try {
        const batch = writeBatch(db);
        for (const prod of DEFAULT_PRODUCTS) {
          const { id, ...rest } = prod;
          batch.set(doc(db, 'products', id), {
            ...rest,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const cat of DEFAULT_CATEGORIES) {
          const { id, ...rest } = cat;
          batch.set(doc(db, 'categories', id), {
            ...rest,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        batch.set(doc(db, 'settings', 'store'), {
          ...DEFAULT_STORE_SETTINGS,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'products');
      }
    }
  };

  const saveProduct = async (
    product: Omit<WatchProduct, 'createdAt' | 'updatedAt'> & { id?: string }
  ) => {
    const id =
      product.id && /^[a-zA-Z0-9_-]+$/.test(product.id)
        ? product.id
        : `elz-${Date.now()}`;

    const sanitizedFields = {
      name: product.name.trim().slice(0, 120),
      category: product.category.trim().slice(0, 40),
      series: (product.series ?? product.category).trim().slice(0, 80),
      price: Math.max(0, Math.min(5000000, Number(product.price) || 0)),
      salePrice:
        product.salePrice && product.salePrice > 0
          ? Math.min(5000000, Number(product.salePrice))
          : null,
      description: product.description.trim().slice(0, 1500),
      badge: product.badge ? product.badge.trim().slice(0, 30) : null,
      inStock: Boolean(product.inStock),
      visible: Boolean(product.visible),
      featured: Boolean(product.featured),
      images: product.images.filter(Boolean).slice(0, 8),
      specs: {
        caseSize: product.specs.caseSize || '40 mm',
        movement: product.specs.movement || 'Swiss Quartz',
        crystal: product.specs.crystal || 'Sapphire Crystal',
        waterResistance: product.specs.waterResistance || '50 Meters',
        strap: product.specs.strap || 'Leather / Steel',
      },
    };

    if (adminToken) {
      // Ensure server list starts from current visible catalog before modifying single doc
      if (serverProducts === null) {
        await adminFetch('/api/admin/seed', {
          method: 'POST',
          body: JSON.stringify({
            products,
            categories,
            settings,
          }),
        });
      }
      const res = (await adminFetch(`/api/admin/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ id, ...sanitizedFields }),
      })) as { product?: WatchProduct };

      const savedProd = res.product ?? { id, ...sanitizedFields };
      setServerProducts((prev) => {
        const base = prev ?? products;
        const idx = base.findIndex((p) => p.id === id);
        if (idx >= 0) {
          const copy = [...base];
          copy[idx] = savedProd;
          return copy;
        }
        return [savedProd, ...base];
      });
    }

    if (isFirebaseAdmin) {
      const docRef = doc(db, 'products', id);
      const payload = {
        ...sanitizedFields,
        updatedAt: serverTimestamp(),
      };
      try {
        const existsInFirestore =
          firestoreProducts !== null && firestoreProducts.some((p) => p.id === id);
        if (existsInFirestore) {
          await updateDoc(docRef, payload);
        } else {
          await setDoc(docRef, {
            ...payload,
            createdAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `products/${id}`);
      }
    }
  };

  const deleteProduct = async (productId: string) => {
    if (adminToken) {
      if (serverProducts === null) {
        await adminFetch('/api/admin/seed', {
          method: 'POST',
          body: JSON.stringify({ products, categories, settings }),
        });
      }
      await adminFetch(`/api/admin/products/${productId}`, { method: 'DELETE' });
      setServerProducts((prev) => (prev ?? products).filter((p) => p.id !== productId));
    }

    if (isFirebaseAdmin) {
      try {
        await deleteDoc(doc(db, 'products', productId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
      }
    }
  };

  const saveCategory = async (
    cat: Omit<CategoryItem, 'createdAt' | 'updatedAt'> & { id?: string }
  ) => {
    const id =
      cat.id && /^[a-zA-Z0-9_-]+$/.test(cat.id) ? cat.id : `cat-${Date.now()}`;

    const sanitizedFields = {
      name: cat.name.trim().slice(0, 50),
      slug: cat.slug.trim().slice(0, 50),
      subtitle: (cat.subtitle ?? '').trim().slice(0, 120),
      image: cat.image.trim().slice(0, 1200),
      order: Math.max(0, Math.min(500, Number(cat.order) || 1)),
    };

    if (adminToken) {
      if (serverCategories === null) {
        await adminFetch('/api/admin/seed', {
          method: 'POST',
          body: JSON.stringify({ products, categories, settings }),
        });
      }
      const res = (await adminFetch(`/api/admin/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ id, ...sanitizedFields }),
      })) as { category?: CategoryItem };

      const savedCat = res.category ?? { id, ...sanitizedFields };
      setServerCategories((prev) => {
        const base = prev ?? categories;
        const idx = base.findIndex((c) => c.id === id);
        const next =
          idx >= 0
            ? base.map((c) => (c.id === id ? savedCat : c))
            : [...base, savedCat];
        return [...next].sort((a, b) => a.order - b.order);
      });
    }

    if (isFirebaseAdmin) {
      const docRef = doc(db, 'categories', id);
      const payload = {
        ...sanitizedFields,
        updatedAt: serverTimestamp(),
      };
      try {
        const existsInFirestore =
          firestoreCategories !== null &&
          firestoreCategories.some((c) => c.id === id);
        if (existsInFirestore) {
          await updateDoc(docRef, payload);
        } else {
          await setDoc(docRef, {
            ...payload,
            createdAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `categories/${id}`);
      }
    }
  };

  const deleteCategory = async (categoryId: string) => {
    if (adminToken) {
      if (serverCategories === null) {
        await adminFetch('/api/admin/seed', {
          method: 'POST',
          body: JSON.stringify({ products, categories, settings }),
        });
      }
      await adminFetch(`/api/admin/categories/${categoryId}`, {
        method: 'DELETE',
      });
      setServerCategories((prev) =>
        (prev ?? categories).filter((c) => c.id !== categoryId)
      );
    }

    if (isFirebaseAdmin) {
      try {
        await deleteDoc(doc(db, 'categories', categoryId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
      }
    }
  };

  const placeOrder = async (
    order: Omit<CustomerOrder, 'id' | 'status' | 'createdAt' | 'updatedAt'>
  ): Promise<string> => {
    const id = `ord-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const baseFields = {
      orderNumber: order.orderNumber.slice(0, 32),
      fullName: order.fullName.trim().slice(0, 100),
      phone: order.phone.trim().slice(0, 25),
      city: order.city.trim().slice(0, 80),
      address: order.address.trim().slice(0, 350),
      notes: (order.notes ?? '').trim().slice(0, 400),
      items: order.items.slice(0, 30),
      total: Math.max(100, Number(order.total) || 100),
      status: 'Pending' as OrderStatus,
    };

    // Save to server API so ID/Password admins always see every order
    const serverResponse = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...baseFields }),
    });
    const serverResult = (await serverResponse.json().catch(() => null)) as
      | { error?: string }
      | null;
    if (!serverResponse.ok) {
      throw new Error(serverResult?.error || 'Could not save your order.');
    }

    // Also persist to Firestore
    try {
      await setDoc(doc(db, 'orders', id), {
        ...baseFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.warn('Firestore order sync warning:', error);
    }

    return id;
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    if (adminToken) {
      await adminFetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setServerOrders((prev) =>
        prev.map((ord) => (ord.id === orderId ? { ...ord, status } : ord))
      );
    }

    if (isFirebaseAdmin) {
      const existsInFirestore = firestoreOrders.some((o) => o.id === orderId);
      if (existsInFirestore) {
        try {
          await updateDoc(doc(db, 'orders', orderId), {
            status,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
        }
      }
    }
  };

  const deleteOrder = async (orderId: string) => {
    if (adminToken) {
      await adminFetch(`/api/admin/orders/${orderId}`, { method: 'DELETE' });
      setServerOrders((prev) => prev.filter((ord) => ord.id !== orderId));
    }

    if (isFirebaseAdmin) {
      const existsInFirestore = firestoreOrders.some((o) => o.id === orderId);
      if (existsInFirestore) {
        try {
          await deleteDoc(doc(db, 'orders', orderId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `orders/${orderId}`);
        }
      }
    }
  };

  const saveSettings = async (nextSettings: Partial<StoreSettings>) => {
    const merged: StoreSettings = {
      ...settings,
      ...nextSettings,
    };

    const sanitized = {
      storeName: merged.storeName.trim().slice(0, 60),
      heroTagline: merged.heroTagline.trim().slice(0, 140),
      heroVideoUrl: (merged.heroVideoUrl ?? '').trim().slice(0, 1000),
      whatsappNumber: merged.whatsappNumber.trim().slice(0, 25),
      phoneNumber: merged.phoneNumber.trim().slice(0, 25),
      instagramUrl: (merged.instagramUrl ?? '').trim().slice(0, 300),
      facebookUrl: (merged.facebookUrl ?? '').trim().slice(0, 300),
      saleEnabled: Boolean(merged.saleEnabled),
      saleMessage: merged.saleMessage.trim().slice(0, 120),
      saleEndIso: merged.saleEndIso.trim().slice(0, 64),
    };

    if (adminToken) {
      const res = (await adminFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(sanitized),
      })) as { settings?: StoreSettings };
      setServerSettings({
        ...DEFAULT_STORE_SETTINGS,
        ...(res.settings ?? sanitized),
      });
    }

    if (isFirebaseAdmin) {
      try {
        await setDoc(doc(db, 'settings', 'store'), {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'settings/store');
      }
    }
  };

  const uploadProductImage = async (file: File): Promise<string> => {
    if (isFirebaseAdmin) {
      try {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storageRef = ref(storage, `products/${Date.now()}_${safeName}`);
        await uploadBytes(storageRef, file);
        return await getDownloadURL(storageRef);
      } catch (err) {
        if (!adminToken) throw err;
      }
    }

    if (adminToken) {
      const base64 = await fileToBase64(file);
      const res = (await adminFetch('/api/admin/upload', {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          base64,
        }),
      })) as { url?: string };
      if (!res.url) throw new Error('Upload failed.');
      return res.url;
    }

    throw new Error('Admin authentication required to upload images.');
  };

  const downloadWebsiteZip = async () => {
    if (!adminToken) {
      throw new Error('Please sign in with your Admin ID & Password to export the website ZIP.');
    }
    const res = await fetch('/api/admin/export-zip', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (!res.ok) {
      throw new Error('Failed to download website ZIP archive.');
    }
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = 'elzoria-website.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
  };

  return (
    <StoreContext.Provider
      value={{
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
        envAdminConfigured,
        setupAdminAccount,
        loginWithAdminId,
        loginWithEmail,
        loginWithGoogle,
        logout,
        seedStarterCatalog,
        saveProduct,
        deleteProduct,
        saveCategory,
        deleteCategory,
        placeOrder,
        updateOrderStatus,
        deleteOrder,
        saveSettings,
        uploadProductImage,
        hasServerSession: Boolean(adminToken),
        downloadWebsiteZip,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
