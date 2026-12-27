import type { AppEnv, EnvConfig } from './types.js';

const BASE_CONFIGS: Record<AppEnv, Omit<EnvConfig, 'snowflakeStatus' | 'authenticator' | 'role'>> = {
  local: {
    environment: 'local',
    projectName: 'moteur-de-transit-wal-afrique-de-l-ouest-logistique',
    database: process.env.SNOWFLAKE_DATABASE || 'LOGISTICS_LOCAL_MOCK',
    warehouse: process.env.SNOWFLAKE_WAREHOUSE || 'WH_LOCAL_IN_MEMORY',
    schemas: {
      bronze: 'BRONZE',
      silver: 'SILVER',
      gold: 'GOLD',
    },
    chunkSize: 100000,
    loggingLevel: 'INFO',
  },
  dev: {
    environment: 'dev',
    projectName: 'moteur-de-transit-wal-afrique-de-l-ouest-logistique',
    database: process.env.SNOWFLAKE_DATABASE || 'LOGISTICS_DEV',
    warehouse: process.env.SNOWFLAKE_WAREHOUSE || 'WH_LOGISTICS_DEV_ETL',
    schemas: {
      bronze: 'BRONZE',
      silver: 'SILVER',
      gold: 'GOLD',
    },
    chunkSize: 100000,
    loggingLevel: 'INFO',
  },
  prod: {
    environment: 'prod',
    projectName: 'moteur-de-transit-wal-afrique-de-l-ouest-logistique',
    database: process.env.SNOWFLAKE_DATABASE || 'LOGISTICS_PROD',
    warehouse: process.env.SNOWFLAKE_WAREHOUSE || 'WH_LOGISTICS_PROD_ETL',
    schemas: {
      bronze: 'BRONZE',
      silver: 'SILVER',
      gold: 'GOLD',
    },
    chunkSize: 100000,
    loggingLevel: 'WARNING',
  },
};

let activeEnv: AppEnv = (() => {
  const env = (process.env.APP_ENV || 'local').toLowerCase();
  if (env === 'dev' || env === 'prod' || env === 'local') {
    return env;
  }
  return 'local';
})();

export function getEnvConfig(): EnvConfig {
  const base = BASE_CONFIGS[activeEnv];
  const hasSnowflakeCreds = Boolean(process.env.SNOWFLAKE_ACCOUNT && process.env.SNOWFLAKE_USER);
  return {
    ...base,
    role: process.env.SNOWFLAKE_ROLE || 'ROLE_LOGISTICS_ENGINEER',
    authenticator: process.env.SNOWFLAKE_AUTHENTICATOR || 'externalbrowser',
    snowflakeStatus: hasSnowflakeCreds ? 'configured' : 'mocked',
  };
}

export function setActiveEnv(env: AppEnv): EnvConfig {
  activeEnv = env;
  return getEnvConfig();
}
