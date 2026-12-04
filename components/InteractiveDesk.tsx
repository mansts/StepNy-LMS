'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';

export interface DeskStroke {
  tool: 'pen' | 'eraser' | 'line' | 'arrow' | 'rect' | 'circle' | 'triangle' | 'axes';
  color: string;
  size: number;
  points: { x: number; y: number }[];
}

interface InteractiveDeskProps {
  topicId: string;
  taskId: string | null;
  initialPages?: Record<number, DeskStroke[]>;
  maxPages?: number;
  height?: number;
}

const COLORS = ['#0f172a', '#2563eb', '#dc2626', '#16a34a', '#9333ea'];

export function InteractiveDesk({
  topicId,
  taskId,
  initialPages,
  maxPages = 5,
  height = 420,
}: InteractiveDeskProps) {
  const [pages, setPages] = useState<Record<number, DeskStroke[]>>(() =>
    initialPages && Object.keys(initialPages).length > 0 ? initialPages : { 1: [] }
  );
  const [pageCount, setPageCount] = useState<number>(() => {
    const keys = initialPages ? Object.keys(initialPages).map(Number) : [1];
    return Math.min(maxPages, Math.max(1, ...keys));
  });
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);

  const [tool, setTool] = useState<DeskStroke['tool']>('pen');
  const [color, setColor] = useState<string>('#0f172a');
  const [size, setSize] = useState<number>(2.5);
  const [saving, setSaving] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<boolean>(false);
  const currentStrokeRef = useRef<DeskStroke | null>(null);

  useEffect(() => {
    if (initialPages && Object.keys(initialPages).length > 0) {
      setPages(initialPages);
      const keys = Object.keys(initialPages).map(Number);
      setPageCount(Math.min(maxPages, Math.max(1, ...keys)));
    } else {
      setPages({ 1: [] });
      setPageCount(1);
    }
    setCurrentPage(1);
  }, [topicId, taskId, initialPages, maxPages]);

  const drawStroke = (ctx: CanvasRenderingContext2D, stroke: DeskStroke) => {
    if (!stroke.points.length) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke.tool === 'eraser' ? '#ffffff' : stroke.color;
    ctx.lineWidth = stroke.tool === 'eraser' ? stroke.size * 5 : stroke.size;

    const p0 = stroke.points[0];
    const p1 = stroke.points[stroke.points.length - 1];

    if (stroke.tool === 'pen' || stroke.tool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      ctx.stroke();
    } else if (stroke.tool === 'line') {
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    } else if (stroke.tool === 'arrow') {
      const head = 12;
      const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p1.x - head * Math.cos(angle - Math.PI / 6), p1.y - head * Math.sin(angle - Math.PI / 6));
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p1.x - head * Math.cos(angle + Math.PI / 6), p1.y - head * Math.sin(angle + Math.PI / 6));
      ctx.stroke();
    } else if (stroke.tool === 'rect') {
      ctx.strokeRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
    } else if (stroke.tool === 'circle') {
      const r = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (stroke.tool === 'triangle') {
      ctx.beginPath();
      ctx.moveTo((p0.x + p1.x) / 2, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p0.x, p1.y);
      ctx.closePath();
      ctx.stroke();
    } else if (stroke.tool === 'axes') {
      const cx = (p0.x + p1.x) / 2;
      const cy = (p0.y + p1.y) / 2;
      ctx.beginPath();
      // Ось X
      ctx.moveTo(Math.min(p0.x, p1.x), cy);
      ctx.lineTo(Math.max(p0.x, p1.x), cy);
      // Ось Y
      ctx.moveTo(cx, Math.min(p0.y, p1.y));
      ctx.lineTo(cx, Math.max(p0.y, p1.y));
      ctx.stroke();
    }
    ctx.restore();
  };

  const renderCanvas = useCallback(
    (strokes: DeskStroke[], previewStroke?: DeskStroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Фон: только клетка
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      const step = 24;
      ctx.beginPath();
      for (let x = 0; x <= w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y <= h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      for (const s of strokes) drawStroke(ctx, s);
      if (previewStroke) drawStroke(ctx, previewStroke);
    },
    []
  );

  useEffect(() => {
    renderCanvas(pages[currentPage] || []);
  }, [pages, currentPage, renderCanvas]);

  const saveBoard = async (pageNum: number, strokes: DeskStroke[]) => {
    setSaving(true);
    try {
      await fetch('/api/lessons/boards', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic_id: topicId,
          task_id: taskId,
          board_index: pageNum,
          strokes_json: strokes,
        }),
      });
    } finally {
      setSaving(false);
    }
  };

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getCoords(e);
    currentStrokeRef.current = { tool, color, size, points: [pt] };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !currentStrokeRef.current) return;
    const pt = getCoords(e);
    if (tool === 'pen' || tool === 'eraser') {
      currentStrokeRef.current.points.push(pt);
    } else {
      currentStrokeRef.current.points = [currentStrokeRef.current.points[0], pt];
    }
    renderCanvas(pages[currentPage] || [], currentStrokeRef.current);
  };

  const handlePointerUp = () => {
    if (!drawingRef.current || !currentStrokeRef.current) return;
    drawingRef.current = false;
    const finished = currentStrokeRef.current;
    currentStrokeRef.current = null;

    const nextStrokes = [...(pages[currentPage] || []), finished];
    setPages((prev) => ({ ...prev, [currentPage]: nextStrokes }));
    saveBoard(currentPage, nextStrokes);
  };

  const handleUndo = () => {
    const cur = pages[currentPage] || [];
    if (!cur.length) return;
    const next = cur.slice(0, -1);
    setPages((prev) => ({ ...prev, [currentPage]: next }));
    saveBoard(currentPage, next);
  };

  const handleClear = () => {
    setPages((prev) => ({ ...prev, [currentPage]: [] }));
    saveBoard(currentPage, []);
  };

  const handleAddPage = () => {
    if (pageCount >= maxPages) return;
    const nextNum = pageCount + 1;
    setPageCount(nextNum);
    setPages((prev) => ({ ...prev, [nextNum]: prev[nextNum] || [] }));
    setCurrentPage(nextNum);
  };

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: 16,
        border: '1px solid rgba(15, 23, 42, 0.12)',
        overflow: 'hidden',
        backgroundColor: '#ffffff',
      }}
    >
      {/* Кнопка открытия/закрытия меню инструментов */}
      <div
        className="stepny-no-print"
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 8,
        }}
      >
        <button
          type="button"
          className="stepny-sm-btn"
          style={{
            backgroundColor: 'rgba(255,255,255,0.92)',
            backdropFilter: 'blur(6px)',
            boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
          }}
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? '✕ Скрыть меню' : '✎ Инструменты'}
          {saving ? ' •' : ''}
        </button>

        {menuOpen && (
          <div
            style={{
              backgroundColor: 'rgba(255,255,255,0.96)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(15,23,42,0.12)',
              borderRadius: 14,
              padding: 12,
              boxShadow: '0 12px 28px rgba(15,23,42,0.14)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              maxWidth: 320,
            }}
          >
            {/* Страницы (если maxPages > 1) */}
            {maxPages > 1 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`stepny-tiny-btn ${currentPage === p ? 'is-primary' : ''}`}
                    style={
                      currentPage === p
                        ? { backgroundColor: '#171c2b', color: '#fff', borderColor: '#171c2b' }
                        : undefined
                    }
                    onClick={() => setCurrentPage(p)}
                  >
                    Стр {p}
                  </button>
                ))}
                {pageCount < maxPages && (
                  <button type="button" className="stepny-tiny-btn" onClick={handleAddPage}>
                    + Стр
                  </button>
                )}
              </div>
            )}

            {/* Математические и базовые инструменты */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {[
                { id: 'pen', label: 'Ручка' },
                { id: 'eraser', label: 'Ластик' },
                { id: 'line', label: 'Линейка' },
                { id: 'arrow', label: 'Стрелка' },
                { id: 'rect', label: 'Прямоуг.' },
                { id: 'circle', label: 'Циркуль' },
                { id: 'triangle', label: 'Треуг.' },
                { id: 'axes', label: 'Оси X/Y' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="stepny-tiny-btn"
                  style={
                    tool === item.id
                      ? { backgroundColor: '#171c2b', color: '#fff', borderColor: '#171c2b' }
                      : undefined
                  }
                  onClick={() => setTool(item.id as DeskStroke['tool'])}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Цвета и толщина */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    backgroundColor: c,
                    border: color === c ? '2px solid #0f172a' : '1px solid rgba(0,0,0,0.2)',
                    cursor: 'pointer',
                  }}
                />
              ))}
              <input
                type="range"
                min={1}
                max={8}
                step={0.5}
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
                style={{ width: 70 }}
              />
            </div>

            {/* Действия */}
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="stepny-tiny-btn" onClick={handleUndo}>
                ↩ Назад
              </button>
              <button type="button" className="stepny-tiny-btn is-danger" onClick={handleClear}>
                Очистить
              </button>
            </div>
          </div>
        )}
      </div>

      <canvas
        ref={canvasRef}
        width={1000}
        height={height}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          width: '100%',
          height: `${height}px`,
          display: 'block',
          touchAction: 'none',
          cursor: tool === 'eraser' ? 'cell' : 'crosshair',
        }}
      />
    </div>
  );
}
