// API Configuration - PRODUCTION BUILD
export const API_CONFIG = {
  BASE_URL: 'https://Phytoclinic.sbatag605.repl.co',
  TIMEOUT: 30000,
};

// Always use production URL for Play Store
export const getApiBaseUrl = () => {
  return API_CONFIG.BASE_URL;
};
