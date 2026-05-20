export const MATERIAL_TYPES = [
  { value: '', label: 'Todos los tipos' },
  { value: 'PARCIAL', label: 'Parcial' },
  { value: 'PARCIAL_RESUELTO', label: 'Parcial Resuelto' },
  { value: 'FINAL', label: 'Final' },
  { value: 'FINAL_RESUELTO', label: 'Final Resuelto' },
  { value: 'PRACTICA', label: 'Practica' },
  { value: 'PRACTICA_RESUELTA', label: 'Practica Resuelta' },
  { value: 'APUNTE', label: 'Apunte' },
  { value: 'RESUMEN', label: 'Resumen' },
  { value: 'GUIA', label: 'Guia' },
  { value: 'VIDEO', label: 'Video' },
  { value: 'PRESENTACION', label: 'Presentacion' },
  { value: 'OTRO', label: 'Otro' },
];

export const MATERIAL_TYPE_LABELS = MATERIAL_TYPES.reduce((labels, item) => {
  if (item.value) labels[item.value] = item.label;
  return labels;
}, {});
