'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import '@/styles/stepny-desk.css';

export type DeskTool = 'pen' | 'line' | 'rect' | 'circle' | 'triangle' | 'eraser';

export interface DeskStroke {
  tool: DeskTool;
  color: string;
  width: number;
  points: { x: number; y: number }[];
}

export interface InteractiveDeskProps {
  topicId: string;
  taskId?: string | null;
  studentId?: string; // Передаётся, когда доску открывает тьютор
  title?: string;
  initialPages?: Record<number, DeskStroke[]>;
  readOnly?: boolean;
}

const COLORS = ['#0f172a', '#2563eb', '#dc2626', '#16a34a'];
const MAX_PAGES = 3;

function drawStroke(ctx: CanvasRenderingContext2D, stroke: DeskStroke) {
  if (!stroke.points.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = stroke.tool === 'eraser' ? stroke.width * 3.5 : stroke.width;
  ctx.strokeStyle = stroke.tool === 'eraser' ? '#ffffff' : stroke.color;

  const first = stroke.points[0];
  const last = stroke.points[stroke.points.length - 1];

  ctx.beginPath();
  if (stroke.tool === 'pen' || stroke.tool === 'eraser') {
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < stroke.points.length; i++) {
      ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
    }
    ctx.stroke();
  } else if (stroke.tool === 'line') {
    ctx.moveTo(first.x, first.y);
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  } else if (stroke.tool === 'rect') {
    ctx.strokeRect(first.x, first.y, last.x - first.x, last.y - first.y);
  } else if (stroke.tool === 'circle') {
    const r = Math.hypot(last.x - first.x, last.y - first.y);
    ctx.arc(first.x, first.y, r, 0, Math.PI * 2);
    ctx.stroke();
  } else if (stroke.tool === 'triangle') {
    const topX = (first.x + last.x) / 2;
    ctx.moveTo(topX, first.y);
    ctx.lineTo(last.x, last.y);
    ctx.lineTo(first.x, last.y);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

export function InteractiveDesk({
  topicId,
  taskId = null,
  studentId,
  title = 'Interactive Desk',
  initialPages,
  readOnly = false,
}: InteractiveDeskProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [pages, setPages] = useState<Record<number, DeskStroke[]>>(() => {
    const result: Record<number, DeskStroke[]> = {
      1: initialPages?.[1] || [],
    };
    if (initialPages?.[2]) result[2] = initialPages[2];
    if (initialPages?.[3]) result[3] = initialPages[3];
    return result;
  });

  const [pageCount, setPageCount] = useState<number>(() => {
    if (initialPages?.[3]?.length) return 3;
    if (initialPages?.[2]?.length) return 2;
    return 1;
  });

  const [activePage, setActivePage] = useState<number>(1);
  const [tool, setTool] = useState<DeskTool>('pen');
  const [color, setColor] = useState<string>('#0f172a');
  const [width, setWidth] = useState<number>(2.5);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [saveStatus, setSaveStatus] = useState<string>('');

  const drawingRef = useRef<boolean>(false);
  const currentStrokeRef = useRef<DeskStroke | null>(null);

  // Обновляем при смене пропсов initialPages
  useEffect(() => {
    if (!initialPages) return;
        const nextPages: Record<number, DeskStroke[]> = {
      1: initialPages[1] || [],
    };
    if (initialPages[2]) nextPages[2] = initialPages[2];
    if (initialPages[3]) nextPages[3] = initialPages[3];
    setPages(nextPages);
    if (initialPages[3]?.length) setPageCount(3);
    else if (initialPages[2]?.length) setPageCount(2);
    else setPageCount(1);
  }, [initialPages]);

  const redraw = useCallback(
    (extraStroke?: DeskStroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const list = pages[activePage] || [];
      for (const s of list) {
        drawStroke(ctx, s);
      }
      if (extraStroke) {
        drawStroke(ctx, extraStroke);
      }
    },
    [pages, activePage]
  );

  // Инициализация размера canvas под ширину экрана
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 960;
    canvas.height = 420;
    redraw();
  }, [redraw]);

  // Автосохранение текущей страницы (пустые не сохраняются — удаляются в API)
  const scheduleSave = useCallback(
    (pageIdx: number, strokes: DeskStroke[]) => {
      if (readOnly) return;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      setSaveStatus(strokes.length === 0 ? 'Пустая (не сохраняется)' : 'Сохранение...');

      saveTimerRef.current = setTimeout(async () => {
        try {
          const res = await fetch('/api/lessons/boards', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              topic_id: topicId,
              task_id: taskId,
              student_id: studentId,
              page_index: pageIdx,
              strokes,
            }),
          });
          if (res.ok) {
            setSaveStatus(strokes.length === 0 ? 'Пустая (не сохраняется)' : 'Сохранено');
          } else {
            setSaveStatus('Ошибка сохранения');
          }
        } catch {
          setSaveStatus('Ошибка сети');
        }
      }, 650);
    },
    [readOnly, topicId, taskId, studentId]
  );

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (readOnly) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getCoords(e);
    currentStrokeRef.current = {
      tool,
      color,
      width,
      points: [pt],
    };
    redraw(currentStrokeRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !currentStrokeRef.current) return;
    const pt = getCoords(e);
    if (tool === 'pen' || tool === 'eraser') {
      currentStrokeRef.current.points.push(pt);
    } else {
      currentStrokeRef.current.points = [currentStrokeRef.current.points[0], pt];
    }
    redraw(currentStrokeRef.current);
  };

  const finishStroke = () => {
    if (!drawingRef.current || !currentStrokeRef.current) return;
    drawingRef.current = false;
    const completed = currentStrokeRef.current;
    currentStrokeRef.current = null;

    setPages((prev) => {
      const nextList = [...(prev[activePage] || []), completed];
      scheduleSave(activePage, nextList);
      return { ...prev, [activePage]: nextList };
    });
  };

  const handleUndo = () => {
    setPages((prev) => {
      const list = prev[activePage] || [];
      if (list.length === 0) return prev;
      const nextList = list.slice(0, -1);
      scheduleSave(activePage, nextList);
      return { ...prev, [activePage]: nextList };
    });
  };

  const handleClear = () => {
    setPages((prev) => {
      scheduleSave(activePage, []);
      return { ...prev, [activePage]: [] };
    });
  };

  const handleAddPage = () => {
    if (pageCount >= MAX_PAGES) return;
    const nextPage = pageCount + 1;
    setPageCount(nextPage);
    setPages((prev) => ({ ...prev, [nextPage]: prev[nextPage] || [] }));
    setActivePage(nextPage);
  };

  return (
    <div className="stepny-desk-box">
      <div className="stepny-desk-pages">
        <div className="stepny-desk-group">
          <strong style={{ fontSize: 13, color: '#0f172a', marginRight: 6 }}>{title}</strong>
          {Array.from({ length: pageCount }, (_, i) => i + 1).map((num) => (
            <button
              key={num}
              type="button"
              className={`stepny-desk-btn ${activePage === num ? 'is-active' : ''}`}
              onClick={() => setActivePage(num)}
            >
              Стр. {num} {(pages[num]?.length || 0) > 0 ? '•' : ''}
            </button>
          ))}
          {!readOnly && pageCount < MAX_PAGES && (
            <button type="button" className="stepny-desk-btn" onClick={handleAddPage}>
              + Страница ({pageCount}/{MAX_PAGES})
            </button>
          )}
        </div>
        <span className="stepny-desk-status">{saveStatus}</span>
      </div>

      {!readOnly && (
        <div className="stepny-desk-toolbar">
          <div className="stepny-desk-group">
            <button
              type="button"
              className={`stepny-desk-btn ${tool === 'pen' ? 'is-active' : ''}`}
              onClick={() => setTool('pen')}
            >
              Ручка
            </button>
            <button
              type="button"
              className={`stepny-desk-btn ${tool === 'line' ? 'is-active' : ''}`}
              onClick={() => setTool('line')}
            >
              Линейка
            </button>
            <button
              type="button"
              className={`stepny-desk-btn ${tool === 'rect' ? 'is-active' : ''}`}
              onClick={() => setTool('rect')}
            >
              ▭
            </button>
            <button
              type="button"
              className={`stepny-desk-btn ${tool === 'circle' ? 'is-active' : ''}`}
              onClick={() => setTool('circle')}
            >
              ◯
            </button>
            <button
              type="button"
              className={`stepny-desk-btn ${tool === 'triangle' ? 'is-active' : ''}`}
              onClick={() => setTool('triangle')}
            >
              △
            </button>
            <button
              type="button"
              className={`stepny-desk-btn ${tool === 'eraser' ? 'is-active' : ''}`}
              onClick={() => setTool('eraser')}
            >
              Ластик
            </button>
          </div>

          <div className="stepny-desk-group">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`stepny-color-dot ${color === c && tool !== 'eraser' ? 'is-active' : ''}`}
                style={{ backgroundColor: c }}
                onClick={() => {
                  setColor(c);
                  if (tool === 'eraser') setTool('pen');
                }}
                aria-label={`Color ${c}`}
              />
            ))}
            <button
              type="button"
              className={`stepny-desk-btn ${width === 2.5 ? 'is-active' : ''}`}
              onClick={() => setWidth(2.5)}
            >
              S
            </button>
            <button
              type="button"
              className={`stepny-desk-btn ${width === 5 ? 'is-active' : ''}`}
              onClick={() => setWidth(5)}
            >
              M
            </button>
            <button
              type="button"
              className={`stepny-desk-btn ${showGrid ? 'is-active' : ''}`}
              onClick={() => setShowGrid((g) => !g)}
            >
              Клетка
            </button>
            <button type="button" className="stepny-desk-btn" onClick={handleUndo}>
              ↩
            </button>
            <button type="button" className="stepny-desk-btn is-danger" onClick={handleClear}>
              Очистить
            </button>
          </div>
        </div>
      )}

      <div className={`stepny-desk-canvas-wrap ${showGrid ? 'has-grid' : ''}`}>
        <canvas
          ref={canvasRef}
          className="stepny-desk-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
        />
      </div>
    </div>
  );
}
