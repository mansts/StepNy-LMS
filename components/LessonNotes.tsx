'use client';

import React, { useState, useEffect, useRef } from 'react';
import '@/styles/stepny-desk.css';

const MAX_IMAGES = 5;

function compressNoteImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Ошибка чтения файла'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Ошибка загрузки изображения'));
      img.onload = () => {
        const maxDim = 960;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function LessonNotes({
  topicId,
  studentId,
  readOnly = false,
}: {
  topicId: string;
  studentId?: string;
  readOnly?: boolean;
}) {
  const [content, setContent] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({ topic_id: topicId });
    if (studentId) qs.set('student_id', studentId);

    fetch(`/api/lessons/notes?${qs.toString()}`, { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.note) return;
        setContent(data.note.content || '');
        setImages(Array.isArray(data.note.images_json) ? data.note.images_json : []);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [topicId, studentId]);

  const handleSave = async (nextContent = content, nextImages = images) => {
    setSaving(true);
    setStatus('');
    try {
      const res = await fetch('/api/lessons/notes', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic_id: topicId,
          student_id: studentId,
          content: nextContent,
          images: nextImages,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || 'Ошибка сохранения');
      } else {
        setStatus('Конспект сохранён');
        setTimeout(() => setStatus(''), 2000);
      }
    } catch {
      setStatus('Ошибка сети');
    } finally {
      setSaving(false);
    }
  };

  const handleFileAdd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (images.length >= MAX_IMAGES) {
      setStatus(`Достигнут лимит: максимум ${MAX_IMAGES} фото в конспекте`);
      return;
    }

    try {
      const compressed = await compressNoteImage(file);
      const next = [...images, compressed];
      setImages(next);
      await handleSave(content, next);
    } catch {
      setStatus('Не удалось обработать изображение');
    }
  };

  const handleRemoveImage = async (idx: number) => {
    const next = images.filter((_, i) => i !== idx);
    setImages(next);
    await handleSave(content, next);
  };

  return (
    <div className="stepny-notes-card">
      <div className="stepny-notes-head-row">
        <div>
          <strong style={{ fontSize: 16, color: '#0f172a' }}>Конспект по теме</strong>
          <div style={{ fontSize: 12.5, color: '#64748b' }}>
            Фото: {images.length} / {MAX_IMAGES} (автосжатие)
          </div>
        </div>

        {!readOnly && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileAdd}
            />
            <button
              type="button"
              className="stepny-sm-btn"
              disabled={images.length >= MAX_IMAGES}
              onClick={() => fileRef.current?.click()}
            >
              + Фото ({images.length}/{MAX_IMAGES})
            </button>
            <button
              type="button"
              className="stepny-sm-btn is-primary"
              disabled={saving}
              onClick={() => handleSave()}
            >
              {saving ? 'Сохранение...' : 'Сохранить конспект'}
            </button>
          </div>
        )}
      </div>

      <textarea
        className="stepny-textarea"
        readOnly={readOnly}
        placeholder="Записывайте сюда важные формулы, правила и заметки по уроку..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />

      {status && (
        <div style={{ marginTop: 8, fontSize: 13, fontWeight: 600, color: '#171c2b' }}>
          {status}
        </div>
      )}

      {images.length > 0 && (
        <div className="stepny-notes-gallery">
          {images.map((src, idx) => (
            <div key={idx} className="stepny-note-img-item">
              <img src={src} alt={`Конспект ${idx + 1}`} />
              {!readOnly && (
                <button
                  type="button"
                  className="stepny-note-img-del"
                  onClick={() => handleRemoveImage(idx)}
                  title="Удалить фото"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
