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
    enableSwipeTabs(segmented, tabsTrack);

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
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(idData));
        } catch (e) {}
    }

    function showToast(msg) {
        if (!toast) return;
        toast.textContent = msg;
        toast.classList.add('show');
        clearTimeout(showToast._t);
        showToast._t = setTimeout(() => toast.classList.remove('show'), 1600);
    }

    // 1. Предзагрузка 1.5 сек со слайдом документа справа налево
    if (idSplash && idMainView) {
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

// === RECENTLY VIEWED CAROUSEL (20 товаров Kaspi.kz) ===
(function() {
    const recentScroll = document.getElementById('recentScroll');
    if (!recentScroll) return;

    function makeThumb(bg, accent, label, shape) {
        let icon = '';
        if (shape === 'phone') {
            icon = `<rect x="34" y="14" width="32" height="62" rx="6" fill="#222"/><rect x="37" y="19" width="26" height="52" rx="3" fill="${accent}"/><circle cx="50" cy="17" r="1.5" fill="#555"/>`;
        } else if (shape === 'headphones') {
            icon = `<path d="M26 54V44a24 24 0 0 1 48 0v10" stroke="#222" stroke-width="6" fill="none"/><rect x="20" y="48" width="12" height="22" rx="5" fill="${accent}"/><rect x="68" y="48" width="12" height="22" rx="5" fill="${accent}"/>`;
        } else if (shape === 'ssd') {
            icon = `<rect x="14" y="34" width="72" height="24" rx="3" fill="#222"/><rect x="18" y="38" width="24" height="16" fill="${accent}"/><rect x="46" y="40" width="32" height="12" fill="#444"/>`;
        } else if (shape === 'watch') {
            icon = `<rect x="39" y="12" width="22" height="66" rx="4" fill="#333"/><rect x="32" y="25" width="36" height="40" rx="9" fill="#1C1C1E"/><rect x="36" y="29" width="28" height="32" rx="6" fill="${accent}"/>`;
        } else if (shape === 'laptop') {
            icon = `<rect x="18" y="22" width="64" height="40" rx="4" fill="#2C2C2E"/><rect x="22" y="26" width="56" height="32" fill="${accent}"/><path d="M12 64h76l-5 6H17l-5-6z" fill="#8E8E93"/>`;
        } else {
            icon = `<rect x="22" y="24" width="56" height="44" rx="8" fill="${accent}"/><circle cx="50" cy="46" r="10" fill="#fff" opacity="0.85"/>`;
        }
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 90"><rect width="100" height="90" fill="${bg}"/>${icon}<text x="50" y="84" font-size="8" font-family="Arial,sans-serif" fill="#777" text-anchor="middle">${label}</text></svg>`;
        return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    }

    const products = [
        { title: 'Переходник PCI-E M.2 NVMe', price: '1 859 ₸', rating: '5.0', reviews: 22, img: makeThumb('#FFFFFF', '#E64437', 'PCI-E', 'ssd') },
        { title: 'Адаптер M.2 NVMe PCI-E x4', price: '3 320 ₸', rating: '4.9', reviews: 24, img: makeThumb('#FFFFFF', '#F5A623', 'NVMe', 'ssd') },
        { title: 'SSD Colorful CN600 1TB', price: '51 604 ₸', bonusPct: '3 % Б', bonusPrice: '50 056 ₸', rating: '5.0', reviews: 7, img: makeThumb('#FFFFFF', '#E64437', '1TB NVMe', 'ssd') },
        { title: 'SSD Dahua C900 512GB', price: '43 500 ₸', bonusPct: '3 % Б', bonusPrice: '42 195 ₸', rating: '5.0', reviews: 18, greenStar: true, img: makeThumb('#F5F6F8', '#3B82F6', 'SSD 512', 'ssd') },
        { title: 'Смартфон Apple iPhone 16 128Gb', price: '449 990 ₸', bonusPct: '5 % Б', bonusPrice: '427 490 ₸', rating: '5.0', reviews: 312, img: makeThumb('#FFFFFF', '#1D4ED8', 'iPhone 16', 'phone') },
        { title: 'Наушники Sony WH-1000XM5', price: '169 890 ₸', rating: '4.9', reviews: 145, img: makeThumb('#FFFFFF', '#1C1C1E', 'Sony XM5', 'headphones') },
        { title: 'Смарт-часы Apple Watch S10 46mm', price: '229 900 ₸', bonusPct: '3 % Б', bonusPrice: '223 003 ₸', rating: '5.0', reviews: 88, img: makeThumb('#FFFFFF', '#38BDF8', 'Watch S10', 'watch') },
        { title: 'Ноутбук Apple MacBook Air 13 M3', price: '589 990 ₸', bonusPct: '5 % Б', bonusPrice: '560 490 ₸', rating: '5.0', reviews: 64, img: makeThumb('#FFFFFF', '#60A5FA', 'MacBook', 'laptop') },
        { title: 'Мышь Logitech G Pro X Superlight', price: '62 400 ₸', rating: '4.9', reviews: 210, img: makeThumb('#FFFFFF', '#EF4444', 'Logitech', 'box') },
        { title: 'Клавиатура Keychron K2 Pro', price: '54 900 ₸', bonusPct: '3 % Б', bonusPrice: '53 253 ₸', rating: '4.9', reviews: 41, img: makeThumb('#FFFFFF', '#10B981', 'Keychron', 'laptop') },
        { title: 'Монитор Xiaomi Gaming G27i', price: '79 990 ₸', rating: '4.8', reviews: 93, img: makeThumb('#FFFFFF', '#F97316', '27" 165Hz', 'laptop') },
        { title: 'Пылесос Dyson V15 Detect', price: '389 000 ₸', bonusPct: '5 % Б', bonusPrice: '369 550 ₸', rating: '5.0', reviews: 117, img: makeThumb('#FFFFFF', '#8B5CF6', 'Dyson V15', 'box') },
        { title: 'Кофемашина DeLonghi Magnifica', price: '249 900 ₸', rating: '4.9', reviews: 76, img: makeThumb('#FFFFFF', '#6B7280', 'DeLonghi', 'box') },
        { title: 'Смартфон Samsung Galaxy S24', price: '369 900 ₸', bonusPct: '3 % Б', bonusPrice: '358 803 ₸', rating: '4.9', reviews: 194, img: makeThumb('#FFFFFF', '#A855F7', 'Galaxy S24', 'phone') },
        { title: 'Наушники AirPods Pro 2 USB-C', price: '118 500 ₸', rating: '5.0', reviews: 520, img: makeThumb('#FFFFFF', '#E5E7EB', 'AirPods', 'headphones') },
        { title: 'Геймпад Sony DualSense White', price: '36 900 ₸', rating: '5.0', reviews: 402, img: makeThumb('#FFFFFF', '#2563EB', 'DualSense', 'box') },
        { title: 'Планшет Apple iPad Air 11 M2', price: '319 900 ₸', bonusPct: '3 % Б', bonusPrice: '310 303 ₸', rating: '5.0', reviews: 53, img: makeThumb('#FFFFFF', '#0EA5E9', 'iPad Air', 'phone') },
        { title: 'Внешний диск Samsung T7 1TB', price: '58 400 ₸', rating: '4.9', reviews: 67, img: makeThumb('#FFFFFF', '#1E40AF', 'T7 1TB', 'ssd') },
        { title: 'Роутер TP-Link Archer AX55', price: '32 900 ₸', bonusPct: '3 % Б', bonusPrice: '31 913 ₸', rating: '4.8', reviews: 129, img: makeThumb('#FFFFFF', '#06B6D4', 'Wi-Fi 6', 'box') },
        { title: 'Аэрогриль Xiaomi Smart Air Fryer', price: '44 900 ₸', rating: '4.9', reviews: 284, img: makeThumb('#FFFFFF', '#F59E0B', 'Air Fryer', 'box') }
    ];

    recentScroll.innerHTML = products.map((p) => {
        const badgeHtml = p.bonusPct ? `<span class="recent-bonus-badge">${p.bonusPct}</span>` : '';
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
