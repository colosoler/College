import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { materialService } from '../Services/api';
import '../styles/custom-theme.css';

function getYouTubeEmbedUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, '');
    let videoId = null;

    if (host === 'youtu.be') {
      videoId = url.pathname.split('/').filter(Boolean)[0];
    } else if (host.endsWith('youtube.com')) {
      if (url.pathname === '/watch') videoId = url.searchParams.get('v');
      if (url.pathname.startsWith('/shorts/')) videoId = url.pathname.split('/')[2];
      if (url.pathname.startsWith('/embed/')) videoId = url.pathname.split('/')[2];
    }

    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  } catch {
    return null;
  }
}

function getGoogleDriveEmbedUrl(value) {
  try {
    const url = new URL(value);
    if (!url.hostname.includes('drive.google.com')) return null;

    const fileIdFromPath = url.pathname.match(/\/file\/d\/([^/]+)/)?.[1];
    const fileId = fileIdFromPath || url.searchParams.get('id');

    return fileId ? `https://drive.google.com/file/d/${fileId}/preview` : null;
  } catch {
    return null;
  }
}

function getEmbeddableLink(value) {
  return getYouTubeEmbedUrl(value) || getGoogleDriveEmbedUrl(value);
}

export const MaterialDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [material, setMaterial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pdfObjectUrl, setPdfObjectUrl] = useState('');
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState('');

  useEffect(() => {
    const loadMaterial = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await materialService.getById(id);
        setMaterial(res.data?.data || res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'No se pudo cargar el material');
      } finally {
        setLoading(false);
      }
    };

    loadMaterial();
  }, [id]);

  const resourceType = material?.tipoRecurso || 'PDF';

  useEffect(() => {
    if (!material || resourceType !== 'PDF') return undefined;

    let objectUrl = '';
    let cancelled = false;

    const loadPdf = async () => {
      try {
        setPdfLoading(true);
        setPdfError('');
        const res = await materialService.getFile(id);
        if (cancelled) return;

        const blob = new Blob([res.data], { type: 'application/pdf' });
        objectUrl = URL.createObjectURL(blob);
        setPdfObjectUrl(objectUrl);
      } catch (err) {
        if (!cancelled) {
          setPdfError(err.response?.data?.message || 'No se pudo cargar la vista previa del PDF');
        }
      } finally {
        if (!cancelled) setPdfLoading(false);
      }
    };

    loadPdf();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setPdfObjectUrl('');
    };
  }, [id, material, resourceType]);

  const embedUrl = useMemo(() => {
    if (!material?.archivo) return null;
    if (resourceType === 'PDF') {
      return pdfObjectUrl;
    }

    return getEmbeddableLink(material.archivo);
  }, [material?.archivo, pdfObjectUrl, resourceType]);

  const pdfFileName = material ? `${material.titulo || 'material'}.pdf` : 'material.pdf';

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-success"><span className="visually-hidden">Cargando...</span></div>
      </div>
    );
  }

  if (error || !material) {
    return (
      <div className="container py-5 text-center">
        <h4>{error || 'Material no encontrado'}</h4>
        <button className="btn btn-primary mt-3" onClick={() => navigate(-1)}>Volver</button>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center mb-4">
        <button className="btn btn-outline-primary me-3" onClick={() => navigate(-1)}>
          <i className="bi bi-arrow-left"></i>
        </button>
        <div className="flex-grow-1">
          <h1 className="h3 fw-bold text-primary-edu mb-1">{material.titulo}</h1>
          <p className="text-muted mb-0">
            {material.materiaNombre || 'Materia'} {material.comisionNombre ? `- ${material.comisionNombre}` : ''}
          </p>
        </div>
        {resourceType === 'PDF' ? (
          <a
            className={`btn btn-outline-primary ${pdfObjectUrl ? '' : 'disabled'}`}
            href={pdfObjectUrl || undefined}
            download={pdfFileName}
          >
            <i className="bi bi-download me-2"></i>Descargar PDF
          </a>
        ) : (
          <a className="btn btn-outline-primary" href={material.archivo} target="_blank" rel="noopener noreferrer">
            <i className="bi bi-box-arrow-up-right me-2"></i>Abrir
          </a>
        )}
      </div>

      <div className="card-edu p-4 mb-4">
        <div className="d-flex flex-wrap gap-2 mb-3">
          <span className="badge bg-primary">{material.tipo?.replaceAll('_', ' ')}</span>
          <span className="badge bg-light text-dark">{resourceType === 'PDF' ? 'PDF' : 'Link externo'}</span>
          {material.profesorNombre && <span className="badge bg-light text-dark">{material.profesorNombre}</span>}
        </div>
        {material.descripcion && <p className="text-muted mb-0">{material.descripcion}</p>}
      </div>

      <div className="card-edu p-3">
        {pdfLoading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success"><span className="visually-hidden">Cargando...</span></div>
          </div>
        ) : pdfError ? (
          <div className="text-center py-5">
            <i className="bi bi-file-earmark-pdf" style={{ fontSize: '3rem', color: 'var(--primary-color)' }}></i>
            <h5 className="mt-3">No se pudo previsualizar el PDF</h5>
            <p className="text-muted">{pdfError}</p>
            {pdfObjectUrl && (
              <a className="btn btn-primary" href={pdfObjectUrl} download={pdfFileName}>
                Descargar PDF
              </a>
            )}
          </div>
        ) : embedUrl ? (
          <div className="ratio ratio-16x9" style={{ minHeight: resourceType === 'PDF' ? 720 : 360 }}>
            <iframe
              src={embedUrl}
              title={material.titulo}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="text-center py-5">
            <i className="bi bi-link-45deg" style={{ fontSize: '3rem', color: 'var(--primary-color)' }}></i>
            <h5 className="mt-3">Este enlace se abre en una pestana nueva</h5>
            <p className="text-muted">{material.archivo}</p>
            <a className="btn btn-primary" href={material.archivo} target="_blank" rel="noopener noreferrer">
              Abrir enlace
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

export default MaterialDetail;
