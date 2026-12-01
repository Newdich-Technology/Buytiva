import { describe, expect, it } from 'vitest';
import { getEnvironmentConfig } from '../../src/configs/env.config.js';
import { getServerConfig } from '../../src/configs/server.config.js';

describe('server configuration', () => {
  it('uses the default host and port when they are not configured', () => {
    expect(getServerConfig({})).toEqual({ host: '0.0.0.0', port: 3000 });
  });

  it('returns a trimmed host and a valid configured port', () => {
    expect(getEnvironmentConfig({ HOST: ' localhost ', PORT: '8080', NODE_ENV: 'test' })).toEqual({
      nodeEnv: 'test',
      server: { host: 'localhost', port: 8080 }
    });
  });

  it.each(['', '0', '-1', '65536', '1.5', 'Infinity', 'abc'])('rejects invalid port %s', (PORT) => {
    expect(() => getServerConfig({ PORT })).toThrow('PORT must be an integer between 1 and 65535');
  });

  it('rejects an empty configured host', () => {
    expect(() => getServerConfig({ HOST: '   ' })).toThrow('HOST must not be empty');
  });

  it('rejects an unsupported runtime environment', () => {
    expect(() => getEnvironmentConfig({ NODE_ENV: 'staging' })).toThrow('NODE_ENV must be development, test, or production');
  });
});
