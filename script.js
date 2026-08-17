lucide.createIcons();
    gsap.registerPlugin(ScrollTrigger);

    const container3D = document.getElementById('full-viewport-3d');
    if (container3D) {
      const getW = () => window.innerWidth;
      const getH = () => window.innerHeight;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, getW() / getH(), 0.1, 1000);
      camera.position.set(0, 0, 8.5);

      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setSize(getW(), getH());
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      container3D.appendChild(renderer.domElement);

      const rootRig = new THREE.Group();
      scene.add(rootRig);

      // (A) MATERIALS
      const titaniumMat = new THREE.MeshStandardMaterial({
        color: 0x1A1E29,
        roughness: 0.15,
        metalness: 0.95
      });

      const neonLimeMat = new THREE.MeshStandardMaterial({
        color: 0xD4FF00,
        emissive: 0xD4FF00,
        emissiveIntensity: 0.95,
        roughness: 0.1,
        metalness: 0.5
      });

      const chromeSteelMat = new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        roughness: 0.02,
        metalness: 1.0
      });

      // (B) 3D PEN STYLUS
      const penHolder = new THREE.Group();
      rootRig.add(penHolder);

      const penMesh = new THREE.Group();
      penHolder.add(penMesh);

      // Responsive Stylus Scale
      const isMobile = window.innerWidth < 640;
      const isTablet = window.innerWidth < 1024;
      const penScale = isMobile ? 0.62 : (isTablet ? 0.80 : 1.0);
      penMesh.scale.set(penScale, penScale, penScale);

      // Body Chassis
      const chassis = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 1.1, 32), titaniumMat);
      chassis.position.y = -0.55;
      penMesh.add(chassis);

      // Bottom cap
      const bottomCap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.16, 32), titaniumMat);
      bottomCap.position.y = -1.15;
      penMesh.add(bottomCap);

      // Neon Rings
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.012, 16, 32), neonLimeMat);
      ring1.rotation.x = Math.PI / 2;
      ring1.position.y = -1.05;
      penMesh.add(ring1);

      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.012, 16, 32), neonLimeMat);
      ring2.rotation.x = Math.PI / 2;
      ring2.position.y = -0.05;
      penMesh.add(ring2);

      // Grip
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.55, 32), titaniumMat);
      grip.position.y = 0.28;
      penMesh.add(grip);

      for (let g = 0; g < 3; g++) {
        const grRing = new THREE.Mesh(new THREE.TorusGeometry(0.165 - g * 0.006, 0.008, 12, 24), neonLimeMat);
        grRing.rotation.x = Math.PI / 2;
        grRing.position.y = 0.12 + g * 0.12;
        penMesh.add(grRing);
      }

      // Cartridge cone
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 32), titaniumMat);
      cone.position.y = 0.78;
      penMesh.add(cone);

      // Needle (Tip is positioned at local Y = +1.15)
      const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.014, 0.65, 16), chromeSteelMat);
      needle.position.y = 1.15;
      penMesh.add(needle);

      // (C) SCENE LIGHTING
      const ambientLight = new THREE.AmbientLight(0xFFFFFF, 0.9);
      scene.add(ambientLight);

      const limeLight = new THREE.DirectionalLight(0xD4FF00, 2.8);
      limeLight.position.set(5, 6, 4);
      scene.add(limeLight);

      const cyanRim = new THREE.PointLight(0x00F0FF, 3.2, 14);
      cyanRim.position.set(-4, 2, 2.5);
      scene.add(cyanRim);

      // (D) SCREEN-TO-3D WORLD RAYCASTING
      function screenToWorld3D(screenX, screenY, planeZ = 0) {
        const ndcX = (screenX / window.innerWidth) * 2 - 1;
        const ndcY = -(screenY / window.innerHeight) * 2 + 1;
        const vector = new THREE.Vector3(ndcX, ndcY, 0.5);
        vector.unproject(camera);
        const dir = vector.sub(camera.position).normalize();
        const distance = (planeZ - camera.position.z) / dir.z;
        return camera.position.clone().add(dir.multiplyScalar(distance));
      }

      function getCharPoint(charId, relX = 0.5, relY = 0.5) {
        const elem = document.getElementById(charId);
        if (!elem) return new THREE.Vector3();
        const r = elem.getBoundingClientRect();
        return screenToWorld3D(r.left + r.width * relX, r.top + r.height * relY);
      }

      // BALANCED HEIGHT (RAISED BY 50% OF PREVIOUS DROP):
      // Offset Y adjusted from -1.30 to -1.21, lowerExtra halved to 0.12 (mobile) / 0.20 (desktop)
      function getPenPos(charId, relX = 0.5, relY = 0.5, liftY = 0) {
        const wp = getCharPoint(charId, relX, relY);
        const currentScale = penMesh.scale.x;
        const rotZ = 0.18;
        const tipOffsetX = -Math.sin(rotZ) * 1.48 * currentScale;
        const tipOffsetY = Math.cos(rotZ) * 1.48 * currentScale;

        const lowerExtra = isMobile ? 0.12 : 0.20;

        return {
          x: wp.x - tipOffsetX,
          y: wp.y - tipOffsetY - lowerExtra + liftY,
          z: 0.1
        };
      }

      // Initial mirrored state
      const firstPos = getPenPos('char-G', 0.8, 0.2, 0.4);
      penHolder.position.set(firstPos.x - 8.0, firstPos.y, 0.2);
      penMesh.rotation.set(0.35, -0.15, 0.45); // Mirrored tilt

      // (E) MASTER ANIMATION: BALANCED TRACING OF G-O-I-N-K
      const masterTl = gsap.timeline({ delay: 0.35 });

      // 1. Swoop in to Letter 'G'
      masterTl
        .to(penHolder.position, {
          x: () => getPenPos('char-G', 0.8, 0.2).x,
          y: () => getPenPos('char-G', 0.2, 0.2).y,
          z: 0.1,
          duration: 0.85,
          ease: "power3.out"
        })
        .to(penMesh.rotation, {
          x: 0.22,
          y: -0.1,
          z: 0.18,
          duration: 0.85,
          ease: "power3.out"
        }, "<")

        // 2. INK 'G'
        .to(penHolder.position, {
          keyframes: [
            { x: () => getPenPos('char-G', 0.2, 0.15).x, y: () => getPenPos('char-G', 0.2, 0.15).y, duration: 0.12, ease: "sine.inOut" },
            { x: () => getPenPos('char-G', 0.1, 0.5).x, y: () => getPenPos('char-G', 0.1, 0.5).y, duration: 0.14, ease: "sine.inOut" },
            { x: () => getPenPos('char-G', 0.3, 0.85).x, y: () => getPenPos('char-G', 0.3, 0.85).y, duration: 0.14, ease: "sine.inOut" },
            { x: () => getPenPos('char-G', 0.8, 0.8).x, y: () => getPenPos('char-G', 0.8, 0.8).y, duration: 0.12, ease: "sine.inOut" },
            { x: () => getPenPos('char-G', 0.8, 0.5).x, y: () => getPenPos('char-G', 0.8, 0.5).y, duration: 0.12, ease: "sine.inOut" },
            { x: () => getPenPos('char-G', 0.5, 0.5).x, y: () => getPenPos('char-G', 0.5, 0.5).y, duration: 0.12, ease: "sine.inOut" }
          ]
        })
        .to('#char-G', { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.65, ease: "power1.inOut" }, "<")
        .to(needle.position, { y: 1.12, duration: 0.08, yoyo: true, repeat: 7 }, "<")

        // 3. GLIDE TO 'O'
        .to(penHolder.position, {
          x: () => getPenPos('char-O', 0.5, 0.15, 0.25).x,
          y: () => getPenPos('char-O', 0.5, 0.15, 0.25).y,
          duration: 0.18,
          ease: "power2.out"
        })
        .to(penHolder.position, {
          keyframes: [
            { x: () => getPenPos('char-O', 0.15, 0.5).x, y: () => getPenPos('char-O', 0.15, 0.5).y, duration: 0.14, ease: "sine.inOut" },
            { x: () => getPenPos('char-O', 0.5, 0.85).x, y: () => getPenPos('char-O', 0.5, 0.85).y, duration: 0.14, ease: "sine.inOut" },
            { x: () => getPenPos('char-O', 0.85, 0.5).x, y: () => getPenPos('char-O', 0.85, 0.5).y, duration: 0.14, ease: "sine.inOut" },
            { x: () => getPenPos('char-O', 0.5, 0.15).x, y: () => getPenPos('char-O', 0.5, 0.15).y, duration: 0.14, ease: "sine.inOut" }
          ]
        })
        .to('#char-O', { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.55, ease: "power1.inOut" }, "<")
        .to(needle.position, { y: 1.12, duration: 0.08, yoyo: true, repeat: 6 }, "<")

        // 4. GLIDE TO 'I'
        .to(penHolder.position, {
          x: () => getPenPos('char-I', 0.5, 0.15, 0.25).x,
          y: () => getPenPos('char-I', 0.5, 0.15, 0.25).y,
          duration: 0.16,
          ease: "power2.out"
        })
        .to(penHolder.position, {
          x: () => getPenPos('char-I', 0.5, 0.85).x,
          y: () => getPenPos('char-I', 0.5, 0.85).y,
          duration: 0.35,
          ease: "sine.inOut"
        })
        .to('#char-I', { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.35, ease: "power1.inOut" }, "<")
        .to(needle.position, { y: 1.12, duration: 0.08, yoyo: true, repeat: 4 }, "<")

        // 5. GLIDE TO 'N'
        .to(penHolder.position, {
          x: () => getPenPos('char-N', 0.2, 0.85, 0.25).x,
          y: () => getPenPos('char-N', 0.2, 0.85, 0.25).y,
          duration: 0.16,
          ease: "power2.out"
        })
        .to(penHolder.position, {
          keyframes: [
            { x: () => getPenPos('char-N', 0.2, 0.15).x, y: () => getPenPos('char-N', 0.2, 0.15).y, duration: 0.18, ease: "sine.inOut" },
            { x: () => getPenPos('char-N', 0.8, 0.85).x, y: () => getPenPos('char-N', 0.8, 0.85).y, duration: 0.22, ease: "sine.inOut" },
            { x: () => getPenPos('char-N', 0.8, 0.15).x, y: () => getPenPos('char-N', 0.8, 0.15).y, duration: 0.18, ease: "sine.inOut" }
          ]
        })
        .to('#char-N', { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.58, ease: "power1.inOut" }, "<")
        .to(needle.position, { y: 1.12, duration: 0.08, yoyo: true, repeat: 7 }, "<")

        // 6. GLIDE TO 'K'
        .to(penHolder.position, {
          x: () => getPenPos('char-K', 0.2, 0.15, 0.25).x,
          y: () => getPenPos('char-K', 0.2, 0.15, 0.25).y,
          duration: 0.16,
          ease: "power2.out"
        })
        .to(penHolder.position, {
          keyframes: [
            { x: () => getPenPos('char-K', 0.2, 0.85).x, y: () => getPenPos('char-K', 0.2, 0.85).y, duration: 0.2, ease: "sine.inOut" },
            { x: () => getPenPos('char-K', 0.85, 0.15, 0.2).x, y: () => getPenPos('char-K', 0.85, 0.15, 0.2).y, duration: 0.14, ease: "power2.out" },
            { x: () => getPenPos('char-K', 0.3, 0.5).x, y: () => getPenPos('char-K', 0.3, 0.5).y, duration: 0.15, ease: "sine.inOut" },
            { x: () => getPenPos('char-K', 0.88, 0.85).x, y: () => getPenPos('char-K', 0.88, 0.85).y, duration: 0.16, ease: "sine.inOut" }
          ]
        })
        .to('#char-K', { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.65, ease: "power1.inOut" }, "<")
        .to(needle.position, { y: 1.12, duration: 0.08, yoyo: true, repeat: 8 }, "<")

        // 7. FINISH & BUBBLE POP DISAPPEAR
        .to(penHolder.position, {
          y: "+=0.4",
          duration: 0.28,
          ease: "power2.out"
        }, "+=0.06")
        .to(penMesh.scale, {
          x: () => penScale * 1.35,
          y: () => penScale * 1.35,
          z: () => penScale * 1.35,
          duration: 0.15,
          ease: "power2.out"
        })
        .to(penMesh.scale, {
          x: 0,
          y: 0,
          z: 0,
          duration: 0.22,
          ease: "back.in(2.2)",
          onComplete: () => {
            scene.remove(penHolder);
          }
        });

      // (F) RENDER LOOP
      function render3D() {
        requestAnimationFrame(render3D);
        renderer.render(scene, camera);
      }
      render3D();

      window.addEventListener('resize', () => {
        camera.aspect = getW() / getH();
        camera.updateProjectionMatrix();
        renderer.setSize(getW(), getH());

        const nowMobile = window.innerWidth < 640;
        const nowTablet = window.innerWidth < 1024;
        const updatedScale = nowMobile ? 0.62 : (nowTablet ? 0.80 : 1.0);
        if (penMesh && penMesh.parent) {
          penMesh.scale.set(updatedScale, updatedScale, updatedScale);
        }
      });
    }

    // ==========================================
    // 3. LEFT-SIDE DRAWER LOGIC
    // ==========================================
    const logoArea = document.getElementById('logo-trigger-area');
    const drawer = document.getElementById('side-drawer');
    const panel = document.getElementById('drawer-panel');
    const backdrop = document.getElementById('drawer-backdrop');

    let closeTimer = null;
    const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

    function openMenu() {
      if (closeTimer) clearTimeout(closeTimer);
      drawer.classList.remove('invisible', 'opacity-0', 'pointer-events-none');
      drawer.classList.add('visible', 'opacity-100', 'pointer-events-auto');
      panel.classList.remove('-translate-x-full');
      panel.classList.add('translate-x-0');
    }

    function scheduleCloseMenu() {
      if (isTouchDevice) return;
      closeTimer = setTimeout(() => { closeMenuNow(); }, 250);
    }

    function closeMenuNow() {
      if (closeTimer) clearTimeout(closeTimer);
      panel.classList.remove('translate-x-0');
      panel.classList.add('-translate-x-full');
      drawer.classList.remove('opacity-100', 'pointer-events-auto');
      drawer.classList.add('opacity-0', 'pointer-events-none');
      setTimeout(() => { drawer.classList.add('invisible'); }, 350);
    }

    logoArea.addEventListener('click', (e) => {
      e.stopPropagation();
      openMenu();
    });

    if (!isTouchDevice) {
      logoArea.addEventListener('mouseenter', openMenu);
      logoArea.addEventListener('mouseleave', scheduleCloseMenu);
      panel.addEventListener('mouseenter', () => { if (closeTimer) clearTimeout(closeTimer); });
      panel.addEventListener('mouseleave', scheduleCloseMenu);
    }

    backdrop.addEventListener('click', closeMenuNow);

    // ==========================================
    // 4. DYNAMIC HUD SCROLL TRACKER
    // ==========================================
    const hudFill = document.getElementById('hud-rail-fill');
    const hudPercent = document.getElementById('hud-percentage');
    const hudMarkers = document.querySelectorAll('.hud-marker');

    window.addEventListener('scroll', () => {
      if (window.innerWidth < 1536) return;
      const winScroll = document.documentElement.scrollTop || document.body.scrollTop;
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const scrolled = height > 0 ? (winScroll / height) * 100 : 0;
      
      if (hudFill) hudFill.style.height = scrolled + '%';
      if (hudPercent) hudPercent.innerText = Math.round(scrolled).toString().padStart(2, '0') + '%';

      const sections = ['hero', 'assembly-section', 'tetris-stack-section', 'configurator', 'gallery', 'timeline-section', 'artists', 'faq'];
      sections.forEach(secId => {
        const sec = document.getElementById(secId);
        if (sec) {
          const rect = sec.getBoundingClientRect();
          if (rect.top <= window.innerHeight * 0.4 && rect.bottom >= window.innerHeight * 0.2) {
            hudMarkers.forEach(m => {
              if (m.getAttribute('data-section') === secId) {
                m.classList.add('border-accentLime', 'text-white', 'bg-nightCard', 'shadow-lime-glow');
                m.classList.remove('text-slateText', 'bg-nightSubtle');
              } else {
                m.classList.remove('border-accentLime', 'text-white', 'bg-nightCard', 'shadow-lime-glow');
                m.classList.add('text-slateText', 'bg-nightSubtle');
              }
            });
          }
        }
      });
    }, { passive: true });

    // ==========================================
    // 5. RESPONSIVE GSAP SCROLL ANIMATIONS
    // ==========================================
    let mm = gsap.matchMedia();

    mm.add("(min-width: 1024px)", () => {
      const assembleTimeline = gsap.timeline({
        scrollTrigger: {
          trigger: "#assembly-section",
          start: "top top",
          end: "+=1300",
          pin: true,
          scrub: 1.2,
          anticipatePin: 1
        }
      });

      gsap.set("#block-1", { y: -260, opacity: 0, scale: 0.96 });
      gsap.set("#block-2", { x: 340, opacity: 0, scale: 0.92 });
      gsap.set("#block-3", { y: 180, opacity: 0, scale: 0.9 });
      gsap.set("#block-4", { y: 200, opacity: 0, scale: 0.9 });
      gsap.set("#block-5", { x: 220, opacity: 0, scale: 0.9 });

      assembleTimeline
        .to("#block-1", { y: 0, opacity: 1, scale: 1, duration: 2, ease: "power3.out" })
        .to("#block-2", { x: 0, opacity: 1, scale: 1, duration: 2, ease: "power3.out" }, "-=1.0")
        .to("#block-3", { y: 0, opacity: 1, scale: 1, duration: 1.4, ease: "back.out(1.2)" }, "-=0.6")
        .to("#block-4", { y: 0, opacity: 1, scale: 1, duration: 1.4, ease: "back.out(1.2)" }, "-=1.0")
        .to("#block-5", { x: 0, opacity: 1, scale: 1, duration: 1.4, ease: "back.out(1.2)" }, "-=1.0");

      const slabs = gsap.utils.toArray('.tetris-slab');
      slabs.forEach((slab) => {
        const dropDirection = slab.getAttribute('data-drop');
        const startX = dropDirection === 'left' ? -160 : 160;
        const startRotate = dropDirection === 'left' ? -3 : 3;

        gsap.fromTo(slab, 
          { x: startX, y: -80, opacity: 0, scale: 0.95, rotation: startRotate },
          {
            x: 0, y: 0, opacity: 1, scale: 1, rotation: 0,
            ease: "back.out(1.4)",
            scrollTrigger: {
              trigger: slab,
              start: "top 85%",
              end: "top 60%",
              scrub: 0.8,
              onEnter: () => slab.classList.add('border-accentLime/50'),
              onLeaveBack: () => slab.classList.remove('border-accentLime/50'),
            }
          }
        );
      });
    });

    mm.add("(max-width: 1023px)", () => {
      const blocks = ['#block-1', '#block-2', '#block-3', '#block-4', '#block-5'];
      blocks.forEach(bId => {
        gsap.fromTo(bId,
          { y: 30, opacity: 0 },
          {
            y: 0, opacity: 1, duration: 0.6, ease: "power2.out",
            scrollTrigger: {
              trigger: bId,
              start: "top 90%",
              toggleActions: "play none none none"
            }
          }
        );
      });

      const slabs = gsap.utils.toArray('.tetris-slab');
      slabs.forEach((slab) => {
        gsap.set(slab, { x: 0, rotation: 0 });
        gsap.fromTo(slab,
          { y: 35, opacity: 0 },
          {
            y: 0, opacity: 1, duration: 0.6, ease: "power3.out",
            scrollTrigger: {
              trigger: slab,
              start: "top 88%",
              toggleActions: "play none none none"
            }
          }
        );
      });
    });

    // ==========================================
    // 6. ESTIMATOR CALCULATION
    // ==========================================
    let placementMultiplier = 1.0;

    function setPlacement(type, mult, btn) {
      placementMultiplier = mult;
      document.querySelectorAll('.placement-btn').forEach(b => {
        b.classList.remove('border-accentLime', 'text-white', 'active');
        b.classList.add('border-nightBorder', 'text-slateText');
      });
      btn.classList.add('border-accentLime', 'text-white', 'active');
      btn.classList.remove('border-nightBorder', 'text-slateText');
      updateCalculation();
    }

    function updateCalculation() {
      const size = parseInt(document.getElementById('size-slider').value);
      document.getElementById('size-display').innerText = `${size} cm (${size < 15 ? 'Micro Flash' : size < 30 ? 'Medium' : 'Large Coverage'})`;

      let baseRate = size * 16 * placementMultiplier;
      let hours = (size * 0.22 * placementMultiplier).toFixed(1);

      if (document.getElementById('addon-color').checked) {
        baseRate += 120;
        hours = (parseFloat(hours) + 1.2).toFixed(1);
      }
      if (document.getElementById('addon-custom').checked) {
        baseRate += 90;
      }

      document.getElementById('calc-price').innerText = '$' + Math.round(baseRate);
      document.getElementById('calc-hours').innerText = `~ ${hours} Hours`;
      document.getElementById('calc-passes').innerText = size > 30 ? '2-3 Passes' : '1 Pass';
    }

    // ==========================================
    // 7. FAQ ACCORDION
    // ==========================================
    function toggleFaq(button) {
      const content = button.nextElementSibling;
      const icon = button.querySelector('svg');
      const isHidden = content.classList.contains('hidden');

      document.querySelectorAll('.faq-content').forEach(c => c.classList.add('hidden'));
      document.querySelectorAll('.faq-item svg').forEach(i => i.classList.remove('rotate-180'));

      if (isHidden) {
        content.classList.remove('hidden');
        icon.classList.add('rotate-180');
      }
    }

    // ==========================================
    // 8. MODAL CONTROLS
    // ==========================================
    function toggleModal(show) {
      const modal = document.getElementById('booking-modal');
      if (show) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        document.body.style.overflow = 'hidden';
      } else {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        document.body.style.overflow = '';
      }
    }

    function handleFormSubmit(e) {
      e.preventDefault();
      alert("Application received! A studio coordinator will contact you within 24 hours.");
      toggleModal(false);
    }