/* ==========================================================================
   ByteStore — API иконок и рейтинга + генератор изображений товаров
   ========================================================================== */
(function () {
  'use strict';

  var BS = (window.BS = window.BS || {});

  BS.icons = Object.assign(BS.icons || {}, {
    'github': '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>',
    'youtube': '<path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><path d="M9.75 15.02l5.75-3.27-5.75-3.27v6.54z"/>',
    'telegram': '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>',
    'vk': '<path d="M12.9 17.3c-5.3 0-8.5-3.7-8.6-9.7h2.6c.1 4.4 2.2 6.3 3.7 6.7V7.6h2.5v4c1.5-.2 3-1.7 3.5-4h2.5c-.4 2.7-1.9 4.2-3 4.9 1.1.6 2.8 2 3.4 4.8h-2.8c-.5-1.8-1.8-3.1-3.6-3.4v3.4h-.2z"/>'
  });

  /**
   * HTML-строка с иконкой.
   * @param {string} name — ключ из BS.icons
   * @param {{size:number,cls:string,fill:boolean,stroke:number}} [opts]
   */
  BS.icon = function (name, opts) {
    opts = opts || {};
    var body = BS.icons[name] || BS.icons['info'];
    var size = opts.size || 20;
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="' +
      (opts.fill ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="' +
      (opts.stroke || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" class="' +
      (opts.cls || '') + '" aria-hidden="true">' + body + '</svg>';
  };
  BS.hasIcon = function (name) { return !!BS.icons[name]; };

  /** Звёзды рейтинга 0..5 (полузакрашенная звезда = .5) */
  BS.stars = function (rating, opts) {
    opts = opts || {};
    var size = opts.size || 15;
    var full = Math.round((Number(rating) || 0) * 2) / 2;
    var out = '';
    for (var i = 1; i <= 5; i++) {
      var on = i <= Math.floor(full);
      var half = !on && (full - Math.floor(full)) >= 0.5 && i === Math.ceil(full);
      out += '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="' +
        (on ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.6" class="' +
        (on || half ? 'on' : 'off') + '"' + (half ? ' opacity=".6"' : '') +
        '><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>';
    }
    return '<span class="stars' + (opts.cls ? ' ' + opts.cls : '') + '">' + out + '</span>';
  };

  /**
   * Изображение товара. Если у товара есть реальный URL — отдаём <img>,
   * иначе генерируем SVG-иллюстрацию по категории (работает офлайн).
   */
  BS.art = function (product, opts) {
    opts = opts || {};
    if (!product) return '';
    var cat = (BS.db && BS.db.category(product.categoryId)) || {};
    var alt = BS.util.esc(product.name || 'Товар');
    if (product.image && /^(https?:|data:|\.|\/)/.test(product.image)) {
      return '<img src="' + BS.util.attr(product.image) + '" alt="' + alt + '" loading="lazy">';
    }
    if (product.categoryId === 'prebuilt') return '<img src="css/tower.svg" alt="' + alt + '" loading="lazy">';
    var spec = product.specs || {};
    var tone = product.brand === 'AMD' ? '#e17239' : product.brand === 'Intel' ? '#247dcc' : '#637fff';
    function rect(x,y,w,h,c,r) {
      return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(r || 0)+'" fill="'+c+'"/>';
    }
    function row(n,x,y,step,w,h,c) {
      var out = '';
      for (var i=0;i<n;i++) out += rect(x+i*step,y,w,h,c,1);
      return out;
    }
    function fan(x,y,scale) {
      var blades = '';
      for (var i=0;i<9;i++) blades += '<path transform="rotate('+i*40+')" d="M0 -6Q-10 -23 6 -30Q16 -29 18 -24Q6 -20 6 -3Z" fill="#536277"/>';
      return '<g transform="translate('+x+' '+y+') scale('+scale+')"><circle r="36" fill="#101622" stroke="#788495" stroke-width="2"/>' +
        blades + '<circle r="9" fill="#222e42" stroke="#8c9db6"/></g>';
    }
    function type(text,x,y,size,c) {
      return '<text x="'+x+'" y="'+y+'" font-family="Arial,sans-serif" font-weight="700" font-size="'+size+'" text-anchor="middle" fill="'+c+'">'+BS.util.esc(String(text))+'</text>';
    }
    var ink='#202b3a', steel='#424f62', gold='#cba052', silver='#c5cfdc', light='#eff5ff';
    var art = '';
    switch (product.categoryId) {
      case 'cpu':
        art = rect(91,52,138,141,'#1b4045',5)+rect(91,48,138,138,'#25605e',5)+
          row(14,99,54,9,6,4,gold)+row(14,99,176,9,6,4,gold)+
          rect(104,67,112,105,'#7c8691',6)+rect(104,62,112,105,silver,6)+
          '<path fill="#dde5ed" d="M105 67H214L106 160Z"/>'+rect(116,77,30,4,tone)+
          type(product.brand,160,113,21,ink)+type(spec.socket,160,136,12,steel);
        break;
      case 'gpu':
        art = rect(49,76,222,95,ink,8)+rect(49,68,222,95,steel,8)+rect(44,60,6,120,'#828f9c')+
          rect(65,171,105,6,gold)+row(9,142,93,5,2,46,ink)+fan(100,116,1.13)+fan(220,116,1.13)+
          rect(138,73,44,4,tone)+type(spec.vram+' GB',160,154,10,light);
        break;
      case 'ram':
        art = [0,1].map(function (i) {
          return '<g transform="translate('+i*18+' '+i*52+')">'+rect(44,65,214,43,ink,4)+row(30,48,108,7,6,4,gold)+
            rect(47,65,208,4,tone)+row(5,52,75,12,8,26,steel)+type(spec.type+'   '+spec.speed,182,92,14,light)+'</g>';
        }).join('');
        break;
      case 'storage':
        art = rect(43,91,226,60,'#23434a',5)+row(10,268,98,1,1,45,gold)+
          row(3,57,99,46,40,44,ink)+rect(199,99,60,44,light,2)+type(spec.capacity,229,125,14,ink)+row(13,205,131,4,2,7,steel);
        break;
      case 'motherboard':
        art = rect(87,39,146,160,ink,3)+rect(96,45,22,74,steel)+rect(128,60,48,48,silver,2)+
          rect(134,66,36,36,steel)+row(4,187,46,9,6,82,'#798ba7')+rect(99,135,118,6,light)+
          rect(99,155,76,5,'#8392a9')+rect(99,175,76,5,'#8392a9')+rect(182,150,39,38,steel)+type(spec.chipset,201,173,10,light);
        break;
      case 'monitor':
        art = rect(150,149,20,42,steel)+rect(111,186,98,6,ink,2)+rect(49,47,222,126,ink,5)+
          rect(54,52,212,112,'#4765c5')+'<path fill="#29418d" d="M54 146L130 79L171 126L210 91L266 135V164H54Z"/>'+
          type(spec.refresh+' Hz',158,115,24,light);
        break;
      case 'case':
        art = '<path d="M95 55L139 35H224L181 55Z" fill="#70819b"/><path d="M181 55L224 35V172L181 193Z" fill="#344561"/>'+
          rect(95,55,86,138,ink)+fan(138,92,.86)+fan(138,158,.86);
        break;
      case 'psu':
        art = rect(75,66,170,110,ink,5)+fan(132,121,1.32)+type(spec.wattage+'W',211,121,16,light)+rect(188,132,45,4,gold);
        break;
      case 'cooling':
        art = rect(102,62,116,116,steel,9)+fan(160,120,1.47)+row(4,135,179,13,9,8,gold);
        break;
      default:
        var accent = {Logitech:'#54bbeb',Razer:'#74de75',HyperX:'#f55e62',MSI:'#df5361',ASUS:'#bd99fe',A4Tech:'#ff795a'}[product.brand] || '#97a7c1';
        if (spec.kind === 'mouse') {
          var wide = spec.buttons > 6;
          art = (spec.connection === 'USB' ? '<path d="M160 62Q158 39 183 25" fill="none" stroke="#43556c" stroke-width="4"/>' : '') +
            (wide ? '<path d="M119 97Q102 139 106 160Q140 203 189 177L183 90Z" fill="#506178"/>' : '') +
            rect(118,58,84,126,ink,38) + '<path d="M119 106Q160 123 201 106M160 58V114" stroke="#53637a" stroke-width="2" fill="none"/>' +
            rect(155,74,10,23,accent,4) + rect(157,76,6,19,steel,3) +
            (spec.buttons > 4 ? rect(116,109,5,12,accent,2)+rect(116,125,5,12,steel,2) : '') +
            type(product.brand,160,151,10,light);
        } else if (spec.kind === 'headset') {
          art = '<path d="M105 146V109A55 55 0 0 1 215 109V146" stroke="#283851" stroke-width="15" fill="none"/>' +
            rect(89,112,37,64,ink,14)+rect(194,112,37,64,ink,14) +
            rect(94,121,7,43,accent,3)+rect(219,121,7,43,accent,3) +
            '<path d="M107 162Q111 193 151 191" stroke="#52647c" stroke-width="5" fill="none"/>'+rect(145,186,20,10,ink,5);
        } else {
          var compact = /TKL|Tenkeyless|MS68| 65|Falchion/i.test(product.name);
          var count = compact ? 12 : 16, edge = 160 - count*8;
          art = rect(edge-5,76,count*16+9,89,ink,6);
          for (var j=0;j<4;j++) art += row(count,edge,82+j*16,16,13,13,steel);
          art += row(count,edge,146,16,13,12,steel)+rect(edge+48,146,94,12,accent,2)+rect(edge,82,13,13,accent,2);
        }
    }
    return '<svg viewBox="0 0 320 240" role="img" aria-label="'+alt+'" xmlns="http://www.w3.org/2000/svg">'+
      '<g transform="rotate(-8 160 120)">'+art+'</g></svg>';
  };
})();
