chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "download" && request.url) {
        chrome.downloads.download({
            url: request.url,
            filename: request.filename,
            saveAs: false
        });
        sendResponse({ status: "ok" });
    }

    if (request.action === "toggle_ghost") {
        chrome.declarativeNetRequest.updateEnabledRulesets({
            enableRulesetIds: request.enabled ? ["ruleset_1"] : [],
            disableRulesetIds: request.enabled ? [] : ["ruleset_1"]
        })
        .then(() => sendResponse({ status: "ok" }))
        .catch((err) => {
            console.error("[InstaTracker Background Error]:", err);
            sendResponse({ status: "error", message: err.message });
        });

        return true;
    }
});