import { calcularNotaActividad, normalizarRespuesta } from './actividad.service';

jest.mock('../config/prisma', () => ({}));

describe('ActividadService - correccion automatica', () => {
  test('normaliza respuestas escritas ignorando mayusculas, espacios y acentos', () => {
    expect(normalizarRespuesta('  Célula   animal  ')).toBe(normalizarRespuesta('celula animal'));
  });

  test('calcula notas de 1 a 100 segun respuestas correctas', () => {
    expect(calcularNotaActividad(4, 4)).toBe(100);
    expect(calcularNotaActividad(3, 4)).toBe(75);
    expect(calcularNotaActividad(0, 4)).toBe(1);
  });
});
