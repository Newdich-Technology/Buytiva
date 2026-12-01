import { DEFAULT_SERVER_HOST, DEFAULT_SERVER_PORT } from '../constants/app.constants.js';

export interface ServerConfig {
  readonly host: string;
  readonly port: number;
}

export function getServerConfig(environment: NodeJS.ProcessEnv = process.env): ServerConfig {
  const portValue = environment.PORT ?? String(DEFAULT_SERVER_PORT);
  const port = Number(portValue);
  if (!/^\d+$/.test(portValue) || !Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  const host = environment.HOST === undefined ? DEFAULT_SERVER_HOST : environment.HOST.trim();
  if (!host) throw new Error('HOST must not be empty');

  return { host, port };
}