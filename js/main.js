import { recordStamp, setSimulatedDate, resetAllData } from './storage.js';
import { getSpotFromURL, cleanURLParam } from './nfc.js';
import { renderStampGrid, showGetAnimationModal } from './ui.js';

let spotsData = {};

async function init() {
  // 1. JSONデータを読み込む
  const response = await fetch('data/stamps.json');
  spotsData = await response.json();

  // 2. NFCタッチ（URLに ?spot=〇〇 があるか）をチェック
  const touchedSpotId = getSpotFromURL();
  if (touchedSpotId && spotsData[touchedSpotId]) {
    const result = recordStamp(touchedSpotId);
    cleanURLParam(); // URLを綺麗に戻す
    showGetAnimationModal(spotsData[touchedSpotId], result);
  }

  // 3. 画面を描画
  refresh();

  // 4. PCテスト用パネルのイベント設定
  setupDebugPanel();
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
      const result = recordStamp(spotId);
      refresh();
      showGetAnimationModal(spotsData[spotId], result);
    });
  });
}

init();
