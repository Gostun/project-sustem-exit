// --- Мок база пользователей ---
const registeredUsers = [
    { login: 'Natalya1', password: 'natalyas' },
    { login: 'Natalya2', password: 'natalyas', twoFA: true }, // этому логину требуется 2FA
    { login: 'Natalya3', password: 'natalyas' },
    { login: 'Natalya4', password: 'natalyas' },
];


// --- DOM ---
const loginInput = document.getElementById('login');
const passwordInput = document.getElementById('password');
const knop = document.getElementById('knop');
const loginError = document.getElementById('loginError');
const passwordError = document.getElementById('passwordError');
const welcomeUsername = document.getElementById('welcomeUsername');
const successMessage = document.getElementById('successMessage');
const twofaInfo = document.getElementById('twofaInfo');
const twofaError = document.getElementById('twofaError');
// 2FA элементы из разметки
const twoFactorEl = document.querySelector('.two-factor');
const codeInputsWrap = document.querySelector('.code-inputs');
const codeInputs = document.querySelectorAll('.code-inputs input');
const btnNewCode = document.getElementById('new_code');
const btnContinue = document.getElementById('continue');

// --- Валидация ---
function validateLogin(login) {
    const loginRegex = /^[a-zA-Z0-9]{3,20}$/;
    return loginRegex.test(login);
}

function validatePassword(password) {
    return password.length >= 8;
}

// --- UI helpers ---
function clearErrorsAndMessages() {
    if (loginError) loginError.textContent = '';
    if (passwordError) passwordError.textContent = '';
    if (successMessage) successMessage.style.display = 'none';
}

function showError(el, msg) {
    if (el) el.textContent = msg;
}

function showSuccess(login) {
    if (welcomeUsername) welcomeUsername.textContent = login;
    if (successMessage) successMessage.style.display = 'block';
}


// hide is sick 2fa
function hideLoginStep() {
    var header = document.querySelector('.container h2');
    if (header) header.style.display = 'none';
    if (loginInput) loginInput.style.display = 'none';
    if (passwordInput) passwordInput.style.display = 'none';
    if (knop) knop.style.display = 'none';
    if (loginError) loginError.style.display = 'none';
    if (passwordError) passwordError.style.display = 'none';
}

function showLoginStep() {
    var header = document.querySelector('.container h2');
    if (header) header.style.display = '';
    if (loginInput) loginInput.style.display = '';
    if (passwordInput) passwordInput.style.display = '';
    if (knop) knop.style.display = '';
    if (loginError) {
        loginError.style.display = '';
        loginError.textContent = '';
    }
    if (passwordError) {
        passwordError.style.display = '';
        passwordError.textContent = '';
    }
}

function set2FAInfo(msg) {
    if (!twofaInfo) return;
    twofaInfo.textContent = msg;
    twofaInfo.style.display = msg ? 'block' : 'none';
}

function set2FAError(msg) {
    if (!twofaError) return;
    twofaError.textContent = msg;
    twofaError.style.display = msg ? 'block' : 'none';
    if (msg) { // мини-тряска
        twofaError.classList.remove('shake');
        void twofaError.offsetWidth; // reflow
        twofaError.classList.add('shake');
    }
}

function clear2FAFeedback() {
    set2FAInfo('');
    set2FAError('');
}
// --- 2FA helpers ---
let pendingUser = null; // ждем потдтверждение кода
let current2FACode = null; // сгенерированный код

function generate2FACode() {
    current2FACode = String(Math.floor(100000 + Math.random() * 900000));
    // в алерт показывает демо код
    alert(`Ваш одноразовый код: ${current2FACode}`);
    return current2FACode;
}

function reset2FAInputs() {
    codeInputs.forEach((inp) => (inp.value = ''));
}
// прячет первую модалку входа
function show2FA() {
    hideLoginStep();
    clear2FAFeedback();
    if (twoFactorEl) {
        twoFactorEl.style.display = 'block';
        setTimeout(function() { if (codeInputs && codeInputs[0]) codeInputs[0].focus(); }, 0);
        hideLoginStep();
    }
}

// закрывает модалку, чистит состояние (если вход не завершен возвращает форму)
function hide2FA() {
    if (twoFactorEl) twoFactorEl.style.display = 'none';
    reset2FAInputs();
    clear2FAFeedback();
    current2FACode = null;
    pendingUser = null;

    if (successMessage && successMessage.style.display !== 'block') {
        showLoginStep();
    }
}

// авто-переход по полям 2FA
codeInputs.forEach((input, idx) => {
    input.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\D/g, '').slice(0, 1);
        if (e.target.value && idx < codeInputs.length - 1) {
            codeInputs[idx + 1].focus();
        }
    });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !e.target.value && idx > 0) {
            codeInputs[idx - 1].focus();
        }
    });
});
// кнопки
// генерирует новый код
btnNewCode && btnNewCode.addEventListener('click', () => {
    if (!pendingUser) return;
    clear2FAFeedback();
    generate2FACode();
});
// continue собирает 6 цифр, сравнивает с current 2FAcode вмето alert выводиться в модалке и добавляется таймер на Get new 
btnContinue && btnContinue.addEventListener('click', () => {
    if (!pendingUser) return;

    const entered = Array.from(codeInputs).map(i => i.value).join('');
    if (entered.length !== 6) {
        set2FAError('Введите 6-значный код.');
        return;
    }
    if (entered !== current2FACode) {
        set2FAInfo('');
        set2FAError('Неверный код. Попробуйте снова.');
        reset2FAInputs();
        codeInputs[0] && codeInputs[0].focus();
        return;
    }

    // успех
    const userLogin = pendingUser.login;
    hide2FA();
    showSuccess(userLogin);
});

// Обработчик входа
knop && knop.addEventListener('click', () => {
    clearErrorsAndMessages();

    const login = (loginInput && loginInput.value ? loginInput.value : '').trim();
    const password = (passwordInput && passwordInput.value) || '';

    // клиентские проверки поиск пользователя и сравнение пороля
    let hasError = false;
    if (!validateLogin(login)) {
        showError(loginError, 'Логин должен содержать только латинские буквы/цифры и быть длиной 3–20 символов.');
        hasError = true;
    }
    if (!validatePassword(password)) {
        showError(passwordError, 'Пароль должен быть не менее 8 символов.');
        hasError = true;
    }
    if (hasError) return;

    // проверка пользователя
    const user = registeredUsers.find((u) => u.login === login);
    if (!user) {
        showError(loginError, 'Пользователь с таким именем не найден.');
        return;
    }
    if (user.password !== password) {
        showError(passwordError, 'Неверный пароль.');
        return;
    }

    // если требуется 2FA — запускаем
    if (user.twoFA) {
        pendingUser = user;
        show2FA();
        generate2FACode();
        return;
    }

    // иначе обычный успех
    showSuccess(login);
    if (loginInput) loginInput.value = '';
    if (passwordInput) passwordInput.value = '';
});


const lers = null;
null == undefuend
const alt = Boolean('false');
console.log(alt);

const las = Number.isFinite('0')
console.log(las)