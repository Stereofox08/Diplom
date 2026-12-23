/* ==========================================================================
   ByteStore — ИИ-конфигуратор ПК: подбор под бюджет и ручная сборка
   Автоподбор заполняет редактируемые поля ручной сборки.
   ========================================================================== */
(function () {
  'use strict';

  var BS = (window.BS = window.BS || {});
  var U = BS.util, db = BS.db, C = BS.cards, L = BS.layout, ad = BS.advisor;
  var pages = (BS.pages = BS.pages || {});
  var MANUAL_KEY = 'manual-build';
  var LOCK_KEY = 'manual-locked';

  function lockButton(slot) {
    var active = !!ui.locked[slot];
    return ' <button type="button" class="cfg-lock" data-cfg-lock="' + slot + '" aria-pressed="' + active +
      '" title="' + (active ? 'Разрешить замену при подборе' : 'Оставить при подборе') + '">' +
      (active ? 'Закреплено' : 'Закрепить') + '</button>';
  }

  var ui = {
    prefs: {
      minBudget: 0, budget: 600000, purpose: 'gaming', resolution: '1440p',
      brandPref: 'any', cooler: 'auto',
      needMonitor: false, needPeripherals: false
    },
    previous: null,
    note: '',
    manual: {},
    locked: {},
    loading: false
  };

  pages.configurator = {
    init: function () {
      var root = U.$('#pageContent');
      if (!root) return;
      this.root = root;
      ui.manual = this.resolveBuild(U.storage.get(MANUAL_KEY, {}) || {});
      var saved = U.storage.get(LOCK_KEY, null);
      // В старых незаконченных сборках считаем уже выбранные детали ручными.
      Object.keys(ui.manual).forEach(function (slot) {
        var id = ui.manual[slot].id;
        if (saved ? saved[slot] === id : !ad.buildIsComplete(ui.manual)) ui.locked[slot] = id;
      });
      var params = U.qsAll();
      var transfer = params.from === 'home' && U.storage.get('cfg-transfer', null);
      ui.prefs = Object.assign(ui.prefs, transfer ? transfer.prefs : U.storage.get('cfg-prefs', {}));
      if (transfer) {
        U.storage.remove('cfg-transfer');
        U.setQs({from:null});
        var proposed = this.resolveBuild(transfer.ids);
        if (ad.buildIsComplete(proposed) && ad.checkCompatibility(proposed).ok &&
            ad.buildTotal(proposed) <= ui.prefs.budget && Object.values(proposed).every(function (p) { return db.inStock(p); })) {
          ui.previous = {build:ui.manual,locked:Object.assign({},ui.locked)};
          ui.locked = {};
          ui.manual = proposed;
          this.saveManual(true);
          ui.note = 'Сборка с главной страницы перенесена. Можно заменить любую деталь.';
        } else ui.note = 'Каталог изменился. Запустите подбор ещё раз.';
      }
      ui.fromChat = params.from === 'chat';
      root.innerHTML = this.shell();
      this.render();
      this.wire();
      if (ui.fromChat) this.announceChatTransfer();
    },

    /** Сообщение о переносе сборки из чата. */
    announceChatTransfer: function () {
      var meta = U.storage.get('manual-build-meta', null);
      var count = Object.keys(ui.manual).length;
      if (count) {
        L.toastOk('Из чата перенесено ' + count + ' ' +
          U.plural(count, 'позиция', 'позиции', 'позиций') +
          '. Проверьте совместимость и добавьте сборку в корзину.', 'Комплектующие в конфигураторе');
      }
      if (meta && meta.skipped && meta.skipped.length) {
        L.toast('Не перенесено: ' + meta.skipped.slice(0, 2).join('; ') +
          (meta.skipped.length > 2 ? ' и ещё ' + (meta.skipped.length - 2) : ''), 'warn');
      }
      U.storage.remove('manual-build-meta');
      /* Убираем служебный параметр, чтобы баннер и тосты не повторялись при обновлении */
      U.setQs({ from: null, tab: 'manual' });
    },

    /** Восстановление сборки из localStorage: id → товар (удалённые пропускаем). */
    resolveBuild: function (stored) {
      var build = {};
      Object.keys(stored || {}).forEach(function (slot) {
        var product = db.product(stored[slot]);
        /* Корпус всегда хранится в ручной сборке под ключом 'case' */
        if (product) build[slot === 'pcCase' ? 'case' : slot] = product;
      });
      return build;
    },

    shell: function () {
      return '<div class="container cfg">' +
        C.breadcrumbs([{ label: 'Главная', href: 'index.html' }, { label: 'Конфигуратор ПК' }]) +
        '<header class="cfg-title"><h1>Конфигуратор ПК</h1>' +
        '<p>Выберите детали сами или задайте бюджет для автоматического подбора.</p><a class="cfg-jump" href="#cfgManual">К ручной сборке ↓</a></header>' +
        '<div class="cfg-grid"><section id="cfgManual"></section>' +
        '<aside class="cfg-side" aria-label="Подбор и проверка"><div id="cfgAi"></div><section class="card" id="cfgCheck"></section></aside></div></div>';
    },

    render: function () {
      this.renderManual();
      this.renderAi();
    },

    renderAi: function () {
      var host = U.$('#cfgAi');
      if (!host) return;
      var p = ui.prefs;
      U.storage.set('cfg-prefs', p);
      host.innerHTML = '<div class="card cfg-options"><h3>' + BS.icon('sparkles', {size:20}) + ' Параметры подбора</h3>' +
        '<div class="field">' + C.budgetRange(p) +
        '<div class="row gap-2 mt-2 wrap">' +
        [400000, 600000, 900000, 1300000].map(function (preset) {
          return '<button class="chip' + (p.budget === preset ? ' is-active' : '') +
            '" data-cfg-preset="' + preset + '">' + U.num(preset / 1000) + ' тыс.</button>';
        }).join('') + '</div></div>' +
        '<div class="field"><label>Для чего нужен ПК</label><div class="row gap-2 wrap">' +
        ad.PURPOSES.map(function (item) {
          return '<button class="chip' + (p.purpose === item.id ? ' is-active' : '') +
            '" data-cfg-purpose="' + item.id + '" title="' + U.attr(item.hint) + '">' +
            U.esc(item.label) + '</button>';
        }).join('') + '</div></div>' +
        '<div class="field"><label>Целевое разрешение</label><div class="row gap-2 wrap">' +
        ad.RESOLUTIONS.map(function (res) {
          return '<button class="chip' + (p.resolution === res.id ? ' is-active' : '') +
            '" data-cfg-resolution="' + res.id + '">' + U.esc(res.label) + '</button>';
        }).join('') + '</div></div>' +
        '<div class="field"><label>Процессор</label><div class="row gap-2 wrap">' +
        [['any', 'Любой'], ['intel', 'Intel'], ['amd', 'AMD']].map(function (pair) {
          return '<button class="chip' + (p.brandPref === pair[0] ? ' is-active' : '') +
            '" data-cfg-brand="' + pair[0] + '">' + pair[1] + '</button>';
        }).join('') + '</div></div>' +
        '<div class="field"><label>Охлаждение</label><div class="row gap-2 wrap">' +
        [['auto', 'Авто'], ['air', 'Воздушное'], ['liquid', 'СЖО']].map(function (pair) {
          return '<button class="chip' + (p.cooler === pair[0] ? ' is-active' : '') +
            '" data-cfg-cooler="' + pair[0] + '">' + pair[1] + '</button>';
        }).join('') + '</div></div>' +
        '<div class="field"><label>Дополнительно</label>' +
        '<label class="switch mb-3"><input type="checkbox" data-cfg-monitor' + (p.needMonitor ? ' checked' : '') +
        '><span>Подобрать монитор</span></label>' +
        '<label class="switch mb-3"><input type="checkbox" data-cfg-peripherals' + (p.needPeripherals ? ' checked' : '') +
        '><span>Подобрать клавиатуру и мышь</span></label>' +
        '<label class="switch mb-3"><input type="checkbox" data-cfg-headset' + (p.needHeadset ? ' checked' : '') +
        '><span>Подобрать гарнитуру</span></label>' +
        '</div>' +
        '<div class="btn-group mt-5">' +
        '<button class="btn btn--primary btn--lg" data-cfg-run' + (ui.loading ? ' disabled' : '') + '>' +
        BS.icon('sparkles', { size: 18 }) + 'Подобрать сборку</button>' +
        '</div><p class="muted small">Выбранные вручную детали закрепляются автоматически. Они входят в бюджет и сохраняются даже при смене настроек.</p></div>';
      C.wireBudget(host,p,function () {
        ui.note = '';
        var note = U.$('#cfgManual .cfg-note:not(.cfg-error)');
        if (note) note.remove();
        U.storage.set('cfg-prefs',p);
        host.querySelectorAll('[data-cfg-preset]').forEach(function (button) {
          var active = Number(button.dataset.cfgPreset) === p.budget;
          button.classList.toggle('is-active',active);
          button.setAttribute('aria-pressed',active);
        });
      });
      host.querySelectorAll('.chip').forEach(function (chip) {
        chip.setAttribute('aria-pressed', chip.classList.contains('is-active'));
      });
    },

    renderManual: function () {
      var host = U.$('#cfgManual');
      if (!host) return;
      var self = this;
      var check = ad.checkCompatibility(ui.manual);
      var total = ad.buildTotal(ui.manual);
      var slots = ad.SLOTS.map(function (meta) {
        var product = ui.manual[meta.slot];
        var hasError = check.errors.some(function (err) {
          return err.slot === meta.slot || (err.slot === 'pcCase' && meta.slot === 'case');
        });
        return '<div class="slot' + (product ? ' is-filled' : '') + (hasError ? ' is-error' : '') + '">' +
          '<span class="slot__icon">' + (product ? BS.art(product) : BS.icon(meta.icon, {size:24})) + '</span>' +
          '<span><span class="slot__label">' + U.esc(meta.label) + (meta.required ? ' *' : '') + (product ? lockButton(meta.slot) : '') + '</span>' +
          (product
            ? '<span class="slot__name">' + U.esc(product.name) + '</span><div class="muted small">' +
              U.esc((product.key || []).join(' · ')) + '</div>'
            : '<span class="slot__empty">Не выбрано</span>') + '</span>' +
          '<span class="row gap-2 center">' +
          (product ? '<span class="slot__price">' + U.money(product.price) + '</span>' : '') +
          '<button class="btn btn--soft btn--sm" data-cfg-slot="' + meta.slot + '">' +
          (product ? 'Заменить' : 'Выбрать') + '</button>' +
          (product ? '<button class="btn btn--ghost btn--icon btn--sm" data-cfg-slot-remove="' + meta.slot +
            '" title="Убрать">' + BS.icon('x', { size: 16 }) + '</button>' : '') +
          '</span></div>';
      }).join('');

      /* Дополнительные устройства: монитор, клавиатура, мышь, гарнитура */
      var extras = ad.EXTRA_SLOTS.map(function (meta) {
        var extra = ui.manual[meta.slot];
        return '<div class="slot' + (extra ? ' is-filled' : '') + '">' +
          '<span class="slot__icon">' + (extra ? BS.art(extra) : BS.icon(meta.icon, {size:24})) + '</span>' +
          '<span><span class="slot__label">' + U.esc(meta.label) + (extra ? lockButton(meta.slot) : '') + '</span>' +
          (extra
            ? '<span class="slot__name">' + U.esc(extra.name) + '</span><div class="muted small">' +
              U.esc((extra.key || []).join(' · ')) + '</div>'
            : '<span class="slot__empty">Не выбрано</span>') + '</span>' +
          '<span class="row gap-2 center">' +
          (extra ? '<span class="slot__price">' + U.money(extra.price) + '</span>' : '') +
          '<button class="btn btn--soft btn--sm" data-cfg-slot="' + meta.slot + '">' +
          (extra ? 'Заменить' : 'Выбрать') + '</button>' +
          (extra ? '<button class="btn btn--ghost btn--icon btn--sm" data-cfg-slot-remove="' + meta.slot +
            '" title="Убрать">' + BS.icon('x', { size: 16 }) + '</button>' : '') +
          '</span></div>';
      }).join('');

      var coreCount = ad.SLOTS.filter(function (meta) { return !!ui.manual[meta.slot]; }).length;
      var extraCount = Object.keys(ui.manual).length - coreCount;
      var filled = Object.keys(ui.manual).length > 0;

      host.innerHTML = '<div class="cfg-list">' +
        '<div class="card cfg-parts">' +
        (ui.fromChat ? '<div class="alert alert--ok mb-4"><span class="alert__icon">🤖</span>' +
          '<div class="alert__body"><strong>Сборка перенесена из чата с ИИ</strong>' +
          '<p>Проверьте состав, при необходимости замените любую деталь, затем добавьте сборку в корзину. ' +
          'Совместимость пересчитывается автоматически.</p></div></div>' : '') +
        '<div class="panel-head"><h3>Ручная сборка</h3><strong class="cfg-sum">' + U.money(total) + '</strong>' +
        (filled ? '<a class="cfg-review" href="#cfgPerformance">Возможности ПК</a><a class="cfg-review" href="#cfgCheck">К проверке</a>' +
          '<button class="btn btn--ghost btn--sm" data-cfg-manual-clear>Очистить</button>' : '') + '</div>' +
        (ui.previous ? '<button class="btn btn--soft btn--sm cfg-undo" data-cfg-undo>Отменить подбор</button>' : '') +
        (ui.note ? '<p class="cfg-note" role="status">' + U.esc(ui.note) + '</p>' : '') +
        (check.errors.length ? '<p class="cfg-note cfg-error">' + U.esc(check.errors[0].text) + '</p>' : '') +
        '<div class="builder-slots">' + slots + '</div>' +
        C.performance(ui.manual, ui.prefs.resolution, true) +
        '<div class="panel-head mt-6"><h4>Дополнительные устройства</h4>' +
        '<span class="muted small">в корзину попадут вместе со сборкой</span></div>' +
        '<div class="builder-slots">' + extras + '</div>' +
        '<p class="muted small mt-4">Комплектующие выбираются из каталога ByteStore. Проверка совместимости ' +
        'обновляется автоматически: сокет, тип памяти, TDP охлаждения, мощность БП и габариты корпуса.</p>' +
        '</div></div>';
      U.$('#cfgCheck').innerHTML = '<h3>Проверка сборки</h3>' +
        '<div class="summary-row"><span>Компонентов выбрано</span><b>' + coreCount + ' из ' + ad.SLOTS.length +
        (extraCount ? ' + ' + extraCount + ' доп.' : '') + '</b></div>' +
        '<div class="summary-row summary-row--total"><span>Стоимость</span><span>' + U.money(total) + '</span></div>' +
        (filled ? '<div class="summary-row"><span>Пиковое потребление</span><b>' + check.power.peak + ' Вт</b></div>' +
        '<div class="summary-row"><span>Рекомендуемый БП</span><b>от ' + check.power.recommended + ' Вт</b></div>' : '') +
        '<a class="cfg-review" href="#cfgPerformance">Игры, графика и монтаж →</a>' +
        '<div class="col gap-2 mt-4">' + self.compatRows(check) + '</div>' +
        (filled && !ad.buildIsComplete(ui.manual)
          ? '<div class="compat-note compat-note--warn">Заполнены не все обязательные слоты. ' +
            'Можно добавить в корзину уже выбранное или добрать остальные компоненты.</div>' : '') +
        '<div class="btn-group mt-5">' +
        '<button class="btn btn--primary btn--block" data-cfg-manual-add' +
        (filled && check.ok && total ? '' : ' disabled') +
        '>Добавить сборку в корзину</button>' +
        (filled ? '<button class="btn btn--outline" data-cfg-download>Скачать спецификацию</button>' : '') +
        '</div>';
    },

    compatRows: function (check) {
      var rows = '';
      if (!Object.keys(ui.manual).length) {
        return '<div class="compat-note compat-note--warn">Выберите комплектующие — проверка начнётся автоматически</div>';
      }
      if (check.ok) rows += '<div class="compat-note compat-note--ok">Конфликтов между выбранными деталями нет</div>';
      check.errors.forEach(function (item) {
        rows += '<div class="compat-note compat-note--err">' + U.esc(item.text) + '</div>';
      });
      check.warnings.forEach(function (item) {
        rows += '<div class="compat-note compat-note--warn">' + U.esc(item.text) + '</div>';
      });
      check.notes.forEach(function (item) {
        rows += '<div class="compat-note compat-note--ok">' + U.esc(item.text) + '</div>';
      });
      return rows;
    },
    /** Модальное окно выбора комплектующего для слота (включая доп. устройства). */
    openPicker: function (slot) {
      var self = this;
      var meta = ad.slotMeta(slot) || ad.extraMeta(slot);
      if (!meta) return;
      var products = ad.pickerCandidates(slot, meta.categoryId).filter(function (p) {
        return ad.canInstall(ui.manual,slot,p);
      });
      var allowed = new Set(products.map(function (p) { return p.id; }));
      var best = products.slice().sort(function (a, b) {
        return ad.valueRatio(b, 1) - ad.valueRatio(a, 1);
      })[0];
      var instance = L.modal({
        title: 'Выбор: ' + meta.label,
        size: 'wide',
        html: '<label class="input-icon mb-4">' + BS.icon('search', { size: 16 }) +
          '<input class="input" placeholder="Поиск по названию, бренду или характеристикам" data-picker-search></label>' +
          '<div class="pick-list" data-picker-list>' + (products.length ? this.pickerRows(products, best) : '<p>В наличии нет подходящих вариантов. Замените или уберите одну из выбранных деталей.</p>') + '</div>',
        footer: '<button class="btn" data-close>Закрыть</button>'
      });
      var list = instance.el.querySelector('[data-picker-list]');
      var search = instance.el.querySelector('[data-picker-search]');
      search.addEventListener('input', U.debounce(function () {
        var query = db.query({ q: search.value, category: meta.categoryId, perPage: 50 });
        var rows = query.all.filter(function (product) {
          return allowed.has(product.id);
        });
        list.innerHTML = self.pickerRows(rows, best);
      }, 200));
      instance.el.addEventListener('click', function (e) {
        var row = e.target.closest('[data-pick]');
        if (!row) return;
        var product = db.product(row.getAttribute('data-pick'));
        if (!product || !allowed.has(product.id) || !ad.canInstall(ui.manual,slot,product)) {
          L.toast('Деталь больше не подходит. Откройте список заново.', 'warn');
          return;
        }
        ui.manual[slot] = product;
        ui.locked[slot] = product.id;
        self.saveManual();
        instance.close();
        self.renderManual();
        var check = ad.checkCompatibility(ui.manual);
        if (check.errors.length) L.toast('Добавлено с замечанием: ' + check.errors[0].text, 'warn');
        else L.toastOk(product.name + ' — добавлено в сборку');
      });
    },

    /** Строки списка выбора: подсвечиваем модель с лучшим соотношением цены и качества. */
    pickerRows: function (products, best) {
      if (!products.length) return '<p class="muted">Ничего не найдено</p>';
      var current = ui.manual;
      return products.map(function (p) {
        var selected = Object.keys(current).some(function (slot) { return current[slot].id === p.id; });
        return '<button class="pick' + (best && best.id === p.id ? ' is-rec' : '') + '" data-pick="' +
          U.attr(p.id) + '">' +
          '<span class="pick__body"><span class="pick__name">' + U.esc(p.name) + '</span>' +
          '<span class="pick__meta">' + U.esc((p.key || []).join(' · ')) + ' · ' + p.stock +
          ' шт.</span></span>' +
          (selected ? '<span class="badge badge--ok">в сборке</span>' : '') +
          (best && best.id === p.id ? '<span class="badge badge--accent">лучший выбор</span>' : '') +
          '<span class="pick__price">' + U.money(p.price) + '</span></button>';
      }).join('');
    },

    saveManual: function (automatic) {
      if (!automatic) {
        ui.previous = null;
        ui.note = '';
      }
      ui.fromChat = false;
      var ids = {};
      Object.keys(ui.manual).forEach(function (slot) { ids[slot] = ui.manual[slot].id; });
      U.storage.set(MANUAL_KEY, ids);
      U.storage.set(LOCK_KEY, ui.locked);
    },

    /** Добавление всей сборки в корзину. */
    addBuildToCart: function (build) {
      var count = 0, total = 0;
      Object.keys(build || {}).forEach(function (slot) {
        var product = build[slot];
        if (!product || !db.inStock(product)) return;
        db.addToCart(product.id, 1);
        count++;
        total += product.price;
      });
      L.refreshCounters();
      if (!count) { L.toast('В сборке нет товаров в наличии', 'warn'); return; }
      L.toastOk('Добавлено ' + count + ' ' + U.plural(count, 'позиция', 'позиции', 'позиций') +
        ' на ' + U.money(total), 'Сборка в корзине');
    },

    /** Запуск автоматического подбора конфигурации. */
    runAi: function () {
      var self = this;
      if (ui.loading) return;
      ui.loading = true;
      this.root.inert = true;
      U.$('[data-cfg-run]').textContent = 'Подбираем детали…';
      Promise.resolve().then(function () {
        return ad.aiBuild(Object.assign({}, ui.prefs, {locked:Object.assign({},ui.locked)}), { fast: true });
      }).then(function (result) {
        if (!result.check.ok || !ad.buildIsComplete(result.build)) throw new Error('incomplete');
        if (Object.keys(ui.locked).some(function (slot) {
          var part = ad.buildValue(result.build,slot);
          return !part || part.id !== ui.locked[slot];
        })) throw new Error('locked mismatch');
        if (result.total < ui.prefs.minBudget) {
          ui.note = 'В этом диапазоне нет подходящего комплекта. Попробуйте снизить нижнюю границу до ' +
            U.money(result.total) + ' или изменить параметры. Состав оставлен без изменений.';
          return;
        }
        if (result.total > ui.prefs.budget) {
          ui.note = 'Для найденного варианта нужно ' + U.money(result.total) + '. Не хватает ' +
            U.money(result.total - ui.prefs.budget) + '. Состав оставлен без изменений.';
          return;
        }
        ui.previous = {build:ui.manual,locked:Object.assign({},ui.locked)};
        ui.manual = {};
        Object.keys(result.build).forEach(function (key) {
          ui.manual[key === 'pcCase' ? 'case' : key] = result.build[key];
        });
        self.saveManual(true);
        var count = Object.keys(ui.locked).length;
        ui.note = (count ? 'Закреплённых позиций сохранено: ' + count + '. ' : '') + result.reasons.join(' ');
        if (db.state && Array.isArray(db.state.events)) {
          db.track('ai_build', { label: ui.prefs.purpose + '/' + ui.prefs.resolution, value: result.total });
        }
      }).catch(function () {
        ui.note = Object.keys(ui.locked).length ?
          'С закреплёнными деталями не удалось подобрать совместимый комплект. Измените параметры или нажмите «Закреплено», чтобы разрешить замену. Состав сохранён.' :
          'Нет полной совместимой сборки в наличии. Попробуйте другой бренд, охлаждение или набор устройств.';
      }).finally(function () {
        ui.loading = false;
        self.root.inert = false;
        self.render();
        U.$('#cfgManual').scrollIntoView({block:'start'});
      });
    },

    updatePrefs: function () {
      ui.note = '';
      this.render();
    },

    /** Скачивание спецификации сборки текстовым файлом. */
    downloadBuild: function (build, title) {
      var lines = ['ByteStore — ' + (title || 'спецификация сборки'), 'Дата: ' + U.date(Date.now(), true), ''];
      BS.advisor.buildList(build).forEach(function (row) {
        if (row.product) {
          lines.push(row.meta.label + ': ' + row.product.name + ' — ' + U.money(row.product.price) +
            ' (арт. ' + row.product.sku + ')');
        }
      });
      ['monitor', 'keyboard', 'mouse', 'headset'].forEach(function (slot) {
        if (build[slot]) lines.push(slot + ': ' + build[slot].name + ' — ' + U.money(build[slot].price));
      });
      lines.push('');
      lines.push('ИТОГО: ' + U.money(ad.buildTotal(build)));
      var check = ad.checkCompatibility(build);
      lines.push('Пиковое потребление: ' + check.power.peak + ' Вт, рекомендуемый БП от ' + check.power.recommended + ' Вт');
      lines.push(check.ok ? 'Совместимость: проверена, конфликтов нет' : 'Совместимость: требуются правки');
      U.download('bytestore-build.txt', lines.join('\n'));
      L.toastOk('Спецификация сохранена', 'Готово');
    },
    /* ------------------------------ Обработчики ----------------------------- */
    wire: function () {
      var self = this;
      var root = this.root;

      root.addEventListener('click', function (e) {
        if (e.target.closest('[data-cfg-undo]') && ui.previous) {
          ui.manual = ui.previous.build;
          ui.locked = ui.previous.locked;
          self.saveManual();
          self.renderManual();
          return;
        }
        var lock = e.target.closest('[data-cfg-lock]');
        if (lock) {
          var key = lock.getAttribute('data-cfg-lock');
          if (ui.locked[key]) delete ui.locked[key];
          else ui.locked[key] = ui.manual[key].id;
          self.saveManual();
          self.renderManual();
          return;
        }
        /* Параметры подбора */
        var preset = e.target.closest('[data-cfg-preset]');
        if (preset) { ui.prefs.minBudget = 0; ui.prefs.budget = Number(preset.getAttribute('data-cfg-preset')); self.updatePrefs(); return; }
        var purpose = e.target.closest('[data-cfg-purpose]');
        if (purpose) { ui.prefs.purpose = purpose.getAttribute('data-cfg-purpose'); self.updatePrefs(); return; }
        var resolution = e.target.closest('[data-cfg-resolution]');
        if (resolution) { ui.prefs.resolution = resolution.getAttribute('data-cfg-resolution'); self.updatePrefs(); return; }
        var brand = e.target.closest('[data-cfg-brand]');
        if (brand) { ui.prefs.brandPref = brand.getAttribute('data-cfg-brand'); self.updatePrefs(); return; }
        var cooler = e.target.closest('[data-cfg-cooler]');
        if (cooler) { ui.prefs.cooler = cooler.getAttribute('data-cfg-cooler'); self.updatePrefs(); return; }

        if (e.target.closest('[data-cfg-run]')) { self.runAi(); return; }
        if (e.target.closest('[data-cfg-download]')) {
          self.downloadBuild(ui.manual);
          return;
        }
        /* Ручной режим */
        var slotButton = e.target.closest('[data-cfg-slot]');
        if (slotButton) { self.openPicker(slotButton.getAttribute('data-cfg-slot')); return; }
        var removeSlot = e.target.closest('[data-cfg-slot-remove]');
        if (removeSlot) {
          delete ui.locked[removeSlot.getAttribute('data-cfg-slot-remove')];
          delete ui.manual[removeSlot.getAttribute('data-cfg-slot-remove')];
          self.saveManual();
          self.renderManual();
          return;
        }
        if (e.target.closest('[data-cfg-manual-add]')) { self.addBuildToCart(ui.manual); return; }
        if (e.target.closest('[data-cfg-manual-clear]')) {
          ui.manual = {};
          ui.locked = {};
          self.saveManual();
          self.renderManual();
          L.toast('Сборка очищена', 'info');
        }
      });

      root.addEventListener('change', function (e) {
        if (e.target.closest('[data-cfg-headset]')) { ui.prefs.needHeadset = e.target.checked; self.updatePrefs(); }
        if (e.target.closest('[data-cfg-monitor]')) { ui.prefs.needMonitor = e.target.checked; self.updatePrefs(); }
        if (e.target.closest('[data-cfg-peripherals]')) { ui.prefs.needPeripherals = e.target.checked; self.updatePrefs(); }
      });
    }
  };
})();
