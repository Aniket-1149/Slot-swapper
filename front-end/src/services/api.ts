import axios from 'axios';
import type { AxiosInstance } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';


function toIsoIfNeeded(value?: string): string | undefined {
  if (!value) return value;
  const d = new Date(value);
  if (isNaN(d.getTime())) {
   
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

    
    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    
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

  
  async signup(name: string, email: string, password: string) {
    const response = await this.api.post('/auth/signup', { name, email, password });
    return response.data;
  }

  async login(email: string, password: string) {
    const response = await this.api.post('/auth/login', { email, password });
    return response.data;
  }

  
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
