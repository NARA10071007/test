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

// カードをタップしたときの詳細＆コレクション閲覧モーダル
function openSpotModal(spot, onUpdate) {
  const savedData = loadStampData();
  const record = savedData[spot.id];
  const isCollected = record && record.count > 0;
  const today = getCurrentDate();
  const alreadyToday = isCollected && record.history.some(h => h.date === today);

  // 初期表示するスタンプデザイン（獲得済みなら最新の取得日）
  const initialDate = isCollected ? record.history[record.history.length - 1].date : today;
  const initialDesign = getDesignForDate(spot, initialDate);

  // 獲得済みの場合の大きなスタンププレビュー表示
  const stampPreviewHTML = isCollected
    ? `
      <div id="preview-stamp" class="stamp-circle collected" style="--ink-color: ${initialDesign.color}; width: 150px; height: 150px; margin: 12px auto;">
        <span class="stamp-icon" style="font-size: 3.2rem;">${spot.icon}</span>
        <span id="preview-label" class="stamp-label" style="font-size: 0.75rem;">${initialDesign.label}</span>
      </div>
      <p id="preview-date" style="font-size: 0.8rem; color: #555; margin-bottom: 8px;">表示中のスタンプ: ${initialDate}</p>
    `
    : `<p style="font-size: 0.85rem; background: #eef4ff; padding: 8px; border-radius: 6px; margin: 10px 0;">💡 ${spot.hint}</p>`;

  // 取得履歴（タップするとその日のスタンプデザインに切り替わるボタン付き）
  const historyHTML = isCollected
    ? `
      <div class="history-box">
        <p style="font-size: 0.8rem; font-weight: bold; margin-bottom: 6px;">📜 取得履歴（タップで絵柄を切替・計${record.count}回）</p>
        <div class="history-buttons">
          ${record.history.map((h, i) => `
            <button class="history-tab-btn ${i === record.history.length - 1 ? 'active' : ''}" data-date="${h.date}">
              ${i + 1}回目 (${h.date})
            </button>
          `).join('')}
        </div>
      </div>
    `
    : '';

  modalBody.innerHTML = `
    <h3>${spot.name}</h3>
    <p style="font-size: 0.8rem; color: #666; margin-top: 2px;">場所: ${spot.place}</p>
    ${stampPreviewHTML}
    ${historyHTML}
    ${
      alreadyToday
        ? `<p style="color: #2e7d32; font-size: 0.85rem; font-weight: bold; margin-top: 12px;">✅ 本日のスタンプは獲得済みです</p>`
        : `
          <div id="input-area" style="margin-top: 14px; border-top: 1px solid #eee; padding-top: 12px;">
            <p style="font-size: 0.8rem;">${isCollected ? '別の日のスタンプを追加（4桁番号）：' : 'NFCが使えない場合は4桁の番号を入力：'}</p>
            <input type="tel" maxlength="4" id="pass-input" class="passcode-input" placeholder="0000">
            <br>
            <button id="pass-submit" class="primary-btn">スタンプを押す</button>
          </div>
        `
    }
  `;

  modal.classList.remove('hidden');

  // 履歴ボタンをタップしたときにスタンプの色・ラベルを切り替える処理
  document.querySelectorAll('.history-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.history-tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const targetDate = btn.dataset.date;
      const targetDesign = getDesignForDate(spot, targetDate);

      const previewStamp = document.getElementById('preview-stamp');
      const previewLabel = document.getElementById('preview-label');
      const previewDate = document.getElementById('preview-date');

      if (previewStamp) {
        previewStamp.style.setProperty('--ink-color', targetDesign.color);
        previewLabel.textContent = targetDesign.label;
        previewDate.textContent = `表示中のスタンプ: ${targetDate}`;
      }
    });
  });

  // パスコード送信処理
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
        void input.offsetWidth;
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
