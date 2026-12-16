(() => {
  const field = document.querySelector('#bubble-field');
  const hero = document.querySelector('.hero');
  const cta = hero.querySelector('.primary-btn');
  const art = hero.querySelector('.meditation-art');
  const status = document.querySelector('#bubble-status');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const occupied = new Set();
  const MAX_BUBBLES = 6;
  const TRAVEL_TIME = 50000;
  const POP_TIME = 460;
  const bends = [[1, .5], [-.9, -.4], [.85, -.8], [-.8, .85], [1.25, .2], [-.3, -1.15]];
  let sequence = 0;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  // Assign time by distance along the curve, so wider bends do not speed up midway.
  function pathFrames(points, origin = points[0]) {
    const distances = [0];
    for (let index = 1; index < points.length; index++) {
      distances.push(distances[index - 1] + Math.hypot(
        points[index].x - points[index - 1].x,
        points[index].y - points[index - 1].y
      ));
    }
    const length = distances[distances.length - 1];
    return {
      length,
      frames: points.map((point, index) => ({
        translate: `${point.x - origin.x}px ${point.y - origin.y}px`,
        offset: index === points.length - 1 ? 1 : distances[index] / (length || 1)
      }))
    };
  }

  function curvedPath(start, target, slot, bounds, radius) {
    const dx = target.x - start.x, dy = target.y - start.y;
    const length = Math.hypot(dx, dy) || 1;
    const normal = {x: -dy / length, y: dx / length};
    const amplitude = Math.min(length * .35, clamp(length * .22, 38, 118)) * (.88 + Math.random() * .24);
    const bend = bends[slot];
    const control = (fraction, strength) => ({
      x: clamp(start.x + dx * fraction + normal.x * amplitude * strength, radius, bounds.width - radius),
      y: clamp(start.y + dy * fraction + normal.y * amplitude * strength, radius, bounds.height - radius)
    });
    const first = control(.3, bend[0]), second = control(.7, bend[1]);
    const points = Array.from({length: 101}, (_, index) => {
      const t = index / 100, u = 1 - t;
      return {
        x: u ** 3 * start.x + 3 * u ** 2 * t * first.x + 3 * u * t ** 2 * second.x + t ** 3 * target.x,
        y: u ** 3 * start.y + 3 * u ** 2 * t * first.y + 3 * u * t ** 2 * second.y + t ** 3 * target.y
      };
    });
    return pathFrames(points);
  }

  function createBubble() {
    if (document.hidden || !document.querySelector('#home').classList.contains('active') || field.children.length >= MAX_BUBBLES) return;
    const slot = [...Array(MAX_BUBBLES).keys()].find(index => !occupied.has(index));
    if (slot === undefined) return;
    const bounds = hero.getBoundingClientRect();
    const button = cta.getBoundingClientRect();
    const picture = art.getBoundingClientRect();
    const x = button.left - bounds.left, y = button.top - bounds.top;
    const spots = [
      {x: x - 29, y: y + button.height / 2},
      {x: x + button.width + 38, y: y + button.height / 2},
      {x: x + button.width * .35, y: y - 25},
      {x: x + button.width * .8, y: y + button.height + 27},
      {x: x + button.width + 50, y: y - 26},
      {x: x - 16, y: y + button.height + 26}
    ];
    const size = 32 + Math.random() * 12;
    const radius = size / 2;
    const target = {
      x: clamp(spots[slot].x, radius + 6, bounds.width - radius - 6),
      y: clamp(spots[slot].y, radius + 6, bounds.height - radius - 6)
    };
    const start = {
      x: picture.left - bounds.left + picture.width * 25 / 420,
      y: picture.top - bounds.top + picture.height * 422 / 525
    };
    const bubble = document.createElement('button');
    bubble.type = 'button';
    bubble.className = `bubble bubble-color-${sequence % 3}`;
    bubble.style.left = `${motion.matches ? target.x : start.x}px`;
    bubble.style.top = `${motion.matches ? target.y : start.y}px`;
    bubble.style.setProperty('--size', `${size}px`);
    bubble.setAttribute('aria-label', `泡泡 ${++sequence}：点击消除，拖拽或用方向键移动`);
    occupied.add(slot);
    field.append(bubble);

    const initialRoute = curvedPath(start, target, slot, bounds, radius);
    const travelSpeed = initialRoute.length / TRAVEL_TIME;
    let travel, growth, wandering, drag, suppressNextClick = false;

    function stopAnimations() {
      if (travel) travel.onfinish = null;
      if (growth) growth.onfinish = null;
      travel?.cancel();
      growth?.cancel();
      wandering?.cancel();
      travel = growth = wandering = null;
    }

    function pinHere() {
      const rect = bubble.getBoundingClientRect(), heroRect = hero.getBoundingClientRect();
      const point = {x: rect.left + rect.width / 2 - heroRect.left, y: rect.top + rect.height / 2 - heroRect.top};
      stopAnimations();
      bubble.style.left = `${point.x}px`;
      bubble.style.top = `${point.y}px`;
      bubble.style.translate = 'none';
      bubble.style.scale = '1';
      return point;
    }

    function place(point, limits = hero.getBoundingClientRect()) {
      bubble.style.left = `${clamp(point.x, radius, limits.width - radius)}px`;
      bubble.style.top = `${clamp(point.y, radius, limits.height - radius)}px`;
    }

    function wander() {
      if (!bubble.isConnected || motion.matches) return;
      const direction = slot % 2 ? 1 : -1;
      const points = Array.from({length: 81}, (_, index) => {
        const angle = index / 80 * Math.PI * 2;
        return {
          x: clamp(target.x + direction * (Math.sin(angle) * (10 + slot) + Math.sin(angle * 2) * 3), radius, bounds.width - radius),
          y: clamp(target.y + Math.sin(angle) * 3 + (1 - Math.cos(angle)) * direction * (5 + slot / 2), radius, bounds.height - radius)
        };
      });
      wandering = bubble.animate(pathFrames(points, target).frames, {
        duration: 18000 + slot * 1200, iterations: Infinity, easing: 'linear'
      });
    }

    function startTravel(point, route = curvedPath(point, target, slot, hero.getBoundingClientRect(), radius)) {
      if (!bubble.isConnected || bubble.disabled || motion.matches) return;
      if (Math.hypot(point.x - target.x, point.y - target.y) < 2) {
        place(target);
        wander();
      } else {
        travel = bubble.animate(route.frames, {
          duration: route.length / travelSpeed, fill: 'forwards', easing: 'linear'
        });
        travel.onfinish = () => {
          if (!bubble.isConnected) return;
          place(target);
          travel.cancel();
          travel = null;
          wander();
        };
      }
      if (bubble.matches(':focus-visible')) {travel?.pause(); wandering?.pause();}
    }

    if (!motion.matches) {
      growth = bubble.animate([{scale: '.08', opacity: 0}, {scale: '1', opacity: .58}], {
        duration: 4000, fill: 'forwards', easing: 'ease-out'
      });
      growth.onfinish = () => {growth.cancel(); growth = null;};
      startTravel(start, initialRoute);
    }

    function pop() {
      if (bubble.disabled) return;
      const keyboard = bubble.matches(':focus-visible');
      pinHere();
      bubble.disabled = true;
      bubble.classList.add('popped');
      status.textContent = '泡泡消散了。';
      if (keyboard) cta.focus({preventScroll: true});
      const remove = () => {bubble.remove(); occupied.delete(slot);};
      if (motion.matches) {remove(); return;}
      const burst = bubble.animate([
        {scale: '1', filter: 'saturate(1)', opacity: .66, offset: 0, easing: 'ease-in'},
        {scale: '.7', filter: 'saturate(1)', opacity: .66, offset: .24, easing: 'ease-out'},
        {scale: '.85', filter: 'saturate(.08)', opacity: .52, offset: .4, easing: 'ease-out'},
        {scale: '1.5', filter: 'saturate(0)', opacity: 0, offset: 1}
      ], {duration: POP_TIME, fill: 'forwards'});
      burst.onfinish = remove;
    }

    // A single pointer protocol supports mouse, pen and touch without native-drag races.
    bubble.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary || bubble.disabled || drag) return;
      suppressNextClick = false;
      drag = {
        pointer: event.pointerId, clientX: event.clientX, clientY: event.clientY,
        point: pinHere(), bounds: hero.getBoundingClientRect(), moved: false
      };
      bubble.setPointerCapture(event.pointerId);
    });
    bubble.addEventListener('pointermove', event => {
      if (!drag || drag.pointer !== event.pointerId) return;
      const dx = event.clientX - drag.clientX, dy = event.clientY - drag.clientY;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true;
      bubble.classList.add('dragging');
      place({x: drag.point.x + dx, y: drag.point.y + dy}, drag.bounds);
    });
    function finishDrag(event) {
      if (!drag || drag.pointer !== event.pointerId) return;
      const moved = drag.moved;
      drag = null;
      suppressNextClick = moved && event.type === 'pointerup';
      if (bubble.hasPointerCapture(event.pointerId)) bubble.releasePointerCapture(event.pointerId);
      bubble.classList.remove('dragging');
      if (moved || event.type !== 'pointerup') startTravel(pinHere());
      if (moved) status.textContent = '泡泡正从这里继续靠近按钮，可以再次拖拽或点击消除。';
    }
    bubble.addEventListener('pointerup', finishDrag);
    bubble.addEventListener('pointercancel', finishDrag);
    bubble.addEventListener('lostpointercapture', finishDrag);
    bubble.addEventListener('click', event => {
      if (suppressNextClick && event.detail !== 0) {suppressNextClick = false; return;}
      suppressNextClick = false;
      pop();
    });
    bubble.addEventListener('keydown', event => {
      const shifts = {ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12]};
      if (shifts[event.key]) {
        event.preventDefault();
        const point = pinHere(), delta = shifts[event.key];
        place({x: point.x + delta[0], y: point.y + delta[1]});
        startTravel(pinHere());
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {event.preventDefault(); pop();}
    });
    bubble.addEventListener('focus', () => {if (bubble.matches(':focus-visible')) {travel?.pause(); wandering?.pause();}});
    bubble.addEventListener('blur', () => {if (!bubble.disabled) {travel?.play(); wandering?.play();}});
  }

  function resetBubbles() {
    field.getAnimations({subtree: true}).forEach(animation => animation.cancel());
    field.replaceChildren();
    occupied.clear();
    createBubble();
  }
  let resizeTimer;
  window.addEventListener('resize', () => {clearTimeout(resizeTimer); resizeTimer = setTimeout(resetBubbles, 200);});
  motion.addEventListener('change', resetBubbles);
  createBubble();
  setInterval(createBubble, 7000);
})();
