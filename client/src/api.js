import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

export const predictCustomer = (data) => API.post('/predict', data).then((r) => r.data);
export const getHistory = () => API.get('/predict/history').then((r) => r.data);
export const getCallList = (params) => API.get('/customers/call-list', { params }).then((r) => r.data);
export const getModel = () => API.get('/model').then((r) => r.data);
