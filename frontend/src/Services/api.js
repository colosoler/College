import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ============ AUTH ============
export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout')
};

// ============ MATERIALES ============
export const materialService = {
  // Get all materials (with filters)
  getAll: (params = {}) => api.get('/materiales', { params }),
  
  // Get material by ID
  getById: (id) => api.get(`/materiales/${id}`),
  
  // Get materials by comision
  getByComision: (comisionId, params = {}) => 
    api.get(`/materiales/comision/${comisionId}`, { params }),
  
  // Get materials for alumno (all from their comisiones)
  getForAlumno: (params = {}) => api.get('/materiales/alumno', { params }),
  
  // Get materials uploaded by profesor
  getByProfesor: (params = {}) => api.get('/materiales/profesor', { params }),
  
  // Create new material (profesor only)
  create: (data) => {
    const formData = new FormData();
    Object.keys(data).forEach(key => {
      if (data[key] !== null && data[key] !== undefined) {
        formData.append(key, data[key]);
      }
    });
    return api.post('/materiales', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  
  // Update material (profesor only)
  update: (id, data) => {
    const formData = new FormData();
    Object.keys(data).forEach(key => {
      if (data[key] !== null && data[key] !== undefined) {
        formData.append(key, data[key]);
      }
    });
    return api.put(`/materiales/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  
  // Delete material (profesor only)
  delete: (id) => api.delete(`/materiales/${id}`),
  
  // Search materials
  search: (query, params = {}) => 
    api.get('/materiales/search', { params: { q: query, ...params } })
};

// ============ COMISIONES ============
export const comisionService = {
  // Get all comisiones for profesor
  getMyComisiones: () => api.get('/comisiones/mis-comisiones'),
  
  // Get comision by ID
  getById: (id) => api.get(`/comisiones/${id}`),
  
  // Create comision (profesor only)
  create: (data) => api.post('/comisiones', data),
  
  // Update comision (profesor only)
  update: (id, data) => api.put(`/comisiones/${id}`, data),
  
  // Delete comision (profesor only)
  delete: (id) => api.delete(`/comisiones/${id}`),
  
  // Get alumnos in comision
  getAlumnos: (comisionId) => api.get(`/comisiones/${comisionId}/alumnos`),
  
  // Add alumno to comision
  addAlumno: (comisionId, alumnoId) => 
    api.post(`/comisiones/${comisionId}/alumnos`, { alumnoId }),
  
  // Add alumnos by email list
  addAlumnosByEmail: (comisionId, emails) => 
    api.post(`/comisiones/${comisionId}/alumnos/bulk`, { emails }),
  
  // Remove alumno from comision
  removeAlumno: (comisionId, alumnoId) => 
    api.delete(`/comisiones/${comisionId}/alumnos/${alumnoId}`),
  
  // Get comisiones for alumno
  getComisionesAlumno: () => api.get('/comisiones/alumno'),
  
  // Join comision with code
  joinWithCode: (codigo) => api.post('/comisiones/join', { codigo })
};

// ============ FAVORITOS ============
export const favoritoService = {
  // Get all favoritos for user
  getAll: (params = {}) => api.get('/favoritos', { params }),
  
  // Get favoritos by carpeta
  getByCarpeta: (carpetaId) => api.get(`/favoritos/carpeta/${carpetaId}`),
  
  // Add favorito
  add: (materialId, carpetaId = null) => 
    api.post('/favoritos', { materialId, carpetaId }),
  
  // Remove favorito
  remove: (favoritoId) => api.delete(`/favoritos/${favoritoId}`),
  
  // Move favorito to carpeta
  moveToCarpeta: (favoritoId, carpetaId) => 
    api.patch(`/favoritos/${favoritoId}/mover`, { carpetaId }),
  
  // Check if material is favorito
  checkFavorito: (materialId) => api.get(`/favoritos/check/${materialId}`)
};

// ============ CARPETAS FAVORITOS ============
export const carpetaService = {
  // Get all carpetas for user
  getAll: () => api.get('/carpetas-favoritos'),
  
  // Get carpeta by ID
  getById: (id) => api.get(`/carpetas-favoritos/${id}`),
  
  // Create carpeta
  create: (data) => api.post('/carpetas-favoritos', data),
  
  // Update carpeta
  update: (id, data) => api.put(`/carpetas-favoritos/${id}`, data),
  
  // Delete carpeta
  delete: (id) => api.delete(`/carpetas-favoritos/${id}`)
};

// ============ USERS ============
export const userService = {
  // Get user profile
  getProfile: () => api.get('/users/profile'),
  
  // Update profile
  updateProfile: (data) => api.put('/users/profile', data),
  
  // Search users (for adding alumnos)
  search: (query, role = null) => 
    api.get('/users/search', { params: { q: query, role } }),
  
  // Get user by email
  getByEmail: (email) => api.get('/users/by-email', { params: { email } })
};

export default api;
