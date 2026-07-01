import { useRef } from 'react';

const RADIUS = 50;

// On-screen virtual joystick for touch devices. Reports a normalized
// {x, y} vector (-1..1) to the engine via onMove; resets to {0,0} on
// release. Pure pointer events — works for touch, pen, and mouse alike.
export default function TouchJoystick({ onMove, onSprintStart, onSprintEnd }) {
  const baseRef = useRef(null);
  const knobRef = useRef(null);
  const activePointer = useRef(null);

  const handlePointerDown = (e) => {
    activePointer.current = e.pointerId;
    e.target.setPointerCapture(e.pointerId);
    updateFromEvent(e);
  };

  const updateFromEvent = (e) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > RADIUS) {
      dx = (dx / dist) * RADIUS;
      dy = (dy / dist) * RADIUS;
    }
    if (knobRef.current) {
      knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
    }
    onMove?.(dx / RADIUS, dy / RADIUS);
  };

  const handlePointerMove = (e) => {
    if (activePointer.current !== e.pointerId) return;
    updateFromEvent(e);
  };

  const release = (e) => {
    if (activePointer.current !== e.pointerId) return;
    activePointer.current = null;
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
    onMove?.(0, 0);
  };

  return (
    <div className="touch-controls">
      <div
        ref={baseRef}
        className="joystick-base"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={release}
        onPointerCancel={release}
        aria-label="Movement joystick"
      >
        <div ref={knobRef} className="joystick-knob" />
      </div>

      <button
        type="button"
        className="sprint-btn"
        onPointerDown={() => onSprintStart?.()}
        onPointerUp={() => onSprintEnd?.()}
        onPointerLeave={() => onSprintEnd?.()}
        onPointerCancel={() => onSprintEnd?.()}
        aria-label="Sprint"
      >
        Sprint
      </button>
    </div>
  );
}
