/* ==========================================================================
   KC인증 디렉토리 — quote.js
   무료 견적·대행업체 매칭 + 대행업체 정보 수정·제휴 입점 신청
   - 정적 호스팅($0): data/providers.json 공개 데이터로 브라우저에서만 추천·문의 조립
   - 메일 발송은 mailto(사용자 이메일 앱)와 클립보드 복사만 사용, 서버 저장 없음
   ========================================================================== */
(() => {
  'use strict';

  const SUPPORT_EMAIL = 'support@apexcraftlab.com';
  const PROD = 'https://himdler.github.io/kc-directory/';

  const PRODUCTS = {
    electrical: { label: '전기·전자제품 (전안법)', domains: ['electrical'] },
    radio: { label: '전기·전자제품 + 전자파 적합등록(EMC)', domains: ['electrical', 'radio'] },
    wireless: { label: '무선·블루투스·Wi-Fi 제품', domains: ['wireless', 'radio'] },
    battery: { label: '리튬배터리·보조배터리 내장 (KC 62133-2)', domains: ['battery', 'electrical'] },
    child: { label: '어린이제품·완구·유아동 의류', domains: ['child-household'] },
    household: { label: '생활용품·섬유·잡화', domains: ['child-household'] },
    mixed: { label: '복합 (무선 어린이 완구·배터리 내장 무선기기 등)', domains: ['wireless', 'radio', 'battery', 'child-household'] },
    other: { label: '식품용기·화장품·생활화학제품 등 KC 외 인허가', domains: [], keywords: ['통관', '검역', '화장품', '식품', '생활화학', '식약처', '화학물질', '수입'] },
    unsure: { label: '잘 모르겠음 (조건 없이 추천)', domains: [] },
  };

  const SOURCING = {
    import: { label: '해외사입·정식 수입 판매', overseas: true },
    oem: { label: '국내 OEM·직접 제조', overseas: false },
    agent: { label: '해외 구매대행', overseas: true },
    parallel: { label: '병행수입', overseas: true },
    unknown: { label: '아직 미정', overseas: false },
  };

  const DOMAIN_LABEL = {
    radio: '전파·EMC',
    wireless: '무선(Wi-Fi·BT)',
    electrical: '전기안전',
    battery: '배터리(KC62133-2)',
    'child-household': '어린이·생활용품',
    overseas: '해외인증',
  };

  const AGENCY_TYPES = {
    info_fix: '정보 수정·정정',
    fee_publish: '표준 단가표·무료 상담 정보 공개',
    partner_top: '상단 노출·추천 우선 제휴 문의',
    new_listing: '신규 입점·등록 신청',
    other: '기타 문의',
  };

  const state = { providers: [], meta: null, product: '', sourcing: '', qty: '', launch: '', name: '', contact: '', memo: '', pinnedId: '' };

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

  const telHref = (phone) => {
    if (!phone) return null;
    const cleaned = phone.replace(/[^\d+]/g, '');
    return cleaned.length >= 7 ? 'tel:' + cleaned : null;
  };

  document.addEventListener('DOMContentLoaded', init);

  async function init() {
    bindTabs();
    bindEvents();
    try {
      const res = await fetch('data/providers.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      state.meta = data.meta;
      state.providers = (data.providers || []).filter((p) => p.type === 'agency');
    } catch (err) {
      $('#matchList').innerHTML = `<div class="qt-empty">대행업체 데이터를 불러오지 못했습니다. 네트워크 연결을 확인한 뒤 새로고침해 주세요. (${esc(err.message)})</div>`;
      return;
    }
    applyQueryParams();
    initTabsFromHash();
    renderRecommendations();
    updateVisitorOutreach();
    updateAgencyOutreach();
  }

  // ================================================================ tabs
  function bindTabs() {
    $$('.qt-tab').forEach((btn) => {
      btn.addEventListener('click', () => selectTab(btn.dataset.tab, true));
    });
    // arrow key navigation per tablist pattern
    $('.qt-tabs').addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const tabs = $$('.qt-tab');
      const cur = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
      const next = e.key === 'ArrowRight' ? (cur + 1) % tabs.length : (cur - 1 + tabs.length) % tabs.length;
      tabs[next].focus();
      selectTab(tabs[next].dataset.tab, true);
    });
  }

  function selectTab(name, updateHash) {
    const tabName = name === 'agency' ? 'agency' : 'visitor';
    $$('.qt-tab').forEach((btn) => {
      const on = btn.dataset.tab === tabName;
      btn.setAttribute('aria-selected', String(on));
      btn.tabIndex = on ? 0 : -1;
    });
    $$('.qt-panel').forEach((panel) => {
      panel.hidden = panel.dataset.panel !== tabName;
    });
    if (updateHash) {
      try { history.replaceState(null, '', '#' + tabName); } catch (_) { /* noop */ }
    }
  }

  function initTabsFromHash() {
    const h = (location.hash || '').replace('#', '');
    if (h === 'agency') {
      selectTab('agency', false);
    } else if (h === 'visitor') {
      selectTab('visitor', false);
    } else if (h === 'quote' || h === 'faq' || h === 'main' || h === '') {
      selectTab('visitor', false);
    } else {
      selectTab('visitor', false);
    }
  }

  // ================================================================ query params
  function applyQueryParams() {
    let q;
    try { q = new URLSearchParams(location.search); } catch (_) { return; }
    const product = q.get('product');
    if (product && PRODUCTS[product]) {
      state.product = product;
      $('#v-product').value = product;
    }
    const sourcing = q.get('sourcing');
    if (sourcing && SOURCING[sourcing]) {
      state.sourcing = sourcing;
      $('#v-sourcing').value = sourcing;
    }
    const qty = q.get('qty');
    if (qty) {
      const opt = Array.from($('#v-qty').options).find((o) => o.value === qty);
      if (opt) { state.qty = qty; $('#v-qty').value = qty; }
    }
    const agency = q.get('agency');
    if (agency && state.providers.some((p) => p.id === agency)) {
      state.pinnedId = agency;
    }
  }

  // ================================================================ events
  function bindEvents() {
    const onInput = () => readVisitorForm();
    ['#v-product', '#v-sourcing', '#v-qty', '#v-launch', '#v-name', '#v-contact', '#v-memo'].forEach((sel) => {
      const el = $(sel);
      if (!el) return;
      el.addEventListener('input', onInput);
      el.addEventListener('change', onInput);
    });

    $('#mailBtn').addEventListener('click', (e) => {
      const missing = visitorMissing();
      if (missing.length) {
        e.preventDefault();
        showVisitorErrors(missing);
        return;
      }
      clearVisitorErrors();
      updateVisitorOutreach();
      // allow default mailto navigation (href refreshed just above)
    });

    $('#copyBtn').addEventListener('click', async () => {
      const missing = visitorMissing();
      if (missing.length) {
        showVisitorErrors(missing);
        setStatus('#copyStatus', '');
        return;
      }
      clearVisitorErrors();
      updateVisitorOutreach();
      const text = buildVisitorMail();
      const ok = await copyText(text.full || text.body);
      setStatus('#copyStatus', ok ? '복사됨 ✓' : '복사 실패 — 미리보기에서 직접 선택해 복사하세요');
    });

    ['#a-company', '#a-person', '#a-contact', '#a-type', '#a-message'].forEach((sel) => {
      const el = $(sel);
      if (!el) return;
      el.addEventListener('input', updateAgencyOutreach);
      el.addEventListener('change', updateAgencyOutreach);
    });

    $('#agencyMailBtn').addEventListener('click', (e) => {
      const missing = agencyMissing();
      if (missing.length) {
        e.preventDefault();
        showAgencyErrors(missing);
        return;
      }
      clearAgencyErrors();
      updateAgencyOutreach();
    });

    $('#agencyCopyBtn').addEventListener('click', async () => {
      const missing = agencyMissing();
      if (missing.length) {
        showAgencyErrors(missing);
        setStatus('#agencyCopyStatus', '');
        return;
      }
      clearAgencyErrors();
      updateAgencyOutreach();
      const text = buildAgencyMail();
      const ok = await copyText(text.full || text.body);
      setStatus('#agencyCopyStatus', ok ? '복사됨 ✓' : '복사 실패 — 미리보기에서 직접 선택해 복사하세요');
    });
  }

  function setStatus(sel, msg) {
    const el = $(sel);
    if (!el) return;
    el.textContent = msg;
    if (msg) {
      window.setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, 2600);
    }
  }

  // ================================================================ visitor form
  function readVisitorForm() {
    state.product = $('#v-product').value;
    state.sourcing = $('#v-sourcing').value;
    state.qty = $('#v-qty').value;
    state.launch = $('#v-launch').value;
    state.name = $('#v-name').value.trim();
    state.contact = $('#v-contact').value.trim();
    state.memo = $('#v-memo').value.trim();
    clearFieldError('#f-product'); clearFieldError('#f-sourcing');
    clearFieldError('#f-name'); clearFieldError('#f-contact');
    renderRecommendations();
    updateVisitorOutreach();
  }

  function visitorMissing() {
    const miss = [];
    if (!state.product) miss.push({ field: '#f-product', input: '#v-product', label: '제품 유형' });
    if (!state.sourcing) miss.push({ field: '#f-sourcing', input: '#v-sourcing', label: '유통 형태' });
    if (!state.name) miss.push({ field: '#f-name', input: '#v-name', label: '성함' });
    if (!state.contact) miss.push({ field: '#f-contact', input: '#v-contact', label: '연락처' });
    return miss;
  }

  function showVisitorErrors(miss) {
    miss.forEach((m) => $(m.field).classList.add('is-error'));
    $('#visitorMsg').textContent = '필수 항목을 입력해 주세요: ' + miss.map((m) => m.label).join(', ');
    const first = $(miss[0].input);
    if (first) first.focus();
  }

  function clearVisitorErrors() {
    ['#f-product', '#f-sourcing', '#f-name', '#f-contact'].forEach(clearFieldError);
    $('#visitorMsg').textContent = '';
  }

  function clearFieldError(sel) {
    const el = $(sel);
    if (el) el.classList.remove('is-error');
  }

  // ================================================================ matching
  function agencySearchText(p) {
    return [
      p.name, p.legalName, p.feeSummary, (p.features || []).join(' '), (p.handledItems || []).join(' '),
      p.caution, p.freeConsultationDetail, p.durationSummary, p.durationDetail,
    ].filter(Boolean).join(' ').toLowerCase();
  }

  function scoreAgency(p, product, sourcing) {
    const reasons = [];
    let s = 0;
    const domains = product.domains || [];

    if (domains.length) {
      const hit = domains.filter((d) => (p.domains || []).includes(d));
      if (hit.length) {
        s += 4 * hit.length;
        reasons.push({ text: '취급 분야 일치: ' + hit.map((d) => DOMAIN_LABEL[d] || d).join(' · '), tone: '' });
      }
    } else if (product.keywords && product.keywords.length) {
      const hay = agencySearchText(p);
      const hit = product.keywords.filter((k) => hay.includes(k.toLowerCase()));
      if (hit.length) {
        s += 2 * Math.min(hit.length, 3);
        reasons.push({ text: '통관·인허가 연계 키워드 일치: ' + hit.slice(0, 3).join(' · '), tone: '' });
      }
    }

    if (p.feePublic) { s += 3; reasons.push({ text: '공개 대행비 단가표', tone: 'teal' }); }
    if (p.freeConsultation === true) { s += 2; reasons.push({ text: '무료 사전상담 명시', tone: 'teal' }); }
    if (p.durationSummary) { s += 2; reasons.push({ text: '예상 소요기간: ' + p.durationSummary, tone: '' }); }
    if (sourcing && sourcing.overseas && p.overseasSupport) { s += 2; reasons.push({ text: '해외·중국 공장 소통 지원', tone: 'teal' }); }
    if ((p.quoteForms || []).length || p.kakao) { s += 1; }

    return { score: s, reasons };
  }

  function getMatches() {
    const product = PRODUCTS[state.product] || null;
    const sourcing = SOURCING[state.sourcing] || null;
    const pinned = state.pinnedId ? state.providers.find((p) => p.id === state.pinnedId) : null;

    const scored = state.providers.map((p) => ({ p, ...scoreAgency(p, product || { domains: [] }, sourcing) }));

    let pool = scored;
    if (product && (product.domains || []).length) {
      const domainMatches = scored.filter((x) => product.domains.some((d) => (x.p.domains || []).includes(d)));
      if (domainMatches.length) pool = domainMatches;
    } else if (product && product.keywords) {
      const kwMatches = scored.filter((x) => x.reasons.some((r) => r.text.startsWith('통관·인허가')));
      if (kwMatches.length) pool = kwMatches;
    }

    pool.sort((a, b) =>
      b.score - a.score ||
      Number(b.p.freeConsultation === true) - Number(a.p.freeConsultation === true) ||
      Number(b.p.feePublic) - Number(a.p.feePublic) ||
      a.p.name.localeCompare(b.p.name, 'ko')
    );

    const out = [];
    if (pinned) {
      const px = scored.find((x) => x.p.id === pinned.id);
      out.push({ ...px, pinned: true, reasons: [{ text: '디렉토리에서 선택한 업체', tone: 'amber' }, ...(px.reasons || [])].slice(0, 5) });
    }
    for (const x of pool) {
      if (out.length >= 3) break;
      if (pinned && x.p.id === pinned.id) continue;
      out.push({ ...x, reasons: (x.reasons || []).slice(0, 4) });
    }
    return out;
  }

  function contactButtonsHtml(p) {
    const btns = [];
    const forms = (p.quoteForms || []).map((f) => ({ label: f.label || '견적 문의', url: safeUrl(f.url) })).filter((f) => f.url);
    if (forms.length) btns.push(`<a class="primary" href="${esc(forms[0].url)}" target="_blank" rel="noopener noreferrer">${esc(forms[0].label)} ↗</a>`);
    for (let i = 1; i < Math.min(forms.length, 2); i++) btns.push(`<a href="${esc(forms[i].url)}" target="_blank" rel="noopener noreferrer">${esc(forms[i].label)} ↗</a>`);
    const kUrl = safeUrl(p.kakao && p.kakao.url);
    if (kUrl) btns.push(`<a href="${esc(kUrl)}" target="_blank" rel="noopener noreferrer">카카오톡 상담 ↗</a>`);
    if (p.email) btns.push(`<a href="mailto:${esc(p.email)}">이메일</a>`);
    const tel = telHref(p.phone);
    if (tel) btns.push(`<a href="${esc(tel)}">전화</a>`);
    const web = safeUrl(p.website);
    if (web) btns.push(`<a href="${esc(web)}" target="_blank" rel="noopener noreferrer">홈페이지 ↗</a>`);
    return btns.join('');
  }

  function matchCardHtml(m, idx) {
    const p = m.p;
    const badges = [];
    if (m.pinned) badges.push('<span class="badge badge-free">선택한 업체</span>');
    if (p.feePublic) badges.push('<span class="badge badge-fee">대행비 공개</span>');
    if (p.freeConsultation === true) badges.push('<span class="badge badge-free">무료 사전상담</span>');
    const reasons = (m.reasons || []).map((r) => `<span class="qt-reason${r.tone ? ' tone-' + r.tone : ''}">${esc(r.text)}</span>`).join('');
    const dur = p.durationSummary
      ? `<strong>예상 소요기간</strong> ${esc(p.durationSummary)}`
      : (p.durationDetail ? `<strong>예상 소요기간</strong> 공개 자료 없음 — 문의 필요` : '');
    const email = p.email ? `<strong>이메일</strong> ${esc(p.email)}` : '';
    const phone = p.phone ? `<strong>전화</strong> ${esc(p.phone)}` : '';
    const metaLine = [phone, email, dur].filter(Boolean).join(' · ');
    return `
      <article class="qt-agency${m.pinned ? ' is-pinned' : ''}" data-agency="${esc(p.id)}">
        <div class="qt-agency-top">
          <span class="qt-rank">${idx + 1}</span>
          ${badges.join('')}
          <span class="badge badge-region">${esc((p.regionLabels || []).join(' · '))}</span>
        </div>
        <h3><a href="index.html?type=agency&q=${encodeURIComponent(p.name)}#directory" title="디렉토리에서 상세 보기">${esc(p.name)}</a></h3>
        ${p.legalName ? `<p class="qt-legal">${esc(p.legalName)}</p>` : ''}
        <div class="qt-reasons">${reasons}</div>
        <p class="qt-meta"><strong>비용</strong> ${esc(p.feeSummary || '견적 문의')}</p>
        ${metaLine ? `<p class="qt-meta">${metaLine}</p>` : ''}
        ${p.caution ? `<p class="qt-meta" style="color:var(--muted)"><strong>유의</strong> ${esc(p.caution)}</p>` : ''}
        <div class="qt-ch">${contactButtonsHtml(p)}</div>
      </article>`;
  }

  function renderRecommendations() {
    const list = $('#matchList');
    const hint = $('#matchHint');
    if (!list) return;
    if (!state.providers.length) return;

    if (!state.product && !state.sourcing && !state.pinnedId) {
      hint.textContent = '제품 유형·유통 형태를 선택하세요';
      list.innerHTML = '<div class="qt-empty">제품 유형과 유통 형태를 선택하면 조건에 맞는 민간 대행업체 1~3곳과 각 업체의 공식 견적 폼·카카오톡·이메일 바로가기를 이곳에 표시합니다.</div>';
      return;
    }

    const matches = getMatches();
    if (!matches.length) {
      hint.textContent = '조건에 맞는 업체를 찾지 못했습니다';
      list.innerHTML = '<div class="qt-empty">조건에 맞는 대행업체를 찾지 못했습니다. ‘잘 모르겠음’을 선택하거나 디렉토리에서 전체 19곳을 확인해 보세요.</div>';
      return;
    }
    const prodLabel = state.product ? PRODUCTS[state.product].label : '제품 유형 미선택';
    hint.textContent = `${prodLabel} · ${matches.length}곳 추천`;
    list.innerHTML = matches.map((m, i) => matchCardHtml(m, i)).join('');
  }

  // ================================================================ visitor outreach (mailto + copy)
  function buildVisitorMail() {
    const prod = PRODUCTS[state.product];
    const src = SOURCING[state.sourcing];
    const matches = getMatches();
    const subject = `[KC인증 무료 견적 요청] ${prod ? prod.label : '(제품 유형 미입력)'} / ${src ? src.label : '(유통 형태 미입력)'} — ${state.name || '(성함 미입력)'}`;
    const lines = [];
    lines.push('[KC인증 디렉토리 — 무료 견적·기관 매칭 요청]');
    lines.push('');
    lines.push('■ 요청자: ' + (state.name || '(미입력)'));
    lines.push('■ 연락처: ' + (state.contact || '(미입력)'));
    lines.push('■ 제품 유형: ' + (prod ? prod.label : '(미선택)'));
    lines.push('■ 유통 형태: ' + (src ? src.label : '(미선택)'));
    lines.push('■ 예상 수량: ' + (state.qty || '미정'));
    lines.push('■ 예상 출시일: ' + (state.launch || '미정'));
    lines.push('■ 문의 메모: ' + (state.memo || '없음'));
    lines.push('');
    lines.push('■ 희망 매칭 대행업체 (공개 데이터 기준 자동 추천 ' + matches.length + '곳)');
    matches.forEach((m, i) => {
      const p = m.p;
      const form = (p.quoteForms || [])[0];
      lines.push(`${i + 1}. ${p.name}${m.pinned ? ' [선택한 업체]' : ''}`);
      lines.push(`   - 전화: ${p.phone || '미표기'} / 이메일: ${p.email || '—'}`);
      lines.push(`   - 공식 견적·문의: ${form ? form.url : (p.kakao ? p.kakao.url : p.website || '—')}`);
      lines.push(`   - 비용: ${p.feeSummary || '견적 문의'} / 소요기간: ${p.durationSummary || '문의 필요'}`);
    });
    if (!matches.length) lines.push('- (추천된 업체 없음)');
    lines.push('');
    lines.push('※ 이 메일은 ' + PROD + 'quote.html 에서 자동 조립되었습니다. 발송 전 내용을 확인해 주세요.');
    const body = lines.join('\n');
    return { subject, body, full: `To: ${SUPPORT_EMAIL}\nSubject: ${subject}\n\n${body}`, mailto: `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` };
  }

  function updateVisitorOutreach() {
    const mail = buildVisitorMail();
    const preview = $('#outreachPreview');
    const mailBtn = $('#mailBtn');
    if (preview) preview.value = mail.body;
    if (mailBtn) mailBtn.setAttribute('href', mail.mailto);
    const missing = visitorMissing();
    if (missing.length && state.product) {
      $('#visitorMsg').textContent = '메일 발송·복사를 위해 필수 항목을 입력해 주세요: ' + missing.map((m) => m.label).join(', ');
    } else if (state.product) {
      $('#visitorMsg').textContent = '';
    }
  }

  // ================================================================ agency form
  function readAgencyForm() {
    return {
      company: $('#a-company').value.trim(),
      person: $('#a-person').value.trim(),
      contact: $('#a-contact').value.trim(),
      type: $('#a-type').value,
      message: $('#a-message').value.trim(),
    };
  }

  function agencyMissing() {
    const a = readAgencyForm();
    const miss = [];
    if (!a.company) miss.push({ field: '#f-company', input: '#a-company', label: '업체명' });
    if (!a.person) miss.push({ field: '#f-person', input: '#a-person', label: '담당자' });
    if (!a.contact) miss.push({ field: '#f-acontact', input: '#a-contact', label: '연락처' });
    if (!a.type) miss.push({ field: '#f-atype', input: '#a-type', label: '신청 유형' });
    if (!a.message) miss.push({ field: '#f-amessage', input: '#a-message', label: '수정·제휴 내용' });
    return miss;
  }

  function showAgencyErrors(miss) {
    ['#f-company', '#f-person', '#f-acontact', '#f-atype', '#f-amessage'].forEach(clearFieldError);
    miss.forEach((m) => $(m.field).classList.add('is-error'));
    $('#agencyMsg').textContent = '필수 항목을 입력해 주세요: ' + miss.map((m) => m.label).join(', ');
    const first = $(miss[0].input);
    if (first) first.focus();
  }

  function clearAgencyErrors() {
    ['#f-company', '#f-person', '#f-acontact', '#f-atype', '#f-amessage'].forEach(clearFieldError);
    $('#agencyMsg').textContent = '';
  }

  function buildAgencyMail() {
    const a = readAgencyForm();
    const typeLabel = AGENCY_TYPES[a.type] || '(신청 유형 미선택)';
    const subject = `[KC인증 디렉토리] 대행업체 제휴·정보수정 신청 — ${a.company || '(업체명 미입력)'} (${typeLabel})`;
    const lines = [];
    lines.push('[KC인증 디렉토리 — 대행업체 정보 수정·제휴 입점 신청]');
    lines.push('');
    lines.push('■ 업체명: ' + (a.company || '(미입력)'));
    lines.push('■ 담당자: ' + (a.person || '(미입력)'));
    lines.push('■ 연락처: ' + (a.contact || '(미입력)'));
    lines.push('■ 신청 유형: ' + typeLabel);
    lines.push('');
    lines.push('■ 수정·제휴 내용');
    lines.push(a.message || '(미입력)');
    lines.push('');
    lines.push('※ 이 메일은 ' + PROD + 'quote.html#agency 에서 자동 조립되었습니다. 발송 전 내용을 확인해 주세요.');
    const body = lines.join('\n');
    return { subject, body, full: `To: ${SUPPORT_EMAIL}\nSubject: ${subject}\n\n${body}`, mailto: `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` };
  }

  function updateAgencyOutreach() {
    const mail = buildAgencyMail();
    const preview = $('#agencyPreview');
    const mailBtn = $('#agencyMailBtn');
    if (preview) preview.value = mail.body;
    if (mailBtn) mailBtn.setAttribute('href', mail.mailto);
    const a = readAgencyForm();
    if (a.company || a.person || a.contact || a.type || a.message) {
      const missing = agencyMissing();
      $('#agencyMsg').textContent = missing.length ? '메일 발송·복사를 위해 필수 항목을 입력해 주세요: ' + missing.map((m) => m.label).join(', ') : '';
    }
  }

  // ================================================================ clipboard
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) { /* fallthrough */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }
})();
