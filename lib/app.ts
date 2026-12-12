import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { put } from '@vercel/blob';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import type { Collection, Db, Document } from 'mongodb';
import { connectToDatabase } from './db';

dotenv.config();

interface AdminCredentialRecord {
  adminId: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

interface LegacyStoreState {
  adminAccount?: AdminCredentialRecord | null;
  products?: Record<string, unknown>[] | null;
  categories?: Record<string, unknown>[] | null;
  settings?: Record<string, unknown> | null;
  orders?: Record<string, unknown>[];
}

type StoreDocument = Document & { _id: string };

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const localSessionSecret = crypto.randomBytes(32).toString('hex');
let legacyMigration: Promise<void> | null = null;

function sessionSecret(): string {
  const configured = process.env.SESSION_SECRET || '';
  if (configured.length >= 32) return configured;
  if (process.env.VERCEL) {
    throw new Error('SESSION_SECRET must contain at least 32 characters on Vercel.');
  }
  return configured || localSessionSecret;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function timingSafeEqualsText(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, 'utf8');
  const bBuf = Buffer.from(b, 'utf8');
  if (aBuf.length !== bBuf.length) {
    crypto.timingSafeEqual(aBuf, Buffer.alloc(aBuf.length));
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function getEnvAdminCredentials(): { adminId: string; password: string } | null {
  const adminId = process.env.ADMIN_ID?.trim() || '';
  const password = process.env.ADMIN_PASSWORD || '';
  return adminId && password ? { adminId, password } : null;
}

function signSessionToken(adminId: string): string {
  const payload = {
    sub: adminId,
    exp: Date.now() + SESSION_TTL_MS,
    jti: crypto.randomUUID(),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', sessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

function verifySessionToken(token: string): { sub: string; exp: number } | null {
  const [encoded, signature, extra] = token.split('.');
  if (!encoded || !signature || extra) return null;

  const expected = crypto
    .createHmac('sha256', sessionSecret())
    .update(encoded)
    .digest('base64url');
  if (!timingSafeEqualsText(signature, expected)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as { sub?: unknown; exp?: unknown };
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.exp !== 'number' ||
      payload.exp < Date.now()
    ) {
      return null;
    }
    return { sub: payload.sub, exp: payload.exp };
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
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
  next();
}

function sanitizeId(raw: unknown, prefix: string): string {
  if (typeof raw === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(raw)) return raw;
  return `${prefix}-${Date.now()}`;
}

function sanitizeProduct(
  raw: Record<string, unknown>,
  id: string
): Record<string, unknown> {
  const images = Array.isArray(raw.images)
    ? raw.images
        .filter(
          (value): value is string =>
            typeof value === 'string' && value.trim().length > 0
        )
        .slice(0, 8)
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
      typeof raw.badge === 'string' && raw.badge.trim()
        ? raw.badge.trim().slice(0, 30)
        : null,
    inStock: Boolean(raw.inStock),
    visible: Boolean(raw.visible),
    featured: Boolean(raw.featured),
    images,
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

function sanitizeCategory(
  raw: Record<string, unknown>,
  id: string
): Record<string, unknown> {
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

function publicDocument(document: Document): Document {
  const { _id: _ignored, ...rest } = document;
  return rest;
}

function collection(db: Db, name: string): Collection<StoreDocument> {
  return db.collection<StoreDocument>(name);
}

async function insertLegacyRecords(
  db: Db,
  name: string,
  records: Record<string, unknown>[]
): Promise<void> {
  if (!records.length || (await collection(db, name).countDocuments()) > 0) return;
  await collection(db, name).insertMany(
    records.map((record) => ({ ...record, _id: String(record.id || crypto.randomUUID()) }))
  );
}

async function migrateLegacyState(db: Db): Promise<void> {
  if (!legacyMigration) {
    legacyMigration = (async () => {
      const statePath = path.resolve(process.cwd(), 'data', 'store-state.json');
      const legacy = fs.existsSync(statePath)
        ? (JSON.parse(fs.readFileSync(statePath, 'utf8')) as LegacyStoreState)
        : {};

      await insertLegacyRecords(db, 'products', legacy.products || []);
      await insertLegacyRecords(db, 'categories', legacy.categories || []);
      await insertLegacyRecords(db, 'orders', legacy.orders || []);

      if (legacy.settings && !(await collection(db, 'settings').countDocuments())) {
        await collection(db, 'settings').insertOne({
          ...legacy.settings,
          _id: 'store',
        });
      }
      if (
        legacy.adminAccount &&
        !(await collection(db, 'adminAccounts').countDocuments())
      ) {
        await collection(db, 'adminAccounts').insertOne({
          ...legacy.adminAccount,
          _id: 'primary',
        });
      }

      const uploadsPath = path.resolve(process.cwd(), 'data', 'uploads');
      if (!fs.existsSync(uploadsPath)) return;
      const imageTypes: Record<string, string> = {
        '.gif': 'image/gif',
        '.jpeg': 'image/jpeg',
        '.jpg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
      };
      const media = collection(db, 'media');
      for (const filename of fs.readdirSync(uploadsPath)) {
        const extension = path.extname(filename).toLowerCase();
        const id = path.basename(filename, extension);
        const contentType = imageTypes[extension];
        if (!contentType || !/^[a-f0-9-]{36}$/i.test(id)) continue;
        if (await media.findOne({ _id: id })) continue;
        const image = fs.readFileSync(path.resolve(uploadsPath, filename));
        if (image.length > 5 * 1024 * 1024) continue;
        await media.insertOne({
          _id: id,
          contentType,
          contentBase64: image.toString('base64'),
          createdAt: new Date().toISOString(),
        });
      }
    })().catch((error: unknown) => {
      legacyMigration = null;
      throw error;
    });
  }
  await legacyMigration;
}

async function getDatabase() {
  const db = await connectToDatabase();
  await migrateLegacyState(db);
  return db;
}

type AsyncRoute = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<unknown>;

function asyncRoute(handler: AsyncRoute) {
  return (req: Request, res: Response, next: NextFunction) => {
    void handler(req, res, next).catch(next);
  };
}

function requestBody(req: Request): Record<string, unknown> {
  return req.body && typeof req.body === 'object'
    ? (req.body as Record<string, unknown>)
    : {};
}

async function replaceRecords(
  db: Db,
  name: string,
  records: Record<string, unknown>[]
): Promise<void> {
  const target = collection(db, name);
  await target.deleteMany({});
  if (records.length) {
    await target.insertMany(
      records.map((record) => ({
        ...record,
        _id: String(record.id || crypto.randomUUID()),
      }))
    );
  }
}

export const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '8mb' }));

app.get(
  '/api/store',
  asyncRoute(async (_req, res) => {
    const db = await getDatabase();
    const [products, categories, settings] = await Promise.all([
      collection(db, 'products').find({}).toArray(),
      collection(db, 'categories').find({}).sort({ order: 1 }).toArray(),
      collection(db, 'settings').findOne({ _id: 'store' }),
    ]);
    res.json({
      products: products.length ? products.map(publicDocument) : null,
      categories: categories.length ? categories.map(publicDocument) : null,
      settings: settings ? publicDocument(settings) : null,
    });
  })
);

app.post(
  '/api/orders',
  asyncRoute(async (req, res) => {
    const body = requestBody(req);
    const fullName = String(body.fullName || '').trim().slice(0, 100);
    const phone = String(body.phone || '').trim().slice(0, 25);
    const city = String(body.city || '').trim().slice(0, 80);
    const address = String(body.address || '').trim().slice(0, 350);
    const items = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
    if (
      fullName.length < 2 ||
      phone.length < 7 ||
      city.length < 2 ||
      address.length < 5 ||
      !items.length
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
      items: items.map((item) => {
        const line =
          item && typeof item === 'object'
            ? (item as Record<string, unknown>)
            : {};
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
    await collection(await getDatabase(), 'orders').updateOne(
      { _id: id },
      { $setOnInsert: { ...order, _id: id } },
      { upsert: true }
    );
    res.status(201).json({ ok: true, id });
  })
);

app.get(
  '/api/admin/status',
  asyncRoute(async (req, res) => {
    const db = await getDatabase();
    const envCredentials = getEnvAdminCredentials();
    const adminAccount = await collection(db, 'adminAccounts').findOne({
      _id: 'primary',
    });
    const token = extractBearerToken(req);
    const verified = token ? verifySessionToken(token) : null;
    res.json({
      needsSetup: !envCredentials && !adminAccount,
      envConfigured: Boolean(envCredentials),
      authenticated: Boolean(verified),
      adminId: verified?.sub ?? null,
    });
  })
);

app.post(
  '/api/admin/setup',
  asyncRoute(async (req, res) => {
    const db = await getDatabase();
    const envCredentials = getEnvAdminCredentials();
    if (
      envCredentials ||
      (await collection(db, 'adminAccounts').findOne({ _id: 'primary' }))
    ) {
      res.status(409).json({ error: 'Admin credentials are already configured.' });
      return;
    }

    const body = requestBody(req);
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
    try {
      await collection(db, 'adminAccounts').insertOne({
        _id: 'primary',
        adminId,
        salt,
        passwordHash: hashPassword(password, salt),
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 11000
      ) {
        res.status(409).json({ error: 'Admin credentials are already configured.' });
        return;
      }
      throw error;
    }
    res.status(201).json({ token: signSessionToken(adminId), adminId });
  })
);

app.post(
  '/api/admin/login',
  asyncRoute(async (req, res) => {
    const body = requestBody(req);
    const adminId = String(body.adminId || '').trim();
    const password = String(body.password || '');
    const envCredentials = getEnvAdminCredentials();
    if (envCredentials) {
      if (
        !timingSafeEqualsText(adminId, envCredentials.adminId) ||
        !timingSafeEqualsText(password, envCredentials.password)
      ) {
        res.status(401).json({ error: 'Invalid Admin ID or password.' });
        return;
      }
      res.json({
        token: signSessionToken(envCredentials.adminId),
        adminId: envCredentials.adminId,
      });
      return;
    }

    const stored = await collection(await getDatabase(), 'adminAccounts').findOne({
      _id: 'primary',
    });
    if (!stored) {
      res.status(409).json({
        error: 'Admin account has not been initialized yet.',
        needsSetup: true,
      });
      return;
    }
    const idMatch = timingSafeEqualsText(adminId, String(stored.adminId));
    const passwordMatch = timingSafeEqualsText(
      hashPassword(password, String(stored.salt)),
      String(stored.passwordHash)
    );
    if (!idMatch || !passwordMatch) {
      res.status(401).json({ error: 'Invalid Admin ID or password.' });
      return;
    }
    res.json({ token: signSessionToken(String(stored.adminId)), adminId: stored.adminId });
  })
);

app.get(
  '/api/admin/orders',
  requireAdmin,
  asyncRoute(async (_req, res) => {
    const orders = await collection(await getDatabase(), 'orders')
      .find({})
      .sort({ createdAt: -1 })
      .limit(500)
      .toArray();
    res.json({ orders: orders.map(publicDocument) });
  })
);

app.post(
  '/api/admin/seed',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const db = await getDatabase();
    const body = requestBody(req);
    if (Array.isArray(body.products)) {
      await replaceRecords(
        db,
        'products',
        body.products.map((value) => {
          const raw =
            value && typeof value === 'object'
              ? (value as Record<string, unknown>)
              : {};
          return sanitizeProduct(raw, sanitizeId(raw.id, 'elz'));
        })
      );
    }
    if (Array.isArray(body.categories)) {
      await replaceRecords(
        db,
        'categories',
        body.categories.map((value) => {
          const raw =
            value && typeof value === 'object'
              ? (value as Record<string, unknown>)
              : {};
          return sanitizeCategory(raw, sanitizeId(raw.id, 'cat'));
        })
      );
    }
    if (body.settings && typeof body.settings === 'object') {
      const current = await collection(db, 'settings').findOne({ _id: 'store' });
      const settings = sanitizeSettings(
        current ? publicDocument(current) : null,
        body.settings as Record<string, unknown>
      );
      await collection(db, 'settings').replaceOne(
        { _id: 'store' },
        { ...settings, _id: 'store' },
        { upsert: true }
      );
    }
    const [products, categories, settings] = await Promise.all([
      collection(db, 'products').find({}).toArray(),
      collection(db, 'categories').find({}).sort({ order: 1 }).toArray(),
      collection(db, 'settings').findOne({ _id: 'store' }),
    ]);
    res.json({
      ok: true,
      products: products.map(publicDocument),
      categories: categories.map(publicDocument),
      settings: settings ? publicDocument(settings) : null,
    });
  })
);

app.put(
  '/api/admin/products/:id',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const db = await getDatabase();
    const id = sanitizeId(req.params.id, 'elz');
    const sanitized = sanitizeProduct(requestBody(req), id);
    const products = collection(db, 'products');
    const existing = await products.findOne({ _id: id });
    await products.replaceOne(
      { _id: id },
      {
        ...sanitized,
        _id: id,
        createdAt: existing?.createdAt || new Date().toISOString(),
      },
      { upsert: true }
    );
    res.json({ ok: true, product: sanitized });
  })
);

app.delete(
  '/api/admin/products/:id',
  requireAdmin,
  asyncRoute(async (req, res) => {
    await collection(await getDatabase(), 'products').deleteOne({
      _id: sanitizeId(req.params.id, 'elz'),
    });
    res.json({ ok: true });
  })
);

app.put(
  '/api/admin/categories/:id',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const db = await getDatabase();
    const id = sanitizeId(req.params.id, 'cat');
    const sanitized = sanitizeCategory(requestBody(req), id);
    const categories = collection(db, 'categories');
    const existing = await categories.findOne({ _id: id });
    await categories.replaceOne(
      { _id: id },
      {
        ...sanitized,
        _id: id,
        createdAt: existing?.createdAt || new Date().toISOString(),
      },
      { upsert: true }
    );
    res.json({ ok: true, category: sanitized });
  })
);

app.delete(
  '/api/admin/categories/:id',
  requireAdmin,
  asyncRoute(async (req, res) => {
    await collection(await getDatabase(), 'categories').deleteOne({
      _id: sanitizeId(req.params.id, 'cat'),
    });
    res.json({ ok: true });
  })
);

app.patch(
  '/api/admin/orders/:id',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const status = String(requestBody(req).status || '');
    const allowed = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
    if (!allowed.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    await collection(await getDatabase(), 'orders').updateOne(
      { _id: sanitizeId(req.params.id, 'ord') },
      { $set: { status, updatedAt: new Date().toISOString() } }
    );
    res.json({ ok: true });
  })
);

app.delete(
  '/api/admin/orders/:id',
  requireAdmin,
  asyncRoute(async (req, res) => {
    await collection(await getDatabase(), 'orders').deleteOne({
      _id: sanitizeId(req.params.id, 'ord'),
    });
    res.json({ ok: true });
  })
);

app.put(
  '/api/admin/settings',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const db = await getDatabase();
    const settingsCollection = collection(db, 'settings');
    const current = await settingsCollection.findOne({ _id: 'store' });
    const settings = sanitizeSettings(
      current ? publicDocument(current) : null,
      requestBody(req)
    );
    await settingsCollection.replaceOne(
      { _id: 'store' },
      { ...settings, _id: 'store' },
      { upsert: true }
    );
    res.json({ ok: true, settings });
  })
);

app.post(
  '/api/admin/upload',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const body = requestBody(req);
    const mimeType = String(body.mimeType || '').toLowerCase();
    const extByMime: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
    };
    const extension = extByMime[mimeType];
    if (!extension) {
      res.status(400).json({ error: 'Unsupported image format.' });
      return;
    }
    const encoded = String(body.base64 || '').replace(/^data:[^,]+,/, '');
    if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) {
      res.status(400).json({ error: 'Invalid image data.' });
      return;
    }
    const image = Buffer.from(encoded, 'base64');
    if (!image.length || image.length > 3 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be under 3 MB.' });
      return;
    }

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`products/${crypto.randomUUID()}${extension}`, image, {
        access: 'public',
        contentType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
        addRandomSuffix: false,
      });
      res.status(201).json({ url: blob.url });
      return;
    }

    const id = crypto.randomUUID();
    await collection(await getDatabase(), 'media').insertOne({
      _id: id,
      contentType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
      contentBase64: image.toString('base64'),
      createdAt: new Date().toISOString(),
    });
    res.status(201).json({ url: `/uploads/${id}` });
  })
);

app.get(
  '/uploads/:filename',
  asyncRoute(async (req, res) => {
    const id = path.basename(req.params.filename || '').replace(/\.[a-zA-Z0-9]+$/, '');
    if (!/^[a-f0-9-]{36}$/i.test(id)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    const media = await collection(await getDatabase(), 'media').findOne({ _id: id });
    if (!media || typeof media.contentBase64 !== 'string') {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    res.type(String(media.contentType || 'application/octet-stream'));
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(Buffer.from(media.contentBase64, 'base64'));
  })
);

app.get(
  '/api/admin/export-zip',
  requireAdmin,
  (_req, res) => {
    const zipPath = path.resolve(process.cwd(), 'elzoria-website.zip');
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Archive not found.' });
      return;
    }
    res.download(zipPath, 'elzoria-website.zip');
  }
);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('API request failed:', error);
  if (res.headersSent) return;
  const status =
    error &&
    typeof error === 'object' &&
    'status' in error &&
    typeof error.status === 'number' &&
    error.status >= 400 &&
    error.status <= 599
      ? error.status
      : 500;
  res.status(status).json({
    error: status < 500 ? 'Invalid request.' : 'Internal server error.',
  });
});

