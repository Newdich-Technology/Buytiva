import { getServerConfig, type ServerConfig } from './server.config.js';

export type NodeEnvironment = 'development' | 'test' | 'production';

export interface EnvironmentConfig {
  readonly nodeEnv: NodeEnvironment;
  readonly server: ServerConfig;
}

function isSupportedNodeEnvironment(value: string): value is NodeEnvironment {
  return value === 'development' || value === 'test' || value === 'production';
}

export function getEnvironmentConfig(environment: NodeJS.ProcessEnv = process.env): EnvironmentConfig {
  const nodeEnv = environment.NODE_ENV ?? 'development';
  if (!isSupportedNodeEnvironment(nodeEnv)) {
    throw new Error('NODE_ENV must be development, test, or production');
  }

  return {
    nodeEnv,
    server: getServerConfig(environment)
  };
}