// Thin vite shim used only when running inside the shared test runtime.
// Redirects createServer() to the prebuilt fixtures static server and preview()
// to the gallery static server without spawning per-file Vite servers.
export async function createServer() {
  const rt = globalThis.__KISO_RUNTIME__;
  if (!rt?.fixturesPort) {
    const real = await import('vite?real');
    return real.createServer(...arguments);
  }
  return {
    httpServer: {
      address: () => ({ port: rt.fixturesPort, address: '127.0.0.1', family: 'IPv4' }),
      close: cb => cb?.(),
    },
    listen: async () => {},
    close: async () => {},
  };
}

export async function preview() {
  const rt = globalThis.__KISO_RUNTIME__;
  if (!rt?.galleryPort) {
    const real = await import('vite?real');
    return real.preview(...arguments);
  }
  return {
    httpServer: {
      address: () => ({ port: rt.galleryPort, address: '127.0.0.1', family: 'IPv4' }),
      close: cb => cb?.(),
    },
    close: async () => {},
  };
}
