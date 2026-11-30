'use strict';
document.getElementById('toggle').addEventListener('click', async () => {
  try {
    const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
    if (!tab?.id) throw Error('没有活动标签页');
    await chrome.tabs.sendMessage(tab.id,{type:'aci-toggle'});
    window.close();
  } catch (_) {
    document.getElementById('message').textContent = '请在 ChatGPT 或 Gemini 对话页刷新后重试。';
  }
});
