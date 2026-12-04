// === SPLASH SCREEN (1s) + SKELETON LOADING ===
(function() {
    const splash   = document.getElementById('splashScreen');
    const skeleton = document.getElementById('skeletonView');
    const real     = document.getElementById('realContent');

    if (!splash || !skeleton || !real) return;

    // Если пользователь уже прошёл первичную загрузку (вернулся с Госуслуг) — не повторяем
    if (sessionStorage.getItem('kaspi_loaded') === '1') {
        splash.style.display = 'none';
        skeleton.style.display = 'none';
        real.classList.add('visible', 'fade-in');
        return;
    }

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
                sessionStorage.setItem('kaspi_loaded', '1');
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

    // Смахнуть вниз по области камеры для закрытия Kaspi QR
    const qrCamera = overlay.querySelector('.qr-camera');
    if (qrCamera) {
        let camTracking = false;
        let camDragging = false;
        let camStartY = 0;
        let camStartX = 0;
        let camStartTime = 0;

        qrCamera.addEventListener('touchstart', (e) => {
            if (!overlay.classList.contains('open') || e.touches.length !== 1) return;
            if (e.target.closest('.qr-close-btn, .qr-torch-btn')) return;
            camTracking = true;
            camDragging = false;
            camStartY = e.touches[0].clientY;
            camStartX = e.touches[0].clientX;
            camStartTime = performance.now();
        }, { passive: true });

        qrCamera.addEventListener('touchmove', (e) => {
            if (!camTracking) return;
            const dy = e.touches[0].clientY - camStartY;
            const dx = Math.abs(e.touches[0].clientX - camStartX);
            if (!camDragging) {
                if (dy > 8 && dy > dx * 1.2) {
                    camDragging = true;
                    overlay.style.transition = 'none';
                } else if (dx > 12) {
                    camTracking = false;
                    return;
                }
            }
            if (camDragging) {
                if (e.cancelable) e.preventDefault();
                overlay.style.transform = `translateY(${Math.max(0, dy)}px)`;
            }
        }, { passive: false });

        function endCamSwipe(e) {
            if (!camTracking) return;
            camTracking = false;
            if (!camDragging) return;
            camDragging = false;

            const dy = Math.max(0, e.changedTouches[0].clientY - camStartY);
            const dt = Math.max(1, performance.now() - camStartTime);
            const velocity = dy / dt;
            if (dy > 80 || velocity > 0.45) {
                closeQR();
            } else {
                overlay.style.transition = 'transform 0.24s cubic-bezier(0.32, 0.72, 0, 1)';
                overlay.style.transform = 'translateY(0)';
            }
        }

        qrCamera.addEventListener('touchend', endCamSwipe, { passive: true });
        qrCamera.addEventListener('touchcancel', endCamSwipe, { passive: true });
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

// === HELPER: FINGER-SWIPEABLE 2-TAB TRACK ===
function enableSwipeTabs(segmented, tabsTrack) {
    if (!segmented || !tabsTrack) return;
    const segBtns = segmented.querySelectorAll('.gos-seg-btn');
    const slider  = segmented.querySelector('.gos-seg-slider');
    let currentTab = 0; // 0 = left, 1 = right

    function setTab(idx, animate) {
        currentTab = idx ? 1 : 0;
        const isSecond = currentTab === 1;
        segBtns.forEach((b, i) => b.classList.toggle('active', i === currentTab));
        segmented.classList.toggle('requests', isSecond);
        tabsTrack.classList.toggle('requests', isSecond);
        tabsTrack.style.transition = animate ? 'transform 0.28s cubic-bezier(0.32, 0.72, 0, 1)' : 'none';
        tabsTrack.style.transform = isSecond ? 'translateX(-50%)' : 'translateX(0%)';
        if (slider) {
            slider.style.transition = animate ? 'transform 0.28s cubic-bezier(0.32, 0.72, 0, 1)' : 'none';
            slider.style.transform = isSecond ? 'translateX(100%)' : 'translateX(0%)';
        }
    }

    segBtns.forEach((btn, idx) => {
        btn.addEventListener('click', () => setTab(idx, true));
    });

    const viewport = tabsTrack.parentElement;
    if (!viewport) return;

    let startX = 0, startY = 0, dx = 0, isHoriz = null, dragging = false, t0 = 0;

    viewport.addEventListener('touchstart', (e) => {
        if (e.target.closest('.gos-cats-scroll') || e.target.closest('input')) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        dx = 0;
        isHoriz = null;
        dragging = true;
        t0 = Date.now();
        tabsTrack.style.transition = 'none';
        if (slider) slider.style.transition = 'none';
    }, { passive: true });

    viewport.addEventListener('touchmove', (e) => {
        if (!dragging) return;
        const curX = e.touches[0].clientX;
        const curY = e.touches[0].clientY;
        const rawDx = curX - startX;
        const rawDy = curY - startY;

        if (isHoriz === null && (Math.abs(rawDx) > 6 || Math.abs(rawDy) > 6)) {
            isHoriz = Math.abs(rawDx) > Math.abs(rawDy);
        }
        if (!isHoriz) return;
        e.preventDefault();

        const w = viewport.offsetWidth || 393;
        // Ограничиваем и добавляем упругость на краях
        let effDx = rawDx;
        if ((currentTab === 0 && rawDx > 0) || (currentTab === 1 && rawDx < 0)) {
            effDx = rawDx * 0.25;
        }
        dx = effDx;

        const baseTrackPct = currentTab === 1 ? -50 : 0;
        const deltaTrackPct = (effDx / (w * 2)) * 100;
        tabsTrack.style.transform = `translateX(${baseTrackPct + deltaTrackPct}%)`;

        if (slider) {
            const baseSliderPct = currentTab === 1 ? 100 : 0;
            const deltaSliderPct = (-effDx / w) * 100;
            slider.style.transform = `translateX(${Math.max(-15, Math.min(115, baseSliderPct + deltaSliderPct))}%)`;
        }
    }, { passive: false });

    function onEnd() {
        if (!dragging) return;
        dragging = false;
        if (!isHoriz) return;

        const w = viewport.offsetWidth || 393;
        const elapsed = Date.now() - t0;
        const flick = elapsed < 260 && Math.abs(dx) > 28;
        const past = Math.abs(dx) > w * 0.25;

        if (flick || past) {
            if (dx < 0 && currentTab === 0) setTab(1, true);
            else if (dx > 0 && currentTab === 1) setTab(0, true);
            else setTab(currentTab, true);
        } else {
            setTab(currentTab, true);
        }
    }

    viewport.addEventListener('touchend', onEnd, { passive: true });
    viewport.addEventListener('touchcancel', onEnd, { passive: true });
}

// === GOSUSLUGI PAGE INTERACTIONS ===
(function() {
    // Анимация фейда скелетона при открытии Госуслуг
    const gosSkeleton = document.getElementById('gosSkeleton');
    const gosReal     = document.getElementById('gosRealContent');
    if (gosSkeleton && gosReal) {
        setTimeout(() => {
            gosSkeleton.classList.add('hide');
            setTimeout(() => {
                gosSkeleton.style.display = 'none';
                gosReal.classList.add('visible');
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        gosReal.classList.add('fade-in');
                    });
                });
            }, 180);
        }, 650);
    }

    // Плавный переключатель Все услуги / Мои заявки + свайп пальцем
    const segmented = document.getElementById('gosSegmented');
    const tabsTrack = document.getElementById('gosTabsTrack');
    const gosTop = document.querySelector('.gos-top');
    enableSwipeTabs(segmented, tabsTrack);

    if (tabsTrack && gosTop) {
        const syncRequestsHeader = () => {
            gosTop.classList.toggle('requests-mode', tabsTrack.classList.contains('requests'));
        };
        const obs = new MutationObserver(syncRequestsHeader);
        obs.observe(tabsTrack, { attributes: true, attributeFilter: ['class'] });
        syncRequestsHeader();
    }

    const catsScroll = document.getElementById('gosCatsScroll');
    const catsWrap = catsScroll ? catsScroll.closest('.gos-cats-wrap') : null;
    const gosContent = document.querySelector('#gosTabsTrack > .gos-tab-pane:first-child') || document.querySelector('.gos-content');
    const sections = Array.from(document.querySelectorAll('.gos-services-section[data-section]'));

    if (catsScroll) {
        const catItems = Array.from(catsScroll.querySelectorAll('.gos-cat-item'));
        let isDown = false;
        let hasDragged = false;
        let startX = 0;
        let startScroll = 0;
        let scrollSpyLocked = false;
        let spyUnlockTimer = null;

        function setActiveCat(cat, centerInBar) {
            catItems.forEach((c) => {
                const isMatch = c.dataset.cat === cat;
                c.classList.toggle('active', isMatch);
                if (isMatch && centerInBar) {
                    const targetLeft = c.offsetLeft - (catsScroll.clientWidth - c.offsetWidth) / 2;
                    catsScroll.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
                }
            });
        }

        catItems.forEach((item) => {
            item.addEventListener('click', () => {
                if (hasDragged) return;
                const cat = item.dataset.cat;
                setActiveCat(cat, true);

                const targetSection = sections.find((s) => s.dataset.section === cat);
                if (targetSection && gosContent) {
                    scrollSpyLocked = true;
                    clearTimeout(spyUnlockTimer);
                    spyUnlockTimer = setTimeout(() => { scrollSpyLocked = false; }, 650);

                    const stickyH = catsWrap ? catsWrap.offsetHeight : 0;
                    const contentRect = gosContent.getBoundingClientRect();
                    const sectionRect = targetSection.getBoundingClientRect();
                    const targetTop = gosContent.scrollTop + (sectionRect.top - contentRect.top) - stickyH + 2;
                    gosContent.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
                }
            });
        });

        if (gosContent && sections.length) {
            gosContent.addEventListener('scroll', () => {
                if (scrollSpyLocked) return;
                const stickyBottom = catsWrap ? catsWrap.getBoundingClientRect().bottom : gosContent.getBoundingClientRect().top;
                let currentCat = sections[0].dataset.section;
                for (const sec of sections) {
                    if (sec.style.display === 'none') continue;
                    const rect = sec.getBoundingClientRect();
                    if (rect.top <= stickyBottom + 28) {
                        currentCat = sec.dataset.section;
                    }
                }
                const activeItem = catItems.find((c) => c.classList.contains('active'));
                if (!activeItem || activeItem.dataset.cat !== currentCat) {
                    setActiveCat(currentCat, true);
                }
            }, { passive: true });
        }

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

    // Поиск по Госуслугам
    const gosSearchInput = document.querySelector('.gos-search-input input');
    if (gosSearchInput && sections.length) {
        gosSearchInput.addEventListener('input', () => {
            const q = gosSearchInput.value.trim().toLowerCase();
            sections.forEach((sec) => {
                const rows = Array.from(sec.querySelectorAll('.gos-service-row'));
                let visibleCount = 0;
                rows.forEach((row) => {
                    const text = row.textContent.toLowerCase();
                    const match = !q || text.includes(q);
                    row.style.display = match ? '' : 'none';
                    if (match) visibleCount++;
                });
                const prevGap = sec.previousElementSibling;
                sec.style.display = visibleCount > 0 ? '' : 'none';
                if (prevGap && prevGap.classList.contains('gos-section-gap')) {
                    prevGap.style.display = visibleCount > 0 ? '' : 'none';
                }
            });
        });
    }
})();

// === PERSISTENT STORAGE HELPER (IndexedDB + localStorage) ===
window.kaspiStore = (function () {
    const DB_NAME = 'kaspi_persist_db';
    const STORE = 'kv';
    let dbPromise = null;

    function openDB() {
        if (dbPromise) return dbPromise;
        dbPromise = new Promise((resolve) => {
            if (!window.indexedDB) { resolve(null); return; }
            try {
                const req = indexedDB.open(DB_NAME, 1);
                req.onupgradeneeded = () => {
                    const db = req.result;
                    if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
                };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => resolve(null);
            } catch (e) { resolve(null); }
        });
        return dbPromise;
    }

    async function setItem(key, value) {
        try {
            localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
        } catch (e) {}
        const db = await openDB();
        if (!db) return;
        return new Promise((resolve) => {
            try {
                const tx = db.transaction(STORE, 'readwrite');
                tx.objectStore(STORE).put(value, key);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            } catch (e) { resolve(false); }
        });
    }

    async function getItem(key) {
        const db = await openDB();
        if (db) {
            const val = await new Promise((resolve) => {
                try {
                    const tx = db.transaction(STORE, 'readonly');
                    const req = tx.objectStore(STORE).get(key);
                    req.onsuccess = () => resolve(req.result !== undefined ? req.result : null);
                    req.onerror = () => resolve(null);
                } catch (e) { resolve(null); }
            });
            if (val !== null && val !== undefined) return val;
        }
        try {
            const ls = localStorage.getItem(key);
            return ls !== null ? ls : null;
        } catch (e) { return null; }
    }

    return { setItem, getItem };
})();

// === ID CARD PAGE (1.5s slide splash, live PDF editing, present QR, share PDF) ===
(function() {
    const idSplash   = document.getElementById('idSplash');
    const idMainView = document.getElementById('idMainView');
    const segmented  = document.getElementById('idSegmented');
    const tabsTrack  = document.getElementById('idTabsTrack');
    const reqList    = document.getElementById('idReqList');
    const pdfInput   = document.getElementById('idPdfInput');
    const pdfViewer  = document.getElementById('idPdfViewer');
    const loader     = document.getElementById('idLoaderOverlay');
    const presentBtn = document.getElementById('idPresentBtn');
    const backdrop   = document.getElementById('idPresentBackdrop');
    const presentSheet = document.getElementById('idPresentSheet');
    const presentClose = document.getElementById('idPresentClose');
    const presentQr  = document.getElementById('idPresentQr');
    const presentCode = document.getElementById('idPresentCode');
    const toast      = document.getElementById('idToast');

    if (!segmented || !tabsTrack || !reqList) return;

    const isPassport = document.body.dataset.docType === 'passport';
    const docLabel   = isPassport ? 'Паспорт гражданина РК' : 'Удостоверение личности';
    const STORAGE_KEY = isPassport ? 'kaspi_passport_data_v2' : 'kaspi_idcard_data_v4';
    const defaultData = {
        fio: '',
        iin: '',
        birthDate: '',
        docNumber: '',
        issueDate: '',
        expiryDate: '',
        pdfPages: [],
        pdfOriginal: null,
        pdfBoxes: {},
        pdfBase64: '',
        pdfName: ''
    };

    let idData = { ...defaultData };
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) idData = { ...defaultData, ...JSON.parse(saved) };
    } catch (e) {}

    function saveData() {
        if (window.kaspiStore) {
            window.kaspiStore.setItem(STORAGE_KEY, idData);
        } else {
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(idData)); } catch (e) {}
        }
    }

    function showToast(msg) {
        if (!toast) return;
        toast.textContent = msg;
        toast.classList.add('show');
        clearTimeout(showToast._t);
        showToast._t = setTimeout(() => toast.classList.remove('show'), 1600);
    }

    // 1. Предзагрузка 1.5 сек со слайдом документа справа налево (или пропуск при ?nosplash=1)
    const skipSplash = new URLSearchParams(window.location.search).get('nosplash') === '1';
    if (skipSplash) {
        if (idSplash) idSplash.style.display = 'none';
        if (idMainView) {
            idMainView.style.transition = 'none';
            idMainView.classList.add('slide-in');
        }
    } else if (idSplash && idMainView) {
        setTimeout(() => {
            idSplash.classList.add('slide-out');
            idMainView.classList.add('slide-in');
            setTimeout(() => { idSplash.style.display = 'none'; }, 340);
        }, 1500);
    } else if (idSplash) {
        setTimeout(() => { idSplash.style.display = 'none'; }, 1500);
    }

    // 2. Плавное переключение Документ / Реквизиты + свайп пальцем
    enableSwipeTabs(segmented, tabsTrack);

    // Получаем текущие значения полей для патчинга поверх PDF
    function getFieldValuesMap() {
        const parts = (idData.fio || '').trim().split(/\s+/);
        return {
            lastName:   (parts[0] || '').toUpperCase(),
            firstName:  (parts[1] || '').toUpperCase(),
            middleName: (parts.slice(2).join(' ') || '').toUpperCase(),
            birthDate:  idData.birthDate || '',
            iin:        idData.iin || '',
            docNumber:  idData.docNumber || '',
            dateRange:  `${idData.issueDate || ''} - ${idData.expiryDate || ''}`,
            issueDate:  idData.issueDate || '',
            expiryDate: idData.expiryDate || ''
        };
    }

    // Рисует страницу PDF + перерисовывает изменённые реквизиты прямо на документе
    function renderPdfPageWithEdits(pageSrc, pageIdx, imgEl) {
        const boxes = idData.pdfBoxes || {};
        const orig  = idData.pdfOriginal || {};
        const curr  = getFieldValuesMap();

        const changedKeys = Object.keys(boxes).filter((k) => {
            const b = boxes[k];
            return b && b.pageIdx === pageIdx && orig[k] !== undefined && curr[k] !== orig[k];
        });

        if (changedKeys.length === 0) {
            imgEl.src = pageSrc;
            return;
        }

        const baseImg = new Image();
        baseImg.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = baseImg.width;
            canvas.height = baseImg.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(baseImg, 0, 0);

            changedKeys.forEach((k) => {
                const b = boxes[k];
                const x = Math.round(b.xPct * canvas.width);
                const y = Math.round(b.yPct * canvas.height);
                const w = Math.max(40, Math.round(b.wPct * canvas.width));
                const h = Math.max(14, Math.round(b.hPct * canvas.height));

                // Бесшовная интерполяция фона по каждому столбцу (сверху вниз), чтобы не было видно прямоугольника
                const padX = 2;
                const rx = Math.max(0, x - padX);
                const rw = Math.min(canvas.width - rx, w + 14);
                const topY = Math.max(0, y - 3);
                const botY = Math.min(canvas.height - 1, y + h + 2);

                const topRow = ctx.getImageData(rx, topY, rw, 1).data;
                const botRow = ctx.getImageData(rx, botY, rw, 1).data;
                const patchH = botY - topY;
                const patch = ctx.createImageData(rw, patchH);
                for (let py = 0; py < patchH; py++) {
                    const t = patchH > 1 ? py / (patchH - 1) : 0;
                    for (let px = 0; px < rw; px++) {
                        const i4 = px * 4;
                        const o4 = (py * rw + px) * 4;
                        patch.data[o4]     = Math.round(topRow[i4]     * (1 - t) + botRow[i4]     * t);
                        patch.data[o4 + 1] = Math.round(topRow[i4 + 1] * (1 - t) + botRow[i4 + 1] * t);
                        patch.data[o4 + 2] = Math.round(topRow[i4 + 2] * (1 - t) + botRow[i4 + 2] * t);
                        patch.data[o4 + 3] = 255;
                    }
                }
                ctx.putImageData(patch, rx, topY);

                // На паспорте — жирный Tahoma (700), на удостоверении личности — обычный (400)
                const fontSize = Math.max(11, Math.round(b.hPct * canvas.height * 0.87));
                const fontWeight = isPassport ? '700' : '400';
                ctx.save();
                ctx.font = `${fontWeight} ${fontSize}px Tahoma, Geneva, Verdana, sans-serif`;
                ctx.fillStyle = isPassport ? '#111111' : '#141414';
                ctx.textBaseline = 'top';
                ctx.fillText(curr[k] || '', x, y + Math.round(h * 0.05));
                ctx.restore();
            });

            imgEl.src = canvas.toDataURL('image/png');
        };
        baseImg.src = pageSrc;
    }

    // 3. Отображение загруженного PDF целиком + обновление Реквизитов
    const reqEmpty  = document.getElementById('idReqEmpty');
    const reqFooter = document.getElementById('idReqFooter');

    function renderAll() {
        const hasPdf = Array.isArray(idData.pdfPages) && idData.pdfPages.length > 0;

        if (pdfViewer && hasPdf) {
            pdfViewer.innerHTML = '';
            idData.pdfPages.forEach((src, idx) => {
                const img = document.createElement('img');
                img.alt = `Страница ${idx + 1}`;
                img.className = 'id-pdf-page-img';
                pdfViewer.appendChild(img);
                renderPdfPageWithEdits(src, idx, img);
            });
        }

        if (reqEmpty) reqEmpty.style.display = hasPdf ? 'none' : 'block';
        if (reqList)  reqList.style.display  = hasPdf ? 'flex' : 'none';
        if (reqFooter) reqFooter.style.display = hasPdf ? 'block' : 'none';

        if (hasPdf) {
            ['fio', 'iin', 'birthDate', 'docNumber', 'issueDate', 'expiryDate'].forEach((key) => {
                const valEl = reqList.querySelector(`.id-req-value[data-val="${key}"]`);
                if (valEl) valEl.textContent = idData[key] || '';
            });
        }
    }

    renderAll();
    if (window.kaspiStore) {
        window.kaspiStore.getItem(STORAGE_KEY).then((stored) => {
            if (!stored) return;
            try {
                const parsed = typeof stored === 'string' ? JSON.parse(stored) : stored;
                if (parsed && typeof parsed === 'object') {
                    idData = { ...defaultData, ...parsed };
                    renderAll();
                }
            } catch (e) {}
        });
    }
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(renderAll);
    }

    // 4. Редактирование реквизитов нажатием + копирование
    reqList.querySelectorAll('.id-req-row').forEach((row) => {
        const field = row.dataset.field;
        const valEl = row.querySelector('.id-req-value');
        const copyBtn = row.querySelector('.id-copy-btn');

        if (copyBtn) {
            copyBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const text = idData[field] || '';
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(text).catch(() => {});
                }
                showToast('Скопировано');
            });
        }

        row.addEventListener('click', () => {
            if (!valEl || row.querySelector('.id-req-input')) return;
            const input = document.createElement('input');
            input.type = 'text';
            input.className = 'id-req-input';
            input.value = idData[field] || '';
            valEl.style.display = 'none';
            valEl.parentNode.appendChild(input);
            input.focus();
            input.select();

            function commit() {
                const nextVal = input.value.trim();
                if (nextVal) {
                    idData[field] = nextVal;
                    saveData();
                }
                input.remove();
                valEl.style.display = '';
                renderAll();
            }

            input.addEventListener('blur', commit);
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    input.blur();
                } else if (e.key === 'Escape') {
                    input.remove();
                    valEl.style.display = '';
                }
            });
        });
    });

    // 5. Импорт и рендер всего PDF + сохранение координат полей для живого редактирования
    function parsePdfText(text) {
        const clean = text.replace(/\s+/g, ' ').trim();

        const iinMatch = clean.match(/\b\d{12}\b/);
        if (iinMatch) idData.iin = iinMatch[0];

        const passportNumMatch = clean.match(/\b[A-Z]\d{7,9}\b/);
        if (isPassport && passportNumMatch) {
            idData.docNumber = passportNumMatch[0];
        } else {
            const nineMatches = clean.match(/\b\d{9}\b/g) || [];
            const docNum = nineMatches.find((n) => !idData.iin.includes(n));
            if (docNum) idData.docNumber = docNum;
        }

        const rangeMatch = clean.match(/(\d{2}\.\d{2}\.\d{4})\s*[-–—]\s*(\d{2}\.\d{2}\.\d{4})/);
        if (rangeMatch) {
            idData.issueDate = rangeMatch[1];
            idData.expiryDate = rangeMatch[2];
        }

        const allDates = clean.match(/\b\d{2}\.\d{2}\.\d{4}\b/g) || [];
        const birthCand = allDates.find((d) => d !== idData.issueDate && d !== idData.expiryDate);
        if (birthCand) {
            idData.birthDate = birthCand;
        } else if (idData.iin && idData.iin.length === 12) {
            const yy = parseInt(idData.iin.slice(0, 2), 10);
            const mm = idData.iin.slice(2, 4);
            const dd = idData.iin.slice(4, 6);
            const century = yy <= 26 ? '20' : '19';
            idData.birthDate = `${dd}.${mm}.${century}${idData.iin.slice(0, 2)}`;
        }

        const stopWords = /^(ҚАЗАҚСТАН|РЕСПУБЛИКАСЫ|РЕСПУБЛИКА|КАЗАХСТАН|УДОСТОВЕРЕНИЕ|ЛИЧНОСТИ|ЖЕКЕ|КУӘЛІК|МИНИСТЕРСТВО|ВНУТРЕННИХ|ДЕЛ|ОБЛАСТЬ|ГОРОД|ДАТА|РОЖДЕНИЯ|СРОК|ДЕЙСТВИЯ|ОРГАН|ВЫДАЧИ|МЕСТО|НАЦИОНАЛЬНОСТЬ|ТЕГІ|ФАМИЛИЯ|АТЫ|ИМЯ|ОТЧЕСТВО)$/i;
        const fioRegex = /([А-ЯЁӘҒҚҢӨҰҮҺІ][а-яёәғқңөұүһіА-ЯЁӘҒҚҢӨҰҮҺІ-]+)\s+([А-ЯЁӘҒҚҢӨҰҮҺІ][а-яёәғқңөұүһіА-ЯЁӘҒҚҢӨҰҮҺІ-]+)\s+([А-ЯЁӘҒҚҢӨҰҮҺІ][а-яёәғқңөұүһіА-ЯЁӘҒҚҢӨҰҮҺІ-]+)/g;
        let match;
        while ((match = fioRegex.exec(clean)) !== null) {
            if (!stopWords.test(match[1]) && !stopWords.test(match[2]) && !stopWords.test(match[3])) {
                const toTitle = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
                idData.fio = `${toTitle(match[1])} ${toTitle(match[2])} ${toTitle(match[3])}`;
                break;
            }
        }
    }

    function arrayBufferToBase64(buffer) {
        const bytes = new Uint8Array(buffer);
        let binary = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
            binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        return btoa(binary);
    }

    function base64ToUint8Array(b64) {
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
    }

    if (pdfInput) {
        pdfInput.addEventListener('change', async (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;

            try {
                if (typeof window.pdfjsLib === 'undefined') {
                    throw new Error('pdf.js не загружен');
                }
                window.pdfjsLib.GlobalWorkerOptions.workerSrc =
                    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

                const buf = await file.arrayBuffer();
                idData.pdfBase64 = arrayBufferToBase64(buf);
                const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
                let fullText = '';
                const renderedPages = [];
                const pageItemsList = [];

                function getTrimBounds(srcCanvas) {
                    const w = srcCanvas.width;
                    const h = srcCanvas.height;
                    const sctx = srcCanvas.getContext('2d');
                    const data = sctx.getImageData(0, 0, w, h).data;
                    let minX = w, minY = h, maxX = -1, maxY = -1;
                    for (let y = 0; y < h; y += 2) {
                        for (let x = 0; x < w; x += 2) {
                            const idx = (y * w + x) * 4;
                            if (data[idx + 3] > 10 && (data[idx] < 246 || data[idx + 1] < 246 || data[idx + 2] < 246)) {
                                if (x < minX) minX = x;
                                if (x > maxX) maxX = x;
                                if (y < minY) minY = y;
                                if (y > maxY) maxY = y;
                            }
                        }
                    }
                    if (maxX <= minX || maxY <= minY) return { cx: 0, cy: 0, cw: w, ch: h };
                    const pad = 8;
                    const cx = Math.max(0, minX - pad);
                    const cy = Math.max(0, minY - pad);
                    const cw = Math.min(w - cx, maxX - minX + pad * 2);
                    const ch = Math.min(h - cy, maxY - minY + pad * 2);
                    return { cx, cy, cw, ch };
                }

                for (let p = 1; p <= pdf.numPages; p++) {
                    const page = await pdf.getPage(p);
                    const content = await page.getTextContent();
                    fullText += content.items.map((it) => it.str).join(' ') + ' ';

                    const viewport = page.getViewport({ scale: 2.5 });
                    const canvas = document.createElement('canvas');
                    canvas.width = viewport.width;
                    canvas.height = viewport.height;
                    const ctx = canvas.getContext('2d');
                    await page.render({ canvasContext: ctx, viewport }).promise;

                    const { cx, cy, cw, ch } = getTrimBounds(canvas);
                    const out = document.createElement('canvas');
                    out.width = cw;
                    out.height = ch;
                    out.getContext('2d').drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
                    renderedPages.push(out.toDataURL('image/png'));

                    // Сохраняем координаты текстовых элементов относительно обрезанной страницы
                    const itemsOnPage = content.items.map((it) => {
                        const tx = window.pdfjsLib.Util.transform(viewport.transform, it.transform);
                        const fontH = Math.hypot(tx[2], tx[3]) || (it.height * viewport.scale);
                        const itemX = tx[4] - cx;
                        const itemY = tx[5] - fontH - cy;
                        const itemW = it.width * viewport.scale;
                        return {
                            pageIdx: p - 1,
                            str: (it.str || '').trim(),
                            xPct: itemX / cw,
                            yPct: itemY / ch,
                            wPct: itemW / cw,
                            hPct: fontH / ch
                        };
                    }).filter((it) => it.str.length > 0);
                    pageItemsList.push(...itemsOnPage);
                }

                idData.pdfPages = renderedPages;
                idData.pdfName = file.name;
                parsePdfText(fullText);

                const origMap = getFieldValuesMap();
                const boxes = {};
                Object.keys(origMap).forEach((key) => {
                    const val = origMap[key];
                    if (!val) return;
                    const found = pageItemsList.find((it) =>
                        it.str.toUpperCase() === val.toUpperCase() ||
                        (val.length >= 4 && it.str.toUpperCase().includes(val.toUpperCase()))
                    );
                    if (found) boxes[key] = found;
                });

                idData.pdfOriginal = origMap;
                idData.pdfBoxes = boxes;
                saveData();
                renderAll();
                showToast('PDF загружен');
            } catch (err) {
                showToast('Не удалось открыть PDF');
            }
        });
    }

    // 6. «Предъявить документ»: спиннер 0.25с + выдвижной QR и случайный 6-значный код
    function closePresentSheet() {
        if (backdrop) backdrop.classList.remove('open');
        if (presentSheet) presentSheet.classList.remove('open');
    }

    if (presentBtn && presentSheet && backdrop) {
        presentBtn.addEventListener('click', () => {
            if (loader) loader.classList.add('show');

            setTimeout(() => {
                if (loader) loader.classList.remove('show');

                const randCode = String(Math.floor(100000 + Math.random() * 900000));
                if (presentCode) presentCode.textContent = randCode;

                if (presentQr) {
                    presentQr.innerHTML = '';
                    const qrPayload = `kaspi://gov/id?iin=${idData.iin}&code=${randCode}&ts=${Date.now()}`;
                    if (typeof window.QRCode === 'function') {
                        new window.QRCode(presentQr, {
                            text: qrPayload,
                            width: 164,
                            height: 164,
                            colorDark: '#000000',
                            colorLight: '#ffffff',
                            correctLevel: window.QRCode.CorrectLevel.M
                        });
                    }
                }

                backdrop.classList.add('open');
                presentSheet.classList.add('open');
            }, 250);
        });

        if (presentClose) presentClose.addEventListener('click', closePresentSheet);
        backdrop.addEventListener('click', closePresentSheet);
    }

    // 7. «Отправить документ» (реальная отправка PDF файла) и «Отправить реквизиты»
    function shareDocumentPdf() {
        if (loader) loader.classList.add('show');

        setTimeout(async () => {
            if (loader) loader.classList.remove('show');

            if (idData.pdfBase64) {
                try {
                    const bytes = base64ToUint8Array(idData.pdfBase64);
                    const fileName = idData.pdfName || 'udostoverenie.pdf';
                    const pdfFile = new File([bytes], fileName, { type: 'application/pdf' });

                    if (navigator.canShare && navigator.canShare({ files: [pdfFile] }) && navigator.share) {
                        await navigator.share({ files: [pdfFile], title: docLabel });
                        return;
                    }

                    // Fallback для десктопа — скачивание PDF
                    const blobUrl = URL.createObjectURL(pdfFile);
                    const a = document.createElement('a');
                    a.href = blobUrl;
                    a.download = fileName;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
                    showToast('PDF готов к отправке');
                    return;
                } catch (err) {
                    if (err && err.name === 'AbortError') return;
                }
            }

            shareRequisites();
        }, 90);
    }

    function shareRequisites() {
        const summary = `ФИО: ${idData.fio}\nИИН: ${idData.iin}\nДата рождения: ${idData.birthDate}\nНомер документа: ${idData.docNumber}\nДата выдачи: ${idData.issueDate}\nСрок действия: ${idData.expiryDate}`;
        if (navigator.share) {
            navigator.share({ title: docLabel, text: summary }).catch(() => {});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(summary).then(() => showToast('Реквизиты скопированы'));
        }
    }

    const shareDocBtn = document.getElementById('idShareDocBtn');
    const shareReqBtn = document.getElementById('idShareReqBtn');
    if (shareDocBtn) shareDocBtn.addEventListener('click', shareDocumentPdf);
    if (shareReqBtn) shareReqBtn.addEventListener('click', shareRequisites);
})();

// === RECENTLY VIEWED CAROUSEL (20 товаров с реальными фото) ===
(function() {
    const recentScroll = document.getElementById('recentScroll');
    if (!recentScroll) return;

    const products = [
        { title: 'Наушники Apple AirPods Max Silver', price: '319 990 ₸', rating: '5.0', reviews: 184, img: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods-max-silver/thumbnail.webp' },
        { title: 'Смартфон Apple iPhone 18 256Gb', price: '599 990 ₸', bonusPct: '3 % Б', bonusPrice: '581 990 ₸', rating: '4.9', reviews: 412, img: 'iphone18.jpg' },
        { title: 'Кроссовки Nike Air Jordan 1 Red', price: '89 990 ₸', bonusPct: '5 % Б', bonusPrice: '85 491 ₸', rating: '5.0', reviews: 96, img: 'https://cdn.dummyjson.com/product-images/mens-shoes/nike-air-jordan-1-red-and-black/thumbnail.webp' },
        { title: 'Смарт-часы Apple Watch Series 4', price: '109 990 ₸', bonusPct: '3 % Б', bonusPrice: '106 690 ₸', rating: '4.9', reviews: 67, greenStar: true, img: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-watch-series-4-gold/thumbnail.webp' },
        { title: 'Наушники Apple AirPods 3', price: '89 990 ₸', rating: '5.0', reviews: 520, img: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/thumbnail.webp' },
        { title: 'Ноутбук Asus Zenbook Pro Dual', price: '899 990 ₸', bonusPct: '5 % Б', bonusPrice: '854 991 ₸', rating: '4.9', reviews: 38, img: 'https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/thumbnail.webp' },
        { title: 'Ноутбук Huawei Matebook X Pro', price: '699 990 ₸', rating: '5.0', reviews: 54, img: 'https://cdn.dummyjson.com/product-images/laptops/huawei-matebook-x-pro/thumbnail.webp' },
        { title: 'Колонка Apple HomePod Mini', price: '54 990 ₸', bonusPct: '3 % Б', bonusPrice: '53 340 ₸', rating: '4.9', reviews: 112, img: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-homepod-mini-cosmic-grey/thumbnail.webp' },
        { title: 'Аккумулятор Apple MagSafe Pack', price: '49 990 ₸', rating: '4.8', reviews: 89, img: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-magsafe-battery-pack/thumbnail.webp' },
        { title: 'Наушники Beats Flex Wireless', price: '32 990 ₸', bonusPct: '3 % Б', bonusPrice: '32 000 ₸', rating: '4.9', reviews: 215, img: 'https://cdn.dummyjson.com/product-images/mobile-accessories/beats-flex-wireless-earphones/thumbnail.webp' },
        { title: 'Кроссовки Puma Future Rider', price: '44 990 ₸', rating: '4.9', reviews: 73, img: 'https://cdn.dummyjson.com/product-images/mens-shoes/puma-future-rider-trainers/thumbnail.webp' },
        { title: 'Ноутбук Dell XPS 13 9300', price: '689 990 ₸', bonusPct: '5 % Б', bonusPrice: '655 491 ₸', rating: '4.8', reviews: 41, img: 'https://cdn.dummyjson.com/product-images/laptops/new-dell-xps-13-9300-laptop/thumbnail.webp' },
        { title: 'Ноутбук Lenovo Yoga 920', price: '499 990 ₸', rating: '4.7', reviews: 29, img: 'https://cdn.dummyjson.com/product-images/laptops/lenovo-yoga-920/thumbnail.webp' },
        { title: 'Смартфон Oppo F19 Pro Plus', price: '149 990 ₸', bonusPct: '3 % Б', bonusPrice: '145 490 ₸', rating: '4.8', reviews: 164, img: 'https://cdn.dummyjson.com/product-images/smartphones/oppo-f19-pro-plus/thumbnail.webp' },
        { title: 'Смартфон Realme C35 128Gb', price: '69 990 ₸', rating: '4.9', reviews: 310, img: 'https://cdn.dummyjson.com/product-images/smartphones/realme-c35/thumbnail.webp' },
        { title: 'Колонка Amazon Echo Plus', price: '64 990 ₸', rating: '4.8', reviews: 95, img: 'https://cdn.dummyjson.com/product-images/mobile-accessories/amazon-echo-plus/thumbnail.webp' },
        { title: 'Зарядка Apple USB-C 20W', price: '12 990 ₸', bonusPct: '3 % Б', bonusPrice: '12 600 ₸', rating: '5.0', reviews: 640, img: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-iphone-charger/thumbnail.webp' },
        { title: 'Чехол iPhone MagSafe Plum', price: '19 990 ₸', rating: '4.9', reviews: 127, img: 'https://cdn.dummyjson.com/product-images/mobile-accessories/iphone-12-silicone-case-with-magsafe-plum/thumbnail.webp' },
        { title: 'Наручные часы Longines Master', price: '1 150 000 ₸', bonusPct: '5 % Б', bonusPrice: '1 092 500 ₸', rating: '5.0', reviews: 19, img: 'https://cdn.dummyjson.com/product-images/mens-watches/longines-master-collection/thumbnail.webp' },
        { title: 'Беспроводная зарядка AirPower', price: '24 990 ₸', rating: '4.8', reviews: 52, img: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpower-wireless-charger/thumbnail.webp' }
    ];

    recentScroll.innerHTML = products.map((p) => {
        const badgeSrc = p.bonusPct && p.bonusPct.startsWith('5') ? 'SVG/5bonus.png' : 'SVG/3bonus.png';
        const badgeHtml = p.bonusPct ? `<img src="${badgeSrc}" alt="${p.bonusPct}" class="recent-bonus-badge" draggable="false">` : '';
        const bonusBlock = p.bonusPrice
            ? `<span class="recent-bonus-price">${p.bonusPrice}</span><span class="recent-bonus-note">с учетом Бонусов</span>`
            : '';
        const starClass = p.greenStar ? 'recent-star green' : 'recent-star';
        return `
            <div class="recent-card">
                <div class="recent-img-box">
                    <img src="${p.img}" alt="${p.title}" draggable="false">
                    ${badgeHtml}
                </div>
                <div class="recent-price">${p.price}</div>
                ${bonusBlock}
                <div class="recent-title">${p.title}</div>
                <div class="recent-rating">
                    <span class="recent-score">${p.rating}</span>
                    <span class="${starClass}">★</span>
                    <span class="recent-reviews">(${p.reviews})</span>
                </div>
            </div>
        `;
    }).join('');

    // Плавное перетаскивание мышью с инерцией
    let isDown = false, startX = 0, scrollLeft = 0, velocity = 0, lastX = 0, lastTime = 0, momId = null;
    function stopMom() { if (momId) { cancelAnimationFrame(momId); momId = null; } }
    function startMom() {
        stopMom();
        function step() {
            if (Math.abs(velocity) < 0.3) return;
            recentScroll.scrollLeft -= velocity;
            velocity *= 0.94;
            momId = requestAnimationFrame(step);
        }
        momId = requestAnimationFrame(step);
    }

    recentScroll.addEventListener('mousedown', (e) => {
        stopMom();
        isDown = true;
        recentScroll.style.cursor = 'grabbing';
        startX = e.pageX - recentScroll.offsetLeft;
        scrollLeft = recentScroll.scrollLeft;
        lastX = e.pageX;
        lastTime = Date.now();
        velocity = 0;
    });
    window.addEventListener('mouseup', () => {
        if (!isDown) return;
        isDown = false;
        recentScroll.style.cursor = 'grab';
        startMom();
    });
    window.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - recentScroll.offsetLeft;
        recentScroll.scrollLeft = scrollLeft - (x - startX);
        const now = Date.now();
        const dt = Math.max(1, now - lastTime);
        velocity = ((e.pageX - lastX) / dt) * 16;
        lastX = e.pageX;
        lastTime = now;
    });
})();

// === KASPI РАБОТА (work.html) ===
(function () {
    const workApp = document.querySelector('.work-app');
    const loader = document.getElementById('workLoader');
    const footer = document.getElementById('workFooter');
    const continueBtn = document.getElementById('workContinueBtn');
    const infiniteLoader = document.getElementById('workInfiniteLoader');
    const cards = document.querySelectorAll('.work-card');
    const closeBtns = document.querySelectorAll('.work-close-btn');
    if (!loader || !cards.length) return;

    const choiceView = document.getElementById('workChoiceView');

    setTimeout(() => {
        loader.classList.add('hidden');
        if (choiceView) choiceView.classList.add('ready');
    }, 500);

    closeBtns.forEach((btn) => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (!workApp || workApp.classList.contains('closing')) return;
            workApp.classList.add('closing');
            setTimeout(() => {
                if (window.self !== window.top) {
                    window.parent.postMessage({ type: 'kaspi-close-overlay' }, '*');
                } else {
                    window.location.href = btn.getAttribute('href') || 'index.html';
                }
            }, 280);
        });
    });

    cards.forEach((card) => {
        card.addEventListener('click', () => {
            cards.forEach((c) => c.classList.remove('selected'));
            card.classList.add('selected');
            if (footer) footer.classList.add('visible');
        });
    });

    if (continueBtn && infiniteLoader) {
        continueBtn.addEventListener('click', () => {
            infiniteLoader.classList.add('active');
        });
    }
})();

// === OVERLAY NAVIGATION & PERSISTENT TABS ===
(function () {
    const hostApp = document.querySelector('.app');
    if (!hostApp) return;

    const isHomePage = !hostApp.classList.contains('bank-app')
        && !hostApp.classList.contains('gos-app')
        && !hostApp.classList.contains('id-app')
        && !hostApp.classList.contains('work-app')
        && !hostApp.classList.contains('gos-history-app')
        && !hostApp.classList.contains('docs-app')
        && !hostApp.classList.contains('messages-app')
        && !hostApp.classList.contains('services-app')
        && !hostApp.classList.contains('settings-app')
        && !hostApp.classList.contains('transfer-app')
        && !hostApp.classList.contains('chat-app');

    const tabHome = document.getElementById('tabHome');
    const tabMessages = document.getElementById('tabMessages');
    const tabServices = document.getElementById('tabServices');
    const messagesFrame = document.getElementById('messagesFrame');
    const servicesFrame = document.getElementById('servicesFrame');
    const navHome = document.getElementById('navHome');
    const navMessages = document.getElementById('navMessages');
    const navServices = document.getElementById('navServices');

    function openPageOverlay(url, fullscreen) {
        if (fullscreen && window.self !== window.top) {
            window.top.postMessage({ type: 'kaspi-open-fullscreen', url }, '*');
            return;
        }
        const container = fullscreen ? hostApp : (tabHome || hostApp);
        if (!fullscreen) {
            const existing = container.querySelector(':scope > .page-overlay');
            if (existing) existing.remove();
        }

        const overlay = document.createElement('div');
        overlay.className = fullscreen ? 'page-overlay fullscreen-overlay' : 'page-overlay';

        const frame = document.createElement('iframe');
        frame.className = 'page-overlay-frame';
        frame.src = url;
        frame.setAttribute('allow', 'camera; microphone');
        frame.setAttribute('allowtransparency', 'true');
        overlay.appendChild(frame);
        container.appendChild(overlay);
    }

    function setBottomNavActive(tabName) {
        if (!navHome || !navMessages) return;
        const homeIcon = navHome.querySelector('.nav-icon');
        const msgIcon = navMessages.querySelector('.nav-icon');
        const srvIcon = navServices ? navServices.querySelector('.nav-icon') : null;

        navHome.classList.toggle('active', tabName === 'home');
        navMessages.classList.toggle('active', tabName === 'messages');
        if (navServices) navServices.classList.toggle('active', tabName === 'services');

        if (homeIcon) homeIcon.classList.toggle('nav-icon-muted', tabName !== 'home');
        if (msgIcon) msgIcon.classList.toggle('nav-icon-active-red', tabName === 'messages');
        if (srvIcon) srvIcon.classList.toggle('nav-icon-active-red', tabName === 'services');
    }

    function switchRootTab(tabName) {
        if (!tabHome || !tabMessages) return;
        if (tabName === 'messages' && messagesFrame && !messagesFrame.getAttribute('src') && messagesFrame.dataset.src) {
            messagesFrame.src = messagesFrame.dataset.src;
        }
        if (tabName === 'services' && servicesFrame && !servicesFrame.getAttribute('src') && servicesFrame.dataset.src) {
            servicesFrame.src = servicesFrame.dataset.src;
        }
        tabHome.classList.toggle('active', tabName === 'home');
        tabMessages.classList.toggle('active', tabName === 'messages');
        if (tabServices) tabServices.classList.toggle('active', tabName === 'services');
        setBottomNavActive(tabName);
    }

    window.addEventListener('message', (e) => {
        if (!e.data) return;
        if (e.data.type === 'kaspi-open-fullscreen' && isHomePage && e.data.url) {
            openPageOverlay(e.data.url, true);
        } else if (e.data.type === 'kaspi-switch-tab' && isHomePage && e.data.tab) {
            switchRootTab(e.data.tab);
        } else if (e.data.type === 'kaspi-profile-updated' && isHomePage) {
            if (servicesFrame && servicesFrame.contentWindow) {
                servicesFrame.contentWindow.postMessage(e.data, '*');
            }
            document.querySelectorAll('.page-overlay iframe').forEach((fr) => {
                if (fr.contentWindow && fr.contentWindow !== e.source) {
                    fr.contentWindow.postMessage(e.data, '*');
                }
            });
        } else if (e.data.type === 'kaspi-close-overlay') {
            const overlays = Array.from(document.querySelectorAll('.page-overlay'));
            const match = overlays.find((ov) => {
                const fr = ov.querySelector('iframe');
                return fr && fr.contentWindow === e.source;
            }) || overlays[overlays.length - 1];
            if (match) match.remove();
            const rootNav = document.getElementById('rootBottomNav');
            if (rootNav) rootNav.classList.remove('hidden-by-overlay', 'dimmed');
        } else if (e.data.type === 'kaspi-set-overlay-fullscreen') {
            const overlays = Array.from(document.querySelectorAll('.page-overlay'));
            const match = overlays.find((ov) => {
                const fr = ov.querySelector('iframe');
                return fr && fr.contentWindow === e.source;
            });
            const rootNav = document.getElementById('rootBottomNav');
            if (match) {
                match.classList.toggle('fullscreen-overlay', !!e.data.fullscreen);
                match.style.bottom = (e.data.fullscreen && rootNav) ? (-rootNav.offsetHeight + 'px') : '';
            }
            if (rootNav) rootNav.classList.remove('hidden-by-overlay');
        } else if (e.data.type === 'kaspi-dim-bottom-nav' && isHomePage) {
            const rootNav = document.getElementById('rootBottomNav');
            if (rootNav) rootNav.classList.toggle('dimmed', !!e.data.dim);
        } else if (e.data.type === 'kaspi-forward-trigger-back') {
            const ov = hostApp.querySelector(':scope > .page-overlay');
            const fr = ov && ov.querySelector('iframe');
            if (fr && fr.contentWindow) {
                fr.contentWindow.postMessage({ type: 'kaspi-trigger-back' }, '*');
            }
        } else if (e.data.type === 'kaspi-trigger-back' && typeof closeSlideRight === 'function') {
            closeSlideRight('index.html');
        }
    });

    if (isHomePage) {
        if (navMessages && tabHome && tabMessages) {
            navMessages.addEventListener('click', (e) => {
                e.preventDefault();
                switchRootTab('messages');
            });
        }

        if (navServices && tabHome && tabServices) {
            navServices.addEventListener('click', (e) => {
                e.preventDefault();
                if (tabServices.classList.contains('active')) {
                    if (servicesFrame && servicesFrame.contentWindow) {
                        servicesFrame.contentWindow.postMessage({ type: 'kaspi-forward-trigger-back' }, '*');
                    }
                    return;
                }
                switchRootTab('services');
            });
        }

        if (navHome && tabHome && tabMessages) {
            navHome.addEventListener('click', (e) => {
                e.preventDefault();
                if (tabHome.classList.contains('active')) {
                    const ov = tabHome.querySelector(':scope > .page-overlay');
                    const fr = ov && ov.querySelector('iframe');
                    if (fr && fr.contentWindow) {
                        fr.contentWindow.postMessage({ type: 'kaspi-trigger-back' }, '*');
                    }
                    return;
                }
                switchRootTab('home');
            });
        }

        document.addEventListener('click', (e) => {
            const link = e.target.closest('a[href]');
            if (!link) return;
            const href = link.getAttribute('href');
            if (href === 'work.html') {
                e.preventDefault();
                openPageOverlay(href, true);
            } else if (href === 'bank.html' || href === 'gosuslugi.html' || href === 'transfers.html') {
                e.preventDefault();
                openPageOverlay(href, false);
            }
        });
    }

    if (hostApp.classList.contains('gos-app')) {
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a[href]');
            if (!link) return;
            const href = link.getAttribute('href');
            if (href === 'idcard.html' || href === 'passport.html' || href === 'gos_docs.html') {
                e.preventDefault();
                openPageOverlay(href, true);
            } else if (href === 'gos_history.html') {
                e.preventDefault();
                openPageOverlay(href, false);
            }
        });
    }

    if (hostApp.classList.contains('docs-app')) {
        const docsSplash = document.getElementById('docsSplash');
        const docsMainView = document.getElementById('docsMainView');
        const docsRefreshBtn = document.getElementById('docsRefreshBtn');
        const docsToast = document.getElementById('docsToast');
        let toastTimer = null;

        if (docsSplash && docsMainView) {
            setTimeout(() => {
                docsSplash.classList.add('slide-out');
                docsMainView.classList.add('slide-in');
                setTimeout(() => { docsSplash.style.display = 'none'; }, 340);
            }, 1500);
        }

        if (docsRefreshBtn) {
            docsRefreshBtn.addEventListener('click', () => {
                if (docsRefreshBtn.classList.contains('loading')) return;
                docsRefreshBtn.classList.add('loading');
                setTimeout(() => {
                    docsRefreshBtn.classList.remove('loading');
                    if (docsToast) {
                        docsToast.classList.add('show');
                        clearTimeout(toastTimer);
                        toastTimer = setTimeout(() => {
                            docsToast.classList.remove('show');
                        }, 2600);
                    }
                }, 1000);
            });
        }

        document.addEventListener('click', (e) => {
            const link = e.target.closest('a.docs-row[href]');
            if (!link) return;
            e.preventDefault();
            openPageOverlay(link.getAttribute('href'), true);
        });
    }

    if (hostApp.classList.contains('messages-app')) {
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a.msg-row[href]');
            if (!link) return;
            e.preventDefault();
            openPageOverlay(link.getAttribute('href'), true);
        });
    }

    if (hostApp.classList.contains('services-app')) {
        const srvAvatar = hostApp.querySelector('.srv-avatar');
        const srvNameEl = hostApp.querySelector('.srv-profile-name');

        function applySrvAvatar(dataUrl) {
            if (srvAvatar && dataUrl) {
                srvAvatar.innerHTML = `<img src="${dataUrl}" alt="Аватар">`;
            }
        }

        function applySrvName(name) {
            if (srvNameEl && name) {
                srvNameEl.textContent = name;
            }
        }

        try {
            const lsName = localStorage.getItem('kaspi_profile_name');
            if (lsName) applySrvName(lsName);
            const lsAvatar = localStorage.getItem('kaspi_profile_avatar');
            if (lsAvatar) applySrvAvatar(lsAvatar);
        } catch (e) {}

        if (window.kaspiStore) {
            window.kaspiStore.getItem('kaspi_profile_name').then((v) => { if (v) applySrvName(v); });
            window.kaspiStore.getItem('kaspi_profile_avatar').then((v) => { if (v) applySrvAvatar(v); });
        }

        window.addEventListener('message', (e) => {
            if (!e.data || e.data.type !== 'kaspi-profile-updated') return;
            if (e.data.avatar) applySrvAvatar(e.data.avatar);
            if (e.data.name) applySrvName(e.data.name);
        });

        window.addEventListener('storage', (e) => {
            if (e.key === 'kaspi_profile_avatar' && e.newValue) applySrvAvatar(e.newValue);
            if (e.key === 'kaspi_profile_name' && e.newValue) applySrvName(e.newValue);
        });

        if (srvNameEl) {
            srvNameEl.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (srvNameEl.parentNode.querySelector('.srv-name-input')) return;
                const input = document.createElement('input');
                input.type = 'text';
                input.className = 'srv-name-input';
                input.maxLength = 40;
                input.value = srvNameEl.textContent.trim();
                srvNameEl.style.display = 'none';
                srvNameEl.parentNode.insertBefore(input, srvNameEl);
                input.focus();
                input.select();

                let finished = false;
                function commit(save) {
                    if (finished) return;
                    finished = true;
                    const next = input.value.trim();
                    if (save && next) {
                        srvNameEl.textContent = next;
                        if (window.kaspiStore) {
                            window.kaspiStore.setItem('kaspi_profile_name', next);
                        } else {
                            try { localStorage.setItem('kaspi_profile_name', next); } catch (err) {}
                        }
                        if (window.top) {
                            window.top.postMessage({ type: 'kaspi-profile-updated', name: next }, '*');
                        }
                    }
                    input.remove();
                    srvNameEl.style.display = '';
                }

                input.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); });
                input.addEventListener('blur', () => commit(true));
                input.addEventListener('keydown', (ev) => {
                    if (ev.key === 'Enter') {
                        ev.preventDefault();
                        input.blur();
                    } else if (ev.key === 'Escape') {
                        ev.preventDefault();
                        commit(false);
                    }
                });
            });
        }

        document.addEventListener('click', (e) => {
            const langBtn = e.target.closest('.srv-lang-btn');
            if (langBtn) {
                hostApp.querySelectorAll('.srv-lang-btn').forEach((b) => b.classList.toggle('active', b === langBtn));
                return;
            }

            const link = e.target.closest('a[href]');
            if (!link) return;

            if (link.dataset.goHome === '1') {
                e.preventDefault();
                if (window.self !== window.top) {
                    window.top.postMessage({ type: 'kaspi-switch-tab', tab: 'home' }, '*');
                } else {
                    window.location.href = 'index.html';
                }
                return;
            }

            const href = link.getAttribute('href');
            if (href === 'work.html' || href === 'msg_guide.html') {
                e.preventDefault();
                openPageOverlay(href, true);
            } else if (href === 'bank.html' || href === 'gosuslugi.html' || href === 'settings.html' || href === 'transfers.html') {
                e.preventDefault();
                openPageOverlay(href, false);
            } else if (href === '#') {
                e.preventDefault();
            }
        });

        const srvAdsScroll = document.getElementById('srvAdsScroll');
        if (srvAdsScroll) {
            let isDown = false, hasDragged = false, startX = 0, startScroll = 0, velocity = 0, lastX = 0, lastTime = 0, momId = null;
            function stopMom() { if (momId) { cancelAnimationFrame(momId); momId = null; } }
            function startMom() {
                stopMom();
                function step() {
                    if (Math.abs(velocity) < 0.3) return;
                    srvAdsScroll.scrollLeft -= velocity;
                    velocity *= 0.94;
                    momId = requestAnimationFrame(step);
                }
                momId = requestAnimationFrame(step);
            }
            srvAdsScroll.addEventListener('mousedown', (e) => {
                stopMom();
                isDown = true;
                hasDragged = false;
                startX = e.pageX - srvAdsScroll.offsetLeft;
                startScroll = srvAdsScroll.scrollLeft;
                lastX = e.pageX;
                lastTime = Date.now();
                velocity = 0;
                srvAdsScroll.style.cursor = 'grabbing';
            });
            window.addEventListener('mouseup', () => {
                if (!isDown) return;
                isDown = false;
                srvAdsScroll.style.cursor = 'grab';
                startMom();
                setTimeout(() => { hasDragged = false; }, 0);
            });
            window.addEventListener('mousemove', (e) => {
                if (!isDown) return;
                e.preventDefault();
                const x = e.pageX - srvAdsScroll.offsetLeft;
                const walk = x - startX;
                if (Math.abs(walk) > 4) hasDragged = true;
                srvAdsScroll.scrollLeft = startScroll - walk;
                const now = Date.now();
                const dt = Math.max(1, now - lastTime);
                velocity = ((e.pageX - lastX) / dt) * 16;
                lastX = e.pageX;
                lastTime = now;
            });
            srvAdsScroll.addEventListener('click', (e) => {
                if (hasDragged) {
                    e.preventDefault();
                    e.stopPropagation();
                }
            }, true);
        }
    }

    if (hostApp.classList.contains('settings-app')) {
        const photoInput = document.getElementById('setPhotoInput');
        const avatarPreview = document.getElementById('setAvatarPreview');

        function applySettingsAvatar(dataUrl) {
            if (avatarPreview && dataUrl) {
                avatarPreview.innerHTML = `<img src="${dataUrl}" alt="Аватар">`;
            }
        }

        try {
            const lsAvatar = localStorage.getItem('kaspi_profile_avatar');
            if (lsAvatar) applySettingsAvatar(lsAvatar);
        } catch (e) {}

        if (window.kaspiStore) {
            window.kaspiStore.getItem('kaspi_profile_avatar').then((v) => { if (v) applySettingsAvatar(v); });
        }

        hostApp.addEventListener('click', (e) => {
            const sw = e.target.closest('.kaspi-switch');
            if (sw) {
                const next = !sw.classList.contains('active');
                sw.classList.toggle('active', next);
                sw.setAttribute('aria-checked', String(next));
                return;
            }

            if (e.target.closest('#setPhotoTrigger') || e.target.closest('#setChangePhotoBtn')) {
                if (photoInput) photoInput.click();
                return;
            }

            const link = e.target.closest('a[href="#"]');
            if (link) e.preventDefault();
        });

        if (photoInput && avatarPreview) {
            photoInput.addEventListener('change', () => {
                const file = photoInput.files && photoInput.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                    const dataUrl = reader.result;
                    applySettingsAvatar(dataUrl);
                    if (window.kaspiStore) {
                        window.kaspiStore.setItem('kaspi_profile_avatar', dataUrl);
                    } else {
                        try { localStorage.setItem('kaspi_profile_avatar', dataUrl); } catch (e) {}
                    }
                    if (window.top) {
                        window.top.postMessage({ type: 'kaspi-profile-updated', avatar: dataUrl }, '*');
                    }
                };
                reader.readAsDataURL(file);
            });
        }
    }

    if (hostApp.classList.contains('transfer-app')) {
        const trSegmented = document.getElementById('trSegmented');
        const trTabsTrack = document.getElementById('trTabsTrack');
        const segBtns = Array.from(hostApp.querySelectorAll('#trSegmented .gos-seg-btn'));
        enableSwipeTabs(trSegmented, trTabsTrack);

        const freqList = document.getElementById('trFrequentList');
        const histGroups = document.getElementById('trHistoryGroups');
        const histSearch = document.getElementById('trHistorySearch');
        const ownAlert = document.getElementById('trOwnAlert');
        const ownCancelBtn = document.getElementById('trOwnCancelBtn');
        const ownOpenDepBtn = document.getElementById('trOwnOpenDepBtn');

        const formScreen = document.getElementById('trFormScreen');
        const confirmScreen = document.getElementById('trConfirmScreen');
        const successScreen = document.getElementById('trSuccessScreen');

        const formTitle = document.getElementById('trFormTitle');
        const sourceCardWrap = document.getElementById('trSourceCardWrap');
        const topupInputs = document.getElementById('trTopupInputs');
        const topupTargetCard = document.getElementById('trTopupTargetCard');
        const topupCardBox = document.getElementById('trTopupCardBox');
        const topupCardInput = document.getElementById('trTopupCardInput');
        const topupCardBanner = document.getElementById('trTopupCardBanner');
        const topupBankLogo = document.getElementById('trTopupBankLogo');
        const topupBankName = document.getElementById('trTopupBankName');
        const topupCardError = document.getElementById('trTopupCardError');
        const topupExpBox = document.getElementById('trTopupExpBox');
        const topupExpInput = document.getElementById('trTopupExpInput');
        const topupExpError = document.getElementById('trTopupExpError');
        let topupDetectedBank = null;
        const sourceBalanceEl = document.getElementById('trSourceBalance');
        const topupBalanceEl = document.getElementById('trTopupBalance');
        const confirmBalanceEl = document.getElementById('trConfirmBalance');
        const modeSeg = document.getElementById('trModeSeg');
        const modeQrBtn = document.getElementById('trModeQrBtn');
        const phoneWrap = document.getElementById('trPhoneFieldWrap');
        const phoneBox = document.getElementById('trPhoneBox');
        const phoneError = document.getElementById('trPhoneError');
        const phoneBanner = document.getElementById('trPhoneBanner');
        const phoneBannerName = document.getElementById('trPhoneBannerName');
        const phoneBannerSub = document.getElementById('trPhoneBannerSub');
        const phoneChangeBankBtn = document.getElementById('trPhoneChangeBankBtn');
        const phoneBannerBankLogo = document.getElementById('trPhoneBannerBankLogo');
        const pickerLoader = document.getElementById('trPickerLoader');
        const pickerLoaderCard = document.getElementById('trPickerLoaderCard');
        const bankPickerBackdrop = document.getElementById('trBankPickerBackdrop');
        const bankPickerSheet = document.getElementById('trBankPickerSheet');
        const bankPickerList = document.getElementById('trBankPickerList');
        const bankPickerClose = document.getElementById('trBankPickerClose');
        const cardWrap = document.getElementById('trCardFieldWrap');
        const phoneInput = document.getElementById('trPhoneInput');
        const cardInput = document.getElementById('trCardInput');
        const cardBox = document.getElementById('trCardBox');
        const cardGoldIcon = document.getElementById('trCardGoldIcon');
        const cardError = document.getElementById('trCardError');
        const cardBanner = document.getElementById('trCardBanner');
        const cardBannerName = document.getElementById('trCardBannerName');
        const bankBanner = document.getElementById('trBankBanner');
        const bankIconWrap = document.getElementById('trBankIconWrap');
        const bankNameEl = document.getElementById('trBankName');
        const otherBankAlert = document.getElementById('trOtherBankAlert');
        const otherGoBtn = document.getElementById('trOtherGoBtn');
        const otherCancelBtn = document.getElementById('trOtherCancelBtn');
        const cardFloatLbl = document.getElementById('trCardFloatLbl');
        const amountBox = document.getElementById('trAmountBox');
        const amountError = document.getElementById('trAmountError');
        const receiptScreen = document.getElementById('trReceiptScreen');
        const recoGrid = document.getElementById('trRecoGrid');
        const amountInput = document.getElementById('trAmountInput');
        const feeRow = document.getElementById('trFeeRow');
        const msgSection = document.getElementById('trMsgSection');
        const msgInput = document.getElementById('trMsgInput');
        const msgCount = document.getElementById('trMsgCount');
        const submitBtn = document.getElementById('trSubmitBtn');
        const topupNote = document.getElementById('trTopupNote');

        let balance = 13371.10;
        let freqRecipients = [];
        let historyItems = [
            { date: '30 ноября', to: 'Айгерим Н.', sub: 'Клиенту Kaspi', amount: 540 },
            { date: '30 ноября', to: 'Айгерим Н.', sub: 'Клиенту Kaspi', amount: 2500 },
            { date: '28 ноября', to: 'Болат К.', sub: 'Клиенту Kaspi', amount: 10200 },
            { date: '27 ноября', to: 'Динара Т.', sub: 'Клиенту Kaspi', amount: 10000 }
        ];

        const oldSeedNames = new Set(['Дамир Д.', 'Айдар Г.', 'Максим С.', 'Карго Венера', 'Светлана О.', 'Алмагуль Е.', 'Платон У.']);

        try {
            const sb = localStorage.getItem('kaspi_gold_balance');
            if (sb !== null && !isNaN(parseFloat(sb))) balance = parseFloat(sb);
            const sf = localStorage.getItem('kaspi_transfers_freq');
            if (sf) {
                const parsedFreq = JSON.parse(sf).filter((r) => r && !oldSeedNames.has(r.name));
                freqRecipients = parsedFreq;
            }
            const sh = localStorage.getItem('kaspi_transfers_history');
            if (sh) {
                const parsedHist = JSON.parse(sh).filter((it) => it && !oldSeedNames.has(it.to));
                if (parsedHist.length) historyItems = parsedHist;
            }
        } catch (e) {}

        function saveTransfersState() {
            try {
                localStorage.setItem('kaspi_gold_balance', String(balance.toFixed(2)));
                localStorage.setItem('kaspi_transfers_freq', JSON.stringify(freqRecipients));
                localStorage.setItem('kaspi_transfers_history', JSON.stringify(historyItems));
            } catch (e) {}
        }

        function fmtMoney(num, withDec) {
            const fixed = withDec ? num.toFixed(2) : Math.round(num).toString();
            const parts = fixed.split('.');
            parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
            return (withDec ? parts.join(',') : parts[0]) + ' ₸';
        }

        function updateBalancesUI() {
            const txt = fmtMoney(balance, true);
            if (sourceBalanceEl) sourceBalanceEl.textContent = txt;
            if (topupBalanceEl) topupBalanceEl.textContent = txt;
            if (confirmBalanceEl) confirmBalanceEl.textContent = txt;
        }

        function setParentFullscreen(isFull) {
            if (window.self !== window.top) {
                let navH = 65;
                try {
                    const pNav = window.parent.document.getElementById('rootBottomNav');
                    if (pNav && pNav.offsetHeight) navH = pNav.offsetHeight;
                } catch (e) {}
                hostApp.style.setProperty('--parent-nav-h', `${navH}px`);
                hostApp.classList.toggle('tr-parent-fullscreen', !!isFull);
                window.parent.postMessage({ type: 'kaspi-set-overlay-fullscreen', fullscreen: isFull }, '*');
            }
        }

        function switchTrTab(tab) {
            const idx = tab === 'history' ? 1 : 0;
            if (segBtns[idx]) segBtns[idx].click();
        }

        function renderFrequent() {
            if (!freqList) return;
            freqList.innerHTML = freqRecipients.map((r, idx) => `
                <button type="button" class="tr-freq-row" data-freq-idx="${idx}">
                    <img src="bank/KGold.png" alt="" class="tr-kgold-img" draggable="false">
                    <span class="tr-freq-name">${r.name}</span>
                    <span class="tr-freq-dots">···</span>
                </button>
            `).join('');
        }

        function renderHistory(query) {
            if (!histGroups) return;
            const q = (query || '').trim().toLowerCase();
            const filtered = historyItems.filter((it) => !q || it.to.toLowerCase().includes(q) || String(it.amount).includes(q));
            const grouped = [];
            filtered.forEach((it) => {
                let g = grouped.find((x) => x.date === it.date);
                if (!g) { g = { date: it.date, items: [] }; grouped.push(g); }
                g.items.push(it);
            });
            histGroups.innerHTML = grouped.map((g) => `
                <div class="tr-hist-group">
                    <div class="tr-hist-date">${g.date}</div>
                    ${g.items.map((it) => {
                        const globalIdx = historyItems.indexOf(it);
                        return `
                        <div class="tr-hist-row" data-hist-idx="${globalIdx}" style="cursor: pointer;">
                            <span class="tr-type-icon-bg">
                                <img src="transfer/01_red_icon_1.png" alt="" class="tr-hist-icon-gray" draggable="false">
                            </span>
                            <div class="tr-hist-info">
                                <span class="tr-hist-from">Kaspi Gold</span>
                                <span class="tr-hist-to"><img src="transfer/arrow.png?v=66" alt="→" class="tr-hist-arrow-img" draggable="false"> ${it.to}</span>
                                <span class="tr-hist-sub">${it.sub}</span>
                            </div>
                            <span class="tr-hist-amount">${fmtMoney(it.amount, false)}</span>
                        </div>
                        `;
                    }).join('')}
                </div>
            `).join('');
        }

        let currentAction = 'kaspi';
        let currentMode = 'phone';
        let currentAmount = 0;
        let lastTransfer = null;
        let customRecipName = 'Ерлан М.';

        function syncBannerNames(name) {
            customRecipName = name;
            if (phoneBannerName) phoneBannerName.textContent = name;
            if (cardBannerName) cardBannerName.textContent = name;
        }

        function setDimBottomNav(dim) {
            if (window.self !== window.top) {
                window.parent.postMessage({ type: 'kaspi-dim-bottom-nav', dim: !!dim }, '*');
            }
        }

        function makeBannerNameEditable(el) {
            if (!el) return;
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                if (el.parentNode.querySelector('.tr-recip-banner-input')) return;
                const inp = document.createElement('input');
                inp.type = 'text';
                inp.className = 'tr-recip-banner-input';
                inp.maxLength = 32;
                inp.value = customRecipName;
                el.style.display = 'none';
                el.parentNode.insertBefore(inp, el);
                inp.focus();
                inp.select();

                let done = false;
                function finish(save) {
                    if (done) return;
                    done = true;
                    const v = inp.value.trim();
                    if (save && v) syncBannerNames(v);
                    inp.remove();
                    el.style.display = '';
                }
                inp.addEventListener('blur', () => finish(true));
                inp.addEventListener('keydown', (ev) => {
                    if (ev.key === 'Enter') { ev.preventDefault(); inp.blur(); }
                    else if (ev.key === 'Escape') { ev.preventDefault(); finish(false); }
                });
            });
        }
        makeBannerNameEditable(phoneBannerName);
        makeBannerNameEditable(cardBannerName);

        function setTransferMode(mode) {
            currentMode = mode;
            if (modeSeg) {
                modeSeg.querySelectorAll('.tr-mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
            }
            if (phoneWrap) phoneWrap.style.display = mode === 'phone' ? '' : 'none';
            if (cardWrap) cardWrap.style.display = mode === 'card' ? '' : 'none';
        }

        const BANK_BINS = [
            { bin: '440043', name: 'Kaspi Bank', url: 'https://www.google.com/s2/favicons?domain=kaspi.kz&sz=64', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#E84C3D"/><text x="14" y="19" text-anchor="middle" fill="#FFF" font-size="14" font-weight="700" font-family="Arial">K</text></svg>' },
            { bin: '405255', alt: '4052', name: 'Alatau City Bank', url: 'https://www.google.com/s2/favicons?domain=alataucitybank.kz&sz=64', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#F36F21"/><text x="14" y="18" text-anchor="middle" fill="#FFF" font-size="11" font-weight="700" font-family="Arial">AC</text></svg>' },
            { bin: '439087', alt: '4390', name: 'Altyn bank', url: 'https://www.google.com/s2/favicons?domain=altynbank.kz&sz=64', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#C8102E"/><circle cx="14" cy="14" r="7" fill="#FFF"/></svg>' },
            { bin: '402134', alt: '4021', name: 'Bank CenterCredit', url: 'https://www.google.com/s2/favicons?domain=bcc.kz&sz=64', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#1C1C1E"/><circle cx="14" cy="14" r="7" fill="#F5C518"/><circle cx="14" cy="14" r="3" fill="#1C1C1E"/></svg>' },
            { bin: '418786', alt: '4187', name: 'Bank RBK', url: 'https://www.google.com/s2/favicons?domain=bankrbk.kz&sz=64', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#00AEEF"/><text x="14" y="18" text-anchor="middle" fill="#FFF" font-size="10" font-weight="700" font-family="Arial">RBK</text></svg>' },
            { bin: '462739', alt: '4627', name: 'Bereke Bank', url: 'https://www.google.com/s2/favicons?domain=berekebank.kz&sz=64', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#15B53A"/><rect x="5" y="6" width="18" height="7" rx="3" fill="#0088FF"/></svg>' },
            { bin: '489999', alt: '4899', name: 'BNK Commercial Bank', url: 'transfer/BNK.png', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#B91C1C"/><text x="14" y="18" text-anchor="middle" fill="#FFF" font-size="10" font-weight="700" font-family="Arial">BNK</text></svg>' },
            { bin: '415218', alt: '4152', name: 'Eurasian Bank', url: 'https://habrastorage.org/getpro/moikrug/uploads/company/100/007/758/7/logo/medium_83b5009e040969ee7b60362ad7426573.jpeg', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#D91C5C"/><polygon points="14,6 22,12 14,22 6,12" fill="#FFF"/></svg>' },
            { bin: '404244', alt: '4042', name: 'ForteBank', url: 'https://logo-teka.com/wp-content/uploads/2026/08/forte-bank-icon.png', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#9E1B5E"/><text x="14" y="19" text-anchor="middle" fill="#FFF" font-size="15" font-weight="700" font-family="Arial">F</text></svg>' },
            { bin: '400289', alt: '4002', name: 'Freedom Bank', url: 'https://www.google.com/s2/favicons?domain=bankffin.kz&sz=64', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#21A038"/><text x="14" y="19" text-anchor="middle" fill="#FFF" font-size="13" font-weight="700" font-family="Arial">FR</text></svg>' },
            { bin: '400303', alt: '4003', name: 'Halyk Bank', url: 'https://www.google.com/s2/favicons?domain=halykbank.kz&sz=64', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#FFFFFF"/><path d="M14 4L24 14L14 24L4 14Z" fill="#0B7A4B"/><path d="M9 12C12 9 16 17 19 14" stroke="#E5B842" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>' },
            { bin: '404932', alt: '4049', name: 'Home Credit Bank', url: 'https://www.google.com/s2/favicons?domain=homecredit.kz&sz=64', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#E11B22"/><text x="14" y="18" text-anchor="middle" fill="#FFF" font-size="11" font-weight="700" font-family="Arial">HC</text></svg>' },
            { bin: '476214', alt: '4762', name: 'KMF Bank', url: 'https://www.google.com/s2/favicons?domain=kmf.kz&sz=64', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#F59E0B"/><polygon points="14,5 23,14 14,23 5,14" fill="#DC2626"/></svg>' },
            { bin: '434756', alt: '4347', name: 'KZI Bank', url: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS0aI-WQzfrwgj_L_chCT66GQvd0ddk7Y0-1gGtsO9P93TFEjB7hD_vIfI&s=10', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#B91C1C"/><text x="14" y="18" text-anchor="middle" fill="#FFF" font-size="10" font-weight="700" font-family="Arial">KZI</text></svg>' },
            { bin: '402135', name: 'Nurbank', url: 'https://www.google.com/s2/favicons?domain=nurbank.kz&sz=64', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#0066B3"/><text x="14" y="19" text-anchor="middle" fill="#FFF" font-size="15" font-weight="700" font-family="Arial">N</text></svg>' },
            { bin: '427850', alt: '4278', name: 'Otbasy bank', url: 'transfer/otbasy.png', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#0D9488"/><rect x="6" y="10" width="16" height="10" rx="2" fill="#FFF"/></svg>' },
            { bin: '408577', alt: '4085', name: 'Qazpost', url: 'transfer/kazpost.png', svg: '<svg viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#0072CE"/><path d="M5 10L14 16L23 10" stroke="#FFD100" stroke-width="2.4" fill="none"/></svg>' }
        ];

        function renderBankLogoHtml(bank) {
            if (!bank) return '';
            const fallbackSvg = bank.svg.replace('<svg ', '<svg style="display:none;" ');
            return `<img src="${bank.url}" alt="${bank.name}" class="tr-bank-logo-sq" onerror="this.style.display='none';this.nextElementSibling.style.display='block';">${fallbackSvg}`;
        }

        function detectBankByCard(digits) {
            if (digits.length < 6) return null;
            const bin6 = digits.slice(0, 6);
            return BANK_BINS.find((b) => b.bin === bin6 || (b.alt && digits.startsWith(b.alt))) || null;
        }

        let currentDetectedBank = null;
        let selectedPhoneBank = null;
        let phoneBankTimer = null;
        let phoneBankMsgTimer = null;

        function openBankPicker() {
            if (!bankPickerList || !bankPickerSheet || !bankPickerBackdrop) return;
            const banks = BANK_BINS.filter((b) => b.bin !== '440043');
            bankPickerList.innerHTML = banks.map((b) => `
                <button type="button" class="tr-picker-row${selectedPhoneBank && selectedPhoneBank.bin === b.bin ? ' selected' : ''}" data-bank-bin="${b.bin}">
                    <span class="tr-picker-radio"></span>
                    <span class="tr-bank-icon-wrap">${renderBankLogoHtml(b)}</span>
                    <span class="tr-picker-row-name">${b.name}</span>
                </button>
            `).join('');
            bankPickerSheet.style.transition = '';
            bankPickerSheet.style.transform = '';
            bankPickerBackdrop.classList.add('open');
            bankPickerSheet.classList.add('open');
        }

        function closeBankPicker() {
            clearTimeout(phoneBankTimer);
            clearTimeout(phoneBankMsgTimer);
            if (pickerLoader) pickerLoader.classList.remove('open');
            if (pickerLoaderCard) pickerLoaderCard.classList.remove('show-msg');
            if (bankPickerBackdrop) bankPickerBackdrop.classList.remove('open');
            if (bankPickerSheet) {
                bankPickerSheet.style.transition = '';
                bankPickerSheet.style.transform = '';
                bankPickerSheet.classList.remove('open');
            }
        }

        // Свайп вниз для закрытия шторки выбора банка
        if (bankPickerSheet) {
            let pkDrag = false, pkStartY = 0, pkDy = 0;
            bankPickerSheet.addEventListener('touchstart', (e) => {
                if (!bankPickerSheet.classList.contains('open')) return;
                const atTop = !bankPickerList || bankPickerList.scrollTop <= 0;
                if (!atTop && !e.target.closest('.tr-picker-head, .tr-picker-handle-wrap')) return;
                pkDrag = true;
                pkStartY = e.touches[0].clientY;
                pkDy = 0;
                bankPickerSheet.style.transition = 'none';
            }, { passive: true });
            bankPickerSheet.addEventListener('touchmove', (e) => {
                if (!pkDrag) return;
                pkDy = Math.max(0, e.touches[0].clientY - pkStartY);
                if (pkDy > 0) {
                    if (e.cancelable) e.preventDefault();
                    bankPickerSheet.style.transform = `translateY(${pkDy}px)`;
                }
            }, { passive: false });
            bankPickerSheet.addEventListener('touchend', () => {
                if (!pkDrag) return;
                pkDrag = false;
                bankPickerSheet.style.transition = '';
                if (pkDy > 80) {
                    closeBankPicker();
                } else {
                    bankPickerSheet.style.transform = '';
                }
            }, { passive: true });
        }

        function selectOtherPhoneBank(bank) {
            clearTimeout(phoneBankTimer);
            clearTimeout(phoneBankMsgTimer);
            selectedPhoneBank = null;
            if (pickerLoaderCard) pickerLoaderCard.classList.remove('show-msg');
            if (pickerLoader) pickerLoader.classList.add('open');

            phoneBankMsgTimer = setTimeout(() => {
                if (pickerLoaderCard) pickerLoaderCard.classList.add('show-msg');
            }, 3500);

            phoneBankTimer = setTimeout(() => {
                closeBankPicker();
                selectedPhoneBank = bank;
                if (phoneBannerSub) phoneBannerSub.textContent = `Деньги поступят на карту ${bank.name}`;
                if (phoneChangeBankBtn) phoneChangeBankBtn.style.display = 'flex';
                if (phoneBannerBankLogo) {
                    phoneBannerBankLogo.innerHTML = renderBankLogoHtml(bank);
                    phoneBannerBankLogo.style.display = 'flex';
                }
                if (phoneBox) phoneBox.classList.add('has-banner');
                if (phoneBanner) {
                    phoneBanner.classList.add('other-bank');
                    phoneBanner.classList.add('open');
                }
            }, 6500);
        }

        if (bankPickerList) {
            bankPickerList.addEventListener('click', (e) => {
                const row = e.target.closest('.tr-picker-row[data-bank-bin]');
                if (!row) return;
                bankPickerList.querySelectorAll('.tr-picker-row').forEach((r) => r.classList.remove('selected'));
                row.classList.add('selected');
                const bank = BANK_BINS.find((b) => b.bin === row.dataset.bankBin);
                if (bank) {
                    setTimeout(() => selectOtherPhoneBank(bank), 180);
                }
            });
        }
        if (bankPickerClose) bankPickerClose.addEventListener('click', closeBankPicker);
        if (bankPickerBackdrop) bankPickerBackdrop.addEventListener('click', closeBankPicker);
        if (phoneChangeBankBtn) {
            phoneChangeBankBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openBankPicker();
            });
        }

        function updateSubmitButtonText() {
            if (!submitBtn) return;
            const fee = (currentAction === 'other' && currentAmount > 0) ? 200 : 0;
            submitBtn.textContent = `Перевести ${fmtMoney(currentAmount + fee, false)}`;
        }

        function updateCardState(digits, fromSwitch) {
            const isKaspi = currentAction === 'kaspi';
            const isOther = currentAction === 'other';
            const bank = detectBankByCard(digits);
            currentDetectedBank = bank;

            if (isKaspi && digits.length >= 6 && digits.slice(0, 6) !== '440043' && !fromSwitch) {
                if (cardBanner) cardBanner.classList.remove('open');
                if (bankBanner) bankBanner.classList.remove('open');
                if (cardBox) cardBox.classList.remove('has-banner');
                if (otherBankAlert) otherBankAlert.classList.add('open');
                return;
            }

            if (isKaspi) {
                const ok = digits.length === 16 && digits.slice(0, 6) === '440043';
                if (cardBox) cardBox.classList.toggle('has-banner', ok);
                if (cardBanner) cardBanner.classList.toggle('open', ok);
                if (bankBanner) bankBanner.classList.remove('open');
            } else if (isOther) {
                if (cardBanner) cardBanner.classList.remove('open');
                if (digits.length < 16) {
                    if (cardBox) cardBox.classList.remove('has-banner', 'has-error');
                    if (bankBanner) bankBanner.classList.remove('open');
                    if (cardError) cardError.textContent = '';
                    return;
                }
                if (bank) {
                    if (bankIconWrap) bankIconWrap.innerHTML = renderBankLogoHtml(bank);
                    if (bankNameEl) bankNameEl.textContent = bank.name;
                    if (cardBox) {
                        cardBox.classList.remove('has-error');
                        cardBox.classList.add('has-banner');
                    }
                    if (cardError) cardError.textContent = '';
                    if (bankBanner) bankBanner.classList.add('open');
                } else {
                    if (cardBox) {
                        cardBox.classList.remove('has-banner');
                        cardBox.classList.add('has-error');
                    }
                    if (bankBanner) bankBanner.classList.remove('open');
                    if (cardError) cardError.textContent = 'Карты с таким номером не существует';
                }
            }
        }

        function openTransferForm(action, prefill) {
            currentAction = action;
            currentAmount = prefill && prefill.amount ? prefill.amount : 0;
            if (amountInput) amountInput.value = fmtMoney(currentAmount, false);
            if (submitBtn) submitBtn.textContent = `Перевести ${fmtMoney(currentAmount, false)}`;
            if (amountBox) amountBox.classList.remove('has-error', 'is-focused');
            if (amountError) amountError.textContent = '';

            phoneDigits = prefill && prefill.phone ? extractSubscriberDigits(prefill.phone) : '';
            if (phoneInput) phoneInput.value = phoneDigits ? renderPhoneMask(phoneDigits) : '';
            if (cardInput) cardInput.value = prefill && prefill.card ? prefill.card : '';
            if (cardBox) cardBox.classList.remove('has-error', 'has-value', 'is-focused', 'has-banner');
            if (cardError) cardError.textContent = '';
            if (phoneBox) phoneBox.classList.remove('has-error', 'is-focused');
            if (phoneError) phoneError.textContent = '';
            if (cardGoldIcon) cardGoldIcon.classList.remove('visible');
            if (bankBanner) bankBanner.classList.remove('open');
            if (msgInput) msgInput.value = '';
            if (msgCount) msgCount.textContent = '0';

            clearTimeout(phoneBankTimer);
            clearTimeout(phoneBankMsgTimer);
            selectedPhoneBank = null;
            currentDetectedBank = null;
            topupDetectedBank = null;
            if (topupCardInput) topupCardInput.value = '';
            if (topupExpInput) topupExpInput.value = '';
            if (topupCardBox) topupCardBox.classList.remove('has-error', 'has-value', 'is-focused', 'has-banner');
            if (topupExpBox) topupExpBox.classList.remove('has-error', 'has-value', 'is-focused');
            if (topupCardBanner) topupCardBanner.classList.remove('open');
            if (topupCardError) topupCardError.textContent = '';
            if (topupExpError) topupExpError.textContent = '';
            if (phoneBanner) phoneBanner.classList.remove('other-bank');
            if (phoneChangeBankBtn) phoneChangeBankBtn.style.display = 'none';
            if (phoneBannerBankLogo) phoneBannerBankLogo.style.display = 'none';
            if (phoneBannerSub) phoneBannerSub.textContent = 'Деньги поступят на карту Kaspi Gold';
            closeBankPicker();

            syncBannerNames((prefill && prefill.name) ? prefill.name : 'Ерлан М.');
            const showKaspiPhoneBanner = phoneDigits.length === 10 && action === 'kaspi';
            if (phoneBox) {
                phoneBox.classList.toggle('has-value', phoneDigits.length > 0);
                phoneBox.classList.toggle('has-banner', showKaspiPhoneBanner);
            }
            if (phoneBanner) phoneBanner.classList.toggle('open', showKaspiPhoneBanner);
            if (cardBanner) cardBanner.classList.remove('open');

            const isTopup = action === 'topup';
            const isOther = action === 'other';
            const isKaspi = action === 'kaspi';

            if (formTitle) {
                formTitle.textContent = isTopup ? 'Пополнить Kaspi Gold'
                    : isOther ? 'Клиенту другого банка'
                    : action === 'intl' ? 'Международные переводы'
                    : 'Клиенту Kaspi';
            }

            if (cardFloatLbl) cardFloatLbl.textContent = isOther ? 'Номер карты получателя' : 'Kaspi Gold получателя';
            if (sourceCardWrap) sourceCardWrap.style.display = isTopup ? 'none' : '';
            if (topupInputs) topupInputs.style.display = isTopup ? '' : 'none';
            if (topupTargetCard) topupTargetCard.style.display = isTopup ? '' : 'none';
            if (modeSeg) modeSeg.style.display = isTopup ? 'none' : '';
            if (phoneWrap) phoneWrap.style.display = isTopup ? 'none' : '';
            if (cardWrap) cardWrap.style.display = 'none';
            if (modeQrBtn) modeQrBtn.style.display = isKaspi ? '' : 'none';
            if (feeRow) feeRow.style.display = isOther ? '' : 'none';
            if (msgSection) msgSection.style.display = isKaspi ? '' : 'none';
            if (topupNote) topupNote.style.display = isTopup ? '' : 'none';
            if (receiptScreen) receiptScreen.classList.remove('active');

            if (!isTopup) {
                setTransferMode(prefill && prefill.mode === 'card' ? 'card' : 'phone');
            }
            if (prefill && prefill.card && cardInput) {
                const cd = prefill.card.replace(/\D/g, '').slice(0, 16);
                cardInput.value = cd.replace(/(\d{4})(?=\d)/g, '$1 ');
                if (cardBox) cardBox.classList.add('has-value');
                updateCardState(cd, true);
            }
            if (confirmScreen) confirmScreen.classList.remove('active');
            if (successScreen) successScreen.classList.remove('active');
            if (formScreen) formScreen.classList.add('active');
            setParentFullscreen(true);
        }

        function closeAllSubscreens() {
            if (formScreen) formScreen.classList.remove('active');
            if (confirmScreen) confirmScreen.classList.remove('active');
            if (successScreen) successScreen.classList.remove('active');
            if (receiptScreen) receiptScreen.classList.remove('active');
            setParentFullscreen(false);
        }

        if (histSearch) histSearch.addEventListener('input', () => renderHistory(histSearch.value));

        hostApp.querySelectorAll('.tr-type-row').forEach((row) => {
            row.addEventListener('click', () => {
                const act = row.dataset.trAction;
                if (act === 'own') {
                    if (ownAlert) ownAlert.classList.add('open');
                    setDimBottomNav(true);
                } else {
                    openTransferForm(act);
                }
            });
        });

        if (ownCancelBtn) ownCancelBtn.addEventListener('click', () => {
            ownAlert.classList.remove('open');
            setDimBottomNav(false);
        });
        if (ownOpenDepBtn) ownOpenDepBtn.addEventListener('click', () => {
            ownAlert.classList.remove('open');
            setDimBottomNav(false);
        });

        if (freqList) {
            freqList.addEventListener('click', (e) => {
                const btn = e.target.closest('.tr-freq-row');
                if (!btn) return;
                const rec = freqRecipients[Number(btn.dataset.freqIdx)];
                if (rec) openTransferForm('kaspi', rec);
            });
        }

        if (modeSeg) {
            modeSeg.addEventListener('click', (e) => {
                const btn = e.target.closest('.tr-mode-btn');
                if (!btn) return;
                if (btn.dataset.mode === 'qr') {
                    const qrBtn = window.parent && window.parent.document.getElementById('navQR');
                    if (qrBtn) qrBtn.click();
                    return;
                }
                setTransferMode(btn.dataset.mode);
            });
        }

        let phoneDigits = '';

        function extractSubscriberDigits(raw) {
            let d = raw.replace(/\D/g, '');
            if (!d) return '';
            if (d.length >= 11 && (d[0] === '7' || d[0] === '8')) d = d.slice(1);
            return d.slice(0, 10);
        }

        function renderPhoneMask(subDigits) {
            const g1 = subDigits.slice(0, 3).padEnd(3, ' ');
            const g2 = subDigits.slice(3, 6).padEnd(3, ' ');
            const g3 = subDigits.slice(6, 8).padEnd(2, ' ');
            const g4 = subDigits.slice(8, 10).padEnd(2, ' ');
            return `+7 (${g1}) ${g2}-${g3}-${g4}`;
        }

        function phoneCursorForCount(len) {
            if (len <= 3) return 4 + len;
            if (len <= 6) return 6 + len;
            if (len <= 8) return 7 + len;
            return 8 + len;
        }

        function applyPhoneDigits(nextSubDigits, showCursor) {
            phoneDigits = nextSubDigits.slice(0, 10);
            if (!phoneInput) return;
            phoneInput.value = renderPhoneMask(phoneDigits);
            if (showCursor) {
                const pos = phoneCursorForCount(phoneDigits.length);
                try { phoneInput.setSelectionRange(pos, pos); } catch (e) {}
            }
            if (phoneBox) phoneBox.classList.add('has-value');
            if (phoneDigits.length === 10) {
                validatePhone(false);
            } else {
                selectedPhoneBank = null;
                clearTimeout(phoneBankTimer);
                clearTimeout(phoneBankMsgTimer);
                if (phoneBanner) phoneBanner.classList.remove('open', 'other-bank');
                if (phoneBox) phoneBox.classList.remove('has-banner');
                if (phoneDigits.length === 0 && phoneBox) {
                    phoneBox.classList.remove('has-error');
                    if (phoneError) phoneError.textContent = '';
                }
            }
        }

        function validatePhone(showErr) {
            if (!phoneInput) return true;
            const valid = phoneDigits.length === 10;
            if (valid) {
                if (phoneBox) phoneBox.classList.remove('has-error');
                if (phoneError) phoneError.textContent = '';
                if (currentAction === 'other') {
                    if (selectedPhoneBank) {
                        if (phoneBox) phoneBox.classList.add('has-banner');
                        if (phoneBanner) {
                            phoneBanner.classList.add('other-bank');
                            phoneBanner.classList.add('open');
                        }
                    } else if (!pickerLoader?.classList.contains('open')) {
                        openBankPicker();
                    }
                } else {
                    if (phoneBox) phoneBox.classList.add('has-banner');
                    if (phoneBannerSub) phoneBannerSub.textContent = 'Деньги поступят на карту Kaspi Gold';
                    if (phoneChangeBankBtn) phoneChangeBankBtn.style.display = 'none';
                    if (phoneBannerBankLogo) phoneBannerBankLogo.style.display = 'none';
                    if (phoneBanner) {
                        phoneBanner.classList.remove('other-bank');
                        phoneBanner.classList.add('open');
                    }
                }
            } else {
                clearTimeout(phoneBankTimer);
                clearTimeout(phoneBankMsgTimer);
                selectedPhoneBank = null;
                if (phoneBanner) phoneBanner.classList.remove('open', 'other-bank');
                if (phoneBox) phoneBox.classList.remove('has-banner');
                if (showErr) {
                    if (phoneBox) phoneBox.classList.add('has-error');
                    if (phoneError) phoneError.textContent = 'Проверьте правильность ввода данных';
                }
            }
            return valid;
        }

        if (phoneInput) {
            phoneInput.addEventListener('focus', () => {
                if (phoneBox) phoneBox.classList.add('is-focused');
                if (phoneDigits.length === 0) {
                    phoneInput.value = renderPhoneMask('');
                    if (phoneBox) phoneBox.classList.add('has-value');
                }
                setTimeout(() => {
                    const pos = phoneCursorForCount(phoneDigits.length);
                    try { phoneInput.setSelectionRange(pos, pos); } catch (e) {}
                }, 0);
            });
            phoneInput.addEventListener('keydown', (e) => {
                if (/^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
                    e.preventDefault();
                    if (phoneDigits.length < 10) {
                        applyPhoneDigits(phoneDigits + e.key, true);
                    }
                    return;
                }
                if (e.key === 'Backspace') {
                    e.preventDefault();
                    if (phoneDigits.length > 0) {
                        applyPhoneDigits(phoneDigits.slice(0, -1), true);
                    } else {
                        const pos = phoneCursorForCount(0);
                        try { phoneInput.setSelectionRange(pos, pos); } catch (err) {}
                    }
                }
            });
            phoneInput.addEventListener('input', (e) => {
                if (e.inputType === 'deleteContentBackward') {
                    applyPhoneDigits(phoneDigits.slice(0, -1), true);
                    return;
                }
                if (e.data && /^\d+$/.test(e.data) && phoneDigits.length < 10) {
                    const added = (phoneDigits.length === 0 && (e.data[0] === '7' || e.data[0] === '8') && e.data.length > 1)
                        ? e.data.slice(1)
                        : e.data;
                    applyPhoneDigits(phoneDigits + added, true);
                    return;
                }
                applyPhoneDigits(extractSubscriberDigits(phoneInput.value), true);
            });
            phoneInput.addEventListener('blur', () => {
                if (phoneBox) phoneBox.classList.remove('is-focused');
                if (phoneDigits.length === 0) {
                    phoneInput.value = '';
                    if (phoneBox) phoneBox.classList.remove('has-value', 'has-error');
                    if (phoneError) phoneError.textContent = '';
                    return;
                }
                if (phoneBox) phoneBox.classList.add('has-value');
                if (phoneDigits.length < 10) {
                    validatePhone(true);
                }
            });
        }

        if (cardInput) {
            cardInput.addEventListener('focus', () => {
                if (cardBox) cardBox.classList.add('is-focused');
                if (cardGoldIcon && currentAction === 'kaspi') cardGoldIcon.classList.add('visible');
            });
            cardInput.addEventListener('blur', () => {
                if (cardBox) cardBox.classList.remove('is-focused');
                const digits = cardInput.value.replace(/\D/g, '');
                if (cardBox) cardBox.classList.toggle('has-value', digits.length > 0);
                if (digits.length === 0 && cardGoldIcon) {
                    cardGoldIcon.classList.remove('visible');
                }
            });
            cardInput.addEventListener('input', () => {
                if (cardGoldIcon && currentAction === 'kaspi') cardGoldIcon.classList.add('visible');
                const digits = cardInput.value.replace(/\D/g, '').slice(0, 16);
                cardInput.value = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
                if (cardBox) cardBox.classList.toggle('has-value', digits.length > 0);
                if (cardBox) cardBox.classList.remove('has-error');
                if (cardError) cardError.textContent = '';
                updateCardState(digits, false);
            });
        }

        if (otherCancelBtn) {
            otherCancelBtn.addEventListener('click', () => {
                if (otherBankAlert) otherBankAlert.classList.remove('open');
            });
        }
        if (otherGoBtn) {
            otherGoBtn.addEventListener('click', () => {
                if (otherBankAlert) otherBankAlert.classList.remove('open');
                const rawCard = cardInput ? cardInput.value : '';
                setTimeout(() => {
                    if (formScreen) {
                        formScreen.classList.remove('active', 'closing-right');
                        void formScreen.offsetWidth;
                    }
                    openTransferForm('other', { mode: 'card', card: rawCard });
                }, 500);
            });
        }

        if (amountInput) {
            amountInput.addEventListener('focus', () => {
                if (amountBox) amountBox.classList.add('is-focused');
                const digits = amountInput.value.replace(/\D/g, '');
                amountInput.value = digits === '0' ? '' : digits;
            });
            amountInput.addEventListener('input', () => {
                const digits = amountInput.value.replace(/\D/g, '').slice(0, 8);
                currentAmount = digits ? parseInt(digits, 10) : 0;
                amountInput.value = digits;
                updateSubmitButtonText();
                if (currentAmount >= 100) {
                    if (amountBox) amountBox.classList.remove('has-error');
                    if (amountError) amountError.textContent = '';
                }
            });
            amountInput.addEventListener('blur', () => {
                if (amountBox) amountBox.classList.remove('is-focused');
                amountInput.value = fmtMoney(currentAmount, false);
            });
        }

        if (msgInput && msgCount) {
            msgInput.addEventListener('input', () => {
                msgCount.textContent = String(msgInput.value.length);
            });
        }

        hostApp.querySelectorAll('.tr-chip-btn').forEach((chip) => {
            chip.addEventListener('click', () => {
                if (!msgInput) return;
                msgInput.value = chip.textContent.trim();
                if (msgCount) msgCount.textContent = String(msgInput.value.length);
            });
        });

        function slideSubscreenOutRight(screenEl, onDone) {
            if (!screenEl || !screenEl.classList.contains('active') || screenEl.classList.contains('closing-right')) {
                if (onDone) onDone();
                return;
            }
            screenEl.classList.add('closing-right');
            setTimeout(() => {
                screenEl.classList.remove('active', 'closing-right');
                if (onDone) onDone();
            }, 280);
        }

        document.getElementById('trFormBackBtn')?.addEventListener('click', () => {
            slideSubscreenOutRight(formScreen, closeAllSubscreens);
        });
        document.getElementById('trConfirmBackBtn')?.addEventListener('click', () => {
            slideSubscreenOutRight(confirmScreen, () => {
                const cpay = document.getElementById('trConfirmPayBtn');
                if (cpay) cpay.classList.remove('is-loading');
            });
        });

        function updateTopupCardState(digits) {
            if (topupCardBox) topupCardBox.classList.remove('has-error');
            if (digits.length === 16) {
                const bank = detectBankByCard(digits);
                topupDetectedBank = bank;
                if (!bank || digits.startsWith('5555')) {
                    topupDetectedBank = null;
                    if (topupCardBox) topupCardBox.classList.remove('has-banner');
                    if (topupCardBanner) topupCardBanner.classList.remove('open');
                    if (topupCardBox) topupCardBox.classList.add('has-error');
                    if (topupCardError) topupCardError.textContent = 'Такой карты не существует';
                    return;
                }
                if (topupBankLogo) topupBankLogo.innerHTML = renderBankLogoHtml(bank);
                if (topupBankName) topupBankName.textContent = bank.name;
                if (topupCardBox) topupCardBox.classList.add('has-banner');
                if (topupCardBanner) topupCardBanner.classList.add('open');
            } else {
                topupDetectedBank = null;
                if (topupCardBox) topupCardBox.classList.remove('has-banner');
                if (topupCardBanner) topupCardBanner.classList.remove('open');
            }
        }

        topupCardInput?.addEventListener('focus', () => {
            if (topupCardBox) topupCardBox.classList.add('is-focused');
        });
        topupCardInput?.addEventListener('blur', () => {
            if (topupCardBox) topupCardBox.classList.remove('is-focused');
        });
        topupCardInput?.addEventListener('input', () => {
            const digits = topupCardInput.value.replace(/\D/g, '').slice(0, 16);
            topupCardInput.value = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
            if (topupCardBox) topupCardBox.classList.toggle('has-value', digits.length > 0);
            updateTopupCardState(digits);
        });

        topupExpInput?.addEventListener('focus', () => {
            if (topupExpBox) topupExpBox.classList.add('is-focused');
        });
        topupExpInput?.addEventListener('blur', () => {
            if (topupExpBox) topupExpBox.classList.remove('is-focused');
        });
        topupExpInput?.addEventListener('input', () => {
            const digits = topupExpInput.value.replace(/\D/g, '').slice(0, 4);
            topupExpInput.value = digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits;
            if (topupExpBox) {
                topupExpBox.classList.toggle('has-value', digits.length > 0);
                topupExpBox.classList.remove('has-error');
            }
        });

        submitBtn?.addEventListener('click', () => {
            if (currentAction === 'topup') {
                const tDigits = topupCardInput ? topupCardInput.value.replace(/\D/g, '') : '';
                if (tDigits.length < 16 || !topupDetectedBank) {
                    if (topupCardBox) topupCardBox.classList.add('has-error');
                    if (topupCardError) topupCardError.textContent = (tDigits.length === 16 && !topupDetectedBank) ? 'Такой карты не существует' : 'Проверьте правильность ввода данных';
                    return;
                }
                const expDigits = topupExpInput ? topupExpInput.value.replace(/\D/g, '') : '';
                const mm = parseInt(expDigits.slice(0, 2), 10);
                if (expDigits.length < 4 || !mm || mm < 1 || mm > 12) {
                    if (topupExpBox) topupExpBox.classList.add('has-error');
                    if (topupExpError) topupExpError.textContent = 'Проверьте правильность ввода данных';
                    return;
                }
            }
            if (currentAction !== 'topup' && currentMode === 'phone') {
                if (!validatePhone(true)) return;
                if (currentAction === 'other' && !selectedPhoneBank) {
                    openBankPicker();
                    return;
                }
            }
            if (currentAction !== 'topup' && currentMode === 'card') {
                const cDigits = cardInput ? cardInput.value.replace(/\D/g, '') : '';
                if (cDigits.length < 16 || cDigits.startsWith('5555')) {
                    if (cardBox) cardBox.classList.add('has-error');
                    if (cardError) cardError.textContent = cDigits.startsWith('5555') ? 'Такой карты не существует' : 'Проверьте правильность ввода данных';
                    return;
                }
            }
            if (currentAmount === 0) {
                if (amountBox) amountBox.classList.add('has-error');
                if (amountError) amountError.textContent = 'Укажите сумму перевода';
                return;
            }
            if (currentAmount < 100) {
                if (amountBox) amountBox.classList.add('has-error');
                if (amountError) amountError.textContent = 'Минимальная сумма перевода 100 ₸';
                return;
            }
            const amt = currentAmount;
            const fee = currentAction === 'other' ? 200 : 0;
            const total = amt + fee;
            const isTopup = currentAction === 'topup';
            const isOtherCard = currentAction === 'other' && currentMode === 'card';
            const isOtherPhone = currentAction === 'other' && currentMode === 'phone';
            const cardDigits = isTopup
                ? (topupCardInput ? topupCardInput.value.replace(/\D/g, '') : '')
                : (cardInput ? cardInput.value.replace(/\D/g, '') : '');
            const cardBrand = cardDigits.startsWith('4') ? 'Visa ' : (cardDigits.startsWith('5') || cardDigits.startsWith('2')) ? 'Mastercard ' : '';
            const recipName = isOtherCard
                ? ((currentDetectedBank && currentDetectedBank.name) || 'Карта другого банка')
                : (isTopup ? 'Kaspi Gold' : customRecipName);
            const recipSub = isTopup
                ? `${cardBrand}*${cardDigits.slice(-4)}`
                : (currentMode === 'card' && cardInput && cardInput.value.trim())
                    ? (isOtherCard ? `${cardBrand}${cardInput.value.trim()}` : cardInput.value.trim())
                    : (isOtherPhone && selectedPhoneBank)
                        ? `${(phoneInput && phoneInput.value.trim()) || '+7 (777) 481-81-30'} • ${selectedPhoneBank.name}`
                        : (phoneInput && phoneInput.value.trim()) || '+7 (777) 481-81-30';
            const activeBank = isTopup ? topupDetectedBank : (isOtherCard ? currentDetectedBank : (isOtherPhone ? selectedPhoneBank : null));

            lastTransfer = { amt, fee, total, recipName, recipSub, bank: activeBank, isOther: (isOtherCard || isOtherPhone), isTopup };

            const ct = document.getElementById('trConfirmTitle');
            const cfIconWrap = document.getElementById('trConfirmFromIconWrap');
            const cfName = document.getElementById('trConfirmFromName');
            const cfSub = document.getElementById('trConfirmFromSub');
            const cfBal = document.getElementById('trConfirmBalance');
            const crn = document.getElementById('trConfirmRecipName');
            const crs = document.getElementById('trConfirmRecipSub');
            const crBal = document.getElementById('trConfirmRecipBalance');
            const crIconWrap = document.getElementById('trConfirmRecipIconWrap');
            const confirmWarn = document.getElementById('trConfirmWarn');
            const confirmWarnText = document.getElementById('trConfirmWarnText');
            const ca = document.getElementById('trConfirmAmount');
            const cf = document.getElementById('trConfirmFee');
            const ctot = document.getElementById('trConfirmTotal');
            const cpay = document.getElementById('trConfirmPayBtn');

            if (ct && formTitle) ct.textContent = formTitle.textContent;
            if (isTopup && activeBank) {
                if (cfIconWrap) cfIconWrap.innerHTML = renderBankLogoHtml(activeBank);
                if (cfName) cfName.textContent = activeBank.name;
                if (cfSub) {
                    cfSub.textContent = recipSub;
                    cfSub.style.display = 'block';
                }
                if (cfBal) cfBal.style.display = 'none';
                if (crIconWrap) crIconWrap.innerHTML = '<img src="bank/KGold.png" alt="Kaspi Gold" class="tr-kgold-img">';
                if (crn) crn.textContent = 'Kaspi Gold';
                if (crs) crs.style.display = 'none';
                if (crBal) {
                    crBal.textContent = fmtMoney(balance, true);
                    crBal.style.display = 'block';
                }
            } else {
                if (cfIconWrap) cfIconWrap.innerHTML = '<img src="bank/KGold.png" alt="Kaspi Gold" class="tr-kgold-img">';
                if (cfName) cfName.textContent = 'Kaspi Gold';
                if (cfSub) cfSub.style.display = 'none';
                if (cfBal) cfBal.style.display = '';
                if (crIconWrap) {
                    crIconWrap.innerHTML = activeBank
                        ? renderBankLogoHtml(activeBank)
                        : '<img src="bank/KGold.png" alt="Получатель" class="tr-kgold-img">';
                }
                if (crn) crn.textContent = recipName;
                if (crs) {
                    crs.textContent = recipSub;
                    crs.style.display = '';
                }
                if (crBal) crBal.style.display = 'none';
            }
            if (confirmWarn) confirmWarn.style.display = (isOtherCard || isOtherPhone) ? 'flex' : 'none';
            if (confirmWarnText) {
                confirmWarnText.textContent = isOtherCard
                    ? 'Убедитесь, что номер карты верный'
                    : 'Убедитесь, что имя и номер верные';
            }
            if (ca) ca.textContent = fmtMoney(amt, false);
            if (cf) cf.textContent = fmtMoney(fee, false);
            if (ctot) ctot.textContent = fmtMoney(total, false);
            if (cpay) {
                cpay.classList.remove('is-loading');
                cpay.textContent = (isOtherCard || isOtherPhone)
                    ? `Подтвердить и списать ${fmtMoney(total, false)}`
                    : `Подтвердить и перевести ${fmtMoney(total, false)}`;
            }

            if (confirmScreen) confirmScreen.classList.add('active');
        });

        document.getElementById('trConfirmPayBtn')?.addEventListener('click', function () {
            if (!lastTransfer) return;
            if (lastTransfer.isTopup) {
                this.classList.add('is-loading');
                this.innerHTML = '<span class="tr-btn-spinner" aria-label="Загрузка"></span>';
                return;
            }
            if (currentAction === 'topup') {
                balance += lastTransfer.amt;
            } else {
                balance = Math.max(0, balance - lastTransfer.total);
            }
            const now = new Date();
            const pad2 = (n) => String(n).padStart(2, '0');
            const dateTimeStr = `${pad2(now.getDate())}.${pad2(now.getMonth() + 1)}.${now.getFullYear()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
            const recNum = Array.from({ length: 18 }, () => Math.floor(Math.random() * 10)).join('');
            lastTransfer.dateTime = dateTimeStr;
            lastTransfer.receiptNum = recNum;

            historyItems.unshift({
                date: 'Сегодня',
                to: lastTransfer.recipName,
                phone: lastTransfer.recipSub,
                sub: formTitle ? formTitle.textContent : 'Клиенту Kaspi',
                amount: lastTransfer.amt,
                fee: lastTransfer.fee,
                dateTime: dateTimeStr,
                receiptNum: recNum
            });
            saveTransfersState();
            updateBalancesUI();
            renderHistory(histSearch ? histSearch.value : '');

            const sa = document.getElementById('trSuccessAmount');
            const srn = document.getElementById('trSuccessRecipName');
            const favSw = document.getElementById('trFavSwitch');
            const sIcon = document.getElementById('trSuccessIcon');
            const sTitle = document.getElementById('trSuccessTitle');
            const sReceiptBtn = document.getElementById('trShowReceiptBtn');
            const sReceiptDiv = document.getElementById('trSuccessReceiptDivider');
            const sRecoSec = document.getElementById('trRecoSec');
            const isOtherSuccess = Boolean(lastTransfer.isOther);
            if (sIcon) {
                sIcon.src = isOtherSuccess ? 'transfer/icon_5_info.png' : 'transfer/04_check.png';
                sIcon.alt = isOtherSuccess ? 'Принято' : 'Успешно';
            }
            if (sTitle) sTitle.textContent = isOtherSuccess ? 'Ваш перевод принят' : 'Ваш перевод совершен';
            if (sReceiptBtn) sReceiptBtn.style.display = isOtherSuccess ? 'none' : '';
            if (sReceiptDiv) sReceiptDiv.style.display = isOtherSuccess ? 'none' : '';
            if (sRecoSec) sRecoSec.style.display = isOtherSuccess ? 'none' : '';
            if (sa) sa.textContent = fmtMoney(lastTransfer.amt, false);
            if (srn) srn.textContent = lastTransfer.recipName;
            if (favSw) {
                favSw.classList.remove('active');
                favSw.setAttribute('aria-checked', 'false');
            }
            if (confirmScreen) confirmScreen.classList.remove('active');
            if (successScreen) successScreen.classList.add('active');
        });

        document.getElementById('trFavSwitch')?.addEventListener('click', function () {
            const next = !this.classList.contains('active');
            this.classList.toggle('active', next);
            this.setAttribute('aria-checked', String(next));
            if (next && lastTransfer && !freqRecipients.some((r) => r.name === lastTransfer.recipName)) {
                freqRecipients.unshift({ name: lastTransfer.recipName, phone: lastTransfer.recipSub });
                saveTransfersState();
                renderFrequent();
            }
        });

        let currentReceiptData = null;

        function openReceiptModal(item) {
            if (!receiptScreen || !item) return;
            const senderName = (function () {
                try { return localStorage.getItem('kaspi_profile_name') || 'Арман К.'; } catch (e) { return 'Арман К.'; }
            })();
            currentReceiptData = {
                amount: item.amount || 100,
                fee: item.fee || 0,
                recipName: item.to || item.recipName || 'Ерлан М.',
                recipPhone: item.phone || item.recipSub || '+7 (777) 481-81-30',
                type: 'Перевод',
                receiptNum: item.receiptNum || '916425767147064833',
                dateTime: item.dateTime || '04.12.2026 01:28',
                sender: senderName
            };

            const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
            setTxt('trRecAmount', fmtMoney(currentReceiptData.amount, false));
            setTxt('trRecName', currentReceiptData.recipName);
            setTxt('trRecPhone', currentReceiptData.recipPhone);
            setTxt('trRecType', currentReceiptData.type);
            setTxt('trRecNum', currentReceiptData.receiptNum);
            setTxt('trRecDate', currentReceiptData.dateTime);
            setTxt('trRecFee', fmtMoney(currentReceiptData.fee, false));
            setTxt('trRecSender', currentReceiptData.sender);

            const recAvatar = document.getElementById('trRecAvatar');
            if (recAvatar) {
                recAvatar.innerHTML = item.bank
                    ? renderBankLogoHtml(item.bank)
                    : '<svg viewBox="0 0 36 36" width="36" height="36" fill="none"><circle cx="18" cy="18" r="18" fill="#E5E5EA"/><circle cx="18" cy="14" r="5" fill="#8E8E93"/><path d="M9 29C10.5 24.5 14 22.5 18 22.5C22 22.5 25.5 24.5 27 29" fill="#8E8E93"/></svg>';
            }

            const recFavBtn = document.getElementById('trRecFavBtn');
            if (recFavBtn) {
                const isFav = freqRecipients.some((r) => r.name === currentReceiptData.recipName);
                recFavBtn.classList.toggle('active', isFav);
            }

            receiptScreen.classList.add('active');
            setParentFullscreen(true);
        }

        function buildReceiptPdfBlob(data) {
            const bgImg = document.getElementById('trReceiptBgImg');
            const w = (bgImg && bgImg.naturalWidth) ? bgImg.naturalWidth * 2 : 924;
            const h = (bgImg && bgImg.naturalHeight) ? bgImg.naturalHeight * 2 : 1742;
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');

            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, w, h);
            if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
                ctx.drawImage(bgImg, 0, 0, w, h);
            }

            // Amount inside green banner
            ctx.fillStyle = '#2A7B22';
            ctx.font = `bold ${Math.round(w * 0.075)}px Roboto, Arial, sans-serif`;
            ctx.textAlign = 'left';
            ctx.fillText(fmtMoney(data.amount, false), w * 0.065, h * 0.302);

            // Recipient avatar + name + phone
            ctx.fillStyle = '#E5E5EA';
            ctx.beginPath();
            ctx.arc(w * 0.115, h * 0.422, w * 0.052, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#1C1C1E';
            ctx.font = `500 ${Math.round(w * 0.043)}px Roboto, Arial, sans-serif`;
            ctx.fillText(data.recipName, w * 0.20, h * 0.415);
            ctx.fillStyle = '#6E6E73';
            ctx.font = `400 ${Math.round(w * 0.039)}px Roboto, Arial, sans-serif`;
            ctx.fillText(data.recipPhone, w * 0.20, h * 0.443);

            // Values right-aligned over receipt_template.png rows
            ctx.fillStyle = '#1C1C1E';
            ctx.font = `400 ${Math.round(w * 0.04)}px Roboto, Arial, sans-serif`;
            ctx.textAlign = 'right';
            ctx.fillText(data.type, w * 0.935, h * 0.555);
            ctx.fillText(String(data.receiptNum), w * 0.935, h * 0.613);
            ctx.fillText(data.dateTime, w * 0.935, h * 0.699);
            ctx.fillText(fmtMoney(data.fee, false), w * 0.935, h * 0.786);
            ctx.fillText(data.sender, w * 0.935, h * 0.846);
            ctx.fillText('Kaspi Gold', w * 0.935, h * 0.904);
            ctx.textAlign = 'left';

            const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
            const b64 = dataUrl.split(',')[1];
            const binStr = atob(b64);
            const imgBytes = new Uint8Array(binStr.length);
            for (let i = 0; i < binStr.length; i++) imgBytes[i] = binStr.charCodeAt(i);

            const pdfW = 420;
            const pdfH = Math.round((h / w) * pdfW);
            const enc = new TextEncoder();
            const chunks = [];
            const offsets = [];
            let pos = 0;
            function pushStr(s) {
                const b = enc.encode(s);
                chunks.push(b);
                pos += b.length;
            }
            function pushBytes(b) {
                chunks.push(b);
                pos += b.length;
            }

            pushStr('%PDF-1.4\n');
            offsets.push(pos);
            pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
            offsets.push(pos);
            pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
            offsets.push(pos);
            pushStr(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pdfW} ${pdfH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);
            offsets.push(pos);
            pushStr(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`);
            pushBytes(imgBytes);
            pushStr('\nendstream\nendobj\n');
            const streamCmd = `q\n${pdfW} 0 0 ${pdfH} 0 0 cm\n/Im0 Do\nQ\n`;
            offsets.push(pos);
            pushStr(`5 0 obj\n<< /Length ${streamCmd.length} >>\nstream\n${streamCmd}endstream\nendobj\n`);

            const xrefPos = pos;
            pushStr(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`);
            offsets.forEach((off) => {
                pushStr(String(off).padStart(10, '0') + ' 00000 n \n');
            });
            pushStr(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);
            return new Blob(chunks, { type: 'application/pdf' });
        }

        document.getElementById('trShowReceiptBtn')?.addEventListener('click', () => {
            if (lastTransfer) {
                openReceiptModal({
                    amount: lastTransfer.amt,
                    fee: lastTransfer.fee,
                    to: lastTransfer.recipName,
                    phone: lastTransfer.recipSub,
                    bank: lastTransfer.bank || null,
                    receiptNum: lastTransfer.receiptNum,
                    dateTime: lastTransfer.dateTime
                });
            }
        });

        if (histGroups) {
            histGroups.addEventListener('click', (e) => {
                const row = e.target.closest('.tr-hist-row[data-hist-idx]');
                if (!row) return;
                const item = historyItems[Number(row.dataset.histIdx)];
                if (item) openReceiptModal(item);
            });
        }

        document.getElementById('trReceiptCloseBtn')?.addEventListener('click', () => {
            if (!receiptScreen || receiptScreen.classList.contains('closing')) return;
            receiptScreen.classList.add('closing');
            setTimeout(() => {
                receiptScreen.classList.remove('active', 'closing');
                closeAllSubscreens();
            }, 280);
        });

        document.getElementById('trRecShareBtn')?.addEventListener('click', async () => {
            if (!currentReceiptData) return;
            const blob = buildReceiptPdfBlob(currentReceiptData);
            const fileName = `kaspi_receipt_${currentReceiptData.receiptNum}.pdf`;
            const pdfFile = new File([blob], fileName, { type: 'application/pdf' });
            if (navigator.canShare && navigator.canShare({ files: [pdfFile] }) && navigator.share) {
                try {
                    await navigator.share({ files: [pdfFile], title: 'Квитанция Kaspi.kz' });
                    return;
                } catch (err) {
                    if (err && err.name === 'AbortError') return;
                }
            }
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
        });

        document.getElementById('trRecRepeatBtn')?.addEventListener('click', () => {
            if (!currentReceiptData) return;
            openTransferForm('kaspi', {
                name: currentReceiptData.recipName,
                phone: currentReceiptData.recipPhone,
                amount: currentReceiptData.amount
            });
        });

        document.getElementById('trRecFavBtn')?.addEventListener('click', function () {
            if (!currentReceiptData) return;
            const exists = freqRecipients.some((r) => r.name === currentReceiptData.recipName);
            if (!exists) {
                freqRecipients.unshift({ name: currentReceiptData.recipName, phone: currentReceiptData.recipPhone });
                this.classList.add('active');
            } else {
                freqRecipients = freqRecipients.filter((r) => r.name !== currentReceiptData.recipName);
                this.classList.remove('active');
            }
            saveTransfersState();
            renderFrequent();
        });

        document.getElementById('trBackToTransfersBtn')?.addEventListener('click', () => {
            closeAllSubscreens();
            switchTrTab('my');
        });

        function renderSuccessReco() {
            if (!recoGrid) return;
            const items = [
                { id: 'tr-r1', title: 'Ноутбук Apple MacBook Pro 14 Space Grey', price: '899 990 ₸', bonusPrice: '872 990 ₸', monthly: '75 000 ₸', months: 'х12', rating: '5.0', reviews: 642, img: 'https://cdn.dummyjson.com/product-images/laptops/apple-macbook-pro-14-inch-space-grey/thumbnail.webp' },
                { id: 'tr-r2', title: 'Планшет iPad Mini 2021 Starlight', price: '269 990 ₸', bonusPrice: '261 890 ₸', monthly: '22 500 ₸', months: 'х12', rating: '4.9', reviews: 420, img: 'https://cdn.dummyjson.com/product-images/tablets/ipad-mini-2021-starlight/thumbnail.webp' },
                { id: 'tr-r3', title: 'Планшет Samsung Galaxy Tab S8 Plus', price: '389 990 ₸', bonusPrice: '378 290 ₸', monthly: '32 500 ₸', months: 'х12', rating: '4.9', reviews: 184, img: 'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-s8-plus-grey/thumbnail.webp' },
                { id: 'tr-r4', title: 'Смартфон Oppo A57 64Gb', price: '79 990 ₸', bonusPrice: '77 590 ₸', monthly: '6 666 ₸', months: 'х12', rating: '4.8', reviews: 152, img: 'https://cdn.dummyjson.com/product-images/smartphones/oppo-a57/thumbnail.webp' },
                { id: 'tr-r5', title: 'Микроволновая печь Microwave Oven', price: '44 990 ₸', bonusPrice: '43 640 ₸', monthly: '3 750 ₸', months: 'х12', rating: '4.9', reviews: 318, img: 'https://cdn.dummyjson.com/product-images/kitchen-accessories/microwave-oven/thumbnail.webp' },
                { id: 'tr-r6', title: 'Блендер стационарный Boxed Blender', price: '24 990 ₸', bonusPrice: '24 240 ₸', monthly: '2 083 ₸', months: 'х12', rating: '4.8', reviews: 215, img: 'https://cdn.dummyjson.com/product-images/kitchen-accessories/boxed-blender/thumbnail.webp' }
            ];
            recoGrid.innerHTML = items.map((p) => `
                <div class="feed-card">
                    <div class="feed-img-box">
                        <img src="${p.img}" alt="${p.title}" class="feed-product-img" draggable="false">
                        <button type="button" class="feed-heart-btn" aria-label="В избранное">
                            <svg width="18" height="16" viewBox="0 0 20 18" fill="none">
                                <path d="M10 16.5C10 16.5 2 11.2 2 5.8C2 3.3 4 1.5 6.3 1.5C7.8 1.5 9.2 2.3 10 3.5C10.8 2.3 12.2 1.5 13.7 1.5C16 1.5 18 3.3 18 5.8C18 11.2 10 16.5 10 16.5Z" stroke="#1C1C1E" stroke-width="1.6" stroke-linejoin="round"/>
                            </svg>
                        </button>
                        <div class="feed-badges"><img src="SVG/bonus 0012.png" alt="3% Б 0-0-12" class="feed-badge-img" draggable="false"></div>
                    </div>
                    <div class="feed-price">${p.price}</div>
                    <div class="feed-bonus-line">${p.bonusPrice} <span>с учетом Бонусов</span></div>
                    <div class="feed-title">${p.title}</div>
                    <div class="feed-rating">
                        <span>${p.rating}</span>
                        <span class="feed-star">★</span>
                        <span class="feed-reviews">(${p.reviews})</span>
                    </div>
                    <div class="feed-monthly">
                        <span class="feed-monthly-pill">${p.monthly}</span>
                        <span>${p.months}</span>
                    </div>
                </div>
            `).join('');
            recoGrid.addEventListener('click', (e) => {
                const hb = e.target.closest('.feed-heart-btn');
                if (hb) hb.classList.toggle('liked');
            });
        }

        updateBalancesUI();
        renderFrequent();
        renderHistory('');
        renderSuccessReco();
    }

    const isSlideRightPage = hostApp.classList.contains('bank-app')
        || hostApp.classList.contains('gos-app')
        || hostApp.classList.contains('id-app')
        || hostApp.classList.contains('gos-history-app')
        || hostApp.classList.contains('docs-app')
        || hostApp.classList.contains('settings-app')
        || hostApp.classList.contains('transfer-app')
        || hostApp.classList.contains('chat-app');

    function closeSlideRight(fallbackHref) {
        if (hostApp.classList.contains('closing-right')) return;
        hostApp.style.transition = '';
        hostApp.style.transform = '';
        hostApp.style.animation = '';
        hostApp.classList.add('closing-right');
        setTimeout(() => {
            if (window.self !== window.top) {
                window.parent.postMessage({ type: 'kaspi-close-overlay' }, '*');
            } else {
                window.location.href = fallbackHref || 'index.html';
            }
        }, 280);
    }

    if (isSlideRightPage) {
        document.addEventListener('click', (e) => {
            const backBtn = e.target.closest('.gos-back-btn, .id-splash-close, .bottom-nav a[href="index.html"]');
            if (!backBtn) return;
            e.preventDefault();
            closeSlideRight(backBtn.getAttribute('href'));
        });

        // Свайп пальцем от левого края экрана для возврата назад
        let edgeTracking = false;
        let edgeSwiping = false;
        let edgeStartX = 0;
        let edgeStartY = 0;
        let edgeStartTime = 0;

        hostApp.addEventListener('touchstart', (e) => {
            if (e.touches.length !== 1 || hostApp.classList.contains('closing-right')) return;
            const t = e.touches[0];
            if (t.clientX > 32) return;
            edgeTracking = true;
            edgeSwiping = false;
            edgeStartX = t.clientX;
            edgeStartY = t.clientY;
            edgeStartTime = performance.now();
        }, { passive: true });

        hostApp.addEventListener('touchmove', (e) => {
            if (!edgeTracking) return;
            const t = e.touches[0];
            const dx = t.clientX - edgeStartX;
            const dy = Math.abs(t.clientY - edgeStartY);
            if (!edgeSwiping) {
                if (dx > 8 && dx > dy * 1.2) {
                    edgeSwiping = true;
                    hostApp.style.animation = 'none';
                    hostApp.style.transition = 'none';
                } else if (dy > 12) {
                    edgeTracking = false;
                    return;
                }
            }
            if (edgeSwiping) {
                if (e.cancelable) e.preventDefault();
                const tx = Math.max(0, dx);
                hostApp.style.transform = `translateX(${tx}px)`;
            }
        }, { passive: false });

        function finishEdgeSwipe(e) {
            if (!edgeTracking) return;
            edgeTracking = false;
            if (!edgeSwiping) return;
            edgeSwiping = false;

            const t = e.changedTouches[0];
            const dx = Math.max(0, t.clientX - edgeStartX);
            const dt = Math.max(1, performance.now() - edgeStartTime);
            const velocity = dx / dt;
            const width = hostApp.offsetWidth || window.innerWidth;

            if (dx > width * 0.3 || velocity > 0.45) {
                hostApp.style.transition = 'transform 0.24s cubic-bezier(0.25, 0.8, 0.25, 1)';
                hostApp.style.transform = 'translateX(100%)';
                hostApp.classList.add('closing-right');
                const backLink = hostApp.querySelector('.gos-back-btn');
                const fallbackHref = backLink ? backLink.getAttribute('href') : 'index.html';
                setTimeout(() => {
                    if (window.self !== window.top) {
                        window.parent.postMessage({ type: 'kaspi-close-overlay' }, '*');
                    } else {
                        window.location.href = fallbackHref;
                    }
                }, 240);
            } else {
                hostApp.style.transition = 'transform 0.22s cubic-bezier(0.25, 0.8, 0.25, 1)';
                hostApp.style.transform = 'translateX(0)';
            }
        }

        hostApp.addEventListener('touchend', finishEdgeSwipe, { passive: true });
        hostApp.addEventListener('touchcancel', finishEdgeSwipe, { passive: true });
    }
})();

// === CHATS & KASPI GUIDE ===
(function () {
    const chatFeed = document.getElementById('chatFeed');
    if (chatFeed) {
        chatFeed.scrollTop = chatFeed.scrollHeight;
    }

    const guideFeed = document.getElementById('guideFeed');
    const guideInput = document.getElementById('guideInput');
    const guideActionBtn = document.getElementById('guideActionBtn');
    if (!guideFeed || !guideInput || !guideActionBtn) return;

    let typingRow = null;
    let typingStartTimer = null;
    let typingStopTimer = null;

    function formatNow() {
        const d = new Date();
        return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    }

    function escapeHtml(str) {
        return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function removeTyping() {
        if (typingRow && typingRow.parentNode) {
            typingRow.remove();
        }
        typingRow = null;
    }

    function showTypingFor5s() {
        clearTimeout(typingStartTimer);
        clearTimeout(typingStopTimer);
        removeTyping();

        typingStartTimer = setTimeout(() => {
            typingRow = document.createElement('div');
            typingRow.className = 'chat-msg-row incoming';
            typingRow.innerHTML = `
                <span class="chat-avatar"><img src="messages/icon_red.png" alt="" class="chat-avatar-img"></span>
                <div class="guide-typing-bubble" aria-label="Kaspi Гид печатает">
                    <span class="guide-typing-dot"></span>
                    <span class="guide-typing-dot"></span>
                    <span class="guide-typing-dot"></span>
                </div>
            `;
            guideFeed.appendChild(typingRow);
            guideFeed.scrollTop = guideFeed.scrollHeight;

            typingStopTimer = setTimeout(() => {
                removeTyping();
            }, 5000);
        }, 250);
    }

    function sendMessage() {
        const text = guideInput.value.trim();
        if (!text) return;

        removeTyping();

        const row = document.createElement('div');
        row.className = 'chat-msg-row outgoing';
        row.innerHTML = `
            <div class="chat-bubble-col">
                <div class="chat-bubble chat-bubble-out">
                    <div class="chat-bubble-line">${escapeHtml(text)}</div>
                    <div class="chat-bubble-time">${formatNow()}</div>
                </div>
            </div>
        `;
        guideFeed.appendChild(row);
        guideInput.value = '';
        guideActionBtn.classList.remove('has-text');
        guideFeed.scrollTop = guideFeed.scrollHeight;

        showTypingFor5s();
    }

    guideInput.addEventListener('input', () => {
        guideActionBtn.classList.toggle('has-text', guideInput.value.trim().length > 0);
    });

    guideInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            sendMessage();
        }
    });

    guideActionBtn.addEventListener('click', () => {
        if (guideInput.value.trim().length > 0) {
            sendMessage();
        }
    });
})();

// === HOME CATEGORY PILLS & PRODUCT FEED ===
(function () {
    const catsScroll = document.getElementById('feedCatsScroll');
    const feedGrid = document.getElementById('feedGrid');
    if (!catsScroll || !feedGrid) return;

    const likedSet = new Set();

    const CATALOG = {
        rec: [
            { id: 'rec-1', title: 'Ноутбук Apple MacBook Pro 14 Space Grey', price: '899 990 ₸', bonusPct: '3 % Б', bonusPrice: '872 990 ₸', inst: '0 • 0 • 12', monthly: '75 000 ₸', months: 'х12', ad: true, rating: '5.0', reviews: 642, img: 'https://cdn.dummyjson.com/product-images/laptops/apple-macbook-pro-14-inch-space-grey/thumbnail.webp' },
            { id: 'rec-2', title: 'Планшет iPad Mini 2021 Starlight', price: '269 990 ₸', inst: '0 • 0 • 12', monthly: '22 500 ₸', months: 'х12', ad: true, rating: '4.9', reviews: 420, img: 'https://cdn.dummyjson.com/product-images/tablets/ipad-mini-2021-starlight/thumbnail.webp' },
            { id: 'rec-3', title: 'Планшет Samsung Galaxy Tab S8 Plus', price: '389 990 ₸', bonusPct: '3 % Б', bonusPrice: '378 290 ₸', inst: '0 • 0 • 12', monthly: '32 500 ₸', months: 'х12', rating: '4.9', reviews: 184, img: 'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-s8-plus-grey/thumbnail.webp' },
            { id: 'rec-4', title: 'Смартфон Apple iPhone 13 Pro 128Gb', price: '349 990 ₸', inst: '0 • 0 • 12', monthly: '29 166 ₸', months: 'х12', rating: '4.9', reviews: 830, img: 'https://shop.beeline.kz/binaries/content/gallery/veonmarket/products/smartphones/apple/iphone-13-pro/iphone13-2.png' },
            { id: 'rec-5', title: 'Блендер стационарный Boxed Blender', price: '24 990 ₸', bonusPct: '3 % Б', bonusPrice: '24 240 ₸', inst: '0 • 0 • 12', monthly: '2 083 ₸', months: 'х12', rating: '4.8', reviews: 215, img: 'https://cdn.dummyjson.com/product-images/kitchen-accessories/boxed-blender/thumbnail.webp' },
            { id: 'rec-6', title: 'Смартфон Oppo A57 64Gb', price: '79 990 ₸', inst: '0 • 0 • 12', monthly: '6 666 ₸', months: 'х12', rating: '4.8', reviews: 152, img: 'https://cdn.dummyjson.com/product-images/smartphones/oppo-a57/thumbnail.webp' },
            { id: 'rec-7', title: 'Микроволновая печь Microwave Oven', price: '44 990 ₸', bonusPct: '3 % Б', bonusPrice: '43 640 ₸', inst: '0 • 0 • 12', monthly: '3 750 ₸', months: 'х12', rating: '4.9', reviews: 318, img: 'https://cdn.dummyjson.com/product-images/kitchen-accessories/microwave-oven/thumbnail.webp' },
            { id: 'rec-8', title: 'Электроплита компактная Electric Stove', price: '19 990 ₸', inst: '0 • 0 • 12', monthly: '1 666 ₸', months: 'х12', rating: '4.7', reviews: 96, img: 'https://cdn.dummyjson.com/product-images/kitchen-accessories/electric-stove/thumbnail.webp' },
            { id: 'rec-9', title: 'Погружной блендер Hand Blender', price: '16 500 ₸', bonusPct: '3 % Б', bonusPrice: '16 005 ₸', inst: '0 • 0 • 12', monthly: '5 500 ₸', months: 'х3', rating: '4.9', reviews: 244, img: 'https://cdn.dummyjson.com/product-images/kitchen-accessories/hand-blender/thumbnail.webp' },
            { id: 'rec-10', title: 'Смартфон Apple iPhone 6 64Gb', price: '64 990 ₸', inst: '0 • 0 • 12', monthly: '5 416 ₸', months: 'х12', rating: '4.8', reviews: 510, img: 'https://cdn.dummyjson.com/product-images/smartphones/iphone-6/thumbnail.webp' },
            { id: 'rec-11', title: 'Самокат скутер Scooter City', price: '389 990 ₸', bonusPct: '3 % Б', bonusPrice: '378 290 ₸', inst: '0 • 0 • 12', monthly: '32 500 ₸', months: 'х12', rating: '4.9', reviews: 38, img: 'https://cdn.dummyjson.com/product-images/motorcycle/scooter-motorcycle/thumbnail.webp' },
            { id: 'rec-12', title: 'Смартфон Apple iPhone 5s 32Gb', price: '49 990 ₸', inst: '0 • 0 • 12', monthly: '4 166 ₸', months: 'х12', rating: '4.7', reviews: 187, img: 'https://cdn.dummyjson.com/product-images/smartphones/iphone-5s/thumbnail.webp' }
        ],
        home: [
            { id: 'home-1', title: 'Диван угловой Knoll Бежевый', price: '289 990 ₸', bonusPct: '3 % Б', bonusPrice: '281 290 ₸', inst: '0 • 0 • 12', monthly: '24 166 ₸', months: 'х12', ad: true, rating: '4.9', reviews: 48, img: 'https://cdn.dummyjson.com/product-images/furniture/annibale-colombo-sofa/thumbnail.webp' },
            { id: 'home-2', title: 'Настольная лампа для дома', price: '14 990 ₸', inst: '0 • 0 • 12', monthly: '4 997 ₸', months: 'х3', rating: '4.8', reviews: 129, img: 'https://cdn.dummyjson.com/product-images/home-decoration/table-lamp/thumbnail.webp' },
            { id: 'home-3', title: 'Деревянный стул Knoll Saarinen', price: '49 990 ₸', bonusPct: '3 % Б', bonusPrice: '48 490 ₸', inst: '0 • 0 • 12', monthly: '4 166 ₸', months: 'х12', rating: '4.9', reviews: 76, img: 'https://cdn.dummyjson.com/product-images/furniture/knoll-saarinen-executive-conference-chair/thumbnail.webp' },
            { id: 'home-4', title: 'Тумба с раковиной и зеркалом', price: '129 990 ₸', inst: '0 • 0 • 12', monthly: '10 833 ₸', months: 'х12', rating: '4.8', reviews: 44, img: 'https://cdn.dummyjson.com/product-images/furniture/wooden-bathroom-sink-with-mirror/thumbnail.webp' },
            { id: 'home-5', title: 'Сковорода вок Carbon Steel Wok', price: '18 500 ₸', bonusPct: '3 % Б', bonusPrice: '17 945 ₸', inst: '0 • 0 • 12', monthly: '1 542 ₸', months: 'х12', rating: '4.9', reviews: 310, img: 'https://cdn.dummyjson.com/product-images/kitchen-accessories/carbon-steel-wok/thumbnail.webp' },
            { id: 'home-6', title: 'Декоративное растение в кашпо', price: '8 900 ₸', inst: '0 • 0 • 12', monthly: '2 967 ₸', months: 'х3', rating: '4.8', reviews: 92, img: 'https://cdn.dummyjson.com/product-images/home-decoration/plant-pot/thumbnail.webp' },
            { id: 'home-7', title: 'Кастрюля с крышкой Silver Pot', price: '15 990 ₸', bonusPct: '3 % Б', bonusPrice: '15 510 ₸', inst: '0 • 0 • 12', monthly: '5 330 ₸', months: 'х3', rating: '4.9', reviews: 164, img: 'https://cdn.dummyjson.com/product-images/kitchen-accessories/silver-pot-with-glass-cap/thumbnail.webp' },
            { id: 'home-8', title: 'Сковорода антипригарная Pan 26 см', price: '12 490 ₸', inst: '0 • 0 • 12', monthly: '4 164 ₸', months: 'х3', rating: '4.8', reviews: 230, img: 'https://cdn.dummyjson.com/product-images/kitchen-accessories/pan/thumbnail.webp' },
            { id: 'home-9', title: 'Органайзер для специй Spice Rack', price: '9 900 ₸', bonusPct: '3 % Б', bonusPrice: '9 603 ₸', inst: '0 • 0 • 12', monthly: '3 300 ₸', months: 'х3', rating: '4.9', reviews: 118, img: 'https://cdn.dummyjson.com/product-images/kitchen-accessories/spice-rack/thumbnail.webp' },
            { id: 'home-10', title: 'Разделочная доска Chopping Board', price: '4 990 ₸', inst: '0 • 0 • 12', monthly: '1 664 ₸', months: 'х3', rating: '4.9', reviews: 412, img: 'https://cdn.dummyjson.com/product-images/kitchen-accessories/chopping-board/thumbnail.webp' },
            { id: 'home-11', title: 'Ланч-бокс с отделениями Lunch Box', price: '6 500 ₸', bonusPct: '3 % Б', bonusPrice: '6 305 ₸', inst: '0 • 0 • 12', monthly: '2 167 ₸', months: 'х3', rating: '4.8', reviews: 175, img: 'https://cdn.dummyjson.com/product-images/kitchen-accessories/lunch-box/thumbnail.webp' },
            { id: 'home-12', title: 'Декор для интерьера Showpiece Plant', price: '11 200 ₸', inst: '0 • 0 • 12', monthly: '3 734 ₸', months: 'х3', rating: '4.7', reviews: 61, img: 'https://cdn.dummyjson.com/product-images/home-decoration/house-showpiece-plant/thumbnail.webp' }
        ],
        clothes: [
            { id: 'cl-1', title: 'Рубашка мужская Blue Plaid', price: '12 990 ₸', bonusPct: '3 % Б', bonusPrice: '12 600 ₸', inst: '0 • 0 • 12', monthly: '4 330 ₸', months: 'х3', ad: true, rating: '4.9', reviews: 185, img: 'https://cdn.dummyjson.com/product-images/mens-shirts/blue-&-black-check-shirt/thumbnail.webp' },
            { id: 'cl-2', title: 'Футболка мужская Aorus Black', price: '9 900 ₸', inst: '0 • 0 • 12', monthly: '3 300 ₸', months: 'х3', rating: '4.8', reviews: 94, img: 'https://cdn.dummyjson.com/product-images/mens-shirts/gigabyte-aorus-men-tshirt/thumbnail.webp' },
            { id: 'cl-3', title: 'Платье летнее Corset Black', price: '24 990 ₸', bonusPct: '3 % Б', bonusPrice: '24 240 ₸', inst: '0 • 0 • 12', monthly: '2 083 ₸', months: 'х12', rating: '5.0', reviews: 211, img: 'https://cdn.dummyjson.com/product-images/womens-dresses/corset-leather-with-skirt/thumbnail.webp' },
            { id: 'cl-4', title: 'Костюм женский Marni Red & Black', price: '34 500 ₸', inst: '0 • 0 • 12', monthly: '2 875 ₸', months: 'х12', rating: '4.9', reviews: 67, img: 'https://cdn.dummyjson.com/product-images/womens-dresses/marni-red-&-black-suit/thumbnail.webp' },
            { id: 'cl-5', title: 'Платье женское Blue Frock', price: '15 990 ₸', inst: '0 • 0 • 12', monthly: '5 330 ₸', months: 'х3', rating: '4.7', reviews: 140, img: 'https://cdn.dummyjson.com/product-images/tops/blue-frock/thumbnail.webp' },
            { id: 'cl-6', title: 'Рубашка мужская Man Plaid', price: '14 900 ₸', bonusPct: '3 % Б', bonusPrice: '14 453 ₸', inst: '0 • 0 • 12', monthly: '4 967 ₸', months: 'х3', rating: '4.9', reviews: 112, img: 'https://cdn.dummyjson.com/product-images/mens-shirts/man-plaid-shirt/thumbnail.webp' },
            { id: 'cl-7', title: 'Вечернее платье Black Women Gown', price: '42 990 ₸', bonusPct: '3 % Б', bonusPrice: '41 700 ₸', inst: '0 • 0 • 12', monthly: '3 583 ₸', months: 'х12', rating: '5.0', reviews: 88, img: 'https://cdn.dummyjson.com/product-images/womens-dresses/black-women\'s-gown/thumbnail.webp' },
            { id: 'cl-8', title: 'Платье женское Tartan Dress', price: '19 500 ₸', inst: '0 • 0 • 12', monthly: '6 500 ₸', months: 'х3', rating: '4.8', reviews: 73, img: 'https://cdn.dummyjson.com/product-images/tops/tartan-dress/thumbnail.webp' },
            { id: 'cl-9', title: 'Летнее платье Girl Summer Dress', price: '13 990 ₸', bonusPct: '3 % Б', bonusPrice: '13 570 ₸', inst: '0 • 0 • 12', monthly: '4 664 ₸', months: 'х3', rating: '4.9', reviews: 156, img: 'https://cdn.dummyjson.com/product-images/tops/girl-summer-dress/thumbnail.webp' },
            { id: 'cl-10', title: 'Рубашка мужская Check Shirt', price: '15 490 ₸', inst: '0 • 0 • 12', monthly: '5 164 ₸', months: 'х3', rating: '4.8', reviews: 64, img: 'https://cdn.dummyjson.com/product-images/mens-shirts/men-check-shirt/thumbnail.webp' },
            { id: 'cl-11', title: 'Повседневное платье Gray Dress', price: '16 900 ₸', bonusPct: '3 % Б', bonusPrice: '16 393 ₸', inst: '0 • 0 • 12', monthly: '5 634 ₸', months: 'х3', rating: '4.7', reviews: 91, img: 'https://cdn.dummyjson.com/product-images/tops/gray-dress/thumbnail.webp' },
            { id: 'cl-12', title: 'Юбка с корсетом Corset Skirt', price: '22 990 ₸', inst: '0 • 0 • 12', monthly: '1 916 ₸', months: 'х12', rating: '4.9', reviews: 129, img: 'https://cdn.dummyjson.com/product-images/womens-dresses/corset-with-black-skirt/thumbnail.webp' }
        ],
        jewelry: [
            { id: 'jw-1', title: 'Серьги серебряные Green Crystal', price: '19 990 ₸', bonusPct: '3 % Б', bonusPrice: '19 390 ₸', inst: '0 • 0 • 12', monthly: '1 666 ₸', months: 'х12', ad: true, rating: '5.0', reviews: 88, img: 'https://cdn.dummyjson.com/product-images/womens-jewellery/green-crystal-earring/thumbnail.webp' },
            { id: 'jw-2', title: 'Серьги с кристаллами Tropical', price: '28 500 ₸', inst: '0 • 0 • 12', monthly: '2 375 ₸', months: 'х12', rating: '4.9', reviews: 54, img: 'https://cdn.dummyjson.com/product-images/womens-jewellery/tropical-earring/thumbnail.webp' },
            { id: 'jw-3', title: 'Часы женские IWC Automatic Steel', price: '680 000 ₸', bonusPct: '3 % Б', bonusPrice: '659 600 ₸', inst: '0 • 0 • 12', monthly: '56 667 ₸', months: 'х12', rating: '5.0', reviews: 19, img: 'https://cdn.dummyjson.com/product-images/womens-watches/iwc-ingenieur-automatic-steel/thumbnail.webp' },
            { id: 'jw-4', title: 'Часы женские Rolex Datejust', price: '420 000 ₸', inst: '0 • 0 • 12', monthly: '35 000 ₸', months: 'х12', rating: '4.9', reviews: 27, img: 'https://cdn.dummyjson.com/product-images/womens-watches/rolex-datejust-women/thumbnail.webp' },
            { id: 'jw-5', title: 'Серьги золочёные Green Oval', price: '15 900 ₸', bonusPct: '3 % Б', bonusPrice: '15 423 ₸', inst: '0 • 0 • 12', monthly: '5 300 ₸', months: 'х3', rating: '4.8', reviews: 103, img: 'https://cdn.dummyjson.com/product-images/womens-jewellery/green-oval-earring/thumbnail.webp' },
            { id: 'jw-6', title: 'Часы женские Watch Gold', price: '54 990 ₸', inst: '0 • 0 • 12', monthly: '4 583 ₸', months: 'х12', rating: '4.9', reviews: 141, img: 'https://cdn.dummyjson.com/product-images/womens-watches/watch-gold-for-women/thumbnail.webp' },
            { id: 'jw-7', title: 'Часы мужские Rolex Cellini Black', price: '840 000 ₸', bonusPct: '3 % Б', bonusPrice: '814 800 ₸', inst: '0 • 0 • 12', monthly: '70 000 ₸', months: 'х12', rating: '5.0', reviews: 31, img: 'https://cdn.dummyjson.com/product-images/mens-watches/rolex-cellini-date-black-dial/thumbnail.webp' },
            { id: 'jw-8', title: 'Часы женские Wrist Watch Classic', price: '39 990 ₸', inst: '0 • 0 • 12', monthly: '3 333 ₸', months: 'х12', rating: '4.8', reviews: 66, img: 'https://cdn.dummyjson.com/product-images/womens-watches/women\'s-wrist-watch/thumbnail.webp' },
            { id: 'jw-9', title: 'Часы мужские Brown Leather Belt', price: '45 990 ₸', bonusPct: '3 % Б', bonusPrice: '44 610 ₸', inst: '0 • 0 • 12', monthly: '3 833 ₸', months: 'х12', rating: '4.9', reviews: 112, img: 'https://cdn.dummyjson.com/product-images/mens-watches/brown-leather-belt-watch/thumbnail.webp' },
            { id: 'jw-10', title: 'Часы мужские Rolex Datejust', price: '590 000 ₸', inst: '0 • 0 • 12', monthly: '49 167 ₸', months: 'х12', rating: '5.0', reviews: 24, img: 'https://cdn.dummyjson.com/product-images/mens-watches/rolex-datejust/thumbnail.webp' }
        ],
        beauty: [
            { id: 'bt-1', title: 'Парфюмерная вода Chanel Coco Noir', price: '74 990 ₸', bonusPct: '3 % Б', bonusPrice: '72 740 ₸', inst: '0 • 0 • 12', monthly: '6 250 ₸', months: 'х12', ad: true, rating: '5.0', reviews: 412, img: 'https://cdn.dummyjson.com/product-images/fragrances/chanel-coco-noir-eau-de/thumbnail.webp' },
            { id: 'bt-2', title: 'Гель для душа Olay Ultra Moisture', price: '4 990 ₸', inst: '0 • 0 • 12', monthly: '1 664 ₸', months: 'х3', rating: '4.9', reviews: 280, img: 'https://cdn.dummyjson.com/product-images/skin-care/olay-ultra-moisture-shea-butter-body-wash/thumbnail.webp' },
            { id: 'bt-3', title: 'Тушь для ресниц Essence Lash', price: '3 490 ₸', bonusPct: '3 % Б', bonusPrice: '3 385 ₸', inst: '0 • 0 • 12', monthly: '1 164 ₸', months: 'х3', rating: '4.9', reviews: 890, img: 'https://cdn.dummyjson.com/product-images/beauty/essence-mascara-lash-princess/thumbnail.webp' },
            { id: 'bt-4', title: 'Помада матовая Red Lipstick', price: '6 990 ₸', inst: '0 • 0 • 12', monthly: '2 330 ₸', months: 'х3', rating: '4.8', reviews: 175, img: 'https://cdn.dummyjson.com/product-images/beauty/red-lipstick/thumbnail.webp' },
            { id: 'bt-5', title: 'Аромат Dior J\'adore 100 мл', price: '68 500 ₸', bonusPct: '3 % Б', bonusPrice: '66 445 ₸', inst: '0 • 0 • 12', monthly: '5 709 ₸', months: 'х12', rating: '5.0', reviews: 334, img: 'https://cdn.dummyjson.com/product-images/fragrances/dior-j\'adore/thumbnail.webp' },
            { id: 'bt-6', title: 'Лосьон для тела Vaseline Intensive', price: '4 200 ₸', inst: '0 • 0 • 12', monthly: '1 400 ₸', months: 'х3', rating: '4.9', reviews: 510, img: 'https://cdn.dummyjson.com/product-images/skin-care/vaseline-men-body-and-face-lotion/thumbnail.webp' },
            { id: 'bt-7', title: 'Пудра компактная Powder Canister', price: '7 990 ₸', bonusPct: '3 % Б', bonusPrice: '7 750 ₸', inst: '0 • 0 • 12', monthly: '2 664 ₸', months: 'х3', rating: '4.8', reviews: 215, img: 'https://cdn.dummyjson.com/product-images/beauty/powder-canister/thumbnail.webp' },
            { id: 'bt-8', title: 'Лак для ногтей Red Nail Polish', price: '2 490 ₸', inst: '0 • 0 • 12', monthly: '830 ₸', months: 'х3', rating: '4.9', reviews: 342, img: 'https://cdn.dummyjson.com/product-images/beauty/red-nail-polish/thumbnail.webp' },
            { id: 'bt-9', title: 'Мыло жидкое Attitude Super Leaves', price: '3 890 ₸', bonusPct: '3 % Б', bonusPrice: '3 773 ₸', inst: '0 • 0 • 12', monthly: '1 297 ₸', months: 'х3', rating: '4.9', reviews: 164, img: 'https://cdn.dummyjson.com/product-images/skin-care/attitude-super-leaves-hand-soap/thumbnail.webp' },
            { id: 'bt-10', title: 'Палетка теней с зеркалом', price: '9 490 ₸', inst: '0 • 0 • 12', monthly: '3 164 ₸', months: 'х3', rating: '4.8', reviews: 198, img: 'https://cdn.dummyjson.com/product-images/beauty/eyeshadow-palette-with-mirror/thumbnail.webp' }
        ],
        shoes: [
            { id: 'sh-1', title: 'Кеды Nike Baseball Cleats', price: '54 500 ₸', bonusPct: '3 % Б', bonusPrice: '52 865 ₸', inst: '0 • 0 • 12', monthly: '4 542 ₸', months: 'х12', ad: true, rating: '4.9', reviews: 64, img: 'https://cdn.dummyjson.com/product-images/mens-shoes/nike-baseball-cleats/thumbnail.webp' },
            { id: 'sh-2', title: 'Сникерсы Off White & Red', price: '36 900 ₸', inst: '0 • 0 • 12', monthly: '3 075 ₸', months: 'х12', rating: '4.9', reviews: 148, img: 'https://cdn.dummyjson.com/product-images/mens-shoes/sports-sneakers-off-white-&-red/thumbnail.webp' },
            { id: 'sh-3', title: 'Туфли женские Black & Brown Slip', price: '28 990 ₸', inst: '0 • 0 • 12', monthly: '2 416 ₸', months: 'х12', rating: '4.8', reviews: 112, img: 'https://cdn.dummyjson.com/product-images/womens-shoes/black-&-brown-slipper/thumbnail.webp' },
            { id: 'sh-4', title: 'Туфли лодочки Calvin Klein Heel', price: '49 990 ₸', bonusPct: '3 % Б', bonusPrice: '48 490 ₸', inst: '0 • 0 • 12', monthly: '4 166 ₸', months: 'х12', rating: '4.9', reviews: 77, img: 'https://cdn.dummyjson.com/product-images/womens-shoes/calvin-klein-heel-shoes/thumbnail.webp' },
            { id: 'sh-5', title: 'Туфли женские Golden Shoes', price: '32 500 ₸', inst: '0 • 0 • 12', monthly: '2 709 ₸', months: 'х12', rating: '4.8', reviews: 53, img: 'https://cdn.dummyjson.com/product-images/womens-shoes/golden-shoes-woman/thumbnail.webp' },
            { id: 'sh-6', title: 'Туфли женские Red Shoes', price: '29 990 ₸', bonusPct: '3 % Б', bonusPrice: '29 090 ₸', inst: '0 • 0 • 12', monthly: '2 500 ₸', months: 'х12', rating: '4.9', reviews: 91, img: 'https://cdn.dummyjson.com/product-images/womens-shoes/red-shoes/thumbnail.webp' },
            { id: 'sh-7', title: 'Босоножки женские Pampi Shoes', price: '21 900 ₸', inst: '0 • 0 • 12', monthly: '1 825 ₸', months: 'х12', rating: '4.8', reviews: 84, img: 'https://cdn.dummyjson.com/product-images/womens-shoes/pampi-shoes/thumbnail.webp' },
            { id: 'sh-8', title: 'Кроссовки Sports Sneakers White Red', price: '38 990 ₸', bonusPct: '3 % Б', bonusPrice: '37 820 ₸', inst: '0 • 0 • 12', monthly: '3 250 ₸', months: 'х12', rating: '4.9', reviews: 132, img: 'https://cdn.dummyjson.com/product-images/mens-shoes/sports-sneakers-off-white-red/thumbnail.webp' }
        ],
        accessories: [
            { id: 'ac-1', title: 'Солнцезащитные очки Classic Sun', price: '14 500 ₸', bonusPct: '3 % Б', bonusPrice: '14 065 ₸', inst: '0 • 0 • 12', monthly: '4 834 ₸', months: 'х3', ad: true, rating: '4.8', reviews: 86, img: 'https://cdn.dummyjson.com/product-images/sunglasses/classic-sun-glasses/thumbnail.webp' },
            { id: 'ac-2', title: 'Очки солнцезащитные Black Sun', price: '16 990 ₸', inst: '0 • 0 • 12', monthly: '5 664 ₸', months: 'х3', rating: '4.9', reviews: 112, img: 'https://cdn.dummyjson.com/product-images/sunglasses/black-sun-glasses/thumbnail.webp' },
            { id: 'ac-3', title: 'Сумка женская Blue Handbag', price: '34 990 ₸', bonusPct: '3 % Б', bonusPrice: '33 940 ₸', inst: '0 • 0 • 12', monthly: '2 916 ₸', months: 'х12', rating: '4.9', reviews: 59, img: 'https://cdn.dummyjson.com/product-images/womens-bags/blue-women\'s-handbag/thumbnail.webp' },
            { id: 'ac-4', title: 'Сумка Prada Women Bag', price: '149 990 ₸', inst: '0 • 0 • 12', monthly: '12 500 ₸', months: 'х12', rating: '5.0', reviews: 41, img: 'https://cdn.dummyjson.com/product-images/womens-bags/prada-women-bag/thumbnail.webp' },
            { id: 'ac-5', title: 'Рюкзак White Faux Leather', price: '22 500 ₸', bonusPct: '3 % Б', bonusPrice: '21 825 ₸', inst: '0 • 0 • 12', monthly: '1 875 ₸', months: 'х12', rating: '4.8', reviews: 134, img: 'https://cdn.dummyjson.com/product-images/womens-bags/white-faux-leather-backpack/thumbnail.webp' },
            { id: 'ac-6', title: 'Сумка Heshe Leather Bag', price: '42 990 ₸', inst: '0 • 0 • 12', monthly: '3 583 ₸', months: 'х12', rating: '4.9', reviews: 78, img: 'https://cdn.dummyjson.com/product-images/womens-bags/heshe-women\'s-leather-bag/thumbnail.webp' },
            { id: 'ac-7', title: 'Очки Green & Black Glasses', price: '12 900 ₸', bonusPct: '3 % Б', bonusPrice: '12 513 ₸', inst: '0 • 0 • 12', monthly: '4 300 ₸', months: 'х3', rating: '4.8', reviews: 63, img: 'https://cdn.dummyjson.com/product-images/sunglasses/green-and-black-glasses/thumbnail.webp' },
            { id: 'ac-8', title: 'Очки солнцезащитные Party', price: '9 990 ₸', inst: '0 • 0 • 12', monthly: '3 330 ₸', months: 'х3', rating: '4.7', reviews: 47, img: 'https://cdn.dummyjson.com/product-images/sunglasses/party-glasses/thumbnail.webp' }
        ],
        books: [
            { id: 'bk-1', title: 'Мяч для американского футбола', price: '16 990 ₸', bonusPct: '3 % Б', bonusPrice: '16 480 ₸', inst: '0 • 0 • 12', monthly: '5 664 ₸', months: 'х3', ad: true, rating: '4.9', reviews: 204, img: 'https://cdn.dummyjson.com/product-images/sports-accessories/american-football/thumbnail.webp' },
            { id: 'bk-2', title: 'Мяч баскетбольный Wilson NBA', price: '19 500 ₸', inst: '0 • 0 • 12', monthly: '6 500 ₸', months: 'х3', rating: '4.8', reviews: 135, img: 'https://cdn.dummyjson.com/product-images/sports-accessories/basketball/thumbnail.webp' },
            { id: 'bk-3', title: 'Баскетбольное кольцо с сеткой', price: '24 900 ₸', bonusPct: '3 % Б', bonusPrice: '24 153 ₸', inst: '0 • 0 • 12', monthly: '2 075 ₸', months: 'х12', rating: '4.9', reviews: 72, img: 'https://cdn.dummyjson.com/product-images/sports-accessories/basketball-rim/thumbnail.webp' },
            { id: 'bk-4', title: 'Перчатка бейсбольная Pro', price: '18 900 ₸', inst: '0 • 0 • 12', monthly: '6 300 ₸', months: 'х3', rating: '4.7', reviews: 41, img: 'https://cdn.dummyjson.com/product-images/sports-accessories/baseball-glove/thumbnail.webp' },
            { id: 'bk-5', title: 'Мяч бейсбольный тренировочный', price: '5 900 ₸', inst: '0 • 0 • 12', monthly: '1 967 ₸', months: 'х3', rating: '4.8', reviews: 38, img: 'https://cdn.dummyjson.com/product-images/sports-accessories/baseball-ball/thumbnail.webp' },
            { id: 'bk-6', title: 'Мяч для крикета Classic Red', price: '6 490 ₸', bonusPct: '3 % Б', bonusPrice: '6 295 ₸', inst: '0 • 0 • 12', monthly: '2 164 ₸', months: 'х3', rating: '4.9', reviews: 95, img: 'https://cdn.dummyjson.com/product-images/sports-accessories/cricket-ball/thumbnail.webp' },
            { id: 'bk-7', title: 'Ракетка для тенниса Pro Carbon', price: '39 990 ₸', inst: '0 • 0 • 12', monthly: '3 333 ₸', months: 'х12', rating: '4.9', reviews: 72, img: 'https://cdn.dummyjson.com/product-images/sports-accessories/tennis-racket/thumbnail.webp' },
            { id: 'bk-8', title: 'Шлем защитный спортивный', price: '21 990 ₸', bonusPct: '3 % Б', bonusPrice: '21 330 ₸', inst: '0 • 0 • 12', monthly: '7 330 ₸', months: 'х3', rating: '4.9', reviews: 81, img: 'https://cdn.dummyjson.com/product-images/sports-accessories/cricket-helmet/thumbnail.webp' }
        ],
        discounts: [
            { id: 'ds-1', title: 'Планшет Samsung Galaxy Tab White', price: '139 990 ₸', monthly: '11 666 ₸', months: 'х12', ad: true, rating: '4.8', reviews: 87, img: 'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-white/thumbnail.webp' },
            { id: 'ds-2', title: 'Кровать двуспальная Colombo Bed', price: '249 990 ₸', monthly: '20 833 ₸', months: 'х12', rating: '4.9', reviews: 34, img: 'https://cdn.dummyjson.com/product-images/furniture/annibale-colombo-bed/thumbnail.webp' },
            { id: 'ds-3', title: 'Декор подвесной Decoration Swing', price: '11 990 ₸', monthly: '3 997 ₸', months: 'х3', rating: '4.8', reviews: 95, img: 'https://cdn.dummyjson.com/product-images/home-decoration/decoration-swing/thumbnail.webp' },
            { id: 'ds-4', title: 'Фоторамка Family Tree Frame', price: '7 990 ₸', monthly: '2 664 ₸', months: 'х3', rating: '4.8', reviews: 52, img: 'https://cdn.dummyjson.com/product-images/home-decoration/family-tree-photo-frame/thumbnail.webp' },
            { id: 'ds-5', title: 'Аромат Gucci Bloom Eau de', price: '54 990 ₸', monthly: '4 583 ₸', months: 'х12', rating: '4.9', reviews: 146, img: 'https://cdn.dummyjson.com/product-images/fragrances/gucci-bloom-eau-de/thumbnail.webp' },
            { id: 'ds-6', title: 'Палетка теней Eyeshadow Palette', price: '8 490 ₸', monthly: '2 830 ₸', months: 'х3', rating: '4.8', reviews: 164, img: 'https://cdn.dummyjson.com/product-images/beauty/eyeshadow-palette-with-mirror/thumbnail.webp' },
            { id: 'ds-7', title: 'Подставка для кружек Mug Tree', price: '5 490 ₸', monthly: '1 830 ₸', months: 'х3', rating: '4.8', reviews: 112, img: 'https://cdn.dummyjson.com/product-images/kitchen-accessories/mug-tree-stand/thumbnail.webp' },
            { id: 'ds-8', title: 'Поднос сервировочный Tray', price: '4 990 ₸', monthly: '1 664 ₸', months: 'х3', rating: '4.7', reviews: 63, img: 'https://cdn.dummyjson.com/product-images/kitchen-accessories/tray/thumbnail.webp' }
        ],
        bonuses: [
            { id: 'bn-1', title: 'Часы Rolex Cellini Moonphase', price: '950 000 ₸', bonusPct: '3 % Б', bonusPrice: '921 500 ₸', inst: '0 • 0 • 12', monthly: '79 167 ₸', months: 'х12', ad: true, rating: '5.0', reviews: 22, img: 'https://cdn.dummyjson.com/product-images/mens-watches/rolex-cellini-moonphase/thumbnail.webp' },
            { id: 'bn-2', title: 'Часы мужские Rolex Submariner', price: '780 000 ₸', bonusPct: '3 % Б', bonusPrice: '756 600 ₸', inst: '0 • 0 • 12', monthly: '65 000 ₸', months: 'х12', rating: '4.9', reviews: 41, img: 'https://cdn.dummyjson.com/product-images/mens-watches/rolex-submariner-watch/thumbnail.webp' },
            { id: 'bn-3', title: 'Аромат Calvin Klein CK One', price: '29 990 ₸', bonusPct: '3 % Б', bonusPrice: '29 090 ₸', inst: '0 • 0 • 12', monthly: '2 500 ₸', months: 'х12', rating: '4.9', reviews: 318, img: 'https://cdn.dummyjson.com/product-images/fragrances/calvin-klein-ck-one/thumbnail.webp' },
            { id: 'bn-4', title: 'Парфюм Dolce Shine Eau de', price: '44 990 ₸', bonusPct: '3 % Б', bonusPrice: '43 640 ₸', inst: '0 • 0 • 12', monthly: '3 750 ₸', months: 'х12', rating: '5.0', reviews: 120, img: 'https://cdn.dummyjson.com/product-images/fragrances/dolce-shine-eau-de/thumbnail.webp' },
            { id: 'bn-5', title: 'Тумба прикроватная African Cherry', price: '64 990 ₸', bonusPct: '3 % Б', bonusPrice: '63 040 ₸', inst: '0 • 0 • 12', monthly: '5 416 ₸', months: 'х12', rating: '4.9', reviews: 57, img: 'https://cdn.dummyjson.com/product-images/furniture/bedside-table-african-cherry/thumbnail.webp' },
            { id: 'bn-6', title: 'Сумка женская Handbag Black', price: '27 990 ₸', bonusPct: '3 % Б', bonusPrice: '27 150 ₸', inst: '0 • 0 • 12', monthly: '2 333 ₸', months: 'х12', rating: '4.9', reviews: 163, img: 'https://cdn.dummyjson.com/product-images/womens-bags/women-handbag-black/thumbnail.webp' },
            { id: 'bn-7', title: 'Часы женские Rolex Cellini', price: '620 000 ₸', bonusPct: '3 % Б', bonusPrice: '601 400 ₸', inst: '0 • 0 • 12', monthly: '51 667 ₸', months: 'х12', rating: '5.0', reviews: 19, img: 'https://cdn.dummyjson.com/product-images/womens-watches/rolex-cellini-moonphase/thumbnail.webp' },
            { id: 'bn-8', title: 'Микроволновая печь Microwave Oven', price: '44 990 ₸', bonusPct: '3 % Б', bonusPrice: '43 640 ₸', inst: '0 • 0 • 12', monthly: '3 750 ₸', months: 'х12', rating: '4.9', reviews: 318, img: 'https://cdn.dummyjson.com/product-images/kitchen-accessories/microwave-oven/thumbnail.webp' }
        ]
    };

    function renderFeed(cat) {
        const items = CATALOG[cat] || CATALOG.rec;
        const isDiscountCat = cat === 'discounts';
        feedGrid.innerHTML = items.map((p) => {
            const isLiked = likedSet.has(p.id);
            const badgesHtml = isDiscountCat
                ? ''
                : `<div class="feed-badges"><img src="SVG/bonus 0012.png" alt="3% Б 0-0-12" class="feed-badge-img" draggable="false"></div>`;
            const adHtml = p.ad ? `<div class="feed-ad">Реклама</div>` : '';
            const bonusLine = (!isDiscountCat && p.bonusPrice)
                ? `<div class="feed-bonus-line">${p.bonusPrice} <span>с учетом Бонусов</span></div>`
                : '';
            return `
                <div class="feed-card">
                    <div class="feed-img-box">
                        <img src="${p.img}" alt="${p.title}" class="feed-product-img" draggable="false">
                        <button type="button" class="feed-heart-btn${isLiked ? ' liked' : ''}" data-like-id="${p.id}" aria-label="В избранное">
                            <svg width="18" height="16" viewBox="0 0 20 18" fill="none">
                                <path d="M10 16.5C10 16.5 2 11.2 2 5.8C2 3.3 4 1.5 6.3 1.5C7.8 1.5 9.2 2.3 10 3.5C10.8 2.3 12.2 1.5 13.7 1.5C16 1.5 18 3.3 18 5.8C18 11.2 10 16.5 10 16.5Z" stroke="#1C1C1E" stroke-width="1.6" stroke-linejoin="round"/>
                            </svg>
                        </button>
                        ${badgesHtml}
                    </div>
                    ${adHtml}
                    <div class="feed-price">${p.price}</div>
                    ${bonusLine}
                    <div class="feed-title">${p.title}</div>
                    <div class="feed-rating">
                        <span>${p.rating}</span>
                        <span class="feed-star">★</span>
                        <span class="feed-reviews">(${p.reviews})</span>
                    </div>
                    <div class="feed-monthly">
                        <span class="feed-monthly-pill">${p.monthly}</span>
                        <span>${p.months}</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    renderFeed('rec');

    feedGrid.addEventListener('click', (e) => {
        const heartBtn = e.target.closest('.feed-heart-btn');
        if (!heartBtn) return;
        const id = heartBtn.dataset.likeId;
        if (likedSet.has(id)) {
            likedSet.delete(id);
            heartBtn.classList.remove('liked');
        } else {
            likedSet.add(id);
            heartBtn.classList.add('liked');
        }
    });

    const pills = Array.from(catsScroll.querySelectorAll('.feed-cat-pill'));
    let isDown = false, hasDragged = false, startX = 0, startScroll = 0;

    pills.forEach((pill) => {
        pill.addEventListener('click', () => {
            if (hasDragged) return;
            pills.forEach((p) => p.classList.remove('active'));
            pill.classList.add('active');
            const targetLeft = pill.offsetLeft - (catsScroll.clientWidth - pill.offsetWidth) / 2;
            catsScroll.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
            renderFeed(pill.dataset.feedCat);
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
})();
