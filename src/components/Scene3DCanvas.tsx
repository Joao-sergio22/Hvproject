"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface Scene3DCanvasProps {
  intensity?: "normal" | "celebration";
}

export default function Scene3DCanvas({
  intensity = "normal",
}: Scene3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100
    );
    camera.position.z = 12.5;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    // Bright studio daylight lighting for tactile matte-satin 3D toys
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.35);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.15);
    dirLight.position.set(6, 10, 9);
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0xc4b5fd, 0.65);
    rimLight.position.set(-8, -4, 5);
    scene.add(rimLight);

    const shapesGroup = new THREE.Group();
    scene.add(shapesGroup);

    // Floating tactile 3D Kahoot geometric solids positioned cleanly along the margins
    const configs = [
      {
        geo: new THREE.TetrahedronGeometry(1.05, 0),
        color: 0xe21b3c, // Kahoot Crimson △
        pos: [-6.6, 3.0, -1.6],
        rotSpeed: [0.006, 0.009],
      },
      {
        geo: new THREE.OctahedronGeometry(0.95, 0),
        color: 0x1368ce, // Kahoot Cobalt ◇
        pos: [6.7, 2.7, -2.0],
        rotSpeed: [0.007, 0.006],
      },
      {
        geo: new THREE.IcosahedronGeometry(0.92, 0),
        color: 0xd89e00, // Kahoot Gold ○
        pos: [-6.1, -3.1, -2.2],
        rotSpeed: [0.006, 0.009],
      },
      {
        geo: new THREE.BoxGeometry(1.2, 1.2, 1.2),
        color: 0x26890c, // Kahoot Emerald □
        pos: [6.3, -2.8, -1.8],
        rotSpeed: [0.008, 0.007],
      },
      {
        geo: new THREE.TorusGeometry(0.75, 0.28, 20, 48),
        color: 0x46178f, // Kahoot Royal Plum
        pos: [0.6, 4.4, -4.5],
        rotSpeed: [0.005, 0.008],
      },
    ] as const;

    const meshes: Array<{
      mesh: THREE.Mesh;
      baseY: number;
      phase: number;
      rotSpeed: readonly [number, number];
    }> = [];

    configs.forEach((cfg, idx) => {
      const mat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        roughness: 0.32,
        metalness: 0.08,
        transparent: true,
        opacity: 0.88,
      });
      const mesh = new THREE.Mesh(cfg.geo, mat);
      mesh.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      shapesGroup.add(mesh);
      meshes.push({
        mesh,
        baseY: cfg.pos[1],
        phase: idx * 1.2,
        rotSpeed: cfg.rotSpeed,
      });
    });

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize, { passive: true });

    let frameId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      const elapsed = clock.getElapsedTime();
      const speedMult = intensity === "celebration" ? 1.7 : 1;

      if (!prefersReducedMotion) {
        for (const item of meshes) {
          item.mesh.rotation.x += item.rotSpeed[0] * speedMult;
          item.mesh.rotation.y += item.rotSpeed[1] * speedMult;
          item.mesh.position.y =
            item.baseY + Math.sin(elapsed * 0.85 + item.phase) * 0.35;
        }
        camera.position.x += (pointer.x * 0.65 - camera.position.x) * 0.035;
        camera.position.y += (-pointer.y * 0.45 - camera.position.y) * 0.035;
        camera.lookAt(0, 0, -1);
      }

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      meshes.forEach(({ mesh }) => {
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [intensity]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden opacity-55 transition-opacity duration-300 dark:opacity-35"
    />
  );
}
