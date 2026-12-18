import { apiRequest } from './client.js';

export const tasksApi = {
  list(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value));
      }
    });
    const qs = query.toString();
    return apiRequest(`/tasks${qs ? `?${qs}` : ''}`);
  },
  getStats() {
    return apiRequest('/tasks/stats');
  },
  create(payload) {
    return apiRequest('/tasks', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update(id, payload) {
    return apiRequest(`/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  toggleSubtask(taskId, subtaskId) {
    return apiRequest(`/tasks/${taskId}/subtasks/${subtaskId}/toggle`, {
      method: 'PATCH',
    });
  },
  remove(id) {
    return apiRequest(`/tasks/${id}`, {
      method: 'DELETE',
    });
  },
};

