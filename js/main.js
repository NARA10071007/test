import { recordStamp, setSimulatedDate, resetAllData } from './storage.js';
import { getSpotFromURL, cleanURLParam } from './nfc.js';
import { renderStampGrid, showGetAnimationModal } from './ui.js';

let spotsData = {};

// ロード画面を消す関数
function hideLoadingScreen() {
  const loader = document.getElementById('loading-screen');
  if (loader) {
    loader.classList.add('fade-out');
  }
}

async function init() {
  try {
    // 1. JSONデータを読み込む
    let response = await fetch('./data/stamps.json');
    if (!response.ok) {
      response = await fetch('./stamps.json');
    }
    spotsData = await response.json();

    // 2. NFCタッチチェック
    const touchedSpotId = getSpotFromURL();
    if (touchedSpotId && spotsData[touchedSpotId]) {
      const result = recordStamp(touchedSpotId);
      cleanURLParam();
      showGetAnimationModal(spotsData[touchedSpotId], result);
    }

    // 3. 画面を描画
    refresh();

    // 4. PCテスト用パネルのイベント設定
    setupDebugPanel();
  } catch (error) {
    console.error('起動エラー:', error);
  } finally {
    // 成功してもエラーが起きても、必ずロード画面を消す安全装置
    setTimeout(hideLoadingScreen, 300);
  }
}

function refresh() {
  renderStampGrid(spotsData, refresh);
}

function setupDebugPanel() {
  document.getElementById('btn-day1').addEventListener('click', () => {
    setSimulatedDate('2026-10-24');
    refresh();
  });

  document.getElementById('btn-day2').addEventListener('click', () => {
    setSimulatedDate('2026-10-25');
    refresh();
  });

  document.getElementById('btn-reset').addEventListener('click', () => {
    resetAllData();
    refresh();
  });

  document.querySelectorAll('.nfc-sim-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const spotId = btn.dataset.spot;
      if (!spotsData[spotId]) return;
      const result = recordStamp(spotId);
      refresh();
      showGetAnimationModal(spotsData[spotId], result);
    });
  });
}

init();
