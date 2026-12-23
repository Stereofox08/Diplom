/* ==========================================================================
   ByteStore — Аутентификация пользователей (регистрация, вход, профиль)
   Пароли хранятся только в виде соли и результата PBKDF2.
   ========================================================================== */
(function () {
  'use strict';

  var BS = (window.BS = window.BS || {});
  var U = BS.util, db = BS.db;
  var auth = (BS.auth = {});

  var SESSION_KEY = db.SESSION_KEY;

  /* ------------------------------- Сессия --------------------------------- */
  auth.session = function () { return U.storage.get(SESSION_KEY, null); };
  auth.userId = function () {
    var session = auth.session();
    return session ? session.userId : null;
  };
  auth.user = function () {
    var id = auth.userId();
    return id ? db.user(id) : null;
  };
  auth.isLoggedIn = function () {
    var user = auth.user();
    return !!(user && user.status !== 'blocked');
  };
  auth.initials = function (name) {
    var parts = String(name || '').trim().split(/\s+/);
    return ((parts[0] || '?')[0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
  };
  auth.firstName = function () {
    var user = auth.user();
    return user ? String(user.name).split(' ')[0] : '';
  };
  function saveSession(user) {
    return U.storage.set(SESSION_KEY, { userId: user.id, name: user.name, role: user.role, ts: Date.now() });
  }

  /* ------------------------------ Валидация ------------------------------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zа-я]{2,}$/i;
  auth.validateEmail = function (email) {
    if (!email) return 'Укажите e-mail';
    if (!EMAIL_RE.test(String(email).trim())) return 'Некорректный e-mail (пример: client@mail.kz)';
    return null;
  };
  auth.validatePhone = function (phone) {
    var digits = String(phone || '').replace(/\D/g, '');
    if (digits.length < 10) return 'Укажите телефон в формате +7 999 123-45-67';
    return null;
  };
  auth.validatePassword = function (password) {
    if (!password || String(password).length < 6) return 'Пароль должен содержать минимум 6 символов';
    return null;
  };

  /* ------------------------------ Регистрация ----------------------------- */
  function isAdminLogin(login) {
    return String(login || '').trim().toLowerCase() === db.state.admin.login.toLowerCase();
  }

  function findLogin(login) {
    var key = String(login || '').trim().toLowerCase();
    return db.state.users.find(function (u) { return u.login && u.login.toLowerCase() === key; });
  }

  async function derive(password, salt) {
    var enc = new TextEncoder();
    var key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    var bytes = await crypto.subtle.deriveBits({
      name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 600000
    }, key, 256);
    return btoa(String.fromCharCode.apply(null, new Uint8Array(bytes)));
  }

  function newSalt() {
    return btoa(String.fromCharCode.apply(null, crypto.getRandomValues(new Uint8Array(16))));
  }

  function beginSession(user) {
    if (!saveSession(user)) return {ok:false, message:'Не удалось сохранить вход в браузере.'};
    db.transferCart('guest', user.id);
    db.track('login', { label: user.login });
    db.save();
    return {ok:true, user:user, message:'Вход выполнен'};
  }

  auth.register = async function (data) {
    var login = String(data.login || '').trim();
    if (!/^[\p{L}\p{N}_.-]{1,32}$/u.test(login)) {
      return {ok:false, message:'Логин может содержать до 32 букв, цифры, точку, дефис и подчёркивание.'};
    }
    if (isAdminLogin(login)) return {ok:false, message:'Этот логин зарезервирован для администратора.'};
    var error = auth.validatePassword(data.password);
    if (error) return {ok:false, message:error};
    if (!U.storage.available) return {ok:false, message:'Разрешите сохранение данных сайта в браузере.'};
    var salt = newSalt();
    var hash = await derive(data.password, salt);
    db.state = db.load() || db.state;
    if (findLogin(login)) return {ok:false, message:'Этот логин уже занят.'};
    var user = {
      id: U.uid('u'), login: login, name: login, email: '', phone: '',
      salt: salt, passHash: hash, role: 'user', status: 'active',
      bonus: 10000, newsletter: false, createdAt: Date.now(), lastLogin: Date.now()
    };
    db.state.users.push(user);
    if (!db.save()) {
      db.state.users.pop();
      return {ok:false, message:'В браузере недостаточно места для сохранения аккаунта.'};
    }
    db.track('register', {label:login});
    return beginSession(user);
  };

  auth.login = async function (login, password) {
    db.state = db.load() || db.state;
    var user = findLogin(login);
    // Сохраняем доступ покупателям, зарегистрированным до резервирования логина.
    if (!user || await derive(password, user.salt) !== user.passHash) {
      if (isAdminLogin(login)) {
        var result = await db.adminLogin(login, password);
        if (result.ok) result.admin = true;
        return result;
      }
      return {ok:false, message:'Неверный логин или пароль.'};
    }
    if (user.status === 'blocked') return {ok:false, message:'Аккаунт заблокирован.'};
    user.lastLogin = Date.now();
    return beginSession(user);
  };

  auth.logout = function () {
    var user = auth.user();
    if (user) {
      db.audit('Выход пользователя ' + user.login, user.name);
      db.track('logout', { label: user.login });
      db.save();
    }
    U.storage.remove(SESSION_KEY);
    return true;
  };

  /* ------------------------------- Профиль -------------------------------- */
  auth.updateProfile = function (patch) {
    var user = auth.user();
    if (!user) return { ok: false, message: 'Требуется вход' };
    user = Object.assign({}, user);
    patch = patch || {};
    var errors = {};
    if (patch.name !== undefined) {
      if (!String(patch.name).trim()) errors.name = 'Укажите имя';
      else user.name = String(patch.name).trim();
    }
    if (patch.email !== undefined) {
      var emailError = patch.email && auth.validateEmail(patch.email);
      if (emailError) errors.email = emailError;
      else {
        var existing = patch.email && db.userByEmail(patch.email);
        if (existing && existing.id !== user.id) errors.email = 'Этот e-mail занят другим аккаунтом';
        else user.email = String(patch.email).trim();
      }
    }
    if (patch.phone !== undefined) {
      var phoneError = patch.phone && auth.validatePhone(patch.phone);
      if (phoneError) errors.phone = phoneError;
      else user.phone = String(patch.phone).trim();
    }
    if (patch.newsletter !== undefined) user.newsletter = !!patch.newsletter;
    if (Object.keys(errors).length) return { ok: false, errors: errors, message: 'Проверьте данные' };
    Object.assign(auth.user(), user);
    saveSession(user);
    db.audit('Обновлён профиль ' + user.login, user.name);
    db.save();
    return { ok: true, message: 'Профиль сохранён', user: user };
  };

  auth.changePassword = function (current, next, next2) {
    var user = auth.user();
    if (!user) return Promise.resolve({ ok: false, message: 'Требуется вход' });
    if (next !== next2) return Promise.resolve({ ok: false, message: 'Новые пароли не совпадают' });
    var passError = auth.validatePassword(next);
    if (passError) return Promise.resolve({ ok: false, message: passError });
    return derive(current, user.salt).then(function (hash) {
      if (hash !== user.passHash) return { ok: false, message: 'Текущий пароль неверен' };
      var salt = newSalt();
      return derive(next, salt).then(function (newHash) {
        user.salt = salt;
        user.passHash = newHash;
        db.audit('Смена пароля пользователя ' + user.login, user.name);
        db.save();
        return { ok: true, message: 'Пароль изменён' };
      });
    });
  };

  /** Защита страниц: неавторизованных отправляем на вход с возвратом. */
  auth.requireLogin = function (nextUrl) {
    if (auth.isLoggedIn()) return true;
    var target = nextUrl || (window.location.pathname.split('/').pop() + window.location.search);
    window.location.href = 'login.html?next=' + encodeURIComponent(target);
    return false;
  };

})();
