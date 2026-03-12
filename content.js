let cursorEl = null;
let isActive = false;
let isDown = false;
let isHover = false;

const ensureCursorEl = () => {
  if (cursorEl) return cursorEl;
  cursorEl = document.createElement("div");
  cursorEl.className = "cc-custom-cursor";
  document.documentElement.appendChild(cursorEl);
  return cursorEl;
};

const setCursorImage = (dataUrl) => {
  const el = ensureCursorEl();
  el.innerHTML = "";
  const img = document.createElement("img");
  img.alt = "custom cursor";
  img.src = dataUrl;
  el.appendChild(img);
};

const emojiToImage = (emoji) => {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.font = "28px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(emoji, 16, 16);
  return canvas.toDataURL("image/png");
};

const setActive = (active) => {
  isActive = active;
  document.documentElement.classList.toggle("cc-custom-cursor-active", active);
  if (!active && cursorEl) {
    cursorEl.remove();
    cursorEl = null;
  }
};

const updateTransform = () => {
  if (!cursorEl) return;
  const scale = isDown ? 0.75 : isHover ? 1.3 : 1;
  const scaleX = isDown ? 0.9 : 1;
  const scaleY = isDown ? 0.7 : 1;
  cursorEl.style.transform = `translate(-50%, -50%) scale(${scale}) scaleX(${scaleX}) scaleY(${scaleY})`;
};

const handleMouseMove = (e) => {
  if (!isActive || !cursorEl) return;
  cursorEl.style.left = `${e.clientX}px`;
  cursorEl.style.top = `${e.clientY}px`;
};

const addHoverListeners = () => {
  document.addEventListener(
    "mouseover",
    (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.closest("a, button, input, textarea, select")) {
        isHover = true;
        updateTransform();
      }
    },
    true
  );

  document.addEventListener(
    "mouseout",
    (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.closest("a, button, input, textarea, select")) {
        isHover = false;
        updateTransform();
      }
    },
    true
  );
};

document.addEventListener("mousemove", handleMouseMove);
window.addEventListener("mousedown", () => {
  isDown = true;
  updateTransform();
});
window.addEventListener("mouseup", () => {
  isDown = false;
  updateTransform();
});
addHoverListeners();

const applyFromStorage = async () => {
  const { isActive: active, cursorData, cursorEmoji } =
    await chrome.storage.local.get(["isActive", "cursorData", "cursorEmoji"]);
  if (!active) {
    setActive(false);
    return;
  }
  if (cursorData) {
    setCursorImage(cursorData);
    setActive(true);
    return;
  }
  if (cursorEmoji) {
    const dataUrl = emojiToImage(cursorEmoji);
    if (dataUrl) {
      setCursorImage(dataUrl);
      setActive(true);
    }
  }
};

chrome.runtime.onMessage.addListener((message) => {
  if (!message?.type) return;
  if (message.type === "ping") {
    return;
  }
  if (message.type === "setImage") {
    setCursorImage(message.dataUrl);
    setActive(true);
  }
  if (message.type === "setEmoji") {
    const dataUrl = emojiToImage(message.emoji);
    if (dataUrl) {
      setCursorImage(dataUrl);
      setActive(true);
    }
  }
  if (message.type === "reset") {
    setActive(false);
  }
});

applyFromStorage();
