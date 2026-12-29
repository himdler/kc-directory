/* ==========================================================================
   KC인증 디렉토리 — checker.js
   30초 KC·수입요건 자가진단기
   - 3단계 질문(제품 유형·유통 형태·특수 조건) → 결과 화면
   - 기준: 공개 법령·고시 및 실전 가이드 9편(확인일 2026-12-24)
   ========================================================================== */
(() => {
  'use strict';

  const PROD = 'https://himdler.github.io/kc-directory/';

  const CATS = [
    { id: 'wireless', label: '무선·블루투스·Wi-Fi', desc: '블루투스 스피커·이어폰, Wi-Fi 스마트홈, IP 카메라, 무선 조종 기기' },
    { id: 'electric', label: '전기·전자제품', desc: '가전, 충전기·AC 어댑터, 조명, 전동공구, 배터리 내장 기기' },
    { id: 'foodware', label: '주방·식품접촉 용기', desc: '텀블러, 조리도구, 밀폐용기, 냄비, 식기, 컵, 젖병' },
    { id: 'chemical', label: '캔들·디퓨저·방향제', desc: '향초, 리드 디퓨저, 룸스프레이, 캔들워머용 왁스' },
    { id: 'children', label: '어린이제품·완구·유아동 의류', desc: '완구, 유아복·아동복, 유모차, 보행기, 학용품' },
    { id: 'general', label: '일반 생활용품·섬유·가죽', desc: '성인 의류, 가방, 침구, 생활잡화, 가정용 압력냄비' },
  ];

  const CHANNELS = [
    { id: 'import', label: '국내 직접 제조 · 정식 수입 판매', desc: '국내 OEM 생산 또는 사입·정식 통관 후 국내에서 판매합니다.' },
    { id: 'agent', label: '해외 구매대행', desc: '소비자 요청을 받아 주문·대금지급만 대행하고 해외 판매자가 국내 소비자에게 직접 발송합니다.' },
    { id: 'parallel', label: '병행수입', desc: '국내 전용사용권자(정식 수입원)가 아닌 제3자가 해외 정품을 판매 목적으로 수입합니다.' },
    { id: 'personal', label: '샘플 · 자가사용 (판매 안 함)', desc: '시험·전시·연구용 샘플이나 개인 사용 목적의 1개 구매입니다.' },
  ];

  const CONDS = [
    { id: 'child', label: '만 13세 이하 어린이 대상', desc: '완구·유아동 의류·학용품 등 어린이가 사용하는 제품' },
    { id: 'under36', label: '36개월 미만 영유아용', desc: '유아용 섬유제품은 안전확인, 36개월 이상 아동용은 공급자적합성확인' },
    { id: 'battery', label: '리튬배터리 포함', desc: '보조배터리·내장 리튬이온 셀·팩 (KC 62133-2)' },
    { id: 'wired220', label: '220V 전원 연결 · AC 어댑터 포함', desc: '전기밥솥·전기포트·가전, 전기식 캔들워머·가습형 디퓨저' },
    { id: 'none', label: '해당 없음', desc: '위 조건에 모두 해당하지 않습니다' },
  ];

  const CH_LABEL = { import: '국내 직접 제조·수입 판매', agent: '해외 구매대행', parallel: '병행수입', personal: '샘플·자가사용' };

  const GUIDES = {
    cost: { href: 'guide/kc-cost-guide.html', tag: 'Guide 01 · 비용', title: 'KC인증 비용 총정리 — 시험비·대행 수수료·품목별 예상 견적', desc: '법정 수수료, 공개 대행비 3곳 시세, 품목별 견적과 비용 절감 7가지.' },
    china: { href: 'guide/china-sourcing-kc.html', tag: 'Guide 02 · 중국 사입', title: '중국 사입·구매대행 KC인증 완벽 정리 — 전파인증 vs 전기안전인증', desc: 'USB·무선·블루투스·AC 어댑터·배터리별 적용 대상과 구매대행 특례·면제 조건.' },
    battery: { href: 'guide/battery-kc-62133.html', tag: 'Guide 03 · 배터리', title: '리튬이온 배터리 KC 62133-2 인증 절차·준비 서류·기간 체크리스트', desc: '셀 vs 팩, 시험 항목·샘플 수량, UN38.3과의 차이, 통상 9~12주 일정.' },
    exemption: { href: 'guide/kc-exemption-guide.html', tag: 'Guide 04 · 면제·직구', title: '해외직구·구매대행·소량 수입 KC인증 면제 기준', desc: '개인 자가사용 1대·모델별 1개 면제, 구매대행 특례, 위반 과태료 총정리.' },
    children: { href: 'guide/kc-children-textile.html', tag: 'Guide 05 · 어린이·유아동', title: '어린이제품·유아동 의류·완구 KC인증 등급 구분', desc: '안전인증 4품목, 36개월 기준, 완구·섬유 시험 항목과 기간·수수료.' },
    fail: { href: 'guide/kc-test-fail-tips.html', tag: 'Guide 06 · 시험 불합격', title: 'KC 전자파(EMC·RF)·전기안전 시험 불합격 원인과 재시험 대책', desc: '방사·전도 방출, 무선 RF, 내전압·누설·온도상승 불합격 원인과 사전 디버깅.' },
    foodware: { href: 'guide/kc-foodware-import.html', tag: 'Guide 07 · 주방·식품용기', title: '주방용품·식품용기·텀블러 수입 — 식약처 정밀검사 vs KC인증', desc: '수입신고 5단계, 정밀검사 1등급, 재수입 서류검사 조건, 재질별 기준과 한글표시.' },
    candle: { href: 'guide/kc-living-chemical-candle.html', tag: 'Guide 08 · 캔들·방향제', title: '캔들·디퓨저·방향제 안전확인대상 신고 완전 정리', desc: '초 vs 방향제 판정, 확인결과서·30일 내 신고, KTR 공개 시험비, 수입요건확인번호.' },
    parallel: { href: 'guide/kc-parallel-import-customs.html', tag: 'Guide 09 · 구매대행·병행수입', title: '구매대행·병행수입 KC인증 기준과 세관 통관 보류 대처 절차', desc: '전안법 별표 13 특례, 병행수입 동일 모델 확인, 세관장확인과 통관 보류 5단계.' },
  };

  const state = { step: 1, cats: new Set(), channel: null, conds: new Set(), result: null, checked: new Set() };

  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  // ================================================================ init
  document.addEventListener('DOMContentLoaded', () => {
    if (!$('#chkPanel')) return;
    bindEvents();
    render();
  });

  function bindEvents() {
    const panel = $('#chkPanel');
    panel.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const act = btn.dataset.action;
      if (act === 'next1') {
        if (!state.cats.size) return;
        go(2);
      } else if (act === 'next2') {
        if (!state.channel) return;
        go(3);
      } else if (act === 'next3') {
        state.checked = new Set();
        state.result = compute();
        go(4);
      } else if (act === 'prev') {
        if (state.step > 1) go(state.step - 1);
      } else if (act === 'restart') {
        state.step = 1; state.cats = new Set(); state.channel = null; state.conds = new Set();
        state.result = null; state.checked = new Set();
        go(1);
      } else if (act === 'copy') {
        copyResult();
      }
    });

    panel.addEventListener('change', (e) => {
      const t = e.target;
      if (t.name === 'cat') {
        if (t.checked) state.cats.add(t.value); else state.cats.delete(t.value);
        syncStep1();
      } else if (t.name === 'channel') {
        state.channel = t.value;
        syncStep2();
      } else if (t.name === 'cond') {
        if (t.checked) {
          if (t.value === 'none') state.conds.clear();
          else state.conds.delete('none');
          state.conds.add(t.value);
        } else {
          state.conds.delete(t.value);
        }
        syncStep3UI();
      } else if (t.matches('.chk-check input[data-idx]')) {
        const i = Number(t.dataset.idx);
        if (t.checked) state.checked.add(i); else state.checked.delete(i);
        updateCheckCount();
      }
    });
  }

  function go(step) {
    state.step = step;
    render();
    const el = $('#checker');
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 78;
      window.scrollTo(0, Math.max(0, y));
    }
  }

  function render() {
    const panel = $('#chkPanel');
    if (state.step === 1) panel.innerHTML = step1HTML();
    else if (state.step === 2) panel.innerHTML = step2HTML();
    else if (state.step === 3) panel.innerHTML = step3HTML();
    else panel.innerHTML = resultHTML(state.result);
    renderProgress();
  }

  function renderProgress() {
    const pcts = { 1: 25, 2: 50, 3: 75, 4: 100 };
    document.querySelectorAll('#chkSteps li').forEach((li) => {
      const n = Number(li.dataset.step);
      li.classList.toggle('is-active', n === state.step);
      li.classList.toggle('is-done', n < state.step);
    });
    const bar = $('#chkBar');
    if (bar) bar.style.width = pcts[state.step] + '%';
  }

  // ================================================================ steps
  function step1HTML() {
    const cards = CATS.map((c) => `
      <label class="check-card">
        <input type="checkbox" name="cat" value="${c.id}" ${state.cats.has(c.id) ? 'checked' : ''}>
        <span class="check-box" aria-hidden="true"></span>
        <span class="check-text"><strong>${esc(c.label)}</strong><small>${esc(c.desc)}</small></span>
      </label>`).join('');
    const n = state.cats.size;
    return `
      <div class="chk-step" data-step="1">
        <div class="chk-q-head">
          <span class="step-no">1</span>
          <div>
            <h2>어떤 제품인가요?</h2>
            <p>해당하는 항목을 <strong>모두</strong> 선택하세요. 특성이 두 가지면 함께 고르면 됩니다. (예: 블루투스 어린이 완구 → 무선·블루투스 + 어린이제품)</p>
          </div>
        </div>
        <div class="chk-options" role="group" aria-label="제품 유형">${cards}</div>
        <div class="chk-actions">
          <span class="chk-hint${n ? '' : ' is-warn'}" id="step1Hint">${n ? n + '개 유형 선택됨' : '최소 1개 유형을 선택하세요'}</span>
          <div class="chk-actions-right">
            <button type="button" class="btn btn-primary" data-action="next1" ${n ? '' : 'disabled'}>다음: 유통 형태 →</button>
          </div>
        </div>
      </div>`;
  }

  function syncStep1() {
    const n = state.cats.size;
    const hint = $('#step1Hint');
    const btn = $('[data-action="next1"]');
    if (hint) {
      hint.textContent = n ? n + '개 유형 선택됨' : '최소 1개 유형을 선택하세요';
      hint.classList.toggle('is-warn', !n);
    }
    if (btn) btn.disabled = !n;
  }

  function step2HTML() {
    const cards = CHANNELS.map((c) => `
      <label class="check-card chk-radio">
        <input type="radio" name="channel" value="${c.id}" ${state.channel === c.id ? 'checked' : ''}>
        <span class="check-box" aria-hidden="true"></span>
        <span class="check-text"><strong>${esc(c.label)}</strong><small>${esc(c.desc)}</small></span>
      </label>`).join('');
    return `
      <div class="chk-step" data-step="2">
        <div class="chk-q-head">
          <span class="step-no">2</span>
          <div>
            <h2>어떻게 들여오거나 판매하나요?</h2>
            <p>같은 제품이라도 <strong>수입·판매, 구매대행, 병행수입, 자가사용</strong>에 따라 인증 의무와 특례가 완전히 달라집니다.</p>
          </div>
        </div>
        <div class="chk-options chk-one" role="radiogroup" aria-label="유통 형태">${cards}</div>
        <div class="chk-actions">
          <span class="chk-hint${state.channel ? '' : ' is-warn'}" id="step2Hint">${state.channel ? '유통 형태가 선택되었습니다' : '유통 형태를 하나 선택하세요'}</span>
          <div class="chk-actions-right">
            <button type="button" class="btn chk-btn-light" data-action="prev">← 이전</button>
            <button type="button" class="btn btn-primary" data-action="next2" ${state.channel ? '' : 'disabled'}>다음: 특수 조건 →</button>
          </div>
        </div>
      </div>`;
  }

  function syncStep2() {
    const hint = $('#step2Hint');
    const btn = $('[data-action="next2"]');
    if (hint) {
      hint.textContent = state.channel ? '유통 형태가 선택되었습니다' : '유통 형태를 하나 선택하세요';
      hint.classList.toggle('is-warn', !state.channel);
    }
    if (btn) btn.disabled = !state.channel;
  }

  function step3HTML() {
    const cards = CONDS.map((c) => `
      <label class="check-card">
        <input type="checkbox" name="cond" value="${c.id}" ${state.conds.has(c.id) ? 'checked' : ''}>
        <span class="check-box" aria-hidden="true"></span>
        <span class="check-text"><strong>${esc(c.label)}</strong><small>${esc(c.desc)}</small></span>
      </label>`).join('');
    return `
      <div class="chk-step" data-step="3">
        <div class="chk-q-head">
          <span class="step-no">3</span>
          <div>
            <h2>추가로 해당하는 조건이 있나요?</h2>
            <p>해당하는 항목을 모두 선택하세요. 없으면 <strong>‘해당 없음’</strong>을 선택하거나 그대로 결과를 보세요. 1단계에서 ‘어린이제품’을 골랐다면 어린이 대상 조건은 자동으로 반영됩니다.</p>
          </div>
        </div>
        <div class="chk-options" role="group" aria-label="특수 조건">${cards}</div>
        <div class="chk-actions">
          <span class="chk-hint" id="step3Hint">${step3Summary()}</span>
          <div class="chk-actions-right">
            <button type="button" class="btn chk-btn-light" data-action="prev">← 이전</button>
            <button type="button" class="btn btn-primary" data-action="next3">결과 보기 →</button>
          </div>
        </div>
      </div>`;
  }

  function step3Summary() {
    const picked = CONDS.filter((c) => state.conds.has(c.id) && c.id !== 'none').map((c) => c.label);
    return picked.length ? picked.length + '개 조건 선택됨' : '선택 없음 — 추가 조건 없는 것으로 계산합니다';
  }

  function syncStep3UI() {
    document.querySelectorAll('#chkPanel input[name="cond"]').forEach((inp) => {
      inp.checked = state.conds.has(inp.value);
    });
    const hint = $('#step3Hint');
    if (hint) hint.textContent = step3Summary();
  }

  // ================================================================ compute
  function compute() {
    const c = state.cats;
    const cond = state.conds;
    const ch = state.channel;

    const f = {
      radio: c.has('wireless'),
      electric: c.has('electric'),
      foodware: c.has('foodware'),
      chemical: c.has('chemical'),
      general: c.has('general'),
      childrenCat: c.has('children'),
      child: c.has('children') || cond.has('child') || cond.has('under36'),
      under36: cond.has('under36'),
      battery: cond.has('battery'),
      wired: cond.has('wired220'),
    };
    f.emc = !f.radio && (f.electric || f.wired || f.battery || (f.foodware && f.wired) || (f.chemical && f.wired) || (f.child && f.wired));

    const needs = buildNeeds(f, ch);
    const verdict = buildVerdict(f, ch);
    const costs = buildCosts(f);
    const totalBox = buildTotal(f, ch, costs);
    const checklist = buildChecklist(f, ch);
    const guides = buildGuides(f, ch);
    const links = buildLinks(f, ch);

    const catLabels = CATS.filter((x) => c.has(x.id)).map((x) => x.label);
    const condLabels = CONDS.filter((x) => x.id !== 'none' && ((cond.has(x.id)) || (x.id === 'child' && f.child && !cond.has('child') && !cond.has('under36')))).map((x) => x.label);
    if (!condLabels.length) condLabels.push('추가 조건 없음');

    return {
      f, ch, needs, verdict, costs, totalBox, checklist, guides, links,
      catLabels, condLabels,
      heading: catLabels.join(' · ') + ' / ' + CH_LABEL[ch],
      lead: `선택한 조건을 기준으로 적용 법령·인증 ${needs.length}건과 유통 형태별 유의사항을 정리했습니다. 2026-12-24 확인 기준 공개 법령·고시와 공개 단가를 바탕으로 한 1차 안내입니다.`,
    };
  }

  function buildNeeds(f, ch) {
    const needs = [];
    const add = (badge, title, status, tone, desc) => needs.push({ badge, title, status, tone, desc });

    if (f.radio) {
      const status = { import: '필수', agent: '구매대행 특례 없음', parallel: '재평가 원칙', personal: '1대 면제 가능' }[ch];
      const tone = { import: 'req', agent: 'warn', parallel: 'warn', personal: 'ok' }[ch];
      let desc = '블루투스·Wi-Fi 등 무선 송수신 기기는 방송통신기자재 적합성평가 대상입니다. 블루투스는 특정 소출력 무선기기로 적합인증 대상이되 SAR 기준이 적용되지 않으면 지정시험기관 적합등록으로 가능합니다. 최종 유형은 「방송통신기자재등의 적합성평가에 관한 고시」 별표 1에서 확인합니다.';
      if (f.wired) desc += ' AC 220V 제품이면 전기용품 안전인증·안전확인(전안법)이 별도로 붙습니다.';
      if (f.child) desc += ' 어린이 완구에 무선 기능이 있으면 어린이제품법 안전확인과 전파법 적합성평가를 각각 받아야 합니다.';
      if (ch === 'agent') desc += ' 구매대행업자 명의로 수입하면 적합성평가가 필요하고, 소비자 명의·자가사용 1대 통관만 개인 사용 면제 기준이 적용됩니다.';
      if (ch === 'parallel') desc += ' 수입자도 다시 적합성평가하는 것이 원칙(RRA KSDB 제5-1호, 2024-12-23)이며, 제조자가 평가·표시한 기자재는 별도 평가 없이 수입·판매할 수 있습니다. 수입자 평가 제품은 원 평가자 동의 시 시험 없이 간략 절차가 가능합니다.';
      if (ch === 'personal') desc += ' 개인이 사용할 목적으로 반입하는 1대는 면제(반입일부터 1년 이내 판매 제외, 면제절차 생략). 시험·품질검사용 10대, 시장조사 견본 3대 등은 면제확인 신청 대상입니다.';
      add('전파법', '방송통신기자재 적합성평가 — 적합인증(무선)', status, tone, desc);
    } else if (f.emc) {
      const status = { import: '필수', agent: '구매대행 특례 없음', parallel: '재평가 원칙', personal: '1대 면제 가능' }[ch];
      const tone = { import: 'req', agent: 'warn', parallel: 'warn', personal: 'ok' }[ch];
      let desc = '무선 기능이 없는 전기·전자제품도 전자파적합성(EMC) 대상입니다. 전기밥솥·전기포트 등 주방용 전기 액체가열기기·전동기기와 AC 220V 가전은 적합등록 대상인 경우가 많고, USB·배터리 전원 생활가전·조명은 자기적합확인 대상 예시(RRA)입니다. 자기적합확인은 법정 수수료 없이 선언서 작성·RRA 홈페이지 공개. 최종 유형은 고시 별표 1에서 확인합니다.';
      if (f.battery) desc += ' 배터리 충전 회로도 EMC 대상이며, 무선충전 기능이 있으면 무선 적합성평가가 추가됩니다.';
      if (f.electric && !f.wired && !f.battery) desc += ' 220V거나 AC 어댑터가 포함된 제품이면 3단계에서 "220V 전원 연결"을 함께 선택해 전안법 요건까지 반영하세요.';
      if (ch === 'agent') desc += ' 전파법에는 구매대행 특례가 없어 대행업자 명의 수입이면 적합성평가가 필요하고, 소비자 명의·개인 사용 1대 통관만 면제됩니다.';
      if (ch === 'parallel') desc += ' 수입자 평가 제품은 재평가가 원칙이며, 제조자 평가 제품은 별도 평가 없이 수입·판매할 수 있습니다.';
      if (ch === 'personal') desc += ' 개인 사용 1대는 면제(반입일부터 1년 이내 판매 제외)되며, 시험·품질검사용 10대 등은 면제확인 신청 대상입니다.';
      add('전파법', f.foodware && f.wired ? '방송통신기자재 적합성평가 — 적합등록(EMC)' : '방송통신기자재 적합성평가 — 적합등록(EMC) 또는 자기적합확인', status, tone, desc);
    }

    if (f.wired) {
      const status = { import: '필수', agent: '별표 13 품목만 특례', parallel: '동일 모델 확인 시 면제', personal: '모델별 1개 면제' }[ch];
      const tone = { import: 'req', agent: 'warn', parallel: 'warn', personal: 'ok' }[ch];
      let desc = 'AC 220V 전원에 연결되거나 AC 어댑터·전원장치를 포함하는 제품은 품목·위험도에 따라 안전인증(제품시험+공장심사+2년마다 정기검사), 안전확인(제품시험 후 신고), 공급자적합성확인 중 하나가 적용됩니다. 직류전원장치(어댑터)는 안전인증 대상인 경우가 많고, 전기밥솥·전기포트·전기쿠커·에어프라이어 등 주방 전열기구, 가습기, 전열기구는 전안법 시행규칙 별표 3·4에서 유형을 확인합니다.';
      if (f.foodware) desc += ' 전기밥솥·전기포트는 전안법 안전인증 계열 + 전파법 적합등록 + 식약처 식품접촉부 신고·검사가 함께 붙습니다.';
      if (f.chemical) desc += ' 캔들워머·가습기형 전기 디퓨저는 별도 KC 대상입니다. 가습기는 안전인증대상 전기용품, 왁스·파라핀 용해기는 안전확인대상, 캔들워머는 전열기구·전기용해기 해당 여부를 모델별로 확인합니다.';
      if (f.child) desc += ' 전동완구는 IEC 62115 전기적 안전성도 함께 검토합니다.';
      if (ch === 'agent') desc += ' 전안법 구매대행은 시행규칙 별표 13에 열거된 품목만 KC 표시 없이 대행 가능합니다(안전확인대상 생활용품은 전부). 2026-04-01 개정으로 일부 품목이 이동했으므로 최신 별표 13을 제품 사양·용도로 대조하고, 구매대행 제품임·안전관리대상 제품임·KC 표시 사항을 제품별 고지해야 합니다(미이행 1천만 원 이하 과태료).';
      if (ch === 'parallel') desc += ' 국내 전용사용권자가 인증·신고한 동일 모델이면 동일 모델 확인으로 제품시험·공장심사를 면제받을 수 있고, KC 마크·인증번호와 함께 "병행수입된 제품임"·"안전관리대상 제품임"을 표시해야 합니다. 동일 모델이 없으면 직접 인증·신고합니다.';
      if (ch === 'personal') desc += ' 개인 사용 목적 모델별 1개는 면제(별도 면제 신청 불요, 판매·대여 금지). 시험·연구개발·전시회 출품 등은 면제확인서(수수료 수입가의 10%, 최대 50,000원, 처리 5일)를 받습니다. 같은 모델 2개 이상은 자가사용 범위 초과로 통관 보류될 수 있습니다.';
      add('전안법', '전기용품 KC 안전 — 안전인증 · 안전확인 · 공급자적합성확인', status, tone, desc);
    } else if (f.battery) {
      // battery without wired: EMC handled above; add battery row below
    } else if (f.electric) {
      const status = { import: '확인 필요', agent: '특례·면제 확인 필요', parallel: '동일 모델 확인', personal: '면제 범위 확인' }[ch];
      const tone = { import: 'check', agent: 'warn', parallel: 'warn', personal: 'check' }[ch];
      add('전안법', '전기용품 안전관리 — 저전압·품목별 대상 확인', status, tone,
        '안전관리대상 전기용품은 원칙적으로 교류 30V·직류 42V 이하에서 사용하는 제품을 제외하지만, 시행규칙 별표에서 별도로 지정한 품목은 저전압이어도 포함됩니다. USB 5V 제품이라도 전자파를 발생시키면 전파법 적합성평가 대상입니다. 220V거나 AC 어댑터가 포함되면 3단계에서 "220V 전원 연결"을 함께 선택해 전기용품 안전인증·안전확인까지 반영하세요.');
    }

    if (f.battery) {
      const status = { import: '필수', agent: '별표 13 특례 확인 필요', parallel: '동일 모델 확인 시 면제', personal: '모델별 1개 면제' }[ch];
      const tone = { import: 'req', agent: 'warn', parallel: 'warn', personal: 'ok' }[ch];
      let desc = '휴대기기용 밀폐 리튬이차전지는 전지(팩)가 전기용품 안전확인신고 대상이고 단전지(셀)는 그 시험 대상입니다. 셀 인증·CB 성적서가 팩의 KC를 대체하지 않습니다. 셀 약 43~45개·팩 약 22~24개 샘플(제조일 6개월 이내), 시험 통상 9~12주, 공장심사 없음. UN38.3 운송시험은 별도이며 서로 대체되지 않습니다. 에너지밀도 700Wh/L 이상·충전전압 4.4V 이상 단전지는 안전인증 대상으로 분류될 수 있습니다(KTC 안내).';
      if (ch === 'agent') desc += ' 안전확인대상 전기용품은 별표 13 품목만 구매대행 특례가 있으므로 배터리·완제품 구성품의 별표 13 해당 여부를 확인해야 합니다. 특례 밖이면 인증이 필요합니다.';
      add('전안법', '리튬이차전지 KC 62133-2 — 안전확인(셀·팩)', status, tone, desc);
    }

    if (f.foodware) {
      const status = { import: '필수', agent: '등록 구매대행업 수입신고', parallel: '필수', personal: '자가소비용 면제' }[ch];
      const tone = { import: 'req', agent: 'warn', parallel: 'req', personal: 'ok' }[ch];
      let desc = '텀블러·조리도구·밀폐용기·냄비·식기·컵은 KC가 아니라 「수입식품안전관리 특별법」에 따른 수입신고·검사 대상입니다. 수입식품등 수입·판매업 영업등록(위생교육 4시간, 처리 3일) → 해외제조업소 등록(유효 2년) → 수입신고 → 통관 전 검사 → 수입신고확인증. 처음 수입하는 제품은 1등급으로 분류되어 정밀검사(수입신고서 처리기간 10일 + 검사기관 일정, 수입 최소량 100kg)를 받고, 제조국·해외제조업소·재질·바탕색상이 같은 동일사 동일수입식품등은 정밀검사 확인증일부터 5년 이내 재수입 시 서류검사(2일)로 줄어듭니다.';
      if (f.child) desc += ' 어린이용 식기·컵·빨대·젖병은 어린이제품 안전 특별법 제2조 제1호 라목에 따라 어린이제품에서 제외되어 식약처 기준·수입신고 대상입니다. 식품에 닿지 않는 장난감 성격 부속품만 어린이제품법 해당 여부를 따로 확인하세요.';
      if (ch === 'agent') desc += ' 수입식품등 인터넷 구매대행업을 등록한 자가 별지 제26호 서식으로 구매대행 수입식품등 수입신고를 하며 표시 일부를 생략할 수 있습니다. 여행자 휴대품·국제우편·국제특송 자가소비용 신고 면제는 인터넷 구매대행에 적용되지 않고, 판매 목적이면 영업등록·수입신고·검사 대상입니다.';
      if (ch === 'parallel') desc += ' 병행수입 특례는 없습니다. 수입자가 영업등록·수입신고·검사를 거치되, 동일사 동일수입식품등 요건을 충족하면 5년 이내 서류검사 대상이 됩니다.';
      if (ch === 'personal') desc += ' 여행자 휴대품·국제우편·국제특송 자가소비용은 수입식품등 수입신고 면제(인터넷 구매대행 요청 제외). 판매 목적이면 영업등록·수입신고·검사 대상입니다.';
      add('식약처', '식품용 기구·용기·포장 — 수입식품등 수입신고·검사', status, tone, desc);
    }

    if (f.chemical) {
      const status = { import: '필수', agent: '특례 없음', parallel: '특례 없음', personal: '개인 사용 예외 없음' }[ch];
      const tone = { import: 'req', agent: 'warn', parallel: 'warn', personal: 'warn' }[ch];
      let desc = '캔들·디퓨저 내용물(왁스·향료)은 KC가 아니라 기후에너지환경부·한국환경산업기술원의 안전확인대상생활화학제품 안전확인 신고 대상입니다. 심지가 있어 연소하는 향초는 품목 "초"(발광용·방향용), 캔들워머용 심지 없는 왁스·리드 디퓨저·룸스프레이는 품목 "방향제"(분사·비분사·지속방출형)입니다. 인체에 뿌리는 향수·코롱은 화장품법(식약처). 지정 시험·검사기관에서 안전기준 적합 확인(동일 완제품 4개, 50g·50mL 이하 추가) → 확인결과서 발급일부터 30일 이내 Chemp 신고 → 신고증명서·신고번호 표시·유통. 안전기준 적합 확인 유효기간은 3년(종료 90일 전부터 갱신)입니다.';
      if (f.wired) desc += ' 캔들워머·가습기형 전기 디퓨저 등 전기를 쓰는 기기 부분은 전안법 KC 대상 여부를 모델별로 별도 확인합니다.';
      if (ch === 'import' || ch === 'parallel') desc += ' 수입 시 Chemp에서 수입요건확인을 신청해 수입요건확인번호를 통관 전에 확보해야 합니다(세관장확인: 한국환경산업기술원장의 안전기준 적합확인 신고증명서).';
      if (ch === 'agent') desc += ' 구매대행 특례가 없어 수입자가 안전확인 신고 후 수입요건확인번호를 받아야 합니다. 개인 사용 예외 조항도 없습니다.';
      if (ch === 'personal') desc += ' 개인 사용 예외 별도 조항이 없습니다. 시험·연구용 시제품, 연구·실험·개발용, 전시회 출품용, 전량 수출용은 Chemp에서 수입요건 면제확인을 신청할 수 있으나 판매용으로 전환하면 안 됩니다.';
      add('생활화학제품법', '안전확인대상생활화학제품 — 안전기준 적합 확인·Chemp 신고', status, tone, desc);
    }

    if (f.child) {
      const status = { import: '필수', agent: '구매대행 금지', parallel: '원칙 적용(동일 모델 확인)', personal: '1대 면제 조항 없음' }[ch];
      const tone = { import: 'req', agent: 'ban', parallel: 'warn', personal: 'warn' }[ch];
      let desc = '만 13세 이하 어린이가 사용하는 제품은 어린이제품 안전 특별법에 따라 위험도별로 안전인증(4품목: 어린이용 물놀이기구·놀이기구·자동차용 어린이 보호장치·어린이용 비비탄총, 제품검사+공장심사), 안전확인(17품목: 완구, 유아용 섬유제품, 학용품, 유모차, 보행기 등), 공급자적합성확인(14품목+α: 아동용 섬유제품, 가죽제품, 안경테, 장신구, 가구, 킥보드 등)을 적용합니다.';
      if (f.childrenCat || f.under36) desc += ' 의류는 36개월 미만 유아용 섬유제품 → 안전확인, 36개월 이상 만 13세 이하 아동용 섬유제품 → 공급자적합성확인. 완구는 안전확인(기계적·물리적, 가연성, 유해원소 용출 19종, 프탈레이트 등)이며 3세 미만 완구는 작은부품·질식 요건이 더 엄격합니다.';
      if (f.under36) desc += ' "36개월 미만" 조건을 선택했으므로 유아용 섬유제품(안전확인: 제품검사+안전확인 신고, 시료 2벌 이상, 검사 5~9영업일) 또는 완구 안전확인이 우선 적용됩니다.';
      if (f.child && !f.childrenCat && !f.under36) desc += ' 1단계에서 어린이제품 유형을 선택하지 않았으므로 완구·의류·학용품 해당 여부를 품목별로 확인하세요.';
      if (f.wired) desc += ' 전동완구는 IEC 62115 전기적 안전성도 별도로 봅니다.';
      if (f.foodware) desc += ' 단, 음식에 닿는 어린이용 식기·컵·젖병은 어린이제품법에서 제외되어 식약처 기준을 봅니다.';
      if (ch === 'agent') desc += ' 어린이제품 안전 특별법 제30조는 KC 표시 없는 안전관리대상어린이제품의 판매 중개·구매·수입대행을 금지합니다(위반 500만 원 이하 과태료). 구매대행으로 판매할 수 없고, 직접 수입 판매하려면 인증·신고를 먼저 받아야 합니다.';
      if (ch === 'parallel') desc += ' 전안법 같은 병행수입 면제 특례는 없고 원칙적으로 인증·신고 의무가 적용됩니다. 이미 인증·신고된 어린이제품과 같은 모델임을 안전인증기관에서 확인받으면 시험의 전부 또는 일부를 면제받을 수 있습니다.';
      if (ch === 'personal') desc += ' 어린이제품법에는 전파법·전안법 같은 개인 자가사용 1대 면제 조항이 없습니다. 인증 의무는 사업자에게 부과되므로 개인이 자기 아이용으로 해외 쇼핑몰에서 직접 구매하는 것은 사업자 의무 대상은 아니지만, 2026-12-03 시행 개정으로 "직접구매 해외어린이제품" 안전성조사와 위해 확인 시 반송·폐기·개선 요청 근거가 신설되었습니다.';
      add('어린이제품법', '어린이제품 안전 — 안전인증 · 안전확인 · 공급자적합성확인', status, tone, desc);
    }

    if (f.general) {
      const status = { import: '품목별 확인 필요', agent: '생활용품 특례 가능', parallel: '원칙 적용(동일 모델 확인)', personal: '면제 범위 확인' }[ch];
      const tone = { import: 'check', agent: 'warn', parallel: 'warn', personal: 'check' }[ch];
      let desc = '전기용품이 아닌 생활용품(섬유·가죽·잡화 등)은 품목별 안전관리대상 지정 여부에 따라 안전인증·안전확인·공급자적합성확인·안전기준준수 중 해당 유형을 확인합니다. 지정 품목이 아니면 KC 인증 없이 유통할 수 있지만 표시기준은 적용됩니다. 가정용 압력냄비·압력솥은 안전인증대상 생활용품입니다.';
      if (ch === 'agent') desc += ' 전안법 구매대행 특례: 안전확인대상 생활용품은 전부 가능, 안전인증대상 생활용품은 물놀이기구·가정용 압력냄비·압력솥만 가능합니다. 고지 의무를 지켜야 합니다.';
      if (ch === 'parallel') desc += ' 국내 전용사용권자가 인증·신고한 동일 모델이면 동일 모델 확인 시 면제, 병행수입 표시·고지가 필요합니다.';
      if (ch === 'personal') desc += ' 개인 사용 모델별 1개 면제(별도 신청 불요). 판매 목적이면 인증·표시 요건이 적용됩니다.';
      add('전안법', '생활용품 안전 — 안전기준준수 · 공급자적합성확인 · 안전확인 · 안전인증(품목별)', status, tone, desc);
    }

    if (ch === 'agent' && f.child) {
      needs.unshift({
        badge: '어린이제품법',
        title: '구매대행·수입대행·판매중개 금지 (제30조)',
        status: '금지',
        tone: 'ban',
        desc: 'KC 표시 없는 안전관리대상어린이제품은 판매 중개·구매·수입대행이 금지됩니다. 위반 시 500만 원 이하 과태료. 구매대행 특례가 없으므로 직접 수입·인증·신고 후 판매해야 합니다.',
      });
    }

    if (!needs.length) {
      needs.push({
        badge: '안내',
        title: '선택한 조건에서 확인되는 KC·수입요건이 없습니다',
        status: '확인 필요',
        tone: 'check',
        desc: '품목 판정이 필요한 조합입니다. 1단계에서 제품 유형을 다시 확인하거나, 아래 관련 가이드에서 품목별 기준을 확인하세요.',
      });
    }
    return needs;
  }

  function buildVerdict(f, ch) {
    if (ch === 'agent' && f.child) {
      return {
        tone: 'ban', badge: '구매대행 불가',
        title: '어린이제품은 구매대행·수입대행·판매중개가 금지됩니다',
        desc: '어린이제품 안전 특별법 제30조에 따라 KC 표시 없는 안전관리대상어린이제품은 구매대행으로 들여와 판매할 수 없습니다. 직접 수입·인증·신고한 뒤 판매해야 합니다.',
        bullets: [
          '위반 시 500만 원 이하 과태료(어린이제품법 제43조 제3항).',
          '완구·36개월 미만 유아용 섬유제품은 안전확인, 36개월 이상 만 13세 이하 아동용 섬유제품은 공급자적합성확인, 안전인증 4품목은 안전인증(제품검사+공장심사).',
          '다른 카테고리 제품(전기·주방용품 등)은 아래 유통 형태별 유의사항과 개별 특례를 확인하세요.'
        ]
      };
    }
    if (ch === 'agent') {
      return {
        tone: 'warn', badge: '조건부 가능',
        title: '해외 구매대행 — 전안법 별표 13 품목만 특례, 전파법·식약처·생활화학은 별도',
        desc: '전안법상 구매대행은 소비자 요청 → 주문·대금지급 대행 → 해외 판매자가 국내 소비자에게 직접 발송하는 구조여야 합니다. 미리 사입해 국내 창고에서 발송하면 구매대행이 아니라 수입·판매이므로 특례가 적용되지 않습니다.',
        bullets: [
          '전안법: 안전인증대상 전기용품·안전확인대상 전기용품은 시행규칙 별표 13에 열거된 품목만 특례(2026-04-01 개정). 안전확인대상 생활용품은 전부, 안전인증대상 생활용품은 물놀이기구·가정용 압력냄비·압력솥만.',
          '전파법: 구매대행 특례 없음 — 소비자 명의·자가사용 1대 통관만 개인 사용 면제, 대행업자 명의 수입은 적합성평가 필요.',
          '어린이제품: 구매대행·수입대행·판매중개 금지(제30조).',
          '식약처: 수입식품등 인터넷 구매대행업 등록자가 별지 제26호 서식으로 수입신고(표시 일부 생략), 검사는 그대로 적용.',
          '생활화학제품: 특례 없음 — 안전확인 신고·수입요건확인번호 필요.',
          '고지 의무: 구매대행 제품임, 안전관리대상 제품임, KC 표시 사항을 제품별·홈페이지에 알려야 하며 미이행 시 1천만 원 이하 과태료.',
          '특례 밖 전기용품 대행: 3년 이하 징역 또는 3천만 원 이하 벌금(전안법 제49조), 생활용품은 500만 원 이하 과태료.'
        ]
      };
    }
    if (ch === 'parallel') {
      return {
        tone: 'warn', badge: '동일 모델 확인',
        title: '병행수입 — "면제"가 아니라 동일 모델 확인, 전파법은 재평가 원칙',
        desc: '병행수입업자도 법에서 말하는 수입업자이므로 원칙적으로 인증·신고 의무가 적용됩니다. 국내 전용사용권자(정식 수입원)가 인증·신고한 동일 모델이 있을 때만 확인 절차로 시험·심사를 면제받을 수 있습니다.',
        bullets: [
          '전안법: 동일 모델 확인 시 안전인증(제품시험·공장심사)·안전확인시험·공급자적합성확인 면제. 신청서, 사업자등록증, 병행수입·기존 인증 모델 사진, 기존 인증·신고번호가 필요합니다.',
          '전파법: 병행수입자도 재평가가 원칙(RRA KSDB 제5-1호, 2024-12-23). 제조자가 평가·표시한 기자재는 별도 평가 없이 수입·판매 가능하고, 수입자 평가 제품은 원 평가자 동의 시 시험 없이 간략 절차.',
          '어린이제품: 전안법 같은 병행수입 면제 특례 없음 — 동일 모델 확인으로 시험 일부 면제만 가능.',
          '표시: KC 마크·인증번호 + "병행수입된 제품임" + "안전관리대상 제품임" 표시 필수. 미이행 1천만 원 이하 과태료.',
          '국내 전용사용권자가 인증한 동일 모델이 없으면 직접 인증·신고해야 합니다.'
        ]
      };
    }
    if (ch === 'personal') {
      return {
        tone: 'ok', badge: '면제 범위 한정',
        title: '샘플·자가사용 — 판매하지 않는 범위에서만 면제됩니다',
        desc: '면제는 수량이 적어서가 아니라 사용 목적이 한정되어 있어서 인정됩니다. 판매·대여 목적으로 전환하면 인증·신고 요건이 되살아납니다.',
        bullets: [
          '전파법: 개인이 사용할 목적의 기자재 1대 면제(반입일부터 1년 이내 판매 제외, 면제절차 생략). 시험·품질검사용 10대, 연구개발용 1,500대, 시장조사 견본 3대는 면제확인 신청.',
          '전안법: 판매·대여 목적 없이 개인이 해외에서 직접 구매하는 모델별 1개 면제(별도 면제 신청 불요). 시험·연구·전시용은 면제확인서(수수료 수입가의 10%, 최대 50,000원, 처리 5일).',
          '어린이제품법: 개인 자가사용 1대 면제 조항 없음. 사업자 의무 대상은 아니나 2026-12-03부터 직접구매 해외어린이제품 안전성조사·반송·폐기 가능.',
          '식약처: 여행자 휴대품·국제우편·국제특송 자가소비용 수입신고 면제(인터넷 구매대행 제외).',
          '생활화학제품: 개인 사용 예외 없음 — 시험·연구용 시제품·전시회 출품·전량 수출은 Chemp 수입요건 면제확인.',
          '같은 모델 2개 이상 주문·같은 운송장 묶음은 자가사용 범위 초과로 통관 보류될 수 있습니다.'
        ]
      };
    }
    return {
      tone: 'info', badge: '인증·신고 필요',
      title: '정식 수입·국내 판매 — 인증·신고 의무가 수입자·판매자에게 직접 적용됩니다',
      desc: '필요한 인증·신고를 통관 전에 확보하고, 인증서는 신청자(수입자) 명의로 발급받습니다. 세관장확인은 대외무역법상 수출입승인 면제 물품에도 생략되지 않습니다.',
      bullets: [
        '미인증 판매: 전파법·전안법·어린이제품법 위반 시 3년 이하 징역 또는 3천만 원 이하 벌금 기준(법별 조항 확인).',
        '해외 인증(CE·FCC·CB)은 KC를 대체하지 않으며, 시험·심사 일부 활용만 가능합니다.',
        '통관 전 인증·면제확인서·수입요건확인번호를 확보하지 못하면 세관 통관이 보류될 수 있습니다.'
      ]
    };
  }

  function buildCosts(f) {
    const rows = [];
    if (f.radio) {
      rows.push({
        label: '전파 적합성평가(무선)', sub: '적합인증 또는 SAR 미적용 시 적합등록',
        legal: '적합인증 165,000원 · 적합등록 55,000원',
        min: 298000, max: 600000, agency: '29.8만~60만원',
        period: '심사 5일 + 시험 약 3~6주(추정)', extra: '무선 시험비 60~120만원대 별도'
      });
    } else if (f.emc) {
      rows.push({
        label: '전파 적합성평가(EMC)', sub: '적합등록 또는 자기적합확인',
        legal: '적합등록 55,000원 · 자기적합확인 수수료 없음',
        min: 298000, max: 300000, agency: '29.8만~30만원',
        period: '심사 5일 + 시험 약 3~5주(추정)', extra: 'EMC 시험비 40~120만원 별도'
      });
    }
    if (f.wired) {
      rows.push({
        label: '전기용품 KC 안전', sub: '안전인증·안전확인·공급자적합성확인',
        legal: '안전인증 50,000 + 공장심사 200,000 · 안전확인 50,000 · 공급자적합성 10,000',
        min: 598000, max: 700000, agency: '59.8만~70만원',
        period: '안전인증 약 6~12주(추정) · 안전확인 약 3~6주(추정)', extra: '제품시험비·해외 공장 출장비 별도'
      });
    }
    if (f.battery) {
      rows.push({
        label: '배터리 KC 62133-2', sub: '안전확인(셀·팩)',
        legal: '안전확인 증명서 50,000원',
        min: null, max: null, agency: '미공개 — 견적 문의',
        period: '통상 9~12주(최소 3개월)', extra: '셀·팩 시험비 별도 · 셀 45·팩 24 샘플'
      });
    }
    if (f.foodware) {
      rows.push({
        label: '식약처 식품용 기구·용기·포장', sub: '수입신고·검사',
        legal: '기관 수수료(고정 없음)',
        min: null, max: null, agency: '검사기관 견적',
        period: '정밀검사 처리 10일 + 검사기관 일정', extra: '재수입 서류검사 2일(5년·동일사 조건)'
      });
    }
    if (f.chemical) {
      rows.push({
        label: '생활화학제품 안전확인', sub: '적합 확인·Chemp 신고',
        legal: '신고 수수료 없음 · KTR 시험비 19.5만~58.5만',
        min: null, max: null, agency: '시험기관 견적',
        period: '시험 9~11일 + 확인 10일 + 신고 25일', extra: '방향제 27~58.5만 · 초 6~28.5만 + 공통 항목'
      });
    }
    if (f.child) {
      rows.push({
        label: '어린이제품 안전', sub: '안전확인·공급자적합성확인·안전인증',
        legal: '안전확인 50,000 · 안전인증 55,000+공장심사 200,000 · 공급자적합성 신고 수수료 없음',
        min: 150000, max: 200000, agency: '15만~20만원',
        period: '검사 5~10영업일 + 신고 → 최소 2~3주', extra: '제품시험비 별도(완구 예시 약 50만원대)'
      });
    }
    if (f.general) {
      rows.push({
        label: '생활용품 안전', sub: '품목별 지정 시',
        legal: '공급자적합성 10,000 · 안전확인 50,000 · 안전인증 50,000+공장심사 200,000',
        min: 200000, max: 250000, agency: '20만~25만원',
        period: '시험 항목·기관 일정에 따라', extra: '미지정 품목은 KC 인증 없음·표시기준 적용'
      });
    }
    return rows;
  }

  function wonShort(n) {
    const v = n / 10000;
    const s = Number.isInteger(v) ? v.toLocaleString('ko-KR') : v.toFixed(1).replace(/\.0$/, '');
    return s + '만';
  }

  function buildTotal(f, ch, costs) {
    const numRows = costs.filter((r) => r.min != null);
    const min = numRows.reduce((s, r) => s + r.min, 0);
    const max = numRows.reduce((s, r) => s + r.max, 0);
    const hasNum = numRows.length > 0;
    const value = hasNum ? `${wonShort(min)} ~ ${wonShort(max)}원` : '시험기관 견적';

    if (ch === 'personal') {
      return { label: '자가사용·샘플 면제 범위', value: '0원 (판매 시 인증비 별도)', sub: '판매·대여로 전환하면 아래 인증·신고 비용이 발생합니다. 면제는 자가사용 1대·모델별 1개·시험용 수량 안에서만 유효합니다.' };
    }
    if (ch === 'agent' && f.child) {
      return { label: '구매대행 불가', value: '직접 인증 필요', sub: '어린이제품은 구매대행이 금지되어 직접 수입·인증 비용이 발생합니다. 아래는 공개 대행비 기준 참고 범위입니다.', value2: value };
    }
    if (ch === 'agent') {
      return { label: '구매대행 특례 / 직접 인증 비교', value: hasNum ? `${value} (직접 인증 시)` : value, sub: '별표 13 특례 품목이면 인증비 0원(고지 의무), 특례 밖·전파법 대상이면 공개 대행비 기준 아래 비용이 발생합니다. 시험비는 별도입니다.' };
    }
    if (ch === 'parallel') {
      return { label: '공개 대행비 기준 직접 인증 시 (VAT 별도)', value, sub: '동일 모델 확인 시 시험·심사가 면제될 수 있으며 확인 비용은 별도입니다. 시험비·공장심사비는 별도입니다.' };
    }
    return { label: '공개 대행비 기준 예상 (VAT 별도)', value, sub: '시험비·인증기관 수수료·공장심사비·식약처 검사비는 별도입니다. 공개 업체 3곳(LooKC·도깨비·해봄) 단가 기준.' };
  }

  function buildChecklist(f, ch) {
    const items = [];
    const push = (t) => items.push(t);
    push('HSK 10자리(관세청 품목번호)와 유니패스 세번별 요건을 조회해 대상 법령·구비요건을 확인했습니다.');
    push('제품 사양서(전압·전류 AC/DC, 무선 모듈·모델명, 배터리 종류·Wh·셀 구성, 사용 연령)를 공급사에서 문서로 받았습니다.');
    if (f.radio) push('회로도·부품목록(무선 모듈 모델명 표기), 안테나·RF 사양서, 국문 사용자설명서, 외관도·라벨 도안을 준비했습니다.');
    if (f.electric || f.wired) push('회로도·부품목록과 양산품과 동일한 시료, 국문 사용자설명서, KC 마크·표시사항(모델명·정격·제조자) 도안을 준비했습니다.');
    if (f.wired) push('안전인증 대상이면 공장심사 준비(제조·검사설비, 원자재·공정검사)와 해외 공장 출장 일정을 확인했습니다.');
    if (f.battery) push('셀·팩 사양서, 보호회로(PCM) 회로도·부품목록, UN38.3 시험요약서, IEC 62133-2 CB 또는 KC 62133-2 성적서(보유 시), 셀 약 45개·팩 약 24개 샘플(제조일 6개월 이내)을 준비했습니다.');
    if (f.foodware) push('접촉 부품별 재질명·바탕색상·코팅·인쇄·접착층 정보와 부품별 해외제조업소를 확인하고, 한글표시 라벨(‘식품용’, 재질명, 영업소 명칭·소재지, 용도별 표시)과 천연색 사진을 준비했습니다.');
    if (f.foodware) push('수입식품등 수입·판매업 영업등록(위생교육 4시간)과 해외제조업소 등록(유효기간 2년)을 확인했습니다.');
    if (f.chemical) push('품목 판정(초·방향제·화장품)을 확정하고, 전성분 배합비·원료사 MSDS, 용기 재질·형태, 시료 동일 완제품 4개(50g·50mL 이하 추가), 표시 라벨(신고번호·안전기준확인 마크·주의문구)을 준비했습니다.');
    if (f.chemical) push('Chemp 수입요건확인 신청과 확인결과서 발급일부터 30일 이내 안전확인 신고 일정을 잡았습니다.');
    if (f.child) push('사용 연령·등급(안전인증·안전확인·공급자적합성확인)을 판정하고, 완구는 시료 2개 이상, 유아용 섬유는 완제품 2벌 이상, 아동용 섬유는 원단·부자재 시험성적서와 공급자적합성확인서를 준비했습니다.');
    if (f.general) push('품목별 안전관리대상 지정 여부와 적용 유형(안전인증·안전확인·공급자적합성확인·안전기준준수)을 확인하고, 원단·재질 시험성적서와 표시사항을 준비했습니다.');
    if (ch === 'import') push('수입자 명의(해외 제조사 명의 여부)와 전파법상 국내대리인 지정 필요 여부를 확인했습니다.');
    if (ch === 'agent') push('구매대행 구조(소비자 요청 → 해외 판매자 → 소비자 직접 발송)를 확인하고, 전안법 시행규칙 별표 13 최신본(2026-04-01 개정)을 제품 사양·용도로 대조했습니다.');
    if (ch === 'agent') push('제품별 고지 문구(구매대행 제품임 / 안전관리대상 제품임 / KC 표시 사항)를 홈페이지에 게시할 준비를 했습니다.');
    if (ch === 'parallel') push('국내 전용사용권자의 기존 인증·신고 모델번호와 동일 모델 사진(전면·후면·플러그·전원부)을 준비하고, 병행수입 표시·고지를 확인했습니다.');
    if (ch === 'parallel') push('전파법 평가 명의(제조자 평가인지 수입자 평가인지)와 원 평가자 동의서(간략 절차용) 확보 여부를 확인했습니다.');
    if (ch === 'personal') push('자가사용 수량(전파법 1대·전안법 모델별 1개)을 지키고, 반입일부터 1년 이내 판매하지 않을 것을 확인했습니다.');
    if (ch === 'personal') push('시험·전시·연구용이면 면제확인서(전파 시험용 10대·전안법 면제확인서 수수료 수입가의 10%·최대 50,000원)를 준비했습니다.');
    push('통관 전 인증·신고·면제확인서·수입요건확인번호를 확보하는 일정을 잡았습니다.');
    return items;
  }

  function buildGuides(f, ch) {
    const keys = [];
    if (f.foodware) keys.push('foodware');
    if (f.chemical) keys.push('candle');
    if (f.battery) keys.push('battery');
    if (f.child) keys.push('children');
    if (ch === 'agent' || ch === 'parallel') keys.push('parallel');
    if (ch === 'personal' || ch === 'agent' || ch === 'parallel') keys.push('exemption');
    if (f.radio || f.electric || f.wired) keys.push('china');
    if (f.general) keys.push('china');
    if (f.radio || f.wired || f.electric) keys.push('fail');
    keys.push('cost');
    const core = Array.from(new Set(keys.filter((k) => k !== 'cost'))).slice(0, 3);
    core.push('cost');
    return core.map((k) => GUIDES[k]);
  }

  function quoteHref(f, ch) {
    let product = 'unsure';
    if (f.radio) product = 'wireless';
    else if (f.child && (f.wired || f.electric)) product = 'mixed';
    else if (f.child) product = 'child';
    else if (f.battery) product = 'battery';
    else if (f.wired || f.electric) product = f.emc ? 'radio' : 'electrical';
    else if (f.foodware || f.chemical) product = 'other';
    else if (f.general) product = 'household';
    const sourcing = { import: 'import', agent: 'agent', parallel: 'parallel', personal: 'unknown' }[ch] || 'unknown';
    return 'quote.html?product=' + encodeURIComponent(product) + '&sourcing=' + encodeURIComponent(sourcing) + '#visitor';
  }

  function buildLinks(f, ch) {
    const out = [];
    const seen = new Set();
    const add = (label, href) => {
      if (seen.has(href)) return;
      seen.add(href);
      out.push({ label, href });
    };
    add('이 조건으로 무료 견적·업체 매칭 요청', quoteHref(f, ch));
    if (f.child) {
      add('어린이·생활용품 공식 안전인증기관 6곳', 'index.html?domain=child-household&type=official#directory');
      add('어린이·생활용품 대행업체 18곳', 'index.html?type=agency&domain=child-household#directory');
    }
    if (f.battery) {
      add('배터리 공식 안전인증기관 4곳', 'index.html?domain=battery&type=official#directory');
      add('배터리 취급 기관·대행사 11곳', 'index.html?domain=battery#directory');
    }
    if (f.radio) {
      add('전파·무선 지정 시험기관 36곳', 'index.html?type=lab&domain=radio,wireless#directory');
      add('전파·무선 대행업체 16곳', 'index.html?type=agency&domain=radio,wireless#directory');
    } else if (f.emc) {
      add('전파·EMC 지정 시험기관 보기', 'index.html?type=lab&domain=radio#directory');
      add('전파·무선 대행업체 16곳', 'index.html?type=agency&domain=radio,wireless#directory');
    }
    if (f.wired || f.electric) {
      add('전기안전 기관·대행사 24곳', 'index.html?domain=electrical#directory');
    }
    if (f.foodware || f.chemical) {
      add('공식 안전인증기관 7곳', 'index.html?type=official#directory');
    }
    if (ch === 'import' || ch === 'parallel' || ch === 'personal') {
      add('대행비 공개 대행업체 3곳', 'index.html?type=agency&flag=feePublic#directory');
    }
    if (ch === 'import') {
      add('해외·중국 공장 소통 대행업체 10곳', 'index.html?type=agency&flag=overseasSupport#directory');
    }
    add('민간 대행업체 19곳 전체', 'index.html?type=agency#directory');
    return out;
  }

  // ================================================================ result
  function resultHTML(res) {
    const pills = [];
    res.catLabels.forEach((t) => pills.push(`<span class="summary-pill">${esc(t)}</span>`));
    pills.push(`<span class="summary-pill tone-teal">${esc(CH_LABEL[res.ch])}</span>`);
    res.condLabels.forEach((t) => pills.push(`<span class="summary-pill tone-teal">${esc(t)}</span>`));

    const needsHTML = res.needs.map((n) => `
      <div class="need-item">
        <span class="need-badge">${esc(n.badge)}</span>
        <div class="need-body">
          <div class="chk-need-top"><strong>${esc(n.title)}</strong><span class="chk-status chk-status-${n.tone}">${esc(n.status)}</span></div>
          <p>${esc(n.desc)}</p>
        </div>
      </div>`).join('');

    const verdictBullets = res.verdict.bullets.map((b) => `<li>${esc(b)}</li>`).join('');
    const costRows = res.costs.map((r) => `
      <tr>
        <td>${esc(r.label)}<small>${esc(r.sub)}</small></td>
        <td>${esc(r.legal)}</td>
        <td>${esc(r.agency)}</td>
        <td>${esc(r.period)}<small>${esc(r.extra)}</small></td>
      </tr>`).join('');

    const checklistHTML = res.checklist.map((t, i) => `
      <label class="chk-check">
        <input type="checkbox" data-idx="${i}" ${state.checked.has(i) ? 'checked' : ''}>
        <span class="chk-check-box" aria-hidden="true"></span>
        <span class="chk-check-text">${esc(t)}</span>
      </label>`).join('');

    const relHTML = res.guides.map((g) => `
      <a class="rel-card" href="${esc(g.href)}">
        <span class="rel-tag">${esc(g.tag)}</span>
        <strong>${esc(g.title)}</strong>
        <span class="rel-desc">${esc(g.desc)}</span>
        <span class="rel-go">가이드 읽기 →</span>
      </a>`).join('');

    const linksHTML = res.links.map((l, i) =>
      `<a class="btn ${i === 0 ? 'btn-primary' : 'chk-btn-light'} btn-sm" href="${esc(l.href)}">${esc(l.label)} →</a>`).join('');

    const tb = res.totalBox;
    const totalValue = tb.value2 ? `${tb.value} · ${tb.value2}` : tb.value;

    return `
      <div class="chk-step chk-result" data-step="4">
        <div class="chk-result-top">
          <div>
            <p class="eyebrow">Result</p>
            <h2 id="resultTitle">진단 결과 — ${esc(res.heading)}</h2>
            <p class="chk-result-lead">${esc(res.lead)}</p>
          </div>
          <div class="chk-result-actions">
            <button type="button" class="btn btn-primary btn-sm" data-action="copy" id="copyResult">결과 요약 복사하기</button>
            <button type="button" class="btn chk-btn-light btn-sm" data-action="restart" id="restartBtn">다시 진단</button>
            <span class="chk-copy-status" id="copyStatus" role="status" aria-live="polite"></span>
          </div>
        </div>

        <div class="summary-line">${pills.join('')}</div>

        <div class="chk-verdict chk-verdict-${res.verdict.tone}" role="status">
          <span class="chk-verdict-badge">${esc(res.verdict.badge)}</span>
          <strong>${esc(res.verdict.title)}</strong>
          <p>${esc(res.verdict.desc)}</p>
          <ul class="bullet-list${res.verdict.tone === 'ban' || res.verdict.tone === 'warn' ? ' warn' : ''}">${verdictBullets}</ul>
        </div>

        <section class="res-card" aria-labelledby="needTitle">
          <div class="res-card-head">
            <h3 id="needTitle">적용 법령과 필요 인증·신고</h3>
            <span class="res-hint">${res.needs.length}건 · 확인일 2026-12-24</span>
          </div>
          <div class="need-list">${needsHTML}</div>
        </section>

        <section class="res-card" aria-labelledby="costTitle">
          <div class="res-card-head">
            <h3 id="costTitle">예상 비용 범위와 소요 기간</h3>
            <span class="res-hint">VAT 별도 · 공개 자료 기준</span>
          </div>
          <div class="cost-wrap">
            <div class="cost-total">
              <span class="label">${esc(tb.label)}</span>
              <span class="value">${esc(totalValue)}</span>
              <span class="sub">${esc(tb.sub)}</span>
            </div>
            <div class="table-wrap chk-table-wrap">
              <table class="cmp compact chk-cost-table">
                <thead><tr><th>구분</th><th>법정 수수료</th><th>공개 대행비</th><th>예상 기간</th></tr></thead>
                <tbody>${costRows}</tbody>
              </table>
            </div>
          </div>
          <p class="chk-scroll-hint">← 표는 좌우로 스크롤할 수 있습니다.</p>
          <ul class="bullet-list" style="margin-top:13px">
            <li><strong>공개 대행비 3곳</strong> — LooKC · 일 잘하는 도깨비 인증연구소 · 해봄관세사무소(관세사 서류 대행 중심 3만 원~, 시세 합산 제외). 모두 VAT 별도, 시험비 별도입니다.</li>
            <li><strong>법정 수수료 근거</strong> — 전파법 시행령 별표 14의3, 전기용품 및 생활용품 안전관리법 시행령 별표 2, 어린이제품법 시행규칙 별표 14 기준입니다.</li>
            <li><strong>기간 안내</strong> — 공개 처리기간·시험기관 안내·KTR/FITI 공개 기준에 따른 통상 추정이며, 재시험·성수기 대기열·해외 공장 출장에 따라 달라집니다. “추정” 표시가 없는 기간은 공개 안내에 직접 명시된 값입니다.</li>
          </ul>
        </section>

        <section class="res-card" aria-labelledby="checkTitle">
          <div class="res-card-head">
            <h3 id="checkTitle">발주 전 준비 서류 체크리스트</h3>
            <span class="res-hint" id="chkCount">0/${res.checklist.length} 선택</span>
          </div>
          <div class="chk-checklist" id="chkChecklist">${checklistHTML}</div>
          <p class="chk-check-note">체크 상태는 이 화면에서만 유지됩니다. ‘결과 요약 복사하기’에는 체크 여부가 함께 포함됩니다.</p>
        </section>

        <section class="related" aria-labelledby="relTitle">
          <p class="related-title" id="relTitle">관련 실전 가이드</p>
          <div class="related-grid">${relHTML}</div>
        </section>

        <section class="res-card chk-links" aria-labelledby="linkTitle">
          <div class="res-card-head">
            <h3 id="linkTitle">조건에 맞는 기관·대행업체 찾기</h3>
            <span class="res-hint">디렉토리 필터 자동 적용</span>
          </div>
          <div class="chk-link-btns">${linksHTML}</div>
          <p class="chk-link-note">첫 버튼은 이 진단 조건을 그대로 담아 무료 견적·업체 매칭 페이지(quote.html)로 이동합니다. 나머지 링크는 KC인증 디렉토리(71곳 공식 출처 확인, 민간 대행업체 19곳 상세 2026-12-24)의 필터가 자동으로 적용된 결과로 이동합니다.</p>
        </section>

        <div class="chk-disclaimer" role="note">
          <strong>면책 고지</strong> — 법적 유권해석이 아닌 실무 참고용이며, 최종 판단은 관세사·시험기관·관할 부처 확인 필요.
        </div>
      </div>`;
  }

  function updateCheckCount() {
    const res = state.result;
    const el = $('#chkCount');
    if (res && el) el.textContent = `${state.checked.size}/${res.checklist.length} 선택`;
  }

  // ================================================================ copy
  function buildCopyText(res, checked) {
    const lines = [];
    lines.push('[KC·수입요건 30초 자가진단 결과]');
    lines.push('제품 유형: ' + res.catLabels.join(', '));
    lines.push('유통 형태: ' + CH_LABEL[res.ch]);
    lines.push('특수 조건: ' + res.condLabels.join(', '));
    lines.push('');
    lines.push('▶ 판정: ' + res.verdict.title);
    lines.push(res.verdict.desc);
    res.verdict.bullets.forEach((b) => lines.push('- ' + b));
    lines.push('');
    lines.push('▶ 적용 법령과 필요 인증·신고');
    res.needs.forEach((n) => {
      lines.push(`- [${n.badge}] ${n.title} (${n.status})`);
      lines.push('  ' + n.desc);
    });
    lines.push('');
    lines.push('▶ 예상 비용·기간');
    const tb = res.totalBox;
    lines.push(`${tb.label}: ${tb.value2 ? tb.value + ' · ' + tb.value2 : tb.value}`);
    lines.push(tb.sub);
    res.costs.forEach((r) => {
      lines.push(`- ${r.label}: 법정 ${r.legal} / 공개 대행비 ${r.agency} / 기간 ${r.period} (${r.extra})`);
    });
    lines.push('');
    lines.push('▶ 발주 전 준비 서류 체크리스트');
    res.checklist.forEach((t, i) => lines.push(`[${checked.has(i) ? 'v' : ' '}] ${t}`));
    lines.push('');
    lines.push('▶ 관련 실전 가이드');
    res.guides.forEach((g) => lines.push(`- ${g.title} — ${PROD}${g.href}`));
    lines.push('');
    const q = res.links.find((l) => l.href.startsWith('quote.html'));
    if (q) lines.push('▶ 이 조건으로 무료 견적·업체 매칭 요청: ' + PROD + q.href);
    lines.push('');
    lines.push('※ 법적 유권해석이 아닌 실무 참고용이며, 최종 판단은 관세사·시험기관·관할 부처 확인 필요.');
    lines.push('확인일 2026-12-24 · ' + PROD + 'checker.html');
    return lines.join('\n');
  }

  async function copyResult() {
    const res = state.result;
    if (!res) return;
    const text = buildCopyText(res, state.checked);
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (_) { ok = false; }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (_) { ok = false; }
    }
    const status = $('#copyStatus');
    const btn = $('#copyResult');
    if (status) status.textContent = ok ? '결과 요약을 복사했습니다 ✓ (' + res.checklist.length + '개 체크리스트 포함)' : '복사에 실패했습니다. 결과 화면을 직접 선택해 복사해 주세요.';
    if (btn) {
      const prev = btn.textContent;
      btn.textContent = ok ? '복사됨 ✓' : '복사 실패';
      window.setTimeout(() => { btn.textContent = prev; }, 2200);
    }
  }
})();
