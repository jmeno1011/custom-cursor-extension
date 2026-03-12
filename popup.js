const fileInput = document.getElementById("fileInput");
const uploadBtn = document.getElementById("uploadBtn");
const resetBtn = document.getElementById("resetBtn");
const statusEl = document.getElementById("status");

const setStatus = (text) => {
  statusEl.textContent = text;
};

const getActiveTab = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id ? tab : null;
};

const ensureContentScript = async (tabId) => {
  try {
    await chrome.tabs.sendMessage(tabId, { type: "ping" });
    return true;
  } catch (err) {
    try {
      await chrome.scripting.insertCSS({
        target: { tabId },
        files: ["content.css"],
      });
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ["content.js"],
      });
      return true;
    } catch (injectErr) {
      console.error(injectErr);
      return false;
    }
  }
};

const sendMessageToActiveTab = async (message) => {
  const tab = await getActiveTab();
  if (!tab?.id) return false;
  const ok = await ensureContentScript(tab.id);
  if (!ok) return false;
  await chrome.tabs.sendMessage(tab.id, message);
  return true;
};

const updateStatus = async () => {
  const { isActive } = await chrome.storage.local.get(["isActive"]);
  setStatus(
    isActive ? "Status: Custom cursor enabled" : "Status: Default cursor"
  );
};

const resizeTo32 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("No canvas context"));
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, 32, 32);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });

uploadBtn.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const dataUrl = await resizeTo32(file);
    await chrome.storage.local.set({ cursorData: dataUrl, isActive: true });
    const ok = await sendMessageToActiveTab({ type: "setImage", dataUrl });
    if (!ok) {
      setStatus("Status: Unable to access this page. Try another tab.");
      return;
    }
    updateStatus();
  } catch (err) {
    console.error(err);
  }
});

for (const btn of document.querySelectorAll(".emoji")) {
  btn.addEventListener("click", async () => {
    const emoji = btn.dataset.emoji;
    if (!emoji) return;
    await chrome.storage.local.set({ cursorEmoji: emoji, isActive: true });
    const ok = await sendMessageToActiveTab({ type: "setEmoji", emoji });
    if (!ok) {
      setStatus("Status: Unable to access this page. Try another tab.");
      return;
    }
    updateStatus();
  });
}

resetBtn.addEventListener("click", async () => {
  await chrome.storage.local.set({
    cursorData: null,
    cursorEmoji: null,
    isActive: false,
  });
  const ok = await sendMessageToActiveTab({ type: "reset" });
  if (!ok) {
    setStatus("Status: Unable to access this page. Try another tab.");
    return;
  }
  updateStatus();
});

updateStatus();
