export const validateProfilePicture = (file: File | null) => {
  if (!file) return { valid: true, message: '' };

  const validTypes = ["image/jpeg", "image/png", "image/webp"];
  const maxSize = 2 * 1024 * 1024; // 2MB

  if (!validTypes.includes(file.type)) {
    return { valid: false, message: "Formato de imagen no permitido" };
  }

  if (file.size > maxSize) {
    return { valid: false, message: "La imagen no puede superar 2MB" };
  }

  return { valid: true, message: "" };
};

export const validateMaterialPdf = (file: File | null) => {
  if (!file) return { valid: false, message: "Debes seleccionar un archivo PDF" };

  const maxSize = 50 * 1024 * 1024;

  if (file.type !== "application/pdf") {
    return { valid: false, message: "Solo se permiten archivos PDF" };
  }

  if (file.size > maxSize) {
    return { valid: false, message: "El archivo no puede superar los 50 MB" };
  }

  return { valid: true, message: "" };
};
