import axios from 'axios';

// Create a generic axios instance for User-related API calls
const API = axios.create({
  baseURL: 'http://localhost:5000/api/v1/users',
  withCredentials: true, // Make sure cookies are sent
});

// Intercept requests to inject the accessToken if missing
API.interceptors.request.use((req) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

// Auth Endpoints
export const loginUser = (formData) => API.post('/login', formData);

// Registration involves file upload (profilePic), so we use a FormData object header automatically
export const registerUser = (formData) => API.post('/register', formData, {
  headers: {
    'Content-Type': 'multipart/form-data',
  }
});

// Since posts route is different, we can export it separately here or configure a second instance:
export const uploadPost = (formData) => axios.post('http://localhost:5000/api/v1/posts/upload-post', formData, {
  withCredentials: true,
  headers: {
    'Content-Type': 'multipart/form-data',
    Authorization: `Bearer ${localStorage.getItem('accessToken')}`
  }
});
