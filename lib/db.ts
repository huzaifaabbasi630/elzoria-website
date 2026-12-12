import { MongoClient, type Db } from 'mongodb';

declare global {
  var elzoriaMongoClientPromise: Promise<MongoClient> | undefined;
}

function getMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();
  if (uri) return uri;

  const username = process.env.MONGODB_USERNAME?.trim();
  const password = process.env.MONGODB_PASSWORD;
  const host = process.env.MONGODB_HOST?.trim();
  if (username && password && host) {
    return `mongodb+srv://${encodeURIComponent(username)}:${encodeURIComponent(
      password
    )}@${host}/?retryWrites=true&w=majority`;
  }

  throw new Error(
    'Configure MONGODB_URI or MONGODB_USERNAME, MONGODB_PASSWORD, and MONGODB_HOST.'
  );
}

export async function connectToDatabase(): Promise<Db> {
  const uri = getMongoUri();
  if (!globalThis.elzoriaMongoClientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
    });
    globalThis.elzoriaMongoClientPromise = client.connect().catch((error: unknown) => {
      globalThis.elzoriaMongoClientPromise = undefined;
      throw error;
    });
  }

  const client = await globalThis.elzoriaMongoClientPromise;
  return client.db(process.env.MONGODB_DATABASE?.trim() || 'elzoria');
}
