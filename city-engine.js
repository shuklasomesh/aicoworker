/**
 * city-engine.js - High-Tech Architectural 2.5D Isometric Metropolis Engine v2.0
 * Features:
 *  - Obsidian & Slate Architectural Glass Prisms with ambient edge lighting & shimmers
 *  - Smooth Camera Interpolation (smooth pan, zoom & focus on selected agent)
 *  - Radial atmospheric cybernetic lighting backdrop
 *  - Precision telemetry HUD pills with clean monograms, live beacons & DNS tags
 *  - Animated parabolic fiber-optic laser arcs with light-particle tails
 *  - Road traffic light streams with glowing photon pulses
 *  - Interactive click-to-focus and hover raycasting
 */

class AgentCityEngine {
  constructor(canvasId, agents, pipelines, onSelectAgent) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.agents = agents;
    this.pipelines = pipelines || [];
    this.onSelectAgent = onSelectAgent || (() => {});

    // Isometric Grid Configuration
    this.gridSize = 8;
    this.tileWidth = 96;
    this.tileHeight = 48;

    // Camera State with Smooth Easing
    this.camera = {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      zoom: 1.0,
      targetZoom: 1.0,
      isDragging: false,
      dragStart: { x: 0, y: 0 },
      hasDragged: false
    };

    // Interaction State
    this.hoveredAgent = null;
    this.selectedAgent = null;

    // Laser Telemetry Packets
    this.activePackets = [];
    this.lastPacketSpawn = Date.now();

    // Road Traffic Light Particles
    this.trafficParticles = [];
    this.initTraffic();

    // Animation Clock
    this.animationFrameId = null;
    this.time = 0;

    this.init();
  }

  init() {
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.resetCamera();
    this.camera.x = this.camera.targetX;
    this.camera.y = this.camera.targetY;
    this.camera.zoom = this.camera.targetZoom;
    this.bindEvents();
    this.animate();
  }

  initTraffic() {
    this.trafficParticles = [];
    for (let i = 0; i < 20; i++) {
      this.trafficParticles.push({
        gx: Math.floor(Math.random() * this.gridSize),
        progress: Math.random(),
        speed: 0.0025 + Math.random() * 0.004,
        axis: Math.random() > 0.5 ? 'x' : 'y',
        lane: Math.random() > 0.5 ? 0 : 4,
        color: Math.random() > 0.6 ? '#00e5ff' : (Math.random() > 0.5 ? '#8b5cf6' : '#10b981')
      });
    }
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.displayWidth = rect.width;
    this.displayHeight = rect.height;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.resetTransform?.();
    this.ctx.scale(dpr, dpr);
  }

  resetCamera() {
    this.camera.targetX = this.displayWidth / 2;
    this.camera.targetY = this.displayHeight / 3 + 15;
    this.camera.targetZoom = 1.0;
  }

  focusOnAgent(agent) {
    if (!agent || !agent.building) return;
    const b = agent.building;
    const targetElevation = b.height * 0.6;
    const halfW = (this.tileWidth / 2);
    const halfH = (this.tileHeight / 2);
    
    // Calculate world center of this building
    const worldX = (b.gridX - b.gridY) * halfW;
    const worldY = (b.gridX + b.gridY) * halfH - targetElevation;

    this.camera.targetX = this.displayWidth / 2 - worldX * 1.15;
    this.camera.targetY = this.displayHeight / 2 - worldY * 1.15;
    this.camera.targetZoom = 1.15;
    this.selectedAgent = agent;
  }

  bindEvents() {
    const cvs = this.canvas;

    cvs.addEventListener('mousedown', (e) => {
      this.camera.isDragging = true;
      this.camera.hasDragged = false;
      this.camera.dragStart = { x: e.clientX - this.camera.x, y: e.clientY - this.camera.y };
      this.camera.targetX = this.camera.x;
      this.camera.targetY = this.camera.y;
    });

    window.addEventListener('mousemove', (e) => {
      if (this.camera.isDragging) {
        const dx = Math.abs(e.clientX - (this.camera.dragStart.x + this.camera.x));
        const dy = Math.abs(e.clientY - (this.camera.dragStart.y + this.camera.y));
        if (dx > 4 || dy > 4) {
          this.camera.hasDragged = true;
        }
        this.camera.x = e.clientX - this.camera.dragStart.x;
        this.camera.y = e.clientY - this.camera.dragStart.y;
        this.camera.targetX = this.camera.x;
        this.camera.targetY = this.camera.y;
      } else {
        this.handlePointerMove(e);
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (this.camera.isDragging && !this.camera.hasDragged) {
        this.handleClick(e);
      }
      this.camera.isDragging = false;
    });

    cvs.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      this.setZoom(this.camera.targetZoom * zoomFactor);
    }, { passive: false });

    // Touch Support
    let touchDist = 0;
    cvs.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        this.camera.isDragging = true;
        this.camera.hasDragged = false;
        this.camera.dragStart = { x: e.touches[0].clientX - this.camera.x, y: e.touches[0].clientY - this.camera.y };
        this.camera.targetX = this.camera.x;
        this.camera.targetY = this.camera.y;
      } else if (e.touches.length === 2) {
        touchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    });

    cvs.addEventListener('touchmove', (e) => {
      if (e.touches.length === 1 && this.camera.isDragging) {
        this.camera.hasDragged = true;
        this.camera.x = e.touches[0].clientX - this.camera.dragStart.x;
        this.camera.y = e.touches[0].clientY - this.camera.dragStart.y;
        this.camera.targetX = this.camera.x;
        this.camera.targetY = this.camera.y;
      } else if (e.touches.length === 2) {
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (touchDist > 0) {
          const factor = d / touchDist;
          this.setZoom(this.camera.targetZoom * (factor > 1 ? 1.03 : 0.97));
        }
      }
    });

    cvs.addEventListener('touchend', (e) => {
      if (this.camera.isDragging && !this.camera.hasDragged && e.changedTouches.length === 1) {
        this.handleClick(e.changedTouches[0]);
      }
      this.camera.isDragging = false;
    });
  }

  setZoom(val) {
    this.camera.targetZoom = Math.max(0.65, Math.min(1.85, val));
  }

  gridToScreen(gx, gy, elevation = 0) {
    const halfW = (this.tileWidth / 2) * this.camera.zoom;
    const halfH = (this.tileHeight / 2) * this.camera.zoom;
    const sx = this.camera.x + (gx - gy) * halfW;
    const sy = this.camera.y + (gx + gy) * halfH - elevation * this.camera.zoom;
    return { x: sx, y: sy };
  }

  handlePointerMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    let hit = null;
    const sorted = [...this.agents].sort((a, b) => {
      return (b.building.gridX + b.building.gridY) - (a.building.gridX + a.building.gridY);
    });

    for (const agent of sorted) {
      if (this.isPointInsideBuilding(mx, my, agent)) {
        hit = agent;
        break;
      }
    }

    if (this.hoveredAgent !== hit) {
      this.hoveredAgent = hit;
      this.canvas.style.cursor = hit ? 'pointer' : 'grab';
    }
  }

  handleClick(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const sorted = [...this.agents].sort((a, b) => {
      return (b.building.gridX + b.building.gridY) - (a.building.gridX + a.building.gridY);
    });

    for (const agent of sorted) {
      if (this.isPointInsideBuilding(mx, my, agent)) {
        this.focusOnAgent(agent);
        this.onSelectAgent(agent);
        return;
      }
    }
  }

  isPointInsideBuilding(px, py, agent) {
    const b = agent.building;
    const base = this.gridToScreen(b.gridX, b.gridY, 0);
    const top = this.gridToScreen(b.gridX, b.gridY, b.height);
    const w = (this.tileWidth * (b.width || 1.3) * this.camera.zoom) / 2;

    return (
      px >= base.x - w &&
      px <= base.x + w &&
      py >= top.y - 30 * this.camera.zoom &&
      py <= base.y + 20 * this.camera.zoom
    );
  }

  addAgent(agentData) {
    const occupied = new Set(this.agents.map(a => `${a.building.gridX},${a.building.gridY}`));
    let placed = false;
    for (let x = 1; x < this.gridSize - 1; x++) {
      for (let y = 1; y < this.gridSize - 1; y++) {
        if (!occupied.has(`${x},${y}`)) {
          agentData.building.gridX = x;
          agentData.building.gridY = y;
          placed = true;
          break;
        }
      }
      if (placed) break;
    }

    this.agents.push(agentData);
    this.focusOnAgent(agentData);
    this.spawnDataPacket(this.agents[0].id, agentData.id, "Provisioned & Linked to Mesh");
  }

  spawnDataPacket(fromId, toId, taskName) {
    const fromAgent = this.agents.find(a => a.id === fromId);
    const toAgent = this.agents.find(a => a.id === toId);
    if (!fromAgent || !toAgent) return;

    this.activePackets.push({
      fromAgent,
      toAgent,
      taskName: taskName || "Data Sync",
      progress: 0,
      speed: 0.009 + Math.random() * 0.004,
      color: fromAgent.color || '#00e5ff'
    });
  }

  animate() {
    this.time += 0.025;

    // Smooth Camera Interpolation
    if (!this.camera.isDragging) {
      this.camera.x += (this.camera.targetX - this.camera.x) * 0.09;
      this.camera.y += (this.camera.targetY - this.camera.y) * 0.09;
      this.camera.zoom += (this.camera.targetZoom - this.camera.zoom) * 0.09;
    }

    this.render();

    // Trigger intermittent packet transmissions
    if (Date.now() - this.lastPacketSpawn > 4500 && this.agents.length >= 2) {
      this.lastPacketSpawn = Date.now();
      const p = this.pipelines[Math.floor(Math.random() * this.pipelines.length)];
      if (p) {
        this.spawnDataPacket(p.from, p.to, p.label);
      }
    }

    this.animationFrameId = requestAnimationFrame(() => this.animate());
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.displayWidth, this.displayHeight);

    // 0. Atmospheric Cybernetic Glow
    this.renderBackdropAtmosphere(ctx);

    // 1. Digital Grid & Ground Planes
    this.renderGroundGrid(ctx);

    // 2. Road Telemetry & Traffic Pulses
    this.renderTraffic(ctx);

    // 3. Subterranean Telemetry Interconnects
    this.renderInterconnects(ctx);

    // 4. Architectural Skyscrapers (Depth Sorted)
    this.renderBuildings(ctx);

    // 5. High-Speed Fiber-Optic Laser Arcs
    this.renderLaserArcs(ctx);

    // 6. Professional Telemetry HUD Overlays
    this.renderHUDOverlays(ctx);
  }

  renderBackdropAtmosphere(ctx) {
    const cx = this.displayWidth / 2;
    const cy = this.displayHeight / 2;
    const radius = Math.max(this.displayWidth, this.displayHeight) * 0.7;

    const bgGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, radius);
    bgGrad.addColorStop(0, 'rgba(0, 229, 255, 0.04)');
    bgGrad.addColorStop(0.35, 'rgba(139, 92, 246, 0.025)');
    bgGrad.addColorStop(0.7, 'rgba(6, 8, 14, 0.95)');
    bgGrad.addColorStop(1, '#05070c');

    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.displayWidth, this.displayHeight);
  }

  renderGroundGrid(ctx) {
    const halfW = (this.tileWidth / 2) * this.camera.zoom;
    const halfH = (this.tileHeight / 2) * this.camera.zoom;

    for (let gx = 0; gx < this.gridSize; gx++) {
      for (let gy = 0; gy < this.gridSize; gy++) {
        const pt = this.gridToScreen(gx, gy, 0);
        const isRoad = (gx === 0 || gx === 4 || gy === 0 || gy === 4);
        const isIntersection = (gx === 0 || gx === 4) && (gy === 0 || gy === 4);

        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x + halfW, pt.y + halfH);
        ctx.lineTo(pt.x, pt.y + halfH * 2);
        ctx.lineTo(pt.x - halfW, pt.y + halfH);
        ctx.closePath();

        if (isRoad) {
          ctx.fillStyle = '#080b13';
          ctx.fill();
          ctx.strokeStyle = '#121826';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Dotted centerline
          if (!isIntersection) {
            ctx.beginPath();
            ctx.moveTo(pt.x, pt.y + halfH * 0.35);
            ctx.lineTo(pt.x, pt.y + halfH * 1.65);
            ctx.strokeStyle = 'rgba(0, 229, 255, 0.16)';
            ctx.setLineDash([3, 6]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        } else {
          // Architectural Lot Plate
          ctx.fillStyle = '#06080e';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Corner micro-markers
          ctx.fillStyle = 'rgba(0, 229, 255, 0.22)';
          ctx.fillRect(pt.x - 1, pt.y + halfH - 1, 2, 2);
        }
      }
    }
  }

  renderTraffic(ctx) {
    for (const p of this.trafficParticles) {
      p.progress += p.speed;
      if (p.progress >= 1) p.progress = 0;

      let gx, gy;
      if (p.axis === 'x') {
        gx = p.progress * this.gridSize;
        gy = p.lane;
      } else {
        gx = p.lane;
        gy = p.progress * this.gridSize;
      }

      const pt = this.gridToScreen(gx, gy, 0);
      const halfH = (this.tileHeight / 2) * this.camera.zoom;

      ctx.beginPath();
      ctx.arc(pt.x, pt.y + halfH, 2.2 * this.camera.zoom, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  renderInterconnects(ctx) {
    for (const p of this.pipelines) {
      const fromAgent = this.agents.find(a => a.id === p.from);
      const toAgent = this.agents.find(a => a.id === p.to);
      if (!fromAgent || !toAgent) continue;

      const p1 = this.gridToScreen(fromAgent.building.gridX, fromAgent.building.gridY, 0);
      const p2 = this.gridToScreen(toAgent.building.gridX, toAgent.building.gridY, 0);

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y + 16 * this.camera.zoom);
      ctx.lineTo(p2.x, p2.y + 16 * this.camera.zoom);
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.18)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  renderBuildings(ctx) {
    const sorted = [...this.agents].sort((a, b) => {
      return (a.building.gridX + a.building.gridY) - (b.building.gridX + b.building.gridY);
    });

    for (const agent of sorted) {
      this.drawModernSkyscraper(ctx, agent);
    }
  }

  drawModernSkyscraper(ctx, agent) {
    const b = agent.building;
    const isHovered = this.hoveredAgent === agent;
    const isSelected = this.selectedAgent === agent;

    const base = this.gridToScreen(b.gridX, b.gridY, 0);
    const h = b.height * this.camera.zoom;
    const w = (this.tileWidth * 0.44 * (b.width || 1.3)) * this.camera.zoom;
    const depthH = (this.tileHeight * 0.44 * (b.width || 1.3)) * this.camera.zoom;

    const roofCenter = { x: base.x, y: base.y - h };
    const accent = agent.color || '#00e5ff';

    // 1. Shading & Ambient Obsidian Glass
    let leftFace = isHovered || isSelected ? '#161c30' : '#0e1220';
    let rightFace = isHovered || isSelected ? '#0e1222' : '#080a13';
    let topFace = isHovered || isSelected ? '#222c4a' : '#13192a';

    // 2. Left Face (Gradient Glass with reflective highlight)
    const gradLeft = ctx.createLinearGradient(roofCenter.x - w, roofCenter.y, base.x, base.y);
    gradLeft.addColorStop(0, leftFace);
    gradLeft.addColorStop(1, '#060810');

    ctx.beginPath();
    ctx.moveTo(roofCenter.x, roofCenter.y);
    ctx.lineTo(roofCenter.x - w, roofCenter.y + depthH);
    ctx.lineTo(base.x - w, base.y + depthH);
    ctx.lineTo(base.x, base.y);
    ctx.closePath();
    ctx.fillStyle = gradLeft;
    ctx.fill();
    ctx.strokeStyle = isHovered || isSelected ? accent : 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = isHovered || isSelected ? 1.5 : 1;
    ctx.stroke();

    // Architectural Mullion Lines (Left Face)
    this.drawFacadeMullions(ctx, roofCenter.x - w, roofCenter.y + depthH, base.x, base.y, h, w, depthH, accent, -1);

    // 3. Right Face (Darker Shading)
    const gradRight = ctx.createLinearGradient(roofCenter.x, roofCenter.y, base.x + w, base.y + depthH);
    gradRight.addColorStop(0, rightFace);
    gradRight.addColorStop(1, '#04060c');

    ctx.beginPath();
    ctx.moveTo(roofCenter.x, roofCenter.y);
    ctx.lineTo(roofCenter.x + w, roofCenter.y + depthH);
    ctx.lineTo(base.x + w, base.y + depthH);
    ctx.lineTo(base.x, base.y);
    ctx.closePath();
    ctx.fillStyle = gradRight;
    ctx.fill();
    ctx.strokeStyle = isHovered || isSelected ? accent : 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = isHovered || isSelected ? 1.5 : 1;
    ctx.stroke();

    // Architectural Mullion Lines (Right Face)
    this.drawFacadeMullions(ctx, roofCenter.x, roofCenter.y, base.x + w, base.y + depthH, h, w, depthH, accent, 1);

    // 4. Chamfered Helipad Roof
    ctx.beginPath();
    ctx.moveTo(roofCenter.x, roofCenter.y - depthH);
    ctx.lineTo(roofCenter.x + w, roofCenter.y);
    ctx.lineTo(roofCenter.x, roofCenter.y + depthH);
    ctx.lineTo(roofCenter.x - w, roofCenter.y);
    ctx.closePath();
    ctx.fillStyle = topFace;
    ctx.fill();
    ctx.strokeStyle = isHovered || isSelected ? accent : 'rgba(0, 229, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Inner Helipad Decal
    ctx.beginPath();
    ctx.ellipse(roofCenter.x, roofCenter.y, w * 0.55, depthH * 0.55, 0, 0, Math.PI * 2);
    ctx.strokeStyle = isHovered || isSelected ? accent : 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 5. Communications Spire / Antenna
    const antH = 36 * this.camera.zoom;
    ctx.beginPath();
    ctx.moveTo(roofCenter.x, roofCenter.y);
    ctx.lineTo(roofCenter.x, roofCenter.y - antH);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Aeronautical Status Beacon
    const beaconY = roofCenter.y - antH;
    let beaconColor = '#10b981'; // Green (Working)
    if (agent.status === 'needs_approval') beaconColor = '#f59e0b'; // Amber (Approval Gate)
    if (agent.status === 'idle') beaconColor = '#64748b'; // Grey (Idle)

    // Pulsing Outer Ring
    const pulseRad = (4 + Math.sin(this.time * 5) * 2) * this.camera.zoom;
    ctx.beginPath();
    ctx.arc(roofCenter.x, beaconY, pulseRad + 3, 0, Math.PI * 2);
    ctx.strokeStyle = beaconColor;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.45;
    ctx.stroke();
    ctx.globalAlpha = 1.0;

    // Solid Core with Neon Bloom
    ctx.beginPath();
    ctx.arc(roofCenter.x, beaconY, 3.5 * this.camera.zoom, 0, Math.PI * 2);
    ctx.fillStyle = beaconColor;
    ctx.shadowColor = beaconColor;
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Selection Holographic Corner Brackets
    if (isSelected || isHovered) {
      this.drawHoloBrackets(ctx, roofCenter.x, roofCenter.y, w, depthH, h, accent);
    }
  }

  drawFacadeMullions(ctx, startX, startY, endX, endY, height, width, depthH, color, side) {
    const floors = Math.floor(height / (16 * this.camera.zoom));
    const winW = 3.2 * this.camera.zoom;
    const winH = 7 * this.camera.zoom;

    ctx.fillStyle = color;

    for (let f = 1; f < floors; f++) {
      const floorY = startY + (f * 16 * this.camera.zoom) - height;
      if (floorY > startY) continue;

      for (let c = 1; c <= 3; c++) {
        const seed = Math.sin(f * 17 + c * 11 + (side > 0 ? 5 : 2));
        if (seed > 0.05) {
          ctx.globalAlpha = 0.3 + Math.sin(this.time * 2 + f) * 0.2;
          const wx = startX + (c * (width / 4)) * side;
          const wy = floorY + (c * (depthH / 4));
          ctx.fillRect(wx - winW / 2, wy, winW, winH);
        }
      }
    }
    ctx.globalAlpha = 1.0;
  }

  drawHoloBrackets(ctx, cx, cy, w, depthH, h, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    const pad = 14 * this.camera.zoom;

    // Top-left corner
    ctx.beginPath();
    ctx.moveTo(cx - w - pad, cy - pad);
    ctx.lineTo(cx - w - pad + 12, cy - pad);
    ctx.moveTo(cx - w - pad, cy - pad);
    ctx.lineTo(cx - w - pad, cy - pad + 12);
    ctx.stroke();

    // Top-right corner
    ctx.beginPath();
    ctx.moveTo(cx + w + pad, cy - pad);
    ctx.lineTo(cx + w + pad - 12, cy - pad);
    ctx.moveTo(cx + w + pad, cy - pad);
    ctx.lineTo(cx + w + pad, cy - pad + 12);
    ctx.stroke();
  }

  renderLaserArcs(ctx) {
    for (let i = this.activePackets.length - 1; i >= 0; i--) {
      const pkt = this.activePackets[i];
      pkt.progress += pkt.speed;

      const p1 = this.gridToScreen(pkt.fromAgent.building.gridX, pkt.fromAgent.building.gridY, pkt.fromAgent.building.height + 28);
      const p2 = this.gridToScreen(pkt.toAgent.building.gridX, pkt.toAgent.building.gridY, pkt.toAgent.building.height + 28);

      const midX = (p1.x + p2.x) / 2;
      const midY = Math.min(p1.y, p2.y) - 70 * this.camera.zoom;

      // Laser Arc Path
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.quadraticCurveTo(midX, midY, p2.x, p2.y);
      ctx.strokeStyle = pkt.color;
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = 0.3;
      ctx.stroke();

      // Current Particle Position
      const t = pkt.progress;
      const qx = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * midX + t * t * p2.x;
      const qy = (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * midY + t * t * p2.y;

      ctx.globalAlpha = 1.0;
      ctx.beginPath();
      ctx.arc(qx, qy, 4.5 * this.camera.zoom, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = pkt.color;
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.shadowBlur = 0;

      if (pkt.progress >= 1.0) {
        this.activePackets.splice(i, 1);
        if (window.onPacketDelivered) {
          window.onPacketDelivered(pkt);
        }
      }
    }
  }

  renderHUDOverlays(ctx) {
    for (const agent of this.agents) {
      const b = agent.building;
      const roofPos = this.gridToScreen(b.gridX, b.gridY, b.height + 42);
      const isSelected = this.selectedAgent === agent;
      const isHovered = this.hoveredAgent === agent;

      const codeText = agent.code || 'CW';
      const nameText = agent.name.toUpperCase();
      const domainText = agent.subdomain || `${agent.name.toLowerCase()}.aicoworker.si`;

      ctx.font = `700 ${Math.max(10, 11 * this.camera.zoom)}px 'JetBrains Mono', monospace`;
      const title = `${codeText} // ${nameText}`;
      const titleWidth = ctx.measureText(title).width;

      const cardW = Math.max(126, titleWidth + 36 * this.camera.zoom);
      const cardH = 36 * this.camera.zoom;
      const bx = roofPos.x - cardW / 2;
      const by = roofPos.y - cardH / 2;

      // Card Background (Frosted Obsidian Glass)
      ctx.fillStyle = isSelected 
        ? 'rgba(0, 229, 255, 0.18)' 
        : (isHovered ? 'rgba(16, 21, 38, 0.96)' : 'rgba(9, 12, 20, 0.88)');
      
      ctx.strokeStyle = isSelected 
        ? '#00e5ff' 
        : (isHovered ? (agent.color || '#00e5ff') : 'rgba(255, 255, 255, 0.12)');
      ctx.lineWidth = isSelected ? 1.6 : 1;

      ctx.beginPath();
      ctx.roundRect(bx, by, cardW, cardH, 6 * this.camera.zoom);
      ctx.fill();
      ctx.stroke();

      // Micro Status Dot
      let statusColor = '#10b981';
      if (agent.status === 'needs_approval') statusColor = '#f59e0b';
      if (agent.status === 'idle') statusColor = '#64748b';

      ctx.beginPath();
      ctx.arc(bx + 12 * this.camera.zoom, by + 13 * this.camera.zoom, 3.2 * this.camera.zoom, 0, Math.PI * 2);
      ctx.fillStyle = statusColor;
      ctx.fill();

      // Top Title (Code // Name)
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, bx + 22 * this.camera.zoom, by + 13 * this.camera.zoom);

      // Bottom Domain Subtitle
      ctx.font = `500 ${Math.max(8, 8.5 * this.camera.zoom)}px 'JetBrains Mono', monospace`;
      ctx.fillStyle = isSelected ? '#00e5ff' : 'rgba(255, 255, 255, 0.55)';
      ctx.fillText(domainText, bx + 11 * this.camera.zoom, by + 26 * this.camera.zoom);
    }
  }

  destroy() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { AgentCityEngine };
}
