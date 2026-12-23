import { MemoryStore } from './memoryStore.js';
import { MongoStore } from './mongoStore.js';

/**
 * Repository factory. With MONGODB_URI set, books persist in MongoDB;
 * otherwise the in-memory demo store is used. Both implement the same
 * interface, so services never know which one is active.
 */
export async function createStore(config) {
  if (config.mongodbUri) {
    const store = new MongoStore(config.mongodbUri);
    await store.connect();
    return { store, mode: 'mongodb' };
  }
  return { store: new MemoryStore(), mode: 'memory' };
}
