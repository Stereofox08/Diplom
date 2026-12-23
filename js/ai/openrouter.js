/* OpenRouter выбирает бесплатную модель для каждого запроса. */
(function () {
  'use strict';

  var BS = (window.BS = window.BS || {});
  var U = BS.util, db = BS.db;
  var ai = (BS.ai = {});

  var CHAT_TIMEOUT = 25000;
  var FIRST_TOKEN_TIMEOUT = 5000;
  var ROUTER = 'openrouter/free';
  var FAST_MODEL = 'nvidia/nemotron-3.5-lightning:free';
  // Из этих моделей OpenRouter сам берёт самую быструю на момент запроса.
  var FAST_MODELS = [FAST_MODEL, 'google/gemma-4-26b-a4b-it:free', 'google/gemma-4-31b-it:free'];
  var ENDPOINT = 'https://openrouter.ai/api/v1';
  ai.settings = function () { return db.aiSettings(); };
  ai.configured = function () {
    var s = ai.settings();
    return !!(s.enabled && s.apiKey && String(s.apiKey).trim().length > 10);
  };

  ai.status = function () {
    var s = ai.settings();
    if (!ai.configured()) return {ok:false,label:'Локальный режим'};
    if (s.retryAt > Date.now()) return {ok:false,label:'Локальный режим · лимит OpenRouter'};
    return {ok:!!s.verifiedAt,label:s.verifiedAt ? 'OpenRouter · ' + shortModel(s.model) : 'OpenRouter · подключение не проверено'};
  };
  ai.diagnostics = function () {
    var s = ai.settings();
    return {hasKey:!!s.apiKey, enabled:s.enabled, activeModel:s.verifiedAt ? s.model : null,
      verifiedAt:s.verifiedAt, freeCount:(s.freeModels || []).length, lastSync:s.lastSync,
      lastError:s.lastError, cooldown:[]};
  };

  function shortModel(model) {
    return String(model || '').split('/').pop().replace(':free', '');
  }
  ai.shortModel = shortModel;

  ai.modelOptions = function () { return ai.settings().freeModels || []; };

  function paused(until) {
    return {ok:false, fallback:true, status:429, reason:'http-429',
      message:'OpenRouter ограничил запросы (429). Следующая попытка возможна после ' +
        new Date(until).toLocaleString('ru-RU') + '. До этого работает локальный подбор.'};
  }
  /** Читает потоковый ответ (SSE) и передаёт в onText накопленный текст. */
  function readStream(response, onText) {
    var reader = response.body.getReader(), decoder = new TextDecoder();
    var buffer = '', content = '', model = null, usage = null, finish = null, error = null;
    function line(row) {
      if (row.indexOf('data:') !== 0) return;
      var raw = row.slice(5).trim(), chunk;
      if (!raw || raw === '[DONE]') return;
      try { chunk = JSON.parse(raw); } catch (e) { return; }
      if (chunk.error) error = chunk.error;
      model = chunk.model || model;
      usage = chunk.usage || usage;
      var choice = chunk.choices && chunk.choices[0];
      if (!choice) return;
      finish = choice.finish_reason || finish;
      var piece = choice.delta && choice.delta.content;
      if (piece) { content += piece; onText(content); }
    }
    function next() {
      return reader.read().then(function (part) {
        buffer += part.done ? decoder.decode() + '\n' : decoder.decode(part.value, {stream:true});
        var rows = buffer.split('\n');
        buffer = rows.pop();
        rows.forEach(line);
        if (!part.done) return next();
        if (!error && !finish) error = {code:'stream'};
        return {model:model, usage:usage, error:error,
          choices:[{finish_reason:finish, message:{content:content}}]};
      });
    }
    return next();
  }

  /* --------------------------- HTTP-запрос к модели ----------------------- */
  /** Прямой запрос к chat/completions с таймаутом и разбором ошибок. */
  function request(model, messages, opts) {
    opts = opts || {};
    var settings = ai.settings();
    var key = String(settings.apiKey || '').trim();
    if (settings.retryAt > Date.now()) return Promise.resolve(paused(settings.retryAt));
    if (/^sk-(?!or-)/i.test(key)) return Promise.resolve({ok:false,reason:'no-key',
      message:'Это ключ другого сервиса. Для OpenRouter нужен ключ с openrouter.ai/keys.'});
    if (!key || !settings.enabled) {
      return Promise.resolve({ ok: false, fallback: true, message: 'API-ключ не задан', reason: 'no-key' });
    }
    var payload = {
      model: model,
      messages: messages,
      temperature: opts.temperature === undefined ? (settings.temperature || 0.4) : opts.temperature,
      max_tokens: opts.maxTokens || (opts.probe ? 256 : (settings.maxTokens || 1200))
    };
    if (opts.json) payload.response_format = { type: 'json_object' };
    // Без «размышлений» модель отвечает быстрее и не тратит на них max_tokens.
    if (model === FAST_MODEL) {
      delete payload.model;
      payload.models = FAST_MODELS;
      payload.provider = { sort: { by: 'latency', partition: 'none' } };
      payload.reasoning = { effort: 'none' };
    }
    var streaming = !!(opts.onText && window.ReadableStream && window.TextDecoder);
    if (streaming) {
      payload.stream = true;
    }

    var controller = null, timer = null;
    var init = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + key,
        'HTTP-Referer': location.origin && location.origin !== 'null' ? location.origin : 'https://stereofox08.github.io/Diplom/',
        'X-Title': 'ByteStore'
      },
      body: JSON.stringify(payload)
    };
    if (window.AbortController) {
      controller = new window.AbortController();
      init.signal = controller.signal;
      timer = setTimeout(function () { controller.abort(); },
        opts.timeout || (streaming ? FIRST_TOKEN_TIMEOUT : CHAT_TIMEOUT));
    }
    var started = Date.now();
    return fetch(ENDPOINT + '/chat/completions', init)
      .then(function (response) {
        var sse = streaming && response.ok && response.body &&
          String(response.headers.get('Content-Type')).indexOf('text/event-stream') !== -1;
        var body = sse ? readStream(response, function (text) {
          // Первый текст получен: теперь ждём паузы не дольше CHAT_TIMEOUT.
          if (controller) {
            clearTimeout(timer);
            timer = setTimeout(function () { controller.abort(); }, CHAT_TIMEOUT);
          }
          opts.onText(text);
        }) : response.text().then(function (text) {
          try { return JSON.parse(text); } catch (e) { return null; }
        });
        return body.then(function (data) {
          var status = Number(data && data.error && data.error.code) || response.status;
          if (status === 429) {
            var wait = response.headers.get('Retry-After');
            var until = wait && /^\d+$/.test(wait) ? Date.now()+Number(wait)*1000 : Date.parse(wait);
            if (!(until > Date.now())) until = Date.now()+60000;
            return Object.assign(paused(until),{retryAt:until});
          }
          if (!response.ok || (data && data.error)) {
            return {
              ok: false, fallback: true, status: status, model: model,
              message: describeError(status), reason: 'http-' + status
            };
          }
          var choice = data && data.choices && data.choices[0];
          var content = choice && choice.message ? choice.message.content : '';
          if (typeof content !== 'string' || !content.trim()) {
            return { ok: false, fallback: true, status: status, model: model,
              message: choice && choice.finish_reason === 'length' ? 'Модель исчерпала токены до начала ответа' : 'Модель не вернула текст. Попробуйте позднее.', reason: 'empty' };
          }
          return {
            ok: true, content: content, model: (data && data.model) || model,
            usage: (data && data.usage) || null, ms: Date.now() - started
          };
        });
      })
      .catch(function (error) {
        var aborted = error && (error.name === 'AbortError' || String(error).indexOf('abort') !== -1);
        return {
          ok: false, fallback: true, model: model, reason: aborted ? 'timeout' : 'network',
          message: aborted ? 'Превышено время ожидания ответа модели' : 'Нет связи с сервисом ИИ'
        };
      })
      .then(function (result) {
        if (timer) clearTimeout(timer);
        if (ai.settings().apiKey !== settings.apiKey || !ai.settings().enabled)
          return {ok:false,message:'Настройки подключения изменились'};
        db.updateAiSettings(result.ok ?
          {model:result.model,verifiedAt:Date.now(),lastError:null,retryAt:0} :
          {model:null,verifiedAt:null,lastError:result.message,retryAt:result.retryAt || ai.settings().retryAt || 0});
        if (result.ok && !opts.probe) {
          db.track('ai_request', { label: result.model, value: result.usage ? result.usage.total_tokens : 0 });
        }
        return result;
      });
  }
  ai.request = request;

  function describeError(status) {
    if (status === 401) return 'OpenRouter отклонил API-ключ (401)';
    if (status === 402) return 'Проверьте баланс и лимит ключа OpenRouter (402)';
    if (status === 403) return 'OpenRouter запретил доступ (403). Проверьте разрешения ключа и настройки аккаунта.';
    if (status === 404) return 'Нет подходящих моделей. Проверьте настройки приватности OpenRouter (404).';
    return 'Ошибка OpenRouter (HTTP ' + status + ')';
  }

  ai.listFreeModels = function () {
    var settings = ai.settings();
    return fetch(ENDPOINT + '/models', { method: 'GET' })
      .then(function (response) { return response.json(); })
      .then(function (data) {
        var models = (data && data.data) || [];
        var free = models.filter(function (model) {
          var price = model.pricing || {};
          var isFree = Number(price.prompt) === 0 && Number(price.completion) === 0;
          return isFree && /:free$/.test(model.id || '');
        }).map(function (model) {
          return {
            id: model.id,
            name: model.name || model.id,
            context: model.context_length || 0,
            description: model.description || ''
          };
        }).sort(function (a, b) { return a.id.localeCompare(b.id); });
        if (free.length) db.updateAiSettings({ freeModels: free, lastSync: Date.now() });
        return {
          ok: free.length > 0,
          models: free,
          message: free.length
            ? 'Найдено бесплатных моделей: ' + free.length
            : 'Список пуст — использую сохранённый'
        };
      })
      .catch(function () {
        return {
          ok: false,
          models: settings.freeModels || [],
          message: 'Список моделей недоступен, использую сохранённый'
        };
      });
  };

  /** Быстрая модель, а если она не ответила — любая бесплатная. */
  function fast(messages, opts) {
    return request(FAST_MODEL,messages,opts).then(function (res) {
      // При неверном ключе, лимите или долгом ожидании повтор не поможет.
      if (res.ok || !res.reason || /^(timeout|no-key|http-401|http-429)$/.test(res.reason)) return res;
      return request(ROUTER,messages,opts);
    });
  }

  ai.chat = function (messages,opts) {
    if (!ai.configured()) return Promise.resolve({ok:false,fallback:true,message:'Локальный режим'});
    // Подбор сборки (JSON) по-прежнему идёт через общий роутер.
    if (opts && opts.json) return request(ROUTER,messages,opts);
    return fast(messages,opts);
  };

  ai.test = function () {
    var s = ai.settings();
    if (!ai.configured()) return Promise.resolve({ok:false,message:'Сохраните ключ и включите ИИ'});
    if (s.retryAt > Date.now()) return Promise.resolve(paused(s.retryAt));
    if (ai._pending) return ai._pending;
    if (!s.lastSync || Date.now()-s.lastSync > 86400000) ai.listFreeModels();
    ai._pending = fast([{role:'user',content:'Reply with only the word OK.'}],{probe:true})
      .then(function (res) {
        if (res.ok) res.message = 'Ответила модель ' + shortModel(res.model) + ' за ' + res.ms + ' мс';
        return res;
      }).finally(function () { ai._pending = null; });
    return ai._pending;
  };
})();
