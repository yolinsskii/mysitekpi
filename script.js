// === BANNER SLIDER (smooth finger-following swipe) ===
(function() {
    const track = document.getElementById('bannerTrack');
    const slider = document.getElementById('bannerSlider');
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
