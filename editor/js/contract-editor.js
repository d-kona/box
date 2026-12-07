
document.addEventListener('DOMContentLoaded', function () {
  'use strict';

  if (document.body.classList.contains('mode-viewer')) {
    initDocumentViewer();
    return;
  }
  if (document.body.classList.contains('mode-sign')) {
    initContractSign();
    return;
  }
  if (document.body.classList.contains('mode-terms')) {
    initContractTerms();
    return;
  }

  /* =========================================
      1. Constants & DOM References
      ========================================= */
  const SHEET_WIDTH = 620;
  const SHEET_HEIGHT = 840;
  const TOTAL_PAGES = 4;
  const MIN_FIELD_SIZE = 24;
  const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];

  /* Curated 12-Color Signer Palette (high contrast & distinct hues) */
  const CURATED_SIGNER_COLORS = [
    '#D97706', // 1. 노랑/앰버
    '#2563EB', // 2. 파랑
    '#16A34A', // 3. 초록
    '#9333EA', // 4. 보라
    '#EA580C', // 5. 주황
    '#0D9488', // 6. 청록
    '#DB2777', // 7. 핑크
    '#4F46E5', // 8. 남색
    '#65A30D', // 9. 라임
    '#E11D48', // 10. 로즈
    '#0284C7', // 11. 스카이
    '#B45309'  // 12. 브라운
  ];

  /* Preset overrides to preserve exact initial visual appearance for default 3 signers */
  const PRESET_COLOR_TOKENS = {
    '#D97706': {
      border: '#D97706',
      bg: 'rgba(254, 240, 138, 0.72)',
      bgOpaque: '#FEF08A',
      thumbBg: 'rgba(254, 240, 138, 0.85)',
      text: '#451A03',
      badge: '#92400E'
    },
    '#2563EB': {
      border: '#2563EB',
      bg: 'rgba(191, 219, 254, 0.74)',
      bgOpaque: '#DBEAFE',
      thumbBg: 'rgba(191, 219, 254, 0.85)',
      text: '#1E3A8A',
      badge: '#1D4ED8'
    },
    '#16A34A': {
      border: '#16A34A',
      bg: 'rgba(187, 247, 208, 0.74)',
      bgOpaque: '#DCFCE7',
      thumbBg: 'rgba(187, 247, 208, 0.85)',
      text: '#14532D',
      badge: '#15803D'
    },
    '#64748B': {
      border: '#64748B',
      bg: 'rgba(226, 232, 240, 0.78)',
      bgOpaque: '#E2E8F0',
      thumbBg: 'rgba(226, 232, 240, 0.9)',
      text: '#1E293B',
      badge: '#475569'
    }
  };

  let signers = [
    { id: 'signer1', label: '서명자 1', color: '#D97706', isPre: false },
    { id: 'signer2', label: '서명자 2', color: '#2563EB', isPre: false },
    { id: 'signer3', label: '서명자 3', color: '#16A34A', isPre: false },
    { id: 'pre', label: '사전등록', color: '#64748B', isPre: true }
  ];

  let editingSignerColorId = null;

  const AUTO_FILL_ITEMS = [
    '계약시작일',
    '계약기간',
    '계약종료일',
    '계약체결일',
    '매장개점일',
  ];

  const AUTO_FILL_SAMPLES = {
    '계약시작일': '2026. 11. 24.',
    '계약기간': '2026. 11. 24. ~ 2027. 11. 23.',
    '계약종료일': '2027. 11. 23.',
    '계약체결일': '2026. 11. 24.',
    '위수탁식별': 'CON-2026-0142',
    '회사명': '(주)샘플컴퍼니',
    '대표자명': '홍길동'
  };

  /* Exact Korean Help Copy for All 15 Field Setting Items */
  const HELP_TEXTS = {
    signer: '이 칸을 입력할 서명자를 고릅니다. 서명자마다 칸 색이 다르게 표시됩니다.\n「사전등록」을 고르면 보내기 전에 미리 값을 입력해 둡니다.\n(자동 입력 칸은 선택지 없이 「사전등록」으로 고정입니다.)',
    required: '서명자가 반드시 입력해야 하는 칸입니다.\n문서에 굵은 테두리로 표시됩니다.',
    signType: '서명 또는 도장으로 고정하거나, 서명자가 서명할 때\n직접 고르게 할 수 있습니다.',
    primarySign: '한 서명자에게 서명 칸이 여러 개일 때,\n이 칸을 대표 서명으로 지정합니다.',
    groupName: '같은 페이지에서 그룹명이 같은 체크박스를 하나로 묶습니다.\n대소문자를 구분하며, 서명자에게는 보이지 않습니다.\n영어로 입력하는 것을 권장합니다.\n같은 그룹 중 하나라도 필수 입력을 켜면 그룹 전체가 필수가 되고,\n그중 하나는 반드시 선택해야 합니다.',
    value: '그룹 안에서 이 칸을 구분하는 고유한 값입니다.\n칸마다 따로 지정하며, 서명자에게는 보이지 않고\n결과를 API로 가져올 때 선택된 칸을 구분하는 데 쓰입니다.',
    fieldName: '문서의 칸 안에 [항목명] 형태로 표시되어 서명자에게 보입니다.\n서명자가 칸을 구분할 수 있도록 입력합니다.',
    options: '서명자가 고를 수 있는 항목을 추가합니다.\n개수 제한은 없지만 2개 이상 입력해야 하고, 같은 이름은 쓸 수 없습니다.\n끌어서 순서를 바꿀 수 있고, 필수 입력을 끄면 「선택 안 함」이 목록 맨 위에 자동으로 추가됩니다.',
    inputFormat: '서명자가 입력할 값의 종류를 정합니다.\n텍스트, 숫자, 수, 날짜, 시간, 전화/팩스, 이메일,\n주민등록번호, 사업자번호 중에서 고릅니다.',
    autoWrap: '칸보다 글자가 길면 다음 줄로 넘겨서 표시합니다.',
    textAlign: '칸 안에서 글자가 놓이는 위치를 정합니다.\n가로는 왼쪽 · 가운데 · 오른쪽, 세로는 위쪽 · 가운데 · 아래쪽입니다.',
    fontSize: '칸 안에 표시되는 글자의 크기를 조정합니다.',
    uploadMethod: '서명자가 이미지를 직접 등록하는 방식으로 고정됩니다.\n서명자를 「사전등록」으로 바꾸면 등록 방식을 고를 수 있습니다.',
    autoItem: '서명 화면이나 PDF에서 값이 자동으로 채워지는 항목을 고릅니다.\n서명자는 값을 고칠 수 없습니다.',
    hideBg: '선택한 색으로 문서 글자를 덮습니다.'
  };

  const FIELD_TYPE_TITLES = {
    signature: '서명 칸 설정',
    checkbox: '체크박스 칸 설정',
    select: '셀렉트 박스 칸 설정',
    text: '텍스트 칸 설정',
    image: '이미지 칸 설정',
    auto: '자동 입력 칸 설정'
  };

  const FIELD_TYPE_NAMES = {
    signature: '서명 칸',
    checkbox: '체크박스 칸',
    select: '셀렉트 박스 칸',
    text: '텍스트 칸',
    image: '이미지 칸',
    auto: '자동 입력 칸'
  };

  const btnThemeLight = document.getElementById('btnThemeLight');
  const btnThemeDark = document.getElementById('btnThemeDark');
  const workspaceMain = document.getElementById('workspaceMain');
  const pageListSidebar = document.getElementById('pageListSidebar');
  const pageListScroll = document.getElementById('pageListScroll');
  const btnClosePageList = document.getElementById('btnClosePageList');
  const toolbarTooltipPortal = document.getElementById('toolbarTooltipPortal');
  const canvasScroll = document.getElementById('canvasScroll');
  const pagesStack = document.getElementById('pagesStack');
  const globalMarquee = document.getElementById('globalMarquee');

  const leftDock = document.getElementById('leftDock');
  const rightDock = document.getElementById('rightDock');
  const rightDockButtons = Array.from(rightDock.querySelectorAll('.dock-tile'));
  const dockTooltip = document.getElementById('dockTooltip');

  const rightPopovers = {
    align: document.getElementById('popover-align'),
    size: document.getElementById('popover-size'),
    distribute: document.getElementById('popover-distribute'),
    order: document.getElementById('popover-order')
  };

  const fieldPopover = document.getElementById('fieldPopover');
  const fpTitle = document.getElementById('fpTitle');
  const fpDeleteBtn = document.getElementById('fpDeleteBtn');
  const fpBody = document.getElementById('fpBody');

  const helpTooltipPortal = document.getElementById('helpTooltipPortal');
  const helpTooltipArrow = document.getElementById('helpTooltipArrow');
  const helpTooltipContent = document.getElementById('helpTooltipContent');

  const previewScreen = document.getElementById('previewScreen');
  const btnClosePreview = document.getElementById('btnClosePreview');
  const btnBackToEdit = document.getElementById('btnBackToEdit');
  const pvSignerDropdown = document.getElementById('pvSignerDropdown');
  const pvSignerTrigger = document.getElementById('pvSignerTrigger');
  const pvSignerCurrentSwatch = document.getElementById('pvSignerCurrentSwatch');
  const pvSignerCurrentLabel = document.getElementById('pvSignerCurrentLabel');
  const pvSignerList = document.getElementById('pvSignerList');
  const pvSignerFooter = document.getElementById('pvSignerFooter');
  const pvBannerText = document.getElementById('pvBannerText');
  const pvLegendMineSwatch = document.getElementById('pvLegendMineSwatch');
  const previewCanvasScroll = document.getElementById('previewCanvasScroll');
  const previewPagesStack = document.getElementById('previewPagesStack');
  const btnPvPrevPage = document.getElementById('btnPvPrevPage');
  const btnPvNextPage = document.getElementById('btnPvNextPage');
  const pvPageIndicator = document.getElementById('pvPageIndicator');

  const helpModal = document.getElementById('helpModal');
  const btnCloseHelpModal = document.getElementById('btnCloseHelpModal');
  const helpTabButtons = Array.from(helpModal.querySelectorAll('.help-tab-btn'));
  const helpTabPanels = Array.from(helpModal.querySelectorAll('.help-tab-panel'));

  const subToolbar = document.getElementById('subToolbar');
  const infoBanner = document.getElementById('infoBanner');
  const btnPanelToggle = document.getElementById('btnPanelToggle');
  const zoomSelect = document.getElementById('zoomSelect');
  const btnZoomIn = document.getElementById('btnZoomIn');
  const btnZoomOut = document.getElementById('btnZoomOut');
  const btnUndo = document.getElementById('btnUndo');
  const btnRedo = document.getElementById('btnRedo');
  const btnPrevPage = document.getElementById('btnPrevPage');
  const btnNextPage = document.getElementById('btnNextPage');
  const pageIndicator = document.getElementById('pageIndicator');
  const toastEl = document.getElementById('toast');
  const toastMsgEl = document.getElementById('toastMessage');
  const toastUndoBtn = document.getElementById('toastUndoBtn');

  /* =========================================
      1-1. Theme Switching (Light / Dark)
      ========================================= */
  function applyTheme(theme) {
    const isDark = theme === 'dark';
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    if (btnThemeLight && btnThemeDark) {
      btnThemeLight.classList.toggle('is-active', !isDark);
      btnThemeLight.setAttribute('aria-pressed', String(!isDark));
      btnThemeDark.classList.toggle('is-active', isDark);
      btnThemeDark.setAttribute('aria-pressed', String(isDark));
    }
    try {
      localStorage.setItem('formEditorTheme', isDark ? 'dark' : 'light');
    } catch (err) {
      // ignore storage errors in restricted environments
    }
  }

  if (btnThemeLight) {
    btnThemeLight.addEventListener('click', () => applyTheme('light'));
  }
  if (btnThemeDark) {
    btnThemeDark.addEventListener('click', () => applyTheme('dark'));
  }
  try {
    applyTheme(localStorage.getItem('formEditorTheme') === 'dark' ? 'dark' : 'light');
  } catch (err) {
    applyTheme('light');
  }

  /* =========================================
      2. Application State
      ========================================= */
  let fields = [
    {
      id: 'field-auto-1',
      type: 'auto',
      page: 1,
      x: 132,
      y: 300,
      w: 158,
      h: 28,
      z: 1,
      signer: 'pre',
      required: false,
      autoItem: '계약시작일',
      autoWrap: false,
      alignH: 'left',
      alignV: 'middle',
      fontSize: 15,
      hideBg: false
    },
    {
      id: 'field-sign-1',
      type: 'signature',
      page: 1,
      x: 332,
      y: 518,
      w: 236,
      h: 56,
      z: 2,
      signer: 'signer1',
      required: true,
      signType: 'sign',
      primarySign: false,
      hideBg: false
    },
    {
      id: 'field-sign-2',
      type: 'signature',
      page: 1,
      x: 332,
      y: 592,
      w: 236,
      h: 56,
      z: 3,
      signer: 'signer2',
      required: true,
      signType: 'sign',
      primarySign: false,
      hideBg: false
    },
    {
      id: 'field-chk-1',
      type: 'checkbox',
      page: 1,
      x: 48,
      y: 678,
      w: 30,
      h: 30,
      z: 4,
      signer: 'signer1',
      required: false,
      checked: false,
      groupName: 'agree_privacy',
      value: 'yes',
      hideBg: false
    },
    {
      id: 'field-sign-p3',
      type: 'signature',
      page: 3,
      x: 364,
      y: 656,
      w: 196,
      h: 50,
      z: 5,
      signer: 'signer1',
      required: true,
      signType: 'sign',
      primarySign: false,
      hideBg: false
    }
  ];

  let selectedIds = new Set();
  let currentPage = 1;
  let isPageListOpen = false;
  let currentScale = 1;
  let zoomMode = 'fit';
  let openRightPopoverKey = null;
  let activeHelpKey = null;
  let activeHelpTrigger = null;
  let lastPopoverFieldId = null;
  let nextFieldCounter = 10;

  let historyStack = [];
  let historyIndex = -1;
  let copiedFields = [];
  let pasteOffsetStep = 0;
  let toastTimer = null;
  let arrowNudgeHistoryTimer = null;
  let hasPendingArrowNudge = false;
  let isDraggingOrResizing = false;
  let isProgrammaticScroll = false;

  let previewSignerId = 'signer1';
  let previewCurrentPage = 1;
  let isPreviewProgrammaticScroll = false;

  const pageElements = {}; // pageNum -> { wrapper, sheet, fieldsLayer }

  /* =========================================
      3. Utility Functions & Dynamic Signer Colors
      ========================================= */
  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function hexToRgb(hex) {
    const clean = String(hex || '#2563EB').replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function hslToHex(h, s, l) {
    const sNorm = s / 100;
    const lNorm = l / 100;
    const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = lNorm - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
  }

  function deriveColorTokens(hex) {
    const upper = String(hex || '#2563EB').toUpperCase();
    if (PRESET_COLOR_TOKENS[upper]) return PRESET_COLOR_TOKENS[upper];
    const { r, g, b } = hexToRgb(upper);
    const mix = (c, target, ratio) => Math.round(c * (1 - ratio) + target * ratio);
    const bgOpaque = `rgb(${mix(r, 255, 0.80)}, ${mix(g, 255, 0.80)}, ${mix(b, 255, 0.80)})`;
    const text = `rgb(${mix(r, 0, 0.52)}, ${mix(g, 0, 0.52)}, ${mix(b, 0, 0.52)})`;
    const badge = `rgb(${mix(r, 0, 0.25)}, ${mix(g, 0, 0.25)}, ${mix(b, 0, 0.25)})`;
    return {
      border: upper,
      bg: `rgba(${r}, ${g}, ${b}, 0.22)`,
      bgOpaque,
      thumbBg: `rgba(${r}, ${g}, ${b}, 0.34)`,
      text,
      badge
    };
  }

  function generateNextSignerColor() {
    const usedColors = new Set(signers.map((s) => s.color.toUpperCase()));
    for (const hex of CURATED_SIGNER_COLORS) {
      if (!usedColors.has(hex.toUpperCase())) return hex.toUpperCase();
    }
    const nonPreCount = signers.filter((s) => !s.isPre).length;
    const hue = Math.round((nonPreCount * 137.508) % 360);
    return hslToHex(hue, 72, 44);
  }

  function getSignerObj(signerId) {
    return signers.find((s) => s.id === signerId) || signers[0];
  }

  function getSignerColorTokens(signerId) {
    return deriveColorTokens(getSignerObj(signerId).color);
  }

  function applySignerCssVars(el, signerId) {
    const tokens = getSignerColorTokens(signerId);
    el.style.setProperty('--signer-bg', tokens.bg);
    el.style.setProperty('--signer-bg-opaque', tokens.bgOpaque);
    el.style.setProperty('--signer-border', tokens.border);
    el.style.setProperty('--signer-text', tokens.text);
    el.style.setProperty('--signer-badge', tokens.badge);
  }

  function getFieldById(id) {
    return fields.find((f) => f.id === id) || null;
  }

  function getSelectedFields() {
    return fields.filter((f) => selectedIds.has(f.id));
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function showToast(message, options = {}) {
    toastMsgEl.textContent = message;
    if (options.showUndo) {
      toastUndoBtn.style.display = 'inline-block';
    } else {
      toastUndoBtn.style.display = 'none';
    }
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, options.duration || 2600);
  }

  /* =========================================
      4. Undo / Redo History
      ========================================= */
  function pushHistory() {
    const snapshot = deepClone(fields);
    if (historyIndex < historyStack.length - 1) {
      historyStack = historyStack.slice(0, historyIndex + 1);
    }
    historyStack.push(snapshot);
    if (historyStack.length > 50) {
      historyStack.shift();
    } else {
      historyIndex++;
    }
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    btnUndo.disabled = historyIndex <= 0;
    btnRedo.disabled = historyIndex >= historyStack.length - 1;
  }

  function undo() {
    if (historyIndex <= 0) return;
    historyIndex--;
    fields = deepClone(historyStack[historyIndex]);
    selectedIds.forEach((id) => {
      if (!getFieldById(id)) selectedIds.delete(id);
    });
    renderAllFields();
    renderPageThumbnails();
    syncSelectionUI();
    updateHistoryButtons();
  }

  function redo() {
    if (historyIndex >= historyStack.length - 1) return;
    historyIndex++;
    fields = deepClone(historyStack[historyIndex]);
    selectedIds.forEach((id) => {
      if (!getFieldById(id)) selectedIds.delete(id);
    });
    renderAllFields();
    renderPageThumbnails();
    syncSelectionUI();
    updateHistoryButtons();
    showToast('다시 실행되었습니다.');
  }

  /* =========================================
      4-1. Copy, Cut & Paste (Ctrl+C / X / V)
      ========================================= */
  function copySelectedFields() {
    const selected = getSelectedFields();
    if (selected.length === 0) return;
    copiedFields = deepClone(selected);
    pasteOffsetStep = 0;
    showToast(
      copiedFields.length === 1
        ? `${FIELD_TYPE_NAMES[copiedFields[0].type]}을 복사했습니다.`
        : `선택한 ${copiedFields.length}개의 칸을 복사했습니다.`
    );
  }

  function pasteCopiedFields() {
    if (!Array.isArray(copiedFields) || copiedFields.length === 0) return;
    pasteOffsetStep += 1;
    const offset = pasteOffsetStep * 18;
    let maxZ = fields.reduce((m, item) => Math.max(m, item.z || 1), 0);
    const newlyCreatedIds = [];

    copiedFields.forEach((src) => {
      maxZ += 1;
      const clone = deepClone(src);
      clone.id = 'field-' + (nextFieldCounter++);
      clone.page = currentPage;
      clone.x = clamp(Math.round(src.x + offset), 0, SHEET_WIDTH - clone.w);
      clone.y = clamp(Math.round(src.y + offset), 0, SHEET_HEIGHT - clone.h);
      clone.z = maxZ;
      fields.push(clone);
      newlyCreatedIds.push(clone.id);
    });

    if (newlyCreatedIds.length === 0) return;
    pushHistory();
    selectedIds = new Set(newlyCreatedIds);
    renderAllFields();
    renderPageThumbnails();
    syncSelectionUI();
    showToast(
      newlyCreatedIds.length === 1
        ? `${FIELD_TYPE_NAMES[copiedFields[0].type]}을 붙여넣었습니다.`
        : `${newlyCreatedIds.length}개의 칸을 붙여넣었습니다.`
    );
  }

  function cutSelectedFields() {
    const selected = getSelectedFields();
    if (selected.length === 0) return;
    copiedFields = deepClone(selected);
    pasteOffsetStep = 0;

    const labelMsg = selected.length === 1
      ? `${FIELD_TYPE_NAMES[selected[0].type]}을 잘라냈습니다.`
      : `선택한 ${selected.length}개의 칸을 잘라냈습니다.`;

    fields = fields.filter((f) => !selectedIds.has(f.id));
    selectedIds.clear();
    pushHistory();
    renderAllFields();
    renderPageThumbnails();
    syncSelectionUI();
    showToast(labelMsg, { showUndo: true, duration: 4000 });
  }

  function findPageAtClientPoint(clientX, clientY) {
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const sheet = pageElements[p]?.sheet;
      if (!sheet) continue;
      const r = sheet.getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        return { page: p, rect: r };
      }
    }
    return null;
  }

  function findClosestPageAtClientY(clientY) {
    let bestPage = null;
    let bestRect = null;
    let bestDist = Infinity;
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const sheet = pageElements[p]?.sheet;
      if (!sheet) continue;
      const r = sheet.getBoundingClientRect();
      const dist = clientY < r.top ? (r.top - clientY) : (clientY > r.bottom ? (clientY - r.bottom) : 0);
      if (dist < bestDist) {
        bestDist = dist;
        bestPage = p;
        bestRect = r;
      }
    }
    return bestPage ? { page: bestPage, rect: bestRect } : null;
  }

  function setDragTargetPageHighlight(targetPage) {
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const sheet = pageElements[p]?.sheet;
      if (sheet) {
        sheet.classList.toggle('is-drag-over', p === targetPage);
      }
    }
  }

  /* =========================================
      5. Build 4 Continuous Document Pages
      ========================================= */
  function buildPageStaticHtml(pageNum) {
    if (pageNum === 1) {
      return `
        <div class="doc-static-layer">
          <div class="doc-title-box">
            <h2 class="doc-title">공통 표준계약서</h2>
          </div>
          <div class="skeleton-line w-100"></div>
          <div class="skeleton-line w-95"></div>
          <div class="skeleton-line w-64"></div>

          <h3 class="doc-article-heading">제1조 (계약의 목적)</h3>
          <div class="skeleton-line w-100"></div>
          <div class="skeleton-line w-78"></div>

          <h3 class="doc-article-heading">제2조 (계약기간)</h3>
          <div class="doc-inline-row">
            <span class="doc-inline-label">계약시작일</span>
          </div>
          <div class="skeleton-line w-90"></div>

          <h3 class="doc-article-heading">제3조 (용어 정의)</h3>
          <div class="skeleton-line w-100"></div>
          <div class="skeleton-line w-100"></div>
          <div class="skeleton-line w-54"></div>

          <div class="doc-signature-labels">
            <div class="doc-party-row doc-party-row--first">
              <span class="doc-party-label">위탁자</span>
            </div>
            <div class="doc-party-row doc-party-row--second">
              <span class="doc-party-label">수탁자</span>
            </div>
            <div class="doc-consent-static">
              <span class="doc-consent-text">개인정보 수집·이용에 동의합니다 (선택)</span>
            </div>
          </div>
        </div>
        <div class="doc-page-badge">1 / ${TOTAL_PAGES}</div>
      `;
    }

    const articleStart = (pageNum - 1) * 3 + 1;
    return `
      <div class="doc-static-layer">
        <h3 class="doc-article-heading" style="margin-top:0;">제${articleStart}조 (권리 및 의무)</h3>
        <div class="skeleton-line w-100"></div>
        <div class="skeleton-line w-95"></div>
        <div class="skeleton-line w-90"></div>
        <div class="skeleton-line w-64"></div>

        <h3 class="doc-article-heading">제${articleStart + 1}조 (비밀유지)</h3>
        <div class="skeleton-line w-100"></div>
        <div class="skeleton-line w-100"></div>
        <div class="skeleton-line w-78"></div>

        <h3 class="doc-article-heading">제${articleStart + 2}조 (계약의 해지 및 손해배상)</h3>
        <div class="skeleton-line w-100"></div>
        <div class="skeleton-line w-95"></div>
        <div class="skeleton-line w-90"></div>
        <div class="skeleton-line w-54"></div>

        <div style="margin-top:42px;">
          <div class="skeleton-line w-100"></div>
          <div class="skeleton-line w-78"></div>
          <div class="skeleton-line w-64"></div>
        </div>
      </div>
      <div class="doc-page-badge">${pageNum} / ${TOTAL_PAGES}</div>
    `;
  }

  function initPagesDOM() {
    pagesStack.innerHTML = '';
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const wrapper = document.createElement('div');
      wrapper.className = 'page-wrapper';
      wrapper.dataset.page = String(p);

      const sheet = document.createElement('div');
      sheet.className = 'document-sheet';
      sheet.dataset.page = String(p);
      sheet.innerHTML = buildPageStaticHtml(p);

      const fieldsLayer = document.createElement('div');
      fieldsLayer.className = 'fields-layer';
      fieldsLayer.dataset.page = String(p);

      sheet.appendChild(fieldsLayer);
      wrapper.appendChild(sheet);
      pagesStack.appendChild(wrapper);

      pageElements[p] = { wrapper, sheet, fieldsLayer };
      bindSheetEvents(p, sheet);
    }
  }

  /* =========================================
      6. Zoom & Pagination & Page List Sidebar
      ========================================= */
  function computeFitScale(mode = 'fit') {
    const availW = Math.max(240, canvasScroll.clientWidth - 232);
    const availH = Math.max(300, canvasScroll.clientHeight - 48);
    const scaleW = availW / SHEET_WIDTH;
    const scaleH = availH / SHEET_HEIGHT;
    if (mode === 'fit-height') {
      return clamp(scaleH, 0.35, 3);
    }
    if (mode === 'fit-width') {
      const fullAvailW = Math.max(240, canvasScroll.clientWidth - 32);
      return clamp(fullAvailW / SHEET_WIDTH, 0.35, 3);
    }
    return clamp(Math.min(scaleW, scaleH, 1.15), 0.5, 1.25);
  }

  function applyZoom() {
    canvasScroll.classList.toggle('is-fit-width', zoomMode === 'fit-width');
    if (zoomMode === 'fit' || zoomMode === 'fit-height' || zoomMode === 'fit-width') {
      currentScale = computeFitScale(zoomMode);
    } else {
      currentScale = parseFloat(zoomMode) || 1;
    }
    canvasScroll.classList.toggle('is-high-zoom', currentScale >= 1.75);
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const { wrapper, sheet } = pageElements[p];
      wrapper.style.width = Math.round(SHEET_WIDTH * currentScale) + 'px';
      wrapper.style.height = Math.round(SHEET_HEIGHT * currentScale) + 'px';
      sheet.style.transform = `scale(${currentScale})`;
    }
    positionFieldPopover();
  }

  function setPageListOpen(open) {
    isPageListOpen = open;
    pageListSidebar.classList.toggle('is-collapsed', !open);
    subToolbar.classList.toggle('has-page-list', open);
    btnPanelToggle.classList.toggle('tb-btn--active', open);
    btnPanelToggle.setAttribute('aria-label', open ? '페이지 목록 숨기기' : '페이지 목록 보기');
    if (toolbarTooltipPortal.classList.contains('is-open')) {
      toolbarTooltipPortal.textContent = open ? '페이지 목록 숨기기' : '페이지 목록 보기';
    }
    setTimeout(() => {
      applyZoom();
      positionFieldPopover();
    }, 200);
  }

  function updatePageIndicatorUI() {
    pageIndicator.textContent = `${currentPage} / ${TOTAL_PAGES}`;
    btnPrevPage.disabled = currentPage <= 1;
    btnNextPage.disabled = currentPage >= TOTAL_PAGES;
    const thumbItems = pageListScroll.querySelectorAll('.page-thumb-item');
    thumbItems.forEach((item) => {
      item.classList.toggle('is-active', Number(item.dataset.page) === currentPage);
    });
  }

  function scrollToPage(pageNum) {
    const target = clamp(pageNum, 1, TOTAL_PAGES);
    currentPage = target;
    updatePageIndicatorUI();
    const wrapper = pageElements[target]?.wrapper;
    if (wrapper) {
      isProgrammaticScroll = true;
      canvasScroll.scrollTo({
        top: Math.max(0, wrapper.offsetTop - 20),
        behavior: 'smooth'
      });
      setTimeout(() => {
        isProgrammaticScroll = false;
      }, 420);
    }
  }

  function renderPageThumbnails() {
    pageListScroll.innerHTML = '';
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'page-thumb-item' + (p === currentPage ? ' is-active' : '');
      btn.dataset.page = String(p);

      const card = document.createElement('div');
      card.className = 'page-thumb-card';
      card.innerHTML = p === 1
        ? `<div class="thumb-skel-title"></div>
            <div class="thumb-skel-line" style="width:92%"></div>
            <div class="thumb-skel-line" style="width:74%"></div>
            <div class="thumb-skel-head"></div>
            <div class="thumb-skel-line" style="width:96%"></div>
            <div class="thumb-skel-head"></div>
            <div class="thumb-skel-line" style="width:82%"></div>
            <div class="thumb-skel-head"></div>
            <div class="thumb-skel-line" style="width:95%"></div>
            <div class="thumb-skel-line" style="width:65%"></div>`
        : `<div class="thumb-skel-head" style="margin-top:2px;"></div>
            <div class="thumb-skel-line" style="width:95%"></div>
            <div class="thumb-skel-line" style="width:86%"></div>
            <div class="thumb-skel-line" style="width:70%"></div>
            <div class="thumb-skel-head"></div>
            <div class="thumb-skel-line" style="width:92%"></div>
            <div class="thumb-skel-line" style="width:88%"></div>
            <div class="thumb-skel-head"></div>
            <div class="thumb-skel-line" style="width:94%"></div>
            <div class="thumb-skel-line" style="width:60%"></div>`;

      const overlay = document.createElement('div');
      overlay.className = 'thumb-fields-layer';
      const pageFields = fields.filter((f) => f.page === p);
      pageFields.forEach((f) => {
        const box = document.createElement('div');
        if (f.type === 'auto') {
          box.className = 'thumb-field-box field-auto';
        } else {
          const tokens = getSignerColorTokens(f.signer);
          box.className = 'thumb-field-box';
          box.style.backgroundColor = tokens.thumbBg;
          box.style.border = `1px solid ${tokens.border}`;
        }
        box.style.left = (f.x / SHEET_WIDTH * 100) + '%';
        box.style.top = (f.y / SHEET_HEIGHT * 100) + '%';
        box.style.width = (f.w / SHEET_WIDTH * 100) + '%';
        box.style.height = (f.h / SHEET_HEIGHT * 100) + '%';
        overlay.appendChild(box);
      });

      card.appendChild(overlay);
      const numLabel = document.createElement('span');
      numLabel.className = 'page-thumb-num';
      numLabel.textContent = String(p);

      btn.appendChild(card);
      btn.appendChild(numLabel);
      btn.addEventListener('click', () => scrollToPage(p));
      pageListScroll.appendChild(btn);
    }
  }

  /* =========================================
      7. Render Interactive Fields on Canvas
      ========================================= */
  function getFieldInnerHtml(f) {
    const signer = getSignerObj(f.signer);
    const handles = `
      <span class="resize-handle resize-handle--nw" data-dir="nw"></span>
      <span class="resize-handle resize-handle--n" data-dir="n"></span>
      <span class="resize-handle resize-handle--ne" data-dir="ne"></span>
      <span class="resize-handle resize-handle--e" data-dir="e"></span>
      <span class="resize-handle resize-handle--se" data-dir="se"></span>
      <span class="resize-handle resize-handle--s" data-dir="s"></span>
      <span class="resize-handle resize-handle--sw" data-dir="sw"></span>
      <span class="resize-handle resize-handle--w" data-dir="w"></span>
    `;

    if (f.type === 'signature') {
      let labelText = '서명';
      if (f.signType === 'stamp') labelText = '도장';
      else if (f.signType === 'choice') labelText = '서명 / 도장';
      const primaryHtml = f.primarySign ? `<span class="field__primary-tag">대표</span>` : '';
      return `
        <span class="field__badge">${escapeHtml(signer.label)}</span>
        ${primaryHtml}
        <span class="field__sign-text">${labelText}</span>
        ${handles}
      `;
    }

    if (f.type === 'checkbox') {
      return `
        <span class="field__check-mark">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="opacity:${f.required ? 0.85 : 0.45};">
            <polyline points="5 12.5 10 17.5 19 7.5"></polyline>
          </svg>
        </span>
        ${handles}
      `;
    }

    if (f.type === 'select') {
      const displayLabel = f.fieldName ? `[${f.fieldName}]` : (f.options && f.options[0] ? f.options[0] : '[셀렉트 박스]');
      return `
        <span class="field__badge">${escapeHtml(signer.label)}</span>
        <div class="field__select-inner" style="font-size:${f.fontSize || 15}px;">
          <span class="field__select-label">${escapeHtml(displayLabel)}</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </div>
        ${handles}
      `;
    }

    if (f.type === 'text') {
      const justify = f.alignH === 'center' ? 'center' : (f.alignH === 'right' ? 'flex-end' : 'flex-start');
      const align = f.alignV === 'top' ? 'flex-start' : (f.alignV === 'bottom' ? 'flex-end' : 'center');
      const displayText = f.fieldName ? `[${f.fieldName}]` : (f.inputFormat || '텍스트');
      return `
        <span class="field__badge">${escapeHtml(signer.label)}</span>
        <div class="field__body" style="justify-content:${justify};align-items:${align};font-size:${f.fontSize || 15}px;">
          <span class="field__text-span ${f.autoWrap ? 'is-wrap' : ''}">${escapeHtml(displayText)}</span>
        </div>
        ${handles}
      `;
    }

    if (f.type === 'image') {
      const displayLabel = f.fieldName ? `[${f.fieldName}]` : '이미지';
      return `
        <span class="field__badge">${escapeHtml(signer.label)}</span>
        <div class="field__image-inner">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2.5"></rect>
            <circle cx="8.5" cy="8.5" r="1.5"></circle>
            <polyline points="21 15 16 10 5 21"></polyline>
          </svg>
          <span>${escapeHtml(displayLabel)}</span>
        </div>
        ${handles}
      `;
    }

    // auto
    const justify = f.alignH === 'center' ? 'center' : (f.alignH === 'right' ? 'flex-end' : 'flex-start');
    const align = f.alignV === 'top' ? 'flex-start' : (f.alignV === 'bottom' ? 'flex-end' : 'center');
    const displayAuto = `[${f.autoItem || '계약시작일'}]`;
    return `
      <div class="field__body" style="justify-content:${justify};align-items:${align};font-size:${f.fontSize || 15}px;">
        <span class="field__text-span ${f.autoWrap ? 'is-wrap' : ''}">${escapeHtml(displayAuto)}</span>
      </div>
      ${handles}
    `;
  }

  function applyFieldClassesAndGeometry(el, f) {
    let cls = 'canvas-field';
    if (f.type === 'auto') {
      cls += ' field--auto';
    } else {
      cls += ' has-signer-color';
      applySignerCssVars(el, f.signer);
      if (!f.required) cls += ' is-optional';
    }
    if (f.hideBg) cls += ' is-opaque';
    if (selectedIds.has(f.id)) cls += ' is-selected';
    el.className = cls;

    el.style.left = Math.round(f.x) + 'px';
    el.style.top = Math.round(f.y) + 'px';
    el.style.width = Math.round(f.w) + 'px';
    el.style.height = Math.round(f.h) + 'px';
    el.style.zIndex = String(f.z || 1);
  }

  function renderAllFields() {
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const { fieldsLayer } = pageElements[p];
      Array.from(fieldsLayer.querySelectorAll('.canvas-field')).forEach((node) => node.remove());
    }

    fields.forEach((f) => {
      const pageObj = pageElements[f.page];
      if (!pageObj) return;
      const el = document.createElement('div');
      el.dataset.fieldId = f.id;
      applyFieldClassesAndGeometry(el, f);
      el.innerHTML = getFieldInnerHtml(f);
      bindFieldMouseEvents(el, f.id);
      pageObj.fieldsLayer.appendChild(el);
    });
  }

  function updateSingleFieldDOM(id) {
    const f = getFieldById(id);
    if (!f) return;
    const el = pagesStack.querySelector(`.canvas-field[data-field-id="${id}"]`);
    if (!el) return;
    applyFieldClassesAndGeometry(el, f);
    el.innerHTML = getFieldInnerHtml(f);
  }

  /* =========================================
      8. Field Creation (Click & Drag-and-Drop)
      ========================================= */
  function createFieldModel(type, page, x, y) {
    const maxZ = fields.reduce((m, item) => Math.max(m, item.z || 1), 0);
    const id = 'field-' + (nextFieldCounter++);
    const base = {
      id,
      type,
      page,
      x: Math.round(x),
      y: Math.round(y),
      z: maxZ + 1,
      signer: type === 'auto' ? 'pre' : 'signer1',
      required: type !== 'auto',
      hideBg: false
    };

    if (type === 'signature') {
      return Object.assign(base, { w: 180, h: 54, signType: 'sign', primarySign: false });
    }
    if (type === 'checkbox') {
      return Object.assign(base, { w: 32, h: 32, groupName: '', value: '' });
    }
    if (type === 'select') {
      return Object.assign(base, { w: 170, h: 40, fieldName: '계약 유형', options: ['개인', '개인사업자', '법인'], fontSize: 15 });
    }
    if (type === 'text') {
      return Object.assign(base, { w: 180, h: 40, fieldName: '', inputFormat: '텍스트', autoWrap: false, alignH: 'left', alignV: 'middle', fontSize: 15 });
    }
    if (type === 'image') {
      return Object.assign(base, { w: 160, h: 52, uploadMethod: '직접등록', fieldName: '' });
    }
    return Object.assign(base, { w: 158, h: 28, autoItem: '계약시작일', autoWrap: false, alignH: 'left', alignV: 'middle', fontSize: 15 });
  }

  function addNewField(type, page, x, y) {
    const model = createFieldModel(type, page, x, y);
    model.x = clamp(model.x, 8, SHEET_WIDTH - model.w - 8);
    model.y = clamp(model.y, 8, SHEET_HEIGHT - model.h - 8);
    fields.push(model);
    pushHistory();
    selectedIds = new Set([model.id]);
    renderAllFields();
    renderPageThumbnails();
    syncSelectionUI();
    showToast(`${FIELD_TYPE_NAMES[type]}을 추가했습니다.`);
  }

  /* =========================================
      9. Field Selection, Drag Move, Resize & Marquee
      ========================================= */
  function bindFieldMouseEvents(el, fieldId) {
    el.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      closeHelpTooltip();
      closeAllRightPopovers();

      const f = getFieldById(fieldId);
      if (!f) return;

      const resizeHandle = e.target.closest('.resize-handle');
      if (resizeHandle) {
        startResize(e, f, resizeHandle.dataset.dir);
        return;
      }

      const isMultiMod = e.ctrlKey || e.metaKey || e.shiftKey;
      const wasAlreadySelected = selectedIds.has(fieldId);

      if (isMultiMod) {
        if (wasAlreadySelected) {
          selectedIds.delete(fieldId);
        } else {
          selectedIds.add(fieldId);
        }
        syncSelectionUI();
        return;
      }

      if (!wasAlreadySelected) {
        selectedIds = new Set([fieldId]);
        syncSelectionUI();
      }

      startDragMove(e, fieldId, wasAlreadySelected && selectedIds.size > 1);
    });
  }

  function startDragMove(downEvent, clickedId, collapseOnPureClick) {
    const startClientX = downEvent.clientX;
    const startClientY = downEvent.clientY;
    const startScrollLeft = canvasScroll.scrollLeft;
    const startScrollTop = canvasScroll.scrollTop;
    const movingFields = getSelectedFields();
    if (movingFields.length === 0) return;

    const initialCoords = movingFields.map((f) => ({
      id: f.id,
      page: f.page,
      x: f.x,
      y: f.y,
      w: f.w,
      h: f.h
    }));
    const anchorInit = initialCoords.find((c) => c.id === clickedId) || initialCoords[0];
    const anchorSheetRect = pageElements[anchorInit.page]?.sheet?.getBoundingClientRect();
    const grabOffsetX = anchorSheetRect
      ? (startClientX - anchorSheetRect.left) / currentScale - anchorInit.x
      : anchorInit.w / 2;
    const grabOffsetY = anchorSheetRect
      ? (startClientY - anchorSheetRect.top) / currentScale - anchorInit.y
      : anchorInit.h / 2;

    let moved = false;
    let lastTargetPage = null;
    let lastClientX = startClientX;
    let lastClientY = startClientY;
    let autoScrollRafId = null;

    function updateDragPosition(clientX, clientY) {
      const scrollDx = canvasScroll.scrollLeft - startScrollLeft;
      const scrollDy = canvasScroll.scrollTop - startScrollTop;
      const dx = (clientX - startClientX + scrollDx) / currentScale;
      const dy = (clientY - startClientY + scrollDy) / currentScale;

      if (!moved && (Math.abs(clientX - startClientX) > 2 || Math.abs(clientY - startClientY) > 2)) {
        moved = true;
        isDraggingOrResizing = true;
        hideFieldPopover();
      }
      if (!moved) return;

      const directHit = findPageAtClientPoint(clientX, clientY);
      const targetHit = directHit || findClosestPageAtClientY(clientY);
      const targetPage = targetHit ? targetHit.page : anchorInit.page;
      lastTargetPage = targetPage;
      setDragTargetPageHighlight(targetHit ? targetHit.page : null);

      initialCoords.forEach((init) => {
        const target = getFieldById(init.id);
        if (!target) return;

        if (targetPage === init.page) {
          target.page = init.page;
          target.x = clamp(Math.round(init.x + dx), 0, SHEET_WIDTH - init.w);
          target.y = clamp(Math.round(init.y + dy), 0, SHEET_HEIGHT - init.h);
        } else if (targetHit) {
          target.page = targetPage;
          const pointerSheetX = (clientX - targetHit.rect.left) / currentScale;
          const pointerSheetY = (clientY - targetHit.rect.top) / currentScale;
          const offsetX = init.x - anchorInit.x;
          const offsetY = init.y - anchorInit.y;
          target.x = clamp(Math.round(pointerSheetX - grabOffsetX + offsetX), 0, SHEET_WIDTH - init.w);
          target.y = clamp(Math.round(pointerSheetY - grabOffsetY + offsetY), 0, SHEET_HEIGHT - init.h);
        }
      });

      renderAllFields();
    }

    function runAutoScrollStep() {
      if (!moved) {
        autoScrollRafId = null;
        return;
      }

      const cRect = canvasScroll.getBoundingClientRect();
      const EDGE_ZONE = 64;
      const MAX_SPEED = 18;
      let stepY = 0;
      let stepX = 0;

      if (lastClientY < cRect.top + EDGE_ZONE) {
        const ratio = clamp((cRect.top + EDGE_ZONE - lastClientY) / EDGE_ZONE, 0, 1.6);
        stepY = -Math.ceil(ratio * MAX_SPEED);
      } else if (lastClientY > cRect.bottom - EDGE_ZONE) {
        const ratio = clamp((lastClientY - (cRect.bottom - EDGE_ZONE)) / EDGE_ZONE, 0, 1.6);
        stepY = Math.ceil(ratio * MAX_SPEED);
      }

      if (lastClientX < cRect.left + EDGE_ZONE) {
        const ratio = clamp((cRect.left + EDGE_ZONE - lastClientX) / EDGE_ZONE, 0, 1.6);
        stepX = -Math.ceil(ratio * MAX_SPEED);
      } else if (lastClientX > cRect.right - EDGE_ZONE) {
        const ratio = clamp((lastClientX - (cRect.right - EDGE_ZONE)) / EDGE_ZONE, 0, 1.6);
        stepX = Math.ceil(ratio * MAX_SPEED);
      }

      if (stepX !== 0 || stepY !== 0) {
        const prevTop = canvasScroll.scrollTop;
        const prevLeft = canvasScroll.scrollLeft;
        canvasScroll.scrollTop += stepY;
        canvasScroll.scrollLeft += stepX;
        if (canvasScroll.scrollTop !== prevTop || canvasScroll.scrollLeft !== prevLeft) {
          updateDragPosition(lastClientX, lastClientY);
        }
        autoScrollRafId = requestAnimationFrame(runAutoScrollStep);
      } else {
        autoScrollRafId = null;
      }
    }

    function ensureAutoScrollRunning() {
      if (autoScrollRafId === null && moved) {
        autoScrollRafId = requestAnimationFrame(runAutoScrollStep);
      }
    }

    function onMouseMove(moveEvent) {
      lastClientX = moveEvent.clientX;
      lastClientY = moveEvent.clientY;
      updateDragPosition(lastClientX, lastClientY);
      ensureAutoScrollRunning();
    }

    function onMouseUp() {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      if (autoScrollRafId !== null) {
        cancelAnimationFrame(autoScrollRafId);
        autoScrollRafId = null;
      }
      setDragTargetPageHighlight(null);
      isDraggingOrResizing = false;

      if (moved) {
        const crossPageMoved = initialCoords.some((init) => {
          const f = getFieldById(init.id);
          return f && f.page !== init.page;
        });
        pushHistory();
        renderAllFields();
        renderPageThumbnails();
        if (crossPageMoved && lastTargetPage) {
          currentPage = lastTargetPage;
          updatePageIndicatorUI();
          showToast(`${lastTargetPage}페이지로 이동했습니다.`);
        }
        syncSelectionUI();
      } else if (collapseOnPureClick) {
        selectedIds = new Set([clickedId]);
        syncSelectionUI();
      }
    }

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }

  function startResize(downEvent, field, dir) {
    const startClientX = downEvent.clientX;
    const startClientY = downEvent.clientY;
    const initX = field.x;
    const initY = field.y;
    const initW = field.w;
    const initH = field.h;
    let resized = false;

    isDraggingOrResizing = true;
    hideFieldPopover();

    function onMouseMove(moveEvent) {
      const dx = (moveEvent.clientX - startClientX) / currentScale;
      const dy = (moveEvent.clientY - startClientY) / currentScale;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) resized = true;

      let newX = initX;
      let newY = initY;
      let newW = initW;
      let newH = initH;

      if (dir.includes('e')) {
        newW = clamp(Math.round(initW + dx), MIN_FIELD_SIZE, SHEET_WIDTH - initX);
      }
      if (dir.includes('s')) {
        newH = clamp(Math.round(initH + dy), MIN_FIELD_SIZE, SHEET_HEIGHT - initY);
      }
      if (dir.includes('w')) {
        const maxShift = initW - MIN_FIELD_SIZE;
        const shift = clamp(Math.round(dx), -initX, maxShift);
        newX = initX + shift;
        newW = initW - shift;
      }
      if (dir.includes('n')) {
        const maxShift = initH - MIN_FIELD_SIZE;
        const shift = clamp(Math.round(dy), -initY, maxShift);
        newY = initY + shift;
        newH = initH - shift;
      }

      field.x = newX;
      field.y = newY;
      field.w = newW;
      field.h = newH;

      const dom = pagesStack.querySelector(`.canvas-field[data-field-id="${field.id}"]`);
      if (dom) {
        dom.style.left = newX + 'px';
        dom.style.top = newY + 'px';
        dom.style.width = newW + 'px';
        dom.style.height = newH + 'px';
      }
    }

    function onMouseUp() {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      isDraggingOrResizing = false;
      if (resized) {
        pushHistory();
        renderPageThumbnails();
      }
      syncSelectionUI();
    }

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }

  function bindSheetEvents(pageNum, sheet) {
    // Drag-and-drop from Left Dock
    sheet.addEventListener('dragover', (e) => {
      e.preventDefault();
      sheet.classList.add('is-drag-over');
    });
    sheet.addEventListener('dragleave', () => {
      sheet.classList.remove('is-drag-over');
    });
    sheet.addEventListener('drop', (e) => {
      e.preventDefault();
      sheet.classList.remove('is-drag-over');
      const toolType = e.dataTransfer.getData('text/plain');
      if (!toolType) return;
      const rect = sheet.getBoundingClientRect();
      const dropX = (e.clientX - rect.left) / currentScale - 70;
      const dropY = (e.clientY - rect.top) / currentScale - 22;
      addNewField(toolType, pageNum, dropX, dropY);
    });
  }

  function bindGlobalMarqueeSelection() {
    canvasScroll.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('.canvas-field')) return;

      // Ignore mousedown on canvas scrollbars
      const cRect = canvasScroll.getBoundingClientRect();
      const maxClientX = cRect.left + canvasScroll.clientWidth;
      const maxClientY = cRect.top + canvasScroll.clientHeight;
      if (e.clientX > maxClientX || e.clientY > maxClientY) return;

      closeHelpTooltip();
      closeAllRightPopovers();

      const isAdditive = e.ctrlKey || e.metaKey || e.shiftKey;
      const baseSelectedIds = isAdditive ? new Set(selectedIds) : new Set();

      if (!isAdditive && selectedIds.size > 0) {
        selectedIds.clear();
        syncSelectionUI();
      }

      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const startScrollLeft = canvasScroll.scrollLeft;
      const startScrollTop = canvasScroll.scrollTop;
      let dragged = false;

      function onMouseMove(moveEvent) {
        const rect = canvasScroll.getBoundingClientRect();
        const minX = rect.left;
        const minY = rect.top;
        const maxX = rect.left + canvasScroll.clientWidth;
        const maxY = rect.top + canvasScroll.clientHeight;

        const anchorX = startClientX - (canvasScroll.scrollLeft - startScrollLeft);
        const anchorY = startClientY - (canvasScroll.scrollTop - startScrollTop);
        const curX = clamp(moveEvent.clientX, minX, maxX);
        const curY = clamp(moveEvent.clientY, minY, maxY);

        const rawLeft = Math.min(anchorX, curX);
        const rawTop = Math.min(anchorY, curY);
        const rawRight = Math.max(anchorX, curX);
        const rawBottom = Math.max(anchorY, curY);

        const left = clamp(rawLeft, minX, maxX);
        const top = clamp(rawTop, minY, maxY);
        const right = clamp(rawRight, minX, maxX);
        const bottom = clamp(rawBottom, minY, maxY);
        const width = right - left;
        const height = bottom - top;

        if (!dragged && (width > 4 || height > 4)) {
          dragged = true;
          isDraggingOrResizing = true;
          hideFieldPopover();
          globalMarquee.style.display = 'block';
        }
        if (!dragged) return;

        globalMarquee.style.left = Math.round(left) + 'px';
        globalMarquee.style.top = Math.round(top) + 'px';
        globalMarquee.style.width = Math.round(width) + 'px';
        globalMarquee.style.height = Math.round(height) + 'px';

        const nextSelected = new Set(baseSelectedIds);
        pagesStack.querySelectorAll('.canvas-field').forEach((fieldEl) => {
          const fr = fieldEl.getBoundingClientRect();
          const hit = !(fr.right < left || fr.left > right || fr.bottom < top || fr.top > bottom);
          if (hit) nextSelected.add(fieldEl.dataset.fieldId);
        });

        selectedIds = nextSelected;
        updateFieldSelectionClassesOnly();
      }

      function onMouseUp() {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        globalMarquee.style.display = 'none';
        isDraggingOrResizing = false;
        syncSelectionUI();
      }

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    });
  }

  function updateFieldSelectionClassesOnly() {
    pagesStack.querySelectorAll('.canvas-field').forEach((el) => {
      el.classList.toggle('is-selected', selectedIds.has(el.dataset.fieldId));
    });
  }

  /* =========================================
      10. Right Dock States, Tooltips & 4 Popovers
      ========================================= */
  function closeAllRightPopovers() {
    openRightPopoverKey = null;
    Object.values(rightPopovers).forEach((p) => {
      p.classList.remove('is-open');
      p.style.maxHeight = '';
      p.style.overflowY = '';
    });
    rightDockButtons.forEach((b) => b.classList.remove('is-active'));
  }

  function positionActiveRightPopover() {
    if (!openRightPopoverKey) return;
    const pop = rightPopovers[openRightPopoverKey];
    const btn = rightDockButtons.find((b) => b.dataset.popover === openRightPopoverKey);
    if (!pop || !btn || !pop.classList.contains('is-open')) return;

    // 선택된 버튼의 상단선(workspaceMain 기준)과 팝오버 상단선을 정확히 일치시킴
    const btnTop = rightDock.offsetTop + btn.offsetTop;
    const availBelow = workspaceMain.clientHeight - btnTop - 10;

    pop.style.maxHeight = '';
    pop.style.overflowY = '';

    if (availBelow >= 120) {
      pop.style.top = Math.round(btnTop) + 'px';
      if (pop.offsetHeight > availBelow) {
        pop.style.maxHeight = Math.round(availBelow) + 'px';
        pop.style.overflowY = 'auto';
      }
    } else {
      const maxTop = Math.max(8, workspaceMain.clientHeight - pop.offsetHeight - 8);
      pop.style.top = Math.round(Math.min(btnTop, maxTop)) + 'px';
    }
  }

  function getDisabledDockTooltipHtml(btn) {
    return btn && btn.dataset.requires === 'single'
      ? '칸을 1개 이상 선택하면<br>사용할 수 있습니다'
      : '칸을 2개 이상 선택하면<br>사용할 수 있습니다';
  }

  function positionDockTooltipToButton(btn) {
    const mainRect = workspaceMain.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    const centerY = btnRect.top - mainRect.top + btnRect.height / 2;
    const ttHeight = dockTooltip.offsetHeight || 48;
    dockTooltip.style.top = Math.round(centerY - ttHeight / 2) + 'px';
  }

  function updateRightDockState() {
    const count = selectedIds.size;
    rightDockButtons.forEach((btn) => {
      const req = btn.dataset.requires;
      const enabled = req === 'single' ? count >= 1 : count >= 2;
      btn.classList.toggle('is-disabled', !enabled);
      if (!enabled && openRightPopoverKey === btn.dataset.popover) {
        closeAllRightPopovers();
      }
    });

    const hoveredDisabledBtn = rightDockButtons.find(
      (b) => b.matches(':hover') && b.classList.contains('is-disabled')
    );

    if (hoveredDisabledBtn) {
      dockTooltip.innerHTML = getDisabledDockTooltipHtml(hoveredDisabledBtn);
      dockTooltip.classList.remove('is-hidden');
      positionDockTooltipToButton(hoveredDisabledBtn);
    } else {
      dockTooltip.classList.add('is-hidden');
    }
  }

  function runRightDockAction(action) {
    const selected = getSelectedFields();
    if (selected.length === 0) return;

    if (action.startsWith('order-')) {
      const maxZ = fields.reduce((m, f) => Math.max(m, f.z || 1), 1);
      const minZ = fields.reduce((m, f) => Math.min(m, f.z || 1), 1);
      if (action === 'order-front') {
        selected.forEach((f, idx) => { f.z = maxZ + 1 + idx; });
        showToast('맨 앞으로 이동했습니다.');
      } else if (action === 'order-forward') {
        selected.forEach((f) => { f.z = (f.z || 1) + 1; });
        showToast('앞으로 이동했습니다.');
      } else if (action === 'order-backward') {
        selected.forEach((f) => { f.z = Math.max(1, (f.z || 1) - 1); });
        showToast('뒤로 이동했습니다.');
      } else if (action === 'order-back') {
        const shift = selected.length;
        fields.forEach((f) => {
          if (!selectedIds.has(f.id)) f.z = (f.z || 1) + shift;
        });
        selected.forEach((f, idx) => { f.z = Math.max(1, minZ) + idx; });
        showToast('맨 뒤로 이동했습니다.');
      }
      pushHistory();
      renderAllFields();
      syncSelectionUI();
      return;
    }

    if (selected.length < 2) {
      showToast('2개 이상의 칸을 선택해야 사용할 수 있습니다.');
      return;
    }

    if (action === 'align-left') {
      const minX = Math.min(...selected.map((f) => f.x));
      selected.forEach((f) => { f.x = minX; });
      showToast('왼쪽으로 정렬했습니다.');
    } else if (action === 'align-center-h') {
      const minX = Math.min(...selected.map((f) => f.x));
      const maxR = Math.max(...selected.map((f) => f.x + f.w));
      const centerX = (minX + maxR) / 2;
      selected.forEach((f) => { f.x = clamp(Math.round(centerX - f.w / 2), 0, SHEET_WIDTH - f.w); });
      showToast('가로 가운데로 정렬했습니다.');
    } else if (action === 'align-right') {
      const maxR = Math.max(...selected.map((f) => f.x + f.w));
      selected.forEach((f) => { f.x = clamp(Math.round(maxR - f.w), 0, SHEET_WIDTH - f.w); });
      showToast('오른쪽으로 정렬했습니다.');
    } else if (action === 'align-top') {
      const minY = Math.min(...selected.map((f) => f.y));
      selected.forEach((f) => { f.y = minY; });
      showToast('위쪽으로 정렬했습니다.');
    } else if (action === 'align-middle-v') {
      const minY = Math.min(...selected.map((f) => f.y));
      const maxB = Math.max(...selected.map((f) => f.y + f.h));
      const centerY = (minY + maxB) / 2;
      selected.forEach((f) => { f.y = clamp(Math.round(centerY - f.h / 2), 0, SHEET_HEIGHT - f.h); });
      showToast('세로 가운데로 정렬했습니다.');
    } else if (action === 'align-bottom') {
      const maxB = Math.max(...selected.map((f) => f.y + f.h));
      selected.forEach((f) => { f.y = clamp(Math.round(maxB - f.h), 0, SHEET_HEIGHT - f.h); });
      showToast('아래쪽으로 정렬했습니다.');
    } else if (action === 'size-max-w') {
      const maxW = Math.max(...selected.map((f) => f.w));
      selected.forEach((f) => {
        f.w = maxW;
        f.x = clamp(f.x, 0, SHEET_WIDTH - f.w);
      });
      showToast('가장 큰 칸의 너비에 맞췄습니다.');
    } else if (action === 'size-max-h') {
      const maxH = Math.max(...selected.map((f) => f.h));
      selected.forEach((f) => {
        f.h = maxH;
        f.y = clamp(f.y, 0, SHEET_HEIGHT - f.h);
      });
      showToast('가장 큰 칸의 높이에 맞췄습니다.');
    } else if (action === 'size-max-both') {
      const maxW = Math.max(...selected.map((f) => f.w));
      const maxH = Math.max(...selected.map((f) => f.h));
      selected.forEach((f) => {
        f.w = maxW;
        f.h = maxH;
        f.x = clamp(f.x, 0, SHEET_WIDTH - f.w);
        f.y = clamp(f.y, 0, SHEET_HEIGHT - f.h);
      });
      showToast('가장 큰 칸의 너비·높이에 맞췄습니다.');
    } else if (action === 'size-min-w') {
      const minW = Math.min(...selected.map((f) => f.w));
      selected.forEach((f) => { f.w = Math.max(MIN_FIELD_SIZE, minW); });
      showToast('가장 작은 칸의 너비에 맞췄습니다.');
    } else if (action === 'size-min-h') {
      const minH = Math.min(...selected.map((f) => f.h));
      selected.forEach((f) => { f.h = Math.max(MIN_FIELD_SIZE, minH); });
      showToast('가장 작은 칸의 높이에 맞췄습니다.');
    } else if (action === 'size-min-both') {
      const minW = Math.min(...selected.map((f) => f.w));
      const minH = Math.min(...selected.map((f) => f.h));
      selected.forEach((f) => {
        f.w = Math.max(MIN_FIELD_SIZE, minW);
        f.h = Math.max(MIN_FIELD_SIZE, minH);
      });
      showToast('가장 작은 칸의 너비·높이에 맞췄습니다.');
    } else if (action === 'distribute-h') {
      if (selected.length < 3) {
        showToast('가로 간격 맞춤은 3개 이상 선택 시 사용할 수 있습니다.');
        return;
      }
      const sorted = [...selected].sort((a, b) => a.x - b.x);
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const totalFieldsW = sorted.reduce((sum, f) => sum + f.w, 0);
      const totalSpan = (last.x + last.w) - first.x;
      const gap = (totalSpan - totalFieldsW) / (sorted.length - 1);
      let cursor = first.x + first.w + gap;
      for (let i = 1; i < sorted.length - 1; i++) {
        sorted[i].x = clamp(Math.round(cursor), 0, SHEET_WIDTH - sorted[i].w);
        cursor += sorted[i].w + gap;
      }
      showToast('가로 간격을 균등하게 맞췄습니다.');
    } else if (action === 'distribute-v') {
      if (selected.length < 3) {
        showToast('세로 간격 맞춤은 3개 이상 선택 시 사용할 수 있습니다.');
        return;
      }
      const sorted = [...selected].sort((a, b) => a.y - b.y);
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const totalFieldsH = sorted.reduce((sum, f) => sum + f.h, 0);
      const totalSpan = (last.y + last.h) - first.y;
      const gap = (totalSpan - totalFieldsH) / (sorted.length - 1);
      let cursor = first.y + first.h + gap;
      for (let i = 1; i < sorted.length - 1; i++) {
        sorted[i].y = clamp(Math.round(cursor), 0, SHEET_HEIGHT - sorted[i].h);
        cursor += sorted[i].h + gap;
      }
      showToast('세로 간격을 균등하게 맞췄습니다.');
    }

    pushHistory();
    renderAllFields();
    renderPageThumbnails();
    syncSelectionUI();
  }

  /* =========================================
      11. Speech-Bubble Field Property Popover & Help Tooltips
      ========================================= */
  function closeHelpTooltip() {
    helpTooltipPortal.classList.remove('is-open');
    if (activeHelpTrigger) {
      activeHelpTrigger.classList.remove('is-active');
    }
    activeHelpKey = null;
    activeHelpTrigger = null;
  }

  function openHelpTooltip(key, triggerBtn) {
    if (activeHelpTrigger === triggerBtn && helpTooltipPortal.classList.contains('is-open')) {
      closeHelpTooltip();
      return;
    }
    closeHelpTooltip();

    const copy = (HELP_TEXTS[key] || '').trim();
    if (!copy) return;

    activeHelpKey = key;
    activeHelpTrigger = triggerBtn;
    triggerBtn.classList.add('is-active');

    helpTooltipContent.textContent = copy;
    helpTooltipPortal.classList.add('is-open');
    helpTooltipPortal.classList.remove('is-left', 'is-right');

    const trigRect = triggerBtn.getBoundingClientRect();
    const ttRect = helpTooltipPortal.getBoundingClientRect();
    const spaceRight = window.innerWidth - trigRect.right;

    let left;
    if (spaceRight >= ttRect.width + 18) {
      helpTooltipPortal.classList.add('is-right');
      left = trigRect.right + 10;
    } else {
      helpTooltipPortal.classList.add('is-left');
      left = Math.max(10, trigRect.left - ttRect.width - 10);
    }

    const top = clamp(trigRect.top + trigRect.height / 2 - ttRect.height / 2, 10, window.innerHeight - ttRect.height - 10);
    helpTooltipPortal.style.left = Math.round(left) + 'px';
    helpTooltipPortal.style.top = Math.round(top) + 'px';

    const arrowTop = clamp(trigRect.top + trigRect.height / 2 - top, 12, Math.max(12, ttRect.height - 12));
    helpTooltipArrow.style.top = Math.round(arrowTop) + 'px';
  }

  function helpBtnHtml(key) {
    return `<button type="button" class="help-icon-btn" data-help-key="${key}" aria-label="도움말">?</button>`;
  }

  function buildSignerControlHtml(field) {
    if (field.type === 'auto') {
      return `
        <select class="fp-select" disabled aria-label="서명자">
          <option selected>사전등록</option>
        </select>
      `;
    }

    const current = getSignerObj(field.signer);
    const curTokens = deriveColorTokens(current.color);

    const rowsHtml = signers.map((s) => {
      const t = deriveColorTokens(s.color);
      const isSelected = s.id === field.signer;
      const isEditing = editingSignerColorId === s.id;
      const paletteBtnHtml = s.isPre ? '' : `
        <button type="button" class="signer-color-edit-btn ${isEditing ? 'is-active' : ''}" data-edit-color-signer="${s.id}" title="색상 변경" aria-label="${escapeHtml(s.label)} 색상 변경">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="13.5" cy="6.5" r=".5" fill="currentColor"></circle>
            <circle cx="17.5" cy="10.5" r=".5" fill="currentColor"></circle>
            <circle cx="8.5" cy="7.5" r=".5" fill="currentColor"></circle>
            <circle cx="6.5" cy="12.5" r=".5" fill="currentColor"></circle>
            <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.5-.75 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c3.31 0 6-2.69 6-6 0-4.96-4.49-9-10-9z"></path>
          </svg>
        </button>
      `;

      let pickerHtml = '';
      if (isEditing && !s.isPre) {
        const dotsHtml = CURATED_SIGNER_COLORS.map((hex) => {
          const dt = deriveColorTokens(hex);
          const isCur = s.color.toUpperCase() === hex.toUpperCase();
          return `
            <button type="button" class="signer-palette-dot ${isCur ? 'is-current' : ''}" data-pick-signer="${s.id}" data-pick-hex="${hex}" style="background-color:${dt.bgOpaque};border-color:${dt.border};" title="${hex}" aria-label="색상 ${hex}"></button>
          `;
        }).join('');

        pickerHtml = `
          <div class="signer-color-picker-panel" data-color-panel="${s.id}">
            <div class="signer-palette-grid">${dotsHtml}</div>
            <div class="signer-custom-color-row">
              <span>직접 선택</span>
              <label class="signer-custom-color-label">
                <input type="color" class="signer-custom-color-input" data-custom-color-signer="${s.id}" value="${s.color}" />
                <span>컬러 피커</span>
              </label>
            </div>
          </div>
        `;
      }

      return `
        <div class="signer-dropdown__row">
          <button type="button" class="signer-dropdown__item ${isSelected ? 'is-active' : ''}" data-select-signer="${s.id}">
            <span class="signer-swatch" style="background-color:${t.bgOpaque};border-color:${t.border};"></span>
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(s.label)}</span>
          </button>
          ${paletteBtnHtml}
        </div>
        ${pickerHtml}
      `;
    }).join('');

    return `
      <div class="signer-dropdown" id="fpSignerDropdown">
        <button type="button" class="signer-dropdown__trigger" id="fpSignerTrigger">
          <span class="signer-dropdown__value">
            <span class="signer-swatch" style="background-color:${curTokens.bgOpaque};border-color:${curTokens.border};"></span>
            <span>${escapeHtml(current.label)}</span>
          </span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </button>
        <div class="signer-dropdown__menu" id="fpSignerMenu">
          <div class="signer-dropdown__list">${rowsHtml}</div>
        </div>
      </div>
    `;
  }

  function buildToggleRowHtml(label, helpKey, propName, checked) {
    return `
      <div class="fp-row-between">
        <span class="fp-label">${label} ${helpBtnHtml(helpKey)}</span>
        <label class="fp-switch">
          <input type="checkbox" data-prop="${propName}" ${checked ? 'checked' : ''} />
          <span class="fp-switch__slider"></span>
        </label>
      </div>
    `;
  }

  function buildAlignAndSizeHtml(field) {
    return `
      <div class="fp-split-row">
        <div class="fp-group">
          <span class="fp-label">글자 위치 ${helpBtnHtml('textAlign')}</span>
          <div class="fp-align-pair">
            <select class="fp-select" data-prop="alignH">
              <option value="left" ${field.alignH === 'left' ? 'selected' : ''}>가로 왼쪽</option>
              <option value="center" ${field.alignH === 'center' ? 'selected' : ''}>가로 가운데</option>
              <option value="right" ${field.alignH === 'right' ? 'selected' : ''}>가로 오른쪽</option>
            </select>
            <select class="fp-select" data-prop="alignV">
              <option value="top" ${field.alignV === 'top' ? 'selected' : ''}>세로 위쪽</option>
              <option value="middle" ${field.alignV === 'middle' ? 'selected' : ''}>세로 가운데</option>
              <option value="bottom" ${field.alignV === 'bottom' ? 'selected' : ''}>세로 아래쪽</option>
            </select>
          </div>
        </div>
        <div class="fp-group">
          <span class="fp-label">글자 크기 ${helpBtnHtml('fontSize')}</span>
          <input type="number" class="fp-input" data-prop="fontSize" min="8" max="48" value="${field.fontSize || 15}" />
        </div>
      </div>
    `;
  }

  function renderFieldPopover(field, keepSignerMenuOpen = false) {
    fpTitle.textContent = FIELD_TYPE_TITLES[field.type] || '칸 설정';

    const pageOptionsHtml = Array.from({ length: TOTAL_PAGES }, (_, idx) => {
      const pNum = idx + 1;
      return `<option value="${pNum}" ${field.page === pNum ? 'selected' : ''}>${pNum}페이지</option>`;
    }).join('');

    let html = `
      <div class="fp-group" style="display: none;">
        <span class="fp-label">페이지</span>
        <select class="fp-select" data-field-page>${pageOptionsHtml}</select>
      </div>
      <div class="fp-group">
        <span class="fp-label">서명자 ${helpBtnHtml('signer')}</span>
        ${buildSignerControlHtml(field)}
      </div>
    `;

    if (field.type !== 'auto') {
      html += buildToggleRowHtml('필수 입력', 'required', 'required', !!field.required);
    }

    if (field.type === 'signature') {
      html += `
        <div class="fp-group">
          <span class="fp-label">서명 종류 ${helpBtnHtml('signType')}</span>
          <div class="fp-seg-group">
            <button type="button" class="fp-seg-btn ${field.signType === 'sign' ? 'is-active' : ''}" data-sign-type="sign">${field.signType === 'sign' ? '✓ ' : ''}서명</button>
            <button type="button" class="fp-seg-btn ${field.signType === 'stamp' ? 'is-active' : ''}" data-sign-type="stamp">${field.signType === 'stamp' ? '✓ ' : ''}도장</button>
            <button type="button" class="fp-seg-btn ${field.signType === 'choice' ? 'is-active' : ''}" data-sign-type="choice">${field.signType === 'choice' ? '✓ ' : ''}서명자가 선택</button>
          </div>
        </div>
        ${buildToggleRowHtml('대표 서명 (주서명)', 'primarySign', 'primarySign', !!field.primarySign)}
      `;
    } else if (field.type === 'checkbox') {
      html += `
        <div class="fp-group">
          <span class="fp-label">그룹명 ${helpBtnHtml('groupName')}</span>
          <input type="text" class="fp-input" data-prop="groupName" placeholder="예: agree_option" value="${escapeHtml(field.groupName || '')}" />
        </div>
        <div class="fp-group">
          <span class="fp-label">값 ${helpBtnHtml('value')}</span>
          <input type="text" class="fp-input" data-prop="value" placeholder="예: yes" value="${escapeHtml(field.value || '')}" />
        </div>
      `;
    } else if (field.type === 'select') {
      const opts = Array.isArray(field.options) && field.options.length ? field.options : ['옵션 1', '옵션 2'];
      const optRows = opts.map((opt, idx) => `
        <div class="fp-option-row" draggable="true" data-opt-idx="${idx}">
          <span class="fp-option-drag" title="끌어서 순서 변경">⋮⋮</span>
          <input type="text" class="fp-input" data-opt-input="${idx}" value="${escapeHtml(opt)}" placeholder="선택지 입력" />
          <button type="button" class="fp-option-del" data-opt-del="${idx}" aria-label="선택지 삭제">×</button>
        </div>
      `).join('');

      html += `
        <div class="fp-group">
          <span class="fp-label">항목명 ${helpBtnHtml('fieldName')}</span>
          <input type="text" class="fp-input" data-prop="fieldName" placeholder="예: 계약 유형" value="${escapeHtml(field.fieldName || '')}" />
        </div>
        <div class="fp-group">
          <div class="fp-row-between">
            <span class="fp-label">선택지 ${helpBtnHtml('options')}</span>
            <span class="fp-count">${opts.length}개</span>
          </div>
          <div class="fp-options-list" id="fpOptionsList">${optRows}</div>
          <button type="button" class="fp-add-option-btn" id="fpAddOptionBtn">+ 선택지 추가</button>
        </div>
        <div class="fp-row-between">
          <span class="fp-label">글자 크기 ${helpBtnHtml('fontSize')}</span>
          <input type="number" class="fp-input" data-prop="fontSize" min="8" max="48" value="${field.fontSize || 15}" style="width:76px;" />
        </div>
      `;
    } else if (field.type === 'text') {
      const formats = ['텍스트', '숫자', '수', '날짜', '시간', '전화/팩스', '이메일', '주민등록번호', '사업자번호'];
      const formatOptions = formats.map((fmt) => `<option value="${fmt}" ${(field.inputFormat || '텍스트') === fmt ? 'selected' : ''}>${fmt}</option>`).join('');
      html += `
        <div class="fp-group">
          <span class="fp-label">항목명 ${helpBtnHtml('fieldName')}</span>
          <input type="text" class="fp-input" data-prop="fieldName" placeholder="예: 계약자 성명" value="${escapeHtml(field.fieldName || '')}" />
        </div>
        <div class="fp-group">
          <span class="fp-label">입력 형식 ${helpBtnHtml('inputFormat')}</span>
          <select class="fp-select" data-prop="inputFormat">${formatOptions}</select>
        </div>
        ${buildToggleRowHtml('자동 줄바꿈', 'autoWrap', 'autoWrap', !!field.autoWrap)}
        ${buildAlignAndSizeHtml(field)}
      `;
    } else if (field.type === 'image') {
      const isPre = field.signer === 'pre';
      const methods = ['직접등록', '이미지 파일 첨부', 'URL 등록'];
      const methodOptions = methods.map((m) => `<option value="${m}" ${(field.uploadMethod || '직접등록') === m ? 'selected' : ''}>${m}</option>`).join('');
      html += `
        <div class="fp-group">
          <span class="fp-label">등록 방식 ${helpBtnHtml('uploadMethod')}</span>
          <select class="fp-select" data-prop="uploadMethod" ${isPre ? '' : 'disabled'}>${methodOptions}</select>
        </div>
        <div class="fp-group">
          <span class="fp-label">항목명 ${helpBtnHtml('fieldName')}</span>
          <input type="text" class="fp-input" data-prop="fieldName" placeholder="예: 사업자등록증" value="${escapeHtml(field.fieldName || '')}" />
        </div>
      `;
    } else if (field.type === 'auto') {
      const autoItemsHtml = AUTO_FILL_ITEMS.map((item) => `
        <button type="button" class="fp-autofill-item ${field.autoItem === item ? 'is-selected' : ''}" data-auto-item="${escapeHtml(item)}">
          <span>${escapeHtml(item)}</span>
          ${field.autoItem === item ? '<span>✓</span>' : ''}
        </button>
      `).join('');

      html += `
        <div class="fp-group">
          <span class="fp-label">항목 ${helpBtnHtml('autoItem')}</span>
          <div class="fp-autofill-box">
            <div class="fp-autofill-search-wrap">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
              <input type="text" class="fp-autofill-search" id="fpAutoSearch" placeholder="항목명 검색" />
            </div>
            <div class="fp-autofill-list" id="fpAutoList">${autoItemsHtml}</div>
          </div>
        </div>
        ${buildToggleRowHtml('자동 줄바꿈', 'autoWrap', 'autoWrap', !!field.autoWrap)}
        ${buildAlignAndSizeHtml(field)}
      `;
    }

    html += buildToggleRowHtml('배경 가리기', 'hideBg', 'hideBg', !!field.hideBg);

    fpBody.innerHTML = html;
    bindFieldPopoverEvents(field);

    if (keepSignerMenuOpen) {
      const dd = document.getElementById('fpSignerDropdown');
      if (dd) dd.classList.add('is-open');
    }
  }

  function bindFieldPopoverEvents(field) {
    // Move field to another page (1..TOTAL_PAGES)
    const pageSelect = fpBody.querySelector('[data-field-page]');
    if (pageSelect) {
      pageSelect.addEventListener('change', () => {
        const targetPage = clamp(parseInt(pageSelect.value, 10) || 1, 1, TOTAL_PAGES);
        if (field.page === targetPage) return;
        field.page = targetPage;
        field.x = clamp(field.x, 0, SHEET_WIDTH - field.w);
        field.y = clamp(field.y, 0, SHEET_HEIGHT - field.h);
        pushHistory();
        renderAllFields();
        renderPageThumbnails();
        scrollToPage(targetPage);
        syncSelectionUI();
        showToast(`${targetPage}페이지로 이동했습니다.`);
      });
    }

    // Signer Custom Dropdown
    const signerDropdown = document.getElementById('fpSignerDropdown');
    const signerTrigger = document.getElementById('fpSignerTrigger');
    if (signerDropdown && signerTrigger) {
      signerTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !signerDropdown.classList.contains('is-open');
        signerDropdown.classList.toggle('is-open', willOpen);
        if (!willOpen) editingSignerColorId = null;
      });

      signerDropdown.querySelectorAll('[data-select-signer]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const newSignerId = btn.dataset.selectSigner;
          field.signer = newSignerId;
          if (field.type === 'image' && newSignerId !== 'pre') {
            field.uploadMethod = '직접등록';
          }
          editingSignerColorId = null;
          pushHistory();
          updateSingleFieldDOM(field.id);
          renderPageThumbnails();
          renderFieldPopover(field, false);
          positionFieldPopover();
        });
      });

      signerDropdown.querySelectorAll('[data-edit-color-signer]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetId = btn.dataset.editColorSigner;
          editingSignerColorId = editingSignerColorId === targetId ? null : targetId;
          renderFieldPopover(field, true);
          positionFieldPopover();
        });
      });

      signerDropdown.querySelectorAll('[data-pick-hex]').forEach((dot) => {
        dot.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetSigner = getSignerObj(dot.dataset.pickSigner);
          if (targetSigner) {
            targetSigner.color = dot.dataset.pickHex;
            renderAllFields();
            renderPageThumbnails();
            renderFieldPopover(field, true);
            positionFieldPopover();
            showToast(`${targetSigner.label} 색상을 변경했습니다.`);
          }
        });
      });

      signerDropdown.querySelectorAll('[data-custom-color-signer]').forEach((picker) => {
        picker.addEventListener('input', (e) => {
          e.stopPropagation();
          const targetSigner = getSignerObj(picker.dataset.customColorSigner);
          if (targetSigner) {
            targetSigner.color = picker.value.toUpperCase();
            renderAllFields();
            renderPageThumbnails();
            const triggerSwatch = signerTrigger.querySelector('.signer-swatch');
            if (triggerSwatch && field.signer === targetSigner.id) {
              const t = deriveColorTokens(targetSigner.color);
              triggerSwatch.style.backgroundColor = t.bgOpaque;
              triggerSwatch.style.borderColor = t.border;
            }
          }
        });
        picker.addEventListener('change', () => {
          renderFieldPopover(field, true);
          positionFieldPopover();
        });
      });
    }

    // Standard Props (Inputs, Selects, Toggles)
    fpBody.querySelectorAll('[data-prop]').forEach((ctrl) => {
      const prop = ctrl.dataset.prop;
      const eventName = ctrl.type === 'text' || ctrl.type === 'number' ? 'input' : 'change';
      ctrl.addEventListener(eventName, () => {
        if (ctrl.type === 'checkbox') {
          field[prop] = ctrl.checked;
          if (prop === 'primarySign' && ctrl.checked) {
            fields.forEach((other) => {
              if (other.id !== field.id && other.type === 'signature' && other.signer === field.signer) {
                other.primarySign = false;
                updateSingleFieldDOM(other.id);
              }
            });
          }
          pushHistory();
        } else if (ctrl.type === 'number') {
          field[prop] = clamp(parseInt(ctrl.value, 10) || 15, 8, 48);
        } else {
          field[prop] = ctrl.value;
          if (ctrl.tagName === 'SELECT') pushHistory();
        }
        updateSingleFieldDOM(field.id);
        renderPageThumbnails();
      });

      if (ctrl.type === 'text' || ctrl.type === 'number') {
        ctrl.addEventListener('change', () => pushHistory());
      }
    });

    // Sign Type Segmented Buttons
    fpBody.querySelectorAll('[data-sign-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextType = btn.dataset.signType;
        if (field.signType === nextType) return;
        field.signType = nextType;
        if (nextType === 'stamp') {
          field.w = 68;
          field.h = 68;
        } else if (field.w === 68 && field.h === 68) {
          field.w = 180;
          field.h = 54;
        }
        field.x = clamp(field.x, 0, SHEET_WIDTH - field.w);
        field.y = clamp(field.y, 0, SHEET_HEIGHT - field.h);
        pushHistory();
        updateSingleFieldDOM(field.id);
        renderPageThumbnails();
        renderFieldPopover(field, false);
        positionFieldPopover();
      });
    });

    // Select Box Options Editing, Reordering & Adding
    const optionsList = document.getElementById('fpOptionsList');
    const addOptionBtn = document.getElementById('fpAddOptionBtn');
    if (optionsList) {
      let dragOptIdx = null;
      optionsList.querySelectorAll('.fp-option-row').forEach((row) => {
        row.addEventListener('dragstart', () => {
          dragOptIdx = Number(row.dataset.optIdx);
        });
        row.addEventListener('dragover', (e) => e.preventDefault());
        row.addEventListener('drop', (e) => {
          e.preventDefault();
          const dropIdx = Number(row.dataset.optIdx);
          if (dragOptIdx === null || dragOptIdx === dropIdx) return;
          const [moved] = field.options.splice(dragOptIdx, 1);
          field.options.splice(dropIdx, 0, moved);
          pushHistory();
          updateSingleFieldDOM(field.id);
          renderFieldPopover(field, false);
          positionFieldPopover();
        });
      });

      optionsList.querySelectorAll('[data-opt-input]').forEach((inp) => {
        const idx = Number(inp.dataset.optInput);
        inp.addEventListener('input', () => {
          field.options[idx] = inp.value;
          updateSingleFieldDOM(field.id);
        });
        inp.addEventListener('change', () => pushHistory());
      });

      optionsList.querySelectorAll('[data-opt-del]').forEach((delBtn) => {
        delBtn.addEventListener('click', () => {
          if (field.options.length <= 2) {
            showToast('선택지는 최소 2개 이상 입력해야 합니다.');
            return;
          }
          const idx = Number(delBtn.dataset.optDel);
          field.options.splice(idx, 1);
          pushHistory();
          updateSingleFieldDOM(field.id);
          renderFieldPopover(field, false);
          positionFieldPopover();
        });
      });
    }

    if (addOptionBtn) {
      addOptionBtn.addEventListener('click', () => {
        if (!Array.isArray(field.options)) field.options = [];
        field.options.push(`새 선택지 ${field.options.length + 1}`);
        pushHistory();
        updateSingleFieldDOM(field.id);
        renderFieldPopover(field, false);
        positionFieldPopover();
      });
    }

    // Auto-fill Search & Item Selection
    const autoSearch = document.getElementById('fpAutoSearch');
    const autoList = document.getElementById('fpAutoList');
    if (autoSearch && autoList) {
      autoSearch.addEventListener('input', () => {
        const q = autoSearch.value.trim().toLowerCase();
        autoList.querySelectorAll('.fp-autofill-item').forEach((itemBtn) => {
          const txt = (itemBtn.dataset.autoItem || '').toLowerCase();
          itemBtn.style.display = txt.includes(q) ? 'flex' : 'none';
        });
      });

      autoList.querySelectorAll('[data-auto-item]').forEach((itemBtn) => {
        itemBtn.addEventListener('click', () => {
          field.autoItem = itemBtn.dataset.autoItem;
          pushHistory();
          updateSingleFieldDOM(field.id);
          renderPageThumbnails();
          renderFieldPopover(field, false);
          positionFieldPopover();
        });
      });
    }
  }

  function positionFieldPopover(preserveSide = false) {
    if (selectedIds.size !== 1 || isDraggingOrResizing || !fieldPopover.classList.contains('is-open')) {
      return;
    }
    const onlyId = Array.from(selectedIds)[0];
    const fieldDom = pagesStack.querySelector(`.canvas-field[data-field-id="${onlyId}"]`);
    if (!fieldDom) {
      hideFieldPopover();
      return;
    }

    const fRect = fieldDom.getBoundingClientRect();
    const canvasRect = canvasScroll.getBoundingClientRect();

    // Hide popover when the selected field scrolls outside the visible canvas viewport
    const isOutOfView =
      fRect.bottom <= canvasRect.top + 6 ||
      fRect.top >= canvasRect.bottom - 6 ||
      fRect.right <= canvasRect.left + 6 ||
      fRect.left >= canvasRect.right - 6;

    if (isOutOfView) {
      fieldPopover.style.visibility = 'hidden';
      fieldPopover.style.pointerEvents = 'none';
      return;
    }

    fieldPopover.style.visibility = 'visible';
    fieldPopover.style.pointerEvents = 'auto';

    const gap = 12;
    const pad = 10;
    const popW = fieldPopover.offsetWidth || 318;
    const headerEl = fieldPopover.querySelector('.fp-header');
    const headerH = headerEl ? headerEl.offsetHeight : 42;
    const maxViewportH = Math.round(window.innerHeight * 0.72);
    const naturalPopH = Math.min(headerH + fpBody.scrollHeight + 4, maxViewportH);

    // Anchor to the visible portion of the selected field inside the canvas
    const visTop = Math.max(fRect.top, canvasRect.top);
    const visBottom = Math.min(fRect.bottom, canvasRect.bottom);
    const visLeft = Math.max(fRect.left, canvasRect.left);
    const visRight = Math.min(fRect.right, canvasRect.right);

    const boundTop = canvasRect.top + pad;
    const boundBottom = canvasRect.bottom - pad;
    const boundLeft = canvasRect.left + pad;
    const boundRight = canvasRect.right - pad;

    const availBelow = Math.floor(boundBottom - (visBottom + gap));
    const availAbove = Math.floor((visTop - gap) - boundTop);
    const availRight = Math.floor(boundRight - (visRight + gap));
    const availLeft = Math.floor((visLeft - gap) - boundLeft);

    // Choose side without overlapping the field; preserve current side during scroll while it still fits
    const MIN_VERTICAL_ROOM = 180;
    let placement = 'below';

    if (Math.max(availBelow, availAbove) < MIN_VERTICAL_ROOM && Math.max(availRight, availLeft) >= popW) {
      placement = availRight >= availLeft ? 'side-right' : 'side-left';
    } else {
      const wasAbove = fieldPopover.classList.contains('is-above');
      const wasBelow = fieldPopover.classList.contains('is-below');
      if (preserveSide && wasAbove && availAbove >= naturalPopH) {
        placement = 'above';
      } else if (preserveSide && wasBelow && availBelow >= naturalPopH) {
        placement = 'below';
      } else if (availBelow >= naturalPopH) {
        placement = 'below';
      } else if (availAbove >= naturalPopH) {
        placement = 'above';
      } else {
        placement = availBelow >= availAbove ? 'below' : 'above';
      }
    }

    fieldPopover.classList.remove('is-below', 'is-above', 'is-side-right', 'is-side-left');
    fieldPopover.classList.add('is-' + placement);

    let left = 0;
    let top = 0;

    if (placement === 'below' || placement === 'above') {
      const availH = Math.max(80, placement === 'below' ? availBelow : availAbove);
      const maxPopH = Math.min(availH, maxViewportH);
      fieldPopover.style.maxHeight = maxPopH + 'px';

      // Measure final height after constraining maxHeight so top never overlaps the field
      const actualPopH = Math.min(fieldPopover.offsetHeight || naturalPopH, maxPopH);
      top = placement === 'below' ? (visBottom + gap) : (visTop - gap - actualPopH);

      const anchorCenterX = (visLeft + visRight) / 2;
      left = clamp(anchorCenterX - popW / 2, boundLeft, Math.max(boundLeft, boundRight - popW));
      const caretX = clamp(anchorCenterX - left, 22, popW - 22);
      fieldPopover.style.setProperty('--caret-x', Math.round(caretX) + 'px');
    } else {
      const maxPopH = Math.max(140, Math.min(Math.floor(boundBottom - boundTop), maxViewportH));
      fieldPopover.style.maxHeight = maxPopH + 'px';

      const actualPopH = Math.min(fieldPopover.offsetHeight || naturalPopH, maxPopH);
      const anchorCenterY = (visTop + visBottom) / 2;

      left = placement === 'side-right' ? (visRight + gap) : (visLeft - gap - popW);
      left = clamp(left, boundLeft, Math.max(boundLeft, boundRight - popW));
      top = clamp(anchorCenterY - actualPopH / 2, boundTop, Math.max(boundTop, boundBottom - actualPopH));

      const caretY = clamp(anchorCenterY - top, 22, actualPopH - 22);
      fieldPopover.style.setProperty('--caret-y', Math.round(caretY) + 'px');
    }

    fieldPopover.style.left = Math.round(left) + 'px';
    fieldPopover.style.top = Math.round(top) + 'px';
  }

  function hideFieldPopover() {
    fieldPopover.classList.remove('is-open');
    fieldPopover.style.visibility = '';
    fieldPopover.style.pointerEvents = '';
    fieldPopover.style.maxHeight = '';
    lastPopoverFieldId = null;
    editingSignerColorId = null;
    closeHelpTooltip();
  }

  /* =========================================
      12. Selection Synchronization & Deletion
      ========================================= */
  function syncSelectionUI() {
    updateFieldSelectionClassesOnly();
    updateRightDockState();

    if (selectedIds.size === 1 && !isDraggingOrResizing) {
      const onlyId = Array.from(selectedIds)[0];
      const field = getFieldById(onlyId);
      if (field) {
        const isSameField = lastPopoverFieldId === field.id && fieldPopover.classList.contains('is-open');
        lastPopoverFieldId = field.id;
        renderFieldPopover(field, false);
        fieldPopover.classList.add('is-open');
        positionFieldPopover(isSameField);
        return;
      }
    }
    hideFieldPopover();
  }

  function deleteSelectedFields() {
    if (selectedIds.size === 0) return;
    const deleted = getSelectedFields();
    const labelMsg = deleted.length === 1
      ? `${FIELD_TYPE_NAMES[deleted[0].type]}을 삭제했습니다.`
      : `선택한 ${deleted.length}개의 칸을 삭제했습니다.`;

    fields = fields.filter((f) => !selectedIds.has(f.id));
    selectedIds.clear();
    pushHistory();
    renderAllFields();
    renderPageThumbnails();
    syncSelectionUI();
    showToast(labelMsg, { showUndo: true, duration: 4000 });
  }

  function commitArrowNudgeHistory() {
    clearTimeout(arrowNudgeHistoryTimer);
    arrowNudgeHistoryTimer = null;
    if (!hasPendingArrowNudge) return;
    hasPendingArrowNudge = false;
    pushHistory();
    renderPageThumbnails();
  }

  function nudgeSelectedFields(dx, dy) {
    const selected = getSelectedFields();
    if (selected.length === 0) return;

    let changed = false;
    selected.forEach((f) => {
      const nextX = clamp(Math.round(f.x + dx), 0, SHEET_WIDTH - f.w);
      const nextY = clamp(Math.round(f.y + dy), 0, SHEET_HEIGHT - f.h);
      if (nextX !== f.x || nextY !== f.y) {
        f.x = nextX;
        f.y = nextY;
        changed = true;
        const dom = pagesStack.querySelector(`.canvas-field[data-field-id="${f.id}"]`);
        if (dom) {
          dom.style.left = nextX + 'px';
          dom.style.top = nextY + 'px';
        }
      }
    });

    if (!changed) return;

    closeHelpTooltip();
    positionFieldPopover(true);
    hasPendingArrowNudge = true;
    clearTimeout(arrowNudgeHistoryTimer);
    arrowNudgeHistoryTimer = setTimeout(commitArrowNudgeHistory, 350);
  }

  /* =========================================
      13. Fullscreen Signer Preview View
      ========================================= */
  function getPreviewSigners() {
    const list = signers.filter((s) => !s.isPre).map((s) => ({
      id: s.id,
      label: s.label,
      color: s.color
    }));
    const totalTarget = Math.max(12, list.length);
    for (let i = list.length + 1; i <= totalTarget; i++) {
      const hex = CURATED_SIGNER_COLORS[(i - 1) % CURATED_SIGNER_COLORS.length];
      list.push({ id: `signer${i}`, label: `서명자 ${i}`, color: hex });
    }
    return list;
  }

  function getPreviewSignerObj(signerId) {
    const list = getPreviewSigners();
    return list.find((s) => s.id === signerId) || list[0];
  }

  function renderPreviewSignerDropdown() {
    const pvSigners = getPreviewSigners();
    const active = getPreviewSignerObj(previewSignerId);
    const activeTokens = deriveColorTokens(active.color);

    pvSignerCurrentLabel.textContent = active.label;
    pvSignerCurrentSwatch.style.backgroundColor = activeTokens.bgOpaque;
    pvSignerCurrentSwatch.style.borderColor = activeTokens.border;

    pvBannerText.innerHTML = `<strong>${escapeHtml(active.label)}</strong>에게 이렇게 보입니다. 자동 입력 칸에는 예시 값이 표시되고 있으며, 실제 값은 계약을 보낼 때 채워집니다.`;

    pvLegendMineSwatch.style.setProperty('--signer-bg-opaque', activeTokens.bgOpaque);
    pvLegendMineSwatch.style.setProperty('--signer-border', activeTokens.border);

    pvSignerList.innerHTML = pvSigners.map((s) => {
      const t = deriveColorTokens(s.color);
      const isSel = s.id === previewSignerId;
      return `
        <button type="button" class="pv-signer-item ${isSel ? 'is-selected' : ''}" data-pv-signer="${s.id}" role="option" aria-selected="${isSel}">
          <span style="display:inline-flex;align-items:center;gap:7px;">
            <span class="signer-swatch" style="background-color:${t.bgOpaque};border-color:${t.border};"></span>
            <span>${escapeHtml(s.label)}</span>
          </span>
          ${isSel ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
        </button>
      `;
    }).join('');

    pvSignerFooter.textContent = `총 ${pvSigners.length}명 · 스크롤하여 더 보기`;

    pvSignerList.querySelectorAll('[data-pv-signer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        previewSignerId = btn.dataset.pvSigner;
        pvSignerDropdown.classList.remove('is-open');
        pvSignerTrigger.setAttribute('aria-expanded', 'false');
        renderPreviewSignerDropdown();
        renderPreviewPages();
      });
    });
  }

  function buildPreviewFieldElement(f) {
    const el = document.createElement('div');
    el.style.left = Math.round(f.x) + 'px';
    el.style.top = Math.round(f.y) + 'px';
    el.style.width = Math.round(f.w) + 'px';
    el.style.height = Math.round(f.h) + 'px';
    el.style.zIndex = String(f.z || 1);

    // 1) Auto-fill field -> sample value + "예시 값" tag
    if (f.type === 'auto') {
      el.className = 'pv-field pv-field--auto';
      const sampleVal = AUTO_FILL_SAMPLES[f.autoItem] || `${f.autoItem || '항목'} 예시`;
      const justify = f.alignH === 'center' ? 'center' : (f.alignH === 'right' ? 'flex-end' : 'flex-start');
      el.innerHTML = `
        <div class="pv-auto-value ${f.autoWrap ? 'is-wrap' : ''}" style="font-size:${f.fontSize || 15}px;justify-content:${justify};">${escapeHtml(sampleVal)}</div>
        <span class="pv-sample-tag">예시 값</span>
      `;
      return el;
    }

    const isMine = f.signer === previewSignerId;
    const fieldSigner = getPreviewSignerObj(f.signer);
    const isPre = f.signer === 'pre';

    // 2) Current viewer's field
    if (isMine) {
      const tokens = deriveColorTokens(fieldSigner.color);
      el.className = 'pv-field ' + (f.required ? 'pv-field--mine' : 'pv-field--mine-optional') + (f.hideBg ? ' is-opaque' : '');
      el.style.setProperty('--signer-bg', tokens.bg);
      el.style.setProperty('--signer-bg-opaque', tokens.bgOpaque);
      el.style.setProperty('--signer-border', tokens.border);
      el.style.setProperty('--signer-text', tokens.text);
      el.style.setProperty('--signer-badge', tokens.badge);

      if (f.type === 'signature') {
        const hint = f.signType === 'stamp' ? '여기에 도장' : '여기에 서명';
        const centerTxt = f.signType === 'stamp' ? '도장' : (f.signType === 'choice' ? '서명 / 도장' : '서명');
        el.innerHTML = `
          <span class="pv-field__hint">${hint}</span>
          <span class="field__sign-text">${centerTxt}</span>
        `;
      } else if (f.type === 'checkbox') {
        el.innerHTML = f.required
          ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.45;"><polyline points="5 12.5 10 17.5 19 7.5"></polyline></svg>`
          : '';
      } else if (f.type === 'select') {
        const label = f.fieldName ? `[${f.fieldName}]` : '선택해 주세요';
        el.innerHTML = `
          <span class="pv-field__hint">여기에 선택</span>
          <div class="field__select-inner" style="font-size:${f.fontSize || 15}px;">
            <span class="field__select-label">${escapeHtml(label)}</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
          </div>
        `;
      } else if (f.type === 'text') {
        const formatLabel = f.inputFormat || '텍스트';
        const label = f.fieldName ? `[${f.fieldName}]` : `${formatLabel}`;
        el.innerHTML = `
          <span class="pv-field__hint">여기에 입력</span>
          <div class="field__body" style="align-items:center;font-size:${f.fontSize || 15}px;">
            <span class="field__text-span ${f.autoWrap ? 'is-wrap' : ''}">${escapeHtml(label)}</span>
          </div>
        `;
      } else if (f.type === 'image') {
        const label = f.fieldName ? `[${f.fieldName}]` : '이미지 등록';
        el.innerHTML = `
          <span class="pv-field__hint">여기에 이미지</span>
          <div class="field__image-inner"><span>${escapeHtml(label)}</span></div>
        `;
      }
      return el;
    }

    // 3) Other signer's field (or pre-registered field)
    if (f.type === 'checkbox') {
      el.className = 'pv-field pv-field--other-check';
      return el;
    }

    el.className = 'pv-field pv-field--other';
    const ownerName = isPre ? '사전등록' : fieldSigner.label;
    const actionVerb = f.type === 'signature' ? '서명합니다' : (f.type === 'image' ? '이미지를 등록합니다' : '입력합니다');
    const msg = isPre ? '사전등록 항목입니다' : `${ownerName}이/가 ${actionVerb}`;
    el.innerHTML = `<span class="pv-field__other-text">${escapeHtml(msg)}</span>`;
    return el;
  }

  function renderPreviewPages() {
    previewPagesStack.innerHTML = '';
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const wrapper = document.createElement('div');
      wrapper.className = 'page-wrapper';
      wrapper.dataset.pvPage = String(p);

      const sheet = document.createElement('div');
      sheet.className = 'document-sheet';
      sheet.innerHTML = buildPageStaticHtml(p);

      const layer = document.createElement('div');
      layer.className = 'fields-layer';
      fields.filter((f) => f.page === p).forEach((f) => {
        layer.appendChild(buildPreviewFieldElement(f));
      });

      sheet.appendChild(layer);
      wrapper.appendChild(sheet);
      previewPagesStack.appendChild(wrapper);
    }
  }

  function updatePreviewPaginationUI() {
    pvPageIndicator.textContent = `${previewCurrentPage} / ${TOTAL_PAGES}`;
    btnPvPrevPage.disabled = previewCurrentPage <= 1;
    btnPvNextPage.disabled = previewCurrentPage >= TOTAL_PAGES;
  }

  function scrollPreviewToPage(pageNum) {
    const target = clamp(pageNum, 1, TOTAL_PAGES);
    previewCurrentPage = target;
    updatePreviewPaginationUI();
    const wrap = previewPagesStack.querySelector(`.page-wrapper[data-pv-page="${target}"]`);
    if (wrap) {
      isPreviewProgrammaticScroll = true;
      previewCanvasScroll.scrollTo({
        top: Math.max(0, wrap.offsetTop - 24),
        behavior: 'smooth'
      });
      setTimeout(() => {
        isPreviewProgrammaticScroll = false;
      }, 420);
    }
  }

  function openPreviewScreen() {
    closeHelpTooltip();
    closeAllRightPopovers();
    hideFieldPopover();
    previewCurrentPage = currentPage;
    previewScreen.classList.add('is-open');
    renderPreviewSignerDropdown();
    renderPreviewPages();
    updatePreviewPaginationUI();
    const wrap = previewPagesStack.querySelector(`.page-wrapper[data-pv-page="${previewCurrentPage}"]`);
    previewCanvasScroll.scrollTop = wrap ? Math.max(0, wrap.offsetTop - 24) : 0;
  }

  function closePreviewScreen() {
    previewScreen.classList.remove('is-open');
    pvSignerDropdown.classList.remove('is-open');
    pvSignerTrigger.setAttribute('aria-expanded', 'false');
    syncSelectionUI();
  }

  /* =========================================
      14. Editor Help Modal (4 Tabs)
      ========================================= */
  function setActiveHelpTab(tabKey) {
    helpTabButtons.forEach((btn) => {
      const isTarget = btn.dataset.helpTab === tabKey;
      btn.classList.toggle('is-active', isTarget);
      btn.setAttribute('aria-selected', String(isTarget));
    });
    helpTabPanels.forEach((panel) => {
      panel.classList.toggle('is-active', panel.dataset.helpPanel === tabKey);
    });
  }

  function openHelpModal(tabKey = 'types') {
    closeHelpTooltip();
    closeAllRightPopovers();
    setActiveHelpTab(tabKey);
    helpModal.classList.add('is-open');
  }

  function closeHelpModal() {
    helpModal.classList.remove('is-open');
  }

  /* =========================================
      15. Global Event Listeners & Initialization
      ========================================= */
  // Top Header & Footer Actions
  document.getElementById('btnHeaderClose').addEventListener('click', () => showToast('서식편집 닫기 버튼이 클릭되었습니다.'));
  document.getElementById('btnCancel').addEventListener('click', () => showToast('변경 사항을 취소했습니다.'));
  document.getElementById('btnConfirm').addEventListener('click', () => showToast('서식 편집 내용이 저장되었습니다.'));
  document.getElementById('btnPreview').addEventListener('click', openPreviewScreen);

  // Page List Sidebar Toggle & Hover Tooltip
  btnPanelToggle.addEventListener('click', () => setPageListOpen(!isPageListOpen));
  btnClosePageList.addEventListener('click', () => setPageListOpen(false));
  btnPanelToggle.addEventListener('mouseenter', () => {
    const rect = btnPanelToggle.getBoundingClientRect();
    toolbarTooltipPortal.textContent = isPageListOpen ? '페이지 목록 숨기기' : '페이지 목록 보기';
    toolbarTooltipPortal.classList.add('is-open');
    toolbarTooltipPortal.style.left = Math.round(rect.left) + 'px';
    toolbarTooltipPortal.style.top = Math.round(rect.bottom + 8) + 'px';
  });
  btnPanelToggle.addEventListener('mouseleave', () => {
    toolbarTooltipPortal.classList.remove('is-open');
  });

  // Zoom Controls
  zoomSelect.addEventListener('change', () => {
    zoomMode = zoomSelect.value;
    applyZoom();
  });

  btnZoomIn.addEventListener('click', () => {
    const nextStep = ZOOM_STEPS.find((s) => s > currentScale + 0.02);
    if (nextStep) {
      zoomMode = String(nextStep);
      zoomSelect.value = zoomMode;
      applyZoom();
    }
  });

  btnZoomOut.addEventListener('click', () => {
    const prevStep = [...ZOOM_STEPS].reverse().find((s) => s < currentScale - 0.02);
    if (prevStep) {
      zoomMode = String(prevStep);
      zoomSelect.value = zoomMode;
      applyZoom();
    }
  });

  // Undo / Redo & Toast Undo
  btnUndo.addEventListener('click', () => {
    undo();
    showToast('실행 취소되었습니다.');
  });
  btnRedo.addEventListener('click', redo);
  toastUndoBtn.addEventListener('click', () => {
    undo();
    toastEl.classList.remove('is-visible');
    showToast('삭제를 되돌렸습니다.');
  });

  // Top Toolbar Pagination
  btnPrevPage.addEventListener('click', () => scrollToPage(currentPage - 1));
  btnNextPage.addEventListener('click', () => scrollToPage(currentPage + 1));

  // Onboarding Banner
  document.getElementById('btnCloseBanner').addEventListener('click', () => {
    infoBanner.classList.add('is-hidden');
    setTimeout(() => { applyZoom(); positionFieldPopover(); positionActiveRightPopover(); }, 60);
  });
  document.getElementById('btnDontShowAgain').addEventListener('click', () => {
    infoBanner.classList.add('is-hidden');
    showToast('안내 문구를 숨겼습니다.');
    setTimeout(() => { applyZoom(); positionFieldPopover(); positionActiveRightPopover(); }, 60);
  });

  // Left Dock: Click & Drag to Add Field
  leftDock.querySelectorAll('.dock-tile').forEach((tile) => {
    tile.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', tile.dataset.toolType);
      e.dataTransfer.effectAllowed = 'copy';
    });
    tile.addEventListener('click', () => {
      const type = tile.dataset.toolType;
      const offset = (nextFieldCounter % 5) * 18;
      addNewField(type, currentPage, 220 + offset, 260 + offset);
    });
  });

  // Right Dock: Hover Tooltip (when disabled) & 4 Option Popovers
  rightDockButtons.forEach((btn) => {
    btn.addEventListener('mouseenter', () => {
      if (btn.classList.contains('is-disabled')) {
        dockTooltip.innerHTML = getDisabledDockTooltipHtml(btn);
        dockTooltip.classList.remove('is-hidden');
        positionDockTooltipToButton(btn);
      }
    });
    btn.addEventListener('mouseleave', () => {
      dockTooltip.classList.add('is-hidden');
    });
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (btn.classList.contains('is-disabled')) return;
      const key = btn.dataset.popover;
      const pop = rightPopovers[key];
      if (!pop) return;

      const wasOpen = openRightPopoverKey === key;
      closeAllRightPopovers();
      if (!wasOpen) {
        openRightPopoverKey = key;
        btn.classList.add('is-active');
        pop.classList.add('is-open');
        positionActiveRightPopover();
      }
    });
  });

  Object.values(rightPopovers).forEach((pop) => {
    pop.addEventListener('mousedown', (e) => e.stopPropagation());
    pop.querySelectorAll('.popover-btn[data-action]').forEach((actionBtn) => {
      actionBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        runRightDockAction(actionBtn.dataset.action);
      });
    });
  });

  // Field Property Popover Events
  fieldPopover.addEventListener('mousedown', (e) => e.stopPropagation());
  fpDeleteBtn.addEventListener('click', () => deleteSelectedFields());
  fieldPopover.addEventListener('click', (e) => {
    const helpBtn = e.target.closest('.help-icon-btn');
    if (helpBtn) {
      e.stopPropagation();
      openHelpTooltip(helpBtn.dataset.helpKey, helpBtn);
    }
  });

  // Preview Screen Events
  btnClosePreview.addEventListener('click', closePreviewScreen);
  btnBackToEdit.addEventListener('click', closePreviewScreen);
  pvSignerTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = pvSignerDropdown.classList.toggle('is-open');
    pvSignerTrigger.setAttribute('aria-expanded', String(isOpen));
  });
  btnPvPrevPage.addEventListener('click', () => scrollPreviewToPage(previewCurrentPage - 1));
  btnPvNextPage.addEventListener('click', () => scrollPreviewToPage(previewCurrentPage + 1));

  previewCanvasScroll.addEventListener('scroll', () => {
    if (isPreviewProgrammaticScroll) return;
    const midY = previewCanvasScroll.scrollTop + previewCanvasScroll.clientHeight * 0.35;
    let closestPage = previewCurrentPage;
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const wrap = previewPagesStack.querySelector(`.page-wrapper[data-pv-page="${p}"]`);
      if (wrap && wrap.offsetTop <= midY) {
        closestPage = p;
      }
    }
    if (closestPage !== previewCurrentPage) {
      previewCurrentPage = closestPage;
      updatePreviewPaginationUI();
    }
  });

  // Help Modal (4 Tabs) Events
  document.getElementById('btnHelp').addEventListener('click', () => openHelpModal('types'));
  btnCloseHelpModal.addEventListener('click', closeHelpModal);
  helpModal.addEventListener('mousedown', (e) => {
    if (e.target === helpModal) closeHelpModal();
  });
  helpTabButtons.forEach((btn) => {
    btn.addEventListener('click', () => setActiveHelpTab(btn.dataset.helpTab));
  });

  // Canvas Scroll Sync & Popover Repositioning
  canvasScroll.addEventListener('scroll', () => {
    closeHelpTooltip();
    positionFieldPopover(true);
    if (isProgrammaticScroll) return;
    const midY = canvasScroll.scrollTop + canvasScroll.clientHeight * 0.35;
    let detectedPage = 1;
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const wrap = pageElements[p]?.wrapper;
      if (wrap && wrap.offsetTop <= midY) {
        detectedPage = p;
      }
    }
    if (detectedPage !== currentPage) {
      currentPage = detectedPage;
      updatePageIndicatorUI();
    }
  });

  window.addEventListener('resize', () => {
    closeHelpTooltip();
    applyZoom();
    positionFieldPopover(true);
    positionActiveRightPopover();
  });

  // Capture-Phase Outside Click: Always dismiss Help Tooltip when clicking outside tooltip & '?' icon
  document.addEventListener('mousedown', (e) => {
    if (helpTooltipPortal.classList.contains('is-open')) {
      const insideTooltip = helpTooltipPortal.contains(e.target);
      const onHelpBtn = !!e.target.closest('.help-icon-btn');
      if (!insideTooltip && !onHelpBtn) {
        closeHelpTooltip();
      }
    }
  }, true);

  // Bubble-Phase Outside Click: Dismiss Popovers, Dropdowns & Selection
  document.addEventListener('mousedown', (e) => {
    const target = e.target;

    // Close Signer Dropdown inside Field Popover if clicking elsewhere inside popover
    const fpSignerDd = document.getElementById('fpSignerDropdown');
    if (fpSignerDd && fpSignerDd.classList.contains('is-open') && !fpSignerDd.contains(target)) {
      fpSignerDd.classList.remove('is-open');
      editingSignerColorId = null;
    }

    // Close Preview Signer Dropdown
    if (pvSignerDropdown.classList.contains('is-open') && !pvSignerDropdown.contains(target)) {
      pvSignerDropdown.classList.remove('is-open');
      pvSignerTrigger.setAttribute('aria-expanded', 'false');
    }

    // Close Right Option Popovers
    const inRightDock = rightDock.contains(target) || !!target.closest('.option-popover');
    if (openRightPopoverKey && !inRightDock) {
      closeAllRightPopovers();
    }

    // Clear selection when clicking background canvas chrome outside interactive areas
    const keepSelection =
      !!target.closest('.canvas-field') ||
      canvasScroll.contains(target) ||
      fieldPopover.contains(target) ||
      inRightDock ||
      leftDock.contains(target) ||
      helpTooltipPortal.contains(target) ||
      previewScreen.contains(target) ||
      helpModal.contains(target) ||
      !!target.closest('.sub-toolbar') ||
      !!target.closest('.bottom-footer') ||
      pageListSidebar.contains(target);

    if (!keepSelection && selectedIds.size > 0) {
      selectedIds.clear();
      syncSelectionUI();
    }
  });

  // Global Keyboard Shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (helpTooltipPortal.classList.contains('is-open')) {
        closeHelpTooltip();
        return;
      }
      if (pvSignerDropdown.classList.contains('is-open')) {
        pvSignerDropdown.classList.remove('is-open');
        pvSignerTrigger.setAttribute('aria-expanded', 'false');
        return;
      }
      if (previewScreen.classList.contains('is-open')) {
        closePreviewScreen();
        return;
      }
      if (helpModal.classList.contains('is-open')) {
        closeHelpModal();
        return;
      }
      if (openRightPopoverKey) {
        closeAllRightPopovers();
        return;
      }
      if (selectedIds.size > 0) {
        selectedIds.clear();
        syncSelectionUI();
      }
      return;
    }

    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (previewScreen.classList.contains('is-open') || helpModal.classList.contains('is-open')) return;

    const isMod = e.ctrlKey || e.metaKey;
    if (isMod && e.key.toLowerCase() === 'c') {
      if (selectedIds.size > 0) {
        e.preventDefault();
        copySelectedFields();
      }
      return;
    }
    if (isMod && e.key.toLowerCase() === 'x') {
      if (selectedIds.size > 0) {
        e.preventDefault();
        cutSelectedFields();
      }
      return;
    }
    if (isMod && e.key.toLowerCase() === 'v') {
      if (copiedFields.length > 0) {
        e.preventDefault();
        pasteCopiedFields();
      }
      return;
    }
    if (isMod && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) {
        redo();
      } else {
        undo();
        showToast('실행 취소되었습니다.');
      }
      return;
    }
    if (isMod && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      redo();
      return;
    }
    if (
      selectedIds.size > 0 &&
      (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')
    ) {
      e.preventDefault();
      const step = e.shiftKey ? 20 : (isMod ? 1 : 5);
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft') dx = -step;
      else if (e.key === 'ArrowRight') dx = step;
      else if (e.key === 'ArrowUp') dy = -step;
      else if (e.key === 'ArrowDown') dy = step;
      nudgeSelectedFields(dx, dy);
      return;
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.size > 0) {
      e.preventDefault();
      deleteSelectedFields();
    }
  });

  document.addEventListener('keyup', (e) => {
    if (
      hasPendingArrowNudge &&
      (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')
    ) {
      commitArrowNudgeHistory();
    }
  });

  // Initial Boot
  initPagesDOM();
  bindGlobalMarqueeSelection();
  renderAllFields();
  renderPageThumbnails();
  applyZoom();
  updatePageIndicatorUI();
  syncSelectionUI();
  pushHistory();
});



/* =========================================
   Shared Input Format Validation Rules (9 Types)
   ========================================= */
const INPUT_FORMAT_RULES = {
  '텍스트': {
    placeholder: '텍스트 입력',
    inputMode: 'text',
    regex: /^[\s\S]*$/,
    errorMsg: '텍스트를 입력해 주세요.'
  },
  '숫자': {
    placeholder: '숫자만 입력 (예: 12345)',
    inputMode: 'numeric',
    regex: /^\d+$/,
    errorMsg: '숫자만 입력해 주세요.'
  },
  '수': {
    placeholder: '수 입력 (예: 1,000)',
    inputMode: 'decimal',
    regex: /^-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/,
    errorMsg: '올바른 수 형식으로 입력해 주세요. (예: 1,000)'
  },
  '날짜': {
    placeholder: 'YYYY. MM. DD.',
    inputMode: 'numeric',
    regex: /^(\d{4})[.\-\/]\s?(0[1-9]|1[0-2])[.\-\/]\s?(0[1-9]|[12]\d|3[01])\.?$/,
    format(val) {
      const digits = val.replace(/\D/g, '');
      if (digits.length === 8) {
        return `${digits.slice(0, 4)}. ${digits.slice(4, 6)}. ${digits.slice(6, 8)}.`;
      }
      return val;
    },
    validate(val) {
      const m = val.match(this.regex);
      if (!m) return false;
      const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
      const dt = new Date(y, mo - 1, d);
      return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d;
    },
    errorMsg: '올바른 날짜를 입력해 주세요. (예: 2026. 12. 07.)'
  },
  '시간': {
    placeholder: 'HH:MM (예: 14:30)',
    inputMode: 'numeric',
    regex: /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/,
    format(val) {
      const digits = val.replace(/\D/g, '');
      if (digits.length === 4) return `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
      if (digits.length === 6) return `${digits.slice(0, 2)}:${digits.slice(2, 4)}:${digits.slice(4, 6)}`;
      return val;
    },
    errorMsg: '올바른 시간 형식으로 입력해 주세요. (예: 14:30)'
  },
  '전화/팩스': {
    placeholder: '예: 010-1234-5678',
    inputMode: 'tel',
    regex: /^(?:01[016789]-?\d{3,4}-?\d{4}|02-?\d{3,4}-?\d{4}|0[3-9]\d-?\d{3,4}-?\d{4}|1[568]\d{2}-?\d{4})$/,
    format(val) {
      const d = val.replace(/\D/g, '');
      if (/^02\d{7,8}$/.test(d)) {
        return d.length === 9
          ? `${d.slice(0, 2)}-${d.slice(2, 5)}-${d.slice(5)}`
          : `${d.slice(0, 2)}-${d.slice(2, 6)}-${d.slice(6)}`;
      }
      if (/^1[568]\d{6}$/.test(d)) return `${d.slice(0, 4)}-${d.slice(4)}`;
      if (/^0\d{9,10}$/.test(d)) {
        return d.length === 10
          ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`
          : `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
      }
      return val;
    },
    errorMsg: '올바른 전화/팩스 번호를 입력해 주세요. (예: 010-1234-5678)'
  },
  '이메일': {
    placeholder: 'example@domain.com',
    inputMode: 'email',
    regex: /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/,
    errorMsg: '올바른 이메일 주소를 입력해 주세요.'
  },
  '주민등록번호': {
    placeholder: '000000-0000000',
    inputMode: 'numeric',
    regex: /^\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])-?[1-8]\d{6}$/,
    format(val) {
      const d = val.replace(/\D/g, '');
      return d.length === 13 ? `${d.slice(0, 6)}-${d.slice(6)}` : val;
    },
    errorMsg: '올바른 주민등록번호 13자리를 입력해 주세요.'
  },
  '사업자번호': {
    placeholder: '000-00-00000',
    inputMode: 'numeric',
    regex: /^\d{3}-?\d{2}-?\d{5}$/,
    format(val) {
      const d = val.replace(/\D/g, '');
      return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}` : val;
    },
    errorMsg: '올바른 사업자번호 10자리를 입력해 주세요. (예: 123-45-67890)'
  }
};



/* =========================================
   Document Viewer Mode (.mode-viewer)
   ========================================= */
function initDocumentViewer() {
  const SHEET_WIDTH = 620;
  const SHEET_HEIGHT = 840;
  const TOTAL_PAGES = 4;
  const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];

  const btnThemeLight = document.getElementById('btnThemeLight');
  const btnThemeDark = document.getElementById('btnThemeDark');
  const btnHeaderClose = document.getElementById('btnHeaderClose');
  const btnPanelToggle = document.getElementById('btnPanelToggle');
  const btnClosePageList = document.getElementById('btnClosePageList');
  const pageListSidebar = document.getElementById('pageListSidebar');
  const pageListScroll = document.getElementById('pageListScroll');
  const totalPageCountEl = document.getElementById('totalPageCount');
  const toolbarTooltipPortal = document.getElementById('toolbarTooltipPortal');
  const zoomSelect = document.getElementById('zoomSelect');
  const btnZoomIn = document.getElementById('btnZoomIn');
  const btnZoomOut = document.getElementById('btnZoomOut');
  const btnPrevPage = document.getElementById('btnPrevPage');
  const btnNextPage = document.getElementById('btnNextPage');
  const pageIndicator = document.getElementById('pageIndicator');
  const btnMobilePrevPage = document.getElementById('btnMobilePrevPage');
  const btnMobileNextPage = document.getElementById('btnMobileNextPage');
  const mobilePageIndicator = document.getElementById('mobilePageIndicator');
  const canvasScroll = document.getElementById('canvasScroll');
  const pagesStack = document.getElementById('pagesStack');
  const toastEl = document.getElementById('toast');
  const toastMsgEl = document.getElementById('toastMessage');

  let currentPage = 1;
  let isPageListOpen = true;
  let currentScale = 1;
  let zoomMode = 'fit';
  let isProgrammaticScroll = false;
  let toastTimer = null;
  const pageElements = {};

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function showToast(message, duration = 2200) {
    if (!toastEl || !toastMsgEl) return;
    toastMsgEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), duration);
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    if (isDark) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    if (btnThemeLight && btnThemeDark) {
      btnThemeLight.classList.toggle('is-active', !isDark);
      btnThemeLight.setAttribute('aria-pressed', String(!isDark));
      btnThemeDark.classList.toggle('is-active', isDark);
      btnThemeDark.setAttribute('aria-pressed', String(isDark));
    }
    try { localStorage.setItem('formEditorTheme', isDark ? 'dark' : 'light'); } catch (e) {}
  }

  if (btnThemeLight) btnThemeLight.addEventListener('click', () => applyTheme('light'));
  if (btnThemeDark) btnThemeDark.addEventListener('click', () => applyTheme('dark'));
  try { applyTheme(localStorage.getItem('formEditorTheme') === 'dark' ? 'dark' : 'light'); } catch (e) { applyTheme('light'); }

  function buildPageStaticHtml(pageNum) {
    if (pageNum === 1) {
      return `
        <div class="doc-static-layer">
          <div class="doc-title-box"><h2 class="doc-title">공통 표준계약서</h2></div>
          <div class="skeleton-line w-100"></div>
          <div class="skeleton-line w-95"></div>
          <div class="skeleton-line w-64"></div>
          <h3 class="doc-article-heading">제1조 (계약의 목적)</h3>
          <div class="skeleton-line w-100"></div>
          <div class="skeleton-line w-78"></div>
          <h3 class="doc-article-heading">제2조 (계약기간)</h3>
          <div class="doc-inline-row"><span class="doc-inline-label">계약시작일</span></div>
          <div class="skeleton-line w-90"></div>
          <h3 class="doc-article-heading">제3조 (용어 정의)</h3>
          <div class="skeleton-line w-100"></div>
          <div class="skeleton-line w-100"></div>
          <div class="skeleton-line w-54"></div>
          <div class="doc-signature-labels">
            <div class="doc-party-row"><span class="doc-party-label">위탁자</span></div>
            <div class="doc-party-row doc-party-row--second"><span class="doc-party-label">수탁자</span></div>
            <div class="doc-consent-static"><span class="doc-consent-text">개인정보 수집·이용에 동의합니다 (선택)</span></div>
          </div>
        </div>
        <div class="doc-page-badge">1 / ${TOTAL_PAGES}</div>
      `;
    }
    const articleStart = (pageNum - 1) * 3 + 1;
    return `
      <div class="doc-static-layer">
        <h3 class="doc-article-heading" style="margin-top:0;">제${articleStart}조 (권리 및 의무)</h3>
        <div class="skeleton-line w-100"></div>
        <div class="skeleton-line w-95"></div>
        <div class="skeleton-line w-90"></div>
        <div class="skeleton-line w-64"></div>
        <h3 class="doc-article-heading">제${articleStart + 1}조 (비밀유지)</h3>
        <div class="skeleton-line w-100"></div>
        <div class="skeleton-line w-100"></div>
        <div class="skeleton-line w-78"></div>
        <h3 class="doc-article-heading">제${articleStart + 2}조 (계약의 해지 및 손해배상)</h3>
        <div class="skeleton-line w-100"></div>
        <div class="skeleton-line w-95"></div>
        <div class="skeleton-line w-90"></div>
        <div class="skeleton-line w-54"></div>
        <div style="margin-top:42px;">
          <div class="skeleton-line w-100"></div>
          <div class="skeleton-line w-78"></div>
          <div class="skeleton-line w-64"></div>
        </div>
      </div>
      <div class="doc-page-badge">${pageNum} / ${TOTAL_PAGES}</div>
    `;
  }

  function initPagesDOM() {
    pagesStack.innerHTML = '';
    if (totalPageCountEl) totalPageCountEl.textContent = String(TOTAL_PAGES);
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const wrapper = document.createElement('div');
      wrapper.className = 'page-wrapper';
      wrapper.dataset.page = String(p);
      const sheet = document.createElement('div');
      sheet.className = 'document-sheet';
      sheet.dataset.page = String(p);
      sheet.innerHTML = buildPageStaticHtml(p);
      wrapper.appendChild(sheet);
      pagesStack.appendChild(wrapper);
      pageElements[p] = { wrapper, sheet };
    }
  }

  function computeFitScale(mode = 'fit') {
    const style = window.getComputedStyle(canvasScroll);
    const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    const padY = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
    const availW = Math.max(180, canvasScroll.clientWidth - padX);
    const availH = Math.max(200, canvasScroll.clientHeight - padY);
    const scaleW = availW / SHEET_WIDTH;
    const scaleH = availH / SHEET_HEIGHT;

    if (mode === 'fit-height') return clamp(scaleH, 0.25, 3);
    if (mode === 'fit-width') return clamp(scaleW, 0.25, 3);
    if (window.innerHeight <= 540 && window.innerWidth > window.innerHeight) {
      return clamp(scaleW, 0.35, 1.5);
    }
    return clamp(Math.min(scaleW, scaleH, 1.25), 0.25, 1.25);
  }

  function applyZoom() {
    currentScale = (zoomMode === 'fit' || zoomMode === 'fit-height' || zoomMode === 'fit-width')
      ? computeFitScale(zoomMode)
      : (parseFloat(zoomMode) || 1);

    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const { wrapper, sheet } = pageElements[p];
      wrapper.style.width = Math.round(SHEET_WIDTH * currentScale) + 'px';
      wrapper.style.height = Math.round(SHEET_HEIGHT * currentScale) + 'px';
      sheet.style.transform = `scale(${currentScale})`;
    }
  }

  function renderPageThumbnails() {
    pageListScroll.innerHTML = '';
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'page-thumb-item' + (p === currentPage ? ' is-active' : '');
      btn.dataset.page = String(p);
      btn.setAttribute('aria-label', `${p}페이지로 이동`);

      const card = document.createElement('div');
      card.className = 'page-thumb-card';
      card.innerHTML = p === 1
        ? `<div class="thumb-skel-title"></div><div class="thumb-skel-line" style="width:92%"></div><div class="thumb-skel-line" style="width:74%"></div><div class="thumb-skel-head"></div><div class="thumb-skel-line" style="width:96%"></div><div class="thumb-skel-head"></div><div class="thumb-skel-line" style="width:82%"></div>`
        : `<div class="thumb-skel-head" style="margin-top:2px;"></div><div class="thumb-skel-line" style="width:95%"></div><div class="thumb-skel-line" style="width:86%"></div><div class="thumb-skel-head"></div><div class="thumb-skel-line" style="width:92%"></div><div class="thumb-skel-head"></div><div class="thumb-skel-line" style="width:94%"></div>`;

      const numLabel = document.createElement('span');
      numLabel.className = 'page-thumb-num';
      numLabel.textContent = String(p);
      btn.appendChild(card);
      btn.appendChild(numLabel);
      btn.addEventListener('click', () => scrollToPage(p));
      pageListScroll.appendChild(btn);
    }
  }

  function updatePageIndicatorUI() {
    const text = `${currentPage} / ${TOTAL_PAGES}`;
    if (pageIndicator) pageIndicator.textContent = text;
    if (mobilePageIndicator) mobilePageIndicator.textContent = text;
    const isFirst = currentPage <= 1;
    const isLast = currentPage >= TOTAL_PAGES;
    if (btnPrevPage) btnPrevPage.disabled = isFirst;
    if (btnNextPage) btnNextPage.disabled = isLast;
    if (btnMobilePrevPage) btnMobilePrevPage.disabled = isFirst;
    if (btnMobileNextPage) btnMobileNextPage.disabled = isLast;

    pageListScroll.querySelectorAll('.page-thumb-item').forEach((item) => {
      const isActive = Number(item.dataset.page) === currentPage;
      item.classList.toggle('is-active', isActive);
      if (isActive) item.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    });
  }

  function scrollToPage(pageNum) {
    const target = clamp(pageNum, 1, TOTAL_PAGES);
    currentPage = target;
    updatePageIndicatorUI();
    const wrapper = pageElements[target]?.wrapper;
    if (wrapper) {
      isProgrammaticScroll = true;
      const padTop = parseFloat(window.getComputedStyle(canvasScroll).paddingTop) || 16;
      canvasScroll.scrollTo({ top: Math.max(0, wrapper.offsetTop - padTop), behavior: 'smooth' });
      setTimeout(() => { isProgrammaticScroll = false; }, 420);
    }
  }

  function setPageListOpen(open) {
    isPageListOpen = open;
    pageListSidebar.classList.toggle('is-collapsed', !open);
    btnPanelToggle.classList.toggle('tb-btn--active', open);
    btnPanelToggle.setAttribute('aria-pressed', String(open));
    btnPanelToggle.setAttribute('aria-label', open ? '페이지 목록 숨기기' : '페이지 목록 보기');
    if (toolbarTooltipPortal && toolbarTooltipPortal.classList.contains('is-open')) {
      toolbarTooltipPortal.textContent = open ? '페이지 목록 숨기기' : '페이지 목록 보기';
    }
    setTimeout(applyZoom, 220);
  }

  if (btnHeaderClose) btnHeaderClose.addEventListener('click', () => showToast('문서보기 닫기 버튼이 클릭되었습니다.'));
  btnPanelToggle.addEventListener('click', () => setPageListOpen(!isPageListOpen));
  if (btnClosePageList) btnClosePageList.addEventListener('click', () => setPageListOpen(false));

  if (toolbarTooltipPortal) {
    btnPanelToggle.addEventListener('mouseenter', () => {
      if (window.matchMedia('(hover: none)').matches) return;
      const rect = btnPanelToggle.getBoundingClientRect();
      toolbarTooltipPortal.textContent = isPageListOpen ? '페이지 목록 숨기기' : '페이지 목록 보기';
      toolbarTooltipPortal.classList.add('is-open');
      toolbarTooltipPortal.style.left = Math.round(rect.left) + 'px';
      toolbarTooltipPortal.style.top = Math.round(rect.bottom + 8) + 'px';
    });
    btnPanelToggle.addEventListener('mouseleave', () => toolbarTooltipPortal.classList.remove('is-open'));
  }

  zoomSelect.addEventListener('change', () => { zoomMode = zoomSelect.value; applyZoom(); });
  btnZoomIn.addEventListener('click', () => {
    const next = ZOOM_STEPS.find((s) => s > currentScale + 0.02);
    if (next) { zoomMode = String(next); zoomSelect.value = zoomMode; applyZoom(); }
  });
  btnZoomOut.addEventListener('click', () => {
    const prev = [...ZOOM_STEPS].reverse().find((s) => s < currentScale - 0.02);
    if (prev) { zoomMode = String(prev); zoomSelect.value = zoomMode; applyZoom(); }
  });

  if (btnPrevPage) btnPrevPage.addEventListener('click', () => scrollToPage(currentPage - 1));
  if (btnNextPage) btnNextPage.addEventListener('click', () => scrollToPage(currentPage + 1));
  if (btnMobilePrevPage) btnMobilePrevPage.addEventListener('click', () => scrollToPage(currentPage - 1));
  if (btnMobileNextPage) btnMobileNextPage.addEventListener('click', () => scrollToPage(currentPage + 1));

  canvasScroll.addEventListener('scroll', () => {
    if (isProgrammaticScroll) return;
    const midY = canvasScroll.scrollTop + canvasScroll.clientHeight * 0.35;
    let detected = 1;
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      if (pageElements[p]?.wrapper && pageElements[p].wrapper.offsetTop <= midY) detected = p;
    }
    if (detected !== currentPage) {
      currentPage = detected;
      updatePageIndicatorUI();
    }
  });

  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'PageDown' || e.key === 'ArrowRight') { e.preventDefault(); scrollToPage(currentPage + 1); }
    else if (e.key === 'PageUp' || e.key === 'ArrowLeft') { e.preventDefault(); scrollToPage(currentPage - 1); }
    else if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+')) { e.preventDefault(); btnZoomIn.click(); }
    else if ((e.ctrlKey || e.metaKey) && e.key === '-') { e.preventDefault(); btnZoomOut.click(); }
    else if ((e.ctrlKey || e.metaKey) && e.key === '0') { e.preventDefault(); zoomMode = 'fit'; zoomSelect.value = 'fit'; applyZoom(); }
  });

  let resizeRaf = null;
  window.addEventListener('resize', () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(applyZoom);
  });
  window.addEventListener('orientationchange', () => setTimeout(applyZoom, 120));

  initPagesDOM();
  renderPageThumbnails();
  applyZoom();
  updatePageIndicatorUI();
}



/* =========================================
   Contract Sign Mode (.mode-sign)
   ========================================= */
function initContractSign() {
  if (document.body.dataset.signInited === '1') return;
  document.body.dataset.signInited = '1';

  const SHEET_WIDTH = 620;
  const SHEET_HEIGHT = 840;
  const TOTAL_PAGES = 4;
  const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];
  const STAMP_WIDTH = 68;
  const STAMP_HEIGHT = 68;

  const btnThemeLight = document.getElementById('btnThemeLight');
  const btnThemeDark = document.getElementById('btnThemeDark');
  const btnHeaderClose = document.getElementById('btnHeaderClose');
  const btnPanelToggle = document.getElementById('btnPanelToggle');
  const btnClosePageList = document.getElementById('btnClosePageList');
  const pageListSidebar = document.getElementById('pageListSidebar');
  const pageListScroll = document.getElementById('pageListScroll');
  const totalPageCountEl = document.getElementById('totalPageCount');
  const toolbarTooltipPortal = document.getElementById('toolbarTooltipPortal');
  const zoomSelect = document.getElementById('zoomSelect');
  const btnZoomIn = document.getElementById('btnZoomIn');
  const btnZoomOut = document.getElementById('btnZoomOut');
  const btnPrevPage = document.getElementById('btnPrevPage');
  const btnNextPage = document.getElementById('btnNextPage');
  const pageIndicator = document.getElementById('pageIndicator');
  const canvasScroll = document.getElementById('canvasScroll');
  const pagesStack = document.getElementById('pagesStack');
  const toastEl = document.getElementById('toast');
  const toastMsgEl = document.getElementById('toastMessage');

  const signModal = document.getElementById('signModal');
  const signModalTitle = document.getElementById('signModalTitle');
  const signModalTabs = document.getElementById('signModalTabs');
  const btnCloseSignModal = document.getElementById('btnCloseSignModal');
  const btnCancelSignModal = document.getElementById('btnCancelSignModal');
  const btnApplySignModal = document.getElementById('btnApplySignModal');
  const signTabButtons = Array.from(signModal.querySelectorAll('.sign-tab-btn'));
  const signTabPanes = Array.from(signModal.querySelectorAll('.sign-tab-pane'));

  const signPadCanvas = document.getElementById('signPadCanvas');
  const signPadPlaceholder = document.getElementById('signPadPlaceholder');
  const btnClearSignPad = document.getElementById('btnClearSignPad');

  const stampUploadBox = document.getElementById('stampUploadBox');
  const stampPreviewImg = document.getElementById('stampPreviewImg');
  const stampCameraInput = document.getElementById('stampCameraInput');
  const stampGalleryInput = document.getElementById('stampGalleryInput');
  const btnStampCamera = document.getElementById('btnStampCamera');
  const btnStampGallery = document.getElementById('btnStampGallery');
  const stampRemoveRow = document.getElementById('stampRemoveRow');
  const btnClearStampImg = document.getElementById('btnClearStampImg');

  // 샘플 서명 필드 데이터 (실제 연동 시 서버에서 받은 필드 목록으로 교체)
  const signFields = [
    { id: 'sf-date-1', type: 'text', inputFormat: '날짜', page: 1, x: 132, y: 298, w: 170, h: 32, required: true, mine: true, placeholder: 'YYYY. MM. DD.', value: '' },
    { id: 'sf-sign-1', type: 'signature', signType: 'choice', page: 1, x: 158, y: 520, w: 190, h: 52, required: true, mine: true, signMode: null, value: '' },
    { id: 'sf-sign-other', type: 'signature', signType: 'sign', page: 1, x: 158, y: 594, w: 190, h: 52, required: false, mine: false, otherLabel: '상대방이 서명합니다' },
    { id: 'sf-chk-1', type: 'checkbox', page: 1, x: 48, y: 678, w: 28, h: 28, required: false, mine: true, checked: false },
    { id: 'sf-sign-only-p2', type: 'signature', signType: 'sign', page: 2, x: 376, y: 664, w: 190, h: 52, required: false, mine: true, signMode: null, value: '' },
    { id: 'sf-stamp-only-p3', type: 'signature', signType: 'stamp', page: 3, x: 498, y: 656, w: STAMP_WIDTH, h: STAMP_HEIGHT, required: false, mine: true, signMode: null, value: '' }
  ];

  let currentPage = 1;
  let isPageListOpen = false;
  let currentScale = 1;
  let zoomMode = 'fit';
  let isProgrammaticScroll = false;
  let toastTimer = null;
  let activeSignFieldId = null;
  let activeSignTab = 'draw';
  let hasDrawnStroke = false;
  let pendingStampDataUrl = '';
  const pageElements = {};

  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
  const escapeHtml = (str) => String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function showToast(message, duration = 2400) {
    if (!toastEl || !toastMsgEl) return;
    toastMsgEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), duration);
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    if (isDark) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    if (btnThemeLight && btnThemeDark) {
      btnThemeLight.classList.toggle('is-active', !isDark);
      btnThemeLight.setAttribute('aria-pressed', String(!isDark));
      btnThemeDark.classList.toggle('is-active', isDark);
      btnThemeDark.setAttribute('aria-pressed', String(isDark));
    }
    try { localStorage.setItem('formEditorTheme', isDark ? 'dark' : 'light'); } catch (e) {}
  }

  if (btnThemeLight) btnThemeLight.addEventListener('click', () => applyTheme('light'));
  if (btnThemeDark) btnThemeDark.addEventListener('click', () => applyTheme('dark'));
  try { applyTheme(localStorage.getItem('formEditorTheme') === 'dark' ? 'dark' : 'light'); } catch (e) { applyTheme('light'); }

  function buildPageStaticHtml(pageNum) {
    if (pageNum === 1) {
      return `
        <div class="doc-static-layer">
          <div class="doc-title-box"><h2 class="doc-title">매매계약서</h2></div>
          <div class="skeleton-line w-100"></div><div class="skeleton-line w-95"></div><div class="skeleton-line w-64"></div>
          <h3 class="doc-article-heading">제1조 (계약의 목적)</h3>
          <div class="skeleton-line w-100"></div><div class="skeleton-line w-78"></div>
          <h3 class="doc-article-heading">제2조 (계약기간)</h3>
          <div class="doc-inline-row"><span class="doc-inline-label">계약시작일</span></div>
          <div class="skeleton-line w-90"></div>
          <h3 class="doc-article-heading">제3조 (용어 정의)</h3>
          <div class="skeleton-line w-100"></div><div class="skeleton-line w-100"></div><div class="skeleton-line w-54"></div>
          <div class="doc-signature-labels">
            <div class="doc-party-row"><span class="doc-party-label">위탁자</span></div>
            <div class="doc-party-row doc-party-row--second"><span class="doc-party-label">수탁자</span></div>
            <div class="doc-consent-static"><span class="doc-consent-text">개인정보 수집·이용에 동의합니다 (선택)</span></div>
          </div>
        </div>
        <div class="doc-page-badge">1 / ${TOTAL_PAGES}</div>
      `;
    }
    const articleStart = (pageNum - 1) * 3 + 1;
    const extraLabel = pageNum === 2
      ? `<div style="position:absolute;left:48px;top:678px;font-size:calc(13px + var(--fs-delta));font-weight:600;color:#374151;">확인 서명 (서명 전용 예시)</div>`
      : (pageNum === 3
        ? `<div style="position:absolute;left:48px;top:678px;font-size:calc(13px + var(--fs-delta));font-weight:600;color:#374151;">확인 날인 (도장 전용 예시)</div>`
        : '');
    return `
      <div class="doc-static-layer">
        <h3 class="doc-article-heading" style="margin-top:0;">제${articleStart}조 (권리 및 의무)</h3>
        <div class="skeleton-line w-100"></div><div class="skeleton-line w-95"></div><div class="skeleton-line w-90"></div><div class="skeleton-line w-64"></div>
        <h3 class="doc-article-heading">제${articleStart + 1}조 (비밀유지)</h3>
        <div class="skeleton-line w-100"></div><div class="skeleton-line w-100"></div><div class="skeleton-line w-78"></div>
        <h3 class="doc-article-heading">제${articleStart + 2}조 (계약의 해지 및 손해배상)</h3>
        <div class="skeleton-line w-100"></div><div class="skeleton-line w-95"></div><div class="skeleton-line w-90"></div><div class="skeleton-line w-54"></div>
        ${extraLabel}
      </div>
      <div class="doc-page-badge">${pageNum} / ${TOTAL_PAGES}</div>
    `;
  }

  function initPagesDOM() {
    pagesStack.innerHTML = '';
    if (totalPageCountEl) totalPageCountEl.textContent = String(TOTAL_PAGES);
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const wrapper = document.createElement('div');
      wrapper.className = 'page-wrapper';
      wrapper.dataset.page = String(p);
      const sheet = document.createElement('div');
      sheet.className = 'document-sheet';
      sheet.dataset.page = String(p);
      sheet.innerHTML = buildPageStaticHtml(p);
      const fieldsLayer = document.createElement('div');
      fieldsLayer.className = 'fields-layer';
      fieldsLayer.dataset.page = String(p);
      sheet.appendChild(fieldsLayer);
      wrapper.appendChild(sheet);
      pagesStack.appendChild(wrapper);
      pageElements[p] = { wrapper, sheet, fieldsLayer };
    }
  }

  function validateTextFieldValue(field, rawValue) {
    const val = String(rawValue == null ? '' : rawValue).trim();
    if (!val) return { valid: true, message: '' };
    const rule = INPUT_FORMAT_RULES[field.inputFormat || '텍스트'] || INPUT_FORMAT_RULES['텍스트'];
    const isValid = typeof rule.validate === 'function' ? rule.validate(val) : rule.regex.test(val);
    return { valid: isValid, message: isValid ? '' : rule.errorMsg };
  }

  function isFieldFilled(f) {
    if (f.type === 'checkbox') return !!f.checked;
    const val = String(f.value || '').trim();
    if (val.length === 0) return false;
    if (f.type === 'text') return validateTextFieldValue(f, val).valid;
    return true;
  }

  const getInvalidTextFields = () => signFields.filter((f) => {
    if (!f.mine || f.type !== 'text') return false;
    const val = String(f.value || '').trim();
    return val.length > 0 && !validateTextFieldValue(f, val).valid;
  });

  const getUnfilledRequiredFields = () => signFields.filter((f) => f.mine && f.required && !isFieldFilled(f));

  function updateRemainingStatusUI() {
    const remaining = getUnfilledRequiredFields().length;
    document.querySelectorAll('[data-jump-required]').forEach((btn) => {
      if (remaining === 0) {
        btn.classList.add('is-complete');
        btn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg><span>필수 항목 입력 완료</span>`;
      } else {
        btn.classList.remove('is-complete');
        btn.innerHTML = `<span>필수 항목</span><span class="sign-status-count" data-remaining-count>${remaining}</span><span>개 남음</span>`;
      }
    });
  }

  function getSignaturePromptHtml(signType) {
    if (signType === 'stamp') {
      return `<span class="sign-field__prompt"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M9 12h6"></path><path d="M12 9v6"></path></svg><span>도장</span></span>`;
    }
    const label = signType === 'choice' ? '서명 / 도장' : '서명';
    return `<span class="sign-field__prompt"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg><span>${label}</span></span>`;
  }

  function renderSignFields() {
    for (let p = 1; p <= TOTAL_PAGES; p++) pageElements[p].fieldsLayer.innerHTML = '';
    signFields.forEach((f) => {
      const layer = pageElements[f.page]?.fieldsLayer;
      if (!layer) return;
      const el = document.createElement('div');
      el.dataset.signFieldId = f.id;
      el.style.left = f.x + 'px';
      el.style.top = f.y + 'px';
      el.style.width = f.w + 'px';
      el.style.height = f.h + 'px';

      if (!f.mine) {
        el.className = 'sign-field sign-field--other';
        el.innerHTML = `<span class="sign-field__other-label">${escapeHtml(f.otherLabel || '상대방이 서명합니다')}</span>`;
        layer.appendChild(el);
        return;
      }

      if (f.type === 'text') {
        const rule = INPUT_FORMAT_RULES[f.inputFormat || '텍스트'] || INPUT_FORMAT_RULES['텍스트'];
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'sign-field__input';
        inp.inputMode = rule.inputMode || 'text';
        inp.placeholder = f.placeholder || rule.placeholder || '입력해 주세요';
        inp.value = f.value || '';

        const errTip = document.createElement('span');
        errTip.className = 'sign-field__error-tip';

        const syncTextFieldState = (showError) => {
          const trimmed = String(f.value || '').trim();
          const check = validateTextFieldValue(f, trimmed);
          if (trimmed.length > 0 && !check.valid) {
            if (showError) {
              el.className = 'sign-field sign-field--invalid';
              errTip.textContent = check.message;
            } else {
              el.className = 'sign-field ' + (f.required ? 'sign-field--required' : 'sign-field--optional');
              errTip.textContent = '';
            }
          } else if (trimmed.length > 0 && check.valid) {
            el.className = 'sign-field sign-field--filled';
            errTip.textContent = '';
          } else {
            el.className = 'sign-field ' + (f.required ? 'sign-field--required' : 'sign-field--optional');
            errTip.textContent = '';
          }
        };

        syncTextFieldState(true);
        inp.addEventListener('input', () => {
          f.value = inp.value;
          syncTextFieldState(el.classList.contains('sign-field--invalid'));
          updateRemainingStatusUI();
          renderPageThumbnails();
        });
        inp.addEventListener('blur', () => {
          const trimmed = inp.value.trim();
          if (trimmed && typeof rule.format === 'function') {
            const formatted = rule.format(trimmed);
            if (formatted !== inp.value) { inp.value = formatted; f.value = formatted; }
          }
          syncTextFieldState(true);
          updateRemainingStatusUI();
          renderPageThumbnails();
        });

        el.appendChild(inp);
        el.appendChild(errTip);
        layer.appendChild(el);
        return;
      }

      if (f.type === 'signature') {
        const filled = isFieldFilled(f);
        el.className = 'sign-field ' + (filled ? 'sign-field--filled' : (f.required ? 'sign-field--required' : 'sign-field--optional'));
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.innerHTML = filled
          ? `<img class="sign-field__signed-img" src="${f.value}" alt="${f.signMode === 'stamp' ? '도장 이미지' : '서명 이미지'}" /><span class="sign-field__edit-badge">수정</span>`
          : getSignaturePromptHtml(f.signType || 'sign');
        el.addEventListener('click', () => openSignModal(f.id));
        el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSignModal(f.id); } });
        layer.appendChild(el);
        return;
      }

      if (f.type === 'checkbox') {
        el.className = 'sign-field sign-field--checkbox' + (f.checked ? ' is-checked' : '');
        el.setAttribute('role', 'checkbox');
        el.setAttribute('aria-checked', String(!!f.checked));
        el.setAttribute('tabindex', '0');
        el.innerHTML = f.checked
          ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="5 12.5 10 17.5 19 7.5"></polyline></svg>`
          : '';
        const toggleCheck = () => { f.checked = !f.checked; renderSignFields(); updateRemainingStatusUI(); };
        el.addEventListener('click', toggleCheck);
        el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleCheck(); } });
        layer.appendChild(el);
      }
    });
  }

  function focusFieldWithPulse(field) {
    if (!field) return;
    scrollToPage(field.page);
    setTimeout(() => {
      const dom = pagesStack.querySelector(`.sign-field[data-sign-field-id="${field.id}"]`);
      if (!dom) return;
      dom.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      dom.classList.remove('is-attention');
      void dom.offsetWidth;
      dom.classList.add('is-attention');
      const inp = dom.querySelector('input');
      if (inp) inp.focus({ preventScroll: true });
      setTimeout(() => dom.classList.remove('is-attention'), 1900);
    }, 120);
  }

  // Signature Draw Pad & Stamp Upload
  const padCtx = signPadCanvas.getContext('2d');
  let isDrawing = false;

  function resizeSignPadCanvas() {
    const rect = signPadCanvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    signPadCanvas.width = Math.max(1, Math.round(rect.width * dpr));
    signPadCanvas.height = Math.max(1, Math.round(rect.height * dpr));
    padCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    padCtx.strokeStyle = '#111827';
    padCtx.lineWidth = 2.6;
    padCtx.lineCap = 'round';
    padCtx.lineJoin = 'round';
  }

  function clearSignPad() {
    padCtx.clearRect(0, 0, signPadCanvas.width, signPadCanvas.height);
    hasDrawnStroke = false;
    signPadPlaceholder.style.display = 'flex';
  }

  signPadCanvas.addEventListener('pointerdown', (e) => {
    isDrawing = true;
    hasDrawnStroke = true;
    signPadPlaceholder.style.display = 'none';
    signPadCanvas.setPointerCapture(e.pointerId);
    const r = signPadCanvas.getBoundingClientRect();
    padCtx.beginPath();
    padCtx.moveTo(e.clientX - r.left, e.clientY - r.top);
  });
  signPadCanvas.addEventListener('pointermove', (e) => {
    if (!isDrawing) return;
    const r = signPadCanvas.getBoundingClientRect();
    padCtx.lineTo(e.clientX - r.left, e.clientY - r.top);
    padCtx.stroke();
  });
  signPadCanvas.addEventListener('pointerup', () => { isDrawing = false; });
  signPadCanvas.addEventListener('pointercancel', () => { isDrawing = false; });
  btnClearSignPad.addEventListener('click', clearSignPad);

  function setStampPreview(dataUrl) {
    pendingStampDataUrl = dataUrl || '';
    if (pendingStampDataUrl) {
      stampPreviewImg.src = pendingStampDataUrl;
      stampUploadBox.classList.add('has-image');
      stampRemoveRow.classList.add('is-visible');
    } else {
      stampPreviewImg.removeAttribute('src');
      stampUploadBox.classList.remove('has-image');
      stampRemoveRow.classList.remove('is-visible');
    }
  }

  function handleStampFileSelect(inputEl) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      showToast('이미지 파일만 불러올 수 있습니다.');
      inputEl.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setStampPreview(String(ev.target.result || ''));
      inputEl.value = '';
    };
    reader.onerror = () => {
      showToast('이미지를 불러오지 못했습니다. 다시 시도해 주세요.');
      inputEl.value = '';
    };
    reader.readAsDataURL(file);
  }

  btnStampCamera.addEventListener('click', () => stampCameraInput.click());
  btnStampGallery.addEventListener('click', () => stampGalleryInput.click());
  stampCameraInput.addEventListener('change', () => handleStampFileSelect(stampCameraInput));
  stampGalleryInput.addEventListener('change', () => handleStampFileSelect(stampGalleryInput));
  btnClearStampImg.addEventListener('click', () => setStampPreview(''));

  function setSignModalTab(tabKey) {
    activeSignTab = tabKey;
    signTabButtons.forEach((btn) => {
      const isAct = btn.dataset.signTab === tabKey;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });
    signTabPanes.forEach((pane) => pane.classList.toggle('is-active', pane.dataset.signPane === tabKey));
    if (tabKey === 'draw') requestAnimationFrame(() => { resizeSignPadCanvas(); clearSignPad(); });
  }

  signTabButtons.forEach((btn) => btn.addEventListener('click', () => setSignModalTab(btn.dataset.signTab)));

  function openSignModal(fieldId) {
    const field = signFields.find((f) => f.id === fieldId);
    if (!field) return;
    activeSignFieldId = fieldId;
    const type = field.signType || 'sign';
    setStampPreview(field.signMode === 'stamp' && field.value ? field.value : '');

    if (type === 'sign') {
      signModalTitle.textContent = '서명 입력';
      signModalTabs.classList.add('is-hidden');
      signModal.classList.add('is-open');
      setSignModalTab('draw');
    } else if (type === 'stamp') {
      signModalTitle.textContent = '도장 등록';
      signModalTabs.classList.add('is-hidden');
      signModal.classList.add('is-open');
      setSignModalTab('stamp');
    } else {
      signModalTitle.textContent = '서명 · 도장 입력';
      signModalTabs.classList.remove('is-hidden');
      signModal.classList.add('is-open');
      setSignModalTab(field.signMode === 'stamp' ? 'stamp' : 'draw');
    }
  }

  function closeSignModal() {
    signModal.classList.remove('is-open');
    activeSignFieldId = null;
  }

  btnCloseSignModal.addEventListener('click', closeSignModal);
  btnCancelSignModal.addEventListener('click', closeSignModal);
  signModal.addEventListener('mousedown', (e) => { if (e.target === signModal) closeSignModal(); });

  btnApplySignModal.addEventListener('click', () => {
    const field = signFields.find((f) => f.id === activeSignFieldId);
    if (!field) return;
    if (field.origW == null) field.origW = field.w;
    if (field.origH == null) field.origH = field.h;

    if (activeSignTab === 'draw') {
      if (!hasDrawnStroke) { showToast('서명을 먼저 그려 주세요.'); return; }
      field.signMode = 'draw';
      field.value = signPadCanvas.toDataURL('image/png');
      field.w = field.origW;
      field.h = field.origH;
    } else {
      const stampSrc =
        pendingStampDataUrl ||
        (stampUploadBox.classList.contains('has-image')
          ? (stampPreviewImg.getAttribute('src') || '')
          : '');
      if (!stampSrc) {
        showToast('도장 이미지를 불러와 주세요.');
        return;
      }
      field.signMode = 'stamp';
      field.value = stampSrc;
      field.w = STAMP_WIDTH;
      field.h = STAMP_HEIGHT;
    }

    field.x = clamp(field.x, 0, SHEET_WIDTH - field.w);
    field.y = clamp(field.y, 0, SHEET_HEIGHT - field.h);
    closeSignModal();
    renderSignFields();
    updateRemainingStatusUI();
    renderPageThumbnails();
    showToast(field.signMode === 'stamp' ? '도장이 등록되었습니다.' : '서명이 입력되었습니다.');
  });

  // Zoom, Pagination & Page List Sidebar
  function computeFitScale(mode = 'fit') {
    const style = window.getComputedStyle(canvasScroll);
    const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    const padY = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
    const availW = Math.max(180, canvasScroll.clientWidth - padX);
    const availH = Math.max(200, canvasScroll.clientHeight - padY);
    const scaleW = availW / SHEET_WIDTH;
    const scaleH = availH / SHEET_HEIGHT;
    if (mode === 'fit-height') return clamp(scaleH, 0.25, 3);
    if (mode === 'fit-width') return clamp(scaleW, 0.25, 3);
    if (window.innerHeight <= 540 && window.innerWidth > window.innerHeight) return clamp(scaleW, 0.35, 1.5);
    return clamp(Math.min(scaleW, scaleH, 1.25), 0.25, 1.25);
  }

  function applyZoom() {
    currentScale = (zoomMode === 'fit' || zoomMode === 'fit-height' || zoomMode === 'fit-width')
      ? computeFitScale(zoomMode)
      : (parseFloat(zoomMode) || 1);
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const { wrapper, sheet } = pageElements[p];
      wrapper.style.width = Math.round(SHEET_WIDTH * currentScale) + 'px';
      wrapper.style.height = Math.round(SHEET_HEIGHT * currentScale) + 'px';
      sheet.style.transform = `scale(${currentScale})`;
    }
  }

  function renderPageThumbnails() {
    pageListScroll.innerHTML = '';
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'page-thumb-item' + (p === currentPage ? ' is-active' : '');
      btn.dataset.page = String(p);
      const card = document.createElement('div');
      card.className = 'page-thumb-card';
      card.innerHTML = p === 1
        ? `<div class="thumb-skel-title"></div><div class="thumb-skel-line" style="width:92%"></div><div class="thumb-skel-line" style="width:74%"></div><div class="thumb-skel-head"></div><div class="thumb-skel-line" style="width:96%"></div>`
        : `<div class="thumb-skel-head" style="margin-top:2px;"></div><div class="thumb-skel-line" style="width:95%"></div><div class="thumb-skel-line" style="width:86%"></div><div class="thumb-skel-head"></div><div class="thumb-skel-line" style="width:92%"></div>`;
      const overlay = document.createElement('div');
      overlay.className = 'thumb-fields-layer';
      signFields.filter((f) => f.page === p && f.mine && f.required).forEach((f) => {
        const box = document.createElement('div');
        box.className = 'thumb-field-box ' + (isFieldFilled(f) ? 'thumb-field-box--done' : 'thumb-field-box--required');
        box.style.left = (f.x / SHEET_WIDTH * 100) + '%';
        box.style.top = (f.y / SHEET_HEIGHT * 100) + '%';
        box.style.width = (f.w / SHEET_WIDTH * 100) + '%';
        box.style.height = (f.h / SHEET_HEIGHT * 100) + '%';
        overlay.appendChild(box);
      });
      card.appendChild(overlay);
      const numLabel = document.createElement('span');
      numLabel.className = 'page-thumb-num';
      numLabel.textContent = String(p);
      btn.appendChild(card);
      btn.appendChild(numLabel);
      btn.addEventListener('click', () => scrollToPage(p));
      pageListScroll.appendChild(btn);
    }
  }

  function updatePageIndicatorUI() {
    pageIndicator.textContent = `${currentPage}/${TOTAL_PAGES}`;
    btnPrevPage.disabled = currentPage <= 1;
    btnNextPage.disabled = currentPage >= TOTAL_PAGES;
    pageListScroll.querySelectorAll('.page-thumb-item').forEach((item) => {
      item.classList.toggle('is-active', Number(item.dataset.page) === currentPage);
    });
  }

  function scrollToPage(pageNum) {
    const target = clamp(pageNum, 1, TOTAL_PAGES);
    currentPage = target;
    updatePageIndicatorUI();
    const wrapper = pageElements[target]?.wrapper;
    if (wrapper) {
      isProgrammaticScroll = true;
      const padTop = parseFloat(window.getComputedStyle(canvasScroll).paddingTop) || 16;
      canvasScroll.scrollTo({ top: Math.max(0, wrapper.offsetTop - padTop), behavior: 'smooth' });
      setTimeout(() => { isProgrammaticScroll = false; }, 420);
    }
  }

  function setPageListOpen(open) {
    isPageListOpen = open;
    pageListSidebar.classList.toggle('is-collapsed', !open);
    btnPanelToggle.classList.toggle('tb-btn--active', open);
    btnPanelToggle.setAttribute('aria-pressed', String(open));
    btnPanelToggle.setAttribute('aria-label', open ? '페이지 목록 숨기기' : '페이지 목록 보기');
    if (toolbarTooltipPortal && toolbarTooltipPortal.classList.contains('is-open')) {
      toolbarTooltipPortal.textContent = open ? '페이지 목록 숨기기' : '페이지 목록 보기';
    }
    setTimeout(applyZoom, 220);
  }

  // Global Events
  if (btnHeaderClose) btnHeaderClose.addEventListener('click', () => showToast('서명 화면 닫기 버튼이 클릭되었습니다.'));
  btnPanelToggle.addEventListener('click', () => setPageListOpen(!isPageListOpen));
  if (btnClosePageList) btnClosePageList.addEventListener('click', () => setPageListOpen(false));
  if (toolbarTooltipPortal) {
    btnPanelToggle.addEventListener('mouseenter', () => {
      if (window.matchMedia('(hover: none)').matches) return;
      const rect = btnPanelToggle.getBoundingClientRect();
      toolbarTooltipPortal.textContent = isPageListOpen ? '페이지 목록 숨기기' : '페이지 목록 보기';
      toolbarTooltipPortal.classList.add('is-open');
      toolbarTooltipPortal.style.left = Math.round(rect.left) + 'px';
      toolbarTooltipPortal.style.top = Math.round(rect.bottom + 8) + 'px';
    });
    btnPanelToggle.addEventListener('mouseleave', () => toolbarTooltipPortal.classList.remove('is-open'));
  }

  zoomSelect.addEventListener('change', () => { zoomMode = zoomSelect.value; applyZoom(); });
  btnZoomIn.addEventListener('click', () => {
    const next = ZOOM_STEPS.find((s) => s > currentScale + 0.02);
    if (next) { zoomMode = String(next); zoomSelect.value = zoomMode; applyZoom(); }
  });
  btnZoomOut.addEventListener('click', () => {
    const prev = [...ZOOM_STEPS].reverse().find((s) => s < currentScale - 0.02);
    if (prev) { zoomMode = String(prev); zoomSelect.value = zoomMode; applyZoom(); }
  });
  btnPrevPage.addEventListener('click', () => scrollToPage(currentPage - 1));
  btnNextPage.addEventListener('click', () => scrollToPage(currentPage + 1));

  document.querySelectorAll('[data-jump-required]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const unfilled = getUnfilledRequiredFields();
      if (unfilled.length > 0) focusFieldWithPulse(unfilled[0]);
    });
  });

  document.querySelectorAll('[data-submit-sign]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const invalidList = getInvalidTextFields();
      if (invalidList.length > 0) {
        const firstInvalid = invalidList[0];
        const check = validateTextFieldValue(firstInvalid, firstInvalid.value);
        renderSignFields();
        focusFieldWithPulse(firstInvalid);
        showToast(check.message || '입력 형식이 올바르지 않은 항목이 있습니다.');
        return;
      }
      const unfilled = getUnfilledRequiredFields();
      if (unfilled.length > 0) {
        focusFieldWithPulse(unfilled[0]);
        showToast(`필수 항목 ${unfilled.length}개를 모두 입력해 주세요.`);
        return;
      }
      showToast('서명이 정상적으로 완료되었습니다.');
    });
  });

  canvasScroll.addEventListener('scroll', () => {
    if (isProgrammaticScroll) return;
    const midY = canvasScroll.scrollTop + canvasScroll.clientHeight * 0.35;
    let detected = 1;
    for (let p = 1; p <= TOTAL_PAGES; p++) {
      if (pageElements[p]?.wrapper && pageElements[p].wrapper.offsetTop <= midY) detected = p;
    }
    if (detected !== currentPage) { currentPage = detected; updatePageIndicatorUI(); }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && signModal.classList.contains('is-open')) { closeSignModal(); return; }
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || signModal.classList.contains('is-open')) return;
    if (e.key === 'PageDown') { e.preventDefault(); scrollToPage(currentPage + 1); }
    else if (e.key === 'PageUp') { e.preventDefault(); scrollToPage(currentPage - 1); }
  });

  let resizeRaf = null;
  window.addEventListener('resize', () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(applyZoom);
  });
  window.addEventListener('orientationchange', () => setTimeout(applyZoom, 120));

  initPagesDOM();
  renderSignFields();
  renderPageThumbnails();
  applyZoom();
  updatePageIndicatorUI();
  updateRemainingStatusUI();
}



/* =========================================
   Terms & Privacy Agreement Mode (.mode-terms)
   ========================================= */
function initContractTerms() {
  if (document.body.dataset.termsInited === '1') return;
  document.body.dataset.termsInited = '1';

  const passwordInput = document.getElementById('termsPasswordInput');
  const passwordError = document.getElementById('termsPasswordError');
  const btnTogglePassword = document.getElementById('btnTogglePassword');

  const TERMS_CONTENT = {
    service: {
      title: '이용약관',
      html: `
        <h3>제1조 (목적)</h3>
        <p>본 약관은 전자계약 서명 서비스(이하 "서비스")의 이용 조건 및 절차, 회사와 서명자 간의 권리·의무 및 책임사항을 규정함을 목적으로 합니다.</p>
        <h3>제2조 (전자서명의 효력)</h3>
        <p>서명자가 본 서비스를 통해 작성·제출한 전자서명은 「전자서명법」 및 「전자문서 및 전자거래 기본법」에 따라 서면 서명과 동일한 법적 효력을 가집니다.</p>
        <h3>제3조 (계약서의 보관 및 교부)</h3>
        <p>서명이 완료된 계약 문서는 위·변조 방지를 위한 감사 이력과 함께 안전하게 보관되며, 서명자가 입력한 이메일로 사본이 교부됩니다.</p>
      `
    },
    privacy: {
      title: '개인정보 처리방침',
      html: `
        <h3>1. 수집하는 개인정보 항목</h3>
        <p>전자계약 체결 및 사본 발송, 서명 이력 증명을 위해 성명, 이메일 주소, 서명·도장 이미지, 접속 IP 및 서명 시각 정보를 수집합니다.</p>
        <h3>2. 개인정보의 이용 목적</h3>
        <p>계약 당사자 본인 확인, 전자계약서 작성 및 교부, 계약 체결 사실 증명 및 분쟁 대응을 위한 법정 증적 보관 목적으로만 이용합니다.</p>
        <h3>3. 보유 및 이용 기간</h3>
        <p>관계 법령(상법, 전자상거래법 등)에 따라 계약 및 청약철회 등에 관한 기록은 5년간 보관 후 지체 없이 파기합니다.</p>
      `
    }
  };

  const btnThemeLight = document.getElementById('btnThemeLight');
  const btnThemeDark = document.getElementById('btnThemeDark');
  const btnHeaderClose = document.getElementById('btnHeaderClose');

  const chkAgreeAll = document.getElementById('chkAgreeAll');
  const requiredChecks = Array.from(document.querySelectorAll('[data-terms-required]'));
  const emailInput = document.getElementById('termsEmailInput');
  const emailError = document.getElementById('termsEmailError');
  const btnTermsCancel = document.getElementById('btnTermsCancel');
  const btnTermsStart = document.getElementById('btnTermsStart');

  const termsModal = document.getElementById('termsDetailModal');
  const termsModalTitle = document.getElementById('termsModalTitle');
  const termsModalBody = document.getElementById('termsModalBody');
  const btnCloseTermsModal = document.getElementById('btnCloseTermsModal');
  const btnTermsModalClose = document.getElementById('btnTermsModalClose');
  const btnTermsModalAgree = document.getElementById('btnTermsModalAgree');

  const toastEl = document.getElementById('toast');
  const toastMsgEl = document.getElementById('toastMessage');

  let activeModalKey = null;
  let toastTimer = null;

  function showToast(message, duration = 2400) {
    if (!toastEl || !toastMsgEl) return;
    toastMsgEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), duration);
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    if (isDark) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    if (btnThemeLight && btnThemeDark) {
      btnThemeLight.classList.toggle('is-active', !isDark);
      btnThemeLight.setAttribute('aria-pressed', String(!isDark));
      btnThemeDark.classList.toggle('is-active', isDark);
      btnThemeDark.setAttribute('aria-pressed', String(isDark));
    }
    try { localStorage.setItem('formEditorTheme', isDark ? 'dark' : 'light'); } catch (e) {}
  }

  if (btnThemeLight) btnThemeLight.addEventListener('click', () => applyTheme('light'));
  if (btnThemeDark) btnThemeDark.addEventListener('click', () => applyTheme('dark'));
  try { applyTheme(localStorage.getItem('formEditorTheme') === 'dark' ? 'dark' : 'light'); } catch (e) { applyTheme('light'); }

  function syncAgreeAllState() {
    chkAgreeAll.checked = requiredChecks.every((c) => c.checked);
  }

  function validatePassword(showError) {
    const val = passwordInput.value.trim();
    const isValid = val.length > 0;
    if (showError && !isValid) {
      passwordInput.classList.add('is-invalid');
      passwordError.textContent = '접근암호를 입력해 주세요.';
      passwordError.classList.add('is-visible');
    } else {
      passwordInput.classList.remove('is-invalid');
      passwordError.classList.remove('is-visible');
    }
    return isValid;
  }

  chkAgreeAll.addEventListener('change', () => {
    const checked = chkAgreeAll.checked;
    requiredChecks.forEach((c) => { c.checked = checked; });
  });

  requiredChecks.forEach((c) => c.addEventListener('change', syncAgreeAllState));

  passwordInput.addEventListener('input', () => {
    if (passwordInput.classList.contains('is-invalid')) validatePassword(true);
  });

  passwordInput.addEventListener('blur', () => {
    if (passwordInput.value.trim().length > 0) validatePassword(true);
  });

  if (btnTogglePassword) {
    btnTogglePassword.addEventListener('click', () => {
      const isNowVisible = passwordInput.type === 'password';
      passwordInput.type = isNowVisible ? 'text' : 'password';
      btnTogglePassword.classList.toggle('is-visible', isNowVisible);
      btnTogglePassword.setAttribute('aria-pressed', String(isNowVisible));
      btnTogglePassword.setAttribute('aria-label', isNowVisible ? '접근암호 숨기기' : '접근암호 보기');
      passwordInput.focus();
    });
  }

  function openTermsModal(key) {
    const data = TERMS_CONTENT[key];
    if (!data) return;
    activeModalKey = key;
    termsModalTitle.textContent = data.title;
    termsModalBody.innerHTML = data.html;
    termsModalBody.scrollTop = 0;
    termsModal.classList.add('is-open');
  }

  function closeTermsModal() {
    termsModal.classList.remove('is-open');
    activeModalKey = null;
  }

  document.querySelectorAll('[data-open-terms]').forEach((btn) => {
    btn.addEventListener('click', () => openTermsModal(btn.dataset.openTerms));
  });

  btnCloseTermsModal.addEventListener('click', closeTermsModal);
  btnTermsModalClose.addEventListener('click', closeTermsModal);
  termsModal.addEventListener('mousedown', (e) => { if (e.target === termsModal) closeTermsModal(); });

  btnTermsModalAgree.addEventListener('click', () => {
    if (activeModalKey) {
      const targetChk = document.querySelector(`[data-terms-required="${activeModalKey}"]`);
      if (targetChk) {
        targetChk.checked = true;
        syncAgreeAllState();
      }
    }
    closeTermsModal();
  });

  if (btnHeaderClose) btnHeaderClose.addEventListener('click', () => showToast('이용약관 화면 닫기 버튼이 클릭되었습니다.'));
  btnTermsCancel.addEventListener('click', () => showToast('서명 진행을 취소했습니다.'));

  btnTermsStart.addEventListener('click', () => {
    const unchecked = requiredChecks.find((c) => !c.checked);
    if (unchecked) {
      unchecked.focus();
      showToast('필수 약관에 모두 동의해 주세요.');
      return;
    }
    if (!validatePassword(true)) {
      passwordInput.focus();
      showToast('접근암호를 입력해 주세요.');
      return;
    }
    showToast('접근암호 확인 및 약관 동의가 완료되었습니다.');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && termsModal.classList.contains('is-open')) {
      closeTermsModal();
    }
  });
}
