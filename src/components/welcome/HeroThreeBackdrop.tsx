import { useEffect, useRef } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Decorative WebGL backdrop for the welcome hero: a slowly rotating
 * wireframe icosahedron with an inner glow core and a particle field.
 * Rotation is scrubbed to page scroll and subtly follows the mouse.
 */
export const HeroThreeBackdrop = () => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 1023px)").matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 7);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    mount.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    // Outer wireframe icosahedron
    const wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.6, 1),
      new THREE.MeshBasicMaterial({
        color: 0x80d5cb,
        wireframe: true,
        transparent: true,
        opacity: 0.35,
      })
    );
    group.add(wire);

    // Inner solid core (very subtle)
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.9, 1),
      new THREE.MeshBasicMaterial({
        color: 0x0f766e,
        transparent: true,
        opacity: 0.12,
      })
    );
    group.add(core);

    // Orbiting ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.4, 0.008, 8, 128),
      new THREE.MeshBasicMaterial({ color: 0x80d5cb, transparent: true, opacity: 0.25 })
    );
    ring.rotation.x = Math.PI / 2.4;
    group.add(ring);

    // Particle field
    const particleCount = isMobile ? 120 : 260;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particles = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({ color: 0x80d5cb, size: 0.02, transparent: true, opacity: 0.6 })
    );
    group.add(particles);

    // Layout: right side on desktop, centered-low on mobile
    const place = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (w < 1024) {
        group.position.set(0, -1.4, 0);
        group.scale.setScalar(0.75);
      } else {
        group.position.set(w * 0.28, 0, 0);
        group.scale.setScalar(1);
      }
    };
    place();
    window.addEventListener("resize", place);

    // Mouse parallax
    const mouse = { x: 0, y: 0 };
    const onMouse = (e: MouseEvent) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouse, { passive: true });

    // Scroll-linked rotation + drift (scrubbed)
    const section = mount.closest("section");
    let scrollTween: gsap.core.Tween | undefined;
    if (section && !reducedMotion) {
      scrollTween = gsap.to(group.rotation, {
        y: "+=1.6",
        x: "+=0.5",
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom top",
          scrub: 1,
        },
      });
      // Fade the canvas out as the hero scrolls away
      gsap.to(mount, {
        opacity: 0,
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "60% top",
          scrub: true,
        },
      });
    }

    // Gentle idle float + mouse follow
    const clock = new THREE.Clock();
    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      if (!reducedMotion) {
        wire.rotation.y = t * 0.12;
        wire.rotation.x = t * 0.07;
        core.rotation.y = -t * 0.18;
        core.rotation.z = t * 0.1;
        ring.rotation.z = t * 0.05;
        particles.rotation.y = t * 0.02;
        group.position.y += Math.sin(t * 0.8) * 0.0008;
        group.rotation.y += (mouse.x * 0.12 - group.rotation.y) * 0.03;
        group.rotation.x += (-mouse.y * 0.08 - group.rotation.x) * 0.03;
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", place);
      window.removeEventListener("mousemove", onMouse);
      scrollTween?.scrollTrigger?.kill();
      scrollTween?.kill();
      ScrollTrigger.getAll().forEach((st) => {
        if (st.trigger === section) st.kill();
      });
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          const m = obj.material as THREE.Material | THREE.Material[];
          if (Array.isArray(m)) m.forEach((x) => x.dispose());
          else m.dispose();
        }
      });
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 pointer-events-none"
      style={{ opacity: 0.9 }}
      aria-hidden="true"
    />
  );
};

export default HeroThreeBackdrop;
