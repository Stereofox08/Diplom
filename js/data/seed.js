/* ==========================================================================
   ByteStore — Стартовые данные: категории, каталог, промокоды, демо-заказы
   Загружается перед store.js. Фактические записи БД создаёт BS.db.init().
   ========================================================================== */
(function () {
  'use strict';

  var BS = (window.BS = window.BS || {});
  var seed = (BS.seed = {});

  /* ------------------------------ Категории ------------------------------- */
  /* slot — роль комплектующего в ИИ-конфигураторе (null = не участвует)      */
  seed.categories = [
    { id: 'cpu', name: 'Процессоры', icon: 'cpu', emoji: '🧠', color: '#22d3ee', color2: '#6366f1', slot: 'cpu', order: 1, description: 'Центральные процессоры Intel и AMD для игр, работы и стриминга.' },
    { id: 'motherboard', name: 'Материнские платы', icon: 'grid', emoji: '▦', color: '#38bdf8', color2: '#8b5cf6', slot: 'motherboard', order: 2, description: 'Платы на чипсетах Intel и AMD с Wi-Fi, PCIe 5.0 и разгоном.' },
    { id: 'gpu', name: 'Видеокарты', icon: 'gpu', emoji: '🎮', color: '#8b5cf6', color2: '#22d3ee', slot: 'gpu', order: 3, description: 'Дискретная графика NVIDIA GeForce и AMD Radeon для любых задач.' },
    { id: 'ram', name: 'Оперативная память', icon: 'memory', emoji: '🧩', color: '#34d399', color2: '#22d3ee', slot: 'ram', order: 4, description: 'Комплекты DDR5 и DDR4 с высокими частотами и подсветкой RGB.' },
    { id: 'storage', name: 'Накопители SSD и HDD', icon: 'database', emoji: '💾', color: '#fbbf24', color2: '#f59e0b', slot: 'storage', order: 5, description: 'NVMe-накопители и жёсткие диски для системы и архивов.' },
    { id: 'psu', name: 'Блоки питания', icon: 'zap', emoji: '🔌', color: '#f472b6', color2: '#8b5cf6', slot: 'psu', order: 6, description: 'Блоки питания 80 PLUS Bronze/Gold с модульными кабелями.' },
    { id: 'case', name: 'Корпуса', icon: 'box', emoji: '🗄️', color: '#60a5fa', color2: '#8b5cf6', slot: 'case', order: 7, description: 'Корпуса с продуманной продуваемостью и стеклянными панелями.' },
    { id: 'cooling', name: 'Охлаждение', icon: 'wind', emoji: '❄️', color: '#67e8f9', color2: '#3b82f6', slot: 'cooler', order: 8, description: 'Воздушные кулеры и системы жидкостного охлаждения.' },
    { id: 'monitor', name: 'Мониторы', icon: 'monitor', emoji: '🖥️', color: '#a78bfa', color2: '#22d3ee', slot: null, order: 9, description: 'Мониторы 1080p, 2K и 4K с высокой частотой обновления.' },
    { id: 'peripherals', name: 'Периферия', icon: 'keyboard', emoji: '⌨️', color: '#fdba74', color2: '#f43f5e', slot: null, order: 10, description: 'Клавиатуры, мыши, гарнитуры и аксессуары для рабочего места.' },
    { id: 'prebuilt', name: 'Готовые сборки', icon: 'package', emoji: '🖳', color: '#22c55e', color2: '#22d3ee', slot: null, order: 11, description: 'Собранные, протестированные и готовые к работе ПК ByteStore.' }
  ];

  /* -------------------------------- Товары -------------------------------- */
  /* Компактный формат записи товара (разворачивается в объект в store.js):
     [0] id            [1] название        [2] категория      [3] бренд
     [4] цена          [5] старая цена     [6] закупка        [7] остаток
     [8] рейтинг       [9] число отзывов   [10] продажи       [11] бейджи
     [12] ключевые характеристики (чипами на карточке)        [13] specs
     [14] описание                                                            */
  seed.catalogRevision = 2;
  seed.previousPrices = {"cpu-i3-14100f":52990,"cpu-i5-12400f":75990,"cpu-i5-14400f":105990,"cpu-i7-14700kf":240990,"cpu-r5-5600":63990,"cpu-r5-7600":128990,"cpu-r7-7800x3d":296990,"mb-h610m":35990,"mb-b760m-d4":72990,"mb-b550m":47990,"mb-b650m-d5":89990,"mb-b760-tuf":133990,"mb-x670e":217990,"gpu-rtx3050":122990,"gpu-rtx4060":195990,"gpu-rtx4060ti":268990,"gpu-rtx4070s":419990,"gpu-rtx4080s":783990,"gpu-rx7600":167990,"gpu-rx7800xt":447990,"ram-fury-ddr4-16":27990,"ram-fury-ddr4-32":52990,"ram-fury-ddr5-16":40990,"ram-trident-ddr5-32":89990,"ram-xpg-ddr5-32":97990,"ram-vengeance-ddr5-64":150990,"ssd-samsung-980-500":24990,"ssd-kingston-nv2-1tb":38990,"ssd-990pro-1tb":72990,"ssd-wd-sn850x-2tb":128990,"ssd-crucial-bx500-1tb":35990,"hdd-toshiba-p300-2tb":32990,"psu-cv650":33990,"psu-cx750":47990,"psu-rm850x":100990,"psu-vertex1000":139990,"psu-sfx600":61990,"case-nx200":19990,"case-4000d":55990,"case-nzxt-h5":72990,"case-nr200":58990,"case-eclipse-p500":83990,"case-matx-q300":33990,"cool-pure-slim":17990,"cool-tf120":30990,"cool-d15":86990,"cool-lt520":41990,"cool-kraken-360":184990,"mon-lg-24-fhd":55990,"mon-aoc-24-180":89990,"mon-msi-27-2k":184990,"mon-samsung-32-4k":503990,"kb-logitech-g213":23990,"kb-hyperx-alloy":49990,"mouse-g102":13990,"mouse-deathadder":16990,"headset-cloud2":49990,"pc-start":363990,"pc-gaming-pro":671990,"pc-ultimate-4k":1567990};
  seed.rawProducts = [
    ["cpu-i3-14100f","Процессор Intel Core i3-14100F","cpu","Intel",56490,0,45757,38,4.4,27,214,["Хит бюджета"],["LGA1700","4 ядра / 8 потоков"],{"socket":"LGA1700","cores":4,"threads":8,"base":"3.5 ГГц","boost":"4.7 ГГц","tdp":58,"ram":"DDR4/DDR5","igpu":false,"score":34},"Доступный 4-ядерный процессор для офисных и домашних сборок. Низкое тепловыделение, официальная гарантия и честная производительность в повседневных задачах."],
    ["cpu-i5-12400f","Процессор Intel Core i5-12400F","cpu","Intel",66890,0,54181,44,4.7,68,356,["Выбор покупателей"],["LGA1700","6 ядер / 12 потоков"],{"socket":"LGA1700","cores":6,"threads":12,"base":"2.5 ГГц","boost":"4.4 ГГц","tdp":65,"ram":"DDR4/DDR5","igpu":false,"score":47},"Народный 6-ядерник: уверенно тянет киберспортивные дисциплины, работу с документами и монтаж Full HD. Отличная пара для видеокарт уровня RTX 4060."],
    ["cpu-i5-14400f","Процессор Intel Core i5-14400F","cpu","Intel",77990,0,63172,31,4.8,54,231,["Хит"],["LGA1700","10 ядер / 16 потоков"],{"socket":"LGA1700","cores":10,"threads":16,"base":"2.5 ГГц","boost":"4.7 ГГц","tdp":65,"ram":"DDR4/DDR5","igpu":false,"score":58},"Гибридная архитектура 6P + 4E: лучший баланс цены и производительности для игр в 1440p и многозадачной работы."],
    ["cpu-i7-14700kf","Процессор Intel Core i7-14700KF","cpu","Intel",189990,0,153892,12,4.9,41,118,["Для стрима"],["LGA1700","20 ядер / 28 потоков"],{"socket":"LGA1700","cores":20,"threads":28,"base":"3.4 ГГц","boost":"5.6 ГГц","tdp":125,"ram":"DDR4/DDR5","igpu":false,"unlocked":true,"score":86},"Флагман для стриминга, рендера и 4K-гейминга. Разблокированный множитель позволяет выжать максимум при серьёзном охлаждении."],
    ["cpu-r5-5600","Процессор AMD Ryzen 5 5600","cpu","AMD",65400,0,52974,52,4.7,92,402,["Хит"],["AM4","6 ядер / 12 потоков"],{"socket":"AM4","cores":6,"threads":12,"base":"3.5 ГГц","boost":"4.4 ГГц","tdp":65,"ram":"DDR4","igpu":false,"score":46},"Лучший бюджетный игровой выбор на платформе AM4: холодный, тихий и очень отзывчивый в играх."],
    ["cpu-r5-7600","Процессор AMD Ryzen 5 7600","cpu","AMD",95370,0,77250,24,4.8,37,149,["DDR5","Есть графика"],["AM5","6 ядер / 12 потоков"],{"socket":"AM5","cores":6,"threads":12,"base":"3.8 ГГц","boost":"5.1 ГГц","tdp":65,"ram":"DDR5","igpu":true,"score":62},"Современная платформа AM5 с поддержкой DDR5 и встроенной графикой Radeon: апгрейд-путь на годы вперёд."],
    ["cpu-r7-7800x3d","Процессор AMD Ryzen 7 7800X3D","cpu","AMD",157990,0,127972,8,5,63,96,["Топ для игр"],["AM5","3D V-Cache 96 МБ"],{"socket":"AM5","cores":8,"threads":16,"base":"4.2 ГГц","boost":"5.0 ГГц","tdp":120,"ram":"DDR5","igpu":true,"vcache":"96 МБ","score":94},"Король игровой производительности благодаря 3D V-Cache: снимает любые ограничения по процессору на годы вперёд."],

    ["mb-h610m","Материнская плата MSI PRO H610M-E DDR4","motherboard","MSI",32660,0,26455,41,4.3,34,187,["Бюджет"],["LGA1700","mATX · DDR4"],{"socket":"LGA1700","chipset":"H610","formFactor":"mATX","ramType":"DDR4","ramSlots":2,"maxRam":64,"m2":1,"usb":"USB 3.2 Gen1","wifi":false,"score":28},"Простая и надёжная плата для офисных сборок и недорогих игровых ПК. Поддерживает процессоры Intel 12–14 поколения с DDR4."],
    ["mb-b760m-d4","Материнская плата ASUS PRIME B760M-A DDR4","motherboard","ASUS",66990,0,54262,29,4.6,45,168,[],["LGA1700","mATX · 4 слота RAM"],{"socket":"LGA1700","chipset":"B760","formFactor":"mATX","ramType":"DDR4","ramSlots":4,"maxRam":128,"m2":2,"usb":"USB 3.2 Gen2 Type-C","wifi":false,"score":41},"Компромисс между ценой и функциональностью: два M.2, Type-C на задней панели и стабильный VRM для i5/i7 без разгона."],
    ["mb-b550m","Материнская плата GIGABYTE B550M K","motherboard","Gigabyte",47500,0,38475,33,4.4,51,203,["Хит бюджета"],["AM4","mATX · DDR4"],{"socket":"AM4","chipset":"B550","formFactor":"mATX","ramType":"DDR4","ramSlots":4,"maxRam":128,"m2":1,"usb":"USB 3.2 Gen1","wifi":false,"score":32},"Народная платформа AM4 для Ryzen 5000: четыре слота памяти, M.2 и поддержка PCIe 4.0 для видеокарт."],
    ["mb-b650m-d5","Материнская плата Gigabyte B650M DS3H","motherboard","Gigabyte",86990,0,70462,22,4.6,28,132,["DDR5"],["AM5","mATX · DDR5"],{"socket":"AM5","chipset":"B650","formFactor":"mATX","ramType":"DDR5","ramSlots":4,"maxRam":128,"m2":2,"usb":"USB 3.2 Gen2 Type-C","wifi":false,"score":46},"Надёжная основа для Ryzen 7000/8000: DDR5 до 6400 МГц, два M.2 с радиатором и качественное питание."],
    ["mb-b760-tuf","Материнская плата ASUS TUF GAMING B760-PLUS WIFI","motherboard","ASUS",120990,0,98002,15,4.8,22,87,["Wi-Fi 6"],["LGA1700","ATX · DDR5"],{"socket":"LGA1700","chipset":"B760","formFactor":"ATX","ramType":"DDR5","ramSlots":4,"maxRam":192,"m2":3,"usb":"USB 3.2 Gen2x2 Type-C","wifi":true,"score":62},"Полноразмерная плата в армейском стиле: усиленный VRM, три M.2, Wi-Fi 6 и поддержка DDR5-7200 (OC)."],
    ["mb-x670e","Материнская плата MSI MAG X670E TOMAHAWK WIFI","motherboard","MSI",198990,0,161182,9,4.9,14,41,["PCIe 5.0"],["AM5","ATX · Wi-Fi 6E"],{"socket":"AM5","chipset":"X670E","formFactor":"ATX","ramType":"DDR5","ramSlots":4,"maxRam":192,"m2":4,"usb":"USB 3.2 Gen2x2 + Type-C","wifi":true,"score":82},"Топовая AM5-платформа: PCIe 5.0 для видеокарт и SSD, четыре M.2 и мощный VRM 14+2+1 под Ryzen 9."],

    ["gpu-rtx3050","Видеокарта Palit GeForce RTX 3050 Dual 8GB","gpu","Palit",139320,0,112849,18,4.4,39,176,["Бюджет"],["8 ГБ GDDR6","DLSS"],{"chip":"GeForce RTX 3050","vram":8,"tdp":130,"length":172,"recommendedPsu":450,"ports":"HDMI 2.1, 3×DP 1.4a","score":30},"Входной билет в RTX-гейминг: трассировка лучей и DLSS в киберспортивных играх на высоких настройках 1080p."],
    ["gpu-rtx4060","Видеокарта MSI GeForce RTX 4060 Ventus 2X OC 8GB","gpu","MSI",186930,0,151413,26,4.7,74,289,["Хит"],["8 ГБ GDDR6","DLSS 3"],{"chip":"GeForce RTX 4060","vram":8,"tdp":115,"length":199,"recommendedPsu":550,"ports":"HDMI 2.1, 3×DP 1.4a","score":44},"Самый популярный выбор для Full HD: производительность RTX 3060 Ti при вдвое меньшем энергопотреблении и поддержкой DLSS 3."],
    ["gpu-rtx4060ti","Видеокарта Gigabyte GeForce RTX 4060 Ti Gaming OC 8GB","gpu","Gigabyte",274990,0,222742,14,4.6,41,152,[],["8 ГБ GDDR6","PCIe 4.0"],{"chip":"GeForce RTX 4060 Ti","vram":8,"tdp":160,"length":281,"recommendedPsu":600,"ports":"HDMI 2.1, 3×DP 1.4a","score":54},"Уверенные 100+ FPS в 1080p и комфортный гейминг в 1440p. Тройной вентилятор WINDFORCE и заводской разгон."],
    ["gpu-rtx4070s","Видеокарта ASUS GeForce RTX 4070 SUPER Dual OC 12GB","gpu","ASUS",389990,0,315892,11,4.9,33,98,["2K-гейминг"],["12 ГБ GDDR6X","DLSS 3"],{"chip":"GeForce RTX 4070 SUPER","vram":12,"tdp":220,"length":267,"recommendedPsu":700,"ports":"HDMI 2.1, 3×DP 1.4a","score":72},"Золотая середина для 1440p с трассировкой лучей и запасом по видеопамяти для новых тайтлов."],
    ["gpu-rtx4080s","Видеокарта MSI GeForce RTX 4080 SUPER Gaming X Slim 16GB","gpu","MSI",749990,0,607492,5,5,19,47,["4K"],["16 ГБ GDDR6X","PCIe 4.0"],{"chip":"GeForce RTX 4080 SUPER","vram":16,"tdp":320,"length":322,"recommendedPsu":850,"ports":"HDMI 2.1, 3×DP 1.4a","score":88},"Видеокарта для 4K-гейминга и профессионального рендера: 16 ГБ GDDR6X и охлаждение TRI FROZR 3."],
    ["gpu-rx7600","Видеокарта Sapphire Radeon RX 7600 PULSE 8GB","gpu","Sapphire",226990,0,183862,21,4.5,36,163,["Красная цена"],["8 ГБ GDDR6","FSR 3"],{"chip":"Radeon RX 7600","vram":8,"tdp":165,"length":240,"recommendedPsu":550,"ports":"HDMI 2.1, 3×DP 2.1","score":39},"Отличное соотношение «цена/кадры» в 1080p: технология FSR 3, три вентилятора и низкий уровень шума."],
    ["gpu-rx7800xt","Видеокарта PowerColor Radeon RX 7800 XT Hellhound 16GB","gpu","PowerColor",399990,0,323992,7,4.8,25,71,["16 ГБ"],["16 ГБ GDDR6","FSR 3"],{"chip":"Radeon RX 7800 XT","vram":16,"tdp":263,"length":320,"recommendedPsu":750,"ports":"HDMI 2.1, 3×DP 2.1","score":74},"Богатая видеопамять для текстур ультра-качества в 1440p и 4K. Отличный выбор для моддинга и VR."],

    ["ram-fury-ddr4-16","Оперативная память Kingston FURY Beast DDR4 16GB (2×8) 3200","ram","Kingston",67497,0,54673,46,4.6,58,268,["DDR4"],["2×8 ГБ","3200 МГц · CL16"],{"type":"DDR4","capacity":16,"modules":2,"speed":3200,"latency":"CL16","rgb":false,"score":26},"Классический двухканальный комплект для платформы AM4 и Intel 12–14. Профиль XMP включается в один клик."],
    ["ram-fury-ddr4-32","Оперативная память Kingston FURY Beast RGB DDR4 32GB (2×16) 3600","ram","Kingston",152990,0,123922,27,4.7,44,174,["RGB"],["2×16 ГБ","3600 МГц · CL18"],{"type":"DDR4","capacity":32,"modules":2,"speed":3600,"latency":"CL18","rgb":true,"score":33},"Стильный RGB-комплект 32 ГБ для стриминга и тяжёлых рабочих задач с поддержкой синхронизации подсветки."],
    ["ram-fury-ddr5-16","Оперативная память Kingston FURY Beast DDR5 16GB (2×8) 5600","ram","Kingston",169990,0,137692,34,4.5,31,156,["DDR5"],["2×8 ГБ","5600 МГц · CL36"],{"type":"DDR5","capacity":16,"modules":2,"speed":5600,"latency":"CL36","rgb":false,"score":38},"Стартовый комплект DDR5 с интегрированным управлением питанием (PMIC) и профилями EXPO/XMP 3.0."],
    ["ram-trident-ddr5-32","Оперативная память G.Skill Trident Z5 RGB DDR5 32GB (2×16) 6000 CL30","ram","G.Skill",359990,0,291592,19,4.9,39,118,["Топ для AM5"],["2×16 ГБ","6000 МГц · CL30"],{"type":"DDR5","capacity":32,"modules":2,"speed":6000,"latency":"CL30","rgb":true,"score":56},"Оптимальный вариант для Ryzen 7000: частота 6000 МГц и тайминги CL30 дают максимум FPS в играх."],
    ["ram-xpg-ddr5-32","Оперативная память ADATA XPG Lancer Blade DDR5 32GB (2×16) 6400","ram","ADATA",339990,0,275392,16,4.7,21,79,["6400 МГц"],["2×16 ГБ","6400 МГц · CL32"],{"type":"DDR5","capacity":32,"modules":2,"speed":6400,"latency":"CL32","rgb":false,"score":58},"Низкопрофильный комплект с высокой частотой для плат на B650/X670E и Z790. Отлично подходит под большие башенные кулеры."],
    ["ram-vengeance-ddr5-64","Оперативная память Corsair VENGEANCE DDR5 64GB (2×32) 6000","ram","Corsair",649990,0,526492,8,4.8,17,44,["64 ГБ"],["2×32 ГБ","6000 МГц · CL30"],{"type":"DDR5","capacity":64,"modules":2,"speed":6000,"latency":"CL30","rgb":false,"score":62},"Большой объём для видеомонтажа, 3D-рендера и работы с виртуальными машинами без компромиссов по частоте."],

    ["ssd-samsung-980-500","SSD Samsung 980 500GB NVMe PCIe 3.0","storage","Samsung",57990,0,46972,52,4.6,64,296,["NVMe"],["500 ГБ","NVMe · 3100 МБ/с"],{"interface":"NVMe PCIe 3.0 x4","capacity":"500 ГБ","formFactor":"M.2 2280","read":3100,"write":2600,"score":34},"Быстрый системный накопитель без DRAM-кэша: мгновенная загрузка Windows и приложений по цене SATA-диска."],
    ["ssd-kingston-nv2-1tb","SSD Kingston NV2 1TB NVMe PCIe 4.0","storage","Kingston",99000,0,80190,44,4.4,71,312,["Хит"],["1 ТБ","NVMe · 3500 МБ/с"],{"interface":"NVMe PCIe 4.0 x4","capacity":"1 ТБ","formFactor":"M.2 2280","read":3500,"write":2100,"score":42},"Народный терабайтник: оптимальная цена за гигабайт, поддержка NVMe и низкое энергопотребление для ноутбуков."],
    ["ssd-990pro-1tb","SSD Samsung 990 PRO 1TB NVMe PCIe 4.0","storage","Samsung",158600,0,128466,23,4.9,47,141,["Топ"],["1 ТБ","NVMe · 7450 МБ/с"],{"interface":"NVMe PCIe 4.0 x4","capacity":"1 ТБ","formFactor":"M.2 2280","read":7450,"write":6900,"score":78},"Флагманские скорости до 7450 МБ/с и высокий ресурс TBW — для игровых сборок и рабочих станций."],
    ["ssd-wd-sn850x-2tb","SSD WD_BLACK SN850X 2TB NVMe PCIe 4.0","storage","WD",249990,0,202492,14,4.8,29,88,["Для игр"],["2 ТБ","NVMe · 7300 МБ/с"],{"interface":"NVMe PCIe 4.0 x4","capacity":"2 ТБ","formFactor":"M.2 2280","read":7300,"write":6600,"score":82},"Два терабайта под библиотеку игр: технология Game Mode 2.0 и стабильная производительность под нагрузкой."],
    ["ssd-crucial-bx500-1tb","SSD Crucial BX500 1TB SATA III","storage","Crucial",68990,0,55882,31,4.3,38,167,["SATA"],["1 ТБ","SATA · 540 МБ/с"],{"interface":"SATA III","capacity":"1 ТБ","formFactor":"2.5\"","read":540,"write":500,"score":20},"Надёжный SATA-накопитель для апгрейда старых ПК и ноутбуков. Не требует M.2-разъёма на плате."],
    ["hdd-toshiba-p300-2tb","Жёсткий диск Toshiba P300 2TB 3.5\"","storage","Toshiba",28644,0,23202,26,4.5,33,149,["HDD"],["2 ТБ","7200 об/мин"],{"interface":"SATA III","capacity":"2 ТБ","formFactor":"3.5\"","read":180,"write":170,"score":14},"Ёмкий жёсткий диск для архивов, бэкапов и медиатеки. Оптимальная стоимость хранения гигабайта."],

    ["psu-cv650","Блок питания Cougar VTE X2 650W 80+ Bronze","psu","Cougar",27990,0,22672,37,4.4,42,198,["Bronze"],["650 Вт","80+ Bronze"],{"wattage":650,"efficiency":"80+ Bronze","modular":"нет","formFactor":"ATX","pcie":"2×8-pin","score":46},"Надёжная база для сборок среднего уровня: защита от перегрузок OCP/OVP и тихий 120-мм вентилятор."],
    ["psu-cx750","Блок питания Corsair CX750 750W 80+ Bronze","psu","Corsair",42990,0,34822,24,4.6,36,157,["Хит"],["750 Вт","80+ Bronze"],{"wattage":750,"efficiency":"80+ Bronze","modular":"нет","formFactor":"ATX","pcie":"4×8-pin","score":54},"Проверенная платформа с технологией Zero RPM: вентилятор молчит при малых нагрузках. Четыре коннектора PCIe."],
    ["psu-rm850x","Блок питания Corsair RM850x 850W 80+ Gold","psu","Corsair",89990,0,72892,15,4.9,31,104,["Gold"],["850 Вт","80+ Gold"],{"wattage":850,"efficiency":"80+ Gold","modular":"полностью модульный","formFactor":"ATX","pcie":"коннектор 12VHPWR","score":74},"Полностью модульный блок с японскими конденсаторами и разъёмом 12VHPWR для современных видеокарт."],
    ["psu-vertex1000","Блок питания MSI MPG A1000G PCIE5 1000W 80+ Gold","psu","MSI",114990,0,93142,9,4.8,18,61,["1000 Вт"],["1000 Вт","80+ Gold"],{"wattage":1000,"efficiency":"80+ Gold","modular":"полностью модульный","formFactor":"ATX","pcie":"2×12VHPWR","score":86},"Запас мощности для RTX 4080/4090 и многопроцессорных сборок. Поддержка ATX 3.0 и режима низких нагрузок."],
    ["psu-sfx600","Блок питания be quiet! SFX Power 3 600W 80+ Bronze","psu","be quiet!",57990,0,46972,12,4.7,12,47,["SFX"],["600 Вт","SFX · Bronze"],{"wattage":600,"efficiency":"80+ Bronze","modular":"нет","formFactor":"SFX","pcie":"2×8-pin","score":48},"Компактный SFX-блок для mini-ITX корпусов: тихая работа и высокий КПД в маленьком корпусе."],

    ["case-nx200","Корпус Zalman NX200 Black","case","Zalman",18990,0,15382,29,4.3,26,138,["Формат ATX"],["ATX","2 вентилятора в комплекте"],{"formFactors":["ATX","mATX","ITX"],"maxGpuLength":310,"maxCoolerHeight":160,"radiator":"до 240 мм","fans":"2 × 120 мм (предустановлены)","psuFormFactor":"ATX","score":34},"Классический корпус с сетчатой фронтальной панелью и двумя вентиляторами в комплекте — идеален для бюджетных сборок."],
    ["case-4000d","Корпус Corsair 4000D Airflow Tempered Glass","case","Corsair",48990,0,39682,17,4.8,39,122,["Хит"],["ATX","Закалённое стекло"],{"formFactors":["ATX","mATX","ITX"],"maxGpuLength":360,"maxCoolerHeight":170,"radiator":"до 360 мм","fans":"1 × 120 мм + место под 5","psuFormFactor":"ATX","score":68},"Один из самых продуваемых ATX-корпусов: решётчатая передняя панель, кабель-менеджмент и стеклянная боковина."],
    ["case-nzxt-h5","Корпус NZXT H5 Flow White","case","NZXT",63990,0,51832,11,4.7,22,79,["Белый"],["ATX","Стекло · White"],{"formFactors":["ATX","mATX","ITX"],"maxGpuLength":365,"maxCoolerHeight":165,"radiator":"до 280 мм","fans":"2 × 120 мм + нижний на GPU","psuFormFactor":"ATX","score":72},"Стильный белый корпус с нижним каналом обдува видеокарты, скрытым блоком питания и чистым интерьером."],
    ["case-nr200","Корпус Cooler Master NR200P Mini-ITX","case","Cooler Master",54990,0,44542,8,4.6,14,52,["Mini-ITX"],["ITX","18.25 л"],{"formFactors":["ITX"],"maxGpuLength":330,"maxCoolerHeight":155,"radiator":"до 240 мм","fans":"2 × 120 мм","psuFormFactor":"SFX","score":64},"Компактный mini-ITX корпус объёмом 18 литров, который берёт полноразмерную видеокарту. Два варианта боковой панели."],
    ["case-eclipse-p500","Корпус Phanteks Eclipse P500A DRGB Black","case","Phanteks",79990,0,64792,6,4.8,11,37,["Есть место под СЖО"],["E-ATX","3 × 140 мм DRGB"],{"formFactors":["E-ATX","ATX","mATX","ITX"],"maxGpuLength":435,"maxCoolerHeight":190,"radiator":"до 420 мм","fans":"3 × 140 мм DRGB","psuFormFactor":"ATX","score":88},"Просторный корпус с адресуемой RGB-подсветкой, поддержкой E-ATX и радиаторов до 420 мм. Для самых горячих сборок."],
    ["case-matx-q300","Корпус Zalman i4 TG Black","case","Zalman",28990,0,23482,14,4.4,18,74,["mATX"],["mATX · ATX","Стекло"],{"formFactors":["ATX","mATX","ITX"],"maxGpuLength":330,"maxCoolerHeight":165,"radiator":"до 240 мм","fans":"3 × 120 мм (RGB)","psuFormFactor":"ATX","score":66},"Корпус с панорамным стеклом и ARGB-вентиляторами: эффектный внешний вид при доступной цене."],

    ["cool-pure-slim","Кулер DeepCool AK400 Zero Dark","cooling","DeepCool",17100,0,13851,34,4.6,48,214,["До 180 Вт"],["Воздушный","До 180 Вт TDP"],{"type":"air","sockets":["LGA1700","LGA1200","AM4","AM5"],"tdpRating":180,"height":155,"noise":"28 дБ","score":46},"Четыре тепловые трубки и 120-мм вентилятор: справляется с i5 и Ryzen 5 при почти бесшумной работе."],
    ["cool-tf120","Кулер Thermalright Peerless Assassin 120 SE","cooling","Thermalright",27990,0,22672,22,4.9,57,189,["Лучшая цена/охлаждение"],["Воздушный","До 245 Вт TDP"],{"type":"air","sockets":["LGA1700","LGA1200","AM4","AM5"],"tdpRating":245,"height":158,"noise":"25.6 дБ","score":72},"Двухбашенный кулер, который охлаждает как СЖО: две башни, шесть трубок и два вентилятора PWM в комплекте."],
    ["cool-d15","Кулер Noctua NH-D15 chromax.black","cooling","Noctua",82990,0,67222,7,5,29,68,["Флагман"],["Воздушный","До 250 Вт TDP"],{"type":"air","sockets":["LGA1700","LGA1200","AM4","AM5"],"tdpRating":250,"height":165,"noise":"24.6 дБ","score":88},"Легендарный двухбашенный кулер с австрийскими вентиляторами NF-A15: тишина и максимальная эффективность."],
    ["cool-lt520","СЖО DeepCool LE520 240 мм","cooling","DeepCool",39990,0,32392,16,4.5,32,121,["СЖО"],["240 мм","RGB подсветка"],{"type":"liquid","sockets":["LGA1700","LGA1200","AM4","AM5"],"tdpRating":220,"radiator":240,"height":55,"noise":"32 дБ","score":70},"Недорогая система жидкостного охлаждения 240 мм с антикоррозийным контуром и подсветкой помпы ARGB."],
    ["cool-kraken-360","СЖО NZXT Kraken Elite 360 RGB","cooling","NZXT",169990,0,137692,5,4.9,15,39,["360 мм"],["360 мм","Экран на помпе"],{"type":"liquid","sockets":["LGA1700","LGA1200","AM4","AM5"],"tdpRating":320,"radiator":360,"height":58,"noise":"36 дБ","score":96},"Флагманская тройная СЖО с LCD-экраном на помпе, тремя PWM-вентиляторами и управлением через CAM."],

    ["mon-lg-24-fhd","Монитор LG 24MR400-B 23.8\" Full HD IPS 100 Гц","monitor","LG",62352,0,50505,20,4.5,27,112,["100 Гц"],["23.8\" · 1920×1080","IPS · 100 Гц"],{"diagonal":"23.8\"","resolution":"1920×1080","refresh":100,"panel":"IPS","response":"5 мс","hdr":false,"score":42},"Аккуратный IPS-монитор с частотой 100 Гц для дома и офиса. Режим защиты зрения и тонкие рамки."],
    ["mon-aoc-24-180","Монитор AOC 24G4X 23.8\" Full HD IPS 180 Гц","monitor","AOC",64990,0,52642,13,4.7,31,96,["Для киберспорта"],["23.8\" · 1920×1080","IPS · 180 Гц"],{"diagonal":"23.8\"","resolution":"1920×1080","refresh":180,"panel":"IPS","response":"1 мс","hdr":true,"score":62},"Игровой монитор 180 Гц с откликом 1 мс GtG — заметное преимущество в шутерах и CS2."],
    ["mon-msi-27-2k","Монитор MSI MAG 274QRF QD E2 27\" 2K 180 Гц","monitor","MSI",159990,0,129592,10,4.8,24,74,["2K · Quantum Dot"],["27\" · 2560×1440","IPS · 180 Гц"],{"diagonal":"27\"","resolution":"2560×1440","refresh":180,"panel":"IPS Quantum Dot","response":"1 мс","hdr":true,"score":78},"Оптимальный 27-дюймовый игровой монитор для 1440p: квантовые точки, 180 Гц и поддержка HDR400."],
    ["mon-samsung-32-4k","Монитор Samsung Odyssey G7 32\" 4K 144 Гц","monitor","Samsung",389990,0,315892,4,4.7,12,28,["4K"],["32\" · 3840×2160","IPS · 144 Гц"],{"diagonal":"32\"","resolution":"3840×2160","refresh":144,"panel":"IPS","response":"1 мс","hdr":true,"score":92},"Большой 4K-монитор для работы и игр: 144 Гц, HDMI 2.1 и полное покрытие sRGB/DCI-P3."],

    ["kb-logitech-g213","Клавиатура Logitech G213 Prodigy","peripherals","Logitech",19990,0,16192,27,4.4,44,186,["Мембранная"],["USB","RGB LIGHTSYNC"],{"kind":"keyboard","connection":"USB","backlight":"RGB LIGHTSYNC","layout":"Полноразмерная","score":40},"Игровая мембранная клавиатура с защитой от пролитой жидкости и настраиваемой подсветкой по зонам."],
    ["kb-hyperx-alloy","Клавиатура HyperX Alloy Origins Core RGB","peripherals","HyperX",45990,0,37252,12,4.8,23,84,["Механика"],["USB-C","Свитчи HyperX Red"],{"kind":"keyboard","connection":"USB-C","backlight":"RGB","layout":"TKL (без цифрового блока)","switch":"HyperX Red (линейные)","score":68},"Механическая TKL-клавиатура в авиационном алюминии: линейные свитчи и полная RGB-подсветка."],
    ["mouse-g102","Мышь Logitech G102 LIGHTSYNC Black","peripherals","Logitech",9360,0,7582,43,4.6,61,274,["Хит"],["USB","8000 DPI"],{"kind":"mouse","connection":"USB","dpi":8000,"buttons":6,"weight":"85 г","score":44},"Народная игровая мышь: сенсор 8000 DPI, шесть программируемых кнопок и подсветка LIGHTSYNC."],
    ["mouse-deathadder","Мышь Razer DeathAdder Essential","peripherals","Razer",14990,0,12142,31,4.5,38,197,["Классика"],["USB","6400 DPI"],{"kind":"mouse","connection":"USB","dpi":6400,"buttons":5,"weight":"96 г","score":38},"Проверенная эргономика правой руки с оптическим сенсором 6400 DPI и механическими переключателями."],
    ["headset-cloud2","Гарнитура HyperX Cloud II Red","peripherals","HyperX",34795,0,28184,15,4.9,34,108,["7.1"],["USB / 3.5 мм","Виртуальный 7.1"],{"kind":"headset","connection":"USB / 3.5 мм","surround":"Виртуальный 7.1","mic":"Съёмный с шумоподавлением","score":72},"Легендарная игровая гарнитура с алюминиевой рамой, памятью в амбушюрах и звуковой картой 7.1."],

    ["pc-start","Игровой ПК ByteStore Start: i3-14100F / RTX 3050 / 16GB","prebuilt","ByteStore",449990,0,364492,7,4.6,19,88,["Готов к работе"],["Intel i3-14100F + RTX 3050","16 ГБ · SSD 500 ГБ"],{"cpu":"Intel Core i3-14100F","gpu":"GeForce RTX 3050 8 ГБ","ram":"16 ГБ DDR4-3200","storage":"SSD 500 ГБ NVMe","psu":"650 Вт 80+ Bronze","warranty":"3 года","score":40},"Собранный и протестированный ПК для Full HD-гейминга в популярных онлайн-играх. Windows и драйверы уже установлены."],
    ["pc-gaming-pro","Игровой ПК ByteStore Gaming Pro: i5-14400F / RTX 4060 Ti / 32GB","prebuilt","ByteStore",849990,0,688492,4,4.9,26,63,["Хит продаж"],["Intel i5-14400F + RTX 4060 Ti","32 ГБ DDR5 · SSD 1 ТБ"],{"cpu":"Intel Core i5-14400F","gpu":"GeForce RTX 4060 Ti 8 ГБ","ram":"32 ГБ DDR5-6000","storage":"SSD 1 ТБ NVMe + 2 ТБ HDD","psu":"750 Вт 80+ Bronze","warranty":"3 года","score":66},"Сбалансированная сборка для 1440p: 32 ГБ DDR5, быстрый NVMe и трёхлетняя гарантия с бесплатным обслуживанием."],
    ["pc-ultimate-4k","Игровой ПК ByteStore Ultimate 4K: i7-14700KF / RTX 4080 SUPER / 64GB","prebuilt","ByteStore",2199990,0,1781992,2,5,9,21,["4K · СЖО"],["Intel i7-14700KF + RTX 4080 SUPER","64 ГБ DDR5 · SSD 2 ТБ"],{"cpu":"Intel Core i7-14700KF","gpu":"GeForce RTX 4080 SUPER 16 ГБ","ram":"64 ГБ DDR5-6000","storage":"SSD 2 ТБ NVMe PCIe 4.0","psu":"1000 Вт 80+ Gold","cooling":"СЖО 360 мм","warranty":"3 года","score":95},"Бескомпромиссная станция для 4K-гейминга, стриминга и рендеринга. Жидкостное охлаждение 360 мм и подсветка ARGB."],

    ["cpu-0-014","Процессор AMD Ryzen 7 9800X3D","cpu","AMD",232990,0,188722,8,0,0,0,[],["AM5","8 ядер / 16 потоков"],{"socket":"AM5","cores":8,"threads":16,"igpu":true,"tdp":120,"base":"4.7 ГГц","ram":"DDR5","unlocked":false,"score":97},"Процессор AMD Ryzen 7 9800X3D. AM5. 8 ядер / 16 потоков."],
    ["cpu-0-021","Процессор AMD Ryzen 5 9600X","cpu","AMD",99990,0,80992,9,0,0,0,[],["AM5","6 ядер / 12 потоков"],{"socket":"AM5","cores":6,"threads":12,"igpu":true,"tdp":65,"base":"3.9 ГГц","ram":"DDR5","unlocked":false,"score":78},"Процессор AMD Ryzen 5 9600X. AM5. 6 ядер / 12 потоков."],
    ["cpu-0-027","Процессор Intel Core i7-14700","cpu","Intel",186990,0,151462,27,0,0,0,[],["LGA1700","20 ядер / 28 потоков"],{"socket":"LGA1700","cores":20,"threads":28,"igpu":true,"tdp":219,"base":"2.1 ГГц","ram":"DDR4/DDR5","unlocked":false,"score":87},"Процессор Intel Core i7-14700. LGA1700. 20 ядер / 28 потоков."],
    ["cpu-0-029","Процессор Intel Core i7-14700F","cpu","Intel",183790,0,148870,17,0,0,0,[],["LGA1700","20 ядер / 28 потоков"],{"socket":"LGA1700","cores":20,"threads":28,"igpu":false,"tdp":219,"base":"2.1 ГГц","ram":"DDR4/DDR5","unlocked":false,"score":86},"Процессор Intel Core i7-14700F. LGA1700. 20 ядер / 28 потоков."],
    ["cpu-0-031","Процессор Intel Core i5-14400","cpu","Intel",91990,0,74512,7,0,0,0,[],["LGA1700","10 ядер / 16 потоков"],{"socket":"LGA1700","cores":10,"threads":16,"igpu":true,"tdp":148,"base":"2.5 ГГц","ram":"DDR4/DDR5","unlocked":false,"score":62},"Процессор Intel Core i5-14400. LGA1700. 10 ядер / 16 потоков."],
    ["cpu-0-033","Процессор Intel Core i3-14100","cpu","Intel",65990,0,53452,21,0,0,0,[],["LGA1700","4 ядра / 8 потоков"],{"socket":"LGA1700","cores":4,"threads":8,"igpu":true,"tdp":110,"base":"3.5 ГГц","ram":"DDR4/DDR5","unlocked":false,"score":34},"Процессор Intel Core i3-14100. LGA1700. 4 ядра / 8 потоков."],
    ["cpu-0-041","Процессор Intel Core i7-14700K","cpu","Intel",208990,0,169282,29,0,0,0,[],["LGA1700","20 ядер / 28 потоков"],{"socket":"LGA1700","cores":20,"threads":28,"igpu":true,"tdp":253,"base":"3.4 ГГц","ram":"DDR4/DDR5","unlocked":true,"score":89},"Процессор Intel Core i7-14700K. LGA1700. 20 ядер / 28 потоков."],
    ["cpu-0-042","Процессор Intel Core i5-14600KF","cpu","Intel",129990,0,105292,12,0,0,0,[],["LGA1700","14 ядер / 20 потоков"],{"socket":"LGA1700","cores":14,"threads":20,"igpu":false,"tdp":181,"base":"3.5 ГГц","ram":"DDR4/DDR5","unlocked":true,"score":75},"Процессор Intel Core i5-14600KF. LGA1700. 14 ядер / 20 потоков."],
    ["cpu-0-045","Процессор AMD Ryzen 5 7500F","cpu","AMD",71990,0,58312,9,0,0,0,[],["AM5","6 ядер / 12 потоков"],{"socket":"AM5","cores":6,"threads":12,"igpu":false,"tdp":65,"base":"3.7 ГГц","ram":"DDR5","unlocked":false,"score":58},"Процессор AMD Ryzen 5 7500F. AM5. 6 ядер / 12 потоков."],
    ["cpu-0-046","Процессор AMD Ryzen 5 5500","cpu","AMD",53990,0,43732,16,0,0,0,[],["AM4","6 ядер / 12 потоков"],{"socket":"AM4","cores":6,"threads":12,"igpu":false,"tdp":65,"base":"3.6 ГГц","ram":"DDR4","unlocked":false,"score":37},"Процессор AMD Ryzen 5 5500. AM4. 6 ядер / 12 потоков."],
    ["cpu-0-056","Процессор Intel Core i5-13400F","cpu","Intel",74600,0,60426,14,0,0,0,[],["LGA1700","10 ядер / 16 потоков"],{"socket":"LGA1700","cores":10,"threads":16,"igpu":false,"tdp":148,"base":"2.5 ГГц","ram":"DDR4/DDR5","unlocked":false,"score":55},"Процессор Intel Core i5-13400F. LGA1700. 10 ядер / 16 потоков."],
    ["cpu-0-060","Процессор AMD Ryzen 7 5700X","cpu","AMD",83900,0,67959,18,0,0,0,[],["AM4","8 ядер / 16 потоков"],{"socket":"AM4","cores":8,"threads":16,"igpu":false,"tdp":65,"base":"3.4 ГГц","ram":"DDR4","unlocked":false,"score":56},"Процессор AMD Ryzen 7 5700X. AM4. 8 ядер / 16 потоков."],
    ["cpu-0-062","Процессор AMD Ryzen 5 7600X","cpu","AMD",94990,0,76942,8,0,0,0,[],["AM5","6 ядер / 12 потоков"],{"socket":"AM5","cores":6,"threads":12,"igpu":true,"tdp":105,"base":"4.7 ГГц","ram":"DDR5","unlocked":false,"score":66},"Процессор AMD Ryzen 5 7600X. AM5. 6 ядер / 12 потоков."],
    ["cpu-0-080","Процессор Intel Core i5-12400","cpu","Intel",82990,0,67222,14,0,0,0,[],["LGA1700","6 ядер / 12 потоков"],{"socket":"LGA1700","cores":6,"threads":12,"igpu":true,"tdp":117,"base":"2.5 ГГц","ram":"DDR4/DDR5","unlocked":false,"score":47},"Процессор Intel Core i5-12400. LGA1700. 6 ядер / 12 потоков."],
    ["cpu-0-008","Процессор AMD Ryzen 9 9950X3D","cpu","AMD",369990,0,299692,14,0,0,0,[],["AM5","16 ядер / 32 потоков"],{"socket":"AM5","cores":16,"threads":32,"igpu":true,"tdp":170,"base":"4.3 ГГц","ram":"DDR5","unlocked":false,"score":100},"Процессор AMD Ryzen 9 9950X3D. AM5. 16 ядер / 32 потоков."],
    ["cpu-0-022","Процессор AMD Ryzen 5 5500GT","cpu","AMD",96990,0,78562,16,0,0,0,[],["AM4","6 ядер / 12 потоков"],{"socket":"AM4","cores":6,"threads":12,"igpu":true,"tdp":65,"base":"3.6 ГГц","ram":"DDR4","unlocked":false,"score":39},"Процессор AMD Ryzen 5 5500GT. AM4. 6 ядер / 12 потоков."],
    ["cpu-0-024","Процессор AMD Ryzen 7 8700F","cpu","AMD",82990,0,67222,6,0,0,0,[],["AM5","8 ядер / 16 потоков"],{"socket":"AM5","cores":8,"threads":16,"igpu":false,"tdp":65,"base":"4.1 ГГц","ram":"DDR5","unlocked":false,"score":64},"Процессор AMD Ryzen 7 8700F. AM5. 8 ядер / 16 потоков."],
    ["cpu-0-025","Процессор AMD Ryzen 5 8400F","cpu","AMD",55500,0,44955,13,0,0,0,[],["AM5","6 ядер / 12 потоков"],{"socket":"AM5","cores":6,"threads":12,"igpu":false,"tdp":65,"base":"4.2 ГГц","ram":"DDR5","unlocked":false,"score":50},"Процессор AMD Ryzen 5 8400F. AM5. 6 ядер / 12 потоков."],
    ["cpu-0-026","Процессор AMD Ryzen 7 8700G","cpu","AMD",164990,0,133642,20,0,0,0,[],["AM5","8 ядер / 16 потоков"],{"socket":"AM5","cores":8,"threads":16,"igpu":true,"tdp":65,"base":"4.2 ГГц","ram":"DDR5","unlocked":false,"score":73},"Процессор AMD Ryzen 7 8700G. AM5. 8 ядер / 16 потоков."],

    ["gpu-1-029","Видеокарта Palit RTX 5050 StormX · 8 ГБ","gpu","Palit",219990,0,178192,17,0,0,0,[],["8 ГБ GDDR6","БП от 550 Вт"],{"chip":"GeForce RTX 5050","vram":8,"tdp":130,"recommendedPsu":550,"length":169,"score":48},"Видеокарта Palit RTX 5050 StormX · 8 ГБ. 8 ГБ GDDR6. БП от 550 Вт."],
    ["gpu-1-005","Видеокарта Palit RTX 5060 Infinity 2 OC V1 · 8 ГБ","gpu","Palit",339990,0,275392,17,0,0,0,[],["8 ГБ GDDR7","БП от 550 Вт"],{"chip":"GeForce RTX 5060","vram":8,"tdp":145,"recommendedPsu":550,"length":262,"score":67},"Видеокарта Palit RTX 5060 Infinity 2 OC V1 · 8 ГБ. 8 ГБ GDDR7. БП от 550 Вт."],
    ["gpu-1-003","Видеокарта MSI RTX 5060 Ti 8G Ventus 2X Plus · 8 ГБ","gpu","MSI",349990,0,283492,27,0,0,0,[],["8 ГБ GDDR7","БП от 600 Вт"],{"chip":"GeForce RTX 5060 Ti","vram":8,"tdp":180,"recommendedPsu":600,"length":230,"score":74},"Видеокарта MSI RTX 5060 Ti 8G Ventus 2X Plus · 8 ГБ. 8 ГБ GDDR7. БП от 600 Вт."],
    ["gpu-1-004","Видеокарта MSI RTX 5060 Ti 16G Ventus 2X OC White Plus · 16 ГБ","gpu","MSI",539990,0,437392,10,0,0,0,[],["16 ГБ GDDR7","БП от 600 Вт"],{"chip":"GeForce RTX 5060 Ti","vram":16,"tdp":180,"recommendedPsu":600,"length":230,"score":77},"Видеокарта MSI RTX 5060 Ti 16G Ventus 2X OC White Plus · 16 ГБ. 16 ГБ GDDR7. БП от 600 Вт."],
    ["gpu-1-015","Видеокарта MSI RTX 5070 Ventus 3X OC · 12 ГБ","gpu","MSI",629590,0,509968,15,0,0,0,[],["12 ГБ GDDR7","БП от 650 Вт"],{"chip":"GeForce RTX 5070","vram":12,"tdp":250,"recommendedPsu":650,"length":302,"score":85},"Видеокарта MSI RTX 5070 Ventus 3X OC · 12 ГБ. 12 ГБ GDDR7. БП от 650 Вт."],
    ["gpu-1-065","Видеокарта MSI RTX 5070 Ti Shadow 3X OC · 16 ГБ","gpu","MSI",919990,0,745192,29,0,0,0,[],["16 ГБ GDDR7","БП от 750 Вт"],{"chip":"GeForce RTX 5070 Ti","vram":16,"tdp":300,"recommendedPsu":750,"length":303,"score":94},"Видеокарта MSI RTX 5070 Ti Shadow 3X OC · 16 ГБ. 16 ГБ GDDR7. БП от 750 Вт."],
    ["gpu-1-001","Видеокарта Palit RTX 5080 Infinity 3 · 16 ГБ","gpu","Palit",1179990,0,955792,13,0,0,0,[],["16 ГБ GDDR7","БП от 850 Вт"],{"chip":"GeForce RTX 5080","vram":16,"tdp":360,"recommendedPsu":850,"length":332,"score":99},"Видеокарта Palit RTX 5080 Infinity 3 · 16 ГБ. 16 ГБ GDDR7. БП от 850 Вт."],

    ["motherboard-2-004","Материнская плата MSI PRO A520M-S","motherboard","MSI",30490,0,24697,10,0,0,0,[],["AM4","mATX · DDR4"],{"socket":"AM4","formFactor":"mATX","ramType":"DDR4","ramSlots":2,"maxRam":64,"chipset":"A520","m2":1,"wifi":false,"score":24},"Материнская плата MSI PRO A520M-S. AM4. mATX · DDR4."],
    ["motherboard-2-024","Материнская плата MSI PRO H610M-S DDR4 II","motherboard","MSI",32590,0,26398,6,0,0,0,[],["LGA1700","mATX · DDR4"],{"socket":"LGA1700","formFactor":"mATX","ramType":"DDR4","ramSlots":2,"maxRam":64,"chipset":"H610","m2":1,"wifi":false,"score":26},"Материнская плата MSI PRO H610M-S DDR4 II. LGA1700. mATX · DDR4."],
    ["motherboard-2-036","Материнская плата ASRock B760M Pro-A/D4","motherboard","ASRock",53690,0,43489,18,0,0,0,[],["LGA1700","mATX · DDR4"],{"socket":"LGA1700","formFactor":"mATX","ramType":"DDR4","ramSlots":4,"maxRam":128,"chipset":"B760","m2":2,"wifi":false,"score":52},"Материнская плата ASRock B760M Pro-A/D4. LGA1700. mATX · DDR4."],
    ["motherboard-2-059","Материнская плата Gigabyte B650M Gaming Plus WiFi","motherboard","Gigabyte",99990,0,80992,11,0,0,0,[],["AM5","mATX · DDR5"],{"socket":"AM5","formFactor":"mATX","ramType":"DDR5","ramSlots":4,"maxRam":128,"chipset":"B650","m2":2,"wifi":true,"score":64},"Материнская плата Gigabyte B650M Gaming Plus WiFi. AM5. mATX · DDR5."],
    ["motherboard-2-065","Материнская плата Gigabyte B650M D3HP (REV1.3)","motherboard","Gigabyte",82990,0,67222,29,0,0,0,[],["AM5","mATX · DDR5"],{"socket":"AM5","formFactor":"mATX","ramType":"DDR5","ramSlots":4,"maxRam":128,"chipset":"B650","m2":2,"wifi":false,"score":56},"Материнская плата Gigabyte B650M D3HP (REV1.3). AM5. mATX · DDR5."],
    ["motherboard-2-000","Материнская плата ASRock X870 Pro-A WiFi","motherboard","ASRock",107200,0,86832,6,0,0,0,[],["AM5","ATX · DDR5"],{"socket":"AM5","formFactor":"ATX","ramType":"DDR5","ramSlots":4,"maxRam":128,"chipset":"X870","m2":4,"wifi":true,"score":85},"Материнская плата ASRock X870 Pro-A WiFi. AM5. ATX · DDR5."],
    ["motherboard-2-002","Материнская плата Gigabyte B850M Force WiFi6E (REV1.2)","motherboard","Gigabyte",108990,0,88282,20,0,0,0,[],["AM5","mATX · DDR5"],{"socket":"AM5","formFactor":"mATX","ramType":"DDR5","ramSlots":2,"maxRam":128,"chipset":"B850","m2":2,"wifi":true,"score":72},"Материнская плата Gigabyte B850M Force WiFi6E (REV1.2). AM5. mATX · DDR5."],
    ["motherboard-2-007","Материнская плата MSI PRO B550M-P WiFi6E","motherboard","MSI",64990,0,52642,7,0,0,0,[],["AM4","mATX · DDR4"],{"socket":"AM4","formFactor":"mATX","ramType":"DDR4","ramSlots":4,"maxRam":128,"chipset":"B550","m2":2,"wifi":true,"score":44},"Материнская плата MSI PRO B550M-P WiFi6E. AM4. mATX · DDR4."],

    ["ram-3-002","Оперативная память G.SKILL Flare X5 DDR5 16 ГБ 5600","ram","G.SKILL",165990,0,134452,20,0,0,0,[],["2 × 8 ГБ","5600 МГц"],{"capacity":16,"type":"DDR5","modules":2,"speed":5600,"latency":"CL36","rgb":false,"score":44},"Оперативная память G.SKILL Flare X5 DDR5 16 ГБ 5600. 2 × 8 ГБ. 5600 МГц."],
    ["ram-3-005","Оперативная память Hiksemi Hiker DDR5 16 ГБ 5600","ram","Hiksemi",114990,0,93142,17,0,0,0,[],["1 × 16 ГБ","5600 МГц"],{"capacity":16,"type":"DDR5","modules":1,"speed":5600,"rgb":false,"score":41},"Оперативная память Hiksemi Hiker DDR5 16 ГБ 5600. 1 × 16 ГБ. 5600 МГц."],
    ["ram-3-006","Оперативная память Patriot Signature Line DDR4 16 ГБ 3200","ram","Patriot",62990,0,51022,24,0,0,0,[],["2 × 8 ГБ","3200 МГц"],{"capacity":16,"type":"DDR4","modules":2,"speed":3200,"latency":"CL22","rgb":false,"score":28},"Оперативная память Patriot Signature Line DDR4 16 ГБ 3200. 2 × 8 ГБ. 3200 МГц."],
    ["ram-3-007","Оперативная память Hiksemi Sword RGB DDR4 16 ГБ 3200","ram","Hiksemi",63500,0,51435,7,0,0,0,[],["2 × 8 ГБ","3200 МГц"],{"capacity":16,"type":"DDR4","modules":2,"speed":3200,"rgb":true,"score":28},"Оперативная память Hiksemi Sword RGB DDR4 16 ГБ 3200. 2 × 8 ГБ. 3200 МГц."],
    ["ram-3-017","Оперативная память Kingston Fury Beast DDR5 16 ГБ 5200","ram","Kingston",149990,0,121492,29,0,0,0,[],["1 × 16 ГБ","5200 МГц"],{"capacity":16,"type":"DDR5","modules":1,"speed":5200,"latency":"CL40","rgb":false,"score":41},"Оперативная память Kingston Fury Beast DDR5 16 ГБ 5200. 1 × 16 ГБ. 5200 МГц."],
    ["ram-3-020","Оперативная память AGI Turbosprint RGB DDR5 32 ГБ 6000","ram","AGI",309990,0,251092,26,0,0,0,[],["2 × 16 ГБ","6000 МГц"],{"capacity":32,"type":"DDR5","modules":2,"speed":6000,"latency":"CL36","rgb":true,"score":60},"Оперативная память AGI Turbosprint RGB DDR5 32 ГБ 6000. 2 × 16 ГБ. 6000 МГц."],
    ["ram-3-027","Оперативная память Geil Pristine Series DDR4 32 ГБ 3200","ram","Geil",149990,0,121492,27,0,0,0,[],["2 × 16 ГБ","3200 МГц"],{"capacity":32,"type":"DDR4","modules":2,"speed":3200,"latency":"CL22","rgb":false,"score":44},"Оперативная память Geil Pristine Series DDR4 32 ГБ 3200. 2 × 16 ГБ. 3200 МГц."],
    ["ram-3-059","Оперативная память Kingston Fury Beast DDR5 32 ГБ 6000","ram","Kingston",347900,0,281799,11,0,0,0,[],["2 × 16 ГБ","6000 МГц"],{"capacity":32,"type":"DDR5","modules":2,"speed":6000,"latency":"CL36","rgb":false,"score":60},"Оперативная память Kingston Fury Beast DDR5 32 ГБ 6000. 2 × 16 ГБ. 6000 МГц."],

    ["storage-4-006","SSD Hiksemi HS-SSD-WAVE(S) 512 ГБ","storage","Hiksemi",33690,0,27289,24,0,0,0,[],["SATA III","530 МБ/с"],{"capacity":"512 ГБ","interface":"SATA III","formFactor":"2.5\"","read":530,"write":450,"score":27},"SSD Hiksemi HS-SSD-WAVE(S) 512 ГБ. SATA III. 530 МБ/с."],
    ["storage-4-016","SSD Team Group MP44Q 2 ТБ","storage","Team Group",174990,0,141742,22,0,0,0,[],["NVMe PCIe 4.0","7000 МБ/с"],{"capacity":"2 ТБ","interface":"NVMe PCIe 4.0","formFactor":"M.2 2280","read":7000,"write":5900,"score":81},"SSD Team Group MP44Q 2 ТБ. NVMe PCIe 4.0. 7000 МБ/с."],
    ["storage-4-020","SSD Gigabyte G3NVME512G 512 ГБ","storage","Gigabyte",49990,0,40492,26,0,0,0,[],["NVMe PCIe 3.0","1900 МБ/с"],{"capacity":"512 ГБ","interface":"NVMe PCIe 3.0","formFactor":"M.2 2280","read":1900,"write":1200,"score":35},"SSD Gigabyte G3NVME512G 512 ГБ. NVMe PCIe 3.0. 1900 МБ/с."],
    ["storage-4-021","SSD Gigabyte Aorus Gen5 14000 1 ТБ","storage","Gigabyte",159990,0,129592,9,0,0,0,[],["NVMe PCIe 5.0","13600 МБ/с"],{"capacity":"1 ТБ","interface":"NVMe PCIe 5.0","formFactor":"M.2 2280","read":13600,"write":10200,"score":98},"SSD Gigabyte Aorus Gen5 14000 1 ТБ. NVMe PCIe 5.0. 13600 МБ/с."],
    ["storage-4-022","SSD Gigabyte Aorus 7000E 1 ТБ","storage","Gigabyte",125990,0,102052,16,0,0,0,[],["NVMe PCIe 4.0","7100 МБ/с"],{"capacity":"1 ТБ","interface":"NVMe PCIe 4.0","formFactor":"M.2 2280","read":7100,"write":6100,"score":67},"SSD Gigabyte Aorus 7000E 1 ТБ. NVMe PCIe 4.0. 7100 МБ/с."],
    ["storage-4-051","SSD Adata XPG Gammix S70 Blade 4 ТБ","storage","Adata",329990,0,267292,27,0,0,0,[],["NVMe PCIe 4.0","7400 МБ/с"],{"capacity":"4 ТБ","interface":"NVMe PCIe 4.0","formFactor":"M.2 2280","read":7400,"write":6400,"score":83},"SSD Adata XPG Gammix S70 Blade 4 ТБ. NVMe PCIe 4.0. 7400 МБ/с."],
    ["storage-4-070","SSD Kingston NV3 2 ТБ","storage","Kingston",165990,0,134452,16,0,0,0,[],["NVMe PCIe 4.0","6000 МБ/с"],{"capacity":"2 ТБ","interface":"NVMe PCIe 4.0","formFactor":"M.2 2280","read":6000,"write":5000,"score":75},"SSD Kingston NV3 2 ТБ. NVMe PCIe 4.0. 6000 МБ/с."],
    ["storage-4-071","SSD Kingston NV3 1 ТБ","storage","Kingston",85990,0,69652,23,0,0,0,[],["NVMe PCIe 4.0","6000 МБ/с"],{"capacity":"1 ТБ","interface":"NVMe PCIe 4.0","formFactor":"M.2 2280","read":6000,"write":4000,"score":60},"SSD Kingston NV3 1 ТБ. NVMe PCIe 4.0. 6000 МБ/с."],
    ["storage-4-072","SSD Kingston NV3 500 ГБ","storage","Kingston",58990,0,47782,6,0,0,0,[],["NVMe PCIe 4.0","5000 МБ/с"],{"capacity":"500 ГБ","interface":"NVMe PCIe 4.0","formFactor":"M.2 2280","read":5000,"write":3000,"score":54},"SSD Kingston NV3 500 ГБ. NVMe PCIe 4.0. 5000 МБ/с."],

    ["psu-5-000","Блок питания ATX 1000 W MSI MAG A1000GL PCIE5 II","psu","MSI",72990,0,59122,6,0,0,0,[],["1000 Вт","80 PLUS Gold"],{"wattage":1000,"efficiency":"80 PLUS Gold","formFactor":"ATX","score":83},"Блок питания ATX 1000 W MSI MAG A1000GL PCIE5 II. 1000 Вт. 80 PLUS Gold."],
    ["psu-5-001","Блок питания ATX 750 W DeepCool GamerStorm PF750D V2","psu","DeepCool",28990,0,23482,13,0,0,0,[],["750 Вт","80 PLUS Silver"],{"wattage":750,"efficiency":"80 PLUS Silver","formFactor":"ATX","score":62},"Блок питания ATX 750 W DeepCool GamerStorm PF750D V2. 750 Вт. 80 PLUS Silver."],
    ["psu-5-002","Блок питания ATX 650 W DeepCool GamerStorm PF650D V2","psu","DeepCool",25590,0,20728,20,0,0,0,[],["650 Вт","80 PLUS Silver"],{"wattage":650,"efficiency":"80 PLUS Silver","formFactor":"ATX","score":54},"Блок питания ATX 650 W DeepCool GamerStorm PF650D V2. 650 Вт. 80 PLUS Silver."],
    ["psu-5-007","Блок питания ATX 850 W HuntKey GX850K","psu","HuntKey",37490,0,30367,7,0,0,0,[],["850 Вт","80 PLUS Gold"],{"wattage":850,"efficiency":"80 PLUS Gold","formFactor":"ATX","score":70},"Блок питания ATX 850 W HuntKey GX850K. 850 Вт. 80 PLUS Gold."],
    ["psu-5-008","Блок питания SFX 750 W Lian Li SP750P V2 Gold","psu","Lian Li",63990,0,51832,14,0,0,0,[],["750 Вт","80 PLUS Gold"],{"wattage":750,"efficiency":"80 PLUS Gold","formFactor":"SFX","score":62},"Блок питания SFX 750 W Lian Li SP750P V2 Gold. 750 Вт. 80 PLUS Gold."],
    ["psu-5-009","Блок питания ATX 750 W Lian Li RB0750B","psu","Lian Li",35590,0,28828,21,0,0,0,[],["750 Вт","80 PLUS Bronze"],{"wattage":750,"efficiency":"80 PLUS Bronze","formFactor":"ATX","score":62},"Блок питания ATX 750 W Lian Li RB0750B. 750 Вт. 80 PLUS Bronze."],

    ["case-6-000","Корпус MSI MAG Pano M110R, Black","case","MSI",28990,0,23482,6,0,0,0,[],["mATX","Видеокарта до 410 мм"],{"formFactors":["mATX","ITX"],"maxGpuLength":410,"maxCoolerHeight":165,"psuFormFactor":"ATX","score":55},"Корпус MSI MAG Pano M110R, Black. mATX. Видеокарта до 410 мм."],
    ["case-6-001","Корпус PCCooler C3 T700 BK, Black","case","PCCooler",21990,0,17812,13,0,0,0,[],["ATX","Видеокарта до 400 мм"],{"formFactors":["ATX","mATX","ITX"],"maxGpuLength":400,"maxCoolerHeight":175,"psuFormFactor":"ATX","score":55},"Корпус PCCooler C3 T700 BK, Black. ATX. Видеокарта до 400 мм."],
    ["case-6-002","Корпус MSI MPG Velox 300R Airflow PZ, White","case","MSI",44590,0,36118,20,0,0,0,[],["ATX","Видеокарта до 400 мм"],{"formFactors":["ATX","mATX","ITX"],"maxGpuLength":400,"maxCoolerHeight":165,"psuFormFactor":"ATX","score":55},"Корпус MSI MPG Velox 300R Airflow PZ, White. ATX. Видеокарта до 400 мм."],
    ["case-6-005","Корпус MSI MPG Vixta 300R PZ, Black","case","MSI",48590,0,39358,17,0,0,0,[],["ATX","Видеокарта до 420 мм"],{"formFactors":["ATX","mATX","ITX"],"maxGpuLength":420,"maxCoolerHeight":165,"psuFormFactor":"ATX","score":55},"Корпус MSI MPG Vixta 300R PZ, Black. ATX. Видеокарта до 420 мм."],
    ["case-6-008","Корпус PCCooler C3 H501 BK, Black","case","PCCooler",15590,0,12628,14,0,0,0,[],["ATX","Видеокарта до 305 мм"],{"formFactors":["ATX","mATX","ITX"],"maxGpuLength":305,"maxCoolerHeight":152,"psuFormFactor":"ATX","score":55},"Корпус PCCooler C3 H501 BK, Black. ATX. Видеокарта до 305 мм."],

    ["cooling-7-000","Кулер ID-Cooling Frozn A620 PRO XE","cooling","ID-Cooling",18990,0,15382,6,0,0,0,[],["270 Вт","LGA1700, AM4, AM5"],{"sockets":["LGA1700","AM4","AM5"],"tdpRating":270,"type":"air","height":157,"score":67},"Кулер ID-Cooling Frozn A620 PRO XE. 270 Вт. LGA1700, AM4, AM5."],
    ["cooling-7-001","Кулер ID-Cooling Frozn A410 V2","cooling","ID-Cooling",11990,0,9712,13,0,0,0,[],["230 Вт","LGA1700, AM4, AM5"],{"sockets":["LGA1700","AM4","AM5"],"tdpRating":230,"type":"air","height":155,"score":57},"Кулер ID-Cooling Frozn A410 V2. 230 Вт. LGA1700, AM4, AM5."],
    ["cooling-7-002","Кулер MSI MAG Corefrozr AA13","cooling","MSI",10990,0,8902,20,0,0,0,[],["240 Вт","LGA1700, AM4, AM5"],{"sockets":["LGA1700","AM4","AM5"],"tdpRating":240,"type":"air","height":15,"score":60},"Кулер MSI MAG Corefrozr AA13. 240 Вт. LGA1700, AM4, AM5."],
    ["cooling-7-003","Кулер PCCooler R400 ARGB WH","cooling","PCCooler",8290,0,6715,27,0,0,0,[],["180 Вт","LGA1700, AM4, AM5"],{"sockets":["LGA1700","AM4","AM5"],"tdpRating":180,"type":"air","height":133,"score":45},"Кулер PCCooler R400 ARGB WH. 180 Вт. LGA1700, AM4, AM5."],
    ["cooling-7-004","Кулер ID-Cooling IS-67-XT Black","cooling","ID-Cooling",17990,0,14572,10,0,0,0,[],["150 Вт","LGA1700, AM4, AM5"],{"sockets":["LGA1700","AM4","AM5"],"tdpRating":150,"type":"air","height":67,"score":37},"Кулер ID-Cooling IS-67-XT Black. 150 Вт. LGA1700, AM4, AM5."],
    ["cooling-7-005","Кулер ID-Cooling IS-50X V3","cooling","ID-Cooling",12990,0,10522,17,0,0,0,[],["130 Вт","LGA1700, AM4, AM5"],{"sockets":["LGA1700","AM4","AM5"],"tdpRating":130,"type":"air","height":56,"score":32},"Кулер ID-Cooling IS-50X V3. 130 Вт. LGA1700, AM4, AM5."],
    ["cooling-8-000","СЖО MSI MPG CoreLiquid P22 360","cooling","MSI",67990,0,55072,6,0,0,0,[],["265 Вт","LGA1700, AM4, AM5"],{"sockets":["LGA1700","AM4","AM5"],"tdpRating":265,"type":"liquid","radiator":360,"score":66},"СЖО MSI MPG CoreLiquid P22 360. 265 Вт. LGA1700, AM4, AM5."],
    ["cooling-8-001","СЖО MSI MAG CoreLiquid A15 240","cooling","MSI",41990,0,34012,13,0,0,0,[],["300 Вт","LGA1700, AM4, AM5"],{"sockets":["LGA1700","AM4","AM5"],"tdpRating":300,"type":"liquid","radiator":240,"score":75},"СЖО MSI MAG CoreLiquid A15 240. 300 Вт. LGA1700, AM4, AM5."],

    ["monitor-9-000","Монитор 24\" Samsung Essential G3 G310 LS24HG310EIXCI 144 Гц","monitor","Samsung",49990,0,40492,6,0,0,0,[],["24\" · 1920×1080","IPS · 144 Гц"],{"diagonal":"24\"","resolution":"1920×1080","refresh":144,"panel":"IPS","score":52},"Монитор 24\" Samsung Essential G3 G310 LS24HG310EIXCI 144 Гц. 24\" · 1920×1080. IPS · 144 Гц."],
    ["monitor-9-002","Монитор 27\" MSI MAG 274QPF X30MV 300 Гц","monitor","MSI",216590,0,175438,20,0,0,0,[],["27\" · 2560×1440","Rapid VA · 300 Гц"],{"diagonal":"27\"","resolution":"2560×1440","refresh":300,"panel":"Rapid VA","score":92},"Монитор 27\" MSI MAG 274QPF X30MV 300 Гц. 27\" · 2560×1440. Rapid VA · 300 Гц."],
    ["monitor-9-009","Монитор 27\" AOC Gaming Q27G42ZE 260 Гц","monitor","AOC",115990,0,93952,21,0,0,0,[],["27\" · 2560×1440","Fast IPS · 260 Гц"],{"diagonal":"27\"","resolution":"2560×1440","refresh":260,"panel":"Fast IPS","score":84},"Монитор 27\" AOC Gaming Q27G42ZE 260 Гц. 27\" · 2560×1440. Fast IPS · 260 Гц."],
    ["monitor-9-010","Монитор 27\" AOC Q27B36X 144 Гц","monitor","AOC",87590,0,70948,28,0,0,0,[],["27\" · 2560×1440","IPS · 144 Гц"],{"diagonal":"27\"","resolution":"2560×1440","refresh":144,"panel":"IPS","score":60},"Монитор 27\" AOC Q27B36X 144 Гц. 27\" · 2560×1440. IPS · 144 Гц."],
    ["monitor-9-011","Монитор 27\" AOC AGON PRO AG276QZD2 280 Гц","monitor","AOC",360590,0,292078,11,0,0,0,[],["27\" · 2560×1440","QD OLED · 280 Гц"],{"diagonal":"27\"","resolution":"2560×1440","refresh":280,"panel":"QD OLED","score":88},"Монитор 27\" AOC AGON PRO AG276QZD2 280 Гц. 27\" · 2560×1440. QD OLED · 280 Гц."],
    ["monitor-9-014","Монитор 27\" MSI PRO MP272L 100 Гц","monitor","MSI",63990,0,51832,8,0,0,0,[],["27\" · 1920×1080","IPS · 100 Гц"],{"diagonal":"27\"","resolution":"1920×1080","refresh":100,"panel":"IPS","score":44},"Монитор 27\" MSI PRO MP272L 100 Гц. 27\" · 1920×1080. IPS · 100 Гц."],
    ["monitor-9-016","Монитор 23.8\" AOC 24B35HM2/01 100 Гц","monitor","AOC",37990,0,30772,22,0,0,0,[],["23.8\" · 1920×1080","VA · 100 Гц"],{"diagonal":"23.8\"","resolution":"1920×1080","refresh":100,"panel":"VA","score":44},"Монитор 23.8\" AOC 24B35HM2/01 100 Гц. 23.8\" · 1920×1080. VA · 100 Гц."],
    ["monitor-9-027","Монитор 34\" Xiaomi G34WQi 2026 180 Гц","monitor","Xiaomi",169990,0,137692,27,0,0,0,[],["34\" · 3440×1440","VA · 180 Гц"],{"diagonal":"34\"","resolution":"3440×1440","refresh":180,"panel":"VA","score":68},"Монитор 34\" Xiaomi G34WQi 2026 180 Гц. 34\" · 3440×1440. VA · 180 Гц."],
    ["monitor-9-029","Монитор 27\" Lenovo Legion 27Q-2c 240 Гц","monitor","Lenovo",139990,0,113392,17,0,0,0,[],["27\" · 2560×1440","VA · 240 Гц"],{"diagonal":"27\"","resolution":"2560×1440","refresh":240,"panel":"VA","score":80},"Монитор 27\" Lenovo Legion 27Q-2c 240 Гц. 27\" · 2560×1440. VA · 240 Гц."],
    ["monitor-9-035","Монитор 31.5\" MSI MAG 321UP X24 240 Гц","monitor","MSI",633590,0,513208,11,0,0,0,[],["31.5\" · 3840×2160","QD OLED · 240 Гц"],{"diagonal":"31.5\"","resolution":"3840×2160","refresh":240,"panel":"QD OLED","score":97},"Монитор 31.5\" MSI MAG 321UP X24 240 Гц. 31.5\" · 3840×2160. QD OLED · 240 Гц."],
    ["monitor-9-041","Монитор 27\" ASUS VY27UQ 60 Гц","monitor","ASUS",159990,0,129592,29,0,0,0,[],["27\" · 3840×2160","IPS · 60 Гц"],{"diagonal":"27\"","resolution":"3840×2160","refresh":60,"panel":"IPS","score":61},"Монитор 27\" ASUS VY27UQ 60 Гц. 27\" · 3840×2160. IPS · 60 Гц."],
    ["monitor-9-042","Монитор 27\" ASUS TUF Gaming VG27UQEL5A 80 Гц","monitor","ASUS",159990,0,129592,12,0,0,0,[],["27\" · 3840×2160","IPS · 80 Гц"],{"diagonal":"27\"","resolution":"3840×2160","refresh":80,"panel":"IPS","score":65},"Монитор 27\" ASUS TUF Gaming VG27UQEL5A 80 Гц. 27\" · 3840×2160. IPS · 80 Гц."],
    ["monitor-9-049","Монитор 27\" AOC Gaming Q27G4SRU/01 320 Гц","monitor","AOC",148590,0,120358,13,0,0,0,[],["27\" · 2560×1440","IPS · 320 Гц"],{"diagonal":"27\"","resolution":"2560×1440","refresh":320,"panel":"IPS","score":96},"Монитор 27\" AOC Gaming Q27G4SRU/01 320 Гц. 27\" · 2560×1440. IPS · 320 Гц."],
    ["monitor-9-053","Монитор 23.8\" Philips Evnia 24M2N3200NF/01 144 Гц","monitor","Philips",51590,0,41788,17,0,0,0,[],["23.8\" · 1920×1080","IPS · 144 Гц"],{"diagonal":"23.8\"","resolution":"1920×1080","refresh":144,"panel":"IPS","score":52},"Монитор 23.8\" Philips Evnia 24M2N3200NF/01 144 Гц. 23.8\" · 1920×1080. IPS · 144 Гц."],
    ["monitor-9-064","Монитор 27\" Xiaomi A27i 2026 144 Гц","monitor","Xiaomi",66990,0,54262,22,0,0,0,[],["27\" · 1920×1080","IPS · 144 Гц"],{"diagonal":"27\"","resolution":"1920×1080","refresh":144,"panel":"IPS","score":52},"Монитор 27\" Xiaomi A27i 2026 144 Гц. 27\" · 1920×1080. IPS · 144 Гц."],
    ["monitor-9-065","Монитор 24.5\" Gigabyte G25F2A EK 240 Гц","monitor","Gigabyte",79990,0,64792,29,0,0,0,[],["24.5\" · 1920×1080","SS IPS · 240 Гц"],{"diagonal":"24.5\"","resolution":"1920×1080","refresh":240,"panel":"SS IPS","score":72},"Монитор 24.5\" Gigabyte G25F2A EK 240 Гц. 24.5\" · 1920×1080. SS IPS · 240 Гц."],

    ["peripherals-10-000","Мышь ASUS MW203","peripherals","ASUS",14990,0,12142,6,0,0,0,[],["Беспроводная","2400 DPI"],{"kind":"mouse","dpi":2400,"connection":"Беспроводная","buttons":7,"score":31},"Мышь ASUS MW203. Беспроводная. 2400 DPI."],
    ["peripherals-10-002","Мышь Defender Slot MS-202","peripherals","Defender",2290,0,1855,20,0,0,0,[],["Беспроводная","3200 DPI"],{"kind":"mouse","dpi":3200,"connection":"Беспроводная","buttons":4,"score":34},"Мышь Defender Slot MS-202. Беспроводная. 3200 DPI."],
    ["peripherals-10-004","Мышь Defender Illusion GM-788","peripherals","Defender",3590,0,2908,10,0,0,0,[],["USB","3200 DPI"],{"kind":"mouse","dpi":3200,"connection":"USB","buttons":6,"score":34},"Мышь Defender Illusion GM-788. USB. 3200 DPI."],
    ["peripherals-10-005","Мышь MSI Versa 300 Wireless","peripherals","MSI",12990,0,10522,17,0,0,0,[],["Беспроводная","8000 DPI"],{"kind":"mouse","dpi":8000,"connection":"Беспроводная","buttons":6,"score":47},"Мышь MSI Versa 300 Wireless. Беспроводная. 8000 DPI."],
    ["peripherals-10-006","Мышь MSI Versa 300 Elite Wireless","peripherals","MSI",23590,0,19108,24,0,0,0,[],["Беспроводная","6400 DPI"],{"kind":"mouse","dpi":6400,"connection":"Беспроводная","buttons":6,"score":43},"Мышь MSI Versa 300 Elite Wireless. Беспроводная. 6400 DPI."],
    ["peripherals-10-008","Мышь A4Tech Bloody SG5 Pro","peripherals","A4Tech",24990,0,20242,14,0,0,0,[],["USB","30000 DPI"],{"kind":"mouse","dpi":30000,"connection":"USB","buttons":6,"score":96},"Мышь A4Tech Bloody SG5 Pro. USB. 30000 DPI."],
    ["peripherals-10-036","Мышь Logitech G305X Superlight","peripherals","Logitech",37390,0,30286,18,0,0,0,[],["Беспроводная","44000 DPI"],{"kind":"mouse","dpi":44000,"connection":"Беспроводная","buttons":7,"score":96},"Мышь Logitech G305X Superlight. Беспроводная. 44000 DPI."],
    ["peripherals-10-037","Мышь Logitech MX Master 4","peripherals","Logitech",58800,0,47628,25,0,0,0,[],["Беспроводная","8000 DPI"],{"kind":"mouse","dpi":8000,"connection":"Беспроводная","buttons":11,"score":47},"Мышь Logitech MX Master 4. Беспроводная. 8000 DPI."],
    ["peripherals-10-057","Мышь ASUS ROG Gladius III Wireless AimPoint","peripherals","ASUS",39990,0,32392,21,0,0,0,[],["Беспроводная","36000 DPI"],{"kind":"mouse","dpi":36000,"connection":"Беспроводная","buttons":6,"score":96},"Мышь ASUS ROG Gladius III Wireless AimPoint. Беспроводная. 36000 DPI."],
    ["peripherals-10-061","Мышь Logitech PRO X Superlight 2 SE","peripherals","Logitech",79990,0,64792,25,0,0,0,[],["Беспроводная","44000 DPI"],{"kind":"mouse","dpi":44000,"connection":"Беспроводная","buttons":5,"score":96},"Мышь Logitech PRO X Superlight 2 SE. Беспроводная. 44000 DPI."],
    ["peripherals-10-062","Мышь Logitech PRO X Superlight 2c","peripherals","Logitech",69990,0,56692,8,0,0,0,[],["Беспроводная","44000 DPI"],{"kind":"mouse","dpi":44000,"connection":"Беспроводная","buttons":5,"score":96},"Мышь Logitech PRO X Superlight 2c. Беспроводная. 44000 DPI."],
    ["peripherals-10-072","Мышь Razer Cobra HyperSpeed","peripherals","Razer",54990,0,44542,6,0,0,0,[],["Беспроводная","26000 DPI"],{"kind":"mouse","dpi":26000,"connection":"Беспроводная","buttons":8,"score":96},"Мышь Razer Cobra HyperSpeed. Беспроводная. 26000 DPI."],
    ["peripherals-11-002","Клавиатура MSI Forge GK600 TKL Wireless","peripherals","MSI",23990,0,19432,20,0,0,0,[],["USB / беспроводная","Механические"],{"kind":"keyboard","connection":"USB / беспроводная","switch":"Механические","score":46},"Клавиатура MSI Forge GK600 TKL Wireless. USB / беспроводная. Механические."],
    ["peripherals-11-003","Клавиатура A4Tech Bloody MS98 Plus","peripherals","A4Tech",24990,0,20242,27,0,0,0,[],["USB","Механические"],{"kind":"keyboard","connection":"USB","switch":"Механические","score":47},"Клавиатура A4Tech Bloody MS98 Plus. USB. Механические."],
    ["peripherals-11-005","Клавиатура A4Tech Bloody MS68 Plus","peripherals","A4Tech",24990,0,20242,17,0,0,0,[],["USB","Механические"],{"kind":"keyboard","connection":"USB","switch":"Механические","score":47},"Клавиатура A4Tech Bloody MS68 Plus. USB. Механические."],
    ["peripherals-11-007","Клавиатура HyperX Origins 2 1800","peripherals","HyperX",82890,0,67141,7,0,0,0,[],["USB","Механические"],{"kind":"keyboard","connection":"USB","switch":"Механические","score":90},"Клавиатура HyperX Origins 2 1800. USB. Механические."],
    ["peripherals-11-008","Клавиатура HyperX Eve 1800","peripherals","HyperX",33990,0,27532,14,0,0,0,[],["USB","Мембранные"],{"kind":"keyboard","connection":"USB","switch":"Мембранные","score":55},"Клавиатура HyperX Eve 1800. USB. Мембранные."],
    ["peripherals-11-009","Клавиатура HyperX Alloy Origins 2 65","peripherals","HyperX",68890,0,55801,21,0,0,0,[],["USB","Механические"],{"kind":"keyboard","connection":"USB","switch":"Механические","score":87},"Клавиатура HyperX Alloy Origins 2 65. USB. Механические."],
    ["peripherals-11-010","Клавиатура Defender Vinder GK-211","peripherals","Defender",5990,0,4852,28,0,0,0,[],["USB","Мембранные"],{"kind":"keyboard","connection":"USB","switch":"Мембранные","score":30},"Клавиатура Defender Vinder GK-211. USB. Мембранные."],
    ["peripherals-11-011","Клавиатура Defender Sanor GK-187","peripherals","Defender",15990,0,12952,11,0,0,0,[],["USB","Механические"],{"kind":"keyboard","connection":"USB","switch":"Механические","score":39},"Клавиатура Defender Sanor GK-187. USB. Механические."],
    ["peripherals-11-012","Клавиатура Defender Quick Gun GK-157","peripherals","Defender",14990,0,12142,18,0,0,0,[],["USB","Механические"],{"kind":"keyboard","connection":"USB","switch":"Механические","score":38},"Клавиатура Defender Quick Gun GK-157. USB. Механические."],
    ["peripherals-11-019","Клавиатура MSI Forge GK110","peripherals","MSI",7590,0,6148,19,0,0,0,[],["USB","Мембранные"],{"kind":"keyboard","connection":"USB","switch":"Мембранные","score":31},"Клавиатура MSI Forge GK110. USB. Мембранные."],
    ["peripherals-11-027","Клавиатура ASUS M605 ROG Falchion Ace","peripherals","ASUS",73590,0,59608,27,0,0,0,[],["USB","Механические"],{"kind":"keyboard","connection":"USB","switch":"Механические","score":90},"Клавиатура ASUS M605 ROG Falchion Ace. USB. Механические."],
    ["peripherals-11-029","Клавиатура Logitech G316 X 98","peripherals","Logitech",45990,0,37252,17,0,0,0,[],["USB","Механические"],{"kind":"keyboard","connection":"USB","switch":"Механические","score":66},"Клавиатура Logitech G316 X 98. USB. Механические."],
    ["peripherals-11-070","Клавиатура Logitech K250","peripherals","Logitech",7690,0,6229,16,0,0,0,[],["Bluetooth","Мембранные"],{"kind":"keyboard","connection":"Bluetooth","switch":"Мембранные","score":31},"Клавиатура Logitech K250. Bluetooth. Мембранные."],
    ["peripherals-11-072","Клавиатура Razer Ornata V3 Tenkeyless","peripherals","Razer",54990,0,44542,6,0,0,0,[],["USB","Механическо-мембранные"],{"kind":"keyboard","connection":"USB","switch":"Механическо-мембранные","score":74},"Клавиатура Razer Ornata V3 Tenkeyless. USB. Механическо-мембранные."],
    ["peripherals-12-007","Гарнитура Edifier CC300","peripherals","Edifier",13990,0,11332,7,0,0,0,[],["Bluetooth","Накладные"],{"kind":"headset","connection":"Bluetooth","score":34},"Гарнитура Edifier CC300. Bluetooth. Накладные."],
    ["peripherals-12-008","Гарнитура Edifier G15","peripherals","Edifier",10590,0,8578,14,0,0,0,[],["Проводная","Накладные"],{"kind":"headset","connection":"Проводная","score":32},"Гарнитура Edifier G15. Проводная. Накладные."],
    ["peripherals-12-012","Гарнитура Edifier WH880NB","peripherals","Edifier",24990,0,20242,18,0,0,0,[],["Bluetooth","Полноразмерные"],{"kind":"headset","connection":"Bluetooth","score":42},"Гарнитура Edifier WH880NB. Bluetooth. Полноразмерные."],
    ["peripherals-12-014","Гарнитура HyperX Cloud Stinger 3 Wireless","peripherals","HyperX",64990,0,52642,8,0,0,0,[],["Bluetooth","Полноразмерные"],{"kind":"headset","connection":"Bluetooth","score":71},"Гарнитура HyperX Cloud Stinger 3 Wireless. Bluetooth. Полноразмерные."],
    ["peripherals-12-016","Гарнитура Logitech G522 Lightspeed","peripherals","Logitech",71900,0,58239,22,0,0,0,[],["Bluetooth","Полноразмерные"],{"kind":"headset","connection":"Bluetooth","score":76},"Гарнитура Logitech G522 Lightspeed. Bluetooth. Полноразмерные."],
    ["peripherals-12-021","Гарнитура Logitech G Pro X3 Lightspeed","peripherals","Logitech",159990,0,129592,9,0,0,0,[],["Bluetooth","Полноразмерные"],{"kind":"headset","connection":"Bluetooth","score":96},"Гарнитура Logitech G Pro X3 Lightspeed. Bluetooth. Полноразмерные."],
    ["peripherals-12-027","Гарнитура HyperX Cloud Stinger 3","peripherals","HyperX",29990,0,24292,27,0,0,0,[],["Проводная","Накладные"],{"kind":"headset","connection":"Проводная","score":46},"Гарнитура HyperX Cloud Stinger 3. Проводная. Накладные."],
    ["peripherals-12-029","Гарнитура A4Tech Fstyler BR270","peripherals","A4Tech",10990,0,8902,17,0,0,0,[],["Bluetooth","Накладные"],{"kind":"headset","connection":"Bluetooth","score":32},"Гарнитура A4Tech Fstyler BR270. Bluetooth. Накладные."],
    ["peripherals-12-032","Гарнитура A4Tech Fstyler BH235","peripherals","A4Tech",9990,0,8092,14,0,0,0,[],["Bluetooth","Накладные"],{"kind":"headset","connection":"Bluetooth","score":32},"Гарнитура A4Tech Fstyler BH235. Bluetooth. Накладные."],
    ["peripherals-12-040","Гарнитура ASUS ROG Kithara A702","peripherals","ASUS",131990,0,106912,22,0,0,0,[],["Проводная","Полноразмерные"],{"kind":"headset","connection":"Проводная","score":96},"Гарнитура ASUS ROG Kithara A702. Проводная. Полноразмерные."],
    ["peripherals-12-041","Гарнитура ASUS ROG Cetra II Core","peripherals","ASUS",27990,0,22672,29,0,0,0,[],["Проводная","Внутриканальные"],{"kind":"headset","connection":"Проводная","score":44},"Гарнитура ASUS ROG Cetra II Core. Проводная. Внутриканальные."],
    ["peripherals-12-048","Гарнитура HyperX Cloud Flight 2 Wireless","peripherals","HyperX",84490,0,68437,6,0,0,0,[],["Bluetooth","Полноразмерные"],{"kind":"headset","connection":"Bluetooth","score":85},"Гарнитура HyperX Cloud Flight 2 Wireless. Bluetooth. Полноразмерные."]
  ];







  /* ------------------------------- Промокоды ------------------------------ */
  seed.promos = [
    { code: 'BYTE10', type: 'percent', value: 10, min: 280000, description: 'Скидка 10% на заказ от 280 000 ₸', active: true, used: 47 },
    { code: 'START5', type: 'percent', value: 5, min: 0, description: 'Скидка 5% на первый заказ', active: true, used: 132 },
    { code: 'UPGRADE15', type: 'percent', value: 15, min: 680000, description: 'Скидка 15% на сборку ПК от 680 000 ₸', active: true, used: 18 },
    { code: 'FREESHIP', type: 'fixed', value: 2990, min: 85000, description: 'Бесплатная доставка от 85 000 ₸', active: true, used: 96 },
    { code: 'GPU2025', type: 'fixed', value: 17000, min: 340000, description: '17 000 ₸ при покупке видеокарты (архив)', active: false, used: 205 }
  ];

  /* --------------------------- Демо-пользователи -------------------------- */
  /* Пароль всех демо-аккаунтов: demo1234                                   */
  seed.demoUsers = [
    { id: 'u-alex', name: 'Алексей Морозов', email: 'alex.morozov@mail.ru', phone: '+7 701 220-14-77', password: 'demo1234' },
    { id: 'u-maria', name: 'Мария Ветрова', email: 'maria.vetrova@gmail.com', phone: '+7 705 118-30-05', password: 'demo1234' },
    { id: 'u-ivan', name: 'Иван Селезнёв', email: 'ivan.seleznev@yandex.ru', phone: '+7 747 774-92-16', password: 'demo1234' },
    { id: 'u-olga', name: 'Ольга Ким', email: 'olga.kim@inbox.ru', phone: '+7 702 405-71-23', password: 'demo1234' },
    { id: 'u-pavel', name: 'Павел Гордеев', email: 'pavel.gordeev@mail.ru', phone: '+7 708 330-56-48', password: 'demo1234' },
    { id: 'u-nikita', name: 'Никита Крылов', email: 'nikita.krylov@gmail.com', phone: '+7 771 601-45-90', password: 'demo1234' }
  ];

  /* ------------------------------ Демо-отзывы ----------------------------- */
  /* status: published | pending | rejected (pending ждёт модерации в админке) */
  seed.demoReviews = [
    { productId: 'gpu-rtx4060', userId: 'u-alex', author: 'Алексей Морозов', rating: 5, daysAgo: 9, status: 'published', likes: 21,
      text: 'Взял для 1080p — тянет Cyberpunk с трассировкой на высоких + DLSS. Карта холодная и тихая, приросли к ней 2 вентилятора в корпусе.',
      reply: 'Спасибо за отзыв! Напомним: для RTX 4060 рекомендуем БП от 550 Вт с 8-pin.' },
    { productId: 'cpu-r7-7800x3d', userId: 'u-ivan', author: 'Иван Селезнёв', rating: 5, daysAgo: 15, status: 'published', likes: 34,
      text: 'Перешёл с i7-10700KF. В CS2 и World of Tanks кадры выросли в 1,4 раза, температуры в пределах 70 °C под кулером Peerless Assassin.',
      reply: 'Отличная сборка! Для 7800X3D главное — включить EXPO в BIOS.' },
    { productId: 'ssd-kingston-nv2-1tb', userId: 'u-maria', author: 'Мария Ветрова', rating: 4, daysAgo: 22, status: 'published', likes: 12,
      text: 'Цена супер, система грузится за 8 секунд. Под долгой записью больших файлов скорость падает, но для игр и системы хватает.' },
    { productId: 'cool-tf120', userId: 'u-pavel', author: 'Павел Гордеев', rating: 5, daysAgo: 6, status: 'published', likes: 18,
      text: 'За свои деньги — лучший кулер рынка. Держит Ryzen 7 5800X в стресс-тесте на 78 °C. Вентиляторы почти не слышно.',
      reply: 'Согласны! В комплекте есть термопаста и крепления под AM5.' },
    { productId: 'pc-gaming-pro', userId: 'u-olga', author: 'Ольга Ким', rating: 5, daysAgo: 4, status: 'published', likes: 9,
      text: 'Заказала сыну. Приехало в сборе, с уложенными кабелями и установленной Windows. Игрушки летают, спасибо за пунктуальную доставку!' },
    { productId: 'mb-h610m', userId: 'u-nikita', author: 'Никита Крылов', rating: 3, daysAgo: 11, status: 'published', likes: 5,
      text: 'Для офиса норм, но всего два слота памяти и один M.2. Если планируете апгрейд — берите B760.' },
    { productId: 'mon-msi-27-2k', userId: 'u-alex', author: 'Алексей Морозов', rating: 5, daysAgo: 30, status: 'published', likes: 15,
      text: 'Перешёл с 1080p 60 Гц — разница космическая. 180 Гц в шутерах дают заметное преимущество.' },
    { productId: 'psu-cx750', userId: 'u-ivan', author: 'Иван Селезнёв', rating: 4, daysAgo: 41, status: 'published', likes: 7,
      text: 'Работает второй год, кабели длинные, вентилятор не слышно. Провода не модульные — пришлось повозиться с укладкой.' },
    { productId: 'ram-trident-ddr5-32', userId: 'u-maria', author: 'Мария Ветрова', rating: 5, daysAgo: 17, status: 'published', likes: 11,
      text: 'С Ryzen 7 7700 завелись на 6000 МГц через EXPO с первого раза. Подсветка синхронизируется с платой.' },
    { productId: 'case-4000d', userId: 'u-pavel', author: 'Павел Гордеев', rating: 5, daysAgo: 55, status: 'published', likes: 14,
      text: 'Продуваемость реально отличная: температуры GPU упали на 6 °C по сравнению со старым корпусом с глухой панелью.' },
    { productId: 'headset-cloud2', userId: 'u-olga', author: 'Ольга Ким', rating: 5, daysAgo: 2, status: 'published', likes: 3,
      text: 'Микрофон чистый, коллеги в голосовом чате слышат без помех. Амбушюры из пены с эффектом памяти не давят.' },
    { productId: 'gpu-rx7600', userId: 'u-nikita', author: 'Никита Крылов', rating: 2, daysAgo: 3, status: 'pending', likes: 0,
      text: 'Драйвер подглючивает в старых играх, пришлось откатываться на предыдущую версию. В новых релизах всё ок.',
      reply: '' },
    { productId: 'cpu-i5-12400f', userId: 'u-maria', author: 'Мария Ветрова', rating: 5, daysAgo: 8, status: 'published', likes: 6,
      text: 'Идеальный вариант под бюджетную сборку: 65 Вт, греется мало, в играх не упирается в 4060.' },
    { productId: 'ssd-samsung-980-500', userId: 'u-pavel', author: 'Павел Гордеев', rating: 1, daysAgo: 5, status: 'rejected', likes: 1,
      text: 'Ожидал большего, скорость не дотягивает до заявленной. Возможно, брак, буду обращаться в сервис.', reply: '' }
  ];
  /* ------- Демонстрационная история продаж за последние N дней ------------ */
  /* Детерминированный генератор: данные стабильны между перезагрузками      */
  /* и дают наполненные графики в дашборде администратора.                   */
  seed.makeOrders = function (products, users, opts) {
    var U = BS.util;
    opts = opts || {};
    var days = opts.days || 90;
    var count = opts.count || 210;
    var rnd = U.rng(opts.seed || 20260227);
    var cities = [
      { city: 'Алматы', address: 'пр. Абая, 12, кв. 45' },
      { city: 'Астана', address: 'ул. Кабанбай батыра, 88, кв. 12' },
      { city: 'Шымкент', address: 'пр. Тауке хана, 34, кв. 7' },
      { city: 'Караганда', address: 'ул. Букетова, 24, оф. 302' },
      { city: 'Актобе', address: 'пр. Абилкайыр хана, 101, кв. 66' },
      { city: 'Тараз', address: 'ул. Толе би, 155, кв. 18' },
      { city: 'Павлодар', address: 'ул. Ломова, 42, кв. 9' }
    ];
    var payments = ['Картой онлайн', 'Картой онлайн', 'Единый QR', 'Единый QR', 'При получении'];
    var deliveryTypes = ['Курьер до двери', 'Курьер до двери', 'Самовывоз из пункта выдачи', 'Экспресс-доставка'];
    var statusPool = ['delivered', 'delivered', 'delivered', 'delivered', 'delivered', 'shipped', 'shipped', 'processing', 'new', 'cancelled'];
    var orders = [];
    for (var i = 0; i < count; i++) {
      /* Смещение к «сегодня»: recent-заказы встречаются чаще */
      var daysAgo = Math.floor(Math.pow(rnd(), 0.72) * days);
      var createdAt = Date.now() - daysAgo * 86400000 - Math.floor(rnd() * 82800000);
      var itemsCount = 1 + (rnd() < 0.42 ? 1 : 0) + (rnd() < 0.16 ? 1 : 0);
      var used = {}, items = [], subtotal = 0;
      for (var k = 0; k < itemsCount; k++) {
        var product = products[Math.floor(rnd() * products.length)];
        if (used[product.id]) continue;
        used[product.id] = true;
        var qty = rnd() < 0.12 ? 2 : 1;
        var price = rnd() < 0.28 ? product.price : (product.oldPrice || product.price);
        subtotal += price * qty;
        items.push({ productId: product.id, name: product.name, categoryId: product.categoryId, price: price, qty: qty });
      }
      if (!items.length) continue;
      var promo = null, discount = 0;
      if (rnd() < 0.34) {
        var promos = seed.promos.filter(function (p) { return p.active; });
        promo = promos[Math.floor(rnd() * promos.length)];
        if (promo && subtotal >= promo.min) {
          discount = promo.type === 'percent' ? Math.round(subtotal * promo.value / 100) : promo.value;
        } else { promo = null; }
      }
      var deliveryCost = subtotal >= BS.util.APP.freeDeliveryFrom ? 0 : BS.util.APP.deliveryCost;
      var total = Math.max(subtotal - discount + deliveryCost, 0);
      var status = statusPool[Math.floor(rnd() * statusPool.length)];
      if (daysAgo < 2 && (status === 'delivered')) status = 'shipped';
      var user = users.length ? users[Math.floor(rnd() * users.length)] : null;
      var place = cities[Math.floor(rnd() * cities.length)];
      var guestName = ['Гость', 'Покупатель', 'Клиент'][Math.floor(rnd() * 3)] + ' ' + (i + 1);
      var customer = user
        ? { name: user.name, email: user.email, phone: user.phone }
        : { name: guestName, email: 'guest' + (1000 + i) + '@bytestore.kz', phone: '+7 700 000-00-' + U.pad(i % 100) };
      orders.push({
        id: 'ord-demo-' + i,
        number: 'BS-' + (24000 + i),
        userId: user ? user.id : null,
        customer: customer,
        city: place.city,
        address: place.address,
        items: items,
        subtotal: subtotal,
        discount: discount,
        deliveryCost: deliveryCost,
        total: total,
        promoCode: promo ? promo.code : '',
        payment: payments[Math.floor(rnd() * payments.length)],
        deliveryType: deliveryTypes[Math.floor(rnd() * deliveryTypes.length)],
        status: status,
        comment: '',
        source: reviewSource(rnd),
        createdAt: createdAt,
        history: buildHistory(status, createdAt)
      });
    }
    function reviewSource(r) { return ['Каталог', 'Каталог', 'ИИ-конфигуратор', 'Каталог', 'Чат-бот', 'Готовая сборка'][Math.floor(r * 6)]; }
    function buildHistory(status, created) {
      var chain = ['new', 'processing', 'shipped', 'delivered'];
      var steps = status === 'cancelled' ? ['new', 'cancelled'] : chain.slice(0, chain.indexOf(status) + 1);
      var ts = created;
      return steps.map(function (st, idx) {
        ts += (idx === 0 ? 0 : 3600000 * (6 + idx * 9));
        return { status: st, ts: Math.min(ts, Date.now()) };
      });
    }
    return orders.sort(function (a, b) { return a.createdAt - b.createdAt; });
  };

  /* ---------------- Демонстрационная посещаемость витрины ----------------- */
  seed.makeVisits = function (days, perDay, seedNum) {
    var U = BS.util, rnd = U.rng(seedNum || 777), out = [];
    for (var d = days; d >= 0; d--) {
      var day = Date.now() - d * 86400000;
      var weekend = [0, 6].indexOf(new Date(day).getDay()) !== -1;
      var visits = Math.round((perDay + rnd() * perDay * 0.5) * (weekend ? 1.25 : 1));
      for (var v = 0; v < visits; v++) {
        out.push(day - Math.floor(rnd() * 82800000) + Math.floor(rnd() * 3600000));
      }
    }
    return out.filter(function (t) { return t <= Date.now(); });
  };
})();


