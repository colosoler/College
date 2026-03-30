import React, { useState } from 'react';
import { Form, InputGroup, Button, Collapse, Row, Col } from 'react-bootstrap';
import { FaSearch, FaFilter, FaTimes } from 'react-icons/fa';

const SearchBar = ({ 
  onSearch, 
  materias = [], 
  profesores = [],
  tipos = ['PDF', 'DOCUMENTO', 'EXCEL', 'PRESENTACION', 'IMAGEN', 'VIDEO', 'ENLACE'],
  showFilters = true 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [filters, setFilters] = useState({
    materia: '',
    profesor: '',
    tipo: '',
    fechaDesde: '',
    fechaHasta: ''
  });

  const handleSearch = (e) => {
    e.preventDefault();
    onSearch && onSearch({
      searchTerm,
      ...filters
    });
  };

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
  };

  const clearFilters = () => {
    setFilters({
      materia: '',
      profesor: '',
      tipo: '',
      fechaDesde: '',
      fechaHasta: ''
    });
    setSearchTerm('');
    onSearch && onSearch({ searchTerm: '' });
  };

  const hasActiveFilters = Object.values(filters).some(v => v !== '') || searchTerm !== '';

  return (
    <div className="search-bar-container mb-4">
      <Form onSubmit={handleSearch}>
        {/* Barra de búsqueda principal */}
        <InputGroup className="mb-2 shadow-sm">
          <InputGroup.Text 
            style={{ 
              backgroundColor: 'var(--bg-white)',
              borderColor: 'var(--border-color)'
            }}
          >
            <FaSearch className="text-muted" />
          </InputGroup.Text>
          <Form.Control
            type="text"
            placeholder="Buscar materiales por título, descripción o materia..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ 
              borderColor: 'var(--border-color)',
              fontSize: '0.95rem'
            }}
          />
          {showFilters && (
            <Button 
              variant="outline-secondary"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="d-flex align-items-center gap-2"
            >
              <FaFilter />
              <span className="d-none d-md-inline">Filtros</span>
              {hasActiveFilters && (
                <span 
                  className="badge rounded-pill"
                  style={{ backgroundColor: 'var(--accent-color)' }}
                >
                  !
                </span>
              )}
            </Button>
          )}
          <Button 
            type="submit"
            style={{ 
              backgroundColor: 'var(--primary-color)',
              borderColor: 'var(--primary-color)'
            }}
          >
            Buscar
          </Button>
        </InputGroup>

        {/* Filtros avanzados */}
        {showFilters && (
          <Collapse in={showAdvanced}>
            <div>
              <div 
                className="p-3 rounded"
                style={{ 
                  backgroundColor: 'var(--bg-light)',
                  border: '1px solid var(--border-color)'
                }}
              >
                <Row className="g-3">
                  {/* Filtro por materia */}
                  <Col md={4} sm={6}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">
                        Materia
                      </Form.Label>
                      <Form.Select
                        size="sm"
                        value={filters.materia}
                        onChange={(e) => handleFilterChange('materia', e.target.value)}
                      >
                        <option value="">Todas las materias</option>
                        {materias.map((materia, idx) => (
                          <option key={idx} value={materia}>
                            {materia}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>

                  {/* Filtro por profesor */}
                  {profesores.length > 0 && (
                    <Col md={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="small fw-semibold text-muted">
                          Profesor
                        </Form.Label>
                        <Form.Select
                          size="sm"
                          value={filters.profesor}
                          onChange={(e) => handleFilterChange('profesor', e.target.value)}
                        >
                          <option value="">Todos los profesores</option>
                          {profesores.map((prof) => (
                            <option key={prof.id} value={prof.id}>
                              {prof.nombre}
                            </option>
                          ))}
                        </Form.Select>
                      </Form.Group>
                    </Col>
                  )}

                  {/* Filtro por tipo */}
                  <Col md={4} sm={6}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">
                        Tipo de archivo
                      </Form.Label>
                      <Form.Select
                        size="sm"
                        value={filters.tipo}
                        onChange={(e) => handleFilterChange('tipo', e.target.value)}
                      >
                        <option value="">Todos los tipos</option>
                        {tipos.map((tipo) => (
                          <option key={tipo} value={tipo}>
                            {tipo}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>

                  {/* Filtro por fecha desde */}
                  <Col md={4} sm={6}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">
                        Desde
                      </Form.Label>
                      <Form.Control
                        type="date"
                        size="sm"
                        value={filters.fechaDesde}
                        onChange={(e) => handleFilterChange('fechaDesde', e.target.value)}
                      />
                    </Form.Group>
                  </Col>

                  {/* Filtro por fecha hasta */}
                  <Col md={4} sm={6}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">
                        Hasta
                      </Form.Label>
                      <Form.Control
                        type="date"
                        size="sm"
                        value={filters.fechaHasta}
                        onChange={(e) => handleFilterChange('fechaHasta', e.target.value)}
                      />
                    </Form.Group>
                  </Col>

                  {/* Botón limpiar filtros */}
                  <Col md={4} sm={6} className="d-flex align-items-end">
                    {hasActiveFilters && (
                      <Button 
                        variant="outline-danger" 
                        size="sm"
                        onClick={clearFilters}
                        className="w-100"
                      >
                        <FaTimes className="me-1" /> Limpiar filtros
                      </Button>
                    )}
                  </Col>
                </Row>
              </div>
            </div>
          </Collapse>
        )}
      </Form>
    </div>
  );
};

export default SearchBar;
