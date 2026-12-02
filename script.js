// === SPLASH SCREEN (1s) + SKELETON LOADING ===
(function() {
    const splash   = document.getElementById('splashScreen');
    const skeleton = document.getElementById('skeletonView');
    const real     = document.getElementById('realContent');

    if (!splash || !skeleton || !real) return;

    // 1. Показываем лого 1 секунду
    setTimeout(() => {
        splash.classList.add('hide');
        setTimeout(() => {
            splash.style.display = 'none';
        }, 260);

        // 2. Показываем скелетон с фейдом слева направо ~1.1 сек
        setTimeout(() => {
            skeleton.classList.add('hide');
            setTimeout(() => {
                skeleton.style.display = 'none';
                real.classList.add('visible');
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        real.classList.add('fade-in');
                    });
                });
            }, 180);
        }, 1100);
    }, 1000);
})();

// === BANNER SLIDER (smooth finger-following swipe) ===
(function() {
    const track = document.getElementById('bannerTrack');
    const slider = document.getElementById('bannerSlider');
    if (!track || !slider) return;
    const dotsContainer = document.getElementById('bannerDots');
    const slides = track.querySelectorAll('.banner-slide');
    let currentSlide = 0;
    const totalSlides = slides.length;
    let autoSlideInterval;

    let startX = 0;
    let startY = 0;
    let currentDeltaX = 0;
    let startTime = 0;
    let isDragging = false;
    let isHorizontalSwipe = null;

    // Create pagination dots
    if (dotsContainer) {
        dotsContainer.innerHTML = '';
        for (let i = 0; i < totalSlides; i++) {
            const dot = document.createElement('span');
            dot.className = 'dot' + (i === 0 ? ' active' : '');
            dot.addEventListener('click', (e) => {
                e.stopPropagation();
                goToSlide(i);
                startAutoSlide();
            });
            dotsContainer.appendChild(dot);
        }
    }

    function updateDots() {
        if (!dotsContainer) return;
        const dots = dotsContainer.querySelectorAll('.dot');
        dots.forEach((dot, i) => {
            dot.classList.toggle('active', i === currentSlide);
        });
    }

    function updateSlideOpacities(animate, activeIndex, dragProgress = 0, neighborIndex = -1) {
        const trans = animate
            ? 'opacity 0.35s cubic-bezier(0.25, 0.8, 0.25, 1)'
            : 'none';
        slides.forEach((slide, i) => {
            slide.style.transition = trans;
            if (i === activeIndex) {
                slide.style.opacity = String(Math.max(0, 1 - dragProgress));
            } else if (i === neighborIndex) {
                slide.style.opacity = String(Math.min(1, dragProgress));
            } else {
                slide.style.opacity = '0';
            }
        });
    }

    function goToSlide(index, animate = true) {
        currentSlide = Math.max(0, Math.min(index, totalSlides - 1));
        track.style.transition = animate
            ? 'transform 0.35s cubic-bezier(0.25, 0.8, 0.25, 1)'
            : 'none';
        track.style.transform = `translate3d(-${currentSlide * 100}%, 0, 0)`;
        updateSlideOpacities(animate, currentSlide, 0, -1);
        updateDots();
    }

    function nextSlide() {
        goToSlide((currentSlide + 1) % totalSlides);
    }

    function startAutoSlide() {
        stopAutoSlide();
        if (totalSlides > 1) {
            autoSlideInterval = setInterval(nextSlide, 4000);
        }
    }

    function stopAutoSlide() {
        clearInterval(autoSlideInterval);
    }

    function onDragStart(clientX, clientY) {
        startX = clientX;
        startY = clientY;
        currentDeltaX = 0;
        startTime = Date.now();
        isDragging = true;
        isHorizontalSwipe = null;
        stopAutoSlide();
        track.style.transition = 'none';
    }

    function onDragMove(clientX, clientY) {
        if (!isDragging) return;
        const dx = clientX - startX;
        const dy = clientY - startY;

        if (isHorizontalSwipe === null) {
            if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
                isHorizontalSwipe = Math.abs(dx) >= Math.abs(dy);
            }
        }
        if (!isHorizontalSwipe) return;

        // Edge resistance on first and last slide
        let effectiveDx = dx;
        if ((currentSlide === 0 && dx > 0) || (currentSlide === totalSlides - 1 && dx < 0)) {
            effectiveDx = dx * 0.3;
        }
        currentDeltaX = effectiveDx;

        const width = slider.offsetWidth || 1;
        const basePercent = -currentSlide * 100;
        const deltaPercent = (effectiveDx / width) * 100;
        track.style.transform = `translate3d(${basePercent + deltaPercent}%, 0, 0)`;

        const progress = Math.min(1, Math.abs(effectiveDx) / width);
        const neighborIndex = effectiveDx < 0
            ? (currentSlide < totalSlides - 1 ? currentSlide + 1 : -1)
            : (currentSlide > 0 ? currentSlide - 1 : -1);
        updateSlideOpacities(false, currentSlide, progress, neighborIndex);
    }

    function onDragEnd() {
        if (!isDragging) return;
        isDragging = false;

        const width = slider.offsetWidth || 400;
        const elapsed = Date.now() - startTime;
        const isFlick = elapsed < 260 && Math.abs(currentDeltaX) > 28;
        const isPastThreshold = Math.abs(currentDeltaX) > width * 0.2;

        if (isFlick || isPastThreshold) {
            if (currentDeltaX < 0 && currentSlide < totalSlides - 1) {
                goToSlide(currentSlide + 1, true);
            } else if (currentDeltaX > 0 && currentSlide > 0) {
                goToSlide(currentSlide - 1, true);
            } else {
                goToSlide(currentSlide, true);
            }
        } else {
            goToSlide(currentSlide, true);
        }

        currentDeltaX = 0;
        startAutoSlide();
    }

    // Touch events (follow finger 1:1)
    slider.addEventListener('touchstart', (e) => {
        onDragStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    slider.addEventListener('touchmove', (e) => {
        onDragMove(e.touches[0].clientX, e.touches[0].clientY);
        if (isHorizontalSwipe) {
            e.preventDefault();
        }
    }, { passive: false });

    slider.addEventListener('touchend', onDragEnd, { passive: true });
    slider.addEventListener('touchcancel', onDragEnd, { passive: true });

    // Mouse drag events (desktop testing)
    slider.addEventListener('mousedown', (e) => {
        e.preventDefault();
        onDragStart(e.clientX, e.clientY);
    });

    window.addEventListener('mousemove', (e) => {
        if (isDragging) onDragMove(e.clientX, e.clientY);
    });

    window.addEventListener('mouseup', () => {
        if (isDragging) onDragEnd();
    });

    goToSlide(0, false);
    startAutoSlide();
})();

// === PROMO CARDS SCROLL (smooth drag with momentum) ===
(function() {
    const scroll = document.getElementById('promoScroll');
    if (!scroll) return;
    let isDown = false;
    let startXScroll = 0;
    let scrollLeft = 0;
    let velocity = 0;
    let lastX = 0;
    let lastTime = 0;
    let momentumId = null;

    function stopMomentum() {
        if (momentumId) {
            cancelAnimationFrame(momentumId);
            momentumId = null;
        }
    }

    function startMomentum() {
        stopMomentum();
        function step() {
            if (Math.abs(velocity) < 0.3) return;
            scroll.scrollLeft -= velocity;
            velocity *= 0.94;
            momentumId = requestAnimationFrame(step);
        }
        momentumId = requestAnimationFrame(step);
    }

    scroll.addEventListener('mousedown', (e) => {
        stopMomentum();
        isDown = true;
        scroll.style.cursor = 'grabbing';
        startXScroll = e.pageX - scroll.offsetLeft;
        scrollLeft = scroll.scrollLeft;
        lastX = e.pageX;
        lastTime = Date.now();
        velocity = 0;
    });

    window.addEventListener('mouseup', () => {
        if (!isDown) return;
        isDown = false;
        scroll.style.cursor = 'grab';
        startMomentum();
    });

    window.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - scroll.offsetLeft;
        const walk = x - startXScroll;
        scroll.scrollLeft = scrollLeft - walk;

        const now = Date.now();
        const dt = Math.max(1, now - lastTime);
        velocity = ((e.pageX - lastX) / dt) * 16;
        lastX = e.pageX;
        lastTime = now;
    });

    scroll.style.cursor = 'grab';
})();

// === KASPI QR OVERLAY ===
(function() {
    const overlay  = document.getElementById('qrOverlay');
    const navQR    = document.getElementById('navQR');
    const closeBtn = document.getElementById('qrClose');
    const sheet    = document.getElementById('qrSheet');
    const torchBtn = document.getElementById('qrTorch');
    const qrVideo  = document.getElementById('qrVideo');
    const themeMeta = document.getElementById('themeColorMeta');

    if (!overlay || !navQR || !sheet) return;

    let cameraStream = null;
    let scanTimerId  = null;
    let isScanning   = false;
    let isTorchOn    = false;
    let scanCanvas   = null;
    let scanCtx      = null;
    let barcodeDetector = null;
    if ('BarcodeDetector' in window) {
        try {
            barcodeDetector = new window.BarcodeDetector({ formats: ['qr_code'] });
        } catch (e) {
            barcodeDetector = null;
        }
    }

    const MIN_Y        = 0;
    const DEFAULT_Y    = 60;
    const MAX_OVERDRAG = 52;   // макс. выход за предел (40–60 px)
    const STIFFNESS    = 300;
    const DAMPING      = 28;
    const MASS         = 1;

    let sheetY          = DEFAULT_Y;
    let velocity        = 0;   // px/sec
    let springRafId     = null;
    let isDragging      = false;
    let startFingerY    = 0;
    let dragStartVirtY  = DEFAULT_Y;
    let lastFingerY     = 0;
    let lastMoveTime    = 0;

    const sheetItems   = Array.from(sheet.querySelectorAll('.qr-sheet-item'));
    let rowOffsets     = sheetItems.map(() => 0);
    let rowVels        = sheetItems.map(() => 0);
    let rowRafId       = null;

    function stopSpring() {
        if (springRafId !== null) {
            cancelAnimationFrame(springRafId);
            springRafId = null;
        }
    }

    function startRowFollowThrough() {
        if (rowRafId !== null) return;
        let lastT = performance.now();

        function stepRows(now) {
            const dt = Math.min(0.032, Math.max(0.001, (now - lastT) / 1000));
            lastT = now;

            let anyActive = false;
            sheetItems.forEach((item, i) => {
                // Верхняя строка откликается быстрее, каждая следующая чуть мягче
                const k = 420 - i * 45;
                const c = 30 - i * 1.5;
                const force = -k * rowOffsets[i] - c * rowVels[i];
                rowVels[i] += force * dt;
                rowOffsets[i] += rowVels[i] * dt;

                // Ограничение смещения до ±7 px
                rowOffsets[i] = Math.max(-7, Math.min(7, rowOffsets[i]));

                if (Math.abs(rowOffsets[i]) < 0.08 && Math.abs(rowVels[i]) < 1.5) {
                    rowOffsets[i] = 0;
                    rowVels[i] = 0;
                    item.style.transform = '';
                } else {
                    anyActive = true;
                    item.style.transform = `translateY(${rowOffsets[i].toFixed(2)}px)`;
                }
            });

            if (anyActive) {
                rowRafId = requestAnimationFrame(stepRows);
            } else {
                rowRafId = null;
            }
        }

        rowRafId = requestAnimationFrame(stepRows);
    }

    function applySheetY(y) {
        const delta = y - sheetY;
        sheetY = y;
        sheet.style.transform = `translateY(${y}px)`;

        // Лёгкое запаздывание строк (staggered follow-through), фон и ручка без задержки
        if (Math.abs(delta) > 0.01) {
            sheetItems.forEach((_, i) => {
                const lagFactor = 0.04 * (i + 1); // 0.04, 0.08, 0.12
                rowOffsets[i] = Math.max(-7, Math.min(7, rowOffsets[i] - delta * lagFactor));
            });
            startRowFollowThrough();
        }
    }

    // Эффект резиновой ленты за пределами [MIN_Y, DEFAULT_Y]
    function rubberBand(overshoot) {
        const abs = Math.abs(overshoot);
        const damped = MAX_OVERDRAG * (1 - 1 / (1 + (abs * 0.55) / MAX_OVERDRAG));
        return overshoot < 0 ? -damped : damped;
    }

    function invertRubberBand(damped) {
        const abs = Math.min(MAX_OVERDRAG - 0.5, Math.abs(damped));
        const raw = (MAX_OVERDRAG * abs) / (0.55 * (MAX_OVERDRAG - abs));
        return damped < 0 ? -raw : raw;
    }

    function toVirtualY(y) {
        if (y < MIN_Y) return MIN_Y + invertRubberBand(y - MIN_Y);
        if (y > DEFAULT_Y) return DEFAULT_Y + invertRubberBand(y - DEFAULT_Y);
        return y;
    }

    function fromVirtualY(virtY) {
        if (virtY < MIN_Y) return MIN_Y + rubberBand(virtY - MIN_Y);
        if (virtY > DEFAULT_Y) return DEFAULT_Y + rubberBand(virtY - DEFAULT_Y);
        return virtY;
    }

    // Пружинная анимация (requestAnimationFrame) от текущей позиции и скорости
    function animateSpringTo(targetY, initialVel) {
        stopSpring();
        let pos = sheetY;
        let vel = initialVel;
        let lastTime = performance.now();

        function step(now) {
            const dt = Math.min(0.032, Math.max(0.001, (now - lastTime) / 1000));
            lastTime = now;

            // F = -k * (x - target) - c * v
            const force = -STIFFNESS * (pos - targetY) - DAMPING * vel;
            const acc = force / MASS;
            vel += acc * dt;
            pos += vel * dt;

            applySheetY(pos);

            if (Math.abs(pos - targetY) < 0.25 && Math.abs(vel) < 4) {
                applySheetY(targetY);
                velocity = 0;
                springRafId = null;
                return;
            }
            velocity = vel;
            springRafId = requestAnimationFrame(step);
        }

        springRafId = requestAnimationFrame(step);
    }

    /* ---- camera, torch & QR scanner ---- */
    function stopScanning() {
        isScanning = false;
        if (scanTimerId !== null) {
            clearTimeout(scanTimerId);
            scanTimerId = null;
        }
    }

    function stopCamera() {
        stopScanning();
        isTorchOn = false;
        if (torchBtn) torchBtn.classList.remove('active');
        if (cameraStream) {
            cameraStream.getTracks().forEach((track) => track.stop());
            cameraStream = null;
        }
        if (qrVideo) {
            qrVideo.srcObject = null;
        }
    }

    function onQRDetected(rawValue) {
        if (!rawValue) return;
        stopCamera();
        window.location.href = `pay.html?qr=${encodeURIComponent(rawValue)}`;
    }

    async function scanFrame() {
        if (!isScanning || !qrVideo || qrVideo.readyState < 2) {
            if (isScanning) scanTimerId = setTimeout(scanFrame, 150);
            return;
        }

        try {
            if (barcodeDetector) {
                const barcodes = await barcodeDetector.detect(qrVideo);
                if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                    onQRDetected(barcodes[0].rawValue);
                    return;
                }
            } else if (typeof window.jsQR === 'function') {
                const vw = qrVideo.videoWidth;
                const vh = qrVideo.videoHeight;
                if (vw > 0 && vh > 0) {
                    if (!scanCanvas) {
                        scanCanvas = document.createElement('canvas');
                        scanCtx = scanCanvas.getContext('2d', { willReadFrequently: true });
                    }
                    const targetW = Math.min(480, vw);
                    const targetH = Math.round((vh / vw) * targetW);
                    scanCanvas.width = targetW;
                    scanCanvas.height = targetH;
                    scanCtx.drawImage(qrVideo, 0, 0, targetW, targetH);
                    const imgData = scanCtx.getImageData(0, 0, targetW, targetH);
                    const decoded = window.jsQR(imgData.data, targetW, targetH, {
                        inversionAttempts: 'dontInvert'
                    });
                    if (decoded && decoded.data) {
                        onQRDetected(decoded.data);
                        return;
                    }
                }
            }
        } catch (err) {
            // Игнорируем единичные ошибки кадра
        }

        if (isScanning) {
            scanTimerId = setTimeout(scanFrame, 150);
        }
    }

    function startScanning() {
        if (isScanning) return;
        isScanning = true;
        scanTimerId = setTimeout(scanFrame, 250);
    }

    async function startCamera() {
        if (!qrVideo || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
        try {
            cameraStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: 'environment' } },
                audio: false
            });
            if (!overlay.classList.contains('open')) {
                stopCamera();
                return;
            }
            qrVideo.srcObject = cameraStream;
            await qrVideo.play().catch(() => {});
            startScanning();
        } catch (err) {
            // Камера недоступна или доступ отклонён — остаётся тёмный фон
        }
    }

    async function toggleTorch() {
        isTorchOn = !isTorchOn;
        if (torchBtn) torchBtn.classList.toggle('active', isTorchOn);

        if (!cameraStream) return;
        const track = cameraStream.getVideoTracks()[0];
        if (!track) return;

        try {
            const caps = typeof track.getCapabilities === 'function' ? track.getCapabilities() : null;
            if (caps && 'torch' in caps) {
                await track.applyConstraints({ advanced: [{ torch: isTorchOn }] });
            }
        } catch (err) {
            // Устройство или браузер не поддерживает управление вспышкой
        }
    }

    /* ---- open / close overlay ---- */
    function openQR() {
        stopSpring();
        if (rowRafId !== null) {
            cancelAnimationFrame(rowRafId);
            rowRafId = null;
        }
        rowOffsets.fill(0);
        rowVels.fill(0);
        sheetItems.forEach((item) => { item.style.transform = ''; });
        velocity = 0;
        sheetY = DEFAULT_Y;
        sheet.style.transform = `translateY(${DEFAULT_Y}px)`;
        overlay.style.transition = 'transform 0.45s cubic-bezier(0.32, 0.72, 0, 1)';
        overlay.style.transform  = 'translateY(0)';
        overlay.classList.add('open');
        if (themeMeta) themeMeta.setAttribute('content', '#000000');
        document.documentElement.style.backgroundColor = '#000000';
        document.body.style.backgroundColor = '#000000';
        startCamera();
    }

    function closeQR() {
        stopSpring();
        stopCamera();
        if (themeMeta) themeMeta.setAttribute('content', '#ffffff');
        document.documentElement.style.backgroundColor = '';
        document.body.style.backgroundColor = '';
        overlay.style.transition = 'transform 0.42s cubic-bezier(0.32, 0.72, 0, 1)';
        overlay.style.transform  = 'translateY(100%)';
        setTimeout(() => {
            overlay.classList.remove('open');
            overlay.style.transform  = '';
            overlay.style.transition = '';
        }, 420);
    }

    navQR.addEventListener('click', (e) => { e.preventDefault(); openQR(); });
    closeBtn.addEventListener('click', closeQR);

    if (torchBtn) {
        torchBtn.addEventListener('click', toggleTorch);
    }

    /* ---- drag ONLY the white sheet with rubber band + spring ---- */
    function dragStart(y) {
        stopSpring(); // Прерываем анимацию при повторном касании
        isDragging     = true;
        startFingerY   = y;
        lastFingerY    = y;
        lastMoveTime   = performance.now();
        dragStartVirtY = toVirtualY(sheetY);
        velocity       = 0;
    }

    function dragMove(y) {
        if (!isDragging) return;
        const now = performance.now();
        const dt  = now - lastMoveTime;

        if (dt > 0) {
            const instVel = ((y - lastFingerY) / dt) * 1000; // px/sec
            velocity = velocity * 0.45 + instVel * 0.55;
            lastFingerY  = y;
            lastMoveTime = now;
        }

        const virtY = dragStartVirtY + (y - startFingerY);
        applySheetY(fromVirtualY(virtY));
    }

    function dragEnd() {
        if (!isDragging) return;
        isDragging = false;

        // Если палец долго стоял на месте перед отпусканием — гасим скорость
        if (performance.now() - lastMoveTime > 90) {
            velocity = 0;
        }

        // Определяем целевое положение с учётом скорости (проекция движения)
        const FLICK_VELOCITY = 320; // px/sec
        let targetY;

        if (sheetY < MIN_Y) {
            targetY = MIN_Y;
        } else if (sheetY > DEFAULT_Y) {
            targetY = DEFAULT_Y;
        } else if (Math.abs(velocity) > FLICK_VELOCITY) {
            targetY = velocity < 0 ? MIN_Y : DEFAULT_Y;
        } else {
            targetY = sheetY < (MIN_Y + DEFAULT_Y) / 2 ? MIN_Y : DEFAULT_Y;
        }

        // Плавное движение без рывка: ограничиваем стартовую скорость при медленном отпускании
        const launchVel = Math.abs(velocity) > 120 ? Math.max(-2200, Math.min(2200, velocity)) : 0;
        animateSpringTo(targetY, launchVel);
    }

    // Touch
    sheet.addEventListener('touchstart',  (e) => dragStart(e.touches[0].clientY), { passive: true });
    sheet.addEventListener('touchmove',   (e) => {
        if (isDragging) e.preventDefault();
        dragMove(e.touches[0].clientY);
    }, { passive: false });
    sheet.addEventListener('touchend',    dragEnd, { passive: true });
    sheet.addEventListener('touchcancel', dragEnd, { passive: true });

    // Mouse (desktop testing)
    sheet.addEventListener('mousedown', (e) => { e.preventDefault(); dragStart(e.clientY); });
    window.addEventListener('mousemove', (e) => { if (isDragging) dragMove(e.clientY); });
    window.addEventListener('mouseup',   () =>  { if (isDragging) dragEnd(); });
})();

// === GOSUSLUGI PAGE INTERACTIONS ===
(function() {
    const segmented = document.getElementById('gosSegmented');
    if (segmented) {
        const segBtns = segmented.querySelectorAll('.gos-seg-btn');
        segBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                segBtns.forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
    }

    const catsScroll = document.getElementById('gosCatsScroll');
    if (catsScroll) {
        const catItems = catsScroll.querySelectorAll('.gos-cat-item');
        let isDown = false;
        let hasDragged = false;
        let startX = 0;
        let startScroll = 0;

        catItems.forEach((item) => {
            item.addEventListener('click', () => {
                if (hasDragged) return;
                catItems.forEach((c) => c.classList.remove('active'));
                item.classList.add('active');
            });
        });

        catsScroll.addEventListener('mousedown', (e) => {
            isDown = true;
            hasDragged = false;
            startX = e.pageX - catsScroll.offsetLeft;
            startScroll = catsScroll.scrollLeft;
            catsScroll.style.cursor = 'grabbing';
        });

        window.addEventListener('mouseup', () => {
            if (!isDown) return;
            isDown = false;
            catsScroll.style.cursor = 'grab';
            setTimeout(() => { hasDragged = false; }, 0);
        });

        window.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            const x = e.pageX - catsScroll.offsetLeft;
            const walk = x - startX;
            if (Math.abs(walk) > 4) hasDragged = true;
            catsScroll.scrollLeft = startScroll - walk;
        });
    }
})();
