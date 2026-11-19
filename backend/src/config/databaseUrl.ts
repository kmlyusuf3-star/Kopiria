const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export function isLocalPostgresUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "postgresql:" || url.protocol === "postgres:") &&
      LOCAL_HOSTS.has(url.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

export function requireLocalPostgresUrl(value: string): string {
  if (!isLocalPostgresUrl(value)) {
    throw new Error("DATABASE_URL must point to a local PostgreSQL instance.");
  }
  return value;
}
