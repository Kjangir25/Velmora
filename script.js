const valley = document.getElementById('valley');
    const canvas = document.createElement('canvas');
    valley.appendChild(canvas);
    const ctx = canvas.getContext('2d', { alpha: false });
    let width = 0, height = 0, dpr = 1, progress = 0, targetProgress = 0;
    let hover = false, hoverAmount = 0, mouseX = -1000, mouseY = -1000;
    let lookX = 0, lookY = 0, lastFrame = 0;
    let lastInput = 0, touchX = null;
    const flowers = [];
    const dust = [];

    function seededRandom(seed) {
      let value = seed >>> 0;
      return () => {
        value = (value * 1664525 + 1013904223) >>> 0;
        return value / 4294967296;
      };
    }
    const random = seededRandom(2407);
    const flowerColors = [8, 16, 24, 30, 36, 42, 48, 326, 338, 348, 278, 290];
    const flowerClusters = [-.94, -.73, -.48, -.29, .3, .51, .76, .95];
    const flowerSprites = new Map();
    for (let i = 0; i < 580; i++) {
      const depth = random();
      flowers.push({
        lane: (flowerClusters[Math.floor(random() * flowerClusters.length)] + (random() - .5) * .2) * (.15 + depth * .85),
        depth,
        side: random() * 2 - 1,
        size: .7 + random() * 1.6,
        hue: flowerColors[Math.floor(random() * flowerColors.length)],
        petals: 5 + Math.floor(random() * 4),
        phase: random() * Math.PI * 2,
        sway: .5 + random() * 1.5,
        density: random()
      });
    }
    flowers.sort((a, b) => a.depth - b.depth);
    for (const hue of flowerColors) {
      for (let petals = 5; petals <= 8; petals++) {
        flowerSprites.set(`${hue}-${petals}`, createFlowerSprite(hue, petals));
      }
    }
    for (let i = 0; i < 110; i++) {
      dust.push({
        x: random(), y: random(), size: .5 + random() * 1.7,
        phase: random() * Math.PI * 2, speed: .15 + random() * .65,
        hue: flowerColors[Math.floor(random() * flowerColors.length)]
      });
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawMountain(points, color, offset, parallax = 0) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(parallax, points[0] * height);
      for (let i = 1; i < points.length; i++) {
        const x = width * i / (points.length - 1) + parallax;
        const y = points[i] * height + Math.sin(i * 2.4 + offset) * height * .012;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width + parallax, height);
      ctx.lineTo(parallax, height);
      ctx.closePath();
      ctx.fill();
    }

    function createFlowerSprite(hue, petals) {
      const sprite = document.createElement('canvas');
      const size = 96;
      const center = size / 2;
      sprite.width = size;
      sprite.height = size;
      const spriteContext = sprite.getContext('2d');

      const glow = spriteContext.createRadialGradient(center, center, 1, center, center, center);
      glow.addColorStop(0, `hsla(${hue}, 100%, 80%, .42)`);
      glow.addColorStop(.24, `hsla(${hue}, 98%, 65%, .2)`);
      glow.addColorStop(1, `hsla(${hue}, 90%, 50%, 0)`);
      spriteContext.fillStyle = glow;
      spriteContext.fillRect(0, 0, size, size);

      const petal = spriteContext.createRadialGradient(center, center - 13, 1, center, center - 13, 28);
      petal.addColorStop(0, `hsla(${hue}, 100%, 88%, .96)`);
      petal.addColorStop(.5, `hsla(${hue}, 96%, 68%, .84)`);
      petal.addColorStop(1, `hsla(${hue}, 88%, 50%, .32)`);
      spriteContext.fillStyle = petal;
      for (let i = 0; i < petals; i++) {
        spriteContext.save();
        spriteContext.translate(center, center);
        spriteContext.rotate(i * Math.PI * 2 / petals);
        spriteContext.beginPath();
        spriteContext.ellipse(0, -13, 7, 17, 0, 0, Math.PI * 2);
        spriteContext.fill();
        spriteContext.restore();
      }

      const core = spriteContext.createRadialGradient(center, center, 0, center, center, 8);
      core.addColorStop(0, 'rgba(255,248,213,.98)');
      core.addColorStop(.48, `hsla(${hue > 300 ? 38 : 48}, 100%, 76%, .96)`);
      core.addColorStop(1, `hsla(${hue}, 90%, 55%, .42)`);
      spriteContext.fillStyle = core;
      spriteContext.beginPath();
      spriteContext.arc(center, center, 8, 0, Math.PI * 2);
      spriteContext.fill();
      return sprite;
    }

    function drawFlower(flower, x, y, scale, time, scatter, depth) {
      const drift = Math.sin(time * .00045 * flower.sway + flower.phase) * Math.min(5, scale * .35);
      const headX = x + drift + scatter * Math.sin(flower.phase) * 22;
      const headY = y + scatter * Math.cos(flower.phase) * 18;
      const fog = .14 + depth * .86;
      const radius = Math.max(1.3, scale * (.65 + flower.size * .3));
      const sprite = flowerSprites.get(`${flower.hue}-${flower.petals}`);
      const spriteSize = radius * 5.5;
      const rotation = flower.phase + Math.sin(time * .00025 + flower.phase) * .08;
      ctx.save();
      ctx.globalAlpha = fog;
      ctx.translate(headX, headY);
      ctx.rotate(rotation);
      ctx.drawImage(sprite, -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize);
      ctx.restore();
    }

    function drawHill(time) {
      const horizon = height * .43;
      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, '#020205');
      gradient.addColorStop(.44, '#05060a');
      gradient.addColorStop(.72, '#09080b');
      gradient.addColorStop(1, '#010102');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      const stars = 130;
      ctx.fillStyle = '#eed8c2';
      for (let i = 0; i < stars; i++) {
        const x = (i * 127.1 % 997) / 997 * width;
        const y = (i * 53.7 % 419) / 419 * horizon * .9;
        const twinkle = .25 + .55 * (.5 + .5 * Math.sin(time * .001 + i * 7.1));
        ctx.globalAlpha = twinkle;
        ctx.fillRect(x, y, i % 9 === 0 ? 1.5 : 1, i % 9 === 0 ? 1.5 : 1);
      }
      ctx.globalAlpha = 1;

      drawMountain([.39,.30,.34,.22,.33,.28,.37,.24,.31,.36,.25,.32,.38], '#08090e', time * .00002 + lookX, lookX * .2);
      drawMountain([.47,.40,.44,.34,.42,.37,.46,.39,.45,.36,.43,.48], '#09090b', time * .00003 + lookX, lookX * .45);
      const valleyGlow = ctx.createRadialGradient(width * .5, horizon + height * .12, 0, width * .5, horizon + height * .12, width * .52);
      valleyGlow.addColorStop(0, 'rgba(78, 34, 31, .12)');
      valleyGlow.addColorStop(1, 'rgba(4, 4, 7, 0)');
      ctx.fillStyle = valleyGlow;
      ctx.fillRect(0, horizon, width, height - horizon);
      const distantFog = ctx.createLinearGradient(0, horizon - height * .08, 0, horizon + height * .31);
      distantFog.addColorStop(0, 'rgba(56, 35, 44, 0)');
      distantFog.addColorStop(.55, 'rgba(74, 42, 48, .12)');
      distantFog.addColorStop(1, 'rgba(20, 15, 20, 0)');
      ctx.fillStyle = distantFog;
      ctx.fillRect(0, horizon - height * .08, width, height * .4);

      drawMountain([.61,.56,.63,.54,.67,.57,.64,.55,.68,.57,.62,.66,.59], '#07070a', time * .00004 + lookX, lookX * .75);
      drawMountain([.73,.65,.76,.69,.79,.68,.74,.72,.81,.68,.76,.82,.73], '#030305', time * .00005 + lookX, lookX);

      const cameraShift = Math.sin(progress * .0012) * width * .05 + lookX;
      ctx.globalCompositeOperation = 'lighter';
      for (const particle of dust) {
        const drift = (time * .000012 * particle.speed + particle.phase) % 1;
        const x = (particle.x * width + Math.sin(time * .0002 + particle.phase) * 12 + lookX * .45 + width) % width;
        const y = (particle.y * height * .78 + drift * height * .18 + lookY * .35 + height) % height;
        const glow = .18 + .52 * (.5 + .5 * Math.sin(time * .001 + particle.phase));
        ctx.fillStyle = `hsla(${particle.hue}, 100%, 76%, ${glow * .72})`;
        ctx.beginPath();
        ctx.arc(x, y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const flower of flowers) {
        const depth = (flower.depth + progress * .00022 + time * .0000015) % 1;
        if (depth < .48 && flower.density > .42) continue;
        const perspective = .12 + depth * depth * 2.5;
        const x = width * (.5 + flower.lane * (.13 + depth * .42))
          + flower.side * width * (.015 + depth * depth * .22)
          + cameraShift * depth
          + lookX * depth * .22;
        const groundY = horizon + depth * depth * height * .66 + lookY * depth * .28;
        const dx = x - mouseX;
        const dy = groundY - mouseY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const repel = Math.max(0, 1 - distance / Math.max(110, width * .16)) * Math.min(36, 12 + perspective * 15);
        const pushX = distance > 0 ? dx / distance * repel : 0;
        const pushY = distance > 0 ? dy / distance * repel : 0;
        const scatter = hoverAmount * (18 + depth * 35);
        drawFlower(flower, x + pushX, groundY + pushY, Math.max(.8, flower.size * perspective * 1.48), time, scatter, depth);
      }
      ctx.globalCompositeOperation = 'source-over';

      const centerShade = ctx.createRadialGradient(width * .5, height * .43, 0, width * .5, height * .43, width * .42);
      centerShade.addColorStop(0, 'rgba(0,0,2,.66)');
      centerShade.addColorStop(.48, 'rgba(0,0,2,.4)');
      centerShade.addColorStop(1, 'rgba(0,0,2,0)');
      ctx.fillStyle = centerShade;
      ctx.fillRect(0, 0, width, height);

      const vignette = ctx.createRadialGradient(width * .5, height * .48, height * .16, width * .5, height * .5, height * .82);
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(.7, 'rgba(0,0,0,.08)');
      vignette.addColorStop(1, 'rgba(0,0,0,.68)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);
    }

    function animate(time) {
      if (time - lastFrame < 30) {
        requestAnimationFrame(animate);
        return;
      }
      lastFrame = time;
      if (time - lastInput > 1600 && !hover) targetProgress += .018;
      progress += (targetProgress - progress) * .035;
      hoverAmount += ((hover ? 1 : 0) - hoverAmount) * .035;
      const targetLookX = mouseX < 0 ? 0 : (width * .5 - mouseX) * .025;
      const targetLookY = mouseY < 0 ? 0 : (height * .5 - mouseY) * .018;
      lookX += (targetLookX - lookX) * .035;
      lookY += (targetLookY - lookY) * .035;
      drawHill(time);
      requestAnimationFrame(animate);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', event => {
      mouseX = event.clientX;
      mouseY = event.clientY;
    });
    window.addEventListener('mouseleave', () => {
      mouseX = -1000;
      mouseY = -1000;
    });
    window.addEventListener('wheel', event => {
      if (window.scrollY < height * .9) {
        targetProgress += event.deltaY * .18;
        lastInput = performance.now();
      }
    }, { passive: true });
    window.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch' && window.scrollY < height * .9) touchX = event.clientY;
    }, { passive: true });
    window.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch' && touchX !== null) {
        if (window.scrollY < height * .9) {
          targetProgress += (touchX - event.clientY) * .12;
          lastInput = performance.now();
        }
        touchX = event.clientY;
      }
    }, { passive: true });
    window.addEventListener('pointerup', () => touchX = null, { passive: true });
    window.addEventListener('pointercancel', () => touchX = null, { passive: true });
    document.getElementById('go').addEventListener('pointerenter', () => hover = true);
    document.getElementById('go').addEventListener('pointerleave', () => hover = false);
    document.querySelectorAll('.realm-card').forEach(card => {
      card.addEventListener('click', () => {
        const flipped = card.classList.toggle('flipped');
        card.setAttribute('aria-expanded', String(flipped));
      });
      card.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') card.setAttribute('aria-expanded', 'true');
      });
      card.addEventListener('pointerleave', () => {
        if (!card.classList.contains('flipped')) card.setAttribute('aria-expanded', 'false');
      });
      card.addEventListener('focus', () => card.setAttribute('aria-expanded', 'true'));
      card.addEventListener('blur', () => {
        if (!card.classList.contains('flipped')) card.setAttribute('aria-expanded', 'false');
      });
    });

    const sound = document.getElementById('sound');
    let audioContext = null, gain = null, playing = false;
    sound.addEventListener('click', () => {
      if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        gain = audioContext.createGain();
        gain.gain.value = 0;
        gain.connect(audioContext.destination);

        [55, 82.4, 110].forEach((frequency, index) => {
          const oscillator = audioContext.createOscillator();
          const oscillatorGain = audioContext.createGain();
          oscillator.type = 'sine';
          oscillator.frequency.value = frequency;
          oscillatorGain.gain.value = [.018, .012, .008][index];
          oscillator.connect(oscillatorGain).connect(gain);
          oscillator.start();
        });
      }
      playing = !playing;
      gain.gain.cancelScheduledValues(audioContext.currentTime);
      gain.gain.linearRampToValueAtTime(playing ? 1 : 0, audioContext.currentTime + .8);
      sound.setAttribute('aria-pressed', String(playing));
    });

    resize();
    requestAnimationFrame(animate);
    window.setTimeout(() => document.getElementById('loader').classList.add('gone'), 700);
    window.setTimeout(() => document.getElementById('ui').classList.add('on'), 1100);
