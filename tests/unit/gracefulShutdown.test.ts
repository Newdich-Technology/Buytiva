import { describe, expect, it, vi } from 'vitest';
import {
  connectDependenciesBeforeStartingServer,
  registerGracefulShutdown,
  type ShutdownSignal,
  type ShutdownSignalManager
} from '../../src/loaders/gracefulShutdown.loader.js';

function createSignalManager(): ShutdownSignalManager & { handlers: Map<ShutdownSignal, () => void>; exitCode?: number } {
  const handlers = new Map<ShutdownSignal, () => void>();
  let exitCode: number | undefined;
  return {
    handlers,
    register: (signal, handler) => handlers.set(signal, handler),
    setExitCode: (code) => {
      exitCode = code;
    },
    get exitCode() {
      return exitCode;
    }
  };
}

describe('graceful shutdown', () => {
  it('does not connect dependencies after shutdown has started', async () => {
    const signals = createSignalManager();
    const closeServer = vi.fn(async () => {});
    const cleanupResources = vi.fn(async () => {});
    const shutdown = registerGracefulShutdown(closeServer, cleanupResources, { error: vi.fn() }, signals);
    await shutdown.shutdown('SIGTERM');
    const connectDependencies = vi.fn(async () => {});
    const startServer = vi.fn(async () => {});

    await connectDependenciesBeforeStartingServer(connectDependencies, startServer, shutdown.hasShutdownStarted);

    expect(connectDependencies).not.toHaveBeenCalled();
    expect(startServer).not.toHaveBeenCalled();
  });

  it('closes the server and cleans up once after a signal', async () => {
    const signals = createSignalManager();
    const closeServer = vi.fn(async () => {});
    const cleanupResources = vi.fn(async () => {});
    const logger = { error: vi.fn() };
    const shutdown = registerGracefulShutdown(closeServer, cleanupResources, logger, signals);

    signals.handlers.get('SIGTERM')?.();
    await shutdown.shutdown('SIGINT');

    expect(closeServer).toHaveBeenCalledOnce();
    expect(cleanupResources).toHaveBeenCalledOnce();
    expect(logger.error).not.toHaveBeenCalled();
  });

  it('reports close and cleanup failures while still attempting both operations', async () => {
    const signals = createSignalManager();
    const closeError = new Error('close failed');
    const cleanupError = new Error('cleanup failed');
    const closeServer = vi.fn(async () => {
      throw closeError;
    });
    const cleanupResources = vi.fn(async () => {
      throw cleanupError;
    });
    const logger = { error: vi.fn() };
    const shutdown = registerGracefulShutdown(closeServer, cleanupResources, logger, signals);

    await shutdown.shutdown('STARTUP_FAILURE');

    expect(cleanupResources).toHaveBeenCalledOnce();
    expect(logger.error).toHaveBeenCalledTimes(2);
    expect(logger.error).toHaveBeenNthCalledWith(1, expect.objectContaining({ err: closeError }), 'Server close failed');
    expect(logger.error).toHaveBeenNthCalledWith(2, expect.objectContaining({ err: cleanupError }), 'Server resource cleanup failed');
    expect(signals.exitCode).toBe(1);
  });

  it('does not start the server when shutdown arrives during dependency connection', async () => {
    const signals = createSignalManager();
    const closeServer = vi.fn(async () => {});
    const cleanupResources = vi.fn(async () => {});
    const shutdown = registerGracefulShutdown(closeServer, cleanupResources, { error: vi.fn() }, signals);
    let finishConnecting!: () => void;
    const connection = new Promise<void>((resolve) => {
      finishConnecting = resolve;
    });
    const startServer = vi.fn(async () => {});
    const startup = connectDependenciesBeforeStartingServer(() => connection, startServer, shutdown.hasShutdownStarted);
    shutdown.trackStartup(startup);

    const shutdownInProgress = shutdown.shutdown('SIGTERM');
    expect(cleanupResources).not.toHaveBeenCalled();
    finishConnecting();
    await Promise.all([startup, shutdownInProgress]);

    expect(startServer).not.toHaveBeenCalled();
    expect(closeServer).toHaveBeenCalledOnce();
    expect(cleanupResources).toHaveBeenCalledOnce();
  });

  it('waits for listen to settle before closing and cleaning up', async () => {
    const signals = createSignalManager();
    const closeServer = vi.fn(async () => {});
    const cleanupResources = vi.fn(async () => {});
    const shutdown = registerGracefulShutdown(closeServer, cleanupResources, { error: vi.fn() }, signals);
    let finishListening!: () => void;
    const listening = new Promise<void>((resolve) => {
      finishListening = resolve;
    });
    let announceListening!: () => void;
    const listeningStarted = new Promise<void>((resolve) => {
      announceListening = resolve;
    });
    const startServer = vi.fn(() => {
      announceListening();
      return listening;
    });
    const startup = connectDependenciesBeforeStartingServer(async () => {}, startServer, shutdown.hasShutdownStarted);
    shutdown.trackStartup(startup);

    await listeningStarted;
    const firstShutdown = shutdown.shutdown('SIGTERM');
    const repeatedShutdown = shutdown.shutdown('SIGINT');
    expect(closeServer).not.toHaveBeenCalled();
    expect(cleanupResources).not.toHaveBeenCalled();
    finishListening();
    await Promise.all([startup, firstShutdown, repeatedShutdown]);

    expect(startServer).toHaveBeenCalledOnce();
    expect(closeServer).toHaveBeenCalledOnce();
    expect(cleanupResources).toHaveBeenCalledOnce();
  });

  it('reports startup rejection during shutdown and still cleans up', async () => {
    const signals = createSignalManager();
    const startupError = new Error('listen failed');
    const logger = { error: vi.fn() };
    const closeServer = vi.fn(async () => {});
    const cleanupResources = vi.fn(async () => {});
    const shutdown = registerGracefulShutdown(closeServer, cleanupResources, logger, signals);
    let announceListening!: () => void;
    const listeningStarted = new Promise<void>((resolve) => {
      announceListening = resolve;
    });
    let rejectListening!: (error: Error) => void;
    const listening = new Promise<void>((_resolve, reject) => {
      rejectListening = reject;
    });
    const startup = connectDependenciesBeforeStartingServer(
      async () => {},
      () => {
        announceListening();
        return listening;
      },
      shutdown.hasShutdownStarted
    );
    shutdown.trackStartup(startup);

    await listeningStarted;
    const shutdownInProgress = shutdown.shutdown('SIGTERM');
    rejectListening(startupError);
    await expect(startup).rejects.toBe(startupError);
    await shutdownInProgress;

    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ event: 'SERVER_STARTUP_DURING_SHUTDOWN_FAILURE', err: startupError }),
      'Server startup failed while shutting down'
    );
    expect(closeServer).toHaveBeenCalledOnce();
    expect(cleanupResources).toHaveBeenCalledOnce();
  });
});
