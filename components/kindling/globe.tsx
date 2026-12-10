"use client";

import createGlobe from "cobe";
import { useEffect, useRef } from "react";
import type { Pledge, Project } from "@/lib/kindling";

type ArcState = { from: [number, number]; to: [number, number]; born: number; fresh: boolean };

export function Globe({ pledges, projects }: { pledges: Pledge[]; projects: Project[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const arcsRef = useRef<ArcState[]>([]);
  const seen = useRef<Set<number>>(new Set());
  const projectsRef = useRef(projects);
  projectsRef.current = projects;

  // Turn pledges into arcs. Pledges seen on first render draw instantly; later ones fly in.
  useEffect(() => {
    const first = seen.current.size === 0;
    const byId = new Map(projectsRef.current.map((p) => [p.id, p]));
    const recent = [...pledges].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 40);
    for (const p of recent) {
      if (seen.current.has(p.id)) continue;
      seen.current.add(p.id);
      const proj = byId.get(p.project_id);
      if (!proj) continue;
      arcsRef.current.unshift({
        from: [p.donor_lat, p.donor_lng],
        to: [proj.lat, proj.lng],
        born: first ? 0 : performance.now(),
        fresh: !first,
      });
    }
    arcsRef.current = arcsRef.current.slice(0, 40);
  }, [pledges]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let width = canvas.offsetWidth;
    let phi = 0.2;
    let raf = 0;
    const onResize = () => (width = canvas.offsetWidth);
    window.addEventListener("resize", onResize);

    const globe = createGlobe(canvas, {
      devicePixelRatio: 2,
      width: width * 2,
      height: width * 2,
      phi,
      theta: 0.25,
      dark: 1,
      diffuse: 1.4,
      mapSamples: 18000,
      mapBrightness: 5,
      mapBaseBrightness: 0.03,
      baseColor: [0.16, 0.12, 0.24],
      markerColor: [1, 0.78, 0.34],
      glowColor: [1, 0.42, 0.17],
      arcColor: [1, 0.42, 0.17],
      arcWidth: 0.6,
      arcHeight: 0.35,
      markers: [],
      arcs: [],
    });

    const tick = () => {
      phi += 0.0035;
      const now = performance.now();
      const arcs = arcsRef.current.map((a) => {
        const t = a.born === 0 ? 1 : Math.min(1, (now - a.born) / 1400);
        const fresh = a.fresh && now - a.born < 4000;
        return {
          from: a.from,
          to: a.to,
          progress: t,
          color: (fresh ? [1, 0.24, 0.5] : [1, 0.42, 0.17]) as [number, number, number],
        };
      });
      const markers = [
        ...projectsRef.current.map((p) => ({ location: [p.lat, p.lng] as [number, number], size: 0.07, color: [1, 0.78, 0.34] as [number, number, number] })),
        ...arcsRef.current.slice(0, 40).map((a) => ({ location: a.from, size: 0.025, color: [0.96, 0.94, 0.92] as [number, number, number] })),
      ];
      globe.update({ phi, width: width * 2, height: width * 2, arcs, markers });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    requestAnimationFrame(() => (canvas.style.opacity = "1"));

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      globe.destroy();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="aspect-square w-full opacity-0 transition-opacity duration-1000"
      style={{ contain: "layout paint size" }}
    />
  );
}
