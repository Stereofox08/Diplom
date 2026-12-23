/* Локальные аккаунты учебного магазина. */
(function () {
  'use strict';
  var BS = window.BS, U = BS.util, pages = BS.pages = BS.pages || {};

  function show(register) {
    var root = U.$('#pageContent');
    var target = U.qs('next') || '';
    var next = /^(?:account|cart|favorites|configurator|index|catalog|product)\.html(?:\?[^#]*)?$/.test(target)
      ? target : 'account.html';
    var title = register ? 'Регистрация' : 'Вход';
    var action = register ? 'Создать аккаунт' : 'Войти';
    var other = (register ? 'login' : 'register') + '.html?next=' + encodeURIComponent(next);
    if (BS.auth.isLoggedIn()) {
      root.innerHTML = '<section class="local-auth card"><h1>Вы уже вошли</h1><p>' +
        U.esc(BS.auth.user().login) + '</p><a href="account.html">Личный кабинет</a>' +
        '<button class="btn btn--outline" type="button">Выйти</button></section>';
      root.querySelector('button').onclick = function () { BS.auth.logout(); location.reload(); };
      return;
    }
    root.innerHTML = '<section class="local-auth card"><h1>' + title + '</h1>' +
      '<form data-' + (register ? 'register' : 'login') + '-form method="post">' +
      '<label for="login">Логин</label><input class="input" name="login" id="login" ' +
      'autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="32" required>' +
      '<label for="password">Пароль</label><div class="local-password">' +
      '<input class="input" name="password" id="password" type="password" autocomplete="' +
      (register ? 'new-password' : 'current-password') + '" required>' +
      '<button type="button" data-toggle-password aria-label="Показать пароль">' +
      BS.icon('eye', {size:19}) + '</button></div>' +
      (register ? '<small>Не менее 6 символов. Используйте учебный пароль.</small>' : '') +
      '<p role="alert"></p><button type="submit" class="btn btn--primary btn--block">' + action +
      '</button></form><p>' + (register ? 'Уже есть аккаунт? ' : 'Нет аккаунта? ') +
      '<a href="' + U.attr(other) + '">' + (register ? 'Войти' : 'Зарегистрироваться') +
      '</a></p><small>Аккаунт хранится в этом браузере. При очистке данных сайта он удалится.</small></section>';
    var form = root.querySelector('form'), toggle = form.querySelector('[data-toggle-password]');
    var password = form.elements.password;
    toggle.onclick = function () {
      var visible = password.type === 'password';
      password.type = visible ? 'text' : 'password';
      toggle.setAttribute('aria-label', visible ? 'Скрыть пароль' : 'Показать пароль');
      toggle.innerHTML = BS.icon(visible ? 'eye-off' : 'eye', {size:19});
    };
    form.onsubmit = async function (event) {
      event.preventDefault();
      var button = form.querySelector('[type=submit]'), error = form.querySelector('[role=alert]');
      if (button.disabled) return;
      button.disabled = true;
      error.textContent = '';
      try {
        var login = form.elements.login.value;
        var result = register ? await BS.auth.register({login:login, password:password.value})
          : await BS.auth.login(login, password.value);
        if (result.ok) { location.assign(result.admin ? 'admin.html' : next); return; }
        error.textContent = result.message;
      } catch (e) {
        error.textContent = 'Проверьте доступ к хранилищу браузера. Откройте сайт через HTTPS или localhost.';
      }
      button.disabled = false;
    };
  }

  pages.login = { init:function () { show(false); } };
  pages.register = { init:function () { show(true); } };
})();
