"use client";

import { useEffect, useRef } from "react";

import { cx } from "@/utils/cx";

const CHARACTERS = "01MCDA<>[]{}#$%";
const CELL_WIDTH = 18;
const CELL_HEIGHT = 24;
const FRAME_INTERVAL = 1000 / 18;

type GlitchCell = {
  character: string;
  opacity: number;
  accent: boolean;
};

function randomCharacter() {
  return CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
}

export function LetterGlitch({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const root = document.documentElement;
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let ratio = 1;
    let columns = 0;
    let rows = 0;
    let cells: GlitchCell[] = [];
    let accentColor = "";
    let textColor = "";
    let frame = 0;
    let lastFrame = 0;

    const readColors = () => {
      const styles = getComputedStyle(root);
      accentColor = styles.getPropertyValue("--color-accent-500").trim();
      textColor = styles.getPropertyValue("--color-text-tertiary").trim();
    };

    const render = (timestamp: number) => {
      frame = 0;
      if (!width || !height) return;
      if (!motionPreference.matches && timestamp - lastFrame < FRAME_INTERVAL) {
        frame = requestAnimationFrame(render);
        return;
      }

      lastFrame = timestamp;
      context.clearRect(0, 0, width, height);
      context.font = "14px ui-monospace, SFMono-Regular, Menlo, monospace";
      context.textAlign = "center";
      context.textBaseline = "middle";

      cells.forEach((cell, index) => {
        if (!motionPreference.matches) {
          cell.opacity *= 0.975;
          if (Math.random() < 0.012) {
            cell.character = randomCharacter();
            cell.opacity = 0.12 + Math.random() * 0.3;
            cell.accent = Math.random() < 0.24;
          }
        }

        if (cell.opacity < 0.015) return;
        const x = (index % columns) * CELL_WIDTH + CELL_WIDTH / 2;
        const y = Math.floor(index / columns) * CELL_HEIGHT + CELL_HEIGHT / 2;
        context.globalAlpha = cell.opacity;
        context.fillStyle = cell.accent ? accentColor : textColor;
        context.fillText(cell.character, x, y);
      });

      context.globalAlpha = 1;
      if (!motionPreference.matches) frame = requestAnimationFrame(render);
    };

    const scheduleRender = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      columns = Math.ceil(width / CELL_WIDTH);
      rows = Math.ceil(height / CELL_HEIGHT);
      cells = Array.from({ length: columns * rows }, () => ({
        character: randomCharacter(),
        opacity: Math.random() < 0.24 ? 0.06 + Math.random() * 0.1 : 0,
        accent: false,
      }));
      scheduleRender();
    };

    readColors();
    const resizeObserver = new ResizeObserver(resize);
    const themeObserver = new MutationObserver(() => {
      readColors();
      scheduleRender();
    });
    resizeObserver.observe(canvas);
    themeObserver.observe(root, { attributes: true, attributeFilter: ["class"] });
    motionPreference.addEventListener("change", scheduleRender);
    resize();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      motionPreference.removeEventListener("change", scheduleRender);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={cx("pointer-events-none size-full", className)}
      aria-hidden="true"
    />
  );
}
