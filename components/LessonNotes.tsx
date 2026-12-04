'use client';

import React, { useState, useEffect, useCallback } from 'react';

interface NoteItem {
  id: string;
  image_url: string;
  file_name?: string;
}

interface LessonNotesProps {
  topicId: string;
  studentId?: string;
  readOnly?: boolean;
}

const MAX_PHOTOS = 10;
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 МБ

export function LessonNotes({ topicId, studentId, readOnly = false }: LessonNotesProps) {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const loadNotes = useCallback(async () => {
    const qs = studentId
      ? `topic_id=${topicId}&student_id=${studentId}`
      : `topic_id=${topicId}`;

    const res = await fetch(`/api/lessons/notes?${qs}`, {
      credentials: 'same-origin',
    });
    if (res.ok) {
      const data = await res.json();
      setNotes(data.notes || []);
    }
  }, [topicId, studentId]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (readOnly) return;
    setError('');
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;

    if (notes.length + files.length > MAX_PHOTOS) {
      setError(`Можно загрузить максимум ${MAX_PHOTOS} фотографий (сейчас: ${notes.length}).`);
      return;
    }

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        setError('Разрешены только фотографии (JPG, PNG, WebP).');
        return;
      }
      if (file.size >= MAX_SIZE_BYTES) {
        setError(`Файл «${file.name}» превышает 5 МБ.`);
        return;
      }
    }

    setUploading(true);
    try {
      for (const file of files) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Ошибка чтения файла'));
          reader.readAsDataURL(file);
        });

        await fetch('/api/lessons/notes', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic_id: topicId,
            image_url: dataUrl,
            file_name: file.name,
          }),
        });
      }
      await loadNotes();
    } catch {
      setError('Не удалось загрузить фотографию.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (readOnly) return;
    const res = await fetch(`/api/lessons/notes?id=${id}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (res.ok) await loadNotes();
  };

  return (
    <div
      style={{
        marginTop: 32,
        padding: 20,
        borderRadius: 18,
        border: '1px solid rgba(15, 23, 42, 0.1)',
        backgroundColor: '#f8fafc',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 12,
        }}
      >
        <div>
          <strong style={{ fontSize: 16, color: '#0f172a' }}>
            {readOnly ? 'Конспект ученика' : 'Загрузить конспект'}
          </strong>
          <div style={{ fontSize: 13, color: '#64748b' }}>
            {readOnly
              ? `Загружено фотографий: ${notes.length}`
              : `До 10 фотографий (только фото), каждая менее 5 МБ • Загружено: ${notes.length}/10`}
          </div>
        </div>

        {!readOnly && notes.length < MAX_PHOTOS && (
          <label className="stepny-btn-outline stepny-no-print" style={{ cursor: 'pointer' }}>
            {uploading ? 'Загрузка...' : '+ Выбрать фото'}
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploading}
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </label>
        )}
      </div>

      {error && (
        <div style={{ color: '#dc2626', fontSize: 13.5, marginBottom: 10, fontWeight: 500 }}>
          {error}
        </div>
      )}

      {notes.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
            gap: 10,
          }}
        >
          {notes.map((n) => (
            <div
              key={n.id}
              style={{
                position: 'relative',
                borderRadius: 12,
                overflow: 'hidden',
                border: '1px solid rgba(15,23,42,0.1)',
                backgroundColor: '#fff',
              }}
            >
              <img
                src={n.image_url}
                alt={n.file_name || 'Конспект'}
                style={{ width: '100%', height: 110, objectFit: 'cover', display: 'block' }}
              />
              {!readOnly && (
                <button
                  type="button"
                  className="stepny-no-print"
                  onClick={() => handleDelete(n.id)}
                  style={{
                    position: 'absolute',
                    top: 6,
                    right: 6,
                    width: 24,
                    height: 24,
                    borderRadius: 999,
                    border: 'none',
                    backgroundColor: 'rgba(15,23,42,0.75)',
                    color: '#fff',
                    cursor: 'pointer',
                    fontSize: 14,
                  }}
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
