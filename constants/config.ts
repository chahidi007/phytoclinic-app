// API Configuration - Cloudflare Production
export const API_CONFIG = {
  BASE_URL: 'https://phytoclinic-api.chahidi-mourad.workers.dev',
  TIMEOUT: 30000,
};

// Always use production URL
export const getApiBaseUrl = () => {
  return API_CONFIG.BASE_URL;
};
