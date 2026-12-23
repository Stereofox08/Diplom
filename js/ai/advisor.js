/* ==========================================================================
   ByteStore — Экспертное ядро подбора ПК и ИИ-надстройка над ним
   1) Жёсткие правила совместимости (сокет, память, БП, габариты);
   2) Детерминированный алгоритм сборки под бюджет и задачи (работает офлайн);
   3) Промпты и разбор ответов LLM (OpenRouter) для обоснования сборки;
   4) Интенты и офлайн-ответы ИИ-бота поддержки.
   ========================================================================== */
(function () {
  'use strict';

  var BS = (window.BS = window.BS || {});
  var U = BS.util, db = BS.db;
  var ad = (BS.advisor = {});

  /* --------------------------- Слоты конфигуратора ------------------------ */
  ad.SLOTS = [
    { slot: 'cpu', categoryId: 'cpu', label: 'Процессор', icon: 'cpu', required: true },
    { slot: 'motherboard', categoryId: 'motherboard', label: 'Материнская плата', icon: 'grid', required: true },
    { slot: 'gpu', categoryId: 'gpu', label: 'Видеокарта', icon: 'gpu', required: false },
    { slot: 'ram', categoryId: 'ram', label: 'Оперативная память', icon: 'memory', required: true },
    { slot: 'storage', categoryId: 'storage', label: 'Накопитель', icon: 'database', required: true },
    { slot: 'psu', categoryId: 'psu', label: 'Блок питания', icon: 'zap', required: true },
    { slot: 'case', categoryId: 'case', label: 'Корпус', icon: 'box', required: true },
    { slot: 'cooler', categoryId: 'cooling', label: 'Охлаждение процессора', icon: 'wind', required: false }
  ];
  ad.slotMeta = function (slot) {
    return ad.SLOTS.filter(function (s) { return s.slot === slot; })[0] || null;
  };

  /* ------------------------------- Профили -------------------------------- */
  ad.PURPOSES = [
    { id: 'gaming', label: 'Игры', emoji: '🎮', hint: 'Максимум кадров в играх' },
    { id: 'universal', label: 'Универсальный ПК', emoji: '🖥️', hint: 'Игры + работа + учёба' },
    { id: 'stream', label: 'Стриминг и монтаж', emoji: '🎬', hint: 'Много ядер и быстрый SSD' },
    { id: 'render', label: '3D-рендер и ИИ', emoji: '🧪', hint: 'Видеопамять и объём RAM' },
    { id: 'office', label: 'Офис и учёба', emoji: '📄', hint: 'Тихий и недорогой ПК' }
  ];
  ad.RESOLUTIONS = [
    { id: '1080p', label: 'Full HD 1080p', minGpuScore: 30 },
    { id: '1440p', label: '2K 1440p', minGpuScore: 60 },
    { id: '4K', label: '4K 2160p', minGpuScore: 84 }
  ];

  /* Доли бюджета по слотам для каждой задачи (сумма ≈ 1) */
  var WEIGHTS = {
    gaming:    { cpu: 0.17, motherboard: 0.09, gpu: 0.42, ram: 0.06, storage: 0.07, psu: 0.07, case: 0.07, cooler: 0.05 },
    universal: { cpu: 0.21, motherboard: 0.10, gpu: 0.33, ram: 0.08, storage: 0.08, psu: 0.07, case: 0.07, cooler: 0.06 },
    stream:    { cpu: 0.25, motherboard: 0.10, gpu: 0.28, ram: 0.10, storage: 0.09, psu: 0.07, case: 0.06, cooler: 0.05 },
    render:    { cpu: 0.25, motherboard: 0.09, gpu: 0.30, ram: 0.12, storage: 0.10, psu: 0.06, case: 0.05, cooler: 0.03 },
    office:    { cpu: 0.30, motherboard: 0.15, gpu: 0.00, ram: 0.11, storage: 0.16, psu: 0.11, case: 0.11, cooler: 0.06 }
  };
  ad.weightsFor = function (purpose) { return WEIGHTS[purpose] || WEIGHTS.universal; };

  /* Минимальные требования по задачам */
  var REQUIREMENTS = {
    gaming:    { ram: 16, ramModules: 2, storage: 500, vram: 8, coolerTdp: 1.0 },
    universal: { ram: 16, ramModules: 2, storage: 500, vram: 8, coolerTdp: 1.0 },
    stream:    { ram: 32, ramModules: 2, storage: 1000, vram: 8, coolerTdp: 1.1 },
    render:    { ram: 32, ramModules: 2, storage: 1000, vram: 12, coolerTdp: 1.15 },
    office:    { ram: 16, ramModules: 2, storage: 240, vram: 0, coolerTdp: 0.9 }
  };
  ad.requirementsFor = function (purpose) { return REQUIREMENTS[purpose] || REQUIREMENTS.universal; };

  /* --------------------------- Вспомогательные ---------------------------- */
  function candidates(categoryId, options) {
    options = options || {};
    return db.byCategory(categoryId).filter(function (p) {
      if (p.stock <= 0 || (p.status && p.status !== 'active')) return false;
      if (options.maxPrice && p.price > options.maxPrice) return false;
      if (options.filter && !options.filter(p)) return false;
      return true;
    });
  }
  ad.candidates = candidates;

  /** «Цена за балл производительности» — база для выбора детали. */
  function valueRatio(product, weight) {
    var score = (product.specs && product.specs.score) || 20;
    var price = product.price || 1;
    var rating = product.rating || 4;
    return (score * (weight || 1)) / price * (0.75 + rating / 10);
  }
  ad.valueRatio = valueRatio;

  /** Объём накопителя в гигабайтах («1 ТБ» → 1000). */
  function capacityGb(product) {
    var raw = String((product && product.specs && product.specs.capacity) || '');
    var num = parseFloat(raw.replace(',', '.'));
    if (!num || isNaN(num)) return 0;
    return /ТБ|TB/i.test(raw) ? num * 1000 : num;
  }
  ad.capacityGb = capacityGb;

  /* --------------------------- Совместимость ------------------------------ */
  /**
   * Проверка сборки по правилам совместимости.
   * @param {Object<string, Object>} build карта слот -> товар
   * @returns {{errors:Array,warnings:Array,notes:Array,ok:boolean,power:Object,total:number}}
   */
  ad.checkCompatibility = function (build) {
    var errors = [], warnings = [], notes = [];
    var cpu = build.cpu, mb = build.motherboard, gpu = build.gpu, ram = build.ram;
    var psu = build.psu, pcCase = build.pcCase || build['case'], cooler = build.cooler, storage = build.storage;

    function push(list, slot, text) { list.push({ slot: slot, text: text }); }

    if (cpu && mb) {
      if (cpu.specs.socket !== mb.specs.socket) {
        push(errors, 'motherboard', 'Сокет ' + mb.specs.socket + ' не подходит процессору ' + cpu.specs.socket + '.');
      }
      if (mb.specs.chipset === 'H610' && (cpu.specs.score || 0) > 70) {
        push(warnings, 'motherboard', 'Для топового процессора чипсет H610 ограничит питание — рекомендуем B760/Z790.');
      }
      if (mb.specs.chipset === 'A620') {
        push(warnings, 'motherboard', 'Чипсет A620 не поддерживает разгон и ограничивает TDP — проверьте спецификацию.');
      }
    }
    if (ram && mb) {
      if (ram.specs.type !== mb.specs.ramType) {
        push(errors, 'ram', 'Память ' + ram.specs.type + ' не подходит плате с ' + mb.specs.ramType + '.');
      }
      if (ram.specs.modules > mb.specs.ramSlots) {
        push(errors, 'ram', 'В комплекте ' + ram.specs.modules + ' модулей, а на плате ' + mb.specs.ramSlots + ' слота памяти.');
      }
      if (ram.specs.capacity > mb.specs.maxRam) {
        push(errors, 'ram', 'Максимальный объём памяти платы — ' + mb.specs.maxRam + ' ГБ.');
      }
    }
    if (cpu && !cpu.specs.igpu && !gpu) {
      push(errors, 'gpu', 'У процессора нет встроенной графики — нужна дискретная видеокарта.');
    }
    if (gpu && pcCase) {
      if (gpu.specs.length > pcCase.specs.maxGpuLength) {
        push(errors, 'pcCase', 'Длина видеокарты ' + gpu.specs.length + ' мм не поместится в корпус (максимум ' +
          pcCase.specs.maxGpuLength + ' мм).');
      }
    }
    if (mb && pcCase && (pcCase.specs.formFactors || []).indexOf(mb.specs.formFactor) === -1) {
      push(errors, 'pcCase', 'Корпус не поддерживает формат платы ' + mb.specs.formFactor + '.');
    }
    if (cooler && cpu) {
      if ((cooler.specs.sockets || []).indexOf(cpu.specs.socket) === -1) {
        push(errors, 'cooler', 'Кулер не поддерживает сокет ' + cpu.specs.socket + '.');
      }
      var required = cpu.specs.tdp * (REQUIREMENTS.render && (cpu.specs.unlocked ? 1.2 : 1.05));
      if (cooler.specs.tdpRating < cpu.specs.tdp * 0.85) {
        push(errors, 'cooler', 'Кулер рассчитан на ' + cooler.specs.tdpRating + ' Вт, процессору нужно ~' +
          Math.round(cpu.specs.tdp * 1.15) + ' Вт — будет перегрев.');
      } else if (cooler.specs.tdpRating < required) {
        push(warnings, 'cooler', 'Запас охлаждения небольшой: ' + cooler.specs.tdpRating + ' Вт против расчётных ' +
          Math.round(required) + ' Вт.');
      }
      if (pcCase && cooler.specs.type === 'air' && cooler.specs.height > pcCase.specs.maxCoolerHeight) {
        push(errors, 'cooler', 'Высота кулера ' + cooler.specs.height + ' мм выше допустимой для корпуса (' +
          pcCase.specs.maxCoolerHeight + ' мм).');
      }
    }
    if (psu && pcCase && psu.specs.formFactor !== pcCase.specs.psuFormFactor) {
      push(warnings, 'psu', 'Корпус рассчитан на БП формата ' + pcCase.specs.psuFormFactor +
        ', выбран блок ' + psu.specs.formFactor + ' — понадобится переходник.');
    }
    if (psu) {
      var power = ad.power(build);
      if (psu.specs.wattage < power.minimum) {
        push(errors, 'psu', 'Мощности ' + psu.specs.wattage + ' Вт мало: пиковое потребление ~' + power.peak +
          ' Вт, нужно минимум ' + power.minimum + ' Вт.');
      } else if (psu.specs.wattage < power.recommended) {
        push(warnings, 'psu', 'Рекомендуем БП от ' + power.recommended + ' Вт для стабильного питания и апгрейда.');
      }
      if (gpu && gpu.specs.recommendedPsu > psu.specs.wattage) {
        push(warnings, 'psu', 'Производитель видеокарты рекомендует БП от ' + gpu.specs.recommendedPsu + ' Вт.');
      }
    }
    if (storage && mb && storage.specs.formFactor.indexOf('M.2') === 0 && mb.specs.m2 < 1) {
      push(warnings, 'storage', 'У платы нет M.2-разъёма — выберите SATA-накопитель.');
    }
    if (storage && mb && storage.specs.formFactor.indexOf('M.2') === 0 && mb.specs.m2 < 2) {
      notes.push({ slot: 'storage', text: 'Использован единственный M.2-слот платы — расширяйте накопитель через SATA.' });
    }
    if (gpu && (gpu.specs.tdp || 0) > 280 && pcCase && (pcCase.specs.fans || '').indexOf('1 ') === 0) {
      notes.push({ slot: 'pcCase', text: 'Для горячей видеокарты добавьте вентиляторы в корпус для продува.' });
    }
    if (ram && ram.specs.type === 'DDR4' && cpu && /Ryzen 7 7800X3D|Ryzen 5 7600/.test(cpu.name)) {
      push(errors, 'ram', 'Для платформы AM5 требуется только DDR5.');
    }

    return {
      errors: errors,
      warnings: warnings,
      notes: notes,
      ok: errors.length === 0,
      power: ad.power(build),
      total: ad.buildTotal(build)
    };
  };

  /** Стоимость сборки. */
  ad.buildTotal = function (build) {
    return U.sum(Object.keys(build || {}), function (key) {
      var item = build[key];
      return item && item.price ? item.price : 0;
    });
  };
  /** Значение слота в сборке (корпус может храниться как pcCase или case). */
  function buildValue(build, slot) {
    if (slot === 'case') return build.pcCase || build['case'];
    return build[slot];
  }
  ad.buildValue = buildValue;
  /** Список слотов сборки с товарами — используется интерфейсом конфигуратора. */
  ad.buildList = function (build) {
    return ad.SLOTS.map(function (meta) {
      return { slot: meta.slot, meta: meta, product: buildValue(build, meta.slot) || null };
    });
  };
  ad.buildIsComplete = function (build) {
    return ad.SLOTS.filter(function (meta) { return meta.required; })
      .every(function (meta) { return !!buildValue(build, meta.slot); });
  };

  /* ------------------- Перенос товаров ИИ в конфигуратор ------------------- */
  /* Категория каталога -> ключ слота сборки (корпус хранится как pcCase). */
  var CATEGORY_TO_SLOT = {
    cpu: 'cpu', motherboard: 'motherboard', gpu: 'gpu', ram: 'ram',
    storage: 'storage', psu: 'psu', case: 'pcCase', cooling: 'cooler'
  };
  /* Категории, которые попадают в блок «Дополнительно» конфигуратора. */
  var EXTRA_KINDS = { monitor: 'monitor', keyboard: 'keyboard', mouse: 'mouse', headset: 'headset' };
  /* Категории, товары которых всегда являются дополнением к сборке. */
  var EXTRA_BY_CATEGORY = { monitor: 'monitor' };
  ad.CATEGORY_TO_SLOT = CATEGORY_TO_SLOT;
  ad.EXTRA_KINDS = EXTRA_KINDS;

  /** Слот сборки для товара (или null, если товар в сборку не входит). */
  ad.slotForProduct = function (product) {
    if (!product) return null;
    if (CATEGORY_TO_SLOT[product.categoryId]) return CATEGORY_TO_SLOT[product.categoryId];
    if (EXTRA_BY_CATEGORY[product.categoryId]) return EXTRA_BY_CATEGORY[product.categoryId];
    if (product.categoryId === 'peripherals') {
      var kind = (product.specs && product.specs.kind) || '';
      return EXTRA_KINDS[kind] || null;
    }
    return null;
  };

  /**
   * Преобразование списка товаров (например, из ответа ИИ) в сборку.
   * Первое упоминание товара занимает свой слот, остальные попадают в skipped,
   * чтобы покупатель мог заменить компонент вручную.
   * @param {Array<Object>} products
   * @returns {{build:Object, extras:Object, skipped:Array, total:number}}
   */
  ad.buildFromProducts = function (products) {
    var build = {}, extras = {}, skipped = [];
    (products || []).forEach(function (product) {
      if (!product) return;
      var slot = ad.slotForProduct(product);
      if (!slot) {
        skipped.push({ product: product, reason: 'не входит в сборку ПК' });
        return;
      }
      var target = ad.isExtraSlot(slot) ? extras : build;
      if (target[slot]) {
        var meta = ad.slotMeta(slot) || ad.extraMeta(slot) || { label: slot };
        skipped.push({ product: product, reason: 'слот «' + meta.label + '» уже занят' });
        return;
      }
      target[slot] = product;
    });
    var merged = Object.assign({}, build, extras);
    return {
      build: build,
      extras: extras,
      skipped: skipped,
      total: ad.buildTotal(merged),
      full: merged,
      compatible: ad.checkCompatibility(merged).ok,
      check: ad.checkCompatibility(merged)
    };
  };
  /* ------------------- Локальный (офлайн) алгоритм сборки ------------------ */
  function byPrice(list) {
    return list.slice().sort(function (a, b) { return a.price - b.price; });
  }
  ad.budgetCeiling = function () {
    return ad.SLOTS.concat(ad.EXTRA_SLOTS).reduce(function (sum, meta) {
      return sum + ad.pickerCandidates(meta.slot, meta.categoryId).reduce(function (max, product) {
        return Math.max(max, Number(product.price) || 0);
      }, 0);
    }, 0);
  };

  // Первый вариант с ценой не ниже указанной. Массив упорядочен по стоимости.
  function lowerBound(list, price) {
    var lo = 0, hi = list.length;
    while (lo < hi) {
      var mid = (lo + hi) >>> 1;
      if (list[mid].cost < price) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  function accessoryOptions(prefs, height, minimum) {
    var choices = [{cost:0, parts:{}}];
    var kinds = [];
    if (prefs.needMonitor) kinds.push('monitor');
    if (prefs.needPeripherals) kinds.push('keyboard','mouse');
    if (prefs.needHeadset) kinds.push('headset');
    var locked = prefs.locked || {};
    ad.EXTRA_SLOTS.forEach(function (meta) {
      if (locked[meta.slot] && !kinds.includes(meta.slot)) kinds.push(meta.slot);
    });
    kinds.forEach(function (kind) {
      var pool = byPrice(ad.pickerCandidates(kind, ad.extraMeta(kind).categoryId));
      if (locked[kind]) pool = pool.filter(function (p) {return p.id === locked[kind];});
      else if (kind === 'monitor') pool = pool.filter(function (p) {
        return String(p.specs.resolution).endsWith(String(height));
      });
      if (!pool.length) throw new Error('extras unavailable');
      if (!minimum) pool = pool.slice(0,1);
      var combinations = new Map();
      choices.forEach(function (item) {
        pool.forEach(function (product) {
          var cost = item.cost + product.price;
          if (!combinations.has(cost)) combinations.set(cost, {
            cost:cost, parts:Object.assign({},item.parts,{[kind]:product})
          });
        });
      });
      choices = Array.from(combinations.values());
    });
    return choices.sort(function (a,b) { return a.cost-b.cost; });
  }

  // Для узкого диапазона проверяем также более дорогие корпуса, БП и периферию.
  function fitRange(bases, extras, low, high) {
    var first = lowerBound(bases,low - extras[extras.length-1].cost);
    var match = null;
    for (var i=first; i<bases.length; i++) {
      var base = bases[i];
      if (base.cost + extras[0].cost > high) break;
      var extra = extras[lowerBound(extras, low - base.cost)];
      if (extra && extra.cost + base.cost <= high) {
        high = base.cost + extra.cost;
        match = {base:base.parts, extras:extra.parts, cost:high};
        if (high === low || extra === extras[0]) break;
      }
    }
    return match;
  }

  ad.localBuild = function (prefs) {
    prefs = Object.assign({
      budget: 600000, purpose: 'universal', resolution: '1080p',
      brandPref: 'any', cooler: 'auto',
      needMonitor: false, needPeripherals: false
    }, prefs || {});
    var budget = Math.max(0,Number(prefs.budget) || 0);
    var minimum = Math.max(0,Number(prefs.minBudget) || 0);
    var req = ad.requirementsFor(prefs.purpose);
    var weights = ad.weightsFor(prefs.purpose);
    var office = prefs.purpose === 'office';
    var target = ad.RESOLUTIONS.find(function (r) { return r.id === prefs.resolution; }) || ad.RESOLUTIONS[0];
    var height = { '1080p':1080, '1440p':1440, '4K':2160 }[target.id];
    var extras = accessoryOptions(prefs,height,minimum);
    var cheapestExtras = extras[0].cost;
    var maxExtras = extras[extras.length-1].cost;
    // Сужаем исходный набор до закреплённого товара до расчёта цены и совместимости.
    var locked = prefs.locked || {};
    function pool(slot,category) {
      var available = candidates(category || slot);
      if (!locked[slot]) return available;
      var selected = available.find(function (p) {return p.id === locked[slot];});
      if (!selected) throw new Error('locked unavailable');
      return [selected];
    }
    var boards = pool('motherboard'), memory = pool('ram');
    var disks = pool('storage').filter(function (p) { return locked.storage || capacityGb(p) >= req.storage; });
    var solid = disks.filter(function (p) { return /^SSD/i.test(p.name); });
    if (solid.length) disks = solid;
    var cards = pool('gpu').filter(function (p) { return locked.gpu || p.specs.vram >= req.vram; });
    var coolers = byPrice(pool('cooler','cooling')).filter(function (p) {
      return locked.cooler || prefs.cooler === 'auto' || p.specs.type === prefs.cooler;
    });
    var cases = byPrice(pool('case')), supplies = byPrice(pool('psu'));
    var best, cheapest, highest;
    var fpsCache = new Map();
    for (var cpu of pool('cpu')) {
      if (!locked.cpu && prefs.brandPref !== 'any' && cpu.brand.toLowerCase() !== prefs.brandPref) continue;
      for (var board of boards) {
        if (cpu.specs.socket !== board.specs.socket) continue;
        for (var gpu of (office && cpu.specs.igpu && !locked.gpu ? [null] : cards)) {
          var base = {cpu:cpu, motherboard:board};
          if (gpu) base.gpu = gpu;
          var bases = [], lowestCost = Infinity;
          for (var cooler of coolers) {
            if (!cooler.specs.sockets.includes(cpu.specs.socket) ||
                cooler.specs.tdpRating < cpu.specs.tdp * (locked.cooler ? 1 : cpu.specs.unlocked ? 1.2 : 1.05)) continue;
            base.cooler = cooler;
            var power = ad.power(base);
            for (var box of cases) {
              if (cooler.specs.type === 'liquid' &&
                  !(Number(String(box.specs.radiator).match(/\d+/)?.[0]) >= cooler.specs.radiator)) continue;
              var baseCost = cpu.price + board.price + (gpu ? gpu.price : 0) + cooler.price + box.price;
              if (!minimum && baseCost >= lowestCost) continue;
              if (!ad.checkCompatibility(Object.assign({},base,{pcCase:box})).ok) continue;
              for (var psu of supplies) {
                if (psu.specs.formFactor !== box.specs.psuFormFactor || psu.specs.wattage < power.recommended) continue;
                var cost = baseCost + psu.price;
                if (!minimum && cost >= lowestCost) break;
                bases.push({cost:cost, parts:Object.assign({},base,{pcCase:box,psu:psu})});
                lowestCost = Math.min(lowestCost,cost);
                if (!minimum) break;
              }
            }
          }
          if (!bases.length) continue;
          bases.sort(function (a,b) { return a.cost-b.cost; });
          for (var ram of memory) {
            if ((!locked.ram && ram.specs.capacity < req.ram) || ram.specs.type !== board.specs.ramType ||
                ram.specs.capacity > board.specs.maxRam || ram.specs.modules > board.specs.ramSlots) continue;
            for (var disk of disks) {
              if (/M\.2/i.test(disk.specs.formFactor) && !board.specs.m2) continue;
              var pair = ram.price + disk.price;
              var lowTotal = pair + lowestCost + cheapestExtras;
              var highTotal = pair + bases[bases.length-1].cost + maxExtras;
              var choice;
              if (lowTotal > budget) {
                if (best || (cheapest && cheapest.total <= lowTotal)) continue;
                choice = {base:bases[0].parts,extras:extras[0].parts,cost:lowTotal-pair};
              } else if (highTotal < minimum) {
                if (best || (highest && highest.total >= highTotal)) continue;
                choice = {base:bases[bases.length-1].parts,extras:extras[extras.length-1].parts,cost:highTotal-pair};
              } else {
                choice = fitRange(bases, extras, minimum-pair, budget-pair);
                if (!choice) continue;
              }
              var total = pair + choice.cost;
              var build = Object.assign({},choice.base,choice.extras,{ram:ram,storage:disk});
              var check = ad.checkCompatibility(build);
              if (!check.ok) continue;
              var gpuScore = gpu ? gpu.specs.score : 0;
              var score = office ? -total :
                weights.cpu * cpu.specs.score + weights.gpu * gpuScore +
                (weights.motherboard * board.specs.score + weights.ram * ram.specs.score +
                 weights.storage * disk.specs.score) * 0.6 -
                Math.max(0, target.minGpuScore - gpuScore) * 0.7 - check.warnings.length * 3;
              if (prefs.targetFps && chatCatalog[prefs.gameIndex]) {
                var cacheKey = [cpu.id, gpu && gpu.id, ram.id].join('/');
                if (!fpsCache.has(cacheKey)) {
                  var forecast = ad.performance(build,prefs.resolution,true);
                  var predicted = forecast && forecast.games[prefs.gameIndex];
                  fpsCache.set(cacheKey,predicted ? predicted.low : 0);
                }
                var low = fpsCache.get(cacheKey);
                // Сначала достигаем цели по нижней границе прогноза, затем минимизируем цену.
                score = Math.min(low,prefs.targetFps) - total / (budget + 1);
              }
              var option = {build:build, total:total, check:check, score:score};
              if (total < minimum) { highest = option; continue; }
              if (!cheapest || total < cheapest.total) cheapest = option;
              if (total <= budget && (!best || score > best.score ||
                  (score === best.score && total < best.total))) best = option;
            }
          }
        }
      }
    }
    var result = best || highest || cheapest;
    if (!result) throw new Error(minimum ? 'budget range' : 'no compatible build');
    var chosen = result.build;
    result.compatible = true;
    result.prefs = prefs;
    result.req = req;
    result.estimate = ad.estimate(chosen, prefs);
    result.reasons = [chosen.gpu
      ? chosen.gpu.specs.chip + ' · ' + chosen.gpu.specs.vram + ' ГБ видеопамяти.'
      : 'Для офисных задач достаточно встроенной графики.'];
    if (!office && chosen.gpu.specs.score < target.minGpuScore) {
      result.reasons.push('Для ' + target.label + ' может потребоваться снизить настройки графики.');
    }
    result.reasons.push(chosen.ram.specs.capacity + ' ГБ ОЗУ, накопитель ' + chosen.storage.specs.capacity +
      '. Остаток бюджета ' + U.money(Math.max(0, budget - result.total)) + '.');
    return result;
  };
  /* ------------------- Корректировка бюджета и апгрейд -------------------- */
  function slotCategoryId(slot) {
    if (slot === 'pcCase') return 'case';
    var meta = ad.slotMeta(slot);
    return meta ? meta.categoryId : null;
  }
  /** Название слота для сообщений (корпус хранится под ключом pcCase). */
  function slotLabel(slot) {
    if (slot === 'pcCase') return 'Корпус';
    var meta = ad.slotMeta(slot);
    return meta ? meta.label : slot;
  }
  ad.slotCategoryId = slotCategoryId;
  ad.slotLabel = slotLabel;

  /** Постепенное удешевление сборки до попадания в бюджет. */
  ad.trimToBudget = function (build, budget, prefs) {
    var reasons = [], guard = 0;
    /* Каждая замена строго снижает цену, поэтому число возможных шагов ограничено каталогом. */
    var maxSteps = db.productsAll().length + 8;
    while (ad.buildTotal(build) > budget && guard++ < maxSteps) {
      var best = null;
      ['gpu', 'cpu', 'storage', 'ram', 'cooler'].forEach(function (slot) {
        var current = build[slot];
        if (!current) return;
        candidates(slotCategoryId(slot)).forEach(function (opt) {
          if (opt.price >= current.price) return;
          var trial = Object.assign({}, build);
          trial[slot] = opt;
          if (!ad.checkCompatibility(trial).ok) return;
          var saving = current.price - opt.price;
          var loss = Math.max(1, (current.specs.score || 0) - (opt.specs.score || 0));
          var ratio = saving / loss;
          if (!best || ratio > best.ratio) best = { slot: slot, product: opt, ratio: ratio, saving: saving };
        });
      });
      if (!best) {
        if (build.monitor) { delete build.monitor; reasons.push('Монитор исключён из сборки, чтобы уложиться в бюджет.'); continue; }
        if (build.keyboard) { delete build.keyboard; reasons.push('Периферия исключена из сборки.'); continue; }
        if (build.mouse) { delete build.mouse; continue; }
        if (build.cooler && build.cpu && build.cpu.specs.tdp <= 65) {
          delete build.cooler;
          reasons.push('Использован боксовый кулер из комплекта процессора — экономия бюджета.');
          continue;
        }
        break;
      }
      build[best.slot] = best.product;
      reasons.push('Для попадания в бюджет ' + slotLabel(best.slot).toLowerCase() +
        ' заменён на ' + best.product.name + ' (−' + U.money(best.saving) + ').');
    }
    return { build: build, reasons: reasons };
  };

  /** Вложение остатка бюджета: приоритет отдан видеокарте, затем процессору. */
  ad.upgradeWithinBudget = function (build, budget, prefs) {
    var reasons = [], guard = 0;
    var order = prefs.purpose === 'office'
      ? ['storage', 'ram', 'cpu', 'cooler', 'psu', 'pcCase']
      : ['gpu', 'cpu', 'ram', 'storage', 'cooler', 'psu', 'pcCase'];
    while (guard++ < 6) {
      var total = ad.buildTotal(build), best = null;
      order.forEach(function (slot) {
        var categoryId = slotCategoryId(slot);
        var current = build[slot];
        candidates(categoryId).forEach(function (opt) {
          if (current && opt.id === current.id) return;
          var gain = (opt.specs.score || 0) - (current ? (current.specs.score || 0) : 0);
          if (gain <= 0) return;
          var delta = opt.price - (current ? current.price : 0);
          if (total + delta > budget) return;
          var trial = Object.assign({}, build);
          trial[slot] = opt;
          if (!ad.checkCompatibility(trial).ok) return;
          var efficiency = gain * 1000 / Math.max(delta, 500);
          if (!best || efficiency > best.efficiency) {
            best = { slot: slot, product: opt, efficiency: efficiency };
          }
        });
      });
      if (!best) break;
      build[best.slot] = best.product;
      reasons.push('На свободный бюджет улучшен ' + slotLabel(best.slot).toLowerCase() + ': ' + best.product.name + '.');
    }
    return { build: build, reasons: reasons };
  };
  /* ------------------------- Прогноз производительности ------------------- */
  /** Оценка FPS и уровня сборки для выбранного разрешения. */
  ad.estimate = function (build, prefs) {
    prefs = prefs || {};
    var gpuScore = build.gpu ? (build.gpu.specs.score || 0)
      : (build.cpu && build.cpu.specs.igpu ? 12 : 0);
    var cpuScore = build.cpu ? (build.cpu.specs.score || 20) : 20;
    var ram = build.ram ? build.ram.specs.capacity : 0;
    var res = prefs.resolution || '1080p';
    var factor = res === '4K' ? 0.78 : res === '1440p' ? 1.32 : 2.05;
    var offset = res === '1080p' ? 0 : 12;
    var gpuFps = Math.max(15, Math.round(gpuScore * factor - offset));
    var cpuFps = Math.round(cpuScore * (res === '1080p' ? 2.5 : 2.2));
    var fps = Math.min(gpuFps, cpuFps);
    var bottleneck = gpuFps < cpuFps ? { device: 'Видеокарта', score: gpuScore } : { device: 'Процессор', score: cpuScore };
    var level = fps >= 120 ? 'Киберспорт и AAA на максимальных настройках'
      : fps >= 80 ? 'AAA на высоких настройках'
      : fps >= 50 ? 'AAA на средних настройках'
      : fps >= 30 ? 'Офисные задачи и старые игры'
      : 'Офисные задачи и мультимедиа';
    var tags = [];
    if (prefs.purpose) {
      var meta = ad.PURPOSES.filter(function (p) { return p.id === prefs.purpose; })[0];
      if (meta) tags.push(meta.label);
    }
    if (build.gpu && (build.gpu.specs.vram || 0) >= 12) tags.push(build.gpu.specs.vram + ' ГБ видеопамяти');
    if (build.ram && ram >= 32) tags.push('Многозадачность');
    if (build.cooler && build.cooler.specs.type === 'liquid') tags.push('СЖО');
    if (build.ram && build.ram.specs.rgb) tags.push('RGB');
    var caseItem = buildValue(build, 'case');
    if (caseItem && caseItem.specs.formFactors.length === 1) tags.push('Компактная (ITX)');
    return {
      fps: fps, gpuFps: gpuFps, cpuFps: cpuFps, level: level,
      resolution: res, bottleneck: bottleneck, tags: tags,
      summary: '≈ ' + fps + ' FPS в ' + res + ' · ' + level
    };
  };

  // Ориентиры для трёх профилей 1080p, не результаты замеров на ПК пользователя.
  // Формат: CS2 Very High, Cyberpunk 2077 Ultra, Forza Horizon 5 High.
  var gameProfiles = {
    'gpu-rtx3050':[88,36,58], 'gpu-rtx4060':[155,64,90], 'gpu-rtx4060ti':[188,81,103],
    'gpu-rtx4070s':[255,115,143], 'gpu-rtx4080s':[340,155,185],
    'gpu-rx7600':[152,63,87], 'gpu-rx7800xt':[230,110,141],
    'gpu-1-029':[145,60,83], 'gpu-1-005':[185,79,98], 'gpu-1-003':[206,89,113],
    'gpu-1-004':[210,94,116], 'gpu-1-015':[262,119,145],
    'gpu-1-065':[325,151,179], 'gpu-1-001':[355,169,199]
  };
  // Модель для игр: базовый профиль GPU, коэффициенты для трёх разрешений,
  // ограничение процессора (база + баллы CPU × множитель) и потолок движка.
  var gamesCatalog = [
    ['Counter-Strike 2','Очень высокие',0,[1,.76,.43],80,3.3],
    ['Cyberpunk 2077','Ультра',1,[1,.69,.35],37,1.72],
    ['Forza Horizon 5','Высокие',2,[1,.74,.43],55,1.8],
    ['GTA V','Legacy · очень высокие',0,[1.02,.78,.49],64,2.15,187],
    ['Dota 2','Максимальные',0,[1.55,1.30,.89],83,2.35],
    ['PUBG','Высокие',0,[.91,.65,.36],58,2.1],
    ['Fortnite','Высокие · без Lumen',0,[.83,.58,.32],56,2.6],
    ['Valorant','Высокие',0,[2.65,2.18,1.39],115,5.1],
    ['Red Dead Redemption 2','Высокие',2,[.98,.69,.38],48,1.65],
    ['Ведьмак 3','Ультра',1,[1.54,1.09,.59],54,1.85],
    ['Hogwarts Legacy','Ультра',1,[.98,.70,.38],36,1.4],
    ['Far Cry 6','Ультра',2,[1.31,.94,.47],51,1.37]
  ];
  ad.performance = function (build, resolution, forChat) {
    var cpu = build.cpu && build.cpu.specs, gpu = build.gpu && build.gpu.specs;
    var memory = build.ram && build.ram.specs;
    if (!cpu || !memory || (!gpu && !cpu.igpu)) return null;
    var check = ad.checkCompatibility(build);
    if (!check.ok) return null;
    var ram = Number(memory.capacity), vram = gpu ? Number(gpu.vram) : 0;
    var tier = resolution === '4K' ? 2 : resolution === '1440p' ? 1 : 0;
    var profile = gpu && gameProfiles[build.gpu.id];
    var games = [];
    if (profile && ram >= 16) {
      (forChat ? chatCatalog : gamesCatalog).forEach(function (entry) {
        var limit = profile[entry[2]] * entry[3][tier];
        if (tier === 2 && vram <= 8 && entry[2] !== 0) limit *= .82;
        var cap = entry[6] || Infinity;
        var fps = Math.min(limit, entry[4] + cpu.score * entry[5], cap) * (memory.modules === 1 ? .9 : 1);
        games.push({name:entry[0], setting:entry[1],
          low:Math.max(1,Math.floor(fps*.80)), high:Math.min(cap,Math.ceil(fps*1.18))});
      });
    }
    var tasks = [
      ['Фото и дизайн', ram >= 32 ? 'Крупные макеты, RAW и многослойная ретушь.' :
        ram >= 16 ? 'Обработка фото и веб-макеты. Для больших PSD лучше 32 ГБ ОЗУ.' : 'Базовая ретушь. Для многослойных файлов добавьте память.'],
      ['3D и Blender', !gpu ? 'Простые модели. Для рендера сложных сцен пригодится дискретная видеокарта.' :
        ram < 32 ? 'Моделирование и небольшие сцены. Для сложных проектов стоит увеличить ОЗУ до 32 ГБ.' :
        vram >= 12 && cpu.cores >= 8 ? 'Детальные сцены и GPU-рендер. Для текстур доступно до ' + vram + ' ГБ видеопамяти.' :
        'Моделирование и рендер средних сцен. Следите за объёмом текстур и геометрии.'],
      ['Видеомонтаж', ram >= 32 && vram >= 8 && cpu.cores >= 6 ?
        'Монтаж 4K. Для тяжёлых эффектов и многокамерных проектов используйте прокси.' :
        ram >= 16 ? 'Монтаж Full HD. Для 4K используйте прокси и планируйте 32 ГБ ОЗУ.' : 'Лёгкий монтаж коротких роликов.'],
      ['Разработка', ram >= 32 && cpu.cores >= 8 ? 'Сборка крупных проектов, контейнеры и виртуальные машины.' :
        'Редактор кода, браузер и локальные проекты. Несколько виртуальных машин могут замедлить работу.']
    ];
    var notes = [];
    if (!ad.buildIsComplete(build) || !build.cooler) notes.push('Предварительная оценка. Комплект ещё не полный.');
    if (build.storage && !/^SSD/i.test(build.storage.name)) notes.push('Для загрузки игр и кэша монтажа стоит добавить SSD.');
    if (build.monitor && !String(build.monitor.specs.resolution).endsWith(['1080','1440','2160'][tier])) notes.push('Выбранное разрешение отличается от родного разрешения монитора.');
    return {games:games,tasks:tasks,notes:notes,reason:!gpu ? 'Встроенная графика подходит для повседневных задач. Для неё нет надёжной оценки FPS в этих играх.' :
      ram < 16 ? 'Для игрового прогноза нужно от 16 ГБ оперативной памяти.' : 'Для этой видеокарты пока нет игрового профиля.'};
  };

  /* --------------------- Текстовое представление сборки ------------------- */
  ad.buildSummary = function (build, opts) {
    opts = opts || {};
    var lines = [];
    ad.SLOTS.forEach(function (meta) {
      var item = buildValue(build, meta.slot);
      if (item) {
        lines.push('— ' + meta.label + ': ' + item.name + ' — ' + U.money(item.price) + ' (id: ' + item.id + ')');
      }
    });
    if (build.monitor) lines.push('— Монитор: ' + build.monitor.name + ' — ' + U.money(build.monitor.price) + ' (id: ' + build.monitor.id + ')');
    if (build.keyboard) lines.push('— Клавиатура: ' + build.keyboard.name + ' — ' + U.money(build.keyboard.price) + ' (id: ' + build.keyboard.id + ')');
    if (build.mouse) lines.push('— Мышь: ' + build.mouse.name + ' — ' + U.money(build.mouse.price) + ' (id: ' + build.mouse.id + ')');
    lines.push('ИТОГО: ' + U.money(ad.buildTotal(build)));
    return lines.join('\n');
  };
  ad.buildToSpecsTable = function (build) {
    return ad.SLOTS.filter(function (meta) { return !!build[meta.slot]; }).map(function (meta) {
      var item = build[meta.slot];
      return meta.label + ': ' + item.name;
    });
  };

  /** Компактный список товаров для промпта: id, название, цена, характеристики. */
  ad.shortlistForPrompt = function (limitPerCategory) {
    limitPerCategory = limitPerCategory || 6;
    var result = {};
    ad.SLOTS.forEach(function (meta) {
      var list = candidates(meta.categoryId).slice().sort(function (a, b) {
        return valueRatio(b, 1) - valueRatio(a, 1);
      }).slice(0, limitPerCategory);
      result[meta.slot] = list.map(function (p) {
        return {
          id: p.id,
          name: p.name.replace(/^(Процессор|Видеокарта|Материнская плата|Оперативная память|Кулер|СЖО|Блок питания|Корпус|SSD|Жёсткий диск)\s+/i, ''),
          price: p.price,
          specs: simplifySpecs(meta.slot, p.specs)
        };
      });
    });
    return result;
  };
  function simplifySpecs(slot, specs) {
    var out = {};
    var fields = {
      cpu: ['socket', 'cores', 'threads', 'tdp', 'igpu', 'score'],
      motherboard: ['socket', 'chipset', 'formFactor', 'ramType', 'ramSlots', 'm2'],
      gpu: ['chip', 'vram', 'tdp', 'length', 'recommendedPsu', 'score'],
      ram: ['type', 'capacity', 'modules', 'speed'],
      storage: ['interface', 'capacity', 'formFactor', 'read'],
      psu: ['wattage', 'efficiency', 'formFactor'],
      pcCase: ['formFactors', 'maxGpuLength', 'maxCoolerHeight', 'psuFormFactor'],
      cooler: ['type', 'sockets', 'tdpRating', 'height', 'radiator'],
      monitor: ['diagonal', 'resolution', 'refresh'],
      keyboard: ['kind', 'connection'],
      mouse: ['kind', 'dpi']
    }[slot] || Object.keys(specs || {});
    fields.forEach(function (f) { if (specs[f] !== undefined) out[f] = specs[f]; });
    return out;
  }
  /* ---------------------- ИИ-подбор через OpenRouter ---------------------- */
  var BUILD_SYSTEM_PROMPT = [
    'Ты — инженер-консультант интернет-магазина комплектующих ByteStore.',
    'Подбирай конфигурацию ПК СТРОГО из предложенного списка товаров shortlist по их id.',
    'Жёсткие правила совместимости: сокет процессора = сокет материнской платы;',
    'тип памяти (DDR4/DDR5) совпадает с платой; количество модулей не больше числа слотов;',
    'форм-фактор платы поддерживается корпусом; длина видеокарты не больше maxGpuLength;',
    'высота воздушного кулера не больше maxCoolerHeight; мощность БП не меньше пикового',
    'потребления с запасом 25–30 %; кулер поддерживает сокет и TDP процессора.',
    'Уложись в бюджет пользователя и не превышай его.',
    'Ответ верни ТОЛЬКО в формате JSON без markdown и пояснений:',
    '{"slots":{"cpu":"id","motherboard":"id","gpu":"id","ram":"id","storage":"id","psu":"id","pcCase":"id","cooler":"id"},',
    '"summary":"описание сборки на 2–4 предложения простым языком",',
    '"reasons":["обоснование выбора 1","обоснование выбора 2","обоснование выбора 3"],',
    '"fps":"ожидаемая производительность, например: 1080p ~120 FPS в киберспорте",',
    '"upgrade":"что логично улучшить в будущем"}'
  ].join('\n');

  function purposeLabel(id) {
    var meta = ad.PURPOSES.filter(function (p) { return p.id === id; })[0];
    return meta ? meta.label + ' (' + meta.id + ')' : id;
  }
  function resolutionLabel(id) {
    var meta = ad.RESOLUTIONS.filter(function (r) { return r.id === id; })[0];
    return meta ? meta.label : id;
  }
  ad.buildUserPrompt = function (prefs, local) {
    var lines = [];
    lines.push('Задача покупателя:');
    lines.push('- бюджет: ' + U.money(prefs.budget));
    lines.push('- назначение: ' + purposeLabel(prefs.purpose));
    lines.push('- целевое разрешение: ' + resolutionLabel(prefs.resolution));
    lines.push('- предпочтение по процессору: ' + (prefs.brandPref === 'any' ? 'без предпочтений' : prefs.brandPref));
    lines.push('- охлаждение: ' + (prefs.cooler === 'liquid' ? 'жидкостное' : prefs.cooler === 'air' ? 'воздушное' : 'на усмотрение эксперта'));
    lines.push('- нужен монитор: ' + (prefs.needMonitor ? 'да' : 'нет') + ', периферия: ' + (prefs.needPeripherals ? 'да' : 'нет'));
    lines.push('');
    lines.push('Черновая сборка встроенного экспертного движка ByteStore (можно изменить, если найдёшь вариант лучше):');
    lines.push(ad.buildSummary(local.build));
    lines.push('Пиковое потребление: ' + local.check.power.peak + ' Вт, рекомендуется БП от ' + local.check.power.recommended + ' Вт.');
    lines.push('');
    lines.push('Доступные товары магазина (shortlist, выбирай только эти id):');
    lines.push(JSON.stringify(ad.shortlistForPrompt(4)));
    lines.push('');
    lines.push('Подбери оптимальную сборку и верни JSON по заданной схеме.');
    return lines.join('\n');
  };
  /**
   * Сборка с участием ИИ. Если ключ или сеть недоступны — возвращает результат
   * встроенного движка (source: 'local'), поэтому демонстрация всегда работает.
   */
  ad.aiBuild = function (prefs, options) {
    var local;
    try { local = ad.localBuild(prefs); } catch (error) { return Promise.reject(error); }
    function localResult(warning) {
      return {
        ok: true, source: 'local',
        build: local.build, reasons: local.reasons, comment: null,
        estimate: local.estimate, check: local.check,
        total: local.total, warning: warning || null, model: null
      };
    }
    /* Конфигуратор запрашивает мгновенный детерминированный подбор без ожидания сети. */
    if ((options && options.fast) || (prefs.locked && Object.keys(prefs.locked).length)) return Promise.resolve(localResult());
    if (!BS.ai.configured()) return Promise.resolve(localResult(BS.ai.status().label));
    return BS.ai.chat([
      { role: 'system', content: BUILD_SYSTEM_PROMPT },
      { role: 'user', content: ad.buildUserPrompt(prefs, local) }
    ], { json: true, maxTokens: 650, timeout: 16000 }).then(function (res) {
      if (!res.ok) return localResult(res.message);
      var parsed = U.extractJson(res.content);
      if (!parsed || !parsed.slots) {
        return localResult('ИИ вернул ответ в неожиданном формате — применён встроенный алгоритм');
      }
      var aiBuild = {}, repairs = [];
      Object.keys(parsed.slots).forEach(function (slot) {
        var product = db.product(parsed.slots[slot]);
        if (!product || !db.inStock(product)) return;
        if (slot === 'case') slot = 'pcCase';
        var categoryId = ad.slotCategoryId(slot);
        if (!categoryId || product.categoryId !== categoryId) return;
        aiBuild[slot] = product;
      });
      ad.SLOTS.forEach(function (meta) {
        if (meta.required && !aiBuild[meta.slot] && local.build[meta.slot]) {
          aiBuild[meta.slot] = local.build[meta.slot];
        }
      });
      /* Авторемонт: слоты с нарушением совместимости заменяем локальными */
      var check = ad.checkCompatibility(aiBuild), guard = 0;
      while (!check.ok && guard++ < 8) {
        var failedSlot = check.errors[0].slot;
        if (local.build[failedSlot]) aiBuild[failedSlot] = local.build[failedSlot];
        else delete aiBuild[failedSlot];
        repairs.push(failedSlot);
        check = ad.checkCompatibility(aiBuild);
      }
      var budget = Math.max(150000, Number(prefs.budget) || 600000);
      if (ad.buildTotal(aiBuild) > budget) {
        aiBuild = ad.trimToBudget(aiBuild, budget, prefs).build;
        repairs.push('budget');
      } else {
        aiBuild = ad.upgradeWithinBudget(aiBuild, budget, prefs).build;
      }
      check = ad.checkCompatibility(aiBuild);
      ['monitor','keyboard','mouse','headset'].forEach(function (key) {
        if (local.build[key]) aiBuild[key] = local.build[key];
      });
      check = ad.checkCompatibility(aiBuild);
      if (!check.ok || !ad.buildIsComplete(aiBuild) || ad.buildTotal(aiBuild) > prefs.budget || ad.buildTotal(aiBuild) < (prefs.minBudget || 0) ||
          (prefs.purpose !== 'office' && !aiBuild.gpu) ||
          (prefs.brandPref && prefs.brandPref !== 'any' && aiBuild.cpu.brand.toLowerCase() !== prefs.brandPref) ||
          (prefs.cooler && prefs.cooler !== 'auto' && (!aiBuild.cooler || aiBuild.cooler.specs.type !== prefs.cooler))) {
        return localResult('Ответ модели не прошёл проверку условий подбора.');
      }
      var reasons = Array.isArray(parsed.reasons) ? parsed.reasons.slice(0, 6) : [];
      if (!reasons.length) reasons = local.reasons.slice(0, 3);
      if (repairs.length) {
        reasons.push('Автопроверка совместимости ByteStore скорректировала сборку: ' +
          repairs.length + ' ' + U.plural(repairs.length, 'позиция', 'позиции', 'позиций') + '.');
      }
      return {
        ok: true, source: 'ai',
        build: aiBuild, reasons: reasons,
        comment: parsed.summary || '',
        fps: parsed.fps || '', upgrade: parsed.upgrade || '',
        estimate: ad.estimate(aiBuild, prefs),
        check: check, total: ad.buildTotal(aiBuild),
        warning: null, model: res.model, ms: res.ms, repairs: repairs
      };
    });
  };
  /* --------------------------- ИИ-бот поддержки --------------------------- */
  var INTENTS = [
    { id: 'greeting', re: /(^|\s)(привет|здравствуй|здравствуйте|добрый (день|вечер|утро)|доброго дня|хай|hello|hi)([\s!,.]|$)/i },
    { id: 'thanks', re: /(спасибо|благодар|thanks)/i },
    { id: 'delivery', re: /(доставк|курьер|самовывоз|привезут|срок.*(доставки|заказ)|почт)/i },
    { id: 'payment', re: /(оплат|(?:^|\s)карт(?:ой|е)|рассрочк|сбп|наличн|платёж|платеж|чек)/i },
    { id: 'warranty', re: /(гаранти|возврат|обмен|брак|сервис|починит|ремонт)/i },
    { id: 'order', re: /(заказ|статус|где мой|трек|номер заказа|отслеж)/i },
    { id: 'promo', re: /(промокод|скидк|акци|купон|дешевле|распродаж)/i },
    { id: 'contact', re: /(телефон|адрес|связаться|поддержк|менеджер|магазин наход)/i },
    { id: 'hours', re: /(график работы|время работы|работаете|режим работы|выходн)/i },
    { id: 'build', re: /(собер|сборк|конфигурат|подбер|подобрать|собрать пк|какой пк|компьютер за|гейминг|(?:2\s*[kк]|1440p?).*(?:игр|гейм)|(?:игр|гейм).*(?:2\s*[kк]|1440p?))/i },
    { id: 'compat', re: /(совместим|подойд[её]т|встанет ли|хватит ли|влезет|поддерживает ли)/i },
    { id: 'compare', re: /(лучше|быстрее|или|сравн|что выбрать)/i },
    { id: 'price', re: /(сколько стоит|цена|стоимость|по цене)/i }
  ];
  var CATEGORY_KEYWORDS = [
    { id: 'gpu', re: /(видеокарт|gpu|rtx|radeon|geforce|видео)/i },
    { id: 'cpu', re: /(процессор|cpu|ryzen|intel|core i[3579]|r[357] |i5|i7|i9)/i },
    { id: 'motherboard', re: /(материнс|материнк|мат\.? плат|плата|lga|am5|am4|чипсет)/i },
    { id: 'ram', re: /(оператив|озу|рам|ram|ddr[45]|память)/i },
    { id: 'storage', re: /(ssd|накопител|винчестер|hdd|nvme|диск|терабайт)/i },
    { id: 'psu', re: /(блок питания|бп(?:\s|$|\?)|psu|ватт|watt|питани)/i },
    { id: 'case', re: /(корпус|case|миди|башн)/i },
    { id: 'cooling', re: /(кулер|охлажд|сжо|водянк|башн[яю]|вентилятор)/i },
    { id: 'monitor', re: /(монитор|дисплей|экран|1440p|4k|full hd|гц)/i },
    { id: 'peripherals', re: /(клавиатур|мыш|гарнитур|наушник|перифери|коврик)/i },
    { id: 'prebuilt', re: /(готовый пк|готовая сборк|игровой пк|собранн)/i }
  ];
  ad.detectIntent = function (text) {
    var message = String(text || '').trim();
    var question = message.replace(/^(?:привет|здравствуйте|добрый (?:день|вечер)|хай|hello|hi)[\s!,.]+/i,'');
    if (question) message = question;
    if (/сравни|что лучше|разниц|отлич/i.test(message) && /rtx|rx\s*\d|gtx|ryzen|core i/i.test(message)) return 'compare';
    if (/собер|собрать|сборк[ауи]|(?:^|\s)пк\s+(?:для|за|до|на)|компьютер (?:для|за|до)/i.test(message) &&
        !/совместим|подойд[её]т|готов[ау]/i.test(message)) return 'build';
    if (/подбер|подобрать/i.test(message) && ad.extractCategory(message) && !/пк|компьютер/i.test(message)) return 'search';
    for (var i = 0; i < INTENTS.length; i++) {
      if (INTENTS[i].re.test(message)) return INTENTS[i].id;
    }
    return 'search';
  };
  /** Извлечение бюджета из текста: «до 700 тысяч», «600000», «за 700к», «1,2 млн». */
  ad.extractBudget = function (text) {
    var message = U.norm(text).replace(/\s+/g, ' ')
      .replace(/(?:rtx|gtx|rx|ryzen\s*\d|i[3579]-?|core i[3579]-?)\s*\d{4,5}[a-z]*/gi, ' ');
    message = message.replace(/полтора\s+(?=лям|миллион|млн|лимон)/g,'1,5 ');
    var millions = message.match(/(\d+(?:[.,]\d+)?)\s*(млн|миллион|лям|лимон|[кk]{2})/);
    if (millions) {
      return Math.round(parseFloat(String(millions[1]).replace(',', '.')) * 1000000);
    }
    if (/(?:^|\s)(?:лям|миллион|лимон)(?:а|ов)?(?:$|\s|[.,?!])/.test(message)) return 1000000;
    // Не принимаем номер модели, разрешение экрана или частоту за цену.
    var thousands = message.match(/(?:^|[^\d])(\d{2,4})\s*(?:тыс|тыщ|косар|[кk](?![a-zа-я]))/);
    if (thousands) return Number(thousands[1]) * 1000;
    var full = message.match(/(?:^|\D)(\d{1,3}(?:[ .]\d{3}){1,2}|\d{5,7})(?!\d|[a-z])/);
    if (full) return Number(full[1].replace(/[ .]/g, ''));
    if (/^\d{2,3}$/.test(message.trim())) return Number(message) * 1000;
    var short = message.match(/(?:^|до |за |бюджет *)(\d{2,3})(?:$| (?:на |для |тенге|₸))/);
    return short ? Number(short[1]) * 1000 : null;
  };
  ad.extractCategory = function (text) {
    for (var i = 0; i < CATEGORY_KEYWORDS.length; i++) {
      if (CATEGORY_KEYWORDS[i].re.test(text)) return CATEGORY_KEYWORDS[i].id;
    }
    return null;
  };

  /** Определение задачи ПК по свободному тексту («собери ПК для игр и стрима»). */
  ad.guessPurpose = function (text) {
    var t = U.norm(text);
    if (/стрим|монтаж|obs|ютуб/.test(t)) return 'stream';
    if (/рендер|blender|(?:^|\W)3d|нейросет|нейрон|моделир|инженер/.test(t)) return 'render';
    if (/офис|учеб|документ|бухгалт|мультимедиа|браузер/.test(t)) return 'office';
    if (/игр|гейм|fps|cs2|дот[аеу]|dota|pubg|gta|rdr|fortnite|пабг|танк|шутер|гта|valorant|фортнайт/.test(t)) return 'gaming';
    return 'universal';
  };

  /** Определение целевого разрешения по тексту и бюджету. */
  ad.guessResolution = function (text, budget) {
    var t = U.norm(text);
    if (/(?:^|\D)4\s*[kк](?![kк])|2160|uhd/.test(t)) return '4K';
    if (/1440|(?:^|\D)2\s*[kк](?![kк])|qhd/.test(t)) return '1440p';
    if (/1080|full hd|fhd/.test(t)) return '1080p';
    if (budget >= 1400000) return '4K';
    if (budget >= 700000) return '1440p';
    return '1080p';
  };

  /** Слоты дополнительных устройств (не входят в обязательную сборку). */
  ad.EXTRA_SLOTS = [
    { slot: 'monitor', categoryId: 'monitor', label: 'Монитор', icon: 'monitor' },
    { slot: 'keyboard', categoryId: 'peripherals', label: 'Клавиатура', icon: 'keyboard' },
    { slot: 'mouse', categoryId: 'peripherals', label: 'Мышь', icon: 'keyboard' },
    { slot: 'headset', categoryId: 'peripherals', label: 'Гарнитура', icon: 'headset' }
  ];
  ad.extraMeta = function (slot) {
    return ad.EXTRA_SLOTS.filter(function (item) { return item.slot === slot; })[0] || null;
  };
  ad.isExtraSlot = function (slot) { return !!ad.extraMeta(slot); };
  /** Кандидаты для пикера: для периферии фильтруем по типу устройства. */
  ad.pickerCandidates = function (slot, categoryId) {
    var list = candidates(categoryId);
    if (slot === 'keyboard' || slot === 'mouse' || slot === 'headset') {
      list = list.filter(function (product) {
        return (product.specs && product.specs.kind) === slot;
      });
    }
    return list;
  };
  // При замене исключаем старую деталь. Отсутствие видеокарты пока допустимо.
  ad.canInstall = function (build,slot,product) {
    if (!product || product.stock <= 0 || (product.status && product.status !== 'active')) return false;
    if (ad.isExtraSlot(slot)) return true;
    var trial = Object.assign({},build,{[slot]:product});
    var cpu = trial.cpu, cooler = trial.cooler, box = trial.pcCase, psu = trial.psu;
    if (ad.checkCompatibility(trial).errors.some(function (e) {
      return e.slot !== 'gpu' || !!trial.gpu;
    })) return false;
    if (cooler && box && cooler.specs.type === 'air' && cooler.specs.height > box.specs.maxCoolerHeight) return false;
    if (cpu && cooler && cooler.specs.tdpRating < cpu.specs.tdp) return false;
    if (psu && box && psu.specs.formFactor !== box.specs.psuFormFactor) return false;
    if (psu && trial.gpu && psu.specs.wattage < trial.gpu.specs.recommendedPsu) return false;
    // Даже до выбора платы у процессора, памяти и корпуса должна быть общая платформа.
    var boards = trial.motherboard ? [trial.motherboard] : candidates('motherboard');
    return boards.some(function (p) {
      var b = p.specs, ram = trial.ram && trial.ram.specs;
      return (!cpu || cpu.specs.socket === b.socket) &&
        (!ram || (ram.type === b.ramType && ram.modules <= b.ramSlots && ram.capacity <= b.maxRam)) &&
        (!cooler || (cooler.specs.sockets || []).includes(b.socket)) &&
        (!box || (box.specs.formFactors || []).includes(b.formFactor)) &&
        (!trial.storage || !/M\.2/i.test(trial.storage.specs.formFactor) || b.m2 > 0);
    });
  };

  /**
   * Поиск товаров, упомянутых в тексте (для карточек и переноса в конфигуратор).
   * Сначала пытаемся найти id товара, затем — наиболее длинное совпадение названия.
   * Результат отсортирован по порядку упоминания в ответе ИИ.
   */
  ad.productsFromText = function (text, limit) {
    var norm = U.norm(text);
    var ids = Array.from(norm.matchAll(/\[\s*id\s*:\s*([a-z0-9_-]+)\s*\]/gi),function (m) {return m[1];});
    var result = ids.length ? db.productsByIds(Array.from(new Set(ids))) :
      db.productsAll().filter(function (p) {
        return norm.includes(U.norm(p.name));
      }).sort(function (a,b) {return b.name.length-a.name.length;}).filter(function (p,i,all) {
        return !all.slice(0,i).some(function (q) { return q.name.startsWith(p.name); });
      });
    return limit ? result.slice(0,limit) : result;
  };

  ad.chatBundle = function (products) {
    var mapped = ad.buildFromProducts(products);
    return !mapped.skipped.length && mapped.compatible && ad.buildIsComplete(mapped.full) &&
      mapped.full.cooler && products.every(function (p) {return db.inStock(p);}) ? mapped : null;
  };
  ad.cleanChat = function (text) {
    return String(text).replace(/\[\s*id\s*:[^\]\n]*(?:\]|$)\s*/gi,'');
  };

  /** Офлайн-ответ бота: работает без ключа ИИ и без интернета. */
  function chatPrefs(text, prior) {
    var prefs = Object.assign({brandPref:'any',cooler:'auto',purpose:'universal'},prior);
    var t = U.norm(text), purpose = ad.guessPurpose(t);
    var fpsMatch = t.match(/(\d{1,4})\s*(?:fps|фпс)/);
    var index = chatGame(t);
    if (index >= 0) prefs.gameIndex = index;
    if (fpsMatch) prefs.targetFps = Number(fpsMatch[1]);
    var budget = ad.extractBudget(t.replace(/\d+\s*(?:fps|фпс)/g,' '));
    var bounds = t.match(/от\s+([\d., ]+(?:к|k|тыс[а-я.]*|млн|лям[а-я]*)?)\s+до\s+(.+)/);
    if (bounds && ad.extractBudget(bounds[2])) {
      prefs.minBudget = ad.extractBudget(bounds[1].trim()) || 0;
      prefs.budget = ad.extractBudget(bounds[2]);
    } else if (budget) {
      prefs.budget = budget;
      prefs.minBudget = 0;
    }
    else if (/дешевле|подешевле|бюджетнее/.test(t) && prefs.total) prefs.budget = Math.floor(prefs.total * .9 / 1000) * 1000;
    if (budget) prefs.unlimited = false;
    if (unlimitedBudget(t) || (!prefs.budget && prefs.targetFps && prefs.gameIndex >= 0)) {
      prefs.budget = ad.budgetCeiling();
      prefs.minBudget = 0;
      prefs.unlimited = true;
    }
    if (prefs.gameIndex >= 0) purpose = 'gaming';
    if (purpose !== 'universal' || /универсал/.test(t)) prefs.purpose = purpose;
    if (/(?:^|\D)[24]\s*[kк](?![kк])|2160|1440|1080|uhd|qhd|full hd|fhd/.test(t)) prefs.fixedResolution = ad.guessResolution(t);
    prefs.resolution = prefs.fixedResolution || (prefs.targetFps ? (prior && prior.resolution || '1080p') : ad.guessResolution('',prefs.budget));
    if (/intel|интел/.test(t)) prefs.brandPref = 'intel';
    else if (/amd|ryzen|амд|райзен/.test(t)) prefs.brandPref = 'amd';
    else if (/любой бренд|без разницы/.test(t)) prefs.brandPref = 'any';
    if (/без сжо|воздуш/.test(t)) prefs.cooler = 'air';
    else if (/сжо|водян|жидкост/.test(t)) prefs.cooler = 'liquid';
    function option(key, pattern) {
      if (pattern.test(t)) prefs[key] = !new RegExp('(?:без|убери|исключи|не нужен|не надо) (?:' + pattern.source + ')|(?:' + pattern.source + ')[а-я]* не').test(t);
    }
    option('needMonitor',/монитор/);
    option('needPeripherals',/клавиатур|мыш|перифери/);
    option('needHeadset',/гарнитур|наушник/);
    if (prefs.minBudget > prefs.budget && !bounds) prefs.minBudget = 0;
    delete prefs.total;
    return prefs;
  }

  ad.localChat = function (text, prefs) {
    var intent = prefs ? 'build' : ad.detectIntent(text);
    var category = ad.extractCategory(text);
    var budget = ad.extractBudget(text);
    var settings = db.settings();
    var user = BS.auth && BS.auth.user ? BS.auth.user() : null;
    var products = [], content;

    function catalogReply(title) {
      // Сначала ищем конкретные модели, чтобы не подменять их хитами категории.
      var models = U.norm(text).replace(/\d{5,7}\s*(?:₸|тг|тенге)?/g, function (part) { return Number(part.trim()) === budget || /₸|тг|тенге/.test(part) ? ' ' : part; }).match(/(?:^|\D)\d{4,5}(?:\s*(?:ti|super|xt|x3d|kf|f))?(?!\d)/g) || [];
      if (category === 'gpu' || category === 'cpu') {
        var requested = models.map(function (x) { return x.replace(/^[^\d]|\s/g,''); })
          .filter(function (x) { return !/^(1080|1440|2160)$/.test(x); });
        if (requested.length) {
          products = candidates(category).filter(function (p) {
            var model = U.norm(p.specs.chip || p.name).replace(/\s/g,'');
            return (!budget || p.price <= budget) && requested.some(function (x) { return model.includes(x); });
          }).sort(function (a,b) { return a.price - b.price; });
          if (!products.length) {
            content = 'Указанной модели нет в наличии с такими условиями. Уточните модель или бюджет.';
            return;
          }
          var details = products.map(function (p) {
            return '**' + p.name + '** — ' + U.money(p.price) + '\n' + p.key.join(' · ');
          });
          if (products.length > 1 && intent === 'compare') {
            var top = products.reduce(function (a,b) { return a.specs.score > b.specs.score ? a : b; });
            details.push('По оценке каталога производительнее ' + top.name + '. Разница с самым доступным вариантом — ' +
              U.money(top.price - products[0].price) + '.');
          }
          content = details.join('\n\n');
          return;
        }
      }
      var kind = category === 'peripherals' ? (/мыш/i.test(text) ? 'mouse' : /клавиатур/i.test(text) ?
        'keyboard' : /наушник|гарнитур/i.test(text) ? 'headset' : '') : '';
      var query = db.query({ category: category, kind:kind, max: budget, sort: category ? 'popular' : 'rating', perPage: 3 });
      products = category ? query.items : db.recommended(3);
      if (!products.length && category && budget) {
        /* Бюджет не покрывает категорию — показываем самые доступные варианты */
        var cheapest = db.query({ category: category, kind:kind, sort: 'price-asc', perPage: 3 }).items;
        if (cheapest.length) {
          products = cheapest;
          var catInfo = db.category(category);
          content = 'В бюджет ' + U.money(budget) + ' пока не попадает ни одна позиция из категории «' +
            (catInfo ? catInfo.name : category) + '». Вот самые доступные варианты:\n' +
            cheapest.map(function (p) {
              return '- **' + p.name + '** — ' + U.money(p.price);
            }).join('\n') +
            '\n\nМогу увеличить бюджет или предложить замену — скажите, для каких задач собираете ПК.';
          return;
        }
      }
      if (!products.length) {
        content = 'По вашему запросу ничего не нашлось. Уточните категорию или увеличите бюджет — либо соберите ПК ' +
          'в [ИИ-конфигураторе](configurator.html), он подберёт совместимые детали автоматически.';
        return;
      }
      var cat = category ? db.category(category) : null;
      var lines = [title || ('Вот что могу предложить' + (cat ? ' из категории «' + cat.name + '»' : '') +
        (budget ? ' до ' + U.money(budget) : '') + ':')];
      products.forEach(function (p) {
        lines.push('- **' + p.name + '** — ' + U.money(p.price) + ' · ' + (p.key || []).join(', ') +
          (db.inStock(p) ? '' : ' · _нет в наличии_'));
      });
      lines.push('');
      lines.push('Скажите, для каких задач собираете ПК — подберу конфигурацию целиком.');
      content = lines.join('\n');
    }

    /* Не подставляем случайные товары в ответ на нераспознанный или чужой теме запрос. */
    if (!category && (intent === 'search' || intent === 'compare' || intent === 'price')) {
      return {
        content: 'Я консультирую по компьютерным комплектующим ByteStore. Уточните товар или категорию — ' +
          'например, процессор, видеокарту или оперативную память.',
        products: [], intent: 'out_of_scope', source: 'local', category: null
      };
    }

    switch (intent) {
      case 'greeting':
        content = 'Здравствуйте' + (user ? ', ' + BS.auth.firstName() : '') + '! 👋\n\n' +
          'Я ИИ-ассистент ByteStore. Помогу:\n' +
          '- подобрать комплектующие или собрать ПК под бюджет;\n' +
          '- проверить совместимость деталей (сокет, DDR4/DDR5, мощность БП);\n' +
          '- рассказать про доставку, оплату, гарантию и статус заказа.\n\n' +
          'Напишите задачу и бюджет, например: «собери игровой ПК за 700 000 ₸ для 1440p».';
        break;
      case 'thanks':
        content = 'Рад помочь! Если появятся вопросы по сборке или заказу — пишите в любое время. 🚀';
        break;
      case 'delivery':
        content = '**Доставка ByteStore**\n' +
          '- Курьер до двери: 1 день по Алматы и Астане, 2–4 дня по Казахстану.\n' +
          '- Пункты выдачи: срок 2–4 дня.\n' +
          '- Экспресс по Алматы: в день заказа при оформлении до 15:00.\n' +
          '- Стоимость: ' + U.money(settings.deliveryCost) + ', бесплатно при заказе от ' +
          U.money(settings.freeDeliveryFrom) + '.\n' +
          '- Готовые сборки привозим собранными и протестированными.\n\n' +
          'Отследить заказ можно в [личном кабинете](account.html).';
        break;
      case 'payment':
        content = 'При оформлении доступны карта, Единый QR, рассрочка и оплата при получении. Выберите способ в [корзине](cart.html) после нажатия «Оформить заказ».';
        break;
      case 'warranty':
        content = '**Гарантия и возврат**\n' +
          '- Официальная гарантия производителя: 1–3 года, на сборки ByteStore — 3 года.\n' +
          '- 14 дней на возврат товара без объяснения причин (при сохранении упаковки).\n' +
          '- При браке диагностика бесплатная, далее замена или ремонт.\n' +
          '- Сервисный центр: ' + U.APP.address + ', работает ' + U.APP.workHours + '.\n' +
          'Телефон поддержки: ' + U.APP.phone + '.';
        break;
      case 'promo':
        content = '**Действующие промокоды**\n' + db.promos(true).map(function (p) {
          return '- `' + p.code + '` — ' + p.description + ' (минимальная сумма ' + U.money(p.min) + ')';
        }).join('\n') + '\n\nПромокод вводится в корзине при оформлении. Скидки не суммируются.';
        break;
      case 'order':
        if (user) {
          var orders = db.orders({ userId: user.id, limit: 3 });
          if (!orders.length) {
            content = 'В вашем аккаунте пока нет заказов. Каталог комплектующих — [catalog.html](catalog.html): ' +
              'оформление занимает две минуты.';
          } else {
            var orderLines = ['**Ваши последние заказы**'];
            orders.forEach(function (o) {
              var status = (db.ORDER_STATUS[o.status] || {}).label || o.status;
              orderLines.push('- ' + o.number + ' от ' + U.date(o.createdAt) + ' — ' + U.money(o.total) +
                ' · статус: **' + status + '**');
            });
            orderLines.push('');
            orderLines.push('Состав заказа и история — в [личном кабинете](account.html). ' +
              'Если заказ задерживается, позвоните: ' + U.APP.phone + '.');
            content = orderLines.join('\n');
          }
        } else {
          content = 'Чтобы показать статус заказа, [войдите в аккаунт](login.html) — я вижу только ваши заказы.\n\n' +
            'Номер заказа есть в письме и SMS после оформления (формат BS-00000). Телефон: ' + U.APP.phone + '.';
        }
        break;
      case 'contact':
        content = '**Как с нами связаться**\n' +
          '- Телефон: ' + U.APP.phone + ' (' + U.APP.workHours + ')\n' +
          '- E-mail: ' + U.APP.email + '\n' +
          '- Магазин: ' + U.APP.address + '\n' +
          '- Живой чат с инженером — прямо здесь.';
        break;
      case 'hours':
        content = 'Мы работаем ' + U.APP.workHours + '.\n' +
          'Заказы через сайт принимаются круглосуточно, звонок менеджера — на следующий рабочий день до 12:00.';
        break;
      case 'build':
        prefs = prefs || chatPrefs(text);
        budget = prefs.budget;
        if (!budget) {
          content = 'Сколько готовы потратить на ПК? Можно написать, например, «750к» или «1,2 млн».';
          break;
        }
        var purpose = prefs.purpose, resolution = prefs.resolution;
        try {
          var built = ad.localBuild(prefs);
        } catch (error) {
          content = 'В наличии нет полного комплекта под эти условия. Попробуйте сменить бренд процессора, охлаждение или убрать дополнительные устройства.';
          break;
        }
        if (built.total > budget || built.total < prefs.minBudget) {
          content = 'С выбранными условиями не нашёл сборку в этом диапазоне. Расчётный вариант стоит **' +
            U.money(built.total) + '**. Попробуйте изменить бюджет или требования к комплектующим.';
          break;
        }
        var purposeMeta = ad.PURPOSES.filter(function (item) { return item.id === purpose; })[0] || {};
        var rows = ad.buildList(built.build).filter(function (row) { return row.product; });
        products = rows.map(function (row) { return row.product; })
          .concat([built.build.monitor, built.build.keyboard, built.build.mouse, built.build.headset].filter(Boolean));
        prefs.total = built.total;
        var ceiling = ad.budgetCeiling();
        var buildLines = ['**' + U.money(built.total) + '**' + (prefs.unlimited ? '' : ' из ' + U.money(budget)) + ' · ' +
          (purposeMeta.label || 'Универсальный ПК') + ', ' + resolution + '.'];
        if (prefs.gameIndex >= 0) {
          var perf = ad.performance(built.build,resolution,true);
          var prediction = perf && perf.games[prefs.gameIndex];
          if (prediction) buildLines.unshift('**' + prediction.name + '** · ' + resolution + ' · ' + prediction.setting +
            (prefs.gameIndex >= gamesCatalog.length ? '. Примерная оценка по похожим играм ' : '. Оценка ') + prediction.low + '–' + prediction.high + ' FPS. ' +
            (!prefs.targetFps ? 'Фактическая частота кадров зависит от сцены.' : prediction.low >= prefs.targetFps ? 'Выбрал экономичный вариант под цель ' + prefs.targetFps + ' FPS. Возможны просадки.' :
              'Нижняя граница ниже цели ' + prefs.targetFps + ' FPS. Попробуйте снизить настройки.'));
        }
        if (budget > ceiling) buildLines.push('Даже самые дорогие детали и периферия по одной позиции из каждой категории стоят в сумме ' + U.money(ceiling) + '.');
        products.forEach(function (p) { buildLines.push('- ' + p.name + ' — ' + U.money(p.price)); });
        buildLines.push('Можете спросить «сколько FPS в GTA 5?» или попросить вариант дешевле.');
        content = buildLines.join('\n');
        break;
      case 'compat':
        content = 'Проверяю совместимость по четырём правилам:\n' +
          '- **сокет** процессора и материнской платы (LGA1700, AM4, AM5);\n' +
          '- **тип памяти**: DDR4 или DDR5, число модулей и слотов;\n' +
          '- **мощность БП** с запасом 25–30 % от пикового потребления;\n' +
          '- **габариты**: длина видеокарты и высота кулера относительно корпуса.\n\n' +
          'Соберите конфигурацию в [ручном режиме конфигуратора](configurator.html) — несовместимые детали подсветятся сразу.';
        break;
      case 'compare':
        catalogReply('Вот подходящие варианты, сравнил их по цене и характеристикам:');
        break;
      case 'price':
        catalogReply(budget ? 'Подобрал варианты до ' + U.money(budget) + ':' : 'Нашёл подходящие товары:');
        break;
      default:
        catalogReply(null);

    }
    return { content: content, products: products, intent: intent, source: 'local', context: prefs, category: category };
  };

  /** Системный промпт бота: каталог и правила магазина в контексте. */
  ad.chatSystemPrompt = function () {
    var settings = db.settings();
    var catalogLines = [];
    db.categories().forEach(function (cat) {
      var items = db.byCategory(cat.id).slice().sort(function (a, b) { return b.sales - a.sales; }).slice(0, 3);
      if (!items.length) return;
      catalogLines.push(cat.name + ': ' + items.map(function (p) {
        return p.name + ' — ' + U.money(p.price) + ' [id: ' + p.id + ']' +
          (p.stock > 0 ? '' : ' (нет в наличии)');
      }).join('; '));
    });
    var custom = settings.ai.systemPrompt ? '\nДополнительные указания магазина: ' + settings.ai.systemPrompt : '';
    return [
      'Ты — ИИ-консультант интернет-магазина компьютерных комплектующих ByteStore.',
      'Отвечай на русском языке дружелюбно и предельно кратко: обычно 2–4 предложения, максимум 3 пункта списка.',
      'Не перечисляй больше 2 товаров и не повторяй карточки товаров длинным текстом.',
      'Сборку ПК предлагай только если покупатель прямо просит собрать или подобрать компьютер.',
      'Рекомендуй ТОЛЬКО товары из каталога ниже и указывай их точные названия и цены.',
      'Если товара нет в каталоге — предложи ближайший аналог из списка.',
      'Учитывай совместимость: сокет CPU и платы, DDR4 или DDR5, мощность БП, габариты корпуса.',
      'Если спрашивают про сборку — уточни бюджет и задачи, затем предложи конфигурацию.',
      'Когда предлагаешь конкретный ПК, перечисли ВСЕ комплектующие и указывай id каждой позиции ' +
        'в формате [id: xxx] — по ним покупатель сможет перенести сборку в конфигуратор.',
      'Не выдумывай характеристики: используй только данные каталога.',
      'Доставка: ' + U.money(settings.deliveryCost) + ', бесплатно от ' + U.money(settings.freeDeliveryFrom) +
        '. Гарантия до 3 лет. Телефон поддержки: ' + U.APP.phone + '.',
      'Каталог магазина:',
      catalogLines.join('\n'),
      'Промокоды: ' + db.promos(true).map(function (p) { return p.code + ' (' + p.description + ')'; }).join(', '),
      custom
    ].join('\n');
  };

  // Порядок соответствует gamesCatalog.
  var gameAliases = [/cs\s*2|кс\s*2|counter.strike/, /киберпанк|cyberpunk/, /форза|forza/,
    /гта|gta/, /дот[аеуы]|dota/, /пабг|пубг|pubg/, /форта?найт|fortnite/, /валорант|valorant/,
    /рдр|rdr|red dead/, /ведьмак|witcher/, /хогвартс|hogwarts/, /фар край|far cry/];

  // Отдельные профили для чата. Последние поля — индекс похожей нагрузки и
  // поправка к оценке. Это экстраполяция, а не результаты замеров.
  var chatGames = [
    ['Minecraft Java',/minecraft|майнкрафт|майн(?:а|е|у)?(?:\s|$)/,4,.86,'Без шейдеров'],
    ['Roblox',/roblox|роблокс/,7,.65,'Высокие',240],
    ['Rust',/(?:^|\s)(?:rust|раст[аеу]?)(?:\s|$|[?!,])/,5,.74],
    ['Apex Legends',/apex|апекс/,5,1.19,'Высокие',300],
    ['Call of Duty: Warzone',/warzone|варзон|вар зон|ворзон|варзун/,5,.77],
    ['Escape from Tarkov',/tarkov|тарков|\beft\b/,5,.63],
    ['League of Legends',/league of legends|лига легенд|лигу легенд|\blol\b|(?:^|\s)лол(?:\s|$)/,4,1.16],
    ['Overwatch 2',/overwatch|овервотч|оверватч|овервач/,0,1.32],
    ['Rainbow Six Siege',/rainbow six|радуг[ауе]|рейнбоу|рейнбов|\br6s?\b/,0,1.51],
    ['World of Tanks / Мир танков',/world of tanks|мир[ае]? танков|танк[иах]|\bwot\b/,2,1.45],
    ['War Thunder',/war thunder|вар тандер|вартандер/,2,1.44],
    ['World of Warcraft',/world of warcraft|варкрафт|\bwow\b/,0,.78],
    ['Genshin Impact',/genshin|геншин/,2,1.21,'Высокие',60],
    ['Elden Ring',/elden ring|элден|элдэн/,8,.92,'Высокие',60],
    ['Baldur’s Gate 3',/baldur|балдур|\bbg\s*3\b/,8,1.06],
    ['S.T.A.L.K.E.R. 2',/s\.?t\.?a\.?l\.?k\.?e\.?r|сталкер/,1,.76],
    ['The Last of Us Part I',/the last of us|ласт оф ас|одни из нас|\btlou\b/,1,1.02],
    ['God of War',/god of war|год оф вар|бог войны/,8,1.03],
    ['Alan Wake 2',/alan wake|алан[а]? (?:вейк|уэйк)/,1,.71],
    ['Black Myth: Wukong',/wukong|вукун|вуконг|black myth/,1,.84],
    ['Helldivers 2',/helldivers|хелл?дайвер/,8,.79],
    ['Battlefield 2042',/battlefield\s*2042|батлфилд\s*2042|bf\s*2042/,5,.83],
    ['Battlefield 6',/battlefield\s*6|батлфилд\s*6|bf\s*6\b/,5,.72],
    ['Forza Motorsport',/forza motorsport|форза моторспорт/,2,.71],
    ['Need for Speed Unbound',/nfs\s*unbound|need for speed unbound|нфс анбаунд/,2,.94],
    ['Euro Truck Simulator 2',/euro truck|евро трак|етс\s*2|ets\s*2/,3,.96],
    ['The Sims 4',/sims\s*4|симс/,3,1.18],
    ['Terraria',/terraria|террари/,4,1,'Стандартные',60],
    ['Palworld',/palworld|палворлд/,8,.82],
    ['Path of Exile 2',/path of exile\s*2|poe\s*2|пое\s*2/,8,.88],
    ['Diablo IV',/diablo\s*(?:iv|4)|диабло\s*4/,2,1.08],
    ['Marvel Rivals',/marvel rivals|марвел райвалс/,5,.68],
    ['DayZ',/day\s*z|дейз|дайз/,5,.94],
    ['Dead by Daylight',/dead by daylight|дбд|\bdbd\b/,2,1.04,'Высокие',120],
    ['GTA V Enhanced',/gta\s*(?:5|v)?\s*enhanced|гта\s*5?\s*энханс/,8,.93],
    ['Dying Light 2',/dying light\s*2|даинг лайт\s*2/,8,.91]
  ];
  var chatCatalog = gamesCatalog.concat(chatGames.map(function (game) {
    var base = gamesCatalog[game[2]], k = game[3];
    return [game[0],game[4] || 'Высокие',base[2],base[3].map(function (v) {return v*k;}),
      base[4]*k,base[5]*k,game[5]];
  }));
  function chatGame(t) {
    var extra = chatGames.findIndex(function (g) { return g[1].test(t); });
    return extra < 0 ? gameAliases.findIndex(function (re) { return re.test(t); }) : gamesCatalog.length+extra;
  }

  function pcReply(t,prev,game) {
    function reply(content, context, products) { return {content:content,context:context,products:products || []}; }
    if (/что такое|для чего нужен|за что отвечает|зачем нуж|объясни/.test(t)) {
      var definitions = {
        cpu:'Процессор выполняет команды программ. В играх он рассчитывает логику и готовит кадры для видеокарты. При замене проверьте сокет и поддержку модели в BIOS платы.',
        gpu:'Видеокарта формирует изображение и ускоряет 3D-рендер. Для игр смотрите на FPS в нужном разрешении, для 3D важен ещё и объём видеопамяти.',
        ram:'Оперативная память (ОЗУ) хранит данные запущенных программ, пока ПК включён. Для учёбы обычно хватает 16 ГБ. Для монтажа, игр со стримом и больших проектов я бы выбрал 32 ГБ.',
        motherboard:'Материнская плата соединяет компоненты ПК. От неё зависят совместимые процессоры, тип памяти и количество разъёмов для дисков.',
        storage:'Накопитель хранит систему, игры и файлы после выключения компьютера. SSD ускоряет загрузку программ. Для нескольких больших игр я бы начал с 1 ТБ.',
        psu:'Блок питания преобразует напряжение сети для комплектующих. При выборе проверьте мощность с запасом и разъёмы для видеокарты.',
        cooling:'Кулер отводит тепло от процессора. Важно проверить крепление для сокета, высоту под корпус и допустимую тепловую нагрузку.'
      };
      var definition = definitions[ad.extractCategory(t)];
      if (definition) return reply(definition);
      if (/fps|фпс/.test(t)) return reply('FPS — число кадров в секунду. Чем оно выше и стабильнее, тем плавнее движение. В конфигураторе можно сравнить оценку для Full HD, 1440p и 4K.');
    }
    if (/как (?:мне )?(?:собрать|пользоваться конфигурат)|где конфи|как работает подбор/.test(t))
      return reply('Откройте [конфигуратор](configurator.html). Выберите детали вручную или задайте диапазон бюджета и нажмите «Подобрать сборку». Любую предложенную деталь можно заменить. Под параметрами видны итог и возможные конфликты.');
    if (/как (?:войти|зарегистрир)|забыл пароль|где хранится аккаунт/.test(t))
      return reply('Нажмите «Войти» в шапке сайта. Для регистрации придумайте логин и пароль. Аккаунт хранится в этом браузере. Если очистить данные сайта, войти в него снова не получится.');
    if (/ddr\s*[45]/.test(t) && /разниц|отлич|или|вместо|лучше/.test(t))
      return reply('DDR4 и DDR5 требуют разных слотов. Сначала проверьте тип памяти у конкретной платы. Для новой сборки с AM5 нужна DDR5. Если сохраняете плату с DDR4, ищите комплект DDR4 и проверьте лимит объёма.');
    if (/ssd|ссд|hdd/.test(t) && /зачем|разниц|отлич|или|лучше/.test(t))
      return reply('Для системы, программ и игр я бы выбрал SSD. Для архива подойдёт HDD. Перед покупкой NVMe проверьте, есть ли на плате свободный слот M.2 с поддержкой PCIe.');
    var chipset = t.match(/[abhxz]\d{3}e?/);
    if (chipset && /совмест|встанет|подойд|поддерж|работать|потянет/.test(t)) {
      var cpu = candidates('cpu').find(function (p) {
        var code = p.name.match(/\d{4,5}[a-z0-9]*/i);
        return code && new RegExp('(?:^|\\D)' + code[0] + '(?![a-z0-9])','i').test(t);
      });
      var board = candidates('motherboard').find(function (p) { return p.specs.chipset.toLowerCase() === chipset[0]; });
      if (!cpu || !board) return reply('Не смог сопоставить обе детали с каталогом. Укажите модель процессора и чипсет платы, например «подойдёт Ryzen 5 7600 к B650?»');
      var socket = board.specs.socket;
      return reply(cpu.name + ' использует ' + cpu.specs.socket + ', плата на ' + board.specs.chipset + ' — ' + socket +
        (socket === cpu.specs.socket ? '. Сокет подходит. Проверьте список поддерживаемых процессоров и версию BIOS у производителя платы.' : '. Сокеты разные, эти детали несовместимы.'));
    }
    var upgrade = /апгрейд|что (?:лучше )?(?:заменить|улучшить|обновить)|как улучшить/.test(t);
    var power = /(?:какой|хватит|сколько|нужен).*(?:бп|блок питани|ватт|потребля)|(?:бп|блок питани).*хватит/.test(t);
    var resolution = /(?:^|\D)[24]\s*[kк](?![kк])|2160|1440|1080|uhd|qhd|full hd|fhd/.test(t);
    var task = /blender|блендер|3d|моделир/.test(t) ? 1 : /монтаж/.test(t) ? 2 : /фотошоп|дизайн|график[иуа]|photoshop/.test(t) ? 0 : /программир|разработк/.test(t) ? 3 : -1;
    var fps = /фпс|fps|потянет|пойд[её]т|способен|справится/.test(t) || (game >= 0 && !ad.extractBudget(t)) ||
      (prev && prev.forecast && resolution && !ad.extractBudget(t)) || (task >= 0 && /хватит|подойд|норм|как насч/.test(t));
    var check = /проверь.*сборк|совместим.*(?:сборк|мои детал)/.test(t);
    if (!upgrade && !power && !fps && !check) return;
    var manual = !prev || !prev.ids || !prev.ids.length || /мо[йяею]|текущ|конфигуратор/.test(t);
    var ids = manual ? Object.values(U.storage.get('manual-build',{}) || {}) : prev.ids;
    var build = ad.buildFromProducts(db.productsByIds(ids)).full;
    if (!build.cpu || (!check && !build.gpu && !build.cpu.specs.igpu))
      return reply('Для оценки выберите процессор и видеокарту в [конфигураторе](configurator.html) или попросите меня собрать ПК, например «собери для игр до 800к».',prev);
    var compat = ad.checkCompatibility(build);
    if (!compat.ok) return reply(compat.errors.map(function (e) { return e.text; }).join(' '),prev);
    if (check) return reply('У выбранных деталей конфликтов не вижу.' + (ad.buildIsComplete(build) ? '' : ' Сборка ещё не полная.'),prev);
    var label = manual ? 'В конфигураторе' : 'В предложенной сборке';
    if (power) {
      var watts = ad.power(build);
      var limit = t.match(/(\d{3,4})\s*(?:вт|ватт|w)/);
      return reply(label + ' расчётный пик около ' + watts.peak + ' Вт. С запасом рекомендую БП от **' + watts.recommended + ' Вт**.' +
        (limit ? (Number(limit[1]) >= watts.recommended ? ' Ваш вариант проходит по мощности.' : ' Указанная мощность ниже рекомендации.') : ''),prev);
    }
    if (upgrade) {
      var slot = build.ram && build.ram.specs.capacity < 32 && build.motherboard ? 'ram' : 'gpu';
      var budget = ad.extractBudget(t);
      var next = candidates(slot).filter(function (p) {
        return (!budget || p.price <= budget) && (slot === 'ram' ? p.specs.capacity >= 32 :
          !build.gpu || p.specs.score > build.gpu.specs.score * 1.15) &&
          ad.checkCompatibility(Object.assign({},build,{[slot]:p})).ok;
      }).sort(function (a,b) { return a.price-b.price; })[0];
      return next ? reply(label + (slot === 'ram' ? ' я бы заменил комплект памяти для работы с крупными проектами.' :
        ' для роста FPS я бы начал с видеокарты.') + ' Подходит по выбранным деталям:',prev,[next]) :
        reply('Среди доступных вариантов не вижу подходящей замены с заметным приростом. Уточните, в какой игре или программе не хватает скорости.',prev);
    }
    var context = Object.assign({},manual ? U.storage.get('cfg-prefs',{}) : prev,{forecast:true});
    if (resolution) context.resolution = ad.guessResolution(t);
    var res = context.resolution || '1080p';
    var report = ad.performance(build,res,true);
    if (!report) return reply('Для оценки нужны совместимые процессор, графика и оперативная память. Добавьте недостающие детали в [конфигураторе](configurator.html).',context);
    if (task >= 0) return reply(report.tasks[task].join(' — '),context);
    if (!report.games.length) return reply(report.reason,context);
    if (game < 0 && !resolution && /(?:фпс|fps)\s+в\s+|(?:потянет|пойдёт)\s+(?:ли\s+)?(?:игру\s+)?[a-z]/.test(t))
      return reply('Для этой игры у меня пока нет профиля FPS. Есть оценки для ' + report.games.map(function(g){ return g.name; }).join(', ') + '.',context);
    if (game < 0 && prev) game = prev.forecast ? prev.game : prev.gameIndex;
    context.game = game;
    var games = report.games[game] ? [report.games[game]] : report.games.slice(0,3);
    return reply(label + ' при **' + res + '** без трассировки лучей ориентировочно:\n' +
      games.map(function (g) { return g.name + ' (' + g.setting + ') — **' + g.low + '–' + g.high + ' FPS**'; }).join('\n') +
      (game >= gamesCatalog.length ? '\nПриблизительная оценка по похожим играм. Реальный FPS зависит от сцены и версии игры.' : '\nЭто расчётная оценка. Реальный FPS зависит от сцены и версии игры.'),context);
  }

  /**
   * Ответ ИИ-бота. При ошибке или отсутствии ключа возвращает офлайн-ответ.
   * @param {string} message сообщение пользователя
   * @param {Array<{role:string,content:string}>} history история диалога
   */
  function unlimitedBudget(t) {
    return /без (?:лимит|ограничени)|(?:лимит|ограничени|бюджет).{0,24}(?:нет|не огранич|любой|не важ)|любой бюджет|денег сколько угодно/.test(t);
  }

  function localReply(message, history) {
    var t = U.norm(message);
    var last = (history || []).slice().reverse().find(function (item) { return item.role === 'assistant'; });
    var prev = last && last.context;
    if (/^(?:привет(?:ик)?|здравствуй(?:те)?|добрый (?:день|вечер)|хай|hello|hi|ку|здарова)[\s!.,?👋]*$/u.test(t))
      return {ok:true,intent:'greeting',content:'Привет! Во что хотите играть или для каких задач нужен компьютер?',products:[],source:'local'};
    var game = chatGame(t);
    var follow = prev && !prev.catalog && /^(?:а |давай |лучше |тогда |теперь |поменяй |сделай |пересчитай |можно |хочу )*(?:от |до |за |на |с |без |убери |добавь |бюджет|\d|intel|amd|ryzen|сжо|full hd|qhd|для |офис|игр|стрим|монтаж|рендер|воздуш|подешевле|дешевле|бюджетнее|лям|полтора)/.test(t);
    var explicit = !/как (?:мне )?собрать|(?:потянет|хватит|подойд)/.test(t) && /собер|собрат|какой комп(?:ьютер)? взять|сделай сборк|подбери (?:мне )?(?:компьютер|пк|сборк)|(?:пк|компьютер) (?:за|до|для)/.test(t);
    var target = /\d+\s*(?:фпс|fps)/.test(t) && (game >= 0 || (prev && prev.gameIndex >= 0)) &&
      !/сколько|хватит ли|выдаст ли|будет ли/.test(t);
    var whole = /вс[её] сразу|целиком|всю сборку|все комплектующие|полную (?:сборку|конфигурацию)|только (?:проц|одн)|весь (?:пк|комп)|все детали/.test(t);
    if (whole) {
      var earlier = (history || []).slice().reverse();
      var saved = earlier.find(function (h) { return h.context && h.context.budget && !h.context.catalog; });
      var asked = earlier.find(function (h) { return h.role === 'user' && ad.extractBudget(h.content); });
      prev = saved ? saved.context : asked ? chatPrefs(asked.content) : prev;
    }
    if (whole || (game >= 0 && !/сколько|потянет|пойд[её]т|хватит ли|выдаст ли/.test(t) &&
      (/комп|системник|пк|подбери|собер|хочу играть/.test(t) || ad.extractBudget(t) || (prev && !prev.budget && !prev.catalog)))) explicit = true;
    var repeat = /(?:такой|такую|то же|так же)/.test(t) && explicit;
    var carry = prev && !prev.catalog && (whole || repeat || target || unlimitedBudget(t) || follow);
    if (target || unlimitedBudget(t)) explicit = true;
    if (carry && game < 0 && prev.forecast && prev.game >= 0 && target) prev = Object.assign({},prev,{gameIndex:prev.game});
    var answer = !explicit && pcReply(t,prev,game);
    if (answer) return Promise.resolve(Object.assign({ok:true,source:'local',intent:'advice',products:[]},answer));
    if (prev && prev.catalog && !explicit && !ad.extractCategory(t) &&
        /^(?:а |давай |тогда )*(?:подешевле|дешевле|до \d|за \d|\d)/.test(t)) {
      var newLimit = ad.extractBudget(t) || prev.cheapest - 1;
      if (!ad.extractBudget(t) && prev.isLowest)
        return Promise.resolve({ok:true,source:'local',intent:'search',context:prev,products:[],
          content:'Самый доступный вариант в этой категории уже в подборке — ' + prev.lowestName + ' за ' + U.money(prev.cheapest) + '.'});
      message = prev.catalog + ' до ' + newLimit + ' ₸';
    }
    var buildRequest = explicit || follow || (ad.extractBudget(t) && /(?:^|\s)(?:пк|комп|компьютер|системник)(?:\s|$)/.test(t));
    var fallback = ad.localChat(message, buildRequest ? chatPrefs(message,carry ? prev : null) : null);
    if (fallback.intent === 'build') {
      fallback.context.ids = fallback.products.map(function (p) { return p.id; });
      return Promise.resolve(Object.assign({ok:true},fallback));
    }
    if (fallback.category && fallback.products.length) {
      var terms = {gpu:'видеокарта', cpu:'процессор', motherboard:'материнская плата', ram:'ОЗУ',
        storage:'SSD', psu:'блок питания', case:'корпус', cooling:'кулер', monitor:'монитор',
        peripherals:/мыш/i.test(message) ? 'мышь' : /клавиатур/i.test(message) ? 'клавиатура' :
          /наушник|гарнитур/i.test(message) ? 'гарнитура' : 'периферия'};
      fallback.context = {catalog:terms[fallback.category],cheapest:Math.min.apply(null,fallback.products.map(function(p){return p.price;}))};
      var lowest = byPrice(candidates(fallback.category))[0];
      if (lowest && lowest.price === fallback.context.cheapest) {
        fallback.context.isLowest = true;
        fallback.context.lowestName = lowest.name;
      }

    }
    return Promise.resolve(Object.assign({ok:true},fallback));
  }

  ad.askChat = async function (message, history, onText) {
    var local = await localReply(message,history);
    if (local.intent === 'build' && !local.products.length) return local;
    // Сведения о заказах и аккаунтах остаются в браузере.
    if (!BS.ai || !BS.ai.configured() || /^(greeting|thanks|order|promo|contact|hours|payment|delivery|warranty)$/.test(local.intent) ||
        /парол|аккаунт|регистрац|sk-or-|@/i.test(message)) return local;
    var fixed = local.intent === 'build' || (local.intent === 'advice' && local.context && local.context.forecast);
    var prompt = fixed ?
      'Ты консультант ByteStore. На русском объясни выбор или ограничение в одном коротком предложении. Расчёт магазина показан ниже и будет выведен автоматически. Не повторяй список, цены и FPS. Не предлагай другие товары и не спрашивай бюджет.' :
      ad.chatSystemPrompt();
    var messages = [{role:'system',content:prompt}];
    (history || []).slice(-6).forEach(function (item) {
      if ((item.role === 'user' || item.role === 'assistant') && !/заказ|парол|аккаунт|sk-or-|@/i.test(item.content))
        messages.push({role:item.role,content:String(item.content).slice(0,600)});
    });
    if (fixed || local.intent === 'advice' || local.category)
      messages.push({role:'system',content:'Сведения магазина для текущего ответа. Используй эти данные как источник фактов:\n' + local.content.slice(0,1800)});
    messages.push({role:'user',content:message});
    var prefix = fixed ? local.content + '\n\n' : '';
    // Готовый расчёт магазина показываем сразу, не дожидаясь модели.
    if (onText && fixed) onText(local.content);
    var res = await BS.ai.chat(messages,{maxTokens:800,temperature:0.25,
      onText:onText && function (text) { onText(prefix + ad.cleanChat(text)); }});
    if (!res.ok) return Object.assign(local,{warning:res.message});
    db.track('chat',{label:local.intent,value:res.usage ? res.usage.total_tokens : 0});
    var explanation = ad.cleanChat(res.content).trim();
    var products = local.products;
    var listed = ad.productsFromText(res.content);
    var bundle = listed.length >= 6 && ad.chatBundle(listed);
    if (fixed) {
      // Модель комментирует расчёт, но не меняет список и итог магазина.
      if (listed.length || /₸|тенге|процессор:|видеокарта:|уточните бюджет|укажите бюджет/i.test(explanation))
        return local;
    } else if (bundle) {
      products = listed;
      explanation = '**Сборка за ' + U.money(bundle.total) + '**\n' +
        listed.map(function (p) {return '- ' + p.name + ' — ' + U.money(p.price);}).join('\n');
      local.context = {budget:bundle.total,total:bundle.total,ids:listed.map(function (p) {return p.id;}),
        purpose:'gaming',resolution:ad.guessResolution(message,bundle.total),brandPref:'any',cooler:'auto'};
    } else if (listed.length >= 4 || /(?:полная сборка|полная конфигурация|материнская плата:)/i.test(explanation)) {
      return Object.assign(local,{products:[],content:'Не удалось проверить все детали. Напишите «Собери ПК до 800к» со своим бюджетом, и я подберу совместимый комплект.'});
    } else if (listed.length) products = listed;
    return Object.assign({},local,{content:prefix + explanation,products:products,
      source:'ai',model:res.model,ms:res.ms});
  };

  /* --------------------------- Энергопотребление -------------------------- */
  /** Оценка потребляемой мощности сборки и рекомендуемого блока питания. */
  ad.power = function (build) {
    var cpu = build.cpu && build.cpu.specs ? build.cpu.specs : {};
    var gpu = build.gpu && build.gpu.specs ? build.gpu.specs : {};
    var cooler = build.cooler && build.cooler.specs ? build.cooler.specs : {};
    var cpuPower = (cpu.tdp || 65) * (cpu.unlocked ? 1.35 : 1.1);
    var gpuPower = gpu.tdp || 0;
    var base = 45 + (cooler.type === 'liquid' ? 12 : 6) + 10;
    var peak = cpuPower + gpuPower + base;
    var recommendedPsu = gpu.recommendedPsu || 0;
    var need = Math.max(peak * 1.3, recommendedPsu * 1.05);
    return {
      cpu: Math.round(cpuPower),
      gpu: Math.round(gpuPower),
      base: base,
      peak: Math.round(peak),
      recommended: Math.ceil(need / 50) * 50,
      minimum: Math.ceil(peak * 1.05 / 50) * 50
    };
  };
})();
