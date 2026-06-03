export default defineBackground(() => {
  // Chrome: make toolbar icon click open the side panel directly
  if (typeof chrome !== 'undefined' && chrome.sidePanel) {
    chrome.sidePanel
      .setPanelBehavior({ openPanelOnActionClick: true })
      .catch(() => {});
  }

  // Ctrl+I: open sidebar and enter picking mode
  browser.commands.onCommand.addListener(async (command) => {
    if (command !== 'open-and-pick') return;

    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tab.id) return;

    // Chrome: open side panel
    if (typeof chrome !== 'undefined' && chrome.sidePanel) {
      await chrome.sidePanel.open({ tabId: tab.id }).catch(() => {});
    }

    // Firefox: open sidebar
    const sa = (browser as unknown as { sidebarAction?: { open(): void } }).sidebarAction;
    if (sa) sa.open();

    // Enter picking mode in the active tab
    await browser.tabs.sendMessage(tab.id, { type: 'startPicking' }).catch(() => {});
  });

  browser.runtime.onMessage.addListener((message: { type: string }) => {
    if (message.type === 'elementPicked') {
      browser.action.setBadgeText({ text: '!' });
      browser.action.setBadgeBackgroundColor({ color: '#4f9cf9' });
    }
  });
});
