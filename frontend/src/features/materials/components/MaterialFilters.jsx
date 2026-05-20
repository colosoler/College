import { useMemo, useState } from 'react';
import { MATERIAL_TYPES } from '../constants/materialTypes';

function SearchableFilter({ label, icon, value, options, onChange, allLabel, placeholder }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const selected = options.find((option) => String(option.value) === String(value));
  const normalizedSearch = search.trim().toLowerCase();
  const filteredOptions = normalizedSearch
    ? options.filter((option) =>
        `${option.label} ${option.meta || ''}`.toLowerCase().includes(normalizedSearch)
      )
    : options;

  const handleSelect = (nextValue) => {
    onChange(nextValue);
    setOpen(false);
    setSearch('');
  };

  return (
    <div className="admin-filter-control">
      <button
        type="button"
        className={`admin-filter-trigger ${value ? 'active' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <i className={`bi ${icon}`} />
        <span>
          <small>{label}</small>
          <strong>{selected?.label || allLabel}</strong>
        </span>
        <i className="bi bi-chevron-down ms-auto" />
      </button>

      {open && (
        <div className="admin-filter-menu">
          <div className="admin-search-bar admin-filter-search">
            <i className="bi bi-search admin-search-icon" />
            <input
              className="form-control form-control-sm"
              type="search"
              placeholder={placeholder}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              autoFocus
            />
          </div>

          <button
            type="button"
            className={`admin-filter-option ${!value ? 'active' : ''}`}
            onClick={() => handleSelect('')}
          >
            {allLabel}
          </button>

          {filteredOptions.length === 0 ? (
            <div className="admin-filter-empty">Sin resultados</div>
          ) : (
            filteredOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`admin-filter-option ${String(value) === String(option.value) ? 'active' : ''}`}
                onClick={() => handleSelect(String(option.value))}
              >
                <span>{option.label}</span>
                {option.meta && <small>{option.meta}</small>}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function SelectFilter({ value, onChange, options, allLabel }) {
  return (
    <select className="form-select form-control-edu" value={value} onChange={(event) => onChange(event.target.value)}>
      {allLabel && <option value="">{allLabel}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select>
  );
}

export function MaterialFilters({
  filters,
  onFilterChange,
  onClear,
  hasActiveFilters,
  searchPlaceholder = 'Buscar materiales...',
  materiaOptions = [],
  comisionOptions = [],
  profesorOptions = [],
  showTipo = true,
  showMateria = false,
  showComision = false,
  showProfesor = false,
  variant = 'standard',
  title = 'Buscar materiales',
  description = 'Filtra por texto, materia, profesor o comision.',
}) {
  const filterCount = useMemo(
    () => [showMateria, showComision, showProfesor, showTipo].filter(Boolean).length,
    [showMateria, showComision, showProfesor, showTipo]
  );
  const queryCol = filterCount > 2 ? 'col-12 col-md-4' : 'col-md-6';
  const selectCol = filterCount > 2 ? 'col-12 col-md-2' : 'col-md-4';

  if (variant === 'admin') {
    return (
      <div className="card border-0 shadow-sm mb-4">
        <div className="admin-card-head">
          <h5 className="mb-1">{title}</h5>
          <p className="text-muted mb-0">{description}</p>
        </div>
        <div className="admin-card-body">
          <div className="admin-material-filters">
            <div className="admin-search-bar admin-material-query">
              <i className="bi bi-search admin-search-icon" />
              <input
                className="form-control"
                type="search"
                placeholder={searchPlaceholder}
                value={filters.query}
                onChange={(event) => onFilterChange('query', event.target.value)}
              />
            </div>

            <SearchableFilter
              label="Materia"
              icon="bi-book"
              value={filters.materiaId}
              options={materiaOptions}
              onChange={(value) => onFilterChange('materiaId', value)}
              allLabel="Todas las materias"
              placeholder="Buscar materia..."
            />

            <SearchableFilter
              label="Profesor"
              icon="bi-person"
              value={filters.profesorId}
              options={profesorOptions}
              onChange={(value) => onFilterChange('profesorId', value)}
              allLabel="Todos los profesores"
              placeholder="Buscar profesor..."
            />

            <SearchableFilter
              label="Comision"
              icon="bi-people"
              value={filters.comisionId}
              options={comisionOptions}
              onChange={(value) => onFilterChange('comisionId', value)}
              allLabel="Todas las comisiones"
              placeholder="Buscar comision..."
            />

            <button
              type="button"
              className="btn btn-outline-secondary admin-filter-clear"
              onClick={onClear}
              disabled={!hasActiveFilters}
            >
              Limpiar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card-edu p-3 mb-4">
      <div className="row g-3 align-items-center">
        <div className={queryCol}>
          <div className="search-bar">
            <i className="bi bi-search search-icon" />
            <input
              type="text"
              className="form-control"
              placeholder={searchPlaceholder}
              value={filters.query}
              onChange={(event) => onFilterChange('query', event.target.value)}
            />
          </div>
        </div>

        {showMateria && (
          <div className={selectCol}>
            <SelectFilter
              value={filters.materiaId}
              onChange={(value) => onFilterChange('materiaId', value)}
              options={materiaOptions}
              allLabel="Todas las materias"
            />
          </div>
        )}

        {showComision && (
          <div className={selectCol}>
            <SelectFilter
              value={filters.comisionId}
              onChange={(value) => onFilterChange('comisionId', value)}
              options={comisionOptions}
              allLabel="Todas las comisiones"
            />
          </div>
        )}

        {showProfesor && (
          <div className={selectCol}>
            <SelectFilter
              value={filters.profesorId}
              onChange={(value) => onFilterChange('profesorId', value)}
              options={profesorOptions}
              allLabel="Todos los profesores"
            />
          </div>
        )}

        {showTipo && (
          <div className={selectCol}>
            <SelectFilter
              value={filters.tipo}
              onChange={(value) => onFilterChange('tipo', value)}
              options={MATERIAL_TYPES}
            />
          </div>
        )}

        <div className="col-12 col-md-2">
          <button className="btn btn-outline-primary w-100" onClick={onClear} disabled={!hasActiveFilters}>
            Limpiar
          </button>
        </div>
      </div>
    </div>
  );
}
