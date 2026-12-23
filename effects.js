document.addEventListener('DOMContentLoaded', () => {
    const el = (tag, cls, text) => {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text) node.textContent = text;
        return node;
    };

    // Scroll story: the phone follows the app you are reading about
    const stepsBox = document.getElementById('story-steps');
    const phone = document.getElementById('story-phone');
    if (stepsBox && phone && typeof portfolioProjects !== 'undefined') {
        portfolioProjects.filter(p => p.screenshots && p.screenshots.length > 1).slice(0, 4).forEach((app, i) => {
            const step = el('div', 'story-step' + (i ? '' : ' on'));
            step.append(el('h3', '', app.title), el('p', '', app.description));
            stepsBox.append(step);
            const shot = Object.assign(new Image(), { src: app.screenshots[1], alt: `${app.title} screen`, loading: 'lazy' });
            if (!i) shot.className = 'on';
            phone.append(shot);
        });
        const steps = [...stepsBox.children];
        const shots = [...phone.children];
        const watcher = new IntersectionObserver(entries => entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const index = steps.indexOf(entry.target);
            steps.forEach((s, i) => s.classList.toggle('on', i === index));
            shots.forEach((s, i) => s.classList.toggle('on', i === index));
        }), { rootMargin: '-45% 0px -45% 0px' });
        steps.forEach(s => watcher.observe(s));
    }

    // Cursor effects: mouse only, at most one update per frame
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const spot = document.body.appendChild(el('div'));
    spot.id = 'fx-spot';

    // Split the headline into letters, keeping the highlighted words
    const headline = document.querySelector('.hero-title');
    let letters = [];
    if (headline) {
        headline.setAttribute('aria-label', headline.textContent.replace(/\s+/g, ' ').trim());
        const split = node => [...node.childNodes].forEach(child => {
            if (child.nodeType !== Node.TEXT_NODE) return split(child);
            const parts = child.textContent.replace(/\s+/g, ' ').split(/( )/).map(part => {
                if (!part || part === ' ') return document.createTextNode(part);
                const word = el('span', 'fx-word');
                word.setAttribute('aria-hidden', 'true');
                [...part].forEach(c => word.append(el('span', 'fx-ch', c)));
                return word;
            });
            child.replaceWith(...parts);
        });
        split(headline);
        letters = [...headline.querySelectorAll('.fx-ch')];
    }

    const tiltSelector = '.project-card-modern, .bento-card, .oss-card, .ai-card';
    const magnetSelector = '.hero-cta-group > a';
    let x = 0, y = 0, target = null, queued = false, tilted = null, pulled = null;

    const draw = () => {
        queued = false;
        spot.style.transform = `translate3d(${x}px, ${y}px, 0)`;

        const box = headline && headline.getBoundingClientRect();
        if (box && box.bottom > 0 && box.top < innerHeight) {
            const close = x > box.left - 200 && x < box.right + 200 && y > box.top - 200 && y < box.bottom + 200;
            // offset positions ignore the transforms we apply, so letters never chase themselves
            const measured = letters.map(l => {
                const parent = l.offsetParent.getBoundingClientRect();
                return [parent.left + l.offsetLeft + l.offsetWidth / 2, parent.top + l.offsetTop + l.offsetHeight / 2];
            });
            letters.forEach((l, i) => {
                const near = close ? Math.max(0, 1 - Math.hypot(x - measured[i][0], y - measured[i][1]) / 140) : 0;
                l.style.transform = near ? `translateY(${-16 * near}px) scale(${1 + .12 * near})` : '';
                l.style.color = near > .45 ? '#5E9E45' : '';
            });
        }

        const card = target && target.closest(tiltSelector);
        if (tilted && tilted !== card) tilted.style.transform = '';
        tilted = card;
        if (card) {
            let glare = card.querySelector(':scope > .fx-glare');
            if (!glare) {
                card.classList.add('fx-tilt');
                glare = card.appendChild(el('div', 'fx-glare'));
            }
            const r = card.getBoundingClientRect();
            const px = (x - r.left) / r.width - .5, py = (y - r.top) / r.height - .5;
            card.style.transform = `perspective(900px) translateY(-4px) rotateY(${px * 8}deg) rotateX(${-py * 8}deg)`;
            glare.style.transform = `translate3d(${x - r.left}px, ${y - r.top}px, 0)`;
        }

        const button = target && target.closest(magnetSelector);
        if (pulled && pulled !== button) pulled.style.transform = '';
        pulled = button;
        if (button) {
            const r = button.getBoundingClientRect();
            button.style.transform = `translate(${(x - r.left - r.width / 2) * .2}px, ${(y - r.top - r.height / 2) * .35}px)`;
        }
    };
    const request = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };

    addEventListener('pointermove', e => {
        x = e.clientX;
        y = e.clientY;
        target = e.target instanceof Element ? e.target : null;
        spot.style.opacity = 1;
        request();
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => {
        spot.style.opacity = 0;
        target = null;
        request();
    });
});
