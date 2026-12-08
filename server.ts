import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';

dotenv.config();

interface AdminCredentialRecord {
  adminId: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

interface PersistedStoreState {
  adminAccount: AdminCredentialRecord | null;
  products: unknown[] | null;
  categories: unknown[] | null;
  settings: Record<string, unknown> | null;
  orders: Record<string, unknown>[];
}

const PORT = Number(process.env.PORT) || 3000;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_FILE = path.resolve(DATA_DIR, 'store-state.json');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

function loadState(): PersistedStoreState {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedStoreState>;
      return {
        adminAccount: parsed.adminAccount ?? null,
        products: Array.isArray(parsed.products) ? parsed.products : null,
        categories: Array.isArray(parsed.categories) ? parsed.categories : null,
        settings:
          parsed.settings && typeof parsed.settings === 'object'
            ? parsed.settings
            : null,
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      };
    }
  } catch (err) {
    console.error('Failed to read store state file:', err);
  }
  return {
    adminAccount: null,
    products: null,
    categories: null,
    settings: null,
    orders: [],
  };
}

let storeState: PersistedStoreState = loadState();

function persistState(): void {
  const tempFile = `${STORE_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(storeState, null, 2), 'utf8');
  fs.renameSync(tempFile, STORE_FILE);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function timingSafeEqualsText(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, 'utf8');
  const bBuf = Buffer.from(b, 'utf8');
  if (aBuf.length !== bBuf.length) {
    // Compare equal-length dummy buffers to avoid timing leaks on length mismatch
    crypto.timingSafeEqual(aBuf, Buffer.alloc(aBuf.length));
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function getEnvAdminCredentials(): { adminId: string; password: string } | null {
  const envId = process.env.ADMIN_ID?.trim() || '';
  const envPass = process.env.ADMIN_PASSWORD || '';
  if (envId.length > 0 && envPass.length > 0) {
    return { adminId: envId, password: envPass };
  }
  return null;
}

function signSessionToken(adminId: string): string {
  const payload = {
    sub: adminId,
    exp: Date.now() + SESSION_TTL_MS,
    jti: crypto.randomUUID(),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

function verifySessionToken(token: string): { sub: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, sig] = parts;
  if (!encodedPayload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  if (!timingSafeEqualsText(sig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as { sub?: unknown; exp?: unknown };
    if (
      typeof decoded.sub !== 'string' ||
      typeof decoded.exp !== 'number' ||
      decoded.exp < Date.now()
    ) {
      return null;
    }
    return { sub: decoded.sub, exp: decoded.exp };
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim() || null;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }
  (req as Request & { adminId?: string }).adminId = verified.sub;
  next();
}

function sanitizeId(raw: unknown, prefix: string): string {
  if (typeof raw === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(raw)) {
    return raw;
  }
  return `${prefix}-${Date.now()}`;
}

function sanitizeProduct(raw: Record<string, unknown>, id: string): Record<string, unknown> {
  const rawImages = Array.isArray(raw.images)
    ? raw.images.filter((v): v is string => typeof v === 'string' && v.trim().length > 0).slice(0, 8)
    : [];
  const rawSpecs =
    raw.specs && typeof raw.specs === 'object'
      ? (raw.specs as Record<string, unknown>)
      : {};

  return {
    id,
    name: String(raw.name || 'ELZORIA Timepiece').trim().slice(0, 120),
    category: String(raw.category || 'Men').trim().slice(0, 40),
    series: String(raw.series || raw.category || 'Heritage').trim().slice(0, 80),
    price: Math.max(0, Math.min(5000000, Number(raw.price) || 0)),
    salePrice:
      raw.salePrice !== null && raw.salePrice !== undefined && Number(raw.salePrice) > 0
        ? Math.min(5000000, Number(raw.salePrice))
        : null,
    description: String(raw.description || '').trim().slice(0, 1500),
    badge:
      typeof raw.badge === 'string' && raw.badge.trim().length > 0
        ? raw.badge.trim().slice(0, 30)
        : null,
    inStock: Boolean(raw.inStock),
    visible: Boolean(raw.visible),
    featured: Boolean(raw.featured),
    images: rawImages,
    specs: {
      caseSize: String(rawSpecs.caseSize || '40 mm').slice(0, 60),
      movement: String(rawSpecs.movement || 'Swiss Quartz').slice(0, 80),
      crystal: String(rawSpecs.crystal || 'Sapphire Crystal').slice(0, 80),
      waterResistance: String(rawSpecs.waterResistance || '50 Meters').slice(0, 60),
      strap: String(rawSpecs.strap || 'Leather / Steel').slice(0, 80),
    },
    updatedAt: new Date().toISOString(),
  };
}

function sanitizeCategory(raw: Record<string, unknown>, id: string): Record<string, unknown> {
  return {
    id,
    name: String(raw.name || 'Collection').trim().slice(0, 50),
    slug: String(raw.slug || raw.name || 'Collection').trim().slice(0, 50),
    subtitle: String(raw.subtitle || '').trim().slice(0, 120),
    image: String(raw.image || '').trim().slice(0, 1200),
    order: Math.max(0, Math.min(500, Number(raw.order) || 1)),
    updatedAt: new Date().toISOString(),
  };
}

function sanitizeSettings(
  current: Record<string, unknown> | null,
  patch: Record<string, unknown>
): Record<string, unknown> {
  const merged = { ...(current || {}), ...patch };
  return {
    storeName: String(merged.storeName || 'ELZORIA').trim().slice(0, 60),
    heroTagline: String(merged.heroTagline || 'Every Moment. Every Style.')
      .trim()
      .slice(0, 140),
    heroVideoUrl: String(merged.heroVideoUrl || '').trim().slice(0, 1000),
    whatsappNumber: String(merged.whatsappNumber || '923004188749').trim().slice(0, 25),
    phoneNumber: String(merged.phoneNumber || '0300-4188749').trim().slice(0, 25),
    instagramUrl: String(merged.instagramUrl || '').trim().slice(0, 300),
    facebookUrl: String(merged.facebookUrl || '').trim().slice(0, 300),
    saleEnabled: merged.saleEnabled === undefined ? true : Boolean(merged.saleEnabled),
    saleMessage: String(merged.saleMessage || 'SALE ENDS IN').trim().slice(0, 120),
    saleEndIso: String(
      merged.saleEndIso || new Date(Date.now() + 4 * 86400000).toISOString()
    )
      .trim()
      .slice(0, 64),
    updatedAt: new Date().toISOString(),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // Serve safely uploaded product/category images
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const safeFile = path.basename(req.params.filename || '');
    if (!/^[a-zA-Z0-9._-]+$/.test(safeFile)) {
      res.status(400).json({ error: 'Invalid filename.' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, safeFile);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    res.sendFile(resolved);
  });

  // Public Storefront Read API (NO orders / NO customer PII)
  app.get('/api/store', (_req: Request, res: Response) => {
    res.json({
      products: storeState.products,
      categories: storeState.categories,
      settings: storeState.settings,
    });
  });

  // Public Order Placement API (forces Pending status)
  app.post('/api/orders', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const fullName = String(body.fullName || '').trim().slice(0, 100);
    const phone = String(body.phone || '').trim().slice(0, 25);
    const city = String(body.city || '').trim().slice(0, 80);
    const address = String(body.address || '').trim().slice(0, 350);
    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 30) : [];

    if (
      fullName.length < 2 ||
      phone.length < 7 ||
      city.length < 2 ||
      address.length < 5 ||
      rawItems.length === 0
    ) {
      res.status(400).json({ error: 'Invalid order details.' });
      return;
    }

    const id = sanitizeId(body.id, 'ord');
    const now = new Date().toISOString();
    const order = {
      id,
      orderNumber: String(body.orderNumber || `ELZ-${Date.now()}`).slice(0, 32),
      fullName,
      phone,
      city,
      address,
      notes: String(body.notes || '').trim().slice(0, 400),
      items: rawItems.map((item) => {
        const line = (item && typeof item === 'object' ? item : {}) as Record<
          string,
          unknown
        >;
        return {
          productId: String(line.productId || '').slice(0, 128),
          name: String(line.name || 'Watch').slice(0, 120),
          price: Math.max(0, Number(line.price) || 0),
          quantity: Math.max(1, Math.min(50, Number(line.quantity) || 1)),
          image: String(line.image || '').slice(0, 1200),
        };
      }),
      total: Math.max(100, Number(body.total) || 100),
      status: 'Pending',
      createdAt: now,
      updatedAt: now,
    };

    storeState.orders = [order, ...storeState.orders].slice(0, 500);
    persistState();
    res.status(201).json({ ok: true, id });
  });

  // Admin Auth Status
  app.get('/api/admin/status', (req: Request, res: Response) => {
    const envCreds = getEnvAdminCredentials();
    const needsSetup = !envCreds && !storeState.adminAccount;
    const token = extractBearerToken(req);
    const verified = token ? verifySessionToken(token) : null;

    res.json({
      needsSetup,
      envConfigured: Boolean(envCreds),
      authenticated: Boolean(verified),
      adminId: verified?.sub ?? null,
    });
  });

  // One-Time First-Run Admin Setup (locks automatically once claimed or env vars set)
  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const envCreds = getEnvAdminCredentials();
    if (envCreds || storeState.adminAccount) {
      res.status(409).json({
        error: 'Admin credentials are already configured.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const adminId = String(body.adminId || '').trim();
    const password = String(body.password || '');

    if (adminId.length < 3 || adminId.length > 60) {
      res.status(400).json({ error: 'Admin ID must be between 3 and 60 characters.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);

    storeState.adminAccount = {
      adminId,
      salt,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    persistState();

    const token = signSessionToken(adminId);
    res.status(201).json({ token, adminId });
  });

  // Admin ID & Password Login
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const adminId = String(body.adminId || '').trim();
    const password = String(body.password || '');

    const envCreds = getEnvAdminCredentials();
    if (envCreds) {
      const idMatch = timingSafeEqualsText(adminId, envCreds.adminId);
      const passMatch = timingSafeEqualsText(password, envCreds.password);
      if (!idMatch || !passMatch) {
        res.status(401).json({ error: 'Invalid Admin ID or password.' });
        return;
      }
      const token = signSessionToken(envCreds.adminId);
      res.json({ token, adminId: envCreds.adminId });
      return;
    }

    if (!storeState.adminAccount) {
      res.status(409).json({
        error: 'Admin account has not been initialized yet.',
        needsSetup: true,
      });
      return;
    }

    const stored = storeState.adminAccount;
    const idMatch = timingSafeEqualsText(adminId, stored.adminId);
    const candidateHash = hashPassword(password, stored.salt);
    const passMatch = timingSafeEqualsText(candidateHash, stored.passwordHash);

    if (!idMatch || !passMatch) {
      res.status(401).json({ error: 'Invalid Admin ID or password.' });
      return;
    }

    const token = signSessionToken(stored.adminId);
    res.json({ token, adminId: stored.adminId });
  });

  // Protected Admin Routes
  app.get('/api/admin/orders', requireAdmin, (_req: Request, res: Response) => {
    res.json({ orders: storeState.orders });
  });

  app.post('/api/admin/seed', requireAdmin, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    if (Array.isArray(body.products)) {
      storeState.products = body.products.map((p) => {
        const raw = (p && typeof p === 'object' ? p : {}) as Record<string, unknown>;
        return sanitizeProduct(raw, sanitizeId(raw.id, 'elz'));
      });
    }
    if (Array.isArray(body.categories)) {
      storeState.categories = body.categories.map((c) => {
        const raw = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
        return sanitizeCategory(raw, sanitizeId(raw.id, 'cat'));
      });
    }
    if (body.settings && typeof body.settings === 'object') {
      storeState.settings = sanitizeSettings(
        storeState.settings,
        body.settings as Record<string, unknown>
      );
    }
    persistState();
    res.json({
      ok: true,
      products: storeState.products,
      categories: storeState.categories,
      settings: storeState.settings,
    });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeId(req.params.id, 'elz');
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const sanitized = sanitizeProduct(body, id);

    const existingList = Array.isArray(storeState.products)
      ? (storeState.products as Record<string, unknown>[])
      : [];
    const idx = existingList.findIndex((item) => item.id === id);

    if (idx >= 0) {
      existingList[idx] = sanitized;
    } else {
      existingList.unshift({ ...sanitized, createdAt: new Date().toISOString() });
    }
    storeState.products = existingList;
    persistState();
    res.json({ ok: true, product: sanitized });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeId(req.params.id, 'elz');
    if (Array.isArray(storeState.products)) {
      storeState.products = (storeState.products as Record<string, unknown>[]).filter(
        (p) => p.id !== id
      );
      persistState();
    }
    res.json({ ok: true });
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeId(req.params.id, 'cat');
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const sanitized = sanitizeCategory(body, id);

    const existingList = Array.isArray(storeState.categories)
      ? (storeState.categories as Record<string, unknown>[])
      : [];
    const idx = existingList.findIndex((item) => item.id === id);

    if (idx >= 0) {
      existingList[idx] = sanitized;
    } else {
      existingList.push({ ...sanitized, createdAt: new Date().toISOString() });
    }
    storeState.categories = existingList.sort(
      (a, b) => Number(a.order || 0) - Number(b.order || 0)
    );
    persistState();
    res.json({ ok: true, category: sanitized });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeId(req.params.id, 'cat');
    if (Array.isArray(storeState.categories)) {
      storeState.categories = (storeState.categories as Record<string, unknown>[]).filter(
        (c) => c.id !== id
      );
      persistState();
    }
    res.json({ ok: true });
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeId(req.params.id, 'ord');
    const status = String((req.body as Record<string, unknown>)?.status || '');
    const allowed = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
    if (!allowed.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    storeState.orders = storeState.orders.map((ord) =>
      ord.id === id
        ? { ...ord, status, updatedAt: new Date().toISOString() }
        : ord
    );
    persistState();
    res.json({ ok: true });
  });

  app.delete('/api/admin/orders/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeId(req.params.id, 'ord');
    storeState.orders = storeState.orders.filter((ord) => ord.id !== id);
    persistState();
    res.json({ ok: true });
  });

  app.put('/api/admin/settings', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    storeState.settings = sanitizeSettings(storeState.settings, body);
    persistState();
    res.json({ ok: true, settings: storeState.settings });
  });

  app.post('/api/admin/upload', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const mimeType = String(body.mimeType || '');
    const base64Data = String(body.base64 || '');

    const extMap: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
    };
    const ext = extMap[mimeType];
    if (!ext) {
      res.status(400).json({ error: 'Unsupported image format.' });
      return;
    }

    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be under 5 MB.' });
      return;
    }

    const filename = `${crypto.randomUUID()}${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  app.get('/api/admin/export-zip', requireAdmin, (_req: Request, res: Response) => {
    const zipPath = path.resolve(process.cwd(), 'elzoria-website.zip');
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Archive not found.' });
      return;
    }
    res.download(zipPath, 'elzoria-website.zip');
  });

  // Mount Vite middleware in dev, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ELZORIA server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ELZORIA server:', err);
  process.exit(1);
});
