import { getCurrentDate, loadStampData, recordStamp } from './storage.js';

const modal = document.getElementById('modal');
const modalBody = document.getElementById('modal-body');

// その日のスタンプデザイン（色とラベル）を取得
function getDesignForDate(spot, dateStr) {
  return spot.dailyDesign[dateStr] || spot.defaultDesign;
}

// スタンプ帳のグリッド全体を描画
export function renderStampGrid(spotsData, onUpdate) {
  const grid = document.getElementById('stamp-grid');
  const savedData = loadStampData();
  const today = getCurrentDate();

  document.getElementById('current-date-display').textContent = today;
  grid.innerHTML = '';

  const spotList = Object.values(spotsData);
  let collectedTypes = 0;
  let totalCount = 0;

  spotList.forEach(spot => {
    const record = savedData[spot.id];
    const isCollected = record && record.count > 0;

    if (isCollected) {
      collectedTypes++;
      totalCount += record.count;
    }

    // 最後に取得した日のデザインを表示（未取得なら今日のデザイン）
    const latestDate = isCollected ? record.history[record.history.length - 1].date : today;
    const design = getDesignForDate(spot, latestDate);

    const card = document.createElement('div');
    card.className = 'stamp-card';
    card.innerHTML = `
      ${isCollected ? `<span class="count-badge">${record.count}回</span>` : ''}
      <div class="stamp-circle ${isCollected ? 'collected' : ''}" style="--ink-color: ${design.color}">
        <span class="stamp-icon">${isCollected ? spot.icon : '？'}</span>
        <span class="stamp-label">${isCollected ? design.label : '未取得'}</span>
      </div>
      <div class="spot-name">${spot.name}</div>
      <div class="spot-place">${spot.place}</div>
    `;

    card.addEventListener('click', () => openSpotModal(spot, onUpdate));
    grid.appendChild(card);
  });

  document.getElementById('type-count').textContent = collectedTypes;
  document.getElementById('total-spots').textContent = spotList.length;
  document.getElementById('total-count').textContent = totalCount;
}

// スタンプ獲得時の派手な演出モーダル
export function showGetAnimationModal(spot, result) {
  const design = getDesignForDate(spot, result.date);

  if (result.success) {
    // 紙吹雪＆バイブレーション
    if (window.confetti) confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
    if (navigator.vibrate) navigator.vibrate(200);

    modalBody.innerHTML = `
      <h2 style="color: ${design.color}; margin-bottom: 12px;">🎉 スタンプ獲得！</h2>
      <div class="stamp-circle collected animate-stamp" style="--ink-color: ${design.color}; width: 140px; height: 140px;">
        <span class="stamp-icon" style="font-size: 3rem;">${spot.icon}</span>
        <span class="stamp-label">${design.label}</span>
      </div>
      <h3>${spot.name}</h3>
      <p style="margin-top: 8px; font-weight: bold;">通算 ${result.record.count} 回目の訪問！</p>
      <p style="font-size: 0.8rem; color: #666; margin-top: 4px;">取得日: ${result.date}</p>
    `;
  } else {
    modalBody.innerHTML = `
      <h2>⚠️ 本日は取得済みです</h2>
      <p style="margin: 12px 0;"><strong>${spot.name}</strong> のスタンプは今日すでに獲得しています。</p>
      <p style="font-size: 0.85rem; color: #666;">日付が変わるとまた押せるようになります！</p>
    `;
  }

  modal.classList.remove('hidden');
}

// カードをタップしたときの詳細＆パスコード入力モーダル
function openSpotModal(spot, onUpdate) {
  const savedData = loadStampData();
  const record = savedData[spot.id];
  const today = getCurrentDate();
  const alreadyToday = record && record.history.some(h => h.date === today);

  const historyHTML = record
    ? `<ul class="history-list"><strong>📜 取得履歴（計${record.count}回）</strong>${record.history.map((h, i) => `<li>・${i + 1}回目: ${h.date}</li>`).join('')}</ul>`
    : '';

  modalBody.innerHTML = `
    <h3>${spot.icon} ${spot.name}</h3>
    <p style="font-size: 0.85rem; color: #666; margin: 6px 0;">場所: ${spot.place}</p>
    <p style="font-size: 0.85rem; background: #eef4ff; padding: 8px; border-radius: 6px; margin: 10px 0;">💡 ${spot.hint}</p>
    ${
      alreadyToday
        ? `<p style="color: #2e7d32; font-weight: bold; margin: 12px 0;">✅ 本日のスタンプは獲得済みです</p>`
        : `
          <div id="input-area">
            <p style="font-size: 0.8rem;">NFCが使えない場合は4桁の番号を入力：</p>
            <input type="tel" maxlength="4" id="pass-input" class="passcode-input" placeholder="0000">
            <br>
            <button id="pass-submit" class="primary-btn">スタンプを押す</button>
          </div>
        `
    }
    ${historyHTML}
  `;

  modal.classList.remove('hidden');

  const submitBtn = document.getElementById('pass-submit');
  if (submitBtn) {
    submitBtn.addEventListener('click', () => {
      const input = document.getElementById('pass-input');
      if (input.value === spot.passcode) {
        const res = recordStamp(spot.id);
        onUpdate();
        showGetAnimationModal(spot, res);
      } else {
        input.classList.remove('animate-shake');
        void input.offsetWidth; // アニメーション再発動用
        input.classList.add('animate-shake');
        input.value = '';
      }
    });
  }
}

// モーダルを閉じる設定
document.getElementById('modal-close').addEventListener('click', () => {
  modal.classList.add('hidden');
});
modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.classList.add('hidden');
});
