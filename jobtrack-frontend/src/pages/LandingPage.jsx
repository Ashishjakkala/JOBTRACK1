import React, { useEffect, useRef, useState } from "react";

import {

  ArrowRight,

  ArrowUpRight,

  CalendarCheck,

  Check,


  FileText,

  GraduationCap,

  Mail,

  Menu,

  Search,

  Sparkles,

  Target,

  TrendingUp,

  X,

} from "lucide-react";

import Logo from "../components/Logo";



const LandingPage = ({ user, onLogin, onGetStarted, onDashboard }) => {

  const hasToken = typeof window !== "undefined" && !!localStorage.getItem("access");
  const isAuth = !!user || hasToken;

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const [scrollProgress, setScrollProgress] = useState(0);

  const shaderCanvasRef = useRef(null);
  const threeContainerRef = useRef(null);
  const cursorRef = useRef(null);

  const closeMenu = () => setMenuOpen(false);

  /* -----------------------------------------------------------
     TRACK SCROLL PROGRESS FOR CONSTANT NAVBAR INDICATOR
     Moves horizontally from left to right as the user scrolls
  ----------------------------------------------------------- */
  useEffect(() => {
    let ticking = false;

    const updateScrollProgress = () => {
      const scrollTop =
        window.scrollY ||
        document.documentElement.scrollTop ||
        document.body.scrollTop ||
        0;

      const scrollHeight =
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight;

      if (scrollHeight > 0) {
        const progress = Math.min(
          100,
          Math.max(0, (scrollTop / scrollHeight) * 100)
        );
        setScrollProgress(progress);
      } else {
        setScrollProgress(0);
      }
      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScrollProgress);
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    updateScrollProgress();

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);



  const scrollToSection = (id) => {

    closeMenu();

    const section = document.getElementById(id);

    if (section) {

      section.scrollIntoView({ behavior: "smooth", block: "start" });

    }

  };



  useEffect(() => {

    const sectionIds = ["how-it-works", "features", "pricing", "about"];

    const sections = sectionIds

      .map((id) => document.getElementById(id))

      .filter(Boolean);



    if (!sections.length) return undefined;



    const observer = new IntersectionObserver(

      (entries) => {

        const visible = entries

          .filter((entry) => entry.isIntersecting)

          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];



        if (visible?.target?.id) {

          setActiveSection(visible.target.id);

        }

      },

      { rootMargin: "-25% 0px -60% 0px", threshold: [0.1, 0.25, 0.5] },

    );



    sections.forEach((section) => observer.observe(section));



    return () => observer.disconnect();

  }, []);



  useEffect(() => {

    const revealItems = document.querySelectorAll(

      ".jt-reveal, .jt-scale-in, .jt-cta-reveal",

    );



    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {

      revealItems.forEach((item) => item.classList.add("jt-visible"));

      return undefined;

    }



    const observer = new IntersectionObserver(

      (entries) => {

        entries.forEach((entry) => {

          if (entry.isIntersecting) {

            entry.target.classList.add("jt-visible");

          }

        });

      },

      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" },

    );



    revealItems.forEach((item) => observer.observe(item));

    return () => observer.disconnect();

  }, []);




  // Exact landing-page animated WebGL shader background from the design source.
  useEffect(() => {
    const canvas = shaderCanvasRef.current;
    if (!canvas) return undefined;

    const gl =
      canvas.getContext("webgl", { alpha: true, antialias: false }) ||
      canvas.getContext("experimental-webgl");

    if (!gl) return undefined;

    const vertexShaderSource = `
      attribute vec2 a_position;
      varying vec2 v_texCoord;

      void main() {
        v_texCoord = a_position * 0.5 + 0.5;
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    const fragmentShaderSource = `
      precision highp float;
      varying vec2 v_texCoord;
      uniform float u_time;
      uniform vec2 u_resolution;
      uniform vec2 u_mouse;

      void main() {
        vec2 uv = v_texCoord;
        float t = u_time * 0.4;

        uv.x += 0.15 * sin(uv.y * 5.0 + t);
        uv.y += 0.15 * cos(uv.x * 5.0 + t * 1.1);

        vec3 color1 = vec3(1.0, 1.0, 1.0);
        vec3 color2 = vec3(0.94, 0.99, 0.94);
        vec3 color3 = vec3(0.29, 0.87, 0.5);

        float noise = sin(uv.x * 3.0 + t) * 0.5 + 0.5;
        noise *= cos(uv.y * 3.0 - t * 0.7) * 0.5 + 0.5;

        vec3 finalColor = mix(color1, color2, noise);
        finalColor = mix(finalColor, color3, pow(noise, 2.5) * 0.4);

        float mouseDistance =
          distance(v_texCoord, u_mouse / max(u_resolution, vec2(1.0)));

        finalColor += vec3(0.03, 0.12, 0.05)
          * smoothstep(0.42, 0.0, mouseDistance);

        float edge = 1.0 - length(v_texCoord - 0.5) * 0.4;
        finalColor *= edge;

        gl_FragColor = vec4(finalColor, 1.0);
      }
    `;

    const createShader = (type, source) => {
      const shader = gl.createShader(type);
      if (!shader) return null;

      gl.shaderSource(shader, source);
      gl.compileShader(shader);

      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }

      return shader;
    };

    const vertexShader = createShader(gl.VERTEX_SHADER, vertexShaderSource);
    const fragmentShader = createShader(
      gl.FRAGMENT_SHADER,
      fragmentShaderSource,
    );

    if (!vertexShader || !fragmentShader) return undefined;

    const program = gl.createProgram();
    if (!program) return undefined;

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      return undefined;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const positionLocation = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(
      positionLocation,
      2,
      gl.FLOAT,
      false,
      0,
      0,
    );

    const timeLocation = gl.getUniformLocation(program, "u_time");
    const resolutionLocation = gl.getUniformLocation(
      program,
      "u_resolution",
    );
    const mouseLocation = gl.getUniformLocation(program, "u_mouse");

    let mouseX = canvas.clientWidth / 2;
    let mouseY = canvas.clientHeight / 2;
    let animationFrame = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(rect.width * dpr));
      const height = Math.max(1, Math.floor(rect.height * dpr));

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const handleMouseMove = (event) => {
      const rect = canvas.getBoundingClientRect();

      if (!rect.width || !rect.height) return;

      mouseX =
        ((event.clientX - rect.left) / rect.width) * canvas.width;
      mouseY =
        (1 -
          (event.clientY - rect.top) / rect.height) *
        canvas.height;
    };

    const render = (time) => {
      resize();

      if (timeLocation) {
        gl.uniform1f(timeLocation, time * 0.001);
      }

      if (resolutionLocation) {
        gl.uniform2f(
          resolutionLocation,
          canvas.width,
          canvas.height,
        );
      }

      if (mouseLocation) {
        gl.uniform2f(mouseLocation, mouseX, mouseY);
      }

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      animationFrame = requestAnimationFrame(render);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handleMouseMove);
    resize();
    animationFrame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);

      if (buffer) gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
    };
  }, []);

  // Exact Three.js floating career objects from the design source.
  useEffect(() => {
    const container = threeContainerRef.current;
    if (!container) return undefined;

    let cancelled = false;
    let cleanupThree = () => {};
    let script = null;

    const initializeThree = () => {
      if (cancelled || !window.THREE || !container) return;

      const THREE = window.THREE;

      while (container.firstChild) {
        container.removeChild(container.firstChild);
      }

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const scene = new THREE.Scene();

      const camera = new THREE.PerspectiveCamera(
        75,
        width / Math.max(height, 1),
        0.1,
        1000,
      );

      camera.position.z = 5;

      const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
      });

      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 2),
      );
      renderer.setSize(width, height);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      container.appendChild(renderer.domElement);

      const ambientLight = new THREE.AmbientLight(
        0xffffff,
        0.9,
      );
      scene.add(ambientLight);

      const directionalLight = new THREE.DirectionalLight(
        0xffffff,
        1,
      );
      directionalLight.position.set(5, 5, 5);
      scene.add(directionalLight);

      const group = new THREE.Group();
      scene.add(group);

      const greenMaterial = new THREE.MeshPhongMaterial({
        color: 0x4ade80,
        shininess: 100,
      });

      const whiteMaterial = new THREE.MeshPhongMaterial({
        color: 0xffffff,
        shininess: 100,
      });

      const goldMaterial = new THREE.MeshPhongMaterial({
        color: 0xffd700,
      });

      // Briefcase
      const bodyGeometry = new THREE.BoxGeometry(
        1.2,
        0.8,
        0.4,
      );

      const handleGeometry = new THREE.TorusGeometry(
        0.2,
        0.05,
        16,
        32,
        Math.PI,
      );

      const briefcaseBody = new THREE.Mesh(
        bodyGeometry,
        greenMaterial,
      );

      const briefcaseHandle = new THREE.Mesh(
        handleGeometry,
        greenMaterial,
      );

      briefcaseHandle.position.y = 0.45;

      const briefcase = new THREE.Group();
      briefcase.add(
        briefcaseBody,
        briefcaseHandle,
      );

      briefcase.position.set(-1.8, 0.8, 0);
      group.add(briefcase);

      // Graduation cap
      const capBaseGeometry = new THREE.BoxGeometry(
        1,
        0.05,
        1,
      );

      const capHatGeometry = new THREE.CylinderGeometry(
        0.3,
        0.35,
        0.4,
        32,
      );

      const capMaterial = new THREE.MeshPhongMaterial({
        color: 0x222222,
      });

      const capBase = new THREE.Mesh(
        capBaseGeometry,
        capMaterial,
      );

      const capHat = new THREE.Mesh(
        capHatGeometry,
        capMaterial,
      );

      capBase.position.y = 0.2;

      const tassel = new THREE.Mesh(
        new THREE.CylinderGeometry(
          0.02,
          0.02,
          0.4,
          8,
        ),
        goldMaterial,
      );

      tassel.position.set(0.5, 0, 0.5);

      const graduationCap = new THREE.Group();
      graduationCap.add(
        capBase,
        capHat,
        tassel,
      );

      graduationCap.position.set(1.8, -0.6, 1);
      group.add(graduationCap);

      // Success checkmark
      const checkGroup = new THREE.Group();

      const checkPartOne = new THREE.Mesh(
        new THREE.BoxGeometry(
          0.1,
          0.3,
          0.1,
        ),
        whiteMaterial,
      );

      checkPartOne.rotation.z = Math.PI / 4;
      checkPartOne.position.set(-0.15, 0, 0);

      const checkPartTwo = new THREE.Mesh(
        new THREE.BoxGeometry(
          0.1,
          0.6,
          0.1,
        ),
        whiteMaterial,
      );

      checkPartTwo.rotation.z = -Math.PI / 4;
      checkPartTwo.position.set(0.1, 0.1, 0);

      checkGroup.add(
        checkPartOne,
        checkPartTwo,
      );

      checkGroup.position.set(0, 1.8, -1);
      group.add(checkGroup);

      let mouseX = 0;
      let mouseY = 0;
      let animationFrame = 0;

      const handleMouseMove = (event) => {
        mouseX =
          (event.clientX / window.innerWidth) * 2 - 1;

        mouseY =
          -(event.clientY / window.innerHeight) * 2 + 1;
      };

      const handleResize = () => {
        const nextWidth =
          container.clientWidth || window.innerWidth;

        const nextHeight =
          container.clientHeight || window.innerHeight;

        camera.aspect =
          nextWidth / Math.max(nextHeight, 1);

        camera.updateProjectionMatrix();

        renderer.setSize(
          nextWidth,
          nextHeight,
        );
      };

      const animate = () => {
        if (cancelled) return;

        animationFrame = requestAnimationFrame(
          animate,
        );

        const time = Date.now() * 0.001;

        briefcase.position.y =
          0.8 + Math.sin(time) * 0.2;

        briefcase.rotation.y += 0.01;

        graduationCap.position.y =
          -0.6 +
          Math.cos(time * 1.2) * 0.15;

        graduationCap.rotation.y -= 0.005;

        checkGroup.position.y =
          1.8 +
          Math.sin(time * 1.5) * 0.25;

        checkGroup.rotation.x += 0.02;

        group.rotation.x +=
          (mouseY * 0.2 - group.rotation.x) *
          0.05;

        group.rotation.y +=
          (mouseX * 0.2 - group.rotation.y) *
          0.05;

        renderer.render(scene, camera);
      };

      window.addEventListener(
        "mousemove",
        handleMouseMove,
      );

      window.addEventListener(
        "resize",
        handleResize,
      );

      animate();

      cleanupThree = () => {
        cancelAnimationFrame(animationFrame);

        window.removeEventListener(
          "mousemove",
          handleMouseMove,
        );

        window.removeEventListener(
          "resize",
          handleResize,
        );

        renderer.dispose();

        bodyGeometry.dispose();
        handleGeometry.dispose();
        capBaseGeometry.dispose();
        capHatGeometry.dispose();

        greenMaterial.dispose();
        whiteMaterial.dispose();
        goldMaterial.dispose();
        capMaterial.dispose();

        if (renderer.domElement.parentNode) {
          renderer.domElement.parentNode.removeChild(
            renderer.domElement,
          );
        }
      };
    };

    if (window.THREE) {
      initializeThree();
    } else {
      script = document.createElement("script");
      script.src =
        "https://ajax.googleapis.com/ajax/libs/threejs/r125/three.min.js";
      script.async = true;
      script.onload = initializeThree;
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
      cleanupThree();

      if (script && script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

  // Smooth custom cursor from the original landing-page design.
  useEffect(() => {
    const cursor = cursorRef.current;

    if (
      !cursor ||
      !window.matchMedia("(pointer: fine)").matches
    ) {
      return undefined;
    }

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let cursorX = mouseX;
    let cursorY = mouseY;
    let animationFrame = 0;

    const lerp = (start, end, amount) =>
      (1 - amount) * start + amount * end;

    const handleMouseMove = (event) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
    };

    const renderCursor = () => {
      cursorX = lerp(cursorX, mouseX, 0.2);
      cursorY = lerp(cursorY, mouseY, 0.2);

      cursor.style.left = `${cursorX}px`;
      cursor.style.top = `${cursorY}px`;

      animationFrame =
        requestAnimationFrame(renderCursor);
    };

    const interactableSelector =
      "a, button, input, select, textarea, [role='button'], .hover-magnetic";

    const handlePointerOver = (event) => {
      if (
        event.target instanceof Element &&
        event.target.closest(interactableSelector)
      ) {
        cursor.classList.add("hovering");
      }
    };

    const handlePointerOut = (event) => {
      if (
        event.target instanceof Element &&
        event.target.closest(interactableSelector)
      ) {
        cursor.classList.remove("hovering");
      }
    };

    window.addEventListener(
      "mousemove",
      handleMouseMove,
    );

    document.addEventListener(
      "mouseover",
      handlePointerOver,
    );

    document.addEventListener(
      "mouseout",
      handlePointerOut,
    );

    animationFrame =
      requestAnimationFrame(renderCursor);

    return () => {
      cancelAnimationFrame(animationFrame);

      window.removeEventListener(
        "mousemove",
        handleMouseMove,
      );

      document.removeEventListener(
        "mouseover",
        handlePointerOver,
      );

      document.removeEventListener(
        "mouseout",
        handlePointerOut,
      );
    };
  }, []);

  const navItems = [

    ["how-it-works", "HOW IT WORKS"],

    ["features", "FEATURES"],

    ["pricing", "PRICING"],

    ["about", "ABOUT"],

  ];



  return (

    <div className="jt-landing min-h-screen overflow-x-clip bg-transparent text-[#0d1c2f]">
      <div className="jt-landing-background" aria-hidden="true">
        <div className="jt-shader-background">
          <canvas ref={shaderCanvasRef} />
        </div>
        <div ref={threeContainerRef} className="jt-three-background" />
      </div>

      <div ref={cursorRef} id="custom-cursor" aria-hidden="true" />

      <style>{`

        .jt-landing {

          --jt-primary: #006d36;

          --jt-green: #4ade80;

          --jt-teal: #2dd4bf;

          --jt-mint: #f0fdf4;

          --jt-slate: #64748b;

          --jt-charcoal: #334155;

          --jt-line: #e2e8f0;

          font-family: Manrope, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;

          background: transparent;

        }

        .jt-landing * { box-sizing: border-box; }

        .jt-landing-background {
          position: fixed;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          overflow: hidden;
        }

        .jt-shader-background,
        .jt-three-background {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
        }

        .jt-shader-background {
          opacity: .74;
          background: transparent;
        }

        .jt-shader-background canvas,
        .jt-three-background canvas {
          display: block;
          width: 100%;
          height: 100%;
        }

        .jt-three-background {
          opacity: .88;
        }

        .jt-landing {
          overflow-x: clip;
        }

        .jt-landing > *:not(.jt-landing-background):not(.jt-nav) {
          position: relative;
          z-index: 5;
        }

        .jt-landing .jt-primary,
        .jt-landing .jt-action-primary {
          position: relative;
          z-index: 1000;
        }

        .jt-landing button, .jt-landing a { -webkit-tap-highlight-color: transparent; }

        .jt-container { width: min(1280px, calc(100% - 32px)); margin: 0 auto; }

        .jt-nav {
          position: -webkit-sticky !important;
          position: sticky !important;
          top: 0 !important;
          z-index: 1000 !important;
          border-bottom: 1px solid rgba(226,232,240,.86);
          background: rgba(248,249,255,.94);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
        }

        .jt-scroll-progress-track {
          position: absolute;
          left: 0;
          bottom: -1px;
          width: 100%;
          height: 3px;
          background: rgba(226, 232, 240, 0.4);
          overflow: hidden;
          pointer-events: none;
          z-index: 1001;
        }

        .jt-scroll-progress-line {
          height: 100%;
          background: linear-gradient(90deg, #059669 0%, #10b981 35%, #2dd4bf 70%, #4ade80 100%);
          box-shadow: 0 0 10px rgba(45, 212, 191, 0.75), 0 0 4px rgba(16, 185, 129, 0.5);
          transition: width 0.08s ease-out;
          border-radius: 0 999px 999px 0;
        }

        .jt-nav-inner { min-height: 78px; display:flex; align-items:center; justify-content:space-between; gap:24px; }

        .jt-brand { display:inline-flex; align-items:center; gap:11px; color:#0d1c2f; text-decoration:none; }

        .jt-brand-copy { display:block; }

        .jt-brand-name { font-size:20px; line-height:1; font-weight:800; letter-spacing:-.045em; }

        .jt-brand-sub { margin-top:4px; color:#64748b; font-size:9px; line-height:1; font-weight:600; letter-spacing:.04em; }

        .jt-nav-links { display:flex; align-items:center; gap:30px; }

        .jt-nav-link, .jt-login { position:relative; border:0; background:transparent; color:#3d4a3e; padding:8px 0; font-size:11px; font-weight:800; letter-spacing:.08em; cursor:pointer; text-decoration:none; transition:color .2s ease; }

        .jt-nav-link:hover, .jt-nav-link.is-active, .jt-login:hover { color:var(--jt-primary); }

        .jt-nav-link.is-active::after { content:""; position:absolute; left:50%; bottom:-7px; width:5px; height:5px; border-radius:999px; background:var(--jt-green); transform:translateX(-50%); }

        .jt-nav-actions { display:flex; align-items:center; gap:18px; }

        .jt-primary { border:0; border-radius:999px; background:linear-gradient(135deg,#4ade80,#2dd4bf); color:#fff; box-shadow:0 10px 25px rgba(45,212,191,.18); cursor:pointer; transition:transform .25s ease,box-shadow .25s ease,filter .25s ease; }

        .jt-primary:hover { transform:translateY(-2px); box-shadow:0 15px 30px rgba(45,212,191,.25); filter:saturate(1.06); }

        .jt-nav-cta { padding:12px 19px; font-size:11px; font-weight:800; letter-spacing:.06em; }

        .jt-menu-button { display:none; width:42px; height:42px; border:1px solid #dbe4df; border-radius:10px; background:rgba(255,255,255,.8); color:#334155; cursor:pointer; }

        .jt-mobile-menu { display:none; padding:14px 0 20px; border-top:1px solid #e2e8f0; }

        .jt-mobile-menu.open { display:grid; gap:7px; }

        .jt-mobile-menu button { width:100%; text-align:left; }



        .jt-hero { position:relative; overflow:hidden; min-height:690px; background:transparent; }

        .jt-hero::before { content:""; position:absolute; inset:0; pointer-events:none; background:radial-gradient(circle at 56% 38%,rgba(74,222,128,.18),transparent 25%),radial-gradient(circle at 90% 50%,rgba(45,212,191,.14),transparent 30%); }

        .jt-hero-grid { position:relative; min-height:690px; display:grid; grid-template-columns:1.02fr .98fr; align-items:center; gap:28px; padding:68px 0 80px; }

        .jt-hero-copy-wrap { position:relative; z-index:5; }

        .jt-eyebrow { display:inline-flex; align-items:center; gap:9px; border:1px solid rgba(74,222,128,.28); border-radius:999px; background:rgba(240,253,244,.78); padding:8px 13px; color:var(--jt-primary); font-size:11px; font-weight:800; letter-spacing:.09em; box-shadow:0 8px 24px rgba(74,222,128,.08); }

        .jt-dot { width:7px; height:7px; border-radius:999px; background:#4ade80; box-shadow:0 0 0 5px rgba(74,222,128,.12); animation:jt-pulse 2s ease-in-out infinite; }

        .jt-hero h1 { max-width:760px; margin:24px 0 0; color:#0d1c2f; font-size:clamp(46px,6.4vw,80px); line-height:.99; letter-spacing:-.055em; font-weight:800; }

        .jt-accent { background:linear-gradient(100deg,#006d36,#10b981 48%,#2dd4bf); -webkit-background-clip:text; background-clip:text; color:transparent; }

        .jt-hero-copy { max-width:610px; margin:25px 0 0; color:#475569; font-size:18px; line-height:1.7; }

        .jt-actions { display:flex; flex-wrap:wrap; gap:12px; margin-top:31px; }

        .jt-action-primary,.jt-action-secondary { min-height:50px; padding:0 23px; border-radius:999px; font-size:11px; font-weight:800; letter-spacing:.07em; display:inline-flex; align-items:center; justify-content:center; gap:10px; cursor:pointer; text-decoration:none; transition:transform .25s ease,background .25s ease,box-shadow .25s ease; }

        .jt-action-primary { border:0; background:linear-gradient(135deg,#4ade80,#2dd4bf); color:#fff; box-shadow:0 12px 28px rgba(45,212,191,.20); }

        .jt-action-primary:hover { transform:translateY(-2px); box-shadow:0 17px 34px rgba(45,212,191,.27); }

        .jt-action-secondary { border:1px solid rgba(74,222,128,.35); background:rgba(255,255,255,.55); color:var(--jt-primary); }

        .jt-action-secondary:hover { transform:translateY(-2px); background:#f0fdf4; }

        .jt-journey { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:29px; color:#64748b; font-size:11px; font-weight:700; }

        .jt-journey-pill { display:inline-flex; align-items:center; gap:6px; padding:7px 10px; border:1px solid rgba(74,222,128,.16); border-radius:999px; background:rgba(255,255,255,.68); }

        .jt-journey-arrow { color:#94a3b8; }



        .jt-visual { position:relative; min-height:550px; isolation:isolate; }

        .jt-orbit { position:absolute; width:500px; height:500px; left:50%; top:50%; border:1px dashed rgba(0,109,54,.18); border-radius:50%; transform:translate(-48%,-48%) rotate(-12deg); animation:jt-orbit 12s ease-in-out infinite; }

        .jt-orbit::before,.jt-orbit::after { content:""; position:absolute; width:10px; height:10px; border-radius:50%; background:#4ade80; box-shadow:0 0 0 8px rgba(74,222,128,.08),0 0 24px rgba(74,222,128,.35); }

        .jt-orbit::before { top:8%; left:15%; } .jt-orbit::after { right:11%; bottom:17%; background:#2dd4bf; }

        .jt-glow-center { position:absolute; inset:13% 10%; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.72),rgba(240,253,244,.25) 48%,transparent 70%); filter:blur(6px); }

        .jt-card { position:absolute; z-index:6; border:1px solid rgba(255,255,255,.9); border-radius:16px; background:rgba(255,255,255,.84); box-shadow:0 18px 45px rgba(13,28,47,.10); backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px); animation:jt-float 5s ease-in-out infinite; }

        .jt-card-ai { left:2%; top:12%; width:225px; padding:17px; }

        .jt-card-score { right:1%; top:43%; width:215px; padding:18px; animation-delay:-1.6s; }

        .jt-card-next { left:12%; bottom:8%; width:250px; padding:16px; animation-delay:-3s; }

        .jt-card-row { display:flex; align-items:center; gap:12px; }

        .jt-icon-box { width:42px; height:42px; display:grid; place-items:center; flex:0 0 auto; border-radius:12px; background:#f0fdf4; color:#006d36; }

        .jt-card-label { margin:0; color:#64748b; font-size:10px; font-weight:800; letter-spacing:.1em; text-transform:uppercase; }

        .jt-card-value { margin:4px 0 0; color:#1e293b; font-size:14px; font-weight:800; }

        .jt-score { margin:4px 0 0; color:#006d36; font-size:31px; line-height:1; font-weight:800; letter-spacing:-.04em; }

        .jt-progress { height:6px; margin-top:14px; overflow:hidden; border-radius:999px; background:#e2e8f0; }

        .jt-progress span { display:block; width:87%; height:100%; border-radius:inherit; background:linear-gradient(90deg,#4ade80,#2dd4bf); }



        .jt-section { padding:104px 0; scroll-margin-top:86px; }

        .jt-section.mint { background:rgba(240,253,244,.62); backdrop-filter:blur(8px); }

        .jt-glass { border:1px solid rgba(255,255,255,.86); border-radius:24px; background:rgba(255,255,255,.64); box-shadow:0 10px 30px rgba(74,222,128,.08); backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px); }

        .jt-section-head { max-width:760px; margin-bottom:48px; }

        .jt-kicker { margin:0; color:#10b981; font-size:11px; font-weight:800; letter-spacing:.14em; text-transform:uppercase; }

        .jt-section-title { margin:12px 0 0; color:#0d1c2f; font-size:clamp(32px,4vw,48px); line-height:1.12; letter-spacing:-.04em; font-weight:800; }

        .jt-section-copy { margin:16px 0 0; color:#64748b; font-size:17px; line-height:1.7; }

        .jt-truth-grid { display:grid; grid-template-columns:5fr 7fr; gap:48px; align-items:center; padding:48px; }

        .jt-truth-label { display:inline-flex; border-left:4px solid #4ade80; padding-left:13px; color:#10b981; font-size:11px; font-weight:800; letter-spacing:.14em; text-transform:uppercase; }

        .jt-truth-title { margin:18px 0 0; color:#0d1c2f; font-size:clamp(32px,4vw,48px); line-height:1.12; letter-spacing:-.04em; font-weight:800; }

        .jt-truth-copy { margin:18px 0 0; color:#3d4a3e; font-size:16px; line-height:1.75; }

        .jt-dashboard-art { min-height:390px; position:relative; overflow:hidden; border-radius:26px; border:2px solid rgba(255,255,255,.9); background:linear-gradient(145deg,#f8f9ff,#ecfff3); box-shadow:0 20px 45px rgba(13,28,47,.08); }

        .jt-dashboard-window { position:absolute; inset:32px; overflow:hidden; border-radius:18px; border:1px solid #dce8df; background:#fff; box-shadow:0 15px 35px rgba(13,28,47,.08); }

        .jt-window-top { height:42px; display:flex; align-items:center; gap:7px; padding:0 15px; border-bottom:1px solid #e8eef2; background:#fbfffc; }

        .jt-window-dot { width:7px; height:7px; border-radius:50%; background:#4ade80; }

        .jt-window-body { display:grid; grid-template-columns:90px 1fr; height:calc(100% - 42px); }

        .jt-window-side { padding:15px 10px; border-right:1px solid #edf2f7; background:#f7fbf8; }

        .jt-side-line { height:7px; margin-bottom:14px; border-radius:999px; background:#dce8df; }

        .jt-side-line.active { width:75%; background:#4ade80; }

        .jt-window-main { padding:18px; }

        .jt-mini-title { width:48%; height:10px; border-radius:999px; background:#1e293b; }

        .jt-mini-sub { width:70%; height:7px; margin-top:10px; border-radius:999px; background:#dbe5e0; }

        .jt-chart { display:flex; align-items:flex-end; gap:9px; height:150px; margin-top:24px; padding:16px; border-radius:14px; background:#f0fdf4; }

        .jt-bar { width:13%; border-radius:8px 8px 3px 3px; background:linear-gradient(180deg,#2dd4bf,#4ade80); }

        .jt-floating-note { position:absolute; right:24px; bottom:22px; display:flex; align-items:center; gap:10px; padding:12px 15px; border-radius:13px; background:#fff; box-shadow:0 12px 28px rgba(13,28,47,.12); }

        .jt-floating-note strong { color:#006d36; font-size:13px; }

        .jt-floating-note span { color:#64748b; font-size:10px; }



        .jt-feature-heading { display:inline-flex; padding:17px 30px; border:1px solid rgba(255,255,255,.9); border-radius:999px; background:rgba(255,255,255,.62); box-shadow:0 10px 30px rgba(74,222,128,.07); }

        .jt-feature-heading h2 { margin:0; color:#006d36; font-size:24px; font-weight:800; }

        .jt-feature-grid { display:grid; grid-template-columns:repeat(12,1fr); gap:18px; margin-top:48px; }

        .jt-feature { min-height:245px; padding:30px; border:1px solid #e2e8f0; border-radius:22px; background:#fff; box-shadow:0 10px 30px rgba(0,0,0,.04); }

        .jt-feature-wide { grid-column:span 8; position:relative; overflow:hidden; }

        .jt-feature-small { grid-column:span 4; background:linear-gradient(145deg,#4ade80,#10b981); color:#fff; border-color:rgba(74,222,128,.5); }

        .jt-feature-third { grid-column:span 5; }

        .jt-feature-art { grid-column:span 7; min-height:300px; position:relative; overflow:hidden; padding:18px; }

        .jt-feature-label { display:inline-flex; padding:7px 12px; border-radius:999px; background:#4ade80; color:#fff; font-size:10px; font-weight:800; letter-spacing:.09em; text-transform:uppercase; }

        .jt-feature h3 { margin:17px 0 0; color:#1e293b; font-size:23px; font-weight:800; }

        .jt-feature-small h3,.jt-feature-small p { color:#fff; }

        .jt-feature p { max-width:600px; margin:11px 0 0; color:#64748b; font-size:14px; line-height:1.75; }

        .jt-feature-link { display:inline-flex; align-items:center; gap:7px; margin-top:22px; border:0; border-radius:999px; background:#fff; padding:10px 16px; color:#006d36; font-size:10px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; cursor:pointer; box-shadow:0 7px 18px rgba(13,28,47,.07); }

        .jt-feature-icon-large { position:absolute; right:28px; bottom:24px; opacity:.95; }

        .jt-feature-art::before { content:""; position:absolute; width:280px; height:280px; right:-90px; bottom:-110px; border-radius:50%; background:rgba(74,222,128,.16); filter:blur(35px); }

        .jt-art-screen { position:relative; z-index:2; height:100%; min-height:264px; overflow:hidden; border-radius:18px; border:1px solid #e2e8f0; background:#fff; box-shadow:0 15px 35px rgba(13,28,47,.08); }

        .jt-art-header { height:42px; display:flex; align-items:center; gap:6px; padding:0 13px; border-bottom:1px solid #e8eef2; }

        .jt-art-header i { width:7px; height:7px; border-radius:50%; background:#4ade80; }

        .jt-art-content { display:grid; grid-template-columns:26% 1fr; height:calc(100% - 42px); }

        .jt-art-side { padding:14px; border-right:1px solid #edf2f7; background:#f8fbf9; }

        .jt-art-side div { height:7px; margin-bottom:13px; border-radius:999px; background:#dbe6df; }

        .jt-art-side div:nth-child(2) { width:75%; background:#4ade80; }

        .jt-art-main { padding:16px; }

        .jt-art-row { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; }

        .jt-art-stat { height:64px; padding:10px; border-radius:10px; background:#f0fdf4; }

        .jt-art-stat b { display:block; color:#006d36; font-size:17px; }

        .jt-art-stat span { color:#64748b; font-size:8px; text-transform:uppercase; letter-spacing:.06em; }

        .jt-art-lines { margin-top:15px; height:120px; padding:15px; border-radius:12px; background:#f8fafc; }

        .jt-art-lines::after { content:""; display:block; width:90%; height:70px; margin-top:15px; background:linear-gradient(160deg,transparent 10%,#4ade80 11%,#4ade80 13%,transparent 14% 30%,#2dd4bf 31%,#2dd4bf 33%,transparent 34% 48%,#10b981 49%,#10b981 51%,transparent 52%); opacity:.7; }



        .jt-stats { display:grid; grid-template-columns:repeat(3,1fr); gap:0; padding:42px 28px; }

        .jt-stat { padding:24px; text-align:center; }

        .jt-stat + .jt-stat { border-left:1px solid #dce8df; }

        .jt-stat strong { display:block; color:#006d36; font-size:clamp(48px,6vw,78px); line-height:1; letter-spacing:-.06em; font-weight:800; }

        .jt-stat:nth-child(2) strong { color:#4ade80; }

        .jt-stat span { display:block; margin-top:10px; color:#64748b; font-size:11px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; }



        .jt-pricing-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:20px; max-width:900px; margin:0 auto; }

        .jt-price { position:relative; padding:34px; border:1px solid #e2e8f0; border-radius:22px; background:#fff; box-shadow:0 10px 30px rgba(0,0,0,.04); }

        .jt-price.featured { border-color:#a7e7bb; box-shadow:0 18px 45px rgba(16,185,129,.10); }

        .jt-price-badge { position:absolute; right:22px; top:22px; padding:6px 10px; border-radius:999px; background:#f0fdf4; color:#006d36; font-size:10px; font-weight:800; letter-spacing:.08em; }

        .jt-price h3 { margin:0; color:#1e293b; font-size:22px; font-weight:800; }

        .jt-price .price { margin-top:15px; color:#0d1c2f; font-size:44px; font-weight:800; letter-spacing:-.05em; }

        .jt-price .price small { color:#64748b; font-size:13px; font-weight:600; letter-spacing:0; }

        .jt-price ul { display:grid; gap:12px; margin:24px 0 28px; padding:0; list-style:none; }

        .jt-price li { display:flex; align-items:center; gap:9px; color:#475569; font-size:14px; }

        .jt-price button { width:100%; min-height:46px; }



        .jt-about-grid { display:grid; grid-template-columns:1.05fr .95fr; gap:22px; align-items:stretch; }

        .jt-about-card { padding:34px; border:1px solid #e2e8f0; border-radius:22px; background:#fff; box-shadow:0 10px 30px rgba(0,0,0,.04); }

        .jt-about-card.highlight { background:linear-gradient(145deg,#f0fdf4,#ecfeff); }

        .jt-about-card h3 { margin:0; color:#1e293b; font-size:26px; line-height:1.25; font-weight:800; }

        .jt-about-card p { margin-top:14px; color:#64748b; font-size:15px; line-height:1.8; }

        .jt-about-points { display:grid; gap:12px; margin-top:22px; }

        .jt-about-point { display:flex; align-items:flex-start; gap:10px; color:#475569; font-size:14px; line-height:1.6; }

        .jt-check { width:21px; height:21px; flex:0 0 auto; display:grid; place-items:center; border-radius:999px; background:#4ade80; color:#fff; }



        .jt-cta { position:relative; overflow:hidden; padding:72px 40px; border-radius:24px; text-align:center; background:linear-gradient(135deg,#0d1c2f,#123f2c 52%,#006d36); color:#fff; box-shadow:0 24px 55px rgba(13,28,47,.16); }

        .jt-cta::before { content:""; position:absolute; width:420px; height:420px; right:-120px; top:-230px; border-radius:50%; background:rgba(74,222,128,.14); filter:blur(5px); }

        .jt-cta h2 { position:relative; margin:0; color:#fff; font-size:clamp(34px,5vw,58px); line-height:1.05; letter-spacing:-.045em; font-weight:800; }

        .jt-cta p { position:relative; max-width:650px; margin:18px auto 0; color:rgba(255,255,255,.72); font-size:16px; line-height:1.7; }

        .jt-cta button { position:relative; margin-top:28px; min-height:50px; padding:0 26px; color:#052e16; font-weight:800; }



        .jt-footer { border-top:1px solid #e2e8f0; padding:46px 0 28px; background:rgba(255,255,255,.72); backdrop-filter:blur(16px); }

        .jt-footer-grid { display:grid; grid-template-columns:1.5fr repeat(3,1fr); gap:30px; }

        .jt-footer h4 { margin:0 0 13px; color:#1e293b; font-size:11px; letter-spacing:.08em; text-transform:uppercase; }

        .jt-footer button { display:block; border:0; background:transparent; padding:5px 0; color:#64748b; font-size:12px; cursor:pointer; }

        .jt-footer button:hover { color:#006d36; }

        .jt-footer-copy { max-width:330px; margin-top:13px; color:#64748b; font-size:13px; line-height:1.7; }

        .jt-footer-bottom { display:flex; justify-content:space-between; gap:16px; margin-top:35px; padding-top:20px; border-top:1px solid #edf2f7; color:#94a3b8; font-size:11px; }



        .jt-reveal,.jt-scale-in,.jt-cta-reveal { opacity:0; transform:translateY(22px); }

        .jt-scale-in { transform:scale(.96); }

        .jt-visible { opacity:1 !important; transform:none !important; transition:opacity .7s ease,transform .7s cubic-bezier(.175,.885,.32,1.275); }

        @keyframes jt-pulse { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(.75);opacity:.55} }

        @keyframes jt-orbit { 0%,100%{transform:translate(-48%,-48%) rotate(-12deg) scale(1)} 50%{transform:translate(-48%,-48%) rotate(-7deg) scale(1.025)} }

        @keyframes jt-float { 0%,100%{transform:translate3d(0,0,0) rotate(0)} 50%{transform:translate3d(0,-10px,0) rotate(.6deg)} }



        @media (max-width: 1000px) {

          .jt-nav-links { display:none; }

          .jt-nav-actions { display:none; }

          .jt-menu-button { display:grid; place-items:center; }

          .jt-hero-grid { grid-template-columns:1fr; padding-top:50px; }

          .jt-hero-copy-wrap { text-align:center; }

          .jt-hero h1,.jt-hero-copy { margin-left:auto; margin-right:auto; }

          .jt-actions { justify-content:center; }

          .jt-journey { justify-content:center; }

          .jt-visual { min-height:480px; }

          .jt-truth-grid { grid-template-columns:1fr; }

          .jt-feature-wide,.jt-feature-small,.jt-feature-third,.jt-feature-art { grid-column:span 6; }

          .jt-about-grid { grid-template-columns:1fr; }

        }

        @media (max-width: 700px) {

          .jt-container { width:min(100% - 24px,1280px); }

          .jt-hero { min-height:auto; }

          .jt-hero-grid { min-height:auto; padding:52px 0 70px; }

          .jt-hero h1 { font-size:44px; }

          .jt-hero-copy { font-size:16px; }

          .jt-actions { flex-direction:column; align-items:stretch; }

          .jt-action-primary,.jt-action-secondary { width:100%; }

          .jt-journey { justify-content:center; }

          .jt-visual { min-height:410px; }

          .jt-orbit { width:360px; height:360px; }

          .jt-card { transform:scale(.82); }

          .jt-card-ai { left:-7%; }

          .jt-card-score { right:-9%; }

          .jt-card-next { left:-3%; bottom:1%; }

          .jt-section { padding:76px 0; }

          .jt-truth-grid { padding:26px; gap:28px; }

          .jt-dashboard-art { min-height:300px; }

          .jt-dashboard-window { inset:20px; }

          .jt-feature-grid { display:grid; grid-template-columns:1fr; }

          .jt-feature-wide,.jt-feature-small,.jt-feature-third,.jt-feature-art { grid-column:1; }

          .jt-stats { grid-template-columns:1fr; padding:20px; }

          .jt-stat + .jt-stat { border-left:0; border-top:1px solid #dce8df; }

          .jt-pricing-grid { grid-template-columns:1fr; }

          .jt-price { padding:27px; }

          .jt-footer-grid { grid-template-columns:1fr 1fr; }

          .jt-footer-grid > div:first-child { grid-column:1 / -1; }

          .jt-footer-bottom { flex-direction:column; }

          .jt-cta { padding:56px 24px; }

        }

        /* Transparent hover ring: never covers button text. */
        #custom-cursor {
          position: fixed;
          top: 0;
          left: 0;
          width: 24px;
          height: 24px;
          border: 2px solid #4ade80;
          border-radius: 50%;
          pointer-events: none;
          z-index: 99999;
          transform: translate(-50%, -50%);
          background: transparent;
          transition:
            width .3s cubic-bezier(.175,.885,.32,1.275),
            height .3s cubic-bezier(.175,.885,.32,1.275),
            background-color .3s,
            border-color .3s,
            box-shadow .3s;
        }

        #custom-cursor.hovering {
          width: 56px;
          height: 56px;
          background: transparent;
          border-color: #4ade80;
          box-shadow: 0 0 0 5px rgba(74,222,128,.10);
        }

        @media (pointer: coarse) {
          #custom-cursor { display: none !important; }
        }

        @media (prefers-reduced-motion: reduce) {

          .jt-landing *, .jt-landing *::before, .jt-landing *::after { animation:none !important; transition:none !important; scroll-behavior:auto !important; }

          .jt-reveal,.jt-scale-in,.jt-cta-reveal { opacity:1 !important; transform:none !important; }

        }

      `}</style>



      <nav className="jt-nav">

        <div className="jt-container jt-nav-inner">

          <button

            type="button"

            className="jt-brand border-0 bg-transparent cursor-pointer"

            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}

            aria-label="Go to JobTrack home"

          >

            <Logo size={40} />

            <span className="jt-brand-copy">

              <span className="jt-brand-name">JobTrack</span>

              {/* <span className="jt-brand-sub">CAREER ASSISTANT</span> */}

            </span>

          </button>



          <div className="jt-nav-links">

            {navItems.map(([id, label]) => (

              <button

                key={id}

                type="button"

                className={`jt-nav-link ${activeSection === id ? "is-active" : ""}`}

                onClick={() => scrollToSection(id)}

              >

                {label}

              </button>

            ))}

          </div>



          <div className="jt-nav-actions">

            {isAuth ? (
              <button
                type="button"
                className="jt-primary jt-nav-cta"
                onClick={onDashboard || onLogin}
                style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
              >
                <span>DASHBOARD</span>
                <span aria-hidden="true">&rarr;</span>
              </button>
            ) : (
              <>
                <button type="button" className="jt-login" onClick={onLogin}>

                  LOGIN

                </button>

                <button type="button" className="jt-primary jt-nav-cta" onClick={onGetStarted}>

                  GET STARTED

                </button>
              </>
            )}

          </div>



          <button

            type="button"

            className="jt-menu-button"

            aria-label={menuOpen ? "Close menu" : "Open menu"}

            onClick={() => setMenuOpen((value) => !value)}

          >

            {menuOpen ? <X size={20} /> : <Menu size={20} />}

          </button>

        </div>



        <div className={`jt-container jt-mobile-menu ${menuOpen ? "open" : ""}`}>

          {navItems.map(([id, label]) => (

            <button

              key={id}

              type="button"

              className="jt-nav-link"

              onClick={() => scrollToSection(id)}

            >

              {label}

            </button>

          ))}

          {isAuth ? (
            <button
              type="button"
              className="jt-primary jt-nav-cta"
              onClick={() => {
                closeMenu();
                if (onDashboard) onDashboard();
                else onLogin?.();
              }}
            >
              DASHBOARD &rarr;
            </button>
          ) : (
            <>
              <button type="button" className="jt-login" onClick={() => { closeMenu(); onLogin?.(); }}>

                LOGIN

              </button>

              <button type="button" className="jt-primary jt-nav-cta" onClick={() => { closeMenu(); onGetStarted?.(); }}>

                GET STARTED

              </button>
            </>
          )}

        </div>

        {/* =====================================================
            SCROLL READING PROGRESS LINE (GRADIENT)
            Constant fixed navbar with horizontal left-to-right line
            ===================================================== */}
        <div
          className="jt-scroll-progress-track"
          aria-hidden="true"
        >
          <div
            className="jt-scroll-progress-line"
            style={{
              width: `${scrollProgress}%`,
            }}
          />
        </div>

      </nav>



      <main>

        <section className="jt-hero">

          <div className="jt-container jt-hero-grid">

            <div className="jt-hero-copy-wrap">

              <div className="jt-eyebrow jt-reveal jt-visible">

                <span className="jt-dot" /> YOUR AI CAREER COPILOT

              </div>



              <h1 className="jt-reveal jt-visible" style={{ transitionDelay: "80ms" }}>

                From <span className="jt-accent">graduation</span><br />

                to your next <span className="jt-accent">opportunity.</span>

              </h1>



              <p className="jt-hero-copy jt-reveal jt-visible" style={{ transitionDelay: "160ms" }}>

                JobTrack brings your applications, interview preparation, Gmail insights, and career progress into one intelligent workspace.

              </p>



              <div className="jt-actions jt-reveal jt-visible" style={{ transitionDelay: "240ms" }}>

                <button type="button" className="jt-action-primary" onClick={onGetStarted}>

                  START YOUR JOURNEY <ArrowRight size={17} />

                </button>

                <button type="button" className="jt-action-secondary" onClick={() => scrollToSection("features")}>

                  EXPLORE JOBTRACK <ArrowUpRight size={17} />

                </button>

              </div>



              <div className="jt-journey jt-reveal jt-visible" style={{ transitionDelay: "320ms" }}>

                <span className="jt-journey-pill"><FileText size={13} /> Resume</span>

                <span className="jt-journey-arrow">→</span>

                <span className="jt-journey-pill"><Search size={13} /> Discover</span>

                <span className="jt-journey-arrow">→</span>

                <span className="jt-journey-pill"><GraduationCap size={13} /> Interview</span>

                <span className="jt-journey-arrow">→</span>

                <span className="jt-journey-pill"><Target size={13} /> Offer</span>

              </div>

            </div>



            <div className="jt-visual jt-scale-in jt-visible">

              <div className="jt-orbit" />

              <div className="jt-glow-center" />

              <div className="jt-card jt-card-ai">

                <div className="jt-card-row">

                  <div className="jt-icon-box"><Sparkles size={19} /></div>

                  <div>

                    <p className="jt-card-label">JOBTRACK AI</p>

                    <p className="jt-card-value">3 matches found</p>

                  </div>

                </div>

              </div>



              <div className="jt-card jt-card-score">

                <div className="flex items-start justify-between gap-4">

                  <div>

                    <p className="jt-card-label">RESUME SCORE</p>

                    <p className="jt-score">87%</p>

                  </div>

                  <div className="jt-icon-box"><TrendingUp size={20} /></div>

                </div>

                <div className="jt-progress"><span /></div>

              </div>



              <div className="jt-card jt-card-next">

                <div className="jt-card-row">

                  <div className="jt-icon-box"><CalendarCheck size={20} /></div>

                  <div>

                    <p className="jt-card-label">NEXT UP</p>

                    <p className="jt-card-value">Interview tomorrow</p>

                  </div>

                </div>

              </div>

            </div>

          </div>

        </section>



        <section id="how-it-works" className="jt-section">

          <div className="jt-container">

            <div className="jt-glass jt-truth-grid">

              <div className="jt-reveal">

                <span className="jt-truth-label">THE SIMPLE TRUTH</span>

                <h2 className="jt-truth-title">People deserve a better job-search process.</h2>

                <p className="jt-truth-copy">

                  Most job seekers spend hours organizing spreadsheets, copying links, checking inboxes, and guessing what to do next. JobTrack brings that work into one organized workspace so you can focus on the opportunities that matter.

                </p>

              </div>



              <div className="jt-dashboard-art jt-scale-in">

                <div className="jt-dashboard-window">

                  <div className="jt-window-top">

                    <span className="jt-window-dot" /><span className="jt-window-dot" /><span className="jt-window-dot" />

                  </div>

                  <div className="jt-window-body">

                    <div className="jt-window-side">

                      <div className="jt-side-line active" />

                      <div className="jt-side-line" />

                      <div className="jt-side-line" />

                      <div className="jt-side-line" />

                    </div>

                    <div className="jt-window-main">

                      <div className="jt-mini-title" />

                      <div className="jt-mini-sub" />

                      <div className="jt-chart">

                        {[42, 72, 54, 88, 66, 100, 78].map((height, index) => (

                          <span key={index} className="jt-bar" style={{ height: `${height}%` }} />

                        ))}

                      </div>

                    </div>

                  </div>

                </div>

                <div className="jt-floating-note">

                  <Sparkles size={17} color="#006d36" />

                  <div><strong>One intelligent workspace</strong><br /><span>Track. Prepare. Progress.</span></div>

                </div>

              </div>

            </div>

          </div>

        </section>



        <section id="features" className="jt-section mint">

          <div className="jt-container">

            <div className="jt-feature-heading jt-reveal">

              <h2>Intelligence at every step.</h2>

            </div>



            <div className="jt-feature-grid">

              <article className="jt-feature jt-feature-wide jt-reveal">

                <span className="jt-feature-label">01 / AUTOMATION</span>

                <h3>Gmail Sync</h3>

                <p>

                  Connect your Gmail account and organize application confirmations, interview invitations, employer responses, and related updates inside your JobTrack timeline.

                </p>

                <button type="button" className="jt-feature-link" onClick={onLogin}>

                  EXPLORE SYNC <ArrowRight size={14} />

                </button>

                <Mail className="jt-feature-icon-large" size={105} strokeWidth={1} color="#4ade80" />

              </article>



              <article className="jt-feature jt-feature-small jt-reveal" style={{ transitionDelay: "100ms" }}>

                <span className="jt-feature-label" style={{ background: "rgba(255,255,255,.2)" }}>02 / INTELLIGENCE</span>

                <h3>AI Interview Prep</h3>

                <p>Prepare with tailored questions and structured practice based on your resume and target role.</p>

                <div className="mt-8 flex justify-end"><Sparkles size={68} strokeWidth={1.2} /></div>

              </article>



              <article className="jt-feature jt-feature-third jt-reveal" style={{ transitionDelay: "160ms" }}>

                <span className="jt-feature-label">03 / DISCOVERY</span>

                <h3>Smart Job Discovery</h3>

                <p>Find opportunities that align with your skills, interests, experience, and job-search goals.</p>

                <div className="mt-7 flex h-11 w-11 items-center justify-center rounded-xl bg-[#f0fdf4] text-[#006d36]"><Search size={20} /></div>

              </article>



              <article className="jt-feature jt-feature-art jt-scale-in" style={{ transitionDelay: "220ms" }}>

                <div className="jt-art-screen">

                  <div className="jt-art-header"><i /><i /><i /></div>

                  <div className="jt-art-content">

                    <div className="jt-art-side"><div /><div /><div /><div /></div>

                    <div className="jt-art-main">

                      <div className="jt-art-row">

                        <div className="jt-art-stat"><b>12</b><span>Applications</span></div>

                        <div className="jt-art-stat"><b>04</b><span>Interviews</span></div>

                        <div className="jt-art-stat"><b>87%</b><span>Resume</span></div>

                      </div>

                      <div className="jt-art-lines" />

                    </div>

                  </div>

                </div>

              </article>

            </div>

          </div>

        </section>



        <section className="jt-section">

          <div className="jt-container">

            <div className="jt-glass jt-stats jt-scale-in">

              <div className="jt-stat"><strong>3x</strong><span>Faster application process</span></div>

              <div className="jt-stat"><strong>85%</strong><span>Interview success focus</span></div>

              <div className="jt-stat"><strong>10k+</strong><span>Career workflows organized</span></div>

            </div>

          </div>

        </section>



        <section id="pricing" className="jt-section mint">

          <div className="jt-container">

            <div className="jt-section-head jt-reveal">

              <p className="jt-kicker">SIMPLE PLANS</p>

              <h2 className="jt-section-title">Start organized. Grow with JobTrack.</h2>

              <p className="jt-section-copy">Choose a simple starting point and move into a focused career workspace when you are ready.</p>

            </div>



            <div className="jt-pricing-grid">

              <article className="jt-price jt-reveal">

                <h3>Starter</h3>

                <div className="price">Free <small>to start</small></div>

                <ul>

                  <li><Check size={17} color="#10b981" /> Application tracking</li>

                  <li><Check size={17} color="#10b981" /> Job discovery</li>

                  <li><Check size={17} color="#10b981" /> Resume workspace</li>

                </ul>

                <button type="button" className="jt-action-secondary" onClick={onGetStarted}>GET STARTED</button>

              </article>



              <article className="jt-price featured jt-reveal" style={{ transitionDelay: "100ms" }}>

                <span className="jt-price-badge">CAREER WORKSPACE</span>

                <h3>JobTrack Pro</h3>

                <div className="price">Pro <small>workspace</small></div>

                <ul>

                  <li><Check size={17} color="#10b981" /> Gmail-powered tracking</li>

                  <li><Check size={17} color="#10b981" /> AI interview preparation</li>

                  <li><Check size={17} color="#10b981" /> Analytics and career insights</li>

                </ul>

                <button type="button" className="jt-primary jt-action-primary" onClick={onGetStarted}>START YOUR JOURNEY</button>

              </article>

            </div>

          </div>

        </section>



        <section id="about" className="jt-section">

          <div className="jt-container">

            <div className="jt-about-grid">

              <article className="jt-about-card highlight jt-reveal">

                <p className="jt-kicker">ABOUT JOBTRACK</p>

                <h3>Less career admin. More career momentum.</h3>

                <p>JobTrack is built around the real workflow of a modern job search: discover roles, track applications, understand employer responses, prepare for interviews, and see your progress in one place.</p>

                <div className="jt-about-points">

                  <div className="jt-about-point"><span className="jt-check"><Check size={13} /></span>Keep applications organized instead of scattered across tabs.</div>

                  <div className="jt-about-point"><span className="jt-check"><Check size={13} /></span>Turn Gmail activity into useful job-search context.</div>

                  <div className="jt-about-point"><span className="jt-check"><Check size={13} /></span>Prepare for interviews with a focused workflow.</div>

                </div>

              </article>



              <article className="jt-about-card jt-reveal" style={{ transitionDelay: "120ms" }}>

                <p className="jt-kicker">YOUR NEXT STEP</p>

                <h3>Build a career workflow that keeps moving.</h3>

                <p>Start with the tools you need today and grow into the full JobTrack workspace as your search develops.</p>

                <button type="button" className="jt-action-primary" onClick={onGetStarted}>START YOUR JOURNEY <ArrowRight size={17} /></button>

              </article>

            </div>

          </div>

        </section>



        <section className="jt-section" style={{ paddingTop: 0 }}>

          <div className="jt-container">

            <div className="jt-cta jt-cta-reveal">

              <h2>Starting, rebuilding, or leveling up — it starts here.</h2>

              <p>Bring your applications, preparation, and career progress into one intelligent workspace.</p>

              <button type="button" className="jt-primary jt-action-primary" onClick={onGetStarted}>

                START YOUR JOURNEY <ArrowRight size={17} />

              </button>

            </div>

          </div>

        </section>

      </main>



      <footer className="jt-footer">

        <div className="jt-container">

          <div className="jt-footer-grid">

            <div>

              <button type="button" className="jt-brand" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>

                <Logo size={40} />

                <span className="jt-brand-copy"><span className="jt-brand-name">JobTrack</span><span className="jt-brand-sub">CAREER ASSISTANT</span></span>

              </button>

              <p className="jt-footer-copy">A focused career workspace for tracking applications, preparing for interviews, and organizing the job search.</p>

            </div>

            <div>

              <h4>Explore</h4>

              <button type="button" onClick={() => scrollToSection("how-it-works")}>How It Works</button>

              <button type="button" onClick={() => scrollToSection("features")}>Features</button>

              <button type="button" onClick={() => scrollToSection("pricing")}>Pricing</button>

            </div>

            <div>

              <h4>Company</h4>

              <button type="button" onClick={() => scrollToSection("about")}>About</button>

              <button type="button" onClick={onLogin}>Login</button>

              <button type="button" onClick={onGetStarted}>Get Started</button>

            </div>

            <div>

              <h4>Workspace</h4>

              <button type="button" onClick={onLogin}>Gmail Sync</button>

              <button type="button" onClick={onLogin}>Interview Prep</button>

              <button type="button" onClick={onLogin}>Application Tracker</button>

            </div>

          </div>

          <div className="jt-footer-bottom">

            <span>© 2026 JobTrack. Built for focused career progress.</span>

            <span>Career tracking • Preparation • Discovery</span>

          </div>

        </div>

      </footer>

    </div>

  );

};



export default LandingPage;
