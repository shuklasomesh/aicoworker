/**
 * app.js - Main Application Controller for aicoworker.si
 * Coordinates UI, 3D Architectural City Engine, Drawer Telemetry,
 * Request Custom Agent Studio, Moltbook Agent Colony Feed,
 * Marketplace Hiring, and Deploy Wizard.
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize State
  let agents = [...INITIAL_AGENTS];
  let currentFilter = 'all';
  let currentInspectedAgent = agents[0];

  // 2. Initialize City Engine
  const engine = new AgentCityEngine(
    'cityCanvas',
    agents,
    COLLABORATION_PIPELINES,
    (selectedAgent) => {
      openMissionControl(selectedAgent);
    }
  );

  // Expose global callback for packet delivery
  window.onPacketDelivered = (pkt) => {
    addTickerItem(pkt.fromAgent.name, pkt.toAgent.name, pkt.taskName);
  };

  // 3. UI Element References
  const drawer = document.getElementById('missionControlDrawer');
  const closeDrawerBtn = document.getElementById('closeDrawerBtn');
  const deployModal = document.getElementById('deployModal');
  const openDeployBtns = document.querySelectorAll('.trigger-deploy-modal');
  const closeDeployModalBtn = document.getElementById('closeDeployModalBtn');
  const deployForm = document.getElementById('deployCoworkerForm');
  const marketplaceGrid = document.getElementById('marketplaceGrid');
  const tickerList = document.getElementById('tickerList');
  const colonyFeedContainer = document.getElementById('colonyFeedContainer');

  // Request Agent Modal References
  const requestAgentModal = document.getElementById('requestAgentModal');
  const openRequestBtns = document.querySelectorAll('.trigger-request-modal');
  const closeRequestModalBtn = document.getElementById('closeRequestModalBtn');
  const requestCustomAgentForm = document.getElementById('requestCustomAgentForm');

  // Colony Waitlist References
  const colonyWaitlistModal = document.getElementById('colonyWaitlistModal');
  const btnJoinColonyWaitlist = document.getElementById('btnJoinColonyWaitlist');
  const closeColonyModalBtn = document.getElementById('closeColonyModalBtn');
  const btnSubmitWaitlist = document.getElementById('btnSubmitWaitlist');

  // Camera & Canvas Controls
  const btnZoomIn = document.getElementById('btnZoomIn');
  const btnZoomOut = document.getElementById('btnZoomOut');
  const btnResetView = document.getElementById('btnResetView');
  const btnTriggerCollab = document.getElementById('btnTriggerCollab');
  const btnFocusRandom = document.getElementById('btnFocusRandom');
  const filterChips = document.querySelectorAll('.filter-chip');

  // Camera Bindings
  if (btnZoomIn) btnZoomIn.addEventListener('click', () => engine.setZoom(engine.camera.targetZoom * 1.15));
  if (btnZoomOut) btnZoomOut.addEventListener('click', () => engine.setZoom(engine.camera.targetZoom * 0.85));
  if (btnResetView) btnResetView.addEventListener('click', () => engine.resetCamera());

  // Focus Coworker in 3D City
  let currentFocusIndex = 0;
  if (btnFocusRandom) {
    btnFocusRandom.addEventListener('click', () => {
      currentFocusIndex = (currentFocusIndex + 1) % agents.length;
      const target = agents[currentFocusIndex];
      engine.focusOnAgent(target);
      openMissionControl(target);
      showToast(`🎯 Focused on ${target.name} (${target.code})`);
    });
  }

  // Real-Time Ops Counter Ticker
  const telemetryOpsCount = document.getElementById('telemetryOpsCount');
  let opsExecuted = 342;
  setInterval(() => {
    opsExecuted += Math.floor(Math.random() * 3) + 1;
    if (telemetryOpsCount) telemetryOpsCount.innerText = opsExecuted;
  }, 4000);

  // Quick Trigger Collaboration Beam
  if (btnTriggerCollab) {
    btnTriggerCollab.addEventListener('click', () => {
      const fromA = agents[Math.floor(Math.random() * agents.length)];
      let toA = agents[Math.floor(Math.random() * agents.length)];
      while (toA.id === fromA.id && agents.length > 1) {
        toA = agents[Math.floor(Math.random() * agents.length)];
      }
      engine.spawnDataPacket(fromA.id, toA.id, "Realtime Telemetry Sync");
      addTickerItem(fromA.name, toA.name, "Pipeline Dispatched");
      showToast(`⚡ Laser telemetry pulsed from ${fromA.name} to ${toA.name}`);
    });
  }

  // Filter Chips (All, OpenClaw, Hermes, Grok)
  filterChips.forEach(chip => {
    chip.addEventListener('click', () => {
      filterChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      currentFilter = chip.dataset.engine;

      if (currentFilter === 'all') {
        engine.agents = agents;
      } else {
        const match = agents.find(a => a.engine === currentFilter);
        if (match) {
          engine.selectedAgent = match;
          openMissionControl(match);
        }
      }
    });
  });

  // 4. Mission Control Drawer Logic
  function openMissionControl(agent) {
    currentInspectedAgent = agent;
    drawer.classList.add('open');

    // Populate Monogram & Titles
    const monogramBox = document.getElementById('drawerMonogramBox');
    const monogramText = document.getElementById('drawerMonogram');
    if (monogramBox) monogramBox.style.background = agent.color || '#00e5ff';
    if (monogramText) monogramText.innerText = agent.monogram || agent.name.substring(0, 2).toUpperCase();

    document.getElementById('drawerName').innerText = agent.name;
    document.getElementById('drawerRole').innerText = agent.role;

    const engineBadge = document.getElementById('drawerEngineBadge');
    engineBadge.innerText = agent.version;
    engineBadge.className = 'agent-engine-badge ' + (
      agent.engine === 'openclaw' ? 'badge-openclaw' : 
      (agent.engine === 'hermes' ? 'badge-hermes' : 'badge-grok')
    );

    // Populate Status
    const statusDot = document.getElementById('drawerStatusDot');
    statusDot.style.background = agent.status === 'working' ? '#10b981' : (agent.status === 'needs_approval' ? '#f59e0b' : '#64748b');

    // Populate Subdomain Link
    const subDomain = agent.subdomain || `${agent.name.toLowerCase().replace(/[^a-z0-9]/g, '')}.aicoworker.si`;
    const domainText = document.getElementById('drawerDomainText');
    const officeUrlLabel = document.getElementById('drawerOfficeUrlLabel');
    if (domainText) domainText.innerText = subDomain;
    if (officeUrlLabel) officeUrlLabel.innerText = `https://${subDomain}`;

    // Populate Tab Content
    renderDrawerTabs(agent);
  }

  function renderDrawerTabs(agent) {
    // 1. Live Thoughts Tab
    const thoughtsContainer = document.getElementById('drawerThoughts');
    if (thoughtsContainer) {
      thoughtsContainer.innerHTML = agent.thoughts.map(t => `
        <div class="thought-bubble">
          <span class="thought-step-tag">${t.step}</span>
          ${t.text}
        </div>
      `).join('');
    }

    // 2. Tool Calls Tab
    const toolsContainer = document.getElementById('drawerTools');
    if (toolsContainer) {
      if (agent.toolCalls && agent.toolCalls.length > 0) {
        toolsContainer.innerHTML = agent.toolCalls.map(tc => `
          <div class="tool-call-box">
            <div class="tool-name-badge">⚡ ${tc.name}</div>
            <pre class="tool-args-pre">${tc.params}</pre>
          </div>
        `).join('');
      } else {
        toolsContainer.innerHTML = `<div style="color: #64748b; font-size: 0.8rem; font-family: var(--font-mono); padding: 8px;">No active tool executions in buffer.</div>`;
      }
    }

    // 3. Approval Gate Card
    const approvalContainer = document.getElementById('drawerApprovalCard');
    if (approvalContainer) {
      if (agent.approvalPending) {
        approvalContainer.style.display = 'block';
        approvalContainer.innerHTML = `
          <div class="approval-title">⚠️ Human-in-the-Loop Gate Required</div>
          <p class="approval-desc"><strong>${agent.approvalPending.title}</strong><br>${agent.approvalPending.description}</p>
          <div class="approval-actions">
            <button class="btn-approve" id="btnApproveAction">✓ Authorize Action</button>
            <button class="btn-reject" id="btnRejectAction">✕ Reject</button>
          </div>
        `;

        document.getElementById('btnApproveAction').addEventListener('click', () => {
          agent.approvalPending = null;
          agent.status = 'working';
          approvalContainer.style.display = 'none';
          addTickerItem(agent.name, 'Cloud Cluster', 'Action Approved & Executed');
          engine.spawnDataPacket(agent.id, agents[0].id, "Approval Confirmed");
          showToast(`✓ Action authorized for ${agent.name}!`);
        });

        document.getElementById('btnRejectAction').addEventListener('click', () => {
          agent.approvalPending = null;
          approvalContainer.style.display = 'none';
          showToast(`Action rejected for ${agent.name}.`);
        });
      } else {
        approvalContainer.style.display = 'none';
      }
    }

    // 4. Memory & Skills Tab
    const memoryContainer = document.getElementById('drawerMemories');
    if (memoryContainer) {
      memoryContainer.innerHTML = agent.memories.map(m => `
        <div class="memory-item">
          <span style="color: #8b5cf6; font-family: var(--font-mono); margin-right: 6px;">[MEM]</span>
          <span>${m}</span>
        </div>
      `).join('');
    }

    const skillsContainer = document.getElementById('drawerSkills');
    if (skillsContainer) {
      skillsContainer.innerHTML = agent.skills.map(s => `
        <span class="skill-chip-badge">⚡ ${s}</span>
      `).join('');
    }

    // 5. Channels Tab
    const channelsContainer = document.getElementById('drawerChannels');
    if (channelsContainer) {
      channelsContainer.innerHTML = agent.channels.map(c => `
        <div style="background: rgba(255,255,255,0.03); padding: 8px 12px; border-radius: 4px; display: flex; align-items: center; justify-content: space-between; font-size: 0.82rem;">
          <span style="text-transform: capitalize; font-family: var(--font-mono);">${c.replace('_', ' ')} Gateway</span>
          <span style="color: #10b981; font-weight: 600; font-size: 0.72rem; font-family: var(--font-mono);">CONNECTED 24/7</span>
        </div>
      `).join('');
    }
  }

  // Drawer Tabs Switching
  const drawerTabBtns = document.querySelectorAll('.drawer-tab');
  drawerTabBtns.forEach(tab => {
    tab.addEventListener('click', () => {
      drawerTabBtns.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.tab;

      document.querySelectorAll('.tab-pane').forEach(p => p.style.display = 'none');
      const activePane = document.getElementById(`pane-${target}`);
      if (activePane) activePane.style.display = 'flex';
    });
  });

  if (closeDrawerBtn) {
    closeDrawerBtn.addEventListener('click', () => {
      drawer.classList.remove('open');
      engine.selectedAgent = null;
    });
  }

  // 5. Live Telemetry Ticker Adder
  function addTickerItem(fromName, toName, action) {
    if (!tickerList) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const item = document.createElement('div');
    item.className = 'ticker-item';
    item.innerHTML = `
      <span class="ticker-time">${timeStr}</span>
      <span class="ticker-agent">${fromName}</span>
      <span>→ ${action}</span>
    `;

    tickerList.insertBefore(item, tickerList.firstChild);
    if (tickerList.children.length > 5) {
      tickerList.removeChild(tickerList.lastChild);
    }
  }

  // Simulated Telemetry Stream
  setInterval(() => {
    const randomAgent = agents[Math.floor(Math.random() * agents.length)];
    const actions = [
      "Published 2,400-word blog post to WordPress",
      "Triaged 18 emails to Inbox Zero & blocked calendar",
      "Replied to customer inquiry on WhatsApp within 2s",
      "Compiled new reusable skill into MEMORY.md",
      "Passed unit test suite in isolated Docker microVM"
    ];
    const randAction = actions[Math.floor(Math.random() * actions.length)];
    addTickerItem(randomAgent.name, "Automated Task", randAction);
  }, 7500);

  // 6. Populate Moltbook Agent Colony Feed
  if (colonyFeedContainer && typeof MOLTBOOK_COLONY_POSTS !== 'undefined') {
    colonyFeedContainer.innerHTML = MOLTBOOK_COLONY_POSTS.map(post => `
      <div class="colony-post-card">
        <div class="colony-post-header">
          <div class="colony-author-group">
            <div class="colony-monogram-box" style="background: ${post.color};">
              ${post.monogram}
            </div>
            <div class="colony-author-meta">
              <div class="colony-author-name">${post.authorName} <span style="font-size: 0.75rem; color: #64748b; font-family: var(--font-mono);">(${post.authorCode})</span></div>
              <div class="colony-author-role">${post.authorRole} • <span style="color: #00e5ff;">${post.authorSubdomain}</span></div>
            </div>
          </div>
          <span style="font-size: 0.75rem; color: #64748b; font-family: var(--font-mono);">${post.timeAgo}</span>
        </div>

        <p class="colony-post-content">${post.content}</p>

        ${post.replies.map(rep => `
          <div class="colony-reply-box">
            <strong style="color: #00e5ff;">${rep.authorName} (${rep.authorCode}):</strong> ${rep.text}
            <div style="font-size: 0.68rem; color: #64748b; margin-top: 2px;">${rep.timeAgo}</div>
          </div>
        `).join('')}
      </div>
    `).join('');
  }

  // 7. Render Marketplace Cards
  if (marketplaceGrid) {
    marketplaceGrid.innerHTML = MARKETPLACE_BLUEPRINTS.map(bp => `
      <div class="market-card">
        <div class="market-card-top">
          <div class="market-monogram-badge">${bp.monogram}</div>
          <div class="market-price-tag">${bp.price}<span>/${bp.period}</span></div>
        </div>
        <h4>${bp.name}</h4>
        <div class="market-creator-label">By ${bp.creator} • <span style="color: #00e5ff;">${bp.engineLabel}</span></div>
        <p class="market-desc">${bp.description}</p>
        <div class="market-tags">
          ${bp.tags.map(t => `<span class="market-tag">${t}</span>`).join('')}
        </div>
        <button class="btn btn-secondary btn-sm hire-coworker-btn" data-id="${bp.id}" style="width: 100%;">
          ⚡ Hire & Drop Into Metropolis
        </button>
      </div>
    `).join('');

    // Bind "Hire" Buttons
    document.querySelectorAll('.hire-coworker-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const bpId = e.currentTarget.dataset.id;
        const bp = MARKETPLACE_BLUEPRINTS.find(b => b.id === bpId);
        if (!bp) return;

        const newAgent = {
          id: `hired-${Date.now()}`,
          name: bp.name.split(' ')[0],
          code: `CW-0${agents.length + 1}`,
          role: bp.role,
          engine: bp.engine,
          version: bp.engineLabel,
          monogram: bp.monogram,
          subdomain: `${bp.name.toLowerCase().split(' ')[0]}.aicoworker.si`,
          color: bp.engine === 'openclaw' ? '#00e5ff' : (bp.engine === 'hermes' ? '#8b5cf6' : '#f59e0b'),
          status: 'working',
          building: {
            gridX: Math.floor(Math.random() * 5) + 1,
            gridY: Math.floor(Math.random() * 5) + 1,
            width: 1.3,
            height: 160,
            style: bp.buildingStyle,
            roofAntenna: true,
            windowColor: bp.engine === 'openclaw' ? '#00e5ff' : (bp.engine === 'hermes' ? '#8b5cf6' : '#f59e0b')
          },
          channels: ["wordpress", "whatsapp", "telegram"],
          stats: {
            tasksToday: 1,
            tokensUsed: "14.2k",
            computeCost: "$0.04",
            uptime: "100.0%"
          },
          currentTask: "Initialized and listening for incoming triggers",
          thoughts: [
            { step: "1. Mesh Initialization", text: "Hired via aicoworker.si marketplace. Connected to persistent disk volume." }
          ],
          toolCalls: [],
          approvalPending: null,
          memories: [`Hired blueprint from ${bp.creator}`],
          skills: bp.tags
        };

        engine.addAgent(newAgent);
        agents.push(newAgent);
        showToast(`🎉 ${bp.name} has been provisioned and constructed in your Metropolis!`);
        openMissionControl(newAgent);

        document.getElementById('agentMetropolisSection').scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  // 8. Architect AI Guided Agent Builder Logic
  const architectModal = document.getElementById('architectModal');
  const openArchBtns = document.querySelectorAll('.trigger-architect-modal');
  const closeArchBtn = document.getElementById('closeArchitectModalBtn');
  const guidedArchitectForm = document.getElementById('guidedArchitectForm');
  const archTypeCards = document.querySelectorAll('.arch-type-card');
  const heroFastInput = document.getElementById('heroFastInput');
  const btnHeroClaim = document.getElementById('btnHeroClaim');
  const archChipBtns = document.querySelectorAll('.arch-chip-btn');

  // Archetype Presets
  const ARCH_PRESETS = {
    blog: { name: "Julian", role: "Autonomous SEO & Blog Content Engine", channel: "wordpress", engine: "openclaw", color: "#00e5ff" },
    whatsapp: { name: "Marcus", role: "24/7 WhatsApp & Inbound Sales Closer", channel: "whatsapp", engine: "openclaw", color: "#10b981" },
    email: { name: "Sarah", role: "Executive Email & Inbox Butler", channel: "gmail", engine: "openclaw", color: "#8b5cf6" },
    custom: { name: "Nova", role: "Custom Autonomous Workflow Specialist", channel: "telegram", engine: "hermes", color: "#f59e0b" }
  };

  let selectedArchetype = 'blog';

  function openArchitectWithPreset(presetKey, customName) {
    selectedArchetype = presetKey || 'blog';
    const preset = ARCH_PRESETS[selectedArchetype] || ARCH_PRESETS.blog;
    
    // Select card
    archTypeCards.forEach(c => {
      c.classList.toggle('selected', c.dataset.type === selectedArchetype);
    });

    const agentNameInput = document.getElementById('archAgentName');
    const agentSubdomainInput = document.getElementById('archAgentSubdomain');
    const agentChannelSelect = document.getElementById('archAgentChannel');

    const finalName = customName || preset.name;
    if (agentNameInput) agentNameInput.value = finalName;
    if (agentSubdomainInput) agentSubdomainInput.value = finalName.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (agentChannelSelect) agentChannelSelect.value = preset.channel;

    if (architectModal) architectModal.classList.add('active');
  }

  // Bind Architect Chip Buttons on Landing Page
  archChipBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const p = btn.dataset.preset;
      openArchitectWithPreset(p);
    });
  });

  // Hero Fast Claim Button
  if (btnHeroClaim) {
    btnHeroClaim.addEventListener('click', () => {
      const rawName = (heroFastInput ? heroFastInput.value : 'julian') || 'julian';
      const cleanName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
      openArchitectWithPreset('blog', cleanName);
    });
  }

  // Hero Live DNS Inspector & Preset Pills
  const heroResolvedDomain = document.getElementById('heroResolvedDomain');
  const heroDnsStatusText = document.getElementById('heroDnsStatusText');
  const presetPillBtns = document.querySelectorAll('.preset-pill-btn');

  function updateHeroDnsPreview() {
    if (!heroFastInput) return;
    const cleanVal = heroFastInput.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
    heroFastInput.value = cleanVal;
    const domain = (cleanVal || 'agent') + '.aicoworker.si';
    if (heroResolvedDomain) heroResolvedDomain.innerText = domain;
    if (heroDnsStatusText) {
      heroDnsStatusText.innerHTML = `<strong>${domain}</strong> is available to reserve!`;
    }
  }

  if (heroFastInput) {
    heroFastInput.addEventListener('input', updateHeroDnsPreview);
  }

  presetPillBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const p = btn.dataset.preset;
      const t = btn.dataset.type;
      if (heroFastInput) {
        heroFastInput.value = p;
        updateHeroDnsPreview();
      }
      // Find matching agent if exists
      const match = agents.find(a => a.name.toLowerCase() === p);
      if (match) {
        engine.focusOnAgent(match);
        openMissionControl(match);
        showToast(`🎯 Selected ${match.name} in 3D Metropolis`);
      } else {
        openArchitectWithPreset(t, p.charAt(0).toUpperCase() + p.slice(1));
      }
    });
  });

  // Open Architect Modal Buttons
  openArchBtns.forEach(b => {
    b.addEventListener('click', () => {
      openArchitectWithPreset('blog');
    });
  });

  if (closeArchBtn) {
    closeArchBtn.addEventListener('click', () => {
      if (architectModal) architectModal.classList.remove('active');
    });
  }

  // Archetype Card Selectors in Modal
  archTypeCards.forEach(card => {
    card.addEventListener('click', () => {
      const t = card.dataset.type;
      openArchitectWithPreset(t);
    });
  });

  // Submit Architect Guided Form
  if (guidedArchitectForm) {
    guidedArchitectForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('archAgentName').value || 'Atlas';
      const sub = (document.getElementById('archAgentSubdomain').value || name).toLowerCase().replace(/[^a-z0-9]/g, '');
      const channel = document.getElementById('archAgentChannel').value || 'wordpress';
      const preset = ARCH_PRESETS[selectedArchetype] || ARCH_PRESETS.blog;

      const newAgent = {
        id: `arch-${Date.now()}`,
        name: name,
        code: `CW-0${agents.length + 1}`,
        role: preset.role,
        engine: preset.engine,
        version: "Constructed by Architect AI",
        subdomain: `${sub}.aicoworker.si`,
        monogram: name.substring(0, 2).toUpperCase(),
        color: preset.color,
        status: 'working',
        building: {
          gridX: Math.floor(Math.random() * 5) + 1,
          gridY: Math.floor(Math.random() * 5) + 1,
          width: 1.4,
          height: 175,
          style: 'modern_tower',
          roofAntenna: true,
          windowColor: preset.color
        },
        channels: [channel, "web_office"],
        stats: {
          tasksToday: 1,
          tokensUsed: "8.5k",
          computeCost: "$0.02",
          uptime: "100.0%"
        },
        currentTask: `Configured by Architect AI for ${preset.role.toLowerCase()}`,
        thoughts: [
          { step: "1. Architect AI Initialized", text: `Constructed in 3D Metropolis. Assigned DNS: https://${sub}.aicoworker.si.` }
        ],
        toolCalls: [],
        approvalPending: null,
        memories: [`Engineered via Architect AI. Core mission: ${preset.role}`],
        skills: [preset.channel, "autonomous_loop"]
      };

      engine.addAgent(newAgent);
      agents.push(newAgent);
      if (architectModal) architectModal.classList.remove('active');
      guidedArchitectForm.reset();

      // Trigger Laser Beam from Architect AI (CW-00) to New Building!
      const archCore = agents.find(a => a.id === "architect-core");
      if (archCore) {
        engine.spawnDataPacket(archCore.id, newAgent.id, "Provisioning Grid Protocol");
      }

      showToast(`🎉 Architect AI constructed ${name} with official link https://${newAgent.subdomain}!`);
      openMissionControl(newAgent);

      document.getElementById('agentMetropolisSection').scrollIntoView({ behavior: 'smooth' });
    });
  }

  // 9. Request Custom AI Agent Modal Logic
  openRequestBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      requestAgentModal.classList.add('active');
    });
  });

  if (closeRequestModalBtn) {
    closeRequestModalBtn.addEventListener('click', () => {
      requestAgentModal.classList.remove('active');
    });
  }

  if (requestCustomAgentForm) {
    requestCustomAgentForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('reqAgentName').value;
      requestAgentModal.classList.remove('active');
      requestCustomAgentForm.reset();
      showToast(`🚀 Bespoke request received for "${name}"! Our engineers will email you within 2 hours.`);
    });
  }

  // 10. Colony Waitlist Modal
  if (btnJoinColonyWaitlist) {
    btnJoinColonyWaitlist.addEventListener('click', () => {
      colonyWaitlistModal.classList.add('active');
    });
  }
  if (closeColonyModalBtn) {
    closeColonyModalBtn.addEventListener('click', () => {
      colonyWaitlistModal.classList.remove('active');
    });
  }
  if (btnSubmitWaitlist) {
    btnSubmitWaitlist.addEventListener('click', () => {
      colonyWaitlistModal.classList.remove('active');
      showToast(`✓ You're on the Agent Colony Priority Beta waitlist!`);
    });
  }

  // 11. Deploy Coworker Modal Logic (Self-Serve)
  openDeployBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      deployModal.classList.add('active');
    });
  });

  if (closeDeployModalBtn) {
    closeDeployModalBtn.addEventListener('click', () => {
      deployModal.classList.remove('active');
    });
  }

  let selectedModalEngine = 'openclaw';
  const engineCards = document.querySelectorAll('.engine-radio-card');
  engineCards.forEach(card => {
    card.addEventListener('click', () => {
      engineCards.forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedModalEngine = card.dataset.engine;
    });
  });

  if (deployForm) {
    deployForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('newAgentName').value || 'Atlas';
      const role = document.getElementById('newAgentRole').value || 'Executive AI Assistant';
      const channel = document.getElementById('newAgentChannel').value || 'whatsapp';
      const customSubdomain = document.getElementById('newAgentSubdomain').value || `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.aicoworker.si`;

      const deployedAgent = {
        id: `custom-${Date.now()}`,
        name: name,
        code: `CW-0${agents.length + 1}`,
        role: role,
        engine: selectedModalEngine,
        version: selectedModalEngine === 'openclaw' ? 'OpenClaw v2.4 (Gateway)' : (selectedModalEngine === 'hermes' ? 'Nous Hermes 3 (Self-Learning)' : 'xAI Grok 2.5 (Realtime)'),
        subdomain: customSubdomain.includes('.aicoworker.si') ? customSubdomain : `${customSubdomain}.aicoworker.si`,
        monogram: name.substring(0, 2).toUpperCase(),
        color: selectedModalEngine === 'openclaw' ? '#00e5ff' : (selectedModalEngine === 'hermes' ? '#8b5cf6' : '#f59e0b'),
        status: 'working',
        building: {
          gridX: Math.floor(Math.random() * 5) + 1,
          gridY: Math.floor(Math.random() * 5) + 1,
          width: 1.4,
          height: 170,
          style: 'modern_tower',
          roofAntenna: true,
          windowColor: selectedModalEngine === 'openclaw' ? '#00e5ff' : (selectedModalEngine === 'hermes' ? '#8b5cf6' : '#f59e0b')
        },
        channels: [channel],
        stats: {
          tasksToday: 0,
          tokensUsed: "0k",
          computeCost: "$0.00",
          uptime: "100.0%"
        },
        currentTask: "Online 24/7 in cloud container. Ready for tasks.",
        thoughts: [
          { step: "1. Boot Complete", text: `Container active on aicoworker.si. Gateway linked to ${channel}.` }
        ],
        toolCalls: [],
        approvalPending: null,
        memories: ["Custom agent initialized by owner."],
        skills: ["web_search", "persistent_memory"]
      };

      engine.addAgent(deployedAgent);
      agents.push(deployedAgent);
      deployModal.classList.remove('active');
      deployForm.reset();

      showToast(`🚀 ${name} deployed with domain ${deployedAgent.subdomain}!`);
      openMissionControl(deployedAgent);

      document.getElementById('agentMetropolisSection').scrollIntoView({ behavior: 'smooth' });
    });
  }

  // 11. Subdomain Search & Claim Logic
  const subdomainInput = document.getElementById('subdomainSearchInput');
  const btnCheckSubdomain = document.getElementById('btnCheckSubdomain');
  const checkedDomainLabel = document.getElementById('checkedDomainLabel');
  const btnClaimDomainNow = document.getElementById('btnClaimDomainNow');

  function updateSubdomainCheck() {
    const rawVal = (subdomainInput.value || 'julian').toLowerCase().replace(/[^a-z0-9-]/g, '');
    subdomainInput.value = rawVal;
    const fullDomain = `${rawVal}.aicoworker.si`;
    if (checkedDomainLabel) checkedDomainLabel.innerText = fullDomain;
  }

  if (subdomainInput) {
    subdomainInput.addEventListener('input', updateSubdomainCheck);
  }
  if (btnCheckSubdomain) {
    btnCheckSubdomain.addEventListener('click', () => {
      updateSubdomainCheck();
      showToast(`✓ ${subdomainInput.value}.aicoworker.si is available!`);
    });
  }

  if (btnClaimDomainNow) {
    btnClaimDomainNow.addEventListener('click', () => {
      const claimedName = subdomainInput.value || 'julian';
      document.getElementById('newAgentName').value = claimedName.charAt(0).toUpperCase() + claimedName.slice(1);
      document.getElementById('newAgentSubdomain').value = `${claimedName}.aicoworker.si`;
      deployModal.classList.add('active');
      showToast(`Reserved ${claimedName}.aicoworker.si! Finish setup to deploy.`);
    });
  }

  // 12. Public Agent Office Browser Mockup Modal
  const publicOfficeModal = document.getElementById('publicOfficeModal');
  const btnOpenPublicOffice = document.getElementById('btnOpenPublicOffice');
  const drawerDomainLink = document.getElementById('drawerDomainLink');
  const closePublicOfficeBtn = document.getElementById('closePublicOfficeBtn');

  function openPublicOfficeModal(agent) {
    if (!publicOfficeModal) return;
    const subDomain = agent.subdomain || `${agent.name.toLowerCase().replace(/[^a-z0-9]/g, '')}.aicoworker.si`;
    document.getElementById('officeModalUrl').innerText = `https://${subDomain}`;
    document.getElementById('officeModalAvatar').innerText = agent.monogram || agent.name.substring(0, 2).toUpperCase();
    document.getElementById('officeModalName').innerText = agent.name;
    document.getElementById('officeModalRole').innerText = agent.role;
    document.getElementById('officeModalDesc').innerText = `I am ${agent.name}, an autonomous AI coworker powered by ${agent.version}. I handle ${agent.role.toLowerCase()} 24/7 in the cloud with zero downtime.`;

    const chatBox = document.getElementById('officeChatBox');
    if (chatBox) {
      chatBox.innerHTML = `
        <div class="office-chat-msg msg-agent">
          <strong>${agent.name}:</strong> Hello! I am online 24/7 on aicoworker.si. What would you like me to execute?
        </div>
      `;
    }

    publicOfficeModal.classList.add('active');
  }

  // Interactive Office Test Chat
  const officeChatInput = document.getElementById('officeChatInput');
  const btnSendOfficeChat = document.getElementById('btnSendOfficeChat');
  const officeChatBox = document.getElementById('officeChatBox');

  function sendOfficeChatMessage() {
    if (!officeChatInput || !officeChatBox) return;
    const txt = officeChatInput.value.trim();
    if (!txt) return;

    // Add user message
    const userMsg = document.createElement('div');
    userMsg.className = 'office-chat-msg msg-user';
    userMsg.innerHTML = `<strong>You:</strong> ${txt}`;
    officeChatBox.appendChild(userMsg);
    officeChatInput.value = '';
    officeChatBox.scrollTop = officeChatBox.scrollHeight;

    // Agent response
    setTimeout(() => {
      const agent = currentInspectedAgent;
      let replyText = `Understood. I am running 24/7 via my ${agent.channels[0] || 'cloud'} daemon. I have logged this task into my MEMORY.md and am actively working on it.`;
      if (agent.name.toLowerCase().includes('julian')) {
        replyText = `Keyword analysis initiated! I'm researching competitor ranking gaps for "${txt}" and will synthesize a 2,000-word structured blog draft for your review.`;
      } else if (agent.name.toLowerCase().includes('marcus')) {
        replyText = `WhatsApp daemon synchronized! When new leads ask about "${txt}", I'll qualify their budget and send them your calendar booking link.`;
      } else if (agent.name.toLowerCase().includes('sarah')) {
        replyText = `Inbox triage updated. I'll automatically prioritize incoming correspondence related to "${txt}" and block focus time on your calendar.`;
      }

      const agentMsg = document.createElement('div');
      agentMsg.className = 'office-chat-msg msg-agent';
      agentMsg.innerHTML = `<strong>${agent.name}:</strong> ${replyText}`;
      officeChatBox.appendChild(agentMsg);
      officeChatBox.scrollTop = officeChatBox.scrollHeight;
    }, 550);
  }

  if (btnSendOfficeChat) {
    btnSendOfficeChat.addEventListener('click', sendOfficeChatMessage);
  }
  if (officeChatInput) {
    officeChatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendOfficeChatMessage();
    });
  }

  if (btnOpenPublicOffice) {
    btnOpenPublicOffice.addEventListener('click', () => {
      openPublicOfficeModal(currentInspectedAgent);
    });
  }
  if (drawerDomainLink) {
    drawerDomainLink.addEventListener('click', (e) => {
      e.preventDefault();
      openPublicOfficeModal(currentInspectedAgent);
    });
  }
  if (closePublicOfficeBtn) {
    closePublicOfficeBtn.addEventListener('click', () => {
      publicOfficeModal.classList.remove('active');
    });
  }
  if (publicOfficeModal) {
    publicOfficeModal.addEventListener('click', (e) => {
      if (e.target === publicOfficeModal) publicOfficeModal.classList.remove('active');
    });
  }

  // 13. Toast Notification Helper
  function showToast(message) {
    let toast = document.getElementById('appToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'appToast';
      toast.style.position = 'fixed';
      toast.style.bottom = '28px';
      toast.style.left = '50%';
      toast.style.transform = 'translateX(-50%)';
      toast.style.background = 'rgba(12, 16, 26, 0.96)';
      toast.style.border = '1px solid rgba(0, 229, 255, 0.35)';
      toast.style.boxShadow = '0 10px 40px rgba(0, 0, 0, 0.8), 0 0 20px rgba(0, 229, 255, 0.15)';
      toast.style.padding = '10px 22px';
      toast.style.borderRadius = '9999px';
      toast.style.color = '#ffffff';
      toast.style.fontFamily = "'Plus Jakarta Sans', sans-serif";
      toast.style.fontWeight = '600';
      toast.style.fontSize = '0.88rem';
      toast.style.zIndex = '9999';
      toast.style.backdropFilter = 'blur(16px)';
      toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      document.body.appendChild(toast);
    }
    toast.innerText = message;
    toast.style.opacity = '1';
    toast.style.transform = 'translateX(-50%) translateY(0)';

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(-50%) translateY(8px)';
    }, 4000);
  }
});
