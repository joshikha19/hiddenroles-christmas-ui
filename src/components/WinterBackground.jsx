import React, { useEffect, useRef } from 'react';

const MAX_SNOWBALL_RADIUS = 34;
const SNOW_SURFACE_SELECTOR =
  '.hr-card, .hr-card-hover, [data-snow-surface], [class*="rounded-2xl"][class*="border"], [class*="rounded-3xl"][class*="border"]';

export default function WinterBackground({ snowing, isDark }) {
  const canvasRef = useRef(null);
  const surfaceCanvasRef = useRef(null);
  const surfacesRef = useRef([]);
  const groundYAtRef = useRef(() => window.innerHeight - 15);
  const snowingRef = useRef(snowing);
  const darkRef = useRef(isDark);
  snowingRef.current = snowing;
  darkRef.current = isDark;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return undefined;

    let width = 0;
    let height = 0;
    let scale = 1;
    let animationFrame = 0;
    let previousTime = 0;
    let snowDepth = new Float32Array(0);
    let snowflakes = [];
    let stars = [];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pointer = { x: -1, y: -1 };
    const random = (min, max) => min + Math.random() * (max - min);

    const resize = () => {
      const oldDepth = snowDepth;
      width = window.innerWidth;
      height = window.innerHeight;
      scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);

      const pointCount = Math.ceil(width / 5) + 1;
      snowDepth = new Float32Array(pointCount);
      for (let index = 0; index < pointCount; index += 1) {
        const x = (index / (pointCount - 1)) * width;
        if (oldDepth.length) {
          const oldIndex = Math.round((x / width) * (oldDepth.length - 1));
          snowDepth[index] = oldDepth[oldIndex] || 0;
        } else {
          snowDepth[index] = Math.max(
            34,
            72 + Math.sin(x * 0.009 + 1.2) * 18 + Math.sin(x * 0.021) * 12,
          );
        }
      }

      const flakeCount = Math.min(150, Math.max(90, Math.floor(width / 10)));
      snowflakes = Array.from({ length: flakeCount }, () => ({
        x: random(0, width),
        y: random(-height * 0.15, height),
        radius: random(0.55, 1.35),
        speed: random(24, 72),
        drift: random(-7, 7),
        phase: random(0, Math.PI * 2),
      }));
      stars = Array.from({ length: 48 }, () => ({
        x: random(0, width),
        y: random(0, height * 0.8),
        radius: random(0.45, 1.15),
        phase: random(0, Math.PI * 2),
        red: Math.random() < 0.08,
      }));
    };

    const terrainY = (x) => {
      const rollingHeight =
        16 + Math.sin(x * 0.005 + 1.2) * 7 + Math.sin(x * 0.012 + 0.7) * 4;
      return height - rollingHeight;
    };

    const depthAt = (x) => {
      if (!snowDepth.length) return 0;
      const index = Math.max(0, Math.min(snowDepth.length - 1, Math.round((x / width) * (snowDepth.length - 1))));
      return snowDepth[index];
    };

    const groundYAt = (x) => terrainY(x) - depthAt(x);
    groundYAtRef.current = groundYAt;

    const accumulateSnow = (x, amount) => {
      const center = Math.round((x / width) * (snowDepth.length - 1));
      for (let offset = -4; offset <= 4; offset += 1) {
        const index = center + offset;
        if (index >= 0 && index < snowDepth.length) {
          snowDepth[index] = Math.min(105, snowDepth[index] + amount * (1 - Math.abs(offset) / 5));
        }
      }
    };

    const carveSnow = (x, dt) => {
      const brushRadius = 46;
      const center = Math.round((x / width) * (snowDepth.length - 1));
      const points = Math.ceil(brushRadius / (width / (snowDepth.length - 1)));
      for (let offset = -points; offset <= points; offset += 1) {
        const index = center + offset;
        if (index < 0 || index >= snowDepth.length) continue;
        const distance = Math.abs(offset) * (width / (snowDepth.length - 1));
        const strength = 1 - distance / brushRadius;
        snowDepth[index] = Math.max(0, snowDepth[index] - dt * 55 * strength);
      }
    };

    const drawStars = (time) => {
      for (const star of stars) {
        context.fillStyle = star.red
          ? darkRef.current
            ? '#f08c98'
            : '#b83b4b'
          : darkRef.current
            ? '#fff'
            : '#687985';
        const twinkle = reducedMotion ? 0.3 : 0.18 + (Math.sin(time * 0.001 + star.phase) + 1) * 0.2;
        context.globalAlpha = twinkle;
        context.beginPath();
        context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    };

    const drawChristmasLights = (time) => {
      const count = Math.max(8, Math.floor(width / 86));
      const wireY = (x) => 92 + Math.sin((x / width) * Math.PI * 2) * 6;

      context.beginPath();
      for (let index = 0; index <= count * 5; index += 1) {
        const x = (index / (count * 5)) * width;
        const y = wireY(x);
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.strokeStyle = darkRef.current
        ? 'rgba(70, 83, 73, 0.62)'
        : 'rgba(70, 83, 73, 0.42)';
      context.lineWidth = 1;
      context.stroke();

      for (let index = 0; index < count; index += 1) {
        const x = ((index + 0.5) / count) * width;
        const y = wireY(x);
        const color = index % 3 === 0 ? '#c74750' : '#f5e8cf';
        const glow = 0.54 + (Math.sin(time * 0.0015 + index) + 1) * 0.12;

        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x, y + 5);
        context.strokeStyle = darkRef.current
          ? 'rgba(116, 117, 98, 0.85)'
          : 'rgba(95, 98, 78, 0.65)';
        context.lineWidth = 1;
        context.stroke();

        context.save();
        context.globalAlpha = glow;
        context.shadowColor = color;
        context.shadowBlur = 4;
        context.fillStyle = color;
        context.beginPath();
        context.arc(x, y + 7, 2, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }
    };

    const drawChristmasTree = (time) => {
      const treeWidth = Math.min(108, Math.max(58, height * 0.145));
      const treeHeight = treeWidth * 1.72;
      const centerX = width - 24 - treeWidth / 2;
      const baseY = groundYAt(centerX);
      const topY = baseY - treeHeight;
      const treeOpacity = darkRef.current ? 0.94 : 0.76;
      const levels = 10;
      const levelHeight = treeHeight / levels;
      const treeHalfWidth = treeWidth * 0.48;

      context.save();
      context.globalAlpha = treeOpacity;
      const foliage = context.createLinearGradient(
        centerX - treeHalfWidth,
        topY,
        centerX + treeHalfWidth,
        baseY,
      );
      foliage.addColorStop(0, '#102c22');
      foliage.addColorStop(0.48, '#28543a');
      foliage.addColorStop(1, '#112d23');

      context.beginPath();
      context.moveTo(centerX, topY);
      for (let step = 1; step <= 48; step += 1) {
        const fraction = step / 48;
        const y = topY + fraction * treeHeight;
        const halfWidth = treeHalfWidth * Math.pow(fraction, 0.86);
        const texture = Math.sin(step * 2.1) * 0.034
          + Math.sin(step * 4.7) * 0.02;
        context.lineTo(centerX + halfWidth * (1 + texture), y);
      }
      context.lineTo(centerX, baseY);
      for (let step = 48; step >= 1; step -= 1) {
        const fraction = step / 48;
        const y = topY + fraction * treeHeight;
        const halfWidth = treeHalfWidth * Math.pow(fraction, 0.86);
        const texture = Math.sin(step * 2.1 + 1.4) * 0.034
          + Math.sin(step * 4.7 + 0.7) * 0.02;
        context.lineTo(centerX - halfWidth * (1 + texture), y);
      }
      context.closePath();
      context.fillStyle = foliage;
      context.fill();

      context.lineCap = 'round';
      for (let level = 1; level < levels; level += 1) {
        const fraction = level / levels;
        const y = topY + fraction * treeHeight
          + Math.sin(level * 2.4) * levelHeight * 0.12;
        const halfWidth = treeHalfWidth * Math.pow(fraction, 0.86) * 0.82;
        const branchDrop = levelHeight * (0.25 + Math.sin(level * 1.7) * 0.06);

        for (const direction of [-1, 1]) {
          for (let needle = 1; needle <= 5; needle += 1) {
            const position = needle / 6;
            const needleX = centerX + direction * halfWidth * position;
            const needleY = y + branchDrop * position * position;
            const needleLength = 2.2 + fraction * 1.8;
            context.beginPath();
            context.moveTo(needleX, needleY);
            context.lineTo(
              needleX + direction * needleLength,
              needleY - needleLength * 0.58,
            );
            context.strokeStyle = needle % 2 === 0
              ? 'rgba(104, 142, 94, 0.48)'
              : 'rgba(11, 37, 27, 0.36)';
            context.lineWidth = 0.65;
            context.stroke();
          }
        }
      }

      context.fillStyle = '#45392c';
      context.fillRect(centerX - 2.2, baseY - treeHeight * 0.12, 4.4, treeHeight * 0.13);

      for (const level of [2, 5, 8]) {
        const y = topY + (level / levels) * treeHeight + levelHeight * 0.16;
        const halfWidth = treeHalfWidth * Math.pow(level / levels, 0.86) * 0.64;
        const side = level % 2 === 0 ? 1 : -1;
        context.beginPath();
        context.moveTo(centerX + side * halfWidth * 0.52, y + 1);
        context.quadraticCurveTo(
          centerX + side * halfWidth * 0.76,
          y + 2,
          centerX + side * halfWidth,
          y - 0.8,
        );
        context.strokeStyle = 'rgba(235, 239, 230, 0.45)';
        context.lineWidth = 1.1;
        context.stroke();
      }

      const ornaments = [
        [-0.24, 0.43, '#a83d43'],
        [0.27, 0.61, '#c2a16a'],
        [-0.3, 0.77, '#a83d43'],
        [0.19, 0.86, '#c2a16a'],
      ];
      for (const [offset, position, color] of ornaments) {
        const x = centerX + offset * treeWidth;
        const y = topY + position * treeHeight;
        const ornament = context.createRadialGradient(x - 1, y - 1, 0.3, x, y, 2.6);
        ornament.addColorStop(0, '#fff0d4');
        ornament.addColorStop(0.28, color);
        ornament.addColorStop(1, '#442d2b');
        context.fillStyle = ornament;
        context.beginPath();
        context.arc(x, y, 2.6, 0, Math.PI * 2);
        context.fill();
      }

      for (let index = 0; index < 7; index += 1) {
        const fraction = 0.22 + index * 0.095;
        const side = index % 2 === 0 ? 1 : -1;
        const x = centerX + side * treeWidth * (0.12 + fraction * 0.25);
        const y = topY + fraction * treeHeight;
        const glow = 0.62 + (Math.sin(time * 0.0015 + index) + 1) * 0.12;
        context.save();
        context.globalAlpha = glow;
        context.shadowColor = '#f5dfb1';
        context.shadowBlur = 3;
        context.fillStyle = '#f5dfb1';
        context.beginPath();
        context.arc(x, y, 1.15, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }

      context.globalAlpha = treeOpacity;
      context.shadowColor = '#f6d37e';
      context.shadowBlur = 3;
      context.fillStyle = '#f6d37e';
      context.beginPath();
      context.arc(centerX, topY + 1.5, 2.2, 0, Math.PI * 2);
      context.fill();
      context.restore();
    };

    const drawSnowbank = () => {
      const step = width / (snowDepth.length - 1);
      context.beginPath();
      context.moveTo(0, height);
      context.lineTo(0, groundYAt(0));
      for (let index = 1; index < snowDepth.length; index += 1) {
        const x = index * step;
        const previousX = (index - 1) * step;
        const middleX = (previousX + x) / 2;
        const previousY = groundYAt(previousX);
        const y = groundYAt(x);
        context.quadraticCurveTo(previousX, previousY, middleX, (previousY + y) / 2);
      }
      context.lineTo(width, height);
      context.closePath();

      const bank = context.createLinearGradient(0, height - 160, 0, height);
      if (darkRef.current) {
        bank.addColorStop(0, 'rgba(248, 248, 246, 0.94)');
        bank.addColorStop(1, '#f4f3ef');
      } else {
        bank.addColorStop(0, 'rgba(229, 235, 239, 0.42)');
        bank.addColorStop(1, 'rgba(244, 246, 247, 0.8)');
      }
      context.fillStyle = bank;
      context.fill();

      context.beginPath();
      context.moveTo(0, groundYAt(0));
      for (let index = 1; index < snowDepth.length; index += 1) {
        const x = index * step;
        const previousX = (index - 1) * step;
        context.quadraticCurveTo(previousX, groundYAt(previousX), (previousX + x) / 2, (groundYAt(previousX) + groundYAt(x)) / 2);
      }
      context.strokeStyle = darkRef.current
        ? 'rgba(255, 255, 255, 0.82)'
        : 'rgba(255, 255, 255, 0.7)';
      context.lineWidth = 1.5;
      context.stroke();
    };

    const movePointer = (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    };

    const draw = (time) => {
      const dt = Math.min((time - previousTime) / 1000 || 0, 0.05);
      previousTime = time;
      context.clearRect(0, 0, width, height);
      drawStars(time);
      drawChristmasLights(time);
      drawChristmasTree(time);

      if (snowingRef.current && !reducedMotion) {
        for (const flake of snowflakes) {
          flake.x += (flake.drift + Math.sin(time * 0.0007 + flake.phase) * 8) * dt;
          flake.y += flake.speed * dt;
          if (flake.x < -4) flake.x = width + 4;
          if (flake.x > width + 4) flake.x = -4;
          const surface = surfacesRef.current.find(
            (target) =>
              flake.x >= target.rect.left &&
              flake.x <= target.rect.right &&
              flake.y + flake.radius >= target.rect.top - 3 &&
              flake.y <= target.rect.top + 3,
          );
          if (surface) {
            surface.addSnow(flake.x, 0.65 + flake.radius * 0.35);
            flake.x = random(0, width);
            flake.y = random(-40, -4);
            continue;
          }
          if (flake.y + flake.radius >= groundYAt(flake.x)) {
            accumulateSnow(flake.x, 1.5 + flake.radius * 0.65);
            flake.x = random(0, width);
            flake.y = random(-40, -4);
          }
          context.fillStyle = darkRef.current
            ? 'rgba(255, 255, 255, 0.72)'
            : 'rgba(117, 132, 143, 0.62)';
          context.beginPath();
          context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
          context.fill();
        }
      }

      const pointerOverSurface = surfacesRef.current.some(
        (surface) =>
          pointer.x >= surface.rect.left &&
          pointer.x <= surface.rect.right &&
          pointer.y >= surface.rect.top - 8 &&
          pointer.y <= surface.rect.bottom,
      );
      if (
        !pointerOverSurface &&
        pointer.x >= 0 &&
        pointer.y >= groundYAt(pointer.x) - 5
      ) {
        carveSnow(pointer.x, dt);
      }

      drawSnowbank();
      animationFrame = window.requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', movePointer, { passive: true });
    animationFrame = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', movePointer);
    };
  }, []);

  useEffect(() => {
    const canvas = surfaceCanvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return undefined;

    let width = 0;
    let height = 0;
    let scale = 1;
    let animationFrame = 0;
    let lastSurfaceScan = 0;
    let previousTime = 0;
    let records = [];
    const recordsByElement = new Map();
    const pointer = { x: -1, y: -1 };
    const snowball = {
      state: 'idle',
      record: null,
      x: 0,
      y: 0,
      radius: 0,
      velocityX: 0,
      velocityY: 0,
      movedAt: 0,
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
    };

    const readDepth = (record, x) => {
      const position = Math.max(0, Math.min(1, (x - record.rect.left) / record.rect.width));
      const index = Math.round(position * (record.depth.length - 1));
      return record.depth[index] || 0;
    };

    const refreshSurfaces = () => {
      const visibleElements = Array.from(document.querySelectorAll(SNOW_SURFACE_SELECTOR)).filter(
        (element) => {
          if (element.parentElement?.closest(SNOW_SURFACE_SELECTOR)) return false;
          const rect = element.getBoundingClientRect();
          return (
            rect.width >= 180 &&
            rect.height >= 70 &&
            rect.bottom > 0 &&
            rect.top < height &&
            rect.right > 0 &&
            rect.left < width
          );
        },
      );

      records = visibleElements.map((element) => {
        const rect = element.getBoundingClientRect();
        const computedStyle = window.getComputedStyle(element);
        const borderRadius = parseFloat(computedStyle.borderTopLeftRadius) || 14;
        let record = recordsByElement.get(element);
        const count = Math.ceil(rect.width / 7) + 1;
        if (!record) {
          const depth = new Float32Array(count);
          for (let index = 0; index < count; index += 1) {
            depth[index] = 4 + Math.sin(index * 0.31) * 1.7 + Math.random() * 1.5;
          }
          record = { element, rect, depth, radius: borderRadius };
          recordsByElement.set(element, record);
        } else if (record.depth.length !== count) {
          const previousDepth = record.depth;
          record.depth = new Float32Array(count);
          for (let index = 0; index < count; index += 1) {
            const previousIndex = Math.round((index / (count - 1)) * (previousDepth.length - 1));
            record.depth[index] = previousDepth[previousIndex] || 0;
          }
        }
        record.rect = rect;
        record.radius = Math.min(borderRadius, rect.height / 2, rect.width / 2);
        record.addSnow = (x, amount) => {
          const position = Math.max(0, Math.min(1, (x - rect.left) / rect.width));
          const center = Math.round(position * (record.depth.length - 1));
          for (let offset = -3; offset <= 3; offset += 1) {
            const index = center + offset;
            if (index >= 0 && index < record.depth.length) {
              const weight = 1 - Math.abs(offset) / 4;
              record.depth[index] = Math.min(16, record.depth[index] + amount * weight);
            }
          }
        };
        record.collectSnow = (x, amount) => {
          const position = Math.max(0, Math.min(1, (x - rect.left) / rect.width));
          const center = Math.round(position * (record.depth.length - 1));
          for (let offset = -2; offset <= 2; offset += 1) {
            const index = center + offset;
            if (index >= 0 && index < record.depth.length) {
              const weight = 1 - Math.abs(offset) / 3;
              record.depth[index] = Math.max(0, record.depth[index] - amount * weight);
            }
          }
        };
        return record;
      });

      records.sort((a, b) => a.rect.top - b.rect.top);
      surfacesRef.current = records;
      lastSurfaceScan = performance.now();
    };

    const drawSnowCap = (record) => {
      const { left, right, top, width: surfaceWidth } = record.rect;
      const count = record.depth.length;
      const step = surfaceWidth / (count - 1);
      context.save();
      context.beginPath();
      context.roundRect(left, top, surfaceWidth, record.rect.height, record.radius);
      context.clip();
      context.shadowColor = 'rgba(25, 34, 39, 0.12)';
      context.shadowBlur = 5;
      context.shadowOffsetY = 2;
      context.fillStyle = darkRef.current
        ? 'rgba(249, 249, 247, 0.96)'
        : 'rgba(247, 248, 247, 0.94)';
      context.beginPath();
      context.moveTo(left, top);
      for (let index = 0; index < count; index += 1) {
        const x = left + index * step;
        const y = top + record.depth[index];
        if (index === 0) {
          context.lineTo(x, y);
        } else {
          const previousX = left + (index - 1) * step;
          const previousDepth = record.depth[index - 1];
          const previousY = top + previousDepth;
          context.quadraticCurveTo(
            previousX,
            previousY,
            (previousX + x) / 2,
            (previousY + y) / 2,
          );
        }
      }
      context.lineTo(right, top);
      context.closePath();
      context.fill();
      context.shadowColor = 'transparent';
      context.strokeStyle = darkRef.current
        ? 'rgba(255, 255, 255, 0.82)'
        : 'rgba(255, 255, 255, 0.9)';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(left + record.radius, top + 0.5);
      for (let index = 1; index < count; index += 1) {
        context.lineTo(left + index * step, top + 0.5);
      }
      context.lineTo(right - record.radius, top + 0.5);
      context.stroke();
      context.restore();
    };

    const drawSnowball = (time, dt) => {
      if (snowball.state === 'falling') {
        snowball.velocityY += 900 * dt;
        snowball.x += snowball.velocityX * dt;
        snowball.y += snowball.velocityY * dt;
        snowball.x = Math.max(
          snowball.radius + 2,
          Math.min(width - snowball.radius - 2, snowball.x),
        );
        const floorY = Math.max(groundYAtRef.current(snowball.x), height - 12);
        if (snowball.y + snowball.radius >= floorY) {
          snowball.y = floorY - snowball.radius;
          snowball.state = 'landed';
          snowball.velocityX = 0;
          snowball.velocityY = 0;
          snowball.movedAt = time;
        }
      } else if (snowball.state === 'rolling' && snowball.record) {
        snowball.y = snowball.record.rect.top - snowball.radius * 0.58;
        if (time - snowball.movedAt > 2500) {
          snowball.radius = Math.max(0, snowball.radius - dt * 5);
        }
        if (snowball.radius < 3) snowball.state = 'idle';
      } else if (snowball.state === 'landed') {
        snowball.y = Math.max(groundYAtRef.current(snowball.x), height - 12) - snowball.radius;
        if (time - snowball.movedAt > 5000) snowball.state = 'idle';
      }

      if (snowball.state === 'idle' || snowball.radius < 3) {
        snowball.record = null;
        return;
      }

      context.save();
      context.translate(snowball.x, snowball.y);
      context.fillStyle = 'rgba(32, 42, 48, 0.18)';
      context.beginPath();
      context.ellipse(
        0,
        snowball.radius * 0.82,
        snowball.radius * 0.78,
        snowball.radius * 0.17,
        0,
        0,
        Math.PI * 2,
      );
      context.fill();
      context.shadowColor = 'rgba(20, 28, 32, 0.2)';
      context.shadowBlur = 9;
      context.shadowOffsetY = 2;
      const ball = context.createRadialGradient(
        -snowball.radius * 0.35,
        -snowball.radius * 0.4,
        snowball.radius * 0.1,
        0,
        0,
        snowball.radius,
      );
      ball.addColorStop(0, '#fff');
      ball.addColorStop(0.72, '#f7eded');
      ball.addColorStop(1, '#e8d4d8');
      context.fillStyle = ball;
      context.beginPath();
      context.arc(0, 0, snowball.radius, 0, Math.PI * 2);
      context.fill();

      context.shadowColor = 'transparent';
      context.strokeStyle = 'rgba(147, 47, 62, 0.58)';
      context.lineWidth = 1.25;
      context.stroke();
      context.rotate(time * 0.0015);
      context.strokeStyle = 'rgba(178, 45, 63, 0.78)';
      context.lineWidth = Math.max(1, snowball.radius * 0.06);
      context.beginPath();
      context.arc(snowball.radius * 0.12, 0, snowball.radius * 0.57, -1.05, 0.9);
      context.stroke();
      context.restore();
    };

    const movePointer = (event) => {
      const x = event.clientX;
      const y = event.clientY;
      const distance = Math.hypot(x - pointer.x, y - pointer.y);
      const record = snowball.state === 'falling'
        ? null
        : records.find((candidate) => {
        if (x < candidate.rect.left || x > candidate.rect.right) return false;
        const depth = readDepth(candidate, x);
        const continuing = candidate === snowball.record && snowball.state === 'rolling';
        return (
          y >= candidate.rect.top - Math.max(12, depth + 8) &&
          y <= candidate.rect.top + 18 &&
          (depth > 1 || continuing)
        );
      });

      if (record) {
        const continuingRoll = record === snowball.record && snowball.state === 'rolling';
        const direction = Math.sign(x - pointer.x) || 1;
        if (!continuingRoll) {
          snowball.state = 'rolling';
          snowball.record = record;
          snowball.radius = 4;
          snowball.x = x + direction * (snowball.radius + 9);
        } else {
          snowball.radius = Math.min(
            MAX_SNOWBALL_RADIUS,
            snowball.radius + distance * 0.065,
          );
          record.collectSnow(x, distance * 0.012);
          const minCenter = record.rect.left + snowball.radius * 0.5;
          const maxCenter = record.rect.right - snowball.radius * 0.5;
          const nextX = x + direction * (snowball.radius + 9);
          snowball.x = Math.max(minCenter, Math.min(maxCenter, nextX));
          const rolledOffEdge =
            (direction > 0 && nextX >= maxCenter) ||
            (direction < 0 && nextX <= minCenter);
          if (rolledOffEdge) {
            snowball.state = 'falling';
            snowball.record = null;
            snowball.x = direction > 0
              ? record.rect.right + snowball.radius * 0.15
              : record.rect.left - snowball.radius * 0.15;
            snowball.y = record.rect.top - snowball.radius * 0.45;
            snowball.velocityX = direction * 55;
            snowball.velocityY = -8;
          }
        }
        snowball.movedAt = performance.now();
      }

      pointer.x = x;
      pointer.y = y;
    };

    const draw = (time) => {
      const dt = Math.min((time - previousTime) / 1000 || 0, 0.05);
      previousTime = time;
      if (time - lastSurfaceScan > 250) refreshSurfaces();
      context.clearRect(0, 0, width, height);
      for (const record of records) drawSnowCap(record);
      drawSnowball(time, dt);
      animationFrame = window.requestAnimationFrame(draw);
    };

    resize();
    refreshSurfaces();
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', refreshSurfaces, { passive: true });
    window.addEventListener('pointermove', movePointer, { passive: true });
    animationFrame = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', refreshSurfaces);
      window.removeEventListener('pointermove', movePointer);
      surfacesRef.current = [];
      recordsByElement.clear();
    };
  }, []);

  return (
    <>
      <div className={`winter-background ${isDark ? 'winter-background-dark' : ''}`} aria-hidden="true">
        <canvas ref={canvasRef} />
      </div>
      <div className="winter-surface-layer" aria-hidden="true">
        <canvas ref={surfaceCanvasRef} />
      </div>
    </>
  );
}
