import { apiRequest } from './client.js';

export const aiApi = {
  generateDescription(payload) {
    return apiRequest('/ai/generate-description', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  breakdownTask(payload) {
    return apiRequest('/ai/breakdown', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  getInsights() {
    return apiRequest('/ai/insights');
  },
};

