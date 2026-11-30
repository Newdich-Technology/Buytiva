import type { Logger } from 'pino';

export type ShutdownSignal = 'SIGINT' | 'SIGTERM';
export type ShutdownReason = ShutdownSignal | 'STARTUP_FAILURE';

export interface ShutdownSignalManager {
  register(signal: ShutdownSignal, handler: () => void): void;
  setExitCode(code: number): void;
}

export interface GracefulShutdownController {
  hasShutdownStarted(): boolean;
  trackStartup(startupPromise: Promise<void>): void;
  shutdown(reason: ShutdownReason): Promise<void>;
}

const processSignalManager: ShutdownSignalManager = {
  register: (signal, handler) => {
    process.once(signal, handler);
  },
  setExitCode: (code) => {
    process.exitCode = code;
  }
};

export function registerGracefulShutdown(
  closeServer: () => Promise<void>,
  cleanupResources: () => Promise<void>,
  logger: Pick<Logger, 'error'>,
  signalManager: ShutdownSignalManager = processSignalManager
): GracefulShutdownController {
  let shutdownPromise: Promise<void> | undefined;
  let startupPromise: Promise<void> | undefined;

  const shutdown = (reason: ShutdownReason): Promise<void> => {
    if (shutdownPromise) return shutdownPromise;

    shutdownPromise = (async () => {
      let failed = false;
      if (reason !== 'STARTUP_FAILURE' && startupPromise) {
        try {
          await startupPromise;
        } catch (error) {
          failed = true;
          logger.error({ event: 'SERVER_STARTUP_DURING_SHUTDOWN_FAILURE', reason, err: error }, 'Server startup failed while shutting down');
        }
      }

      try {
        await closeServer();
      } catch (error) {
        failed = true;
        logger.error({ event: 'SERVER_SHUTDOWN_FAILURE', reason, err: error }, 'Server close failed');
      }

      try {
        await cleanupResources();
      } catch (error) {
        failed = true;
        logger.error({ event: 'SERVER_CLEANUP_FAILURE', reason, err: error }, 'Server resource cleanup failed');
      }

      if (failed) signalManager.setExitCode(1);
    })();

    return shutdownPromise;
  };

  signalManager.register('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
  signalManager.register('SIGINT', () => {
    void shutdown('SIGINT');
  });

  return {
    hasShutdownStarted: () => shutdownPromise !== undefined,
    trackStartup: (promise) => {
      startupPromise = promise;
    },
    shutdown
  };
}

export async function connectDependenciesBeforeStartingServer(
  connectDependencies: () => Promise<void>,
  startServer: () => Promise<void>,
  hasShutdownStarted: () => boolean
): Promise<void> {
  if (hasShutdownStarted()) return;
  await connectDependencies();
  if (!hasShutdownStarted()) await startServer();
}
