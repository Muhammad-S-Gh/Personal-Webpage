const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const desktopViewport = window.matchMedia("(min-width: 901px)");
const sections = [...document.querySelectorAll("main .page-section")];
const navLinks = [...document.querySelectorAll(".site-nav a[href^='#']")];
const sceneStatus = document.querySelector("#scene-status");
const container = document.querySelector("#container3D");
let renderer;
let animationFrame = 0;
let sceneInstance;
let sceneState = "idle";
let sceneGeneration = 0;
let resizeHandler;

document.querySelector("#current-year").textContent = String(new Date().getFullYear());

function activeSectionId() {
  let activeSection = sections[0]?.id ?? "home";

  sections.forEach((section) => {
    if (section.getBoundingClientRect().top <= window.innerHeight * 0.55) {
      activeSection = section.id;
    }
  });

  return activeSection;
}

function showSceneStatus(message) {
  sceneStatus.textContent = message;
  sceneStatus.classList.add("is-visible");
}

function hideSceneStatus() {
  sceneStatus.textContent = "";
  sceneStatus.classList.remove("is-visible");
}

function initializeReveals() {
  const revealItems = document.querySelectorAll("[data-reveal]");

  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          currentObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 },
  );

  revealItems.forEach((item) => {
    item.classList.add("js-reveal");
    observer.observe(item);
  });
}

function initializeNavigation() {
  if (!("IntersectionObserver" in window)) return;

  const sectionsById = new Map(
    navLinks.map((link) => [link.hash.slice(1), link]),
  );

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const link = sectionsById.get(entry.target.id);
        if (!link || !entry.isIntersecting) return;

        navLinks.forEach((navLink) => navLink.removeAttribute("aria-current"));
        link.setAttribute("aria-current", "location");
        sceneInstance?.setSection(entry.target.id);
      });
    },
    { rootMargin: "-38% 0px -52% 0px", threshold: 0 },
  );

  sections.forEach((section) => observer.observe(section));
}

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")),
    );
  } catch {
    return false;
  }
}

async function initializeDrone() {
  if (sceneState !== "idle") return;

  if (reducedMotion) {
    container.hidden = true;
    return;
  }

  if (!desktopViewport.matches) {
    container.hidden = true;
    return;
  }

  if (!supportsWebGL()) {
    container.hidden = true;
    showSceneStatus("3D visuals are unavailable in this browser; the portfolio remains fully usable.");
    return;
  }

  sceneState = "loading";
  const generation = ++sceneGeneration;
  showSceneStatus("Loading the 3D scene…");

  try {
    const [THREE, { GLTFLoader }] = await Promise.all([
      import("three"),
      import("three/addons/loaders/GLTFLoader.js"),
    ]);

    if (generation !== sceneGeneration) return;

    if (!desktopViewport.matches || reducedMotion) {
      sceneState = "idle";
      container.hidden = true;
      hideSceneStatus();
      return;
    }

    const scene = new THREE.Scene();
    const sceneHeight = Math.max(window.innerHeight - 76, 1);
    const camera = new THREE.PerspectiveCamera(32, window.innerWidth / sceneHeight, 0.1, 100);
    camera.position.set(0, 0, 12);

    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, sceneHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xdce9ff, 1.7));

    const keyLight = new THREE.DirectionalLight(0xa6f1dd, 2.4);
    keyLight.position.set(5, 7, 8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x89aaff, 1.2);
    fillLight.position.set(-6, -2, 4);
    scene.add(fillLight);

    const clock = new THREE.Clock();
    let drone = null;
    let mixer = null;
    const targetPosition = new THREE.Vector3(2.7, -0.35, 0);
    const targetRotation = new THREE.Euler(0, -0.8, 0);
    const positions = {
      home: { position: [0.68, -0.35, 0], rotation: [0.05, -0.8, 0] },
      about: { position: [-0.68, 1.1, -0.6], rotation: [0.22, -0.42, 0.08] },
      projects: { position: [0.68, -1.2, -0.8], rotation: [0.12, 0.55, -0.04] },
      skills: { position: [-0.68, 1.1, -0.7], rotation: [-0.12, 1.25, 0.06] },
      education: { position: [0.68, -1.1, -0.6], rotation: [0.25, 2.2, -0.05] },
      contact: { position: [0.68, 0.2, -0.7], rotation: [2, 3.2, 6.25] },
    };

    function setSection(sectionId) {
      const target = positions[sectionId];
      if (!target || !drone) return;
      const horizontalLimit =
        camera.position.z * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
      targetPosition.set(
        target.position[0] * horizontalLimit,
        target.position[1],
        target.position[2],
      );
      targetRotation.set(...target.rotation);
    }

    sceneInstance = { setSection };
    const loader = new GLTFLoader();
    loader.load(
      new URL("./drone.glb", import.meta.url).href,
      (gltf) => {
        if (generation !== sceneGeneration) return;

        drone = gltf.scene;
        const verticalLimit =
          camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
        drone.position.set(0, verticalLimit + 1.4, 0);
        drone.rotation.set(0.05, -0.8, 0);
        drone.scale.setScalar(1.15);
        scene.add(drone);

        if (gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(drone);
          gltf.animations.forEach((clip) => mixer.clipAction(clip).play());
        } else {
          console.info("The drone model has no embedded animation; scroll-based movement is active.");
        }

        setSection(activeSectionId());
        sceneState = "ready";
        hideSceneStatus();
      },
      (event) => {
        if (generation !== sceneGeneration) return;
        if (!event.total) return;
        const percent = Math.round((event.loaded / event.total) * 100);
        sceneStatus.textContent = `Loading the 3D scene… ${percent}%`;
      },
      (error) => {
        if (generation !== sceneGeneration) return;
        sceneState = "failed";
        console.error("Could not load the 3D drone model.", error);
        showSceneStatus("The 3D model could not load; all portfolio content is still available.");
      },
    );

    function render() {
      animationFrame = window.requestAnimationFrame(render);
      const delta = Math.min(clock.getDelta(), 0.05);

      if (drone) {
        const smoothing = 1 - Math.exp(-delta * 1.7);
        drone.position.lerp(targetPosition, smoothing);
        drone.rotation.x += (targetRotation.x - drone.rotation.x) * smoothing;
        drone.rotation.y += (targetRotation.y - drone.rotation.y) * smoothing;
        drone.rotation.z += (targetRotation.z - drone.rotation.z) * smoothing;
      }

      mixer?.update(delta);
      renderer.render(scene, camera);
    }

    render();

    resizeHandler = function resizeScene() {
      if (!renderer) return;
      const width = window.innerWidth;
      const height = Math.max(window.innerHeight - 76, 1);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      sceneInstance?.setSection(activeSectionId());
    };

    window.addEventListener("resize", resizeHandler, { passive: true });
  } catch (error) {
    if (generation !== sceneGeneration) return;

    sceneState = "failed";
    console.error("Could not initialize the 3D scene.", error);
    container.hidden = true;
    showSceneStatus("3D visuals could not initialize; all portfolio content is still available.");
  }
}

initializeReveals();
initializeNavigation();
initializeDrone();

desktopViewport.addEventListener("change", (event) => {
  if (event.matches && !reducedMotion) {
    container.hidden = false;
    initializeDrone();
    return;
  }

  sceneGeneration += 1;
  window.cancelAnimationFrame(animationFrame);
  if (resizeHandler) {
    window.removeEventListener("resize", resizeHandler);
    resizeHandler = undefined;
  }
  renderer?.dispose();
  renderer = null;
  sceneInstance = null;
  sceneState = "idle";
  container.replaceChildren();
  container.hidden = true;
  hideSceneStatus();
});
