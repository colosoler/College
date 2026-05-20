import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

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
  getAll: (params = {}) => api.get('/materials', { params }),
  
  // Get material by ID
  getById: (id) => api.get(`/materials/${id}`),

  // Get material PDF bytes for inline preview
  getFile: (id) => api.get(`/materials/${id}/file`, { responseType: 'blob' }),

  // Get a validated direct PDF URL for inline preview/download
  getFileUrl: (id) => api.get(`/materials/${id}/file-url`),
  
  // Get materials by comision
  getByComision: (comisionId, params = {}) => 
    api.get(`/materials/comision/${comisionId}`, { params }),
  
  // Get materials for alumno (all from their comisiones)
  getForAlumno: (params = {}) => api.get('/materials/alumno', { params }),
  
  // Get materials uploaded by profesor
  getByProfesor: (params = {}) => api.get('/materials/profesor', { params }),

  // Get lightweight stats for profesor dashboard
  getProfesorStats: () => api.get('/materials/profesor/stats'),
  
  // Upload material file
  uploadFile: (file) => {
    const formData = new FormData();
    formData.append('archivo', file);
    return api.post('/materials/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  
  // Create new material (profesor only)
  create: (data) => api.post('/materials', data),
  
  // Update material (profesor only)
  update: (id, data) => api.put(`/materials/${id}`, data),
  
  // Delete material (profesor only)
  delete: (id) => api.delete(`/materials/${id}`),
  
  // Search materials
  search: (query, params = {}) => 
    api.get('/materials/search', { params: { query, ...params } })
};

// ============ ACTIVIDADES ============
export const actividadService = {
  create: (data) => api.post('/actividades', data),
  getForProfesor: (params = {}) => api.get('/actividades/profesor', { params }),
  getByProfesor: (id) => api.get(`/actividades/profesor/${id}`),
  getForAlumno: (params = {}) => api.get('/actividades/alumno', { params }),
  getByAlumno: (id) => api.get(`/actividades/alumno/${id}`),
  submit: (id, data) => api.post(`/actividades/${id}/responder`, data),
};

// ============ COMISIONES ============
export const comisionService = {
  // Admin: get all comisiones
  getAll: (params = {}) => api.get('/comisiones', { params }),

  // Admin: create comision
  create: (data) => api.post('/comisiones', data),

  // Admin: update comision
  update: (id, data) => api.put(`/comisiones/${id}`, data),

  // Admin: delete comision
  delete: (id) => api.delete(`/comisiones/${id}`),

  // Admin: add materia to comision (with profesor)
  addMateria: (comisionId, materiaId, profesorId) =>
    api.post(`/comisiones/${comisionId}/materias`, { materiaId, profesorId }),

  // Admin: update profesor for a comision-materia
  updateComisionMateria: (comisionMateriaId, profesorId) =>
    api.put(`/comisiones/materias/${comisionMateriaId}`, { profesorId }),

  // Admin: remove materia from comision
  removeMateria: (comisionMateriaId) =>
    api.delete(`/comisiones/materias/${comisionMateriaId}`),

  // Admin: add alumno to comision (by ID)
  addAlumno: (comisionId, alumnoId) =>
    api.post(`/comisiones/${comisionId}/alumnos`, { alumnoId }),

  // Admin: remove alumno from comision
  removeAlumno: (comisionId, alumnoId) =>
    api.delete(`/comisiones/${comisionId}/alumnos/${alumnoId}`),

  // Get comision detail
  getById: (id) => api.get(`/comisiones/${id}`),

  // Profesor: get my comision-materias
  getMyComisiones: () => api.get('/comisiones/profesor'),

  // Alumno: get my comisiones
  getComisionesAlumno: () => api.get('/comisiones/alumno'),
};

// ============ USERS ============
export const userService = {
  // Search users by name/surname (admin only)
  search: (query, role) => api.get('/users/search', { params: { q: query, role } }),

  // Get all users (admin only)
  getAll: (params = {}) => api.get('/users', { params }),
  
  // Get user by ID
  getById: (id) => api.get(`/users/${id}`),
  
  // Create user (admin only)
  create: (data) => api.post('/users', data),
  
  // Update user
  update: (id, data) => api.put(`/users/${id}`, data),
  
  // Delete user (admin only)
  delete: (id) => api.delete(`/users/${id}`),
  
  // Update profile picture
  updateProfilePicture: (id, file) => {
    const formData = new FormData();
    formData.append('image', file);
    return api.put(`/users/${id}/profile-picture`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
};

// ============ MATERIAS ============
export const materiaService = {
  getAll: (params = {}) => api.get('/materias', { params }),
  getById: (id) => api.get(`/materias/${id}`),
  create: (data) => api.post('/materias', data),
  update: (id, data) => api.put(`/materias/${id}`, data),
  delete: (id) => api.delete(`/materias/${id}`),
};

export default api;
