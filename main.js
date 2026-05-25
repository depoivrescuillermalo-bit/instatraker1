(function() {
    console.log("🛡️ [InstaTracker] Moteur Heuristique (Auto-Adaptatif) actif !");

    const isGhostActive = () => {
        try { return localStorage.getItem('instatracker_ghost') !== 'false'; }
        catch(e) { return true; }
    };

    function isDynamicSeenPayload(str) {
        if (!str) return false;
        let match = str.match(/fb_api_req_friendly_name[=:"']+([^&"']+)/i);
        if (match) {
            let actionName = match[1].toLowerCase();
            if (
                (actionName.includes('mark') && actionName.includes('read')) || 
                (actionName.includes('stor') && actionName.includes('seen')) ||
                (actionName.includes('reel') && actionName.includes('seen')) ||
                (actionName.includes('direct') && actionName.includes('seen')) ||
                (actionName.includes('view') && actionName.includes('state'))
            ) {
                console.log(`🛡️ [AUTO-ADAPT] Mutation suspecte interceptée : ${match[1]}`);
                return true;
            }
        }
        if (
            str.includes('"mark_seen"') || 
            str.includes('"seen_at"') || 
            str.includes('seenAt') ||
            str.includes('usePolarisStoriesV3SeenMutation') || 
            str.includes('PolarisStoriesV3SeenMutation')
        ) return true;
        return false;
    }

    const SEEN_URL_PATTERNS = [
        '/seen/', '/seen?', 'mark_seen', 'mark_read', 'seen_actions',
        'stories/reel/seen', 'thread_mark_read', '/api/v1/stories/reel/seen'
    ];

    function isSeenUrl(url) {
        if (!url) return false;
        const u = url.toLowerCase();
        for (const p of SEEN_URL_PATTERNS) {
            if (u.includes(p)) return true;
        }
        return u.endsWith('/seen') || u.includes('/seen?') || u.includes('/seen#');
    }

    async function bodyToStringAsync(body) {
        if (!body) return '';
        let raw = '';
        if (typeof body === 'string') raw = body;
        else if (body instanceof URLSearchParams) raw = body.toString();
        else if (body instanceof FormData) {
            const parts = [];
            body.forEach((v, k) => { if (typeof v === 'string') parts.push(k + '=' + v); });
            raw = parts.join('&');
        }
        else if (body instanceof Blob) {
            try { raw = await body.text(); } catch(e) {}
        }
        else if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
            try { raw = new TextDecoder('utf-8', { fatal: false }).decode(body); } catch(e) {}
        }
        else {
            try { raw = JSON.stringify(body); } catch(e) {}
        }
        try { return decodeURIComponent(raw); } catch(e) { return raw; }
    }

    function fakeOkResponse() {
        return Promise.resolve(new Response(
            JSON.stringify({ data: { mark_seen: { status: "ok" }, action: "ok" }, status: 'ok', result: 'success' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
        ));
    }

    const _fetch = window.fetch;
    window.fetch = async function(input, init) {
        if (isGhostActive()) {
            try {
                let url = input instanceof Request ? input.url : String(input || '');
                let bodyStr = '';
                if (input instanceof Request && input.method !== 'GET' && input.method !== 'HEAD' && !input.bodyUsed) {
                    try { bodyStr = await input.clone().text(); } catch(e) {}
                } else if (init && init.body) {
                    bodyStr = await bodyToStringAsync(init.body);
                }
                if (isSeenUrl(url) || isDynamicSeenPayload(url) || isDynamicSeenPayload(bodyStr)) {
                    return fakeOkResponse();
                }
            } catch(e) { }
        }
        return _fetch.apply(this, arguments);
    };

    const _open = XMLHttpRequest.prototype.open;
    const _send = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function(method, url) {
        this.__ghostUrl = String(url || '');
        return _open.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = async function(body) {
        if (isGhostActive()) {
            try {
                const url = this.__ghostUrl || '';
                const bodyStr = await bodyToStringAsync(body);
                if (isSeenUrl(url) || isDynamicSeenPayload(url) || isDynamicSeenPayload(bodyStr)) {
                    const fakeBodyStr = '{"status":"ok","result":"success","data":{"action":"ok"}}';
                    try { Object.defineProperty(this, 'status',       { get: () => 200,      configurable: true }); } catch(e) {}
                    try { Object.defineProperty(this, 'readyState',   { get: () => 4,        configurable: true }); } catch(e) {}
                    try { Object.defineProperty(this, 'responseText', { get: () => fakeBodyStr, configurable: true }); } catch(e) {}
                    try { Object.defineProperty(this, 'response',     { get: () => this.responseType === 'json' ? JSON.parse(fakeBodyStr) : fakeBodyStr, configurable: true }); } catch(e) {}
                    const self = this;
                    setTimeout(() => {
                        try { if (self.onreadystatechange) self.onreadystatechange(); } catch(e) {}
                        try { self.dispatchEvent(new Event('readystatechange')); } catch(e) {}
                        try { self.dispatchEvent(new Event('load')); } catch(e) {}
                    }, 5);
                    return;
                }
            } catch(e) { }
        }
        return _send.apply(this, arguments);
    };

    function parseMQTTPublish(bytes) {
        if (!bytes || bytes.length < 4) return null;
        if ((bytes[0] & 0xF0) !== 0x30) return null;
        let pos = 1, mult = 1, remaining = 0;
        do { remaining += (bytes[pos] & 0x7F) * mult; mult *= 128; } while ((bytes[pos++] & 0x80) !== 0);
        if (pos + 1 >= bytes.length) return null;
        const topicLen = (bytes[pos] << 8) | bytes[pos + 1];
        pos += 2;
        let topic = '';
        try { topic = new TextDecoder().decode(bytes.slice(pos, pos + topicLen)); } catch(e) {}
        pos += topicLen;
        if ((bytes[0] & 0x06) >> 1 > 0) pos += 2;
        return { topic, payloadStart: pos };
    }

    function fakeMqttAck(ws, bytes) {
        if (!bytes || bytes.length < 2) return;
        const qos = (bytes[0] & 0x06) >> 1;
        if (qos > 0) {
            let pos = 1, mult = 1, remaining = 0;
            do { remaining += (bytes[pos] & 0x7F) * mult; mult *= 128; } while ((bytes[pos++] & 0x80) !== 0);
            const topicLen = (bytes[pos] << 8) | bytes[pos + 1];
            pos += 2 + topicLen;
            if (pos + 1 < bytes.length) {
                const puback = new Uint8Array([0x40, 0x02, bytes[pos], bytes[pos + 1]]);
                setTimeout(() => { try { ws.dispatchEvent(new MessageEvent('message', { data: puback })); } catch(e) {} }, 10);
            }
        }
    }

    function stripLsReqSeenTasks(payloadText) {
        try {
            const outer = JSON.parse(payloadText);
            if (!outer || !outer.payload) return null;
            let inner = JSON.parse(outer.payload);
            if (!inner || !inner.tasks || !Array.isArray(inner.tasks)) return null;

            let hasSeen = false;
            const newTasks = [];
            for (const task of inner.tasks) {
                let isSeen = false;
                if (task.label === 21 || task.label === 46) {
                    isSeen = true;
                } else if (task.label === 354 || task.label === 351) {
                    const taskPayloadStr = typeof task.payload === 'string' ? task.payload : JSON.stringify(task.payload || {});
                    if (taskPayloadStr.includes('LS_MediaReceiverFetch') || taskPayloadStr.includes('stor')) isSeen = true;
                } else {
                    const taskPayloadStr = typeof task.payload === 'string' ? task.payload : JSON.stringify(task.payload || {});
                    if (isDynamicSeenPayload(taskPayloadStr)) isSeen = true;
                }
                
                if (isSeen) hasSeen = true;
                else newTasks.push(task);
            }

            if (hasSeen) {
                if (newTasks.length === 0) return 'DROP';
                inner.tasks = newTasks;
                outer.payload = JSON.stringify(inner);
                return JSON.stringify(outer);
            }
            return null;
        } catch(e) { return null; }
    }

    const _wsSend = WebSocket.prototype.send;
    WebSocket.prototype.send = function(data) {
        if (isGhostActive()) {
            try {
                let bytes = null;
                let str = '';
                if (typeof data === 'string') str = data;
                else if (data instanceof ArrayBuffer) bytes = new Uint8Array(data);
                else if (ArrayBuffer.isView(data)) bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);

                if (bytes) {
                    const parsed = parseMQTTPublish(bytes);
                    if (parsed !== null) {
                        const { topic, payloadStart } = parsed;
                        const payloadText = new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(payloadStart));
                        if (topic === '/ls_req') {
                            const rewrite = stripLsReqSeenTasks(payloadText);
                            if (rewrite === 'DROP' || rewrite !== null) {
                                fakeMqttAck(this, bytes);
                                return;
                            }
                        } else if (isDynamicSeenPayload(topic) || isDynamicSeenPayload(payloadText)) {
                            fakeMqttAck(this, bytes);
                            return;
                        }
                    }
                }
                if (str && isDynamicSeenPayload(str)) return;
            } catch(e) { }
        }
        return _wsSend.apply(this, arguments);
    };
})();