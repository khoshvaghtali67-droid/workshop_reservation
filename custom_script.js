<!-- نسخه کامل: ذخیره‌سازی LocalStorage + اتصال به Google Sheet + Firebase + امکان لغو رزرو -->
<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8" />
<title>فرم رزرو کارگاه</title>
<style>
  body { font-family: sans-serif; padding: 20px; }
  select, button { padding: 6px; font-size: 15px; margin: 5px; }
</style>
</head>
<body>

<h2>فرم رزرو کارگاه</h2>
<label>انتخاب روز و ساعت (۲ ساعته):</label>
<select id="slotSelect"></select>
<button id="reserveBtn">رزرو</button>
<button id="cancelBtn">لغو رزرو</button>
<p id="msg"></p>

<script>
// -------------------- CONFIG --------------------
const DAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه"]; 
const START_HOUR = 8;
const END_HOUR = 20;
const SLOT_DURATION = 2;

let schedule = {};

// -------------------- GENERATE BASE TABLE --------------------
function generateBaseSchedule() {
  const base = {};
  DAYS.forEach(day => {
    base[day] = [];
    for (let h = START_HOUR; h < END_HOUR; h += SLOT_DURATION) {
      base[day].push({ start: h, end: h + SLOT_DURATION, reserved: false });
    }
  });
  return base;
}

// -------------------- LOCAL STORAGE LOAD/SAVE --------------------
function saveSchedule() {
  localStorage.setItem("scheduleData", JSON.stringify(schedule));
}

function loadSchedule() {
  const data = localStorage.getItem("scheduleData");
  if (data) return JSON.parse(data);
  return generateBaseSchedule();
}

// -------------------- AVAILABLE SLOTS --------------------
function getAvailableSlots() {
  const result = [];
  DAYS.forEach(day => {
    schedule[day].forEach(slot => {
      if (!slot.reserved) {
        result.push({
          day,
          start: slot.start,
          end: slot.end,
          label: `${day} | ${slot.start}:00 تا ${slot.end}:00`,
          value: `${day}-${slot.start}`
        });
      }
    });
  });
  return result;
}

// -------------------- RESERVE --------------------
async function reserveSlot(value) {
  const [day, startStr] = value.split("-");
  const slot = schedule[day].find(s => s.start === parseInt(startStr));
  if (!slot || slot.reserved) return false;

  slot.reserved = true;
  saveSchedule();

  // ارسال به Google Sheet (Webhook)
  sendToGoogleSheet(day, slot.start, slot.end, "رزرو شد");

  // ارسال به Firebase (اختیاری)
  await sendToFirebase({day, start: slot.start, end: slot.end, status: "reserved"});

  return true;
}

// -------------------- CANCEL --------------------
async function cancelSlot(value) {
  const [day, startStr] = value.split("-");
  const slot = schedule[day].find(s => s.start === parseInt(startStr));
  if (!slot || !slot.reserved) return false;

  slot.reserved = false;
  saveSchedule();

  sendToGoogleSheet(day, slot.start, slot.end, "لغو شد");
  await sendToFirebase({day, start: slot.start, end: slot.end, status: "canceled"});

  return true;
}

// -------------------- GOOGLE SHEET (Webhook) --------------------
function sendToGoogleSheet(day, start, end, status) {
  const url = "YOUR_GOOGLE_WEB_APP_URL"; // این را جایگزین کنید

  fetch(url, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ day, start, end, status })
  });
}

// -------------------- FIREBASE --------------------
async function sendToFirebase(entry) {
  const FB_URL = "YOUR_FIREBASE_REALTIME_DB_URL/reservations.json"; // جایگزین کنید

  return fetch(FB_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(entry)
  });
}

// -------------------- UI --------------------
function fillSelect() {
  const select = document.getElementById("slotSelect");
  select.innerHTML = "";

  const items = getAvailableSlots();
  items.forEach(item => {
    const opt = document.createElement("option");
    opt.value = item.value;
    opt.textContent = item.label;
    select.appendChild(opt);
  });

  if (items.length === 0) {
    const opt = document.createElement("option");
    opt.textContent = "هیچ ساعتی خالی نیست";
    select.appendChild(opt);
  }
}

// -------------------- INIT --------------------
schedule = loadSchedule();
fillSelect();

// -------------------- BUTTON HANDLERS --------------------
document.getElementById("reserveBtn").onclick = async function () {
  const value = slotSelect.value;
  if (await reserveSlot(value)) {
    msg.textContent = "✔️ رزرو انجام شد";
    fillSelect();
  } else msg.textContent = "❌ این بازه قبلاً رزرو شده است";
};

document.getElementById("cancelBtn").onclick = async function () {
  const value = slotSelect.value;
  if (await cancelSlot(value)) {
    msg.textContent = "⚠️ رزرو لغو شد";
    fillSelect();
  } else msg.textContent = "❌ این بازه رزرو نشده بود";
};
</script>

</body>
</html>
