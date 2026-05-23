import { connectionManager } from "@/lib/driver/connection-manager";
import type { MongoDriver } from "@/lib/driver/mongodb.driver";

/**
 * All repositories extend this class.
 * Provides a shared driver reference via the ConnectionManager
 * and a db() helper. Throws if no active connection exists.
 */
export abstract class BaseRepository {
  protected async getDriver(): Promise<MongoDriver> {
    return await connectionManager.getActiveDriver();
  }

  protected async db(dbName: string) {
    return (await this.getDriver()).getDb(dbName);
  }
}
