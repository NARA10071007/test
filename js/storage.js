const STORAGE_KEY = 'ekitag_festival_data';
let simulatedDate = null; // テスト用の仮想日付

// 現在の日付文字列（YYYY-MM-DD）を取得
export function getCurrentDate() {
  if (simulatedDate) return simulatedDate;
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// テスト用に日付を切り替える関数
export function setSimulatedDate(dateStr) {
  simulatedDate = dateStr;
}

// 保存データをすべて取得
export function loadStampData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : {};
}

// スタンプ獲得処理（1日1回チェック付き）
export function recordStamp(spotId) {
  const data = loadStampData();
  const today = getCurrentDate();

  if (!data[spotId]) {
    data[spotId] = { count: 0, history: [] };
  }

  // 今日すでに押しているかチェック
  const alreadyToday = data[spotId].history.some(item => item.date === today);
  if (alreadyToday) {
    return { success: false, reason: 'ALREADY_TODAY', record: data[spotId] };
  }

  // 新規獲得として記録を追加
  data[spotId].count += 1;
  data[spotId].history.push({ date: today });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

  return { success: true, record: data[spotId], date: today };
}

// データリセット
export function resetAllData() {
  localStorage.removeItem(STORAGE_KEY);
}
