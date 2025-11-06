import axios from 'axios';
import type { AxiosInstance } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Convert a datetime-local value (e.g. "2025-11-06T15:14") to an ISO string with timezone.
// If the value is already an ISO-compatible string, Date will parse it and toISOString() will
// normalize it to UTC. Returns the ISO string or the original value if empty/undefined.
function toIsoIfNeeded(value?: string): string | undefined {
  if (!value) return value;
  const d = new Date(value);
  if (isNaN(d.getTime())) {
    // Let the server handle invalid formatting; return original so validation can trigger.
    return value;
  }
  return d.toISOString();
}

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Add token to requests if available
    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle 401 errors (token expired/invalid)
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth
  async signup(name: string, email: string, password: string) {
    const response = await this.api.post('/auth/signup', { name, email, password });
    return response.data;
  }

  async login(email: string, password: string) {
    const response = await this.api.post('/auth/login', { email, password });
    return response.data;
  }

  // Events
  async getEvents() {
    const response = await this.api.get('/events');
    return response.data;
  }

  async createEvent(data: {
    title: string;
    startTime: string;
    endTime: string;
    status?: string;
  }) {
    const payload = { ...data, startTime: toIsoIfNeeded(data.startTime), endTime: toIsoIfNeeded(data.endTime) };
    const response = await this.api.post('/events', payload);
    return response.data;
  }

  async updateEvent(id: string, data: {
    title?: string;
    startTime?: string;
    endTime?: string;
    status?: string;
  }) {
    const payload = { ...data } as any;
    if (data.startTime) payload.startTime = toIsoIfNeeded(data.startTime);
    if (data.endTime) payload.endTime = toIsoIfNeeded(data.endTime);
    const response = await this.api.patch(`/events/${id}`, payload);
    return response.data;
  }

  async deleteEvent(id: string) {
    const response = await this.api.delete(`/events/${id}`);
    return response.data;
  }

  // Swap
  async getSwappableSlots() {
    const response = await this.api.get('/swappable-slots');
    return response.data;
  }

  async createSwapRequest(mySlotId: string, theirSlotId: string) {
    const response = await this.api.post('/swap-request', { mySlotId, theirSlotId });
    return response.data;
  }

  async respondToSwapRequest(requestId: string, accept: boolean) {
    const response = await this.api.post(`/swap-response/${requestId}`, { accept });
    return response.data;
  }

  async getSwapRequests() {
    const response = await this.api.get('/swap-requests');
    return response.data;
  }
}

export default new ApiService();
