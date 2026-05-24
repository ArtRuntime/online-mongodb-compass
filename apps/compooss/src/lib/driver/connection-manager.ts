import type { MongoClientOptions } from "mongodb";
import type { ConnectionStatus, ConnectionTestResult } from "@compooss/types";
import { MongoDriver } from "./mongodb.driver";
import { cookies, headers } from "next/headers";

function maskUri(uri: string): string {
  try {
    return uri.replace(
      /^mongodb(\+srv)?:\/\/([^:]+):([^@]+)@/,
      "mongodb$1://$2:***@",
    );
  } catch {
    return uri;
  }
}

function resolveDockerHost(uri: string): string | null {
  try {
    const url = new URL(uri);
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
      url.hostname = "mongo";
      return url.toString();
    }
    return null;
  } catch {
    return null;
  }
}

class ConnectionManager {
  private static _instance: ConnectionManager | null = null;
  private driverPool = new Map<string, MongoDriver>();

  static getInstance(): ConnectionManager {
    if (!ConnectionManager._instance) {
      ConnectionManager._instance = new ConnectionManager();
    }
    return ConnectionManager._instance;
  }

  private async getRequestUriAndOptions(): Promise<{ uri: string | null, options: MongoClientOptions }> {
    let uri: string | null = null;
    let optionsStr: string | null = null;

    try {
      const cookieStore = await cookies();
      uri = cookieStore.get("compooss-uri")?.value ?? null;
      if (uri) uri = decodeURIComponent(uri);
      
      optionsStr = cookieStore.get("compooss-options")?.value ?? null;
      if (optionsStr) optionsStr = decodeURIComponent(optionsStr);
    } catch {
      // Ignore
    }

    if (!uri) {
      try {
        const reqHeaders = await headers();
        uri = reqHeaders.get("x-mongo-uri");
        optionsStr = reqHeaders.get("x-mongo-options");
      } catch {}
    }

    let options = {};
    if (optionsStr) {
      try {
        options = JSON.parse(optionsStr);
      } catch {}
    }
    return { uri, options };
  }

  async connect(
    uri: string,
    options?: MongoClientOptions,
  ): Promise<ConnectionStatus> {
    const driver = new MongoDriver(uri, options);
    let ok = await driver.ping();
    let resolvedUri: string | undefined;

    if (!ok) {
      await driver.disconnect();
      const fallback = resolveDockerHost(uri);
      if (fallback) {
        const fallbackDriver = new MongoDriver(fallback, options);
        const fallbackOk = await fallbackDriver.ping();
        if (!fallbackOk) {
          await fallbackDriver.disconnect();
          throw new Error(
            "Could not connect to MongoDB. Check the connection string and ensure the server is running.",
          );
        }
        this.driverPool.set(fallback, fallbackDriver);
        resolvedUri = fallback;
        ok = true;
      } else {
        throw new Error(
          "Could not connect to MongoDB. Check the connection string and ensure the server is running.",
        );
      }
    } else {
      this.driverPool.set(uri, driver);
    }

    const activeDriver = resolvedUri ? this.driverPool.get(resolvedUri) : driver;
    const serverInfo = await activeDriver!.getServerInfo();
    return {
      connected: true,
      maskedUri: maskUri(resolvedUri || uri),
      ...(resolvedUri && { resolvedUri }),
      serverInfo,
    };
  }

  async disconnect(): Promise<void> {
    const { uri } = await this.getRequestUriAndOptions();
    if (uri && this.driverPool.has(uri)) {
      const driver = this.driverPool.get(uri);
      if (driver) {
        await driver.disconnect();
      }
      this.driverPool.delete(uri);
    }
  }

  async testConnection(
    uri: string,
    options?: MongoClientOptions,
  ): Promise<ConnectionTestResult> {
    const driver = new MongoDriver(uri, options);
    try {
      const ok = await driver.ping();
      if (ok) {
        const serverInfo = await driver.getServerInfo();
        return { ok: true, message: "Connection successful", serverInfo };
      }

      const fallback = resolveDockerHost(uri);
      if (!fallback) {
        return { ok: false, message: "Ping failed. Check your connection string." };
      }

      await driver.disconnect();
      const fallbackDriver = new MongoDriver(fallback, options);
      try {
        const fallbackOk = await fallbackDriver.ping();
        if (!fallbackOk) {
          return { ok: false, message: "Ping failed. Check your connection string." };
        }
        const serverInfo = await fallbackDriver.getServerInfo();
        return { ok: true, message: "Connection successful", resolvedUri: fallback, serverInfo };
      } finally {
        await fallbackDriver.disconnect();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Connection test failed";
      return { ok: false, message };
    } finally {
      await driver.disconnect();
    }
  }

  async getActiveDriver(): Promise<MongoDriver> {
    const { uri, options } = await this.getRequestUriAndOptions();
    if (!uri) {
      throw new Error("No active MongoDB connection. Connect first.");
    }
    
    if (this.driverPool.has(uri)) {
      return this.driverPool.get(uri)!;
    }

    const driver = new MongoDriver(uri, options);
    this.driverPool.set(uri, driver);
    return driver;
  }

  async isConnected(): Promise<boolean> {
    const { uri } = await this.getRequestUriAndOptions();
    return !!uri && this.driverPool.has(uri);
  }

  async getStatus(): Promise<ConnectionStatus> {
    const { uri } = await this.getRequestUriAndOptions();
    if (!uri) {
      return { connected: false };
    }
    return {
      connected: true,
      maskedUri: maskUri(uri),
    };
  }

  async getRawUri(): Promise<string | null> {
    const { uri } = await this.getRequestUriAndOptions();
    return uri;
  }
}

const globalForConn = globalThis as unknown as {
  __compooss_connection_manager?: ConnectionManager;
};

export const connectionManager =
  globalForConn.__compooss_connection_manager ??
  ConnectionManager.getInstance();

globalForConn.__compooss_connection_manager = connectionManager;
