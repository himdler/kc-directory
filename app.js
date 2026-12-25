/* ==========================================================================
   KC인증 디렉토리 — app.js
   정적 프로토타입: 필터 디렉토리 + 상세 모달 + KC인증 예상 비용·절차 진단기
   ========================================================================== */
(() => {
  'use strict';

  const TYPE_SHORT = { agency: '민간 대행업체', official: '공식 안전인증기관', lab: '지정 시험기관' };
  const DOMAIN_SHORT = {
    radio: '전파·EMC',
    wireless: '무선(Wi-Fi·BT)',
    electrical: '전기안전',
    battery: '배터리(KC62133-2)',
    'child-household': '어린이·생활용품',
    overseas: '해외인증(FCC·CE·TELEC)',
  };
  const DOMAIN_TAG = {
    radio: '전파·EMC',
    wireless: '무선',
    electrical: '전기안전',
    battery: '배터리',
    'child-household': '어린이·생활용품',
    overseas: '해외인증',
  };
  const TYPE_RANK = { agency: 0, official: 1, lab: 2 };

  const state = {
    type: 'all',
    domains: new Set(),
    region: 'all',
    flags: new Set(),
    q: '',
    sort: 'default',
  };

  let DATA = null;
  let META = null;
  let PROVIDERS = [];
  let lastFocus = null;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const safeUrl = (u) => {
    if (!u) return null;
    try {
      const url = new URL(u, location.href);
      if (['http:', 'https:'].includes(url.protocol)) return url.href;
    } catch (_) { /* noop */ }
    return null;
  };

  // ------------------------------------------------------------------ init
  document.addEventListener('DOMContentLoaded', init);

  async function init() {
    bindShellEvents();
    try {
      const res = await fetch('data/providers.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      DATA = await res.json();
    } catch (err) {
      $('#cardGrid').innerHTML =
        '<div class="empty-state" style="grid-column:1/-1"><h3>데이터를 불러오지 못했습니다</h3>' +
        '<p>네트워크 연결을 확인한 뒤 페이지를 새로고침해 주세요. (' + esc(err.message) + ')</p></div>';
      return;
    }
    META = DATA.meta;
    PROVIDERS = DATA.providers;
    PROVIDERS.forEach((p) => { p._hay = buildHay(p); });

    renderStats();
    applyQueryParams();
    renderAllChips();
    syncFlagUI();
    $('#sortSelect').value = state.sort;
    apply();
    calculate();
  }

  // 가이드 CTA용 딥링크: ?type=agency&domain=battery&region=gyeonggi&flag=feePublic&sort=name
  function applyQueryParams() {
    let q;
    try { q = new URLSearchParams(location.search); } catch (_) { return; }
    const type = q.get('type');
    if (type && ['all', 'agency', 'official', 'lab'].includes(type)) state.type = type;
    const domains = q.get('domain');
    if (domains) {
      domains.split(',').forEach((d) => {
        if (META.labelSets.domain[d]) state.domains.add(d);
      });
    }
    const region = q.get('region');
    if (region && META.labelSets.region[region]) state.region = region;
    const flags = q.get('flag');
    if (flags) {
      flags.split(',').forEach((f) => {
        if (['feePublic', 'overseasSupport', 'testDirect', 'freeConsult'].includes(f)) state.flags.add(f);
      });
    }
    const sort = q.get('sort');
    if (['default', 'name', 'region', 'type'].includes(sort)) state.sort = sort;
  }

  function bindShellEvents() {
    // search
    $('#searchInput').addEventListener('input', (e) => {
      state.q = e.target.value;
      apply();
    });
    // sort
    $('#sortSelect').addEventListener('change', (e) => {
      state.sort = e.target.value;
      apply();
    });
    // chips (delegation)
    $('#typeChips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-type]');
      if (!btn) return;
      state.type = btn.dataset.type;
      renderAllChips();
      apply();
    });
    $('#domainChips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-domain]');
      if (!btn) return;
      const d = btn.dataset.domain;
      if (state.domains.has(d)) state.domains.delete(d); else state.domains.add(d);
      renderAllChips();
      apply();
    });
    $('#regionChips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-region]');
      if (!btn) return;
      state.region = btn.dataset.region;
      renderAllChips();
      apply();
    });
    $('#flagChips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-flag]');
      if (!btn) return;
      const f = btn.dataset.flag;
      if (state.flags.has(f)) state.flags.delete(f); else state.flags.add(f);
      syncFlagUI();
      apply();
    });
    // reset
    $('#resetBtn').addEventListener('click', resetFilters);
    $('#emptyReset').addEventListener('click', resetFilters);
    // card actions (delegation)
    $('#cardGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-detail]');
      if (btn) openModal(btn.dataset.detail);
    });
    // modal close
    $('#modalClose').addEventListener('click', closeModal);
    $('#modalBackdrop').addEventListener('mousedown', (e) => {
      if (e.target === $('#modalBackdrop')) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('#modalBackdrop').hidden) closeModal();
    });
    // calculator inputs
    $('#calculator').addEventListener('change', (e) => {
      if (e.target.matches('input[type="checkbox"], input[type="radio"]')) calculate();
    });
    // calculator -> directory match
    $('#calcResults').addEventListener('click', (e) => {
      const btn = e.target.closest('#matchBtn');
      if (!btn) return;
      const domains = (btn.dataset.domains || '').split(',').filter(Boolean);
      state.type = 'agency';
      state.domains = new Set(domains);
      state.region = 'all';
      state.flags = new Set();
      state.q = '';
      state.sort = 'default';
      $('#searchInput').value = '';
      $('#sortSelect').value = 'default';
      renderAllChips();
      syncFlagUI();
      apply();
      document.getElementById('directory').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // ------------------------------------------------------------------ stats
  function renderStats() {
    const c = META.counts;
    $('#heroTotal').textContent = c.total;
    $('#statTotal').textContent = c.total;
    $('#statAgency').textContent = c.agency;
    $('#statOfficial').textContent = c.official;
    $('#statLab').textContent = c.lab;
  }

  // ------------------------------------------------------------------ chips
  function countByType(t) { return t === 'all' ? PROVIDERS.length : PROVIDERS.filter((p) => p.type === t).length; }
  function countByDomain(d) { return PROVIDERS.filter((p) => p.domains.includes(d)).length; }
  function countByRegion(r) { return r === 'all' ? PROVIDERS.length : PROVIDERS.filter((p) => p.regions.includes(r)).length; }

  function renderAllChips() {
    renderTypeChips();
    renderDomainChips();
    renderRegionChips();
  }

  function renderTypeChips() {
    const opts = [
      ['all', '전체'],
      ['agency', '민간 대행업체'],
      ['official', '공식 안전인증기관'],
      ['lab', '지정 시험기관'],
    ];
    $('#typeChips').innerHTML = opts.map(([v, label]) =>
      `<button type="button" class="chip${state.type === v ? ' active' : ''}" data-type="${v}" aria-pressed="${state.type === v}">` +
      `${esc(label)} <b>${countByType(v)}</b></button>`
    ).join('');
  }

  function renderDomainChips() {
    const keys = Object.keys(META.labelSets.domain);
    $('#domainChips').innerHTML = keys.map((k) => {
      const active = state.domains.has(k);
      return `<button type="button" class="chip${active ? ' active' : ''}" data-domain="${k}" aria-pressed="${active}">` +
        `${esc(DOMAIN_SHORT[k] || META.labelSets.domain[k])} <b>${countByDomain(k)}</b></button>`;
    }).join('');
  }

  function renderRegionChips() {
    const keys = ['all', ...Object.keys(META.labelSets.region)];
    $('#regionChips').innerHTML = keys.map((k) => {
      const label = k === 'all' ? '전체' : META.labelSets.region[k];
      const active = state.region === k;
      return `<button type="button" class="chip${active ? ' active' : ''}" data-region="${k}" aria-pressed="${active}">` +
        `${esc(label)} <b>${countByRegion(k)}</b></button>`;
    }).join('');
  }

  function syncFlagUI() {
    $$('#flagChips .flag-chip').forEach((btn) => {
      const on = state.flags.has(btn.dataset.flag);
      btn.setAttribute('aria-pressed', String(on));
      btn.classList.toggle('is-on', on);
    });
  }

  // ------------------------------------------------------------------ filtering
  function buildHay(p) {
    return [
      p.name, p.legalName, p.typeLabel, p.type, p.designationNo, p.fieldsRaw,
      p.address, p.phone, p.altPhone, p.email, p.website,
      (p.regionLabels || []).join(' '), (p.domainLabels || []).join(' '),
      p.feeSummary, (p.features || []).join(' '), (p.feeDetail || []).join(' '),
      p.caution, p.freeConsultationDetail, p.durationSummary, p.durationDetail, p.businessHours,
      (p.handledItems || []).join(' '), (p.quoteForms || []).map((f) => f.label).join(' '),
      p.kakao ? '카카오톡 카톡 ' + (p.kakao.label || '') : '',
      p.freeConsultation === true ? '무료 사전상담 무료상담 무료 진단' : '',
    ].filter(Boolean).join(' ').toLowerCase();
  }

  function getFiltered() {
    const tokens = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let list = PROVIDERS.filter((p) => {
      if (state.type !== 'all' && p.type !== state.type) return false;
      for (const d of state.domains) if (!p.domains.includes(d)) return false;
      if (state.region !== 'all' && !p.regions.includes(state.region)) return false;
      if (state.flags.has('feePublic') && !p.feePublic) return false;
      if (state.flags.has('overseasSupport') && !p.overseasSupport) return false;
      if (state.flags.has('testDirect') && !p.testDirect) return false;
      if (state.flags.has('freeConsult') && p.freeConsultation !== true) return false;
      if (tokens.length && !tokens.every((t) => p._hay.includes(t))) return false;
      return true;
    });
    return sortList(list);
  }

  function score(p) {
    let s = 0;
    if (p.type === 'agency') s += 100;
    if (p.type === 'official') s += 40;
    if (p.feePublic) s += 20;
    if (p.overseasSupport) s += 10;
    return s;
  }

  function sortList(list) {
    const arr = list.slice();
    const byName = (a, b) => a.name.localeCompare(b.name, 'ko');
    switch (state.sort) {
      case 'name': return arr.sort(byName);
      case 'region': return arr.sort((a, b) => (a.regionLabels[0] || '').localeCompare(b.regionLabels[0] || '', 'ko') || byName(a, b));
      case 'type': return arr.sort((a, b) => TYPE_RANK[a.type] - TYPE_RANK[b.type] || byName(a, b));
      default: return arr.sort((a, b) => score(b) - score(a) || TYPE_RANK[a.type] - TYPE_RANK[b.type] || byName(a, b));
    }
  }

  function resetFilters() {
    state.type = 'all';
    state.domains = new Set();
    state.region = 'all';
    state.flags = new Set();
    state.q = '';
    state.sort = 'default';
    $('#searchInput').value = '';
    $('#sortSelect').value = 'default';
    renderAllChips();
    syncFlagUI();
    apply();
  }

  function apply() {
    const list = getFiltered();
    $('#resultCount').textContent = list.length;
    $('#activeSummary').textContent = buildActiveSummary();
    renderCards(list);
  }

  function buildActiveSummary() {
    const parts = [];
    if (state.type !== 'all') parts.push('유형: ' + TYPE_SHORT[state.type]);
    if (state.domains.size) parts.push('분야: ' + Array.from(state.domains).map((d) => DOMAIN_SHORT[d] || d).join(', '));
    if (state.region !== 'all') parts.push('지역: ' + META.labelSets.region[state.region]);
    if (state.flags.has('feePublic')) parts.push('대행비 공개');
    if (state.flags.has('overseasSupport')) parts.push('해외·중국 공장 소통');
    if (state.flags.has('testDirect')) parts.push('시험비 직접 수행');
    if (state.flags.has('freeConsult')) parts.push('무료 사전상담 가능');
    if (state.q.trim()) parts.push('검색: “' + state.q.trim() + '”');
    return parts.length ? '— ' + parts.join(' · ') : '';
  }

  // ------------------------------------------------------------------ cards
  function feeBadgeHtml(p) {
    if (p.type === 'agency') {
      return p.feePublic
        ? '<span class="badge badge-fee">대행비 공개</span>'
        : '<span class="badge badge-fee no">대행비 미공개</span>';
    }
    return '<span class="badge badge-fee">시험비 직접 수행</span>';
  }

  function cardHTML(p) {
    const region = p.regionLabels.join(' · ');
    const tags = p.domains.slice(0, 5).map((d) => `<span class="tag">${esc(DOMAIN_TAG[d] || d)}</span>`).join('');
    const more = p.domains.length > 5 ? `<span class="tag">+${p.domains.length - 5}</span>` : '';
    const feature = (p.features || []).slice(0, 2).join(' · ');
    const web = safeUrl(p.website);
    const reg = p.designationNo ? `<span class="badge badge-reg" title="지정번호">${esc(p.designationNo)}</span>` : '';
    const freeBadge = p.freeConsultation === true ? '<span class="badge badge-free" title="공식 홈페이지에 무료 사전상담·진단 명시">무료 사전상담</span>' : '';
    const durRow = p.durationSummary ? `<div class="p-meta-row"><span class="ico">◷</span><span>예상 소요 ${esc(p.durationSummary)}</span></div>` : '';
    return `
      <article class="p-card" data-card="${esc(p.id)}">
        <div class="p-card-top">
          <span class="badge badge-${p.type}">${esc(TYPE_SHORT[p.type])}</span>
          <span class="badge badge-region">${esc(region)}</span>
          ${reg}
          ${feeBadgeHtml(p)}
          ${freeBadge}
        </div>
        <h3 class="p-name">${esc(p.name)}</h3>
        ${p.legalName ? `<p class="p-legal">${esc(p.legalName)}</p>` : ''}
        <div class="p-meta">
          <div class="p-meta-row"><span class="ico">☎</span><span>${esc(p.phone || '전화 미표기')}</span></div>
          <div class="p-meta-row"><span class="ico">⌖</span><span title="${esc(p.address)}">${esc(p.address)}</span></div>
          ${durRow}
        </div>
        <div class="p-tags">${tags}${more}</div>
        <p class="p-feature">${esc(feature)}</p>
        <div class="p-actions">
          <button type="button" class="primary" data-detail="${esc(p.id)}">상세 보기</button>
          ${web ? (p.websiteDown ? `<span class="web-down" title="등록된 홈페이지에 현재 접속할 수 없음">홈페이지 접속 불가</span>` : `<a href="${esc(web)}" target="_blank" rel="noopener noreferrer">홈페이지 ↗</a>`) : ''}
        </div>
      </article>`;
  }

  function renderCards(list) {
    const grid = $('#cardGrid');
    const empty = $('#emptyState');
    if (!list.length) {
      grid.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    grid.innerHTML = list.map(cardHTML).join('');
  }

  // ------------------------------------------------------------------ modal
  function telHref(phone) {
    if (!phone) return null;
    const cleaned = phone.replace(/[^\d+]/g, '');
    return cleaned.length >= 7 ? 'tel:' + cleaned : null;
  }

  function openModal(id) {
    const p = PROVIDERS.find((x) => x.id === id);
    if (!p) return;
    lastFocus = document.activeElement;
    const tel = telHref(p.phone);
    const web = safeUrl(p.website);
    const altWeb = safeUrl(p.altWebsite);
    const isAgency = p.type === 'agency';
    const domains = p.domains.map((d) => `<span class="tag tag-highlight">${esc(p.domainLabels[p.domains.indexOf(d)] || DOMAIN_TAG[d])}</span>`).join('');

    const feeBlock = p.feePublic
      ? `<div class="m-fee"><strong>공개된 비용 정보</strong> — ${esc(p.feeSummary)}` +
        (p.feeDetail?.length ? `<ul>${p.feeDetail.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '') + `</div>`
      : `<div class="m-fee no"><strong>비용 정보</strong> — ${esc(p.feeSummary)}</div>`;

    const rraInfo = p.designationNo
      ? `<div class="m-info"><div class="k">지정번호</div><div class="v">${esc(p.designationNo)}</div></div>` +
        (p.fieldsRaw ? `<div class="m-info wide"><div class="k">RRA 지정 분야</div><div class="v">${esc(p.fieldsRaw)}</div></div>` : '')
      : '';

    const agencyInfo = isAgency ? `
        <div class="m-info">
          <div class="k">예상 소요기간</div>
          <div class="v">${p.durationSummary ? esc(p.durationSummary) : '<span style="color:var(--muted);font-weight:600">공개 자료 없음 — 문의 필요</span>'}</div>
        </div>
        <div class="m-info">
          <div class="k">무료 사전상담</div>
          <div class="v">${p.freeConsultation === true ? '<span class="badge badge-free">무료 사전상담 가능</span>' : '<span style="color:var(--muted);font-weight:600">무료 상담 문구 미확인</span>'}</div>
        </div>
        ${p.durationDetail || p.freeConsultationDetail ? `<div class="m-info wide"><div class="k">상담·기간 상세</div><div class="v" style="font-weight:500;font-size:12.5px">
          ${p.durationDetail ? `<div><strong>소요기간</strong> — ${esc(p.durationDetail)}</div>` : ''}
          ${p.freeConsultationDetail ? `<div style="margin-top:4px"><strong>무료 상담</strong> — ${esc(p.freeConsultationDetail)}</div>` : ''}
          ${p.businessHours ? `<div style="margin-top:4px"><strong>업무시간</strong> — ${esc(p.businessHours)}</div>` : ''}
        </div></div>` : ''}` : '';

    const channelBtns = [];
    if (isAgency) {
      (p.quoteForms || []).forEach((f, i) => {
        const u = safeUrl(f.url);
        if (u) channelBtns.push(`<a class="ch-btn${i === 0 ? ' primary' : ''}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(f.label || '견적 문의')} ↗</a>`);
      });
      const kUrl = safeUrl(p.kakao?.url);
      if (kUrl) channelBtns.push(`<a class="ch-btn" href="${esc(kUrl)}" target="_blank" rel="noopener noreferrer">${esc(p.kakao.label || '카카오톡 상담')} ↗</a>`);
      if (p.email) channelBtns.push(`<a class="ch-btn" href="mailto:${esc(p.email)}">이메일 문의</a>`);
      if (tel) channelBtns.push(`<a class="ch-btn" href="${esc(tel)}">전화 걸기</a>`);
    }
    const channelsBlock = channelBtns.length
      ? `<div class="m-section"><h4>공식 문의 채널 바로가기</h4><div class="m-channels">${channelBtns.join('')}</div></div>`
      : '';

    const handledBlock = (p.handledItems || []).length
      ? `<div class="m-section"><h4>확인된 취급 품목·강점</h4><ul class="m-features">${p.handledItems.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`
      : '';

    const altWebLine = altWeb && p.altWebsite
      ? `<br><small style="color:var(--muted);font-weight:600"><a href="${esc(altWeb)}" target="_blank" rel="noopener noreferrer">${esc(p.altWebsiteLabel || '대체 공식 사이트')} ↗</a></small>`
      : '';

    const sources = (p.sourceUrls || []).map((u) => {
      const safe = safeUrl(u);
      return safe
        ? `<li><a href="${esc(safe)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a></li>`
        : `<li>${esc(u)}</li>`;
    }).join('');

    $('#modalBody').innerHTML = `
      <div class="m-top">
        <span class="badge badge-${p.type}">${esc(TYPE_SHORT[p.type])}</span>
        ${p.regionLabels.map((r) => `<span class="badge badge-region">${esc(r)}</span>`).join('')}
        ${feeBadgeHtml(p)}
        ${p.freeConsultation === true ? '<span class="badge badge-free">무료 사전상담</span>' : ''}
      </div>
      <h2 class="m-title" id="modalTitle">${esc(p.name)}</h2>
      ${p.legalName ? `<p class="m-legal">법인·상호: ${esc(p.legalName)}</p>` : ''}

      <div class="m-grid">
        <div class="m-info">
          <div class="k">대표 전화</div>
          <div class="v">${tel ? `<a href="${esc(tel)}">${esc(p.phone)}</a>` : esc(p.phone || '전화 미표기')}
            ${p.altPhone ? `<br><small style="color:var(--muted);font-weight:500">${esc(p.altPhone)}</small>` : ''}</div>
        </div>
        <div class="m-info">
          <div class="k">이메일</div>
          <div class="v">${p.email ? `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : '—'}</div>
        </div>
        <div class="m-info wide">
          <div class="k">주소</div>
          <div class="v">${esc(p.address)}</div>
        </div>
        <div class="m-info">
          <div class="k">공식 홈페이지</div>
          <div class="v">${web ? (p.websiteDown ? `<span style="color:var(--muted)">${esc(p.website)}</span> <small style="color:var(--muted);font-weight:600">(현재 접속 불가 · ${esc(p.websiteCheckedAt || '')} 확인)</small>` : `<a href="${esc(web)}" target="_blank" rel="noopener noreferrer">${esc(p.website)} ↗</a>`) : '—'}${altWebLine}</div>
        </div>
        <div class="m-info">
          <div class="k">확인일</div>
          <div class="v">${esc(p.verifiedAt)} <small style="color:var(--muted);font-weight:500">(공식 페이지 기준)</small></div>
        </div>
        ${agencyInfo}
        ${rraInfo}
      </div>

      ${channelsBlock}

      <div class="m-section">
        <h4>취급 분야</h4>
        <div class="m-tags">${domains}</div>
      </div>

      ${handledBlock}

      <div class="m-section">
        <h4>비용 정보</h4>
        ${feeBlock}
      </div>

      <div class="m-section">
        <h4>특징</h4>
        <ul class="m-features">${(p.features || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      </div>

      ${p.caution ? `<div class="m-section"><h4>유의사항</h4><p style="font-size:13px;color:var(--ink-2)">${esc(p.caution)}</p></div>` : ''}

      <div class="m-section">
        <h4>확인 출처 (확인일 ${esc(p.verifiedAt)})</h4>
        <ol class="m-source">${sources}</ol>
      </div>

      <div class="m-foot">
        <span>전화·주소·비용은 변동될 수 있으니 계약 전 공식 페이지에서 재확인하세요.</span>
        <div class="m-actions">
          ${isAgency ? `<a class="btn btn-primary" href="quote.html?agency=${encodeURIComponent(p.id)}#visitor">무료 견적·매칭 요청 →</a>` : ''}
          ${tel ? `<a class="btn ${isAgency ? '' : 'btn-primary'}" style="${isAgency ? 'color:var(--ink);border-color:var(--line);background:#fff' : ''}" href="${esc(tel)}">전화 걸기</a>` : ''}
          ${web ? `<a class="btn btn-ghost" style="color:var(--ink);border-color:var(--line);background:#fff" href="${esc(web)}" target="_blank" rel="noopener noreferrer">홈페이지 바로가기 ↗</a>` : ''}
        </div>
      </div>
    `;

    const backdrop = $('#modalBackdrop');
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    const modal = $('.modal', backdrop);
    modal.scrollTop = 0;
    $('#modalClose').focus();
  }

  function closeModal() {
    $('#modalBackdrop').hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  // ------------------------------------------------------------------ calculator
  function getCalcInputs() {
    const checked = (name, fallback) => {
      const el = document.querySelector(`input[name="${name}"]:checked`);
      return el ? el.value : fallback;
    };
    return {
      wired: $('#trait-wired').checked,
      wireless: $('#trait-wireless').checked,
      battery: $('#trait-battery').checked,
      child: $('#trait-child').checked,
      sourcing: checked('sourcing', 'import'),
      cert: checked('cert', 'none'),
    };
  }

  function wonShort(n) {
    const v = n / 10000;
    const s = Number.isInteger(v) ? v.toLocaleString('ko-KR') : v.toFixed(1).replace(/\.0$/, '');
    return s + '만';
  }

  function calculate() {
    const box = $('#calcResults');
    if (!META) return;
    const inp = getCalcInputs();
    const traits = ['wired', 'wireless', 'battery', 'child'].filter((k) => inp[k]);

    if (!traits.length) {
      box.innerHTML = `<div class="res-card"><div class="empty-state" style="padding:38px 16px;border:0;background:transparent">
        <div class="empty-ico" aria-hidden="true">✓</div><h3>제품 특성을 선택하세요</h3>
        <p>왼쪽에서 해당하는 제품 특성을 하나 이상 골라 주세요.</p></div></div>`;
      return;
    }

    const ranges = Object.fromEntries(META.calculator.agencyFeeRanges.map((r) => [r.key, r]));

    // 1) 필요한 인증
    const needs = [];
    if (inp.wired) {
      needs.push({
        badge: '전안법',
        title: '전기용품 KC 안전 — 안전인증 · 안전확인 · 공급자적합성확인',
        desc: '전원에 연결되는 제품은 위험도에 따라 나뉩니다. 안전인증은 제품시험 + 공장심사 + 정기검사, 안전확인은 제품시험 후 신고, 공급자적합성확인은 자체 확인·신고입니다.',
      });
    }
    if (inp.wireless) {
      needs.push({
        badge: '전파법',
        title: '방송통신기자재 적합성평가 — 적합인증',
        desc: '블루투스·Wi-Fi 등 무선 송수신 기기는 무선 성능·전자파(EMC) 시험을 포함한 적합인증 대상입니다. 머리·몸에 근접해 사용하는 기기는 SAR(인체전자파흡수율) 시험이 추가될 수 있습니다.',
      });
    } else if (inp.wired) {
      needs.push({
        badge: '전파법',
        title: '방송통신기자재 적합성평가 — 적합등록(EMC)',
        desc: '무선 기능이 없는 전기·전자제품도 전자파적합성(EMC) 적합등록 대상인 경우가 많습니다. 품목에 따라 자기적합확인(SDoC) 대상일 수 있으니 제품 분류를 먼저 확인하세요.',
      });
    }
    if (inp.battery) {
      needs.push({
        badge: '전안법',
        title: '리튬이차전지 KC 62133-2 — 안전확인(셀·팩)',
        desc: '휴대기기용 밀폐 리튬이차전지는 단전지(셀)와 전지(팩) 모두 시험 대상입니다. 셀 인증이 완제품 KC를 대체하지 않으며, 무선충전 기능이 있으면 전파 적합성평가도 별도 검토합니다.',
      });
    }
    if (inp.child) {
      needs.push({
        badge: '어린이제품법',
        title: '어린이제품 안전 — 안전인증 · 안전확인 · 공급자적합성확인',
        desc: '완구·유아용품 등은 사용 연령과 위험도에 따라 안전인증(제품검사 + 공장심사)·안전확인·공급자적합성확인 중 적용됩니다.',
      });
      needs.push({
        badge: '전안법',
        title: '생활용품 안전 — 안전인증 · 안전확인 · 공급자적합성확인 · 안전기준준수',
        desc: '지정 품목에만 적용됩니다. 어린이제품법과 생활용품법 중 해당 제품에 맞는 법령 하나가 적용되므로 품목 판정이 먼저입니다.',
      });
    }

    // 2) 공개 대행비 범위
    const costRows = [];
    if (inp.wired) {
      costRows.push({ label: '전기용품', min: ranges.electrical.min, max: ranges.electrical.max, note: '도깨비 59.8만 · LooKC 70만' });
    }
    if (inp.wireless) {
      costRows.push({ label: '적합성평가(무선)', min: ranges.radio.min, max: ranges.radio.max, note: '도깨비 29.8만 · LooKC 무선 60만' });
    } else if (inp.wired) {
      costRows.push({ label: '적합성평가(EMC)', min: 298000, max: 300000, note: '도깨비 29.8만 · LooKC 일반 30만' });
    }
    if (inp.child) {
      costRows.push({ label: '어린이·생활용품', min: 150000, max: 250000, note: '어린이 15~20만 또는 생활용품 20~25만 (LooKC)' });
    }
    if (inp.battery) {
      costRows.push({ label: '배터리 KC62133-2', min: null, max: null, note: '공개 대행비 없음 — 견적 문의' });
    }
    const publicRows = costRows.filter((r) => r.min != null);
    const totalMin = publicRows.reduce((s, r) => s + r.min, 0);
    const totalMax = publicRows.reduce((s, r) => s + r.max, 0);

    // 3) 시험비 변동 포인트
    const variable = [];
    if (inp.wireless) variable.push('무선 시험(RF)과 SAR — 머리·몸에 근접해 사용하는 기기면 SAR 시험이 추가되어 시험비가 크게 늘 수 있습니다.');
    if (inp.battery) variable.push('배터리 — 셀·팩 시험과 샘플 수(예: 셀 45개·팩 24개 수준, KCR 안내), 셀 CB(IEC 62133-2)·UN38.3 성적서 보유 여부. KCR 안내 기준 전기안전확인 9~12주.');
    if (inp.wired || inp.child) variable.push('공장심사 — 전기용품 안전인증·어린이제품 안전인증은 제품시험 외 공장심사(제조·검사설비, 원자재·공정검사)와 인증 후 정기검사가 붙습니다. 해외 공장은 출장 경비가 추가될 수 있습니다.');
    if (inp.child) variable.push('어린이·생활용품 — 유해물질·물리적 시험 등 항목이 많고 사용 연령·재질·구조에 따라 시험 범위가 달라집니다.');
    if (inp.sourcing === 'import') variable.push('해외사입·수입 — 국내 수입자 명의 신청, 해외 공장심사 출장 경비, 전파법 적합성평가 시 국내대리인 지정이 필요할 수 있습니다.');
    if (inp.cert === 'have') variable.push('기존 공장 인증 보유 — 동일 모델·동일 공장 확인 시 일부 시험 면제·파생신고 검토가 가능합니다. 단, 셀 인증·해외 인증(CE/FCC)은 KC를 대신하지 않습니다.');
    variable.push('공통 변동 — 파생모델 수, 재시험 여부, 기존 CB 성적서·부품 인증서 활용 가능 여부.');

    // 4) 주의사항
    const cautions = [
      '해외 인증(CE·FCC·CB)과 KC는 서로 대체되지 않습니다. 부품·소재 검토 자료로만 활용됩니다.',
      '인증서는 신청자 명의로 발급됩니다. 수입자 명의인지 제조사 명의인지 먼저 정하세요.',
      '시험 부적합 시 개선 후 재시험 비용이 추가되므로, 사전 검토와 양산품과 같은 샘플 준비가 중요합니다.',
      '미인증 판매: 전파법·전기용품 및 생활용품 안전관리법 위반 시 3년 이하 징역 또는 3천만 원 이하 벌금 기준이 안내됩니다 — 세부 기준은 최신 법령을 확인하세요.',
    ];

    // 5) 절차
    const steps = [
      { t: '대상 판정', d: '품목·전원·무선·배터리·사용 연령에 따라 적용 법령과 인증 유형을 확정합니다.' },
      { t: '서류·샘플 준비', d: '사양서, 회로도·부품목록(또는 소재 구성표), 국문 설명서, 라벨 도안, 시료를 준비합니다.' },
      { t: '시험 의뢰', d: (inp.wireless || inp.wired ? 'RRA 지정시험기관(전파·EMC)' : '') + (inp.wireless || inp.wired ? ' / ' : '') + 'KATS 안전인증기관(전기·생활·어린이)에 접수합니다.' },
      { t: '시험·심사', d: '제품시험을 진행하고, 안전인증 대상은 공장심사를 함께 받습니다.' },
      { t: '인증·신고', d: '인증서 발급, 안전확인 신고, 공급자적합성 확인서 보관 중 해당 절차를 완료합니다.' },
      { t: '표시·사후관리', d: 'KC 마크·표시사항을 부착하고, 변경 시 변경신고, 안전인증은 정기검사를 받습니다.' },
    ];

    // 6) 디렉토리 매칭용 분야
    const matchDomains = new Set();
    if (inp.wired || inp.battery) matchDomains.add('electrical');
    if (inp.wireless) { matchDomains.add('wireless'); matchDomains.add('radio'); }
    else if (inp.wired) matchDomains.add('radio');
    if (inp.battery) matchDomains.add('battery');
    if (inp.child) matchDomains.add('child-household');

    // summary pills
    const traitLabels = [];
    if (inp.wired) traitLabels.push('일반 유선');
    if (inp.wireless) traitLabels.push('무선·블루투스 포함');
    if (inp.battery) traitLabels.push('리튬배터리 내장');
    if (inp.child) traitLabels.push('어린이·생활용품');
    const sourcingLabel = inp.sourcing === 'import' ? '해외사입·수입' : '국내 OEM';
    const certLabel = inp.cert === 'have' ? '기존 공장 인증 있음' : '기존 공장 인증 없음';

    const sourcingNotes = inp.sourcing === 'import'
      ? ['국내 수입자 명의로 신청·보유(해외 제조사 명의도 가능).', '전파법 적합성평가에서 한국에 주소가 없는 제조사는 국내대리인 지정이 필요할 수 있습니다.', '안전인증 대상 해외 공장은 공장심사 출장 경비가 추가될 수 있습니다.', '통관 전 인증 완료를 권장합니다 — 미인증 제품은 통관이 보류될 수 있습니다.']
      : ['국내 제조자·OEM 발주처 명의로 신청합니다.', '공장심사는 국내 또는 해외 OEM 공장에서 진행되며 위치에 따라 출장 경비가 달라집니다.', '기존 부품 인증서·CB 성적서를 활용하면 시험 범위를 줄일 수 있습니다.'];

    const certNote = inp.cert === 'have'
      ? '동일 모델·동일 공장 확인서로 일부 시험 면제·파생신고를 검토할 수 있습니다. 다만 셀 인증은 완제품 KC를 대체하지 않으므로 시험기관 확인이 필요합니다.'
      : '신규 인증으로 보고 제품시험·서류 준비를 처음부터 진행합니다.';

    const totalHtml = publicRows.length
      ? `<div class="cost-total">
           <span class="label">공개 단가 기준 예상 대행비 (VAT 별도)</span>
           <span class="value">${wonShort(totalMin)} ~ ${wonShort(totalMax)}원</span>
           <span class="sub">시험비·인증기관 수수료·공장심사비는 별도입니다. 공개 업체 3곳(LooKC·도깨비·해봄) 단가 기준.</span>
         </div>`
      : `<div class="cost-total">
           <span class="label">예상 대행비</span>
           <span class="value" style="font-size:20px">공개 단가 없음</span>
           <span class="sub">배터리 KC62133-2 대행비는 공개한 업체가 없어 견적으로 확인해야 합니다.</span>
         </div>`;

    box.innerHTML = `
      <div class="res-card">
        <div class="res-card-head">
          <h3>진단 요약</h3>
          <span class="res-hint">입력값을 바꾸면 즉시 다시 계산됩니다</span>
        </div>
        <div class="summary-line">
          ${traitLabels.map((t) => `<span class="summary-pill">${esc(t)}</span>`).join('')}
          <span class="summary-pill tone-teal">${esc(sourcingLabel)}</span>
          <span class="summary-pill tone-teal">${esc(certLabel)}</span>
        </div>
      </div>

      <div class="res-card">
        <div class="res-card-head"><h3>예상 필요 인증</h3><span class="res-hint">${needs.length}건</span></div>
        <div class="need-list">
          ${needs.map((n) => `<div class="need-item"><span class="need-badge">${esc(n.badge)}</span>
            <div class="need-body"><strong>${esc(n.title)}</strong><p>${esc(n.desc)}</p></div></div>`).join('')}
        </div>
      </div>

      <div class="res-card">
        <div class="res-card-head"><h3>비용 구조와 공개 대행비 시세</h3></div>
        <div class="cost-wrap">
          ${totalHtml}
          <table class="cost-table">
            <thead><tr><th>구분</th><th>공개 대행비 범위</th></tr></thead>
            <tbody>
              ${costRows.map((r) => `<tr>
                <td>${esc(r.label)}<small>${esc(r.note)}</small></td>
                <td>${r.min != null ? wonShort(r.min) + ' ~ ' + wonShort(r.max) + '원' : '<span class="cost-none">견적 문의</span>'}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
        <ul class="bullet-list" style="margin-top:13px">
          <li><strong>법정 수수료 구조</strong> — ① 시험비(지정 시험기관 실비, 제품 사양·시험항목별 상이) ② 인증·신고 수수료(적합성평가·안전인증·안전확인 접수 기관 기준) ③ 대행비(대행사 고정 단가 또는 견적) ④ 공장심사비(안전인증 대상, 해외 공장 출장 경비 포함 가능) ⑤ 사후관리 정기검사(안전인증 대상).</li>
          <li>공개 대행비 시세 출처: <a href="https://guide.lookc.im/agency/price-table" target="_blank" rel="noopener noreferrer">LooKC 비용 안내</a> · <a href="https://www.1dokb.com/kc-electronics-home" target="_blank" rel="noopener noreferrer">일 잘하는 도깨비 표준수수료</a> · <a href="https://haebomcustoms.co.kr/kc-certification" target="_blank" rel="noopener noreferrer">해봄관세사무소</a> (해봄 30,000원은 관세사 서류 대행 중심 단가로 시세 합산에서 제외). 확인일 2026-12-23.</li>
          <li>업체별 공개 단가가 있는 곳은 3곳뿐이므로, 나머지는 “견적 문의(미공개)”로 표기합니다.</li>
        </ul>
      </div>

      <div class="res-card">
        <div class="res-card-head"><h3>시험비 변동 포인트</h3></div>
        <ul class="bullet-list warn">${variable.map((v) => `<li>${esc(v)}</li>`).join('')}</ul>
      </div>

      <div class="res-card">
        <div class="res-card-head"><h3>조달·인증 명의 체크</h3><span class="res-hint">${esc(sourcingLabel)}</span></div>
        <ul class="bullet-list">
          ${sourcingNotes.map((x) => `<li>${esc(x)}</li>`).join('')}
          <li><strong>기존 공장 인증:</strong> ${esc(certNote)}</li>
        </ul>
      </div>

      <div class="res-card">
        <div class="res-card-head"><h3>진행 절차</h3><span class="res-hint">일반 절차 6단계</span></div>
        <ol class="proc-list">
          ${steps.map((s) => `<li><strong>${esc(s.t)}</strong><p>${esc(s.d)}</p></li>`).join('')}
        </ol>
      </div>

      <div class="res-card">
        <div class="res-card-head"><h3>주의사항</h3></div>
        <ul class="bullet-list warn">${cautions.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
      </div>

      <div class="res-actions">
        <p>이 조건에 맞는 대행업체를 디렉토리에서 바로 걸러 볼 수 있습니다.</p>
        <button type="button" class="btn btn-primary btn-sm" id="matchBtn" data-domains="${Array.from(matchDomains).join(',')}">이 조건에 맞는 대행업체 보기 →</button>
      </div>
    `;
  }
})();
