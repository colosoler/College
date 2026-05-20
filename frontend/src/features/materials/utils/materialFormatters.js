import { MATERIAL_TYPE_LABELS } from '../constants/materialTypes';

const TYPE_BADGE_CLASS = {
  PARCIAL: 'badge-tipo-parcial',
  PARCIAL_RESUELTO: 'badge-tipo-parcial',
  FINAL: 'badge-tipo-final',
  FINAL_RESUELTO: 'badge-tipo-final',
  PRACTICA: 'badge-tipo-practica',
  PRACTICA_RESUELTA: 'badge-tipo-practica',
  APUNTE: 'badge-tipo-apunte',
  RESUMEN: 'badge-tipo-resumen',
  GUIA: 'badge-tipo-guia',
  VIDEO: 'badge-tipo-video',
  PRESENTACION: 'badge-tipo-presentacion',
  OTRO: 'badge-tipo-otro',
};

export function getMaterialTypeLabel(tipo) {
  return MATERIAL_TYPE_LABELS[tipo] || tipo?.replaceAll('_', ' ') || 'Sin tipo';
}

export function getMaterialTypeBadgeClass(tipo) {
  return TYPE_BADGE_CLASS[tipo] || 'badge-tipo-otro';
}

export function formatMaterialDate(date) {
  if (!date) return '';

  try {
    return new Date(date).toLocaleDateString('es-AR');
  } catch {
    return '';
  }
}

export function getMaterialMateriaName(material) {
  return material?.materia?.nombre || material?.materiaNombre || 'Sin materia';
}

export function getMaterialComisionName(material) {
  return material?.comision?.nombre || material?.comisionNombre || 'Sin comision';
}

export function getMaterialProfessorName(material) {
  const profesorData = material?.profesor || material?.user || material?.usuario;
  const fullName = profesorData?.name || profesorData?.surname
    ? `${profesorData?.name || ''} ${profesorData?.surname || ''}`.trim()
    : '';

  return material?.profesorNombre || fullName || profesorData?.username || 'Sin profesor';
}

export function getMaterialTitle(material) {
  return material?.titulo || material?.nombre || 'Sin titulo';
}
