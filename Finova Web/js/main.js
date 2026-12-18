// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCuI5v8G6GFHpOXqYLJFSePgRMe6gxDHTY",
  authDomain: "zenly-de1ae.firebaseapp.com",
  databaseURL: "https://zenly-de1ae-default-rtdb.firebaseio.com",
  projectId: "zenly-de1ae",
  storageBucket: "zenly-de1ae.firebasestorage.app",
  messagingSenderId: "90247601039",
  appId: "1:90247601039:web:8df4ffa304fc9f66c389fa",
  measurementId: "G-J7CRRXNPYW"
};

// Initialize Firebase
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.database();

class FinTrackApp {
  constructor() {
    this.user = null;
    this.transactions = [];
    this.budgets = [];
    this.savings = [];
    this.accounts = [];
    this.debts = [];
    this.loans = [];
    this.loanFilter = 'all';
    this._isProcessingLoanAccruals = false;
    this.settings = {
      currency: 'COP',
      language: 'es',
      notifications: true,
      dailySummary: false,
      budgetAlerts: true
    };

    this.expenseChart = null;
    this.categoryChart = null;
    this.incomeExpenseChart = null;
    this.expenseCategoryChart = null;

    this.currentPage = 'dashboard';
    this.currentEditType = null; // 'income', 'expense', 'budget'
    this.currentEditId = null;
    this.init();
  }

  init() {
    this.bindEvents();
    this.bindAuthEvents();
    this.bindProfileEvents();
    this.initializeCharts();
    this.initThemeAndPrivacy();
    this.initPinLock();
    this.showPage('dashboard');

    // Escuchar estado de autenticación en Firebase
    auth.onAuthStateChanged((user) => {
      if (user) {
        this.user = user;
        document.getElementById('auth-modal').style.display = 'none';
        document.getElementById('logout-btn').style.display = 'inline-block';
        const displayName = user.displayName || user.email.split('@')[0];
        document.getElementById('user-display-name').textContent = displayName;
        document.getElementById('user-email').textContent = user.email || '';

        // Renderizar avatares y actualizar perfil
        this.renderUserAvatars(displayName, user.photoURL);
        this.updateProfileSection();

        // Conectar a Firebase Realtime Database para los nodos de este usuario ($uid)
        this.listenToUserData();
      } else {
        this.user = null;
        this.detachUserData();
        this.transactions = [];
        this.budgets = [];
        document.getElementById('user-display-name').textContent = 'Sin sesión';
        document.getElementById('user-email').textContent = 'Inicie sesión';
        document.getElementById('logout-btn').style.display = 'none';
        document.getElementById('auth-modal').style.display = 'flex';
        this.renderUserAvatars('Sin sesión', null);
        this.updateUI();
      }
    });
  }

  bindAuthEvents() {
    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');
    const formLogin = document.getElementById('form-login-container');
    const formRegister = document.getElementById('form-register-container');

    tabLogin.addEventListener('click', () => {
      tabLogin.classList.add('active');
      tabRegister.classList.remove('active');
      formLogin.style.display = 'block';
      formRegister.style.display = 'none';
    });

    tabRegister.addEventListener('click', () => {
      tabRegister.classList.add('active');
      tabLogin.classList.remove('active');
      formRegister.style.display = 'block';
      formLogin.style.display = 'none';
    });

    document.getElementById('login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;

      auth.signInWithEmailAndPassword(email, password)
        .catch((error) => {
          Swal.fire({
            title: 'Error de autenticación',
            text: error.message,
            icon: 'error'
          });
        });
    });

    document.getElementById('register-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('register-name').value;
      const email = document.getElementById('register-email').value;
      const password = document.getElementById('register-password').value;

      auth.createUserWithEmailAndPassword(email, password)
        .then((userCredential) => {
          const user = userCredential.user;
          return user.updateProfile({ displayName: name }).then(() => {
            return db.ref(`users/${user.uid}`).set({
              name: name,
              email: email,
              settings: this.settings
            });
          });
        })
        .catch((error) => {
          Swal.fire({
            title: 'Error al registrarse',
            text: error.message,
            icon: 'error'
          });
        });
    });

    const googleLoginBtn = document.getElementById('google-login-btn');
    if (googleLoginBtn) {
      googleLoginBtn.addEventListener('click', () => {
        const provider = new firebase.auth.GoogleAuthProvider();
        auth.signInWithPopup(provider)
          .then((result) => {
            const user = result.user;
            return db.ref(`users/${user.uid}`).update({
              name: user.displayName || user.email.split('@')[0],
              email: user.email,
              photoURL: user.photoURL || '',
              lastLogin: new Date().toISOString()
            });
          })
          .catch((error) => {
            console.error('Error Google Auth:', error.code, error.message);
            if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
              return;
            }

            let userMsg = error.message;
            if (error.code === 'auth/operation-not-supported-in-this-environment' || window.location.protocol === 'file:') {
              userMsg = 'Para iniciar sesión con Google debes abrir la app mediante un servidor local (http://localhost) o servidor web, no abriendo el archivo HTML directamente en el navegador (file://).';
            } else if (error.code === 'auth/unauthorized-domain') {
              userMsg = `El dominio actual (${window.location.hostname}) no está autorizado en tu Consola de Firebase -> Authentication -> Settings -> Authorized domains.`;
            } else if (error.code === 'auth/configuration-not-found' || error.code === 'auth/admin-restricted-operation') {
              userMsg = 'Debes habilitar el proveedor "Google" en tu Consola de Firebase (Authentication -> Sign-in method -> Google).';
            }

            Swal.fire({
              title: 'Inicio de Sesión con Google',
              html: `<p style="margin-bottom: 12px; font-size: 0.95rem;">${userMsg}</p><small style="color: #64748b; font-family: monospace;">Código: ${error.code}</small>`,
              icon: 'error',
              confirmButtonText: 'Entendido'
            });
          });
      });
    }

    document.getElementById('logout-btn').addEventListener('click', () => {
      Swal.fire({
        title: '¿Cerrar sesión?',
        text: 'Saldrás de tu cuenta de Zenly',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sí, salir',
        cancelButtonText: 'Cancelar'
      }).then((result) => {
        if (result.isConfirmed) {
          auth.signOut();
        }
      });
    });
  }

  bindProfileEvents() {
    // Clic en perfil de barra lateral
    const sidebarProfileBtn = document.getElementById('sidebar-profile-btn');
    if (sidebarProfileBtn) {
      sidebarProfileBtn.addEventListener('click', (e) => {
        if (e.target.closest('#logout-btn')) return;
        this.showPage('profile');
      });
    }

    // Botón Ver Perfil desde Configuración
    const goToProfileBtn = document.getElementById('go-to-profile-btn');
    if (goToProfileBtn) {
      goToProfileBtn.addEventListener('click', () => {
        this.showPage('profile');
      });
    }

    // Botón Avatar de Perfil en la barra superior móvil
    const mobileHeaderUserBtn = document.getElementById('mobile-header-user-btn');
    if (mobileHeaderUserBtn) {
      mobileHeaderUserBtn.addEventListener('click', () => {
        this.showPage('profile');
      });
    }

    // Selección de avatares predefinidos
    const avatarPresets = document.getElementById('avatar-presets');
    if (avatarPresets) {
      avatarPresets.addEventListener('click', (e) => {
        const btn = e.target.closest('.avatar-preset-btn');
        if (btn) {
          document.querySelectorAll('.avatar-preset-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          const avatarIcon = btn.dataset.avatar;
          this.selectedAvatarIcon = avatarIcon;

          document.getElementById('edit-profile-photo-url').value = '';
          this.renderUserAvatars(
            this.user ? (this.user.displayName || this.user.email.split('@')[0]) : 'Usuario',
            null,
            avatarIcon
          );
        }
      });
    }

    // Botón de insignia de cámara para foco rápido
    const btnQuickAvatar = document.getElementById('btn-quick-avatar');
    if (btnQuickAvatar) {
      btnQuickAvatar.addEventListener('click', () => {
        const editForm = document.getElementById('profile-edit-form');
        if (editForm) {
          editForm.scrollIntoView({ behavior: 'smooth' });
          document.getElementById('edit-profile-name').focus();
        }
      });
    }

    // Guardar cambios de perfil
    const profileEditForm = document.getElementById('profile-edit-form');
    if (profileEditForm) {
      profileEditForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!this.user) {
          Swal.fire({ title: 'Atención', text: 'Debes iniciar sesión primero', icon: 'warning' });
          return;
        }

        const newName = document.getElementById('edit-profile-name').value.trim();
        const newPhotoUrl = document.getElementById('edit-profile-photo-url').value.trim();

        if (!newName) {
          Swal.fire({ title: 'Atención', text: 'Por favor ingresa un nombre válido', icon: 'warning' });
          return;
        }

        const profileData = { displayName: newName };
        if (newPhotoUrl) {
          profileData.photoURL = newPhotoUrl;
        } else {
          profileData.photoURL = '';
        }

        this.user.updateProfile(profileData)
          .then(() => {
            return db.ref(`users/${this.user.uid}`).update({
              name: newName,
              photoURL: newPhotoUrl,
              avatarIcon: this.selectedAvatarIcon || null,
              updatedAt: new Date().toISOString()
            });
          })
          .then(() => {
            document.getElementById('user-display-name').textContent = newName;
            this.updateProfileSection();
            Swal.fire({
              title: '¡Perfil Actualizado!',
              text: 'Tu información personal ha sido guardada con éxito.',
              icon: 'success',
              timer: 1800,
              showConfirmButton: false
            });
          })
          .catch((error) => {
            Swal.fire({ title: 'Error al actualizar', text: error.message, icon: 'error' });
          });
      });
    }

    // Enviar correo de restablecimiento de contraseña
    const btnSendPasswordReset = document.getElementById('btn-send-password-reset');
    if (btnSendPasswordReset) {
      btnSendPasswordReset.addEventListener('click', () => {
        if (!this.user || !this.user.email) return;
        auth.sendPasswordResetEmail(this.user.email)
          .then(() => {
            Swal.fire({
              title: 'Correo Enviado',
              text: `Hemos enviado las instrucciones para restablecer tu contraseña a: ${this.user.email}`,
              icon: 'info'
            });
          })
          .catch((error) => {
            Swal.fire({ title: 'Error', text: error.message, icon: 'error' });
          });
      });
    }

    // Copiar UID de Firebase
    const btnCopyUid = document.getElementById('btn-copy-uid');
    if (btnCopyUid) {
      btnCopyUid.addEventListener('click', () => {
        if (!this.user) return;
        navigator.clipboard.writeText(this.user.uid).then(() => {
          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'ID de usuario copiado',
            showConfirmButton: false,
            timer: 1500
          });
        });
      });
    }

    // Cerrar sesión desde la página de perfil
    const profileLogoutBtn = document.getElementById('profile-logout-btn');
    if (profileLogoutBtn) {
      profileLogoutBtn.addEventListener('click', () => {
        document.getElementById('logout-btn').click();
      });
    }
  }

  updateProfileSection() {
    if (!this.user) return;

    const name = this.user.displayName || this.user.email.split('@')[0];
    const email = this.user.email || '';
    const uid = this.user.uid || '';
    const photoURL = this.user.photoURL || '';

    const fullNameEl = document.getElementById('profile-full-name');
    const emailDisplayEl = document.getElementById('profile-email-display');
    const uidDisplayEl = document.getElementById('profile-uid-display');
    const editNameEl = document.getElementById('edit-profile-name');
    const editEmailEl = document.getElementById('edit-profile-email');
    const editPhotoEl = document.getElementById('edit-profile-photo-url');

    if (fullNameEl) fullNameEl.textContent = name;
    if (emailDisplayEl) emailDisplayEl.textContent = email;
    if (uidDisplayEl) uidDisplayEl.textContent = uid;
    if (editNameEl) editNameEl.value = name;
    if (editEmailEl) editEmailEl.value = email;
    if (editPhotoEl) editPhotoEl.value = photoURL;

    // Estadísticas de actividad
    const totalTx = this.transactions ? this.transactions.length : 0;
    const activeBudgets = this.budgets ? this.budgets.length : 0;

    let totalIncome = 0;
    let totalExpense = 0;

    if (this.transactions) {
      this.transactions.forEach(t => {
        const val = parseFloat(t.amount) || 0;
        if (t.type === 'income') totalIncome += val;
        if (t.type === 'expense') totalExpense += val;
      });
    }

    let savingRate = 0;
    if (totalIncome > 0) {
      savingRate = Math.max(0, Math.round(((totalIncome - totalExpense) / totalIncome) * 100));
    }

    const txStatEl = document.getElementById('profile-stat-transactions');
    const budgetStatEl = document.getElementById('profile-stat-budgets');
    const savingStatEl = document.getElementById('profile-stat-savings');

    if (txStatEl) txStatEl.textContent = totalTx;
    if (budgetStatEl) budgetStatEl.textContent = activeBudgets;
    if (savingStatEl) savingStatEl.textContent = `${savingRate}%`;

    // Renderizar avatares
    this.renderUserAvatars(name, photoURL, this.selectedAvatarIcon);
  }

  renderUserAvatars(name, photoURL, selectedIcon = null) {
    const sidebarAvatar = document.getElementById('sidebar-avatar');
    const profileAvatarDisplay = document.getElementById('profile-avatar-display');
    const mobileTopAvatar = document.getElementById('mobile-top-avatar');
    const mobileTopUsername = document.getElementById('mobile-top-username');

    if (mobileTopUsername && name) {
      const firstName = name.trim().split(' ')[0];
      mobileTopUsername.textContent = `¡Hola, ${firstName}!`;
    }

    if (photoURL && photoURL.trim() !== '') {
      const imgHtml = `<img src="${photoURL}" alt="${name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">`;
      if (sidebarAvatar) sidebarAvatar.innerHTML = imgHtml;
      if (profileAvatarDisplay) profileAvatarDisplay.innerHTML = imgHtml;
      if (mobileTopAvatar) mobileTopAvatar.innerHTML = imgHtml;
    } else if (selectedIcon) {
      let iconHtml = `<i class="fas fa-${selectedIcon}"></i>`;
      if (selectedIcon === 'zenly-logo') {
        iconHtml = `<img src="./images/finanxy.png" alt="Zenly" style="width: 100%; height: 100%; object-fit: contain; border-radius: 50%;">`;
      }
      if (sidebarAvatar) sidebarAvatar.innerHTML = iconHtml;
      if (profileAvatarDisplay) profileAvatarDisplay.innerHTML = iconHtml;
      if (mobileTopAvatar) mobileTopAvatar.innerHTML = iconHtml;
    } else {
      const parts = name.trim().split(' ');
      let initials = parts[0] ? parts[0][0].toUpperCase() : 'Z';
      if (parts.length > 1 && parts[1]) {
        initials += parts[1][0].toUpperCase();
      }
      if (sidebarAvatar) sidebarAvatar.innerHTML = `<span style="font-weight: 700; font-size: 0.95rem; color: #ffffff;">${initials}</span>`;
      if (profileAvatarDisplay) profileAvatarDisplay.innerHTML = `<span style="font-weight: 700; font-size: 2rem; color: #ffffff;">${initials}</span>`;
      if (mobileTopAvatar) mobileTopAvatar.innerHTML = `<span style="font-weight: 700; font-size: 0.8rem; color: #ffffff;">${initials}</span>`;
    }
  }

  listenToUserData() {
    if (!this.user) return;
    const uid = this.user.uid;

    // Escuchar transacciones bajo transactions/$uid
    db.ref(`transactions/${uid}`).on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        this.transactions = Object.keys(data).map(key => ({
          ...data[key],
          id: key
        }));
      } else {
        this.transactions = [];
      }
      this.updateUI();
      if (this.currentPage === 'expenses') this.updateExpensesSection();
      if (this.currentPage === 'income') this.updateIncomeSection();
      if (this.currentPage === 'budget') this.updateBudgetSection();
      if (this.currentPage === 'reports') this.updateReportsSection();
      if (this.currentPage === 'profile') this.updateProfileSection();
    });

    // Escuchar presupuestos bajo budgets/$uid
    db.ref(`budgets/${uid}`).on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        this.budgets = Object.keys(data).map(key => ({
          ...data[key],
          id: key
        }));
      } else {
        this.budgets = [];
      }
      if (this.currentPage === 'budget') this.updateBudgetSection();
    });

    // Escuchar metas de ahorro bajo savings/$uid
    db.ref(`savings/${uid}`).on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        this.savings = Object.keys(data).map(key => ({
          ...data[key],
          id: key
        }));
      } else {
        this.savings = [];
      }
      if (this.currentPage === 'savings') this.updateSavingsSection();
    });

    // Escuchar fondos bajo accounts/$uid
    db.ref(`accounts/${uid}`).on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        this.accounts = Object.keys(data).map(key => ({
          ...data[key],
          id: key
        }));
      } else {
        this.accounts = [];
      }
      this.updateAccountSelects();
      if (this.currentPage === 'accounts') this.updateAccountsSection();
      this.updateUI();
    });

    // Escuchar deudas bajo debts/$uid
    db.ref(`debts/${uid}`).on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        this.debts = Object.keys(data).map(key => ({
          ...data[key],
          id: key
        }));
      } else {
        this.debts = [];
      }
      if (this.currentPage === 'debts') this.updateDebtsSection();
    });

    // Escuchar préstamos personales bajo loans/$uid
    db.ref(`loans/${uid}`).on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        this.loans = Object.keys(data).map(key => ({
          ...data[key],
          id: key
        }));
      } else {
        this.loans = [];
      }
      this.processLoanInterestAccruals();
      if (this.currentPage === 'loans') this.updateLoansSection();
    });

    // Escuchar configuración bajo users/$uid/settings
    db.ref(`users/${uid}/settings`).on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        this.settings = data;
        document.getElementById('currency-select').value = this.settings.currency || 'COP';
        document.getElementById('language-select').value = this.settings.language || 'es';
        document.getElementById('notifications-toggle').checked = !!this.settings.notifications;
        document.getElementById('daily-summary').checked = !!this.settings.dailySummary;
        document.getElementById('budget-alerts').checked = !!this.settings.budgetAlerts;
        if (this.settings.pinConfig) {
          if (this.settings.pinConfig.enabled && this.settings.pinConfig.pin) {
            this.pinEnabled = true;
            this.pinCode = this.settings.pinConfig.pin;
            localStorage.setItem('zenly_pin_enabled', 'true');
            localStorage.setItem('zenly_pin_code', this.pinCode);
          } else if (this.settings.pinConfig.enabled === false) {
            this.pinEnabled = false;
            this.pinCode = null;
            localStorage.removeItem('zenly_pin_enabled');
            localStorage.removeItem('zenly_pin_code');
          }
          this.updatePinSecurityUI();
        }
        this.updateUI();
      }
    });
  }

  detachUserData() {
    if (this.user) {
      const uid = this.user.uid;
      db.ref(`transactions/${uid}`).off();
      db.ref(`budgets/${uid}`).off();
      db.ref(`savings/${uid}`).off();
      db.ref(`accounts/${uid}`).off();
      db.ref(`debts/${uid}`).off();
      db.ref(`loans/${uid}`).off();
      db.ref(`users/${uid}/settings`).off();
    }
    this.accounts = [];
    this.debts = [];
    this.loans = [];
  }

  saveSettings() {
    if (this.user) {
      db.ref(`users/${this.user.uid}/settings`).set(this.settings);
    }
  }

  initThemeAndPrivacy() {
    // Tema Oscuro
    const savedTheme = localStorage.getItem('zenly_theme') || (this.settings && this.settings.theme);
    if (savedTheme === 'dark') {
      this.toggleDarkMode(true);
    }

    // Modo Privacidad
    const savedPrivacy = localStorage.getItem('zenly_privacy') === 'true' || (this.settings && this.settings.privacyMode);
    if (savedPrivacy) {
      this.togglePrivacyMode(true);
    }
  }

  toggleDarkMode(forceState) {
    const isDark = forceState !== undefined ? forceState : !document.body.classList.contains('dark-mode');
    document.body.classList.toggle('dark-mode', isDark);

    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
      themeBtn.title = isDark ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro';
      themeBtn.classList.toggle('active', isDark);
    }

    const themeCheckbox = document.getElementById('dark-theme-toggle');
    if (themeCheckbox) {
      themeCheckbox.checked = isDark;
    }

    localStorage.setItem('zenly_theme', isDark ? 'dark' : 'light');
    if (!this.settings) this.settings = {};
    this.settings.theme = isDark ? 'dark' : 'light';
    if (this.user) this.saveSettings();

    this.updateChartColors(isDark);
  }

  updateChartColors(isDark) {
    if (typeof Chart === 'undefined') return;
    const textColor = isDark ? '#94a3b8' : '#64748b';
    const titleColor = isDark ? '#f8fafc' : '#1e293b';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)';

    [this.expenseChart, this.categoryChart, this.incomeExpenseChart, this.expenseCategoryChart].forEach(chart => {
      if (!chart || !chart.options) return;

      if (chart.options.plugins) {
        if (chart.options.plugins.title) {
          chart.options.plugins.title.color = titleColor;
        }
        if (chart.options.plugins.legend && chart.options.plugins.legend.labels) {
          chart.options.plugins.legend.labels.color = textColor;
        }
      }

      if (chart.options.scales) {
        Object.keys(chart.options.scales).forEach(scaleKey => {
          const scale = chart.options.scales[scaleKey];
          if (scale) {
            if (scale.ticks) scale.ticks.color = textColor;
            if (scale.grid) scale.grid.color = gridColor;
          }
        });
      }

      try {
        chart.update('none');
      } catch (err) {
        console.warn('Error al actualizar colores del gráfico:', err);
      }
    });
  }

  togglePrivacyMode(forceState) {
    const isPrivacy = forceState !== undefined ? forceState : !document.body.classList.contains('privacy-active');
    document.body.classList.toggle('privacy-active', isPrivacy);

    const privacyBtn = document.getElementById('privacy-toggle-btn');
    if (privacyBtn) {
      privacyBtn.innerHTML = isPrivacy ? '<i class="fas fa-eye-slash"></i>' : '<i class="fas fa-eye"></i>';
      privacyBtn.title = isPrivacy ? 'Mostrar Saldos' : 'Ocultar Saldos (Modo Privacidad)';
      privacyBtn.classList.toggle('active', isPrivacy);
    }

    const privacyCheckbox = document.getElementById('privacy-mode-toggle');
    if (privacyCheckbox) {
      privacyCheckbox.checked = isPrivacy;
    }

    localStorage.setItem('zenly_privacy', isPrivacy ? 'true' : 'false');
    if (!this.settings) this.settings = {};
    this.settings.privacyMode = isPrivacy;
    if (this.user) this.saveSettings();
  }

  /* ==========================================
     MÉTODOS DE SEGURIDAD POR PIN (PWA MÓVIL)
     ========================================== */
  initPinLock() {
    this.pinEnabled = localStorage.getItem('zenly_pin_enabled') === 'true';
    this.pinCode = localStorage.getItem('zenly_pin_code') || null;
    this.enteredPin = '';
    this.setupEnteredPin = '';
    this.tempSetupPin = '';
    this.setupPinStep = 1;
    this.isAppLocked = false;

    this.updatePinSecurityUI();

    const lockAppBtn = document.getElementById('lock-app-btn');
    if (lockAppBtn) {
      lockAppBtn.addEventListener('click', () => {
        this.lockAppWithPin();
      });
    }

    const btnSetupPin = document.getElementById('btn-setup-pin');
    const btnChangePin = document.getElementById('btn-change-pin');
    const btnDisablePin = document.getElementById('btn-disable-pin');

    if (btnSetupPin) {
      btnSetupPin.addEventListener('click', () => this.openPinSetupModal(false));
    }
    if (btnChangePin) {
      btnChangePin.addEventListener('click', () => this.openPinSetupModal(true));
    }
    if (btnDisablePin) {
      btnDisablePin.addEventListener('click', () => this.disablePinSecurity());
    }

    const lockScreenKeypad = document.querySelector('#app-pin-lock-screen .pin-keypad');
    if (lockScreenKeypad) {
      lockScreenKeypad.addEventListener('click', (e) => {
        const btn = e.target.closest('.pin-key');
        if (!btn) return;
        const key = btn.dataset.key;
        if (key) {
          this.handleLockScreenKeyPress(key);
        }
      });
    }

    const btnForgotPin = document.getElementById('btn-forgot-pin-logout');
    if (btnForgotPin) {
      btnForgotPin.addEventListener('click', () => this.handleForgotPin());
    }

    const setupKeypad = document.getElementById('pin-setup-keypad');
    if (setupKeypad) {
      setupKeypad.addEventListener('click', (e) => {
        const btn = e.target.closest('.pin-key');
        if (!btn) return;
        const key = btn.dataset.setupKey;
        if (key) {
          this.handleSetupKeyPress(key);
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      const lockOverlay = document.getElementById('app-pin-lock-screen');
      const isLockVisible = lockOverlay && lockOverlay.style.display !== 'none';
      const setupModal = document.getElementById('pin-setup-modal');
      const isSetupVisible = setupModal && setupModal.style.display === 'flex';

      if (isLockVisible) {
        if (e.key >= '0' && e.key <= '9') {
          this.handleLockScreenKeyPress(e.key);
        } else if (e.key === 'Backspace') {
          this.handleLockScreenKeyPress('backspace');
        }
      } else if (isSetupVisible) {
        if (e.key >= '0' && e.key <= '9') {
          this.handleSetupKeyPress(e.key);
        } else if (e.key === 'Backspace') {
          this.handleSetupKeyPress('backspace');
        } else if (e.key === 'Escape') {
          this.closeModal('pin-setup-modal');
        }
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.pinEnabled && this.pinCode) {
        this.lockAppWithPin();
      }
    });

    if (this.pinEnabled && this.pinCode) {
      this.lockAppWithPin();
    }
  }

  updatePinSecurityUI() {
    const badge = document.getElementById('pin-status-badge');
    const btnSetup = document.getElementById('btn-setup-pin');
    const btnChange = document.getElementById('btn-change-pin');
    const btnDisable = document.getElementById('btn-disable-pin');
    const lockAppBtn = document.getElementById('lock-app-btn');

    if (this.pinEnabled && this.pinCode) {
      if (badge) {
        badge.textContent = 'Activado';
        badge.style.background = '#dcfce7';
        badge.style.color = '#15803d';
      }
      if (btnSetup) btnSetup.style.display = 'none';
      if (btnChange) btnChange.style.display = 'inline-flex';
      if (btnDisable) btnDisable.style.display = 'inline-flex';
      if (lockAppBtn) lockAppBtn.style.display = 'inline-flex';
    } else {
      if (badge) {
        badge.textContent = 'Desactivado';
        badge.style.background = '#f1f5f9';
        badge.style.color = '#64748b';
      }
      if (btnSetup) btnSetup.style.display = 'inline-flex';
      if (btnChange) btnChange.style.display = 'none';
      if (btnDisable) btnDisable.style.display = 'none';
      if (lockAppBtn) lockAppBtn.style.display = 'none';
    }
  }

  lockAppWithPin() {
    if (!this.pinEnabled || !this.pinCode) return;
    this.isAppLocked = true;
    this.enteredPin = '';
    this.renderLockScreenDots();
    const lockOverlay = document.getElementById('app-pin-lock-screen');
    if (lockOverlay) {
      lockOverlay.style.display = 'flex';
    }
  }

  unlockAppWithPin() {
    this.isAppLocked = false;
    this.enteredPin = '';
    const lockOverlay = document.getElementById('app-pin-lock-screen');
    if (lockOverlay) {
      lockOverlay.style.display = 'none';
    }
    if (typeof Swal !== 'undefined') {
      const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: true
      });
      Toast.fire({
        icon: 'success',
        title: 'Zenly Desbloqueado'
      });
    }
  }

  handleLockScreenKeyPress(key) {
    if (key === 'backspace') {
      this.enteredPin = this.enteredPin.slice(0, -1);
    } else if (key >= '0' && key <= '9') {
      if (this.enteredPin.length < 4) {
        this.enteredPin += key;
      }
    }
    this.renderLockScreenDots();

    if (this.enteredPin.length === 4) {
      setTimeout(() => {
        if (this.enteredPin === this.pinCode) {
          this.unlockAppWithPin();
        } else {
          const dotsContainer = document.getElementById('pin-dots-display');
          if (dotsContainer) {
            dotsContainer.classList.add('shake');
            setTimeout(() => {
              dotsContainer.classList.remove('shake');
              this.enteredPin = '';
              this.renderLockScreenDots();
            }, 500);
          } else {
            this.enteredPin = '';
            this.renderLockScreenDots();
          }
        }
      }, 150);
    }
  }

  renderLockScreenDots() {
    const dots = document.querySelectorAll('#pin-dots-display .pin-dot');
    dots.forEach((dot, index) => {
      if (index < this.enteredPin.length) {
        dot.classList.add('filled');
      } else {
        dot.classList.remove('filled');
      }
    });
  }

  handleForgotPin() {
    if (typeof Swal !== 'undefined') {
      Swal.fire({
        title: '¿Olvidaste tu PIN?',
        text: 'Por seguridad, debes cerrar la sesión actual para ingresar nuevamente a tu cuenta de Firebase.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Cerrar Sesión',
        cancelButtonText: 'Cancelar'
      }).then((result) => {
        if (result.isConfirmed) {
          const lockOverlay = document.getElementById('app-pin-lock-screen');
          if (lockOverlay) lockOverlay.style.display = 'none';
          document.getElementById('logout-btn').click();
        }
      });
    } else {
      if (confirm('¿Deseas cerrar sesión para restablecer el acceso a tu cuenta?')) {
        const lockOverlay = document.getElementById('app-pin-lock-screen');
        if (lockOverlay) lockOverlay.style.display = 'none';
        document.getElementById('logout-btn').click();
      }
    }
  }

  openPinSetupModal(isChange = false) {
    this.setupPinStep = 1;
    this.tempSetupPin = '';
    this.setupEnteredPin = '';
    this.isChangingPin = isChange;

    const title = document.getElementById('pin-setup-modal-title');
    const instruction = document.getElementById('pin-setup-instruction');

    if (title) {
      title.innerHTML = isChange ? '<i class="fas fa-pen"></i> Cambiar PIN de Seguridad' : '<i class="fas fa-shield-halved"></i> Configurar PIN de Seguridad';
    }
    if (instruction) {
      instruction.textContent = 'Ingresa un nuevo PIN de 4 dígitos';
    }

    this.renderSetupDots();
    const modal = document.getElementById('pin-setup-modal');
    if (modal) modal.style.display = 'flex';
  }

  handleSetupKeyPress(key) {
    if (key === 'backspace') {
      this.setupEnteredPin = this.setupEnteredPin.slice(0, -1);
    } else if (key === 'clear') {
      this.setupEnteredPin = '';
    } else if (key >= '0' && key <= '9') {
      if (this.setupEnteredPin.length < 4) {
        this.setupEnteredPin += key;
      }
    }
    this.renderSetupDots();

    if (this.setupEnteredPin.length === 4) {
      setTimeout(() => {
        if (this.setupPinStep === 1) {
          this.tempSetupPin = this.setupEnteredPin;
          this.setupEnteredPin = '';
          this.setupPinStep = 2;
          const instruction = document.getElementById('pin-setup-instruction');
          if (instruction) {
            instruction.textContent = 'Confirma tu nuevo PIN de 4 dígitos';
          }
          this.renderSetupDots();
        } else if (this.setupPinStep === 2) {
          if (this.setupEnteredPin === this.tempSetupPin) {
            this.pinCode = this.setupEnteredPin;
            this.pinEnabled = true;
            localStorage.setItem('zenly_pin_enabled', 'true');
            localStorage.setItem('zenly_pin_code', this.pinCode);

            if (!this.settings) this.settings = {};
            this.settings.pinConfig = {
              enabled: true,
              pin: this.pinCode
            };
            if (this.user) {
              db.ref(`users/${this.user.uid}/settings/pinConfig`).set(this.settings.pinConfig);
            }

            this.updatePinSecurityUI();
            this.closeModal('pin-setup-modal');

            if (typeof Swal !== 'undefined') {
              Swal.fire({
                title: '¡PIN Configurado!',
                text: 'Tu aplicación ahora está protegida con PIN de seguridad.',
                icon: 'success',
                confirmButtonText: 'Entendido'
              });
            }
          } else {
            const dotsContainer = document.getElementById('pin-setup-dots');
            if (dotsContainer) dotsContainer.classList.add('shake');
            setTimeout(() => {
              if (dotsContainer) dotsContainer.classList.remove('shake');
              this.setupEnteredPin = '';
              this.setupPinStep = 1;
              this.tempSetupPin = '';
              const instruction = document.getElementById('pin-setup-instruction');
              if (instruction) {
                instruction.textContent = 'Los PIN no coinciden. Inténtalo de nuevo';
              }
              this.renderSetupDots();
            }, 500);
          }
        }
      }, 150);
    }
  }

  renderSetupDots() {
    const dots = document.querySelectorAll('#pin-setup-dots .pin-dot');
    dots.forEach((dot, index) => {
      if (index < this.setupEnteredPin.length) {
        dot.classList.add('filled');
      } else {
        dot.classList.remove('filled');
      }
    });
  }

  disablePinSecurity() {
    if (typeof Swal !== 'undefined') {
      Swal.fire({
        title: '¿Desactivar PIN de Seguridad?',
        text: 'Cualquier persona con acceso a tu dispositivo podrá abrir la app directamente.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Sí, Desactivar',
        cancelButtonText: 'Cancelar'
      }).then((result) => {
        if (result.isConfirmed) {
          this.pinEnabled = false;
          this.pinCode = null;
          localStorage.removeItem('zenly_pin_enabled');
          localStorage.removeItem('zenly_pin_code');

          if (!this.settings) this.settings = {};
          this.settings.pinConfig = {
            enabled: false,
            pin: null
          };
          if (this.user) {
            db.ref(`users/${this.user.uid}/settings/pinConfig`).set(this.settings.pinConfig);
          }

          this.updatePinSecurityUI();
          Swal.fire({
            title: 'PIN Desactivado',
            text: 'El bloqueo por PIN ha sido desactivado.',
            icon: 'info',
            timer: 2000,
            showConfirmButton: false
          });
        }
      });
    }
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      if (this.currentPage) {
        this.showPage(this.currentPage);
      }
    });

    // Navigation events
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const page = item.getAttribute('data-page');
        this.showPage(page);

        // Close the sidebar on mobile after navigation
        if (window.innerWidth <= 768) {
          document.querySelector('.sidebar').classList.remove('active');
        }
      });
    });

    // Eventos para la Barra de Navegación Inferior Móvil
    document.querySelectorAll('.mobile-nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const page = item.getAttribute('data-page');
        if (page === 'quick-menu') {
          this.openModal('quick-menu-modal');
        } else {
          this.showPage(page);
        }
      });
    });

    // Botón Flotante Central (FAB Rápido)
    const mobileFabBtn = document.getElementById('mobile-quick-action-btn');
    if (mobileFabBtn) {
      mobileFabBtn.addEventListener('click', () => {
        this.openModal('quick-action-modal');
      });
    }

    // Controles de Tema Oscuro y Modo Privacidad
    const privacyBtn = document.getElementById('privacy-toggle-btn');
    if (privacyBtn) {
      privacyBtn.addEventListener('click', () => this.togglePrivacyMode());
    }

    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => this.toggleDarkMode());
    }

    const darkThemeToggle = document.getElementById('dark-theme-toggle');
    if (darkThemeToggle) {
      darkThemeToggle.addEventListener('change', (e) => this.toggleDarkMode(e.target.checked));
    }

    const privacyModeToggle = document.getElementById('privacy-mode-toggle');
    if (privacyModeToggle) {
      privacyModeToggle.addEventListener('change', (e) => this.togglePrivacyMode(e.target.checked));
    }

    // Controles de Filtro de Reportes
    const reportPeriodSelect = document.getElementById('report-period');
    if (reportPeriodSelect) {
      reportPeriodSelect.addEventListener('change', () => this.updateReportCharts());
    }

    const reportTypeSelect = document.getElementById('report-type');
    if (reportTypeSelect) {
      reportTypeSelect.addEventListener('change', () => this.updateReportCharts());
    }

    // Acciones del modal desplegable rápido
    const quickBtnExpense = document.getElementById('quick-btn-expense');
    if (quickBtnExpense) {
      quickBtnExpense.addEventListener('click', () => {
        this.closeModal('quick-action-modal');
        this.currentEditType = null;
        this.currentEditId = null;
        document.getElementById('expense-modal-title').textContent = 'Añadir Gasto';
        document.getElementById('expense-form').reset();
        document.getElementById('expense-date').value = new Date().toISOString().split('T')[0];
        this.openModal('expense-modal');
      });
    }

    const quickBtnIncome = document.getElementById('quick-btn-income');
    if (quickBtnIncome) {
      quickBtnIncome.addEventListener('click', () => {
        this.closeModal('quick-action-modal');
        this.currentEditType = null;
        this.currentEditId = null;
        document.getElementById('income-modal-title').textContent = 'Añadir Ingreso';
        document.getElementById('income-form').reset();
        document.getElementById('income-date').value = new Date().toISOString().split('T')[0];
        this.openModal('income-modal');
      });
    }

    const quickBtnBudget = document.getElementById('quick-btn-budget');
    if (quickBtnBudget) {
      quickBtnBudget.addEventListener('click', () => {
        this.closeModal('quick-action-modal');
        this.currentEditType = null;
        this.currentEditId = null;
        document.getElementById('budget-modal-title').textContent = 'Añadir Presupuesto';
        document.getElementById('budget-form').reset();
        this.openModal('budget-modal');
      });
    }

    const quickBtnSavings = document.getElementById('quick-btn-savings');
    if (quickBtnSavings) {
      quickBtnSavings.addEventListener('click', () => {
        this.closeModal('quick-action-modal');
        this.currentEditType = null;
        this.currentEditId = null;
        document.getElementById('savings-modal-title').textContent = 'Nueva Meta de Ahorro';
        document.getElementById('savings-form').reset();
        this.openModal('savings-modal');
      });
    }

    const quickBtnTransfer = document.getElementById('quick-btn-transfer');
    if (quickBtnTransfer) {
      quickBtnTransfer.addEventListener('click', () => {
        this.closeModal('quick-action-modal');
        this.openTransferModal();
      });
    }

    const quickBtnDebt = document.getElementById('quick-btn-debt');
    if (quickBtnDebt) {
      quickBtnDebt.addEventListener('click', () => {
        this.closeModal('quick-action-modal');
        this.currentEditType = null;
        this.currentEditId = null;
        document.getElementById('debt-modal-title').innerHTML = '<i class="fas fa-hand-holding-dollar"></i> Nueva Deuda / Compromiso';
        const form = document.getElementById('debt-form');
        if (form) form.reset();
        this.openModal('debt-modal');
      });
    }

    const quickBtnLoan = document.getElementById('quick-btn-loan');
    if (quickBtnLoan) {
      quickBtnLoan.addEventListener('click', () => {
        this.closeModal('quick-action-modal');
        this.openNewLoanModal();
      });
    }

    // Enlaces del modal de menú desplegable para móviles
    document.querySelectorAll('.mobile-menu-card').forEach(card => {
      card.addEventListener('click', (e) => {
        e.preventDefault();
        const page = card.getAttribute('data-page');
        this.closeModal('quick-menu-modal');
        this.showPage(page);
      });
    });

    // Modal controls
    document.querySelectorAll('.close-modal').forEach(button => {
      button.addEventListener('click', (e) => {
        const modalId = e.target.closest('.modal-overlay').id;
        this.closeModal(modalId);
      });
    });

    // Open modals
    document.querySelectorAll('.add-income-btn, .add-income-btn-section').forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentEditType = null;
        this.currentEditId = null;
        document.getElementById('income-modal-title').textContent = 'Añadir Ingreso';
        document.getElementById('income-form').reset();
        document.getElementById('income-date').value = new Date().toISOString().split('T')[0];
        this.openModal('income-modal');
      });
    });

    document.querySelectorAll('.add-expense-btn, .add-expense-btn-section').forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentEditType = null;
        this.currentEditId = null;
        document.getElementById('expense-modal-title').textContent = 'Añadir Gasto';
        document.getElementById('expense-form').reset();
        document.getElementById('expense-date').value = new Date().toISOString().split('T')[0];
        this.openModal('expense-modal');
      });
    });

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.add-budget-btn');
      if (btn) {
        this.currentEditType = null;
        this.currentEditId = null;
        const titleEl = document.getElementById('budget-modal-title');
        if (titleEl) titleEl.textContent = 'Añadir Presupuesto';
        const formEl = document.getElementById('budget-form');
        if (formEl) formEl.reset();
        this.openModal('budget-modal');
      }
    });

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.add-account-btn');
      if (btn) {
        this.currentEditType = null;
        this.currentEditId = null;
        const titleEl = document.getElementById('account-modal-title');
        if (titleEl) titleEl.textContent = 'Nuevo Fondo / Cuenta';
        const formEl = document.getElementById('account-form');
        if (formEl) formEl.reset();
        this.openModal('account-modal');
      }

      const transferBtn = e.target.closest('#open-transfer-modal-btn, .transfer-btn');
      if (transferBtn) {
        this.openTransferModal();
      }
    });

    document.addEventListener('click', (e) => {
      const addDebtBtn = e.target.closest('.add-debt-btn');
      if (addDebtBtn) {
        this.currentEditType = null;
        this.currentEditId = null;
        document.getElementById('debt-modal-title').innerHTML = '<i class="fas fa-hand-holding-dollar"></i> Nueva Deuda / Compromiso';
        const form = document.getElementById('debt-form');
        if (form) form.reset();
        this.openModal('debt-modal');
      }
    });

    const addSavingsBtn = document.querySelector('.add-savings-btn');
    if (addSavingsBtn) {
      addSavingsBtn.addEventListener('click', () => {
        this.currentEditType = null;
        this.currentEditId = null;
        document.getElementById('savings-modal-title').textContent = 'Nueva Meta de Ahorro';
        document.getElementById('savings-form').reset();
        this.openModal('savings-modal');
      });
    }

    // Form submissions
    const transferForm = document.getElementById('transfer-form');
    if (transferForm) {
      transferForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (this.currentEditId && this.currentEditType === 'transfer') {
          this.updateTransfer();
        } else {
          this.addTransfer();
        }
      });
    }

    const accountForm = document.getElementById('account-form');
    if (accountForm) {
      accountForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (this.currentEditId && this.currentEditType === 'account') {
          this.updateAccount();
        } else {
          this.addAccount();
        }
      });
    }

    document.getElementById('income-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.currentEditId) {
        this.updateTransaction('income');
      } else {
        this.addTransaction('income');
      }
    });

    document.getElementById('expense-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.currentEditId) {
        this.updateTransaction('expense');
      } else {
        this.addTransaction('expense');
      }
    });

    document.getElementById('budget-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.currentEditId) {
        this.updateBudget();
      } else {
        this.addBudget();
      }
    });

    const savingsForm = document.getElementById('savings-form');
    if (savingsForm) {
      savingsForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (this.currentEditId) {
          this.updateSavingsGoal();
        } else {
          this.addSavingsGoal();
        }
      });
    }

    const savingsTxForm = document.getElementById('savings-tx-form');
    if (savingsTxForm) {
      savingsTxForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.addSavingsTransaction();
      });
    }

    const debtForm = document.getElementById('debt-form');
    if (debtForm) {
      debtForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (this.currentEditId && this.currentEditType === 'debt') {
          this.updateDebt();
        } else {
          this.addDebt();
        }
      });
    }

    const debtPayForm = document.getElementById('debt-pay-form');
    if (debtPayForm) {
      debtPayForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.executeDebtPayment();
      });
    }

    this.bindLoansEvents();

    // Date inputs - set default to today if present
    const today = new Date().toISOString().split('T')[0];
    const incDateModal = document.getElementById('income-date');
    if (incDateModal) incDateModal.value = today;
    const expDateModal = document.getElementById('expense-date');
    if (expDateModal) expDateModal.value = today;

    // Filter & Search events for Expenses
    const expSearch = document.getElementById('expense-search-input');
    if (expSearch) {
      ['input', 'keyup', 'search', 'change'].forEach(evt => {
        expSearch.addEventListener(evt, () => this.filterExpenses());
      });
    }

    const expCatFilter = document.getElementById('expense-category-filter');
    if (expCatFilter) {
      expCatFilter.addEventListener('change', () => this.filterExpenses());
    }

    const expDateFilter = document.getElementById('expense-date-filter');
    if (expDateFilter) {
      expDateFilter.addEventListener('change', () => this.filterExpenses());
    }

    // Filter & Search events for Income
    const incSearch = document.getElementById('income-search-input');
    if (incSearch) {
      ['input', 'keyup', 'search', 'change'].forEach(evt => {
        incSearch.addEventListener(evt, () => this.filterIncome());
      });
    }

    const incCatFilter = document.getElementById('income-category-filter');
    if (incCatFilter) {
      incCatFilter.addEventListener('change', () => this.filterIncome());
    }

    const incDateFilter = document.getElementById('income-date-filter');
    if (incDateFilter) {
      incDateFilter.addEventListener('change', () => this.filterIncome());
    }

    // View all transactions
    const viewAllBtn = document.querySelector('.view-all-transactions');
    if (viewAllBtn) {
      viewAllBtn.addEventListener('click', () => {
        this.showAllTransactions();
      });
    }

    // Settings events
    const currSelect = document.getElementById('currency-select');
    if (currSelect) {
      currSelect.addEventListener('change', (e) => {
        this.settings.currency = e.target.value;
        this.saveSettings();
        this.updateUI();
      });
    }

    const langSelect = document.getElementById('language-select');
    if (langSelect) {
      langSelect.addEventListener('change', (e) => {
        this.settings.language = e.target.value;
        this.saveSettings();
      });
    }

    // Other setting toggles
    const notifToggle = document.getElementById('notifications-toggle');
    if (notifToggle) {
      notifToggle.checked = this.settings.notifications;
      notifToggle.addEventListener('change', (e) => {
        this.settings.notifications = e.target.checked;
        this.saveSettings();
      });
    }

    const dailySumm = document.getElementById('daily-summary');
    if (dailySumm) {
      dailySumm.checked = this.settings.dailySummary;
      dailySumm.addEventListener('change', (e) => {
        this.settings.dailySummary = e.target.checked;
        this.saveSettings();
      });
    }

    const budgetAl = document.getElementById('budget-alerts');
    if (budgetAl) {
      budgetAl.checked = this.settings.budgetAlerts;
      budgetAl.addEventListener('change', (e) => {
        this.settings.budgetAlerts = e.target.checked;
        this.saveSettings();
      });
    }

    // Confirm delete button
    const confirmDelBtn = document.getElementById('confirm-delete-btn');
    if (confirmDelBtn) {
      confirmDelBtn.addEventListener('click', () => {
        if (this.currentEditType && this.currentEditId) {
          if (this.currentEditType === 'budget') {
            this.deleteBudget(this.currentEditId);
          } else if (this.currentEditType === 'account') {
            this.deleteAccount(this.currentEditId);
          } else {
            this.deleteTransaction(this.currentEditId);
          }
          this.closeModal('confirm-modal');
        }
      });
    }

    // Cancel delete button
    document.querySelectorAll('.cancel-delete').forEach(btn => {
      btn.addEventListener('click', () => {
        this.closeModal('confirm-modal');
      });
    });

    // Hamburger menu functionality
    document.getElementById('hamburger-menu').addEventListener('click', () => {
      document.querySelector('.sidebar').classList.toggle('active');
    });

    // Close sidebar when clicking outside on mobile
    document.addEventListener('click', (e) => {
      const sidebar = document.querySelector('.sidebar');
      const hamburgerBtn = document.getElementById('hamburger-menu');

      if (window.innerWidth <= 768 &&
        sidebar.classList.contains('active') &&
        !sidebar.contains(e.target) &&
        !hamburgerBtn.contains(e.target)) {
        sidebar.classList.remove('active');
      }
    });
  }

  showPage(page) {
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.remove('active');
    });

    const activeDesktop = document.querySelector(`.nav-item[data-page="${page}"]`);
    if (activeDesktop) activeDesktop.classList.add('active');

    // Update active mobile nav item
    document.querySelectorAll('.mobile-nav-item').forEach(item => {
      item.classList.remove('active');
    });
    const activeMobile = document.querySelector(`.mobile-nav-item[data-page="${page}"]`);
    if (activeMobile) {
      activeMobile.classList.add('active');
    }

    // Update page title
    const isMobile = window.innerWidth <= 768;
    const titles = {
      'dashboard': isMobile ? 'Panel' : 'Panel de Control',
      'expenses': 'Gastos',
      'income': 'Ingresos',
      'accounts': 'Fondos',
      'budget': 'Presupuesto',
      'savings': 'Ahorros',
      'debts': 'Deudas',
      'loans': 'Préstamos',
      'reports': 'Reportes',
      'settings': 'Configuración',
      'profile': isMobile ? 'Perfil' : 'Perfil de Usuario'
    };

    const titleEl = document.querySelector('.page-title h1');
    if (titleEl) {
      titleEl.textContent = titles[page] || 'Zenly';
    }

    // Show/hide sections
    document.querySelectorAll('.page-section').forEach(section => {
      section.classList.remove('active');
    });

    const targetSection = document.getElementById(`${page}-section`);
    if (targetSection) targetSection.classList.add('active');

    this.currentPage = page;

    // Refresh content for the specific page
    switch (page) {
      case 'dashboard':
        this.updateUI();
        break;
      case 'expenses':
        this.updateExpensesSection();
        break;
      case 'income':
        this.updateIncomeSection();
        break;
      case 'accounts':
        this.updateAccountsSection();
        break;
      case 'budget':
        this.updateBudgetSection();
        break;
      case 'savings':
        this.updateSavingsSection();
        break;
      case 'debts':
        this.updateDebtsSection();
        break;
      case 'loans':
        this.processLoanInterestAccruals();
        this.updateLoansSection();
        break;
      case 'reports':
        this.updateReportsSection();
        break;
      case 'settings':
        this.updateSettingsSection();
        break;
      case 'profile':
        this.updateProfileSection();
        break;
    }
  }

  openModal(modalId) {
    document.getElementById(modalId).style.display = 'flex';
  }

  closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
    // Reset form
    document.getElementById(modalId.replace('-modal', '-form'))?.reset();

    // Reset edit state
    if (['income-modal', 'expense-modal', 'budget-modal', 'debt-modal', 'loan-modal'].includes(modalId)) {
      this.currentEditType = null;
      this.currentEditId = null;
    }
  }

  addTransaction(type) {
    if (!this.user) {
      Swal.fire({ title: 'Atención', text: 'Debes iniciar sesión primero', icon: 'warning' });
      return;
    }
    const amountInput = document.getElementById(`${type}-amount`);
    const categoryInput = document.getElementById(`${type}-category`);
    const descriptionInput = document.getElementById(`${type}-description`);
    const dateInput = document.getElementById(`${type}-date`);
    const accountInput = document.getElementById(`${type}-account`);

    const amount = parseFloat(amountInput.value);
    const category = categoryInput.value;
    const description = descriptionInput.value;
    const date = dateInput.value;
    const accountId = accountInput ? accountInput.value : '';

    if (!amount || !category || !date) {
      Swal.fire({
        title: 'Error',
        text: 'Por favor llene todos los campos requeridos',
        icon: 'error'
      });
      return;
    }

    const newRef = db.ref(`transactions/${this.user.uid}`).push();
    const transaction = {
      id: newRef.key,
      type,
      amount,
      category,
      accountId: accountId || '',
      description: description || `${type === 'income' ? 'Ingreso' : 'Gasto'} transacción`,
      date,
      timestamp: new Date().toISOString()
    };

    newRef.set(transaction).then(() => {
      this.closeModal(`${type}-modal`);
      Swal.fire({
        title: '¡Éxito!',
        text: `${type === 'income' ? 'Ingreso' : 'Gasto'} añadido exitosamente`,
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
      document.getElementById(`${type}-form`).reset();
      document.getElementById(`${type}-date`).value = new Date().toISOString().split('T')[0];
    }).catch(error => {
      Swal.fire({ title: 'Error', text: error.message, icon: 'error' });
    });
  }

  updateTransaction(type) {
    if (!this.user) return;
    const id = document.getElementById(`${type}-id`).value;
    const amountInput = document.getElementById(`${type}-amount`);
    const categoryInput = document.getElementById(`${type}-category`);
    const descriptionInput = document.getElementById(`${type}-description`);
    const dateInput = document.getElementById(`${type}-date`);
    const accountInput = document.getElementById(`${type}-account`);

    const amount = parseFloat(amountInput.value);
    const category = categoryInput.value;
    const description = descriptionInput.value;
    const date = dateInput.value;
    const accountId = accountInput ? accountInput.value : '';

    if (!amount || !category || !date || !id) {
      Swal.fire({
        title: 'Error',
        text: 'Por favor llene todos los campos requeridos',
        icon: 'error'
      });
      return;
    }

    db.ref(`transactions/${this.user.uid}/${id}`).update({
      amount,
      category,
      accountId: accountId || '',
      description: description || `${type === 'income' ? 'Ingreso' : 'Gasto'} transacción`,
      date,
      timestamp: new Date().toISOString()
    }).then(() => {
      this.closeModal(`${type}-modal`);
      Swal.fire({
        title: '¡Éxito!',
        text: `${type === 'income' ? 'Ingreso' : 'Gasto'} actualizado exitosamente`,
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
    }).catch(error => {
      Swal.fire({ title: 'Error', text: error.message, icon: 'error' });
    });
  }

  addBudget() {
    if (!this.user) {
      Swal.fire({ title: 'Atención', text: 'Debes iniciar sesión primero', icon: 'warning' });
      return;
    }
    const categoryInput = document.getElementById('budget-category');
    const amountInput = document.getElementById('budget-amount');
    const monthInput = document.getElementById('budget-month');

    const category = categoryInput.value;
    const amount = parseFloat(amountInput.value);
    const month = monthInput.value;

    if (!category || !amount || !month) {
      Swal.fire({
        title: 'Error',
        text: 'Por favor llene todos los campos requeridos',
        icon: 'error'
      });
      return;
    }

    const newRef = db.ref(`budgets/${this.user.uid}`).push();
    const budget = {
      id: newRef.key,
      category,
      amount,
      month,
      timestamp: new Date().toISOString()
    };

    newRef.set(budget).then(() => {
      this.closeModal('budget-modal');
      Swal.fire({
        title: '¡Éxito!',
        text: 'Presupuesto añadido exitosamente',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
      document.getElementById('budget-form').reset();
    }).catch(error => {
      Swal.fire({ title: 'Error', text: error.message, icon: 'error' });
    });
  }

  updateBudget() {
    if (!this.user) return;
    const id = document.getElementById('budget-id').value;
    const categoryInput = document.getElementById('budget-category');
    const amountInput = document.getElementById('budget-amount');
    const monthInput = document.getElementById('budget-month');

    const category = categoryInput.value;
    const amount = parseFloat(amountInput.value);
    const month = monthInput.value;

    if (!category || !amount || !month || !id) {
      Swal.fire({
        title: 'Error',
        text: 'Por favor llene todos los campos requeridos',
        icon: 'error'
      });
      return;
    }

    db.ref(`budgets/${this.user.uid}/${id}`).update({
      category,
      amount,
      month,
      timestamp: new Date().toISOString()
    }).then(() => {
      this.closeModal('budget-modal');
      Swal.fire({
        title: '¡Éxito!',
        text: 'Presupuesto actualizado exitosamente',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
    }).catch(error => {
      Swal.fire({ title: 'Error', text: error.message, icon: 'error' });
    });
  }

  deleteTransaction(id) {
    if (!this.user || !id) return;
    db.ref(`transactions/${this.user.uid}/${id}`).remove().then(() => {
      Swal.fire({
        title: '¡Éxito!',
        text: 'Transacción eliminada exitosamente',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
    }).catch(error => {
      Swal.fire({ title: 'Error', text: error.message, icon: 'error' });
    });
  }

  deleteBudget(id) {
    if (!this.user || !id) return;
    db.ref(`budgets/${this.user.uid}/${id}`).remove().then(() => {
      Swal.fire({
        title: '¡Éxito!',
        text: 'Presupuesto eliminado exitosamente',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
    }).catch(error => {
      Swal.fire({ title: 'Error', text: error.message, icon: 'error' });
    });
  }

  editTransaction(id, type) {
    const transaction = this.transactions.find(t => t.id == id);
    if (transaction) {
      this.currentEditType = type;
      this.currentEditId = id;

      this.updateAccountSelects();

      document.getElementById(`${type}-id`).value = transaction.id;
      document.getElementById(`${type}-amount`).value = transaction.amount;
      document.getElementById(`${type}-category`).value = transaction.category;
      document.getElementById(`${type}-description`).value = transaction.description;
      document.getElementById(`${type}-date`).value = transaction.date;
      const accSelect = document.getElementById(`${type}-account`);
      if (accSelect) {
        accSelect.value = transaction.accountId || '';
      }

      document.getElementById(`${type}-modal-title`).textContent = `Editar ${type === 'income' ? 'Ingreso' : 'Gasto'}`;
      this.openModal(`${type}-modal`);
    }
  }

  editBudget(id) {
    const budget = this.budgets.find(b => b.id == id);
    if (budget) {
      this.currentEditType = 'budget';
      this.currentEditId = id;

      document.getElementById('budget-id').value = budget.id;
      document.getElementById('budget-category').value = budget.category;
      document.getElementById('budget-amount').value = budget.amount;
      document.getElementById('budget-month').value = budget.month;

      document.getElementById('budget-modal-title').textContent = 'Editar Presupuesto';
      this.openModal('budget-modal');
    }
  }

  getAccountBalance(accountId) {
    const account = this.accounts.find(a => a.id == accountId);
    if (!account) return 0;
    const initial = parseFloat(account.balance) || 0;

    let incomeSum = 0;
    let expenseSum = 0;
    let transferInSum = 0;
    let transferOutSum = 0;

    if (this.transactions) {
      this.transactions.forEach(t => {
        const val = parseFloat(t.amount) || 0;
        if (t.type === 'income' && t.accountId == accountId) incomeSum += val;
        if (t.type === 'expense' && t.accountId == accountId) expenseSum += val;
        if (t.type === 'transfer') {
          if (t.fromAccountId == accountId) transferOutSum += val;
          if (t.toAccountId == accountId) transferInSum += val;
        }
      });
    }

    return initial + incomeSum - expenseSum + transferInSum - transferOutSum;
  }

  updateAccountSelects() {
    ['income-account', 'expense-account'].forEach(selectId => {
      const selectEl = document.getElementById(selectId);
      if (!selectEl) return;
      const currentVal = selectEl.value;

      if (this.accounts.length === 0) {
        selectEl.innerHTML = '<option value="">Sin Fondo Asignado (General)</option>';
        return;
      }

      let html = '<option value="">Seleccione un fondo (opcional)</option>';
      this.accounts.forEach(acc => {
        const bal = this.getAccountBalance(acc.id);
        html += `<option value="${acc.id}">${acc.name} (${this.formatCurrency(bal)})</option>`;
      });

      selectEl.innerHTML = html;
      if (currentVal && this.accounts.some(a => a.id == currentVal)) {
        selectEl.value = currentVal;
      }
    });
  }

  addAccount() {
    if (!this.user) {
      Swal.fire({ title: 'Atención', text: 'Debes iniciar sesión primero', icon: 'warning' });
      return;
    }

    const name = document.getElementById('account-name').value.trim();
    const type = document.getElementById('account-type').value;
    const balance = parseFloat(document.getElementById('account-balance').value) || 0;
    const color = document.getElementById('account-color').value || '#3b82f6';

    if (!name) {
      Swal.fire({ title: 'Error', text: 'Por favor ingrese el nombre del fondo', icon: 'error' });
      return;
    }

    const newRef = db.ref(`accounts/${this.user.uid}`).push();
    const account = {
      id: newRef.key,
      name,
      type,
      balance,
      color,
      timestamp: new Date().toISOString()
    };

    newRef.set(account).then(() => {
      this.closeModal('account-modal');
      Swal.fire({
        title: '¡Fondo Creado!',
        text: `El fondo "${name}" ha sido añadido con éxito.`,
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
      document.getElementById('account-form').reset();
    }).catch(error => {
      Swal.fire({ title: 'Error', text: error.message, icon: 'error' });
    });
  }

  updateAccount() {
    if (!this.user) return;
    const id = document.getElementById('account-id').value;
    const name = document.getElementById('account-name').value.trim();
    const type = document.getElementById('account-type').value;
    const balance = parseFloat(document.getElementById('account-balance').value) || 0;
    const color = document.getElementById('account-color').value || '#3b82f6';

    if (!name || !id) {
      Swal.fire({ title: 'Error', text: 'Por favor ingrese el nombre del fondo', icon: 'error' });
      return;
    }

    db.ref(`accounts/${this.user.uid}/${id}`).update({
      name,
      type,
      balance,
      color,
      timestamp: new Date().toISOString()
    }).then(() => {
      this.closeModal('account-modal');
      Swal.fire({
        title: '¡Fondo Actualizado!',
        text: `El fondo "${name}" ha sido actualizado.`,
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
    }).catch(error => {
      Swal.fire({ title: 'Error', text: error.message, icon: 'error' });
    });
  }

  deleteAccount(id) {
    if (!this.user || !id) return;
    db.ref(`accounts/${this.user.uid}/${id}`).remove().then(() => {
      Swal.fire({
        title: '¡Fondo Eliminado!',
        text: 'El fondo ha sido eliminado correctamente.',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
    }).catch(error => {
      Swal.fire({ title: 'Error', text: error.message, icon: 'error' });
    });
  }

  editAccount(id) {
    const account = this.accounts.find(a => a.id == id);
    if (account) {
      this.currentEditType = 'account';
      this.currentEditId = id;

      document.getElementById('account-id').value = account.id;
      document.getElementById('account-name').value = account.name;
      document.getElementById('account-type').value = account.type;
      document.getElementById('account-balance').value = account.balance;
      document.getElementById('account-color').value = account.color || '#3b82f6';

      document.getElementById('account-modal-title').textContent = 'Editar Fondo / Cuenta';
      this.openModal('account-modal');
    }
  }

  updateAccountsSection() {
    const container = document.getElementById('accounts-list');
    if (!container) return;

    let totalAccountsBalance = 0;
    let topAccount = null;
    let topBalance = -Infinity;

    const accountTypeNames = {
      'digital': '📱 Billetera Digital',
      'bank': '🏦 Cuenta Bancaria',
      'cash': '💵 Efectivo',
      'card': '💳 Tarjeta',
      'other': '💼 Otro Fondo'
    };

    const accountTypeIcons = {
      'digital': 'fa-mobile-screen-button',
      'bank': 'fa-building-columns',
      'cash': 'fa-money-bill-wave',
      'card': 'fa-credit-card',
      'other': 'fa-wallet'
    };

    this.accounts.forEach(acc => {
      const currentBal = this.getAccountBalance(acc.id);
      totalAccountsBalance += currentBal;
      if (currentBal > topBalance) {
        topBalance = currentBal;
        topAccount = acc;
      }
    });

    const totalBalEl = document.getElementById('accounts-total-balance');
    const topNameEl = document.getElementById('accounts-top-name');
    const topBalEl = document.getElementById('accounts-top-balance');
    const countEl = document.getElementById('accounts-count');

    if (totalBalEl) totalBalEl.textContent = this.formatCurrency(totalAccountsBalance);
    if (topNameEl) topNameEl.textContent = topAccount ? topAccount.name : 'Ninguno';
    if (topBalEl) topBalEl.textContent = topAccount ? this.formatCurrency(topBalance) : '$0.00';
    if (countEl) countEl.textContent = this.accounts.length;

    if (this.accounts.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-building-columns"></i>
          <p>No tienes fondos creados aún</p>
          <p class="text-muted">Presiona "Nuevo Fondo" para agregar Nequi, Efectivo o Bancolombia y controlar de dónde sale y a dónde entra tu dinero</p>
        </div>
      `;
      return;
    }

    container.innerHTML = this.accounts.map(acc => {
      const currentBal = this.getAccountBalance(acc.id);
      const icon = accountTypeIcons[acc.type] || 'fa-wallet';
      const typeText = accountTypeNames[acc.type] || 'Fondo';
      const bgStyle = acc.color || '#3b82f6';

      return `
        <div class="account-card">
          <div class="account-card-header">
            <div class="account-icon-box" style="background-color: ${bgStyle};">
              <i class="fas ${icon}"></i>
            </div>
            <span class="account-type-badge">${typeText}</span>
          </div>
          <div class="account-card-body">
            <div class="account-name">${acc.name}</div>
            <div class="account-balance-label">Saldo Disponible</div>
            <div class="account-balance-value" style="color: ${currentBal < 0 ? '#ef4444' : 'var(--primary-color)'}">
              ${this.formatCurrency(currentBal)}
            </div>
            <div class="account-initial-badge">
              <i class="fas fa-flag"></i> Saldo Inicial: ${this.formatCurrency(acc.balance || 0)}
            </div>
          </div>
          <div class="account-card-actions">
            <button class="btn btn-outline btn-sm edit-btn" onclick="finTrackApp.editAccount('${acc.id}')">
              <i class="fas fa-edit"></i> Editar
            </button>
            <button class="btn btn-danger btn-sm delete-btn" onclick="finTrackApp.confirmDelete('${acc.id}', 'account')">
              <i class="fas fa-trash"></i> Eliminar
            </button>
          </div>
        </div>
      `;
    }).join('');

    this.updateTransfersHistory();
  }

  updateTransfersHistory() {
    const container = document.getElementById('transfers-history-list');
    if (!container) return;

    const transfers = this.sortNewestFirst(this.transactions.filter(t => t.type === 'transfer'));

    if (transfers.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-arrow-right-arrow-left"></i>
          <p>No hay transferencias entre fondos registradas aún</p>
          <p class="text-muted">Presiona "Transferir Dinero" para mover saldo entre tus cuentas (ej. de Bancolombia a Nequi o Efectivo)</p>
        </div>
      `;
      return;
    }

    container.innerHTML = transfers.map(transaction => {
      const fromAcc = this.accounts.find(a => a.id == transaction.fromAccountId);
      const toAcc = this.accounts.find(a => a.id == transaction.toAccountId);
      const fromName = fromAcc ? fromAcc.name : 'Origen';
      const toName = toAcc ? toAcc.name : 'Destino';
      const dateFormatted = new Date(transaction.date + 'T00:00:00').toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
      const chip = `<span class="account-chip"><i class="fas fa-right-left"></i> ${fromName} ➔ ${toName}</span>`;

      return `
        <div class="transaction-item">
          <div class="transaction-info">
            <div class="transaction-icon bg-purple" style="background: linear-gradient(135deg, #8b5cf6, #6366f1); color: white;">
              <i class="fas fa-arrows-rotate"></i>
            </div>
            <div class="transaction-details">
              <span class="transaction-type">Transferencia ${chip}</span>
              <span class="transaction-category">${transaction.description}</span>
            </div>
          </div>
          <div class="transaction-meta">
            <span class="transaction-amount" style="color: #8b5cf6; font-weight: 700;">${this.formatCurrency(transaction.amount)}</span>
            <div class="transaction-date">${dateFormatted}</div>
          </div>
          <div class="transaction-actions">
            <button class="action-btn view-btn" title="Ver Detalles" onclick="finTrackApp.showTransactionDetails('${transaction.id}', 'transfer')">
              <i class="fas fa-eye"></i>
            </button>
            <button class="action-btn edit-btn" title="Editar" onclick="finTrackApp.editTransfer('${transaction.id}')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="action-btn delete-btn" title="Eliminar" onclick="finTrackApp.confirmDelete('${transaction.id}', 'transfer')">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  openTransferModal() {
    if (this.accounts.length < 2) {
      Swal.fire({
        title: 'Se requieren al menos 2 fondos',
        text: 'Para realizar una transferencia necesitas tener creados al menos 2 fondos (ej. Nequi y Efectivo).',
        icon: 'info',
        confirmButtonText: 'Crear Fondo',
        showCancelButton: true
      }).then(res => {
        if (res.isConfirmed) {
          this.showPage('accounts');
          this.openModal('account-modal');
        }
      });
      return;
    }

    this.currentEditType = null;
    this.currentEditId = null;
    document.getElementById('transfer-modal-title').innerHTML = '<i class="fas fa-arrow-right-arrow-left"></i> Transferir entre Fondos';
    const form = document.getElementById('transfer-form');
    if (form) form.reset();
    document.getElementById('transfer-date').value = new Date().toISOString().split('T')[0];

    const fromSelect = document.getElementById('transfer-from-account');
    const toSelect = document.getElementById('transfer-to-account');

    let html = '<option value="">Seleccione fondo...</option>';
    this.accounts.forEach(acc => {
      const bal = this.getAccountBalance(acc.id);
      html += `<option value="${acc.id}">${acc.name} (${this.formatCurrency(bal)})</option>`;
    });

    if (fromSelect) fromSelect.innerHTML = html;
    if (toSelect) toSelect.innerHTML = html;

    this.openModal('transfer-modal');
  }

  addTransfer() {
    if (!this.user) {
      Swal.fire({ title: 'Atención', text: 'Debes iniciar sesión primero', icon: 'warning' });
      return;
    }

    const fromAccountId = document.getElementById('transfer-from-account').value;
    const toAccountId = document.getElementById('transfer-to-account').value;
    const amount = parseFloat(document.getElementById('transfer-amount').value);
    const description = document.getElementById('transfer-description').value.trim();
    const date = document.getElementById('transfer-date').value;

    if (!fromAccountId || !toAccountId || !amount || !date) {
      Swal.fire({ title: 'Error', text: 'Por favor complete todos los campos requeridos', icon: 'error' });
      return;
    }

    if (fromAccountId === toAccountId) {
      Swal.fire({ title: 'Atención', text: 'El fondo de origen y destino deben ser diferentes', icon: 'warning' });
      return;
    }

    const fromAcc = this.accounts.find(a => a.id == fromAccountId);
    const toAcc = this.accounts.find(a => a.id == toAccountId);

    const defaultDesc = `Transferencia (${fromAcc ? fromAcc.name : 'Origen'} ➔ ${toAcc ? toAcc.name : 'Destino'})`;

    const newRef = db.ref(`transactions/${this.user.uid}`).push();
    const transaction = {
      id: newRef.key,
      type: 'transfer',
      fromAccountId,
      toAccountId,
      amount,
      description: description || defaultDesc,
      date,
      timestamp: new Date().toISOString()
    };

    newRef.set(transaction).then(() => {
      this.closeModal('transfer-modal');
      Swal.fire({
        title: '¡Transferencia Exitosa!',
        text: `Se transfirieron ${this.formatCurrency(amount)} de ${fromAcc ? fromAcc.name : ''} a ${toAcc ? toAcc.name : ''}.`,
        icon: 'success',
        timer: 1800,
        showConfirmButton: false
      });
      document.getElementById('transfer-form').reset();
    }).catch(error => {
      Swal.fire({ title: 'Error', text: error.message, icon: 'error' });
    });
  }

  updateTransfer() {
    if (!this.user) return;
    const id = document.getElementById('transfer-id').value;
    const fromAccountId = document.getElementById('transfer-from-account').value;
    const toAccountId = document.getElementById('transfer-to-account').value;
    const amount = parseFloat(document.getElementById('transfer-amount').value);
    const description = document.getElementById('transfer-description').value.trim();
    const date = document.getElementById('transfer-date').value;

    if (!fromAccountId || !toAccountId || !amount || !date || !id) {
      Swal.fire({ title: 'Error', text: 'Por favor complete todos los campos requeridos', icon: 'error' });
      return;
    }

    if (fromAccountId === toAccountId) {
      Swal.fire({ title: 'Atención', text: 'El fondo de origen y destino deben ser diferentes', icon: 'warning' });
      return;
    }

    const fromAcc = this.accounts.find(a => a.id == fromAccountId);
    const toAcc = this.accounts.find(a => a.id == toAccountId);

    const defaultDesc = `Transferencia (${fromAcc ? fromAcc.name : 'Origen'} ➔ ${toAcc ? toAcc.name : 'Destino'})`;

    db.ref(`transactions/${this.user.uid}/${id}`).update({
      fromAccountId,
      toAccountId,
      amount,
      description: description || defaultDesc,
      date,
      timestamp: new Date().toISOString()
    }).then(() => {
      this.closeModal('transfer-modal');
      Swal.fire({
        title: '¡Transferencia Actualizada!',
        text: 'Los cambios de la transferencia han sido guardados.',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
    }).catch(error => {
      Swal.fire({ title: 'Error', text: error.message, icon: 'error' });
    });
  }

  editTransfer(id) {
    const transaction = this.transactions.find(t => t.id == id);
    if (transaction && transaction.type === 'transfer') {
      this.currentEditType = 'transfer';
      this.currentEditId = id;

      this.openTransferModal();

      document.getElementById('transfer-id').value = transaction.id;
      document.getElementById('transfer-from-account').value = transaction.fromAccountId;
      document.getElementById('transfer-to-account').value = transaction.toAccountId;
      document.getElementById('transfer-amount').value = transaction.amount;
      document.getElementById('transfer-description').value = transaction.description;
      document.getElementById('transfer-date').value = transaction.date;

      document.getElementById('transfer-modal-title').innerHTML = '<i class="fas fa-edit"></i> Editar Transferencia';
    }
  }

  showTransactionDetails(id, type) {
    const transaction = this.transactions.find(t => t.id == id);
    if (transaction) {
      const account = this.accounts.find(a => a.id == transaction.accountId);
      const accountName = account ? account.name : 'General / Sin Fondo';

      const content = `
        <div class="detail-item">
          <label><strong>Tipo:</strong></label>
          <span>${type === 'income' ? 'Ingreso' : 'Gasto'}</span>
        </div>
        <div class="detail-item">
          <label><strong>Fondo / Cuenta:</strong></label>
          <span>${accountName}</span>
        </div>
        <div class="detail-item">
          <label><strong>Categoría:</strong></label>
          <span>${this.formatCategory(transaction.category)}</span>
        </div>
        <div class="detail-item">
          <label><strong>Monto:</strong></label>
          <span>${this.formatCurrency(transaction.amount)}</span>
        </div>
        <div class="detail-item">
          <label><strong>Descripción:</strong></label>
          <span>${transaction.description}</span>
        </div>
        <div class="detail-item">
          <label><strong>Fecha:</strong></label>
          <span>${new Date(transaction.date).toLocaleDateString('es-ES')}</span>
        </div>
        <div class="detail-item">
          <label><strong>ID:</strong></label>
          <span>${transaction.id}</span>
        </div>
        <div class="detail-actions">
          <button class="btn btn-primary edit-btn" onclick="finTrackApp.editTransaction('${transaction.id}', '${transaction.type}')">Editar</button>
          <button class="btn btn-danger delete-btn" onclick="finTrackApp.confirmDelete('${transaction.id}', '${transaction.type}')">Eliminar</button>
        </div>
      `;

      document.getElementById('details-content').innerHTML = content;
      document.getElementById('details-modal-title').textContent = 'Detalles de Transacción';
      this.openModal('details-modal');
    }
  }

  showBudgetDetails(id) {
    const budget = this.budgets.find(b => b.id == id);
    if (budget) {
      const spent = this.transactions
        .filter(t => t.type === 'expense' && t.category === budget.category && t.date.startsWith(budget.month))
        .reduce((sum, t) => sum + t.amount, 0);

      const remaining = Math.max(0, budget.amount - spent);
      const percentage = budget.amount > 0 ? Math.min(100, (spent / budget.amount) * 100) : 0;

      const content = `
        <div class="detail-item">
          <label><strong>Categoría:</strong></label>
          <span>${this.formatCategory(budget.category)}</span>
        </div>
        <div class="detail-item">
          <label><strong>Monto Total:</strong></label>
          <span>${this.formatCurrency(budget.amount)}</span>
        </div>
        <div class="detail-item">
          <label><strong>Gastado:</strong></label>
          <span>${this.formatCurrency(spent)}</span>
        </div>
        <div class="detail-item">
          <label><strong>Restante:</strong></label>
          <span>${this.formatCurrency(remaining)}</span>
        </div>
        <div class="detail-item">
          <label><strong>Mes:</strong></label>
          <span>${new Date(budget.month + '-01').toLocaleDateString('es-ES', { year: 'numeric', month: 'long' })}</span>
        </div>
        <div class="detail-item">
          <label><strong>Progreso:</strong></label>
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${percentage}%; background: ${percentage > 90 ? '#f72585' : percentage > 75 ? '#f8961e' : '#4ade80'}"></div>
          </div>
          <span>${Math.round(percentage)}%</span>
        </div>
        <div class="detail-item">
          <label><strong>ID:</strong></label>
          <span>${budget.id}</span>
        </div>
        <div class="detail-actions">
          <button class="btn btn-primary edit-btn" onclick="finTrackApp.editBudget('${budget.id}')">Editar</button>
          <button class="btn btn-danger delete-btn" onclick="finTrackApp.confirmDelete('${budget.id}', 'budget')">Eliminar</button>
        </div>
      `;

      document.getElementById('details-content').innerHTML = content;
      document.getElementById('details-modal-title').textContent = 'Detalles de Presupuesto';
      this.openModal('details-modal');
    }
  }

  confirmDelete(id, type) {
    this.currentEditType = type;
    this.currentEditId = id;

    if (type === 'debt') {
      this.confirmDeleteDebt(id);
      return;
    }

    if (type === 'loan') {
      this.confirmDeleteLoan(id);
      return;
    }

    let message = '';
    if (type === 'income') {
      message = '¿Está seguro de que desea eliminar este ingreso?';
    } else if (type === 'expense') {
      message = '¿Está seguro de que desea eliminar este gasto?';
    } else if (type === 'budget') {
      message = '¿Está seguro de que desea eliminar este presupuesto?';
    } else if (type === 'account') {
      message = '¿Está seguro de que desea eliminar este fondo / cuenta?';
    } else if (type === 'transfer') {
      message = '¿Está seguro de que desea eliminar esta transferencia?';
    }

    document.getElementById('confirm-message').textContent = message;
    this.openModal('confirm-modal');
  }

  calculateStats() {
    const income = this.transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

    const expenses = this.transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

    // Suma de saldos iniciales de todas las cuentas creadas
    const initialAccountBalances = this.accounts
      .reduce((sum, acc) => sum + (parseFloat(acc.balance) || 0), 0);

    // Saldo Total = Suma de saldos iniciales de todos los fondos + Ingresos Totales - Gastos Totales
    const balance = initialAccountBalances + income - expenses;
    const savingsRate = income > 0 ? ((Math.max(0, income - expenses) / income) * 100).toFixed(1) : 0;

    return { income, expenses, balance, savingsRate };
  }

  updateUI() {
    const stats = this.calculateStats();

    // Actualizar tarjetas de estadísticas
    document.getElementById('income').textContent = this.formatCurrency(stats.income);
    document.getElementById('expenses').textContent = this.formatCurrency(stats.expenses);
    document.getElementById('balance').textContent = this.formatCurrency(stats.balance);
    document.getElementById('savings-rate').textContent = `${stats.savingsRate}%`;

    // Renderizar resumen visual de fondos en el Dashboard
    this.renderDashboardAccounts();

    // Actualizar lista de transacciones
    this.updateTransactionsList();

    // Actualizar gráficos
    this.updateCharts();
  }

  renderDashboardAccounts() {
    const container = document.getElementById('dashboard-accounts-list');
    if (!container) return;

    if (this.accounts.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding: 18px 12px; width: 100%;">
          <p class="text-muted" style="font-size: 0.9rem; margin: 0;">No tienes fondos creados aún. <a href="#" onclick="finTrackApp.showPage('accounts'); return false;" style="color: var(--primary-color); font-weight: 600;">+ Crear mi primer fondo</a></p>
        </div>
      `;
      return;
    }

    const accountTypeIcons = {
      'digital': 'fa-mobile-screen-button',
      'bank': 'fa-building-columns',
      'cash': 'fa-money-bill-wave',
      'card': 'fa-credit-card',
      'other': 'fa-wallet'
    };

    container.innerHTML = this.accounts.map(acc => {
      const currentBal = this.getAccountBalance(acc.id);
      const icon = accountTypeIcons[acc.type] || 'fa-wallet';
      const bgStyle = acc.color || '#3b82f6';

      return `
        <div class="dashboard-account-card" onclick="finTrackApp.showPage('accounts')" style="cursor: pointer;" title="Ver fondo ${acc.name}">
          <div class="dashboard-account-icon" style="background-color: ${bgStyle};">
            <i class="fas ${icon}"></i>
          </div>
          <div class="dashboard-account-info">
            <div class="dashboard-account-name">${acc.name}</div>
            <div class="dashboard-account-balance" style="color: ${currentBal < 0 ? '#ef4444' : 'var(--text-color)'}">
              ${this.formatCurrency(currentBal)}
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  sortNewestFirst(list) {
    if (!list || !Array.isArray(list)) return [];
    return [...list].sort((a, b) => {
      const dateA = a.date || (a.timestamp ? a.timestamp.split('T')[0] : '');
      const dateB = b.date || (b.timestamp ? b.timestamp.split('T')[0] : '');
      if (dateA !== dateB) {
        return dateB.localeCompare(dateA);
      }

      const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      if (timeA !== timeB && !isNaN(timeA) && !isNaN(timeB) && timeA > 0 && timeB > 0) {
        return timeB - timeA;
      }

      if (a.id && b.id) {
        return String(b.id).localeCompare(String(a.id));
      }

      return 0;
    });
  }

  updateTransactionsList() {
    const container = document.getElementById('transactions-list');
    const recentTransactions = this.sortNewestFirst(this.transactions).slice(0, 5);

    if (recentTransactions.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-receipt"></i>
          <p>No hay transacciones aún</p>
          <p class="text-muted">Empiece añadiendo su primer ingreso o gasto</p>
        </div>
      `;
      return;
    }

    container.innerHTML = recentTransactions.map(transaction => {
      if (transaction.type === 'transfer') {
        const fromAcc = this.accounts.find(a => a.id == transaction.fromAccountId);
        const toAcc = this.accounts.find(a => a.id == transaction.toAccountId);
        const fromName = fromAcc ? fromAcc.name : 'Origen';
        const toName = toAcc ? toAcc.name : 'Destino';
        const chip = `<span class="account-chip"><i class="fas fa-right-left"></i> ${fromName} ➔ ${toName}</span>`;

        return `
          <div class="transaction-item">
            <div class="transaction-info">
              <div class="transaction-icon bg-purple" style="background: linear-gradient(135deg, #8b5cf6, #6366f1); color: white;">
                <i class="fas fa-arrows-rotate"></i>
              </div>
              <div class="transaction-details">
                <span class="transaction-type">Transferencia ${chip}</span>
                <span class="transaction-category">${transaction.description}</span>
              </div>
            </div>
            <div class="transaction-meta">
              <span class="transaction-amount" style="color: #8b5cf6; font-weight: 700;">${this.formatCurrency(transaction.amount)}</span>
              <div class="transaction-date">${new Date(transaction.date).toLocaleDateString('es-ES')}</div>
            </div>
            <div class="transaction-actions">
              <button class="action-btn view-btn" title="Ver Detalles" onclick="finTrackApp.showTransactionDetails('${transaction.id}', 'transfer')">
                <i class="fas fa-eye"></i>
              </button>
              <button class="action-btn edit-btn" title="Editar" onclick="finTrackApp.editTransfer('${transaction.id}')">
                <i class="fas fa-edit"></i>
              </button>
              <button class="action-btn delete-btn" title="Eliminar" onclick="finTrackApp.confirmDelete('${transaction.id}', 'transfer')">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </div>
        `;
      }

      const categoryIcons = {
        'salary': 'fa-file-invoice-dollar',
        'freelance': 'fa-laptop-code',
        'investment': 'fa-chart-line',
        'gift': 'fa-gift',
        'food': 'fa-utensils',
        'transportation': 'fa-car',
        'shopping': 'fa-shopping-cart',
        'entertainment': 'fa-gamepad',
        'utilities': 'fa-bolt',
        'healthcare': 'fa-heartbeat',
        'education': 'fa-graduation-cap',
        'travel': 'fa-plane',
        'other': 'fa-circle-dot'
      };

      const iconClass = categoryIcons[transaction.category] || 'fa-circle-dot';
      const typeClass = transaction.type === 'income' ? 'amount-income' : 'amount-expense';
      const typeText = transaction.type === 'income' ? 'Ingreso' : 'Gasto';
      const account = this.accounts.find(a => a.id == transaction.accountId);
      const accountChip = account ? `<span class="account-chip"><i class="fas fa-building-columns"></i> ${account.name}</span>` : '';

      return `
        <div class="transaction-item">
          <div class="transaction-info">
            <div class="transaction-icon bg-${transaction.type === 'income' ? 'green' : 'red'}">
              <i class="fas ${iconClass}"></i>
            </div>
            <div class="transaction-details">
              <span class="transaction-type">${typeText} ${accountChip}</span>
              <span class="transaction-category">${this.formatCategory(transaction.category)}</span>
            </div>
          </div>
          <div class="transaction-meta">
            <span class="transaction-amount ${typeClass}">${this.formatCurrency(transaction.amount)}</span>
            <div class="transaction-date">${new Date(transaction.date).toLocaleDateString('es-ES')}</div>
          </div>
          <div class="transaction-actions">
            <button class="action-btn view-btn" title="Ver Detalles" onclick="finTrackApp.showTransactionDetails('${transaction.id}', '${transaction.type}')">
              <i class="fas fa-eye"></i>
            </button>
            <button class="action-btn edit-btn" title="Editar" onclick="finTrackApp.editTransaction('${transaction.id}', '${transaction.type}')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="action-btn delete-btn" title="Eliminar" onclick="finTrackApp.confirmDelete('${transaction.id}', '${transaction.type}')">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  normalizeText(text) {
    if (text === null || text === undefined) return '';
    return text.toString()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }

  getCategorySynonyms(category) {
    const synonymsMap = {
      'salary': ['salario', 'sueldo', 'nomina', 'pago', 'ingreso', 'trabajo', 'empleo', 'mes'],
      'freelance': ['freelance', 'proyectos', 'contrato', 'honorarios', 'trabajo', 'independiente', 'servicio'],
      'investment': ['inversion', 'rendimientos', 'intereses', 'dividendos', 'bolsa', 'cripto', 'ganancia'],
      'gift': ['regalo', 'premio', 'donacion', 'bono', 'obsequio'],
      'food': ['comida', 'bebida', 'alimentacion', 'supermercado', 'almuerzo', 'cena', 'desayuno', 'restaurante', 'mercado', 'viveres'],
      'transportation': ['transporte', 'gasolina', 'uber', 'taxi', 'bus', 'pasaje', 'auto', 'vehiculo', 'carro', 'mantenimiento', 'peaje'],
      'shopping': ['compras', 'ropa', 'tienda', 'mercado', 'articulos', 'calzado', 'tecnologia', 'zapatos'],
      'entertainment': ['entretenimiento', 'cine', 'juegos', 'diversion', 'netflix', 'ocio', 'salida', 'fiesta', 'subscripcion', 'suscripcion'],
      'utilities': ['servicios', 'basicos', 'luz', 'agua', 'gas', 'internet', 'telefono', 'factura', 'recibo', 'publicos'],
      'healthcare': ['salud', 'medico', 'farmacia', 'medicina', 'hospital', 'doctor', 'eps', 'dientes', 'odontologia'],
      'education': ['educacion', 'curso', 'colegio', 'universidad', 'libros', 'estudios', 'pension', 'matricula'],
      'travel': ['viajes', 'vuelo', 'hotel', 'hospedaje', 'vacaciones', 'turismo', 'tiquetes', 'pasaje'],
      'other': ['otro', 'varios', 'gastos varios', 'diversos']
    };
    return synonymsMap[category] || [];
  }

  updateExpensesSection() {
    this.filterExpenses();
  }

  filterExpenses() {
    const container = document.getElementById('expenses-list');
    if (!container) return;

    const categoryVal = document.getElementById('expense-category-filter')?.value || '';
    const dateVal = document.getElementById('expense-date-filter')?.value || '';
    const rawSearchQuery = document.getElementById('expense-search-input')?.value || '';
    const normalizedQuery = this.normalizeText(rawSearchQuery);
    const searchTokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];

    let expenses = this.transactions.filter(t => t.type === 'expense');

    if (categoryVal) {
      expenses = expenses.filter(t => t.category === categoryVal);
    }

    if (dateVal) {
      expenses = expenses.filter(t => t.date && t.date.startsWith(dateVal));
    }

    if (searchTokens.length > 0) {
      expenses = expenses.filter(t => {
        const descNorm = this.normalizeText(t.description || t.name || t.title || t.note || '');
        const catKeyNorm = this.normalizeText(t.category || '');
        const catFormattedNorm = this.normalizeText(this.formatCategory(t.category));
        const synonymsNorm = this.getCategorySynonyms(t.category).map(s => this.normalizeText(s)).join(' ');
        const amountRawNorm = this.normalizeText(t.amount);
        const amountFormattedNorm = this.normalizeText(this.formatCurrency(t.amount));
        const dateNorm = this.normalizeText(t.date || '');

        const searchableText = `${descNorm} ${catKeyNorm} ${catFormattedNorm} ${synonymsNorm} ${amountRawNorm} ${amountFormattedNorm} ${dateNorm}`;

        return searchTokens.every(token => searchableText.includes(token));
      });
    }

    expenses = this.sortNewestFirst(expenses);

    if (expenses.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-receipt"></i>
          <p>${rawSearchQuery || categoryVal || dateVal ? 'No se encontraron gastos con los filtros aplicados' : 'No hay gastos registrados'}</p>
        </div>
      `;
      return;
    }

    container.innerHTML = expenses.map(transaction => {
      const iconInfo = this.getCategoryIconInfo(transaction.category);
      const dateFormatted = new Date(transaction.date + 'T00:00:00').toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
      const displayTitle = transaction.description || transaction.name || transaction.title || 'Gasto';
      const account = this.accounts.find(a => a.id == transaction.accountId);
      const accountChip = account ? `<span class="account-chip"><i class="fas fa-building-columns"></i> ${account.name}</span>` : '';

      return `
        <div class="transaction-item">
          <div class="transaction-info">
            <div class="transaction-icon ${iconInfo.iconClass}">
              <i class="fas ${iconInfo.icon}"></i>
            </div>
            <div class="transaction-details">
              <span class="transaction-type">${displayTitle} ${accountChip}</span>
              <span class="transaction-category">${this.formatCategory(transaction.category)}</span>
            </div>
          </div>
          <div class="transaction-meta">
            <span class="transaction-amount amount-expense">-${this.formatCurrency(transaction.amount)}</span>
            <div class="transaction-date">${dateFormatted}</div>
          </div>
          <div class="transaction-actions">
            <button class="action-btn view-btn" title="Ver Detalles" onclick="finTrackApp.showTransactionDetails('${transaction.id}', 'expense')">
              <i class="fas fa-eye"></i>
            </button>
            <button class="action-btn edit-btn" title="Editar" onclick="finTrackApp.editTransaction('${transaction.id}', 'expense')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="action-btn delete-btn" title="Eliminar" onclick="finTrackApp.confirmDelete('${transaction.id}', 'expense')">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  updateIncomeSection() {
    this.filterIncome();
  }

  filterIncome() {
    const container = document.getElementById('income-list');
    if (!container) return;

    const categoryVal = document.getElementById('income-category-filter')?.value || '';
    const dateVal = document.getElementById('income-date-filter')?.value || '';
    const rawSearchQuery = document.getElementById('income-search-input')?.value || '';
    const normalizedQuery = this.normalizeText(rawSearchQuery);
    const searchTokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];

    let income = this.transactions.filter(t => t.type === 'income');

    if (categoryVal) {
      income = income.filter(t => t.category === categoryVal);
    }

    if (dateVal) {
      income = income.filter(t => t.date && t.date.startsWith(dateVal));
    }

    if (searchTokens.length > 0) {
      income = income.filter(t => {
        const descNorm = this.normalizeText(t.description || t.name || t.title || t.note || '');
        const catKeyNorm = this.normalizeText(t.category || '');
        const catFormattedNorm = this.normalizeText(this.formatCategory(t.category));
        const synonymsNorm = this.getCategorySynonyms(t.category).map(s => this.normalizeText(s)).join(' ');
        const amountRawNorm = this.normalizeText(t.amount);
        const amountFormattedNorm = this.normalizeText(this.formatCurrency(t.amount));
        const dateNorm = this.normalizeText(t.date || '');

        const searchableText = `${descNorm} ${catKeyNorm} ${catFormattedNorm} ${synonymsNorm} ${amountRawNorm} ${amountFormattedNorm} ${dateNorm}`;

        return searchTokens.every(token => searchableText.includes(token));
      });
    }

    income = this.sortNewestFirst(income);

    if (income.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-receipt"></i>
          <p>${rawSearchQuery || categoryVal || dateVal ? 'No se encontraron ingresos con los filtros aplicados' : 'No hay ingresos registrados'}</p>
        </div>
      `;
      return;
    }

    container.innerHTML = income.map(transaction => {
      const iconInfo = this.getCategoryIconInfo(transaction.category);
      const dateFormatted = new Date(transaction.date + 'T00:00:00').toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
      const displayTitle = transaction.description || transaction.name || transaction.title || 'Ingreso';
      const account = this.accounts.find(a => a.id == transaction.accountId);
      const accountChip = account ? `<span class="account-chip"><i class="fas fa-building-columns"></i> ${account.name}</span>` : '';

      return `
        <div class="transaction-item">
          <div class="transaction-info">
            <div class="transaction-icon ${iconInfo.iconClass}">
              <i class="fas ${iconInfo.icon}"></i>
            </div>
            <div class="transaction-details">
              <span class="transaction-type">${displayTitle} ${accountChip}</span>
              <span class="transaction-category">${this.formatCategory(transaction.category)}</span>
            </div>
          </div>
          <div class="transaction-meta">
            <span class="transaction-amount amount-income">+${this.formatCurrency(transaction.amount)}</span>
            <div class="transaction-date">${dateFormatted}</div>
          </div>
          <div class="transaction-actions">
            <button class="action-btn view-btn" title="Ver Detalles" onclick="finTrackApp.showTransactionDetails('${transaction.id}', 'income')">
              <i class="fas fa-eye"></i>
            </button>
            <button class="action-btn edit-btn" title="Editar" onclick="finTrackApp.editTransaction('${transaction.id}', 'income')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="action-btn delete-btn" title="Eliminar" onclick="finTrackApp.confirmDelete('${transaction.id}', 'income')">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  getCategoryIconInfo(category) {
    const icons = {
      'food': { icon: 'fa-utensils', iconClass: 'cat-icon-food' },
      'transportation': { icon: 'fa-car-side', iconClass: 'cat-icon-transportation' },
      'shopping': { icon: 'fa-bag-shopping', iconClass: 'cat-icon-shopping' },
      'entertainment': { icon: 'fa-gamepad', iconClass: 'cat-icon-entertainment' },
      'utilities': { icon: 'fa-bolt', iconClass: 'cat-icon-utilities' },
      'healthcare': { icon: 'fa-heart-pulse', iconClass: 'cat-icon-healthcare' },
      'education': { icon: 'fa-graduation-cap', iconClass: 'cat-icon-education' },
      'travel': { icon: 'fa-plane', iconClass: 'cat-icon-travel' },
      'salary': { icon: 'fa-sack-dollar', iconClass: 'cat-icon-salary' },
      'freelance': { icon: 'fa-laptop-code', iconClass: 'cat-icon-freelance' },
      'investment': { icon: 'fa-chart-line', iconClass: 'cat-icon-investment' },
      'gift': { icon: 'fa-gift', iconClass: 'cat-icon-gift' },
      'other': { icon: 'fa-wallet', iconClass: 'cat-icon-other' }
    };
    return icons[category] || { icon: 'fa-wallet', iconClass: 'cat-icon-other' };
  }

  updateBudgetSection() {
    // Update budget overview
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format
    const monthBudgets = this.budgets.filter(b => b.month === currentMonth);

    const monthlyBudgetEl = document.getElementById('monthly-budget');
    const spentAmountEl = document.getElementById('spent-amount');
    const remainingAmountEl = document.getElementById('remaining-amount');
    const budgetProgressEl = document.getElementById('budget-progress');
    const budgetPercentageEl = document.getElementById('budget-percentage');
    const healthStatusEl = document.getElementById('budget-health-status');

    if (monthBudgets.length > 0) {
      const totalBudget = monthBudgets.reduce((sum, b) => sum + b.amount, 0);
      const expensesThisMonth = this.transactions
        .filter(t => t.type === 'expense' && t.date.startsWith(currentMonth))
        .reduce((sum, t) => sum + t.amount, 0);

      const remaining = Math.max(0, totalBudget - expensesThisMonth);
      const percentage = totalBudget > 0 ? Math.min(100, (expensesThisMonth / totalBudget) * 100) : 0;

      if (monthlyBudgetEl) monthlyBudgetEl.textContent = this.formatCurrency(totalBudget);
      if (spentAmountEl) spentAmountEl.textContent = this.formatCurrency(expensesThisMonth);
      if (remainingAmountEl) remainingAmountEl.textContent = this.formatCurrency(remaining);
      if (budgetProgressEl) {
        budgetProgressEl.style.width = `${percentage}%`;
        if (percentage > 90) {
          budgetProgressEl.style.background = 'linear-gradient(90deg, #f43f5e 0%, #e11d48 100%)';
        } else if (percentage > 75) {
          budgetProgressEl.style.background = 'linear-gradient(90deg, #f97316 0%, #ea580c 100%)';
        } else {
          budgetProgressEl.style.background = 'linear-gradient(90deg, #4361ee 0%, #4cc9f0 100%)';
        }
      }
      if (budgetPercentageEl) budgetPercentageEl.textContent = `${Math.round(percentage)}%`;

      if (healthStatusEl) {
        if (expensesThisMonth > totalBudget) {
          healthStatusEl.innerHTML = `<i class="fas fa-circle-xmark" style="color: #e11d48;"></i> Excedido por ${this.formatCurrency(expensesThisMonth - totalBudget)}`;
        } else if (percentage > 80) {
          healthStatusEl.innerHTML = `<i class="fas fa-triangle-exclamation" style="color: #f97316;"></i> Cerca del límite global`;
        } else {
          healthStatusEl.innerHTML = `<i class="fas fa-circle-check" style="color: #22c55e;"></i> Presupuesto bajo control`;
        }
      }
    } else {
      if (monthlyBudgetEl) monthlyBudgetEl.textContent = this.formatCurrency(0);
      if (spentAmountEl) spentAmountEl.textContent = this.formatCurrency(0);
      if (remainingAmountEl) remainingAmountEl.textContent = this.formatCurrency(0);
      if (budgetProgressEl) budgetProgressEl.style.width = '0%';
      if (budgetPercentageEl) budgetPercentageEl.textContent = '0%';
      if (healthStatusEl) healthStatusEl.innerHTML = `<i class="fas fa-circle-info"></i> Sin presupuestos este mes`;
    }

    // Update budget categories list
    const categoriesContainer = document.getElementById('budget-categories-list');
    if (!categoriesContainer) return;

    if (this.budgets.length === 0) {
      categoriesContainer.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-wallet"></i>
          <p>No hay presupuestos registrados</p>
          <button class="btn btn-primary add-budget-btn" style="margin-top: 12px;">Crear Mi Primer Presupuesto</button>
        </div>
      `;
      return;
    }

    const currentMonthBudgets = this.budgets.filter(b => b.month === currentMonth);
    if (currentMonthBudgets.length === 0) {
      categoriesContainer.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-calendar-xmark"></i>
          <p>No hay presupuestos definidos para este mes</p>
          <button class="btn btn-primary add-budget-btn" style="margin-top: 12px;">Añadir Presupuesto para ${new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</button>
        </div>
      `;
      return;
    }

    categoriesContainer.innerHTML = currentMonthBudgets.map(budget => {
      const spent = this.transactions
        .filter(t => t.type === 'expense' && t.category === budget.category && t.date.startsWith(currentMonth))
        .reduce((sum, t) => sum + t.amount, 0);

      const remaining = Math.max(0, budget.amount - spent);
      const rawPercentage = budget.amount > 0 ? (spent / budget.amount) * 100 : 0;
      const percentage = Math.min(100, rawPercentage);

      const iconInfo = this.getCategoryIconInfo(budget.category);

      let statusPill = '';
      let progressGradient = '';

      if (spent > budget.amount) {
        statusPill = `<span class="status-pill danger"><i class="fas fa-triangle-exclamation"></i> Excedido</span>`;
        progressGradient = 'linear-gradient(90deg, #f43f5e 0%, #e11d48 100%)';
      } else if (rawPercentage >= 80) {
        statusPill = `<span class="status-pill warning"><i class="fas fa-triangle-exclamation"></i> Precaución</span>`;
        progressGradient = 'linear-gradient(90deg, #f97316 0%, #ea580c 100%)';
      } else {
        statusPill = `<span class="status-pill success"><i class="fas fa-circle-check"></i> Saludable</span>`;
        progressGradient = 'linear-gradient(90deg, #22c55e 0%, #10b981 100%)';
      }

      const dateObj = new Date(budget.month + '-02T00:00:00');
      const monthFormatted = dateObj.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
      const monthCap = monthFormatted.charAt(0).toUpperCase() + monthFormatted.slice(1);

      const isOverspent = spent > budget.amount;

      return `
        <div class="budget-category-card">
          <div class="budget-category-card-header">
            <div class="budget-category-info-wrap">
              <div class="budget-category-icon-box ${iconInfo.iconClass}">
                <i class="fas ${iconInfo.icon}"></i>
              </div>
              <div class="budget-category-title-wrap">
                <h4>${this.formatCategory(budget.category)}</h4>
                <span class="budget-category-period">${monthCap}</span>
              </div>
            </div>
            ${statusPill}
          </div>

          <div class="budget-card-body">
            <div class="budget-card-amounts">
              <div class="budget-spent-wrap">
                <span class="budget-spent-label">Gastado</span>
                <span class="budget-amount-main">${this.formatCurrency(spent)}</span>
              </div>
              <span class="budget-total-text">de ${this.formatCurrency(budget.amount)}</span>
            </div>

            <div class="budget-card-progress-bar">
              <div class="budget-card-progress-fill" style="width: ${percentage}%; background: ${progressGradient};"></div>
            </div>

            <div class="budget-card-meta">
              <span class="budget-remaining-text ${isOverspent ? 'text-danger' : ''}">
                ${isOverspent ? 'Excedido por: ' + this.formatCurrency(spent - budget.amount) : 'Disponible: ' + this.formatCurrency(remaining)}
              </span>
              <span class="budget-card-percentage">${Math.round(rawPercentage)}%</span>
            </div>
          </div>

          <div class="budget-card-actions">
            <button class="action-btn view-btn" title="Ver Detalles" onclick="finTrackApp.showBudgetDetails('${budget.id}')">
              <i class="fas fa-eye"></i>
            </button>
            <button class="action-btn edit-btn" title="Editar" onclick="finTrackApp.editBudget('${budget.id}')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="action-btn delete-btn" title="Eliminar" onclick="finTrackApp.confirmDelete('${budget.id}', 'budget')">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  updateSavingsSection() {
    const totalAmountEl = document.getElementById('savings-total-amount');
    const activeCountEl = document.getElementById('savings-active-count');
    const completedCountEl = document.getElementById('savings-completed-count');
    const overallProgressEl = document.getElementById('savings-overall-progress');
    const healthStatusEl = document.getElementById('savings-health-status');
    const container = document.getElementById('savings-list');

    let totalSaved = 0;
    let activeCount = 0;
    let completedCount = 0;
    let sumPercentages = 0;

    if (this.savings && this.savings.length > 0) {
      this.savings.forEach(g => {
        const current = parseFloat(g.currentAmount) || 0;
        const target = parseFloat(g.targetAmount) || 1;
        totalSaved += current;
        const pct = Math.min(100, (current / target) * 100);
        sumPercentages += pct;
        if (current >= target) {
          completedCount++;
        } else {
          activeCount++;
        }
      });
    }

    const totalGoals = this.savings ? this.savings.length : 0;
    const overallProgress = totalGoals > 0 ? Math.round(sumPercentages / totalGoals) : 0;

    if (totalAmountEl) totalAmountEl.textContent = this.formatCurrency(totalSaved);
    if (activeCountEl) activeCountEl.textContent = activeCount;
    if (completedCountEl) completedCountEl.textContent = completedCount;
    if (overallProgressEl) overallProgressEl.textContent = `${overallProgress}%`;
    if (healthStatusEl) {
      if (completedCount > 0 && activeCount === 0) {
        healthStatusEl.innerHTML = `<i class="fas fa-trophy" style="color: #22c55e;"></i> ¡Todas las metas logradas!`;
      } else if (overallProgress >= 75) {
        healthStatusEl.innerHTML = `<i class="fas fa-fire" style="color: #f97316;"></i> Avance excelente`;
      } else if (overallProgress > 0) {
        healthStatusEl.innerHTML = `<i class="fas fa-seedling" style="color: #3b82f6;"></i> Creciendo constantemente`;
      } else {
        healthStatusEl.innerHTML = `<i class="fas fa-bullseye"></i> Sin progreso registrado`;
      }
    }

    if (!container) return;

    if (!this.savings || this.savings.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-piggy-bank"></i>
          <p>No tienes metas de ahorro creadas aún</p>
          <p class="text-muted">Presiona "Nueva Meta" para guardar dinero para tu casamiento, moto, viaje o proyecto personal</p>
          <button class="btn btn-primary add-savings-btn" style="margin-top: 14px;">
            <i class="fas fa-plus-circle"></i> Crear Mi Primera Meta
          </button>
        </div>
      `;
      return;
    }

    const iconMap = {
      'piggy-bank': { icon: 'fa-piggy-bank', bgClass: 'savings-cat-piggy' },
      'motorcycle': { icon: 'fa-motorcycle', bgClass: 'savings-cat-moto' },
      'car': { icon: 'fa-car', bgClass: 'savings-cat-car' },
      'ring': { icon: 'fa-ring', bgClass: 'savings-cat-ring' },
      'house': { icon: 'fa-house', bgClass: 'savings-cat-house' },
      'plane': { icon: 'fa-plane', bgClass: 'savings-cat-plane' },
      'graduation-cap': { icon: 'fa-graduation-cap', bgClass: 'savings-cat-edu' },
      'laptop': { icon: 'fa-laptop', bgClass: 'savings-cat-tech' },
      'heart': { icon: 'fa-heart', bgClass: 'savings-cat-heart' }
    };

    container.innerHTML = this.savings.map(goal => {
      const current = parseFloat(goal.currentAmount) || 0;
      const target = parseFloat(goal.targetAmount) || 1;
      const rawPct = (current / target) * 100;
      const percentage = Math.min(100, Math.round(rawPct));
      const isCompleted = current >= target;
      const remaining = Math.max(0, target - current);

      const iconData = iconMap[goal.categoryIcon] || { icon: 'fa-piggy-bank', bgClass: 'savings-cat-piggy' };
      const targetDateStr = goal.targetDate ? new Date(goal.targetDate + 'T00:00:00').toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }) : null;

      let statusPill = '';
      let progressGradient = '';

      if (isCompleted) {
        statusPill = `<span class="status-pill success"><i class="fas fa-circle-check"></i> Logrado</span>`;
        progressGradient = 'linear-gradient(90deg, #22c55e 0%, #10b981 100%)';
      } else if (percentage >= 75) {
        statusPill = `<span class="status-pill warning"><i class="fas fa-fire"></i> ¡Casi lista!</span>`;
        progressGradient = 'linear-gradient(90deg, #f97316 0%, #ea580c 100%)';
      } else {
        statusPill = `<span class="status-pill info"><i class="fas fa-bullseye"></i> En camino</span>`;
        progressGradient = 'linear-gradient(90deg, #4361ee 0%, #4cc9f0 100%)';
      }

      return `
        <div class="savings-card ${isCompleted ? 'completed' : ''}">
          <div class="savings-card-header">
            <div class="savings-card-icon ${iconData.bgClass}">
              <i class="fas ${iconData.icon}"></i>
            </div>
            <div class="savings-card-title-wrap">
              <div class="savings-card-title">${goal.name}</div>
              ${targetDateStr ? `<div class="savings-card-date"><i class="far fa-calendar-alt"></i> Meta: ${targetDateStr}</div>` : '<div class="savings-card-date"><i class="fas fa-bullseye"></i> Meta personal</div>'}
            </div>
            ${statusPill}
          </div>

          <div class="savings-card-body">
            <div class="savings-amounts-wrap">
              <div class="savings-current-wrap">
                <span class="savings-amount-label">Ahorrado</span>
                <span class="savings-current-val">${this.formatCurrency(current)}</span>
              </div>
              <span class="savings-target-val">de ${this.formatCurrency(target)}</span>
            </div>

            <div class="savings-progress-bar">
              <div class="savings-progress-fill" style="width: ${percentage}%; background: ${progressGradient};"></div>
            </div>

            <div class="savings-card-meta">
              <span class="savings-remaining-text ${isCompleted ? 'text-success' : ''}">
                ${isCompleted ? '🎉 ¡Objetivo de ahorro cumplido!' : 'Faltan: ' + this.formatCurrency(remaining)}
              </span>
              <span class="savings-card-percentage">${percentage}%</span>
            </div>
          </div>

          <div class="savings-card-actions">
            <button class="btn-savings-op btn-savings-deposit" onclick="finTrackApp.openSavingsTransactionModal('${goal.id}')">
              <i class="fas fa-exchange-alt"></i> <span>Abonar / Retirar</span>
            </button>
            <button class="btn-savings-op btn-savings-history" onclick="finTrackApp.showSavingsHistory('${goal.id}')">
              <i class="fas fa-clock-rotate-left"></i> <span>Historial</span>
            </button>
            <button class="action-btn edit-btn" title="Editar" onclick="finTrackApp.editSavingsGoal('${goal.id}')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="action-btn delete-btn" title="Eliminar" onclick="finTrackApp.confirmDeleteSavingsGoal('${goal.id}')">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  updateReportsSection() {
    this.updateReportCharts();
  }

  addSavingsGoal() {
    if (!this.user) {
      Swal.fire({ title: 'Atención', text: 'Debes iniciar sesión primero', icon: 'warning' });
      return;
    }
    const name = document.getElementById('savings-name').value.trim();
    const targetAmount = parseFloat(document.getElementById('savings-target').value);
    const categoryIcon = document.getElementById('savings-icon').value;
    const targetDate = document.getElementById('savings-date').value;

    if (!name || !targetAmount || targetAmount <= 0) {
      Swal.fire({ title: 'Error', text: 'Ingresa un nombre y monto objetivo válido', icon: 'error' });
      return;
    }

    const newRef = db.ref(`savings/${this.user.uid}`).push();
    const newGoal = {
      id: newRef.key,
      name,
      targetAmount,
      currentAmount: 0,
      categoryIcon,
      targetDate: targetDate || '',
      createdAt: new Date().toISOString()
    };

    newRef.set(newGoal).then(() => {
      this.closeModal('savings-modal');
      Swal.fire({
        title: '¡Meta Creada!',
        text: `Se ha creado la meta "${name}" con éxito.`,
        icon: 'success',
        timer: 1800,
        showConfirmButton: false
      });
      document.getElementById('savings-form').reset();
    }).catch(err => {
      Swal.fire({ title: 'Error', text: err.message, icon: 'error' });
    });
  }

  editSavingsGoal(id) {
    const goal = this.savings.find(g => g.id == id);
    if (!goal) return;

    this.currentEditType = 'savings';
    this.currentEditId = id;

    document.getElementById('savings-id').value = goal.id;
    document.getElementById('savings-name').value = goal.name;
    document.getElementById('savings-target').value = goal.targetAmount;
    document.getElementById('savings-icon').value = goal.categoryIcon || 'piggy-bank';
    document.getElementById('savings-date').value = goal.targetDate || '';

    document.getElementById('savings-modal-title').textContent = 'Editar Meta de Ahorro';
    this.openModal('savings-modal');
  }

  updateSavingsGoal() {
    if (!this.user || !this.currentEditId) return;
    const id = document.getElementById('savings-id').value;
    const name = document.getElementById('savings-name').value.trim();
    const targetAmount = parseFloat(document.getElementById('savings-target').value);
    const categoryIcon = document.getElementById('savings-icon').value;
    const targetDate = document.getElementById('savings-date').value;

    if (!name || !targetAmount || targetAmount <= 0) {
      Swal.fire({ title: 'Error', text: 'Por favor llene todos los campos requeridos', icon: 'error' });
      return;
    }

    db.ref(`savings/${this.user.uid}/${id}`).update({
      name,
      targetAmount,
      categoryIcon,
      targetDate: targetDate || '',
      updatedAt: new Date().toISOString()
    }).then(() => {
      this.closeModal('savings-modal');
      Swal.fire({
        title: '¡Meta Actualizada!',
        text: 'Los datos de la meta fueron guardados',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
    }).catch(err => {
      Swal.fire({ title: 'Error', text: err.message, icon: 'error' });
    });
  }

  confirmDeleteSavingsGoal(id) {
    const goal = this.savings.find(g => g.id == id);
    if (!goal) return;

    Swal.fire({
      title: `¿Eliminar "${goal.name}"?`,
      text: 'Se eliminará esta meta de ahorro y su historial de movimientos.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#f72585'
    }).then(res => {
      if (res.isConfirmed && this.user) {
        db.ref(`savings/${this.user.uid}/${id}`).remove();
        db.ref(`savings_history/${this.user.uid}/${id}`).remove();
        Swal.fire({ title: 'Eliminado', text: 'Meta eliminada con éxito', icon: 'success', timer: 1500, showConfirmButton: false });
      }
    });
  }

  openSavingsTransactionModal(goalId) {
    const goal = this.savings.find(g => g.id == goalId);
    if (!goal) return;

    document.getElementById('savings-tx-goal-id').value = goalId;
    document.getElementById('savings-tx-title').textContent = `Operación: ${goal.name}`;
    document.getElementById('savings-tx-form').reset();
    document.getElementById('savings-tx-goal-id').value = goalId;
    document.getElementById('savings-tx-date').value = new Date().toISOString().split('T')[0];

    this.openModal('savings-transaction-modal');
  }

  addSavingsTransaction() {
    if (!this.user) return;
    const goalId = document.getElementById('savings-tx-goal-id').value;
    const goal = this.savings.find(g => g.id == goalId);
    if (!goal) return;

    const opType = document.getElementById('savings-tx-type').value;
    const amount = parseFloat(document.getElementById('savings-tx-amount').value);
    const desc = document.getElementById('savings-tx-desc').value.trim();
    const date = document.getElementById('savings-tx-date').value;

    if (!amount || amount <= 0 || !date) {
      Swal.fire({ title: 'Error', text: 'Por favor ingresa un monto válido y una fecha', icon: 'error' });
      return;
    }

    let currentAmount = parseFloat(goal.currentAmount) || 0;

    if (opType === 'withdraw' && amount > currentAmount) {
      Swal.fire({
        title: 'Saldo Insuficiente en la Meta',
        text: `Actualmente tienes ${this.formatCurrency(currentAmount)} en "${goal.name}". No puedes retirar ${this.formatCurrency(amount)}.`,
        icon: 'warning'
      });
      return;
    }

    if (opType === 'deposit') {
      currentAmount += amount;
    } else {
      currentAmount = Math.max(0, currentAmount - amount);
    }

    const historyRef = db.ref(`savings_history/${this.user.uid}/${goalId}`).push();
    const historyItem = {
      id: historyRef.key,
      type: opType,
      amount,
      description: desc || (opType === 'deposit' ? 'Abono a ahorro' : 'Retiro de ahorro'),
      date,
      timestamp: new Date().toISOString()
    };

    historyRef.set(historyItem).then(() => {
      return db.ref(`savings/${this.user.uid}/${goalId}`).update({
        currentAmount,
        updatedAt: new Date().toISOString()
      });
    }).then(() => {
      this.closeModal('savings-transaction-modal');
      const isTargetReached = currentAmount >= goal.targetAmount;
      Swal.fire({
        title: opType === 'deposit' ? (isTargetReached ? '🎉 ¡Meta Alcanzada!' : '¡Abono Registrado!') : '¡Retiro Registrado!',
        text: opType === 'deposit' ? `Has sumado ${this.formatCurrency(amount)} a "${goal.name}".` : `Has retirado ${this.formatCurrency(amount)} de "${goal.name}".`,
        icon: 'success',
        timer: 2000,
        showConfirmButton: false
      });
    }).catch(err => {
      Swal.fire({ title: 'Error', text: err.message, icon: 'error' });
    });
  }

  showSavingsHistory(goalId) {
    if (!this.user) return;
    const goal = this.savings.find(g => g.id == goalId);
    if (!goal) return;

    document.getElementById('savings-history-title').textContent = `Historial: ${goal.name}`;
    const listContainer = document.getElementById('savings-history-list');
    listContainer.innerHTML = '<p class="text-center" style="padding: 20px;">Cargando historial...</p>';

    this.openModal('savings-history-modal');

    db.ref(`savings_history/${this.user.uid}/${goalId}`).once('value', (snapshot) => {
      const data = snapshot.val();
      if (!data) {
        listContainer.innerHTML = `
          <div class="empty-state">
            <i class="fas fa-history"></i>
            <p>No hay movimientos registrados en esta meta</p>
          </div>
        `;
        return;
      }

      const historyList = this.sortNewestFirst(Object.keys(data).map(k => ({ ...data[k], id: k })));

      listContainer.innerHTML = historyList.map(item => {
        const isDeposit = item.type === 'deposit';
        const typeText = isDeposit ? 'Abono / Depósito' : 'Retiro / Sustracción';
        const amountClass = isDeposit ? 'amount-income' : 'amount-expense';
        const iconBg = isDeposit ? 'bg-green' : 'bg-red';

        return `
          <div class="transaction-item">
            <div class="transaction-info">
              <div class="transaction-icon ${iconBg}">
                <i class="fas ${isDeposit ? 'fa-arrow-down' : 'fa-arrow-up'}"></i>
              </div>
              <div class="transaction-details">
                <span class="transaction-type">${typeText}</span>
                <span class="transaction-desc">${item.description}</span>
              </div>
            </div>
            <div class="transaction-meta">
              <span class="transaction-amount ${amountClass}">${isDeposit ? '+' : '-'}${this.formatCurrency(item.amount)}</span>
              <div class="transaction-date">${new Date(item.date).toLocaleDateString('es-ES')}</div>
            </div>
          </div>
        `;
      }).join('');
    });
  }

  /* ==========================================
     MÉTODOS DE DEUDAS Y COMPROMISOS
     ========================================== */
  updateDebtsSection() {
    const container = document.getElementById('debts-list');
    if (!container) return;

    // Métricas
    let totalPayable = 0;
    let totalReceivable = 0;
    let activeCount = 0;
    let completedCount = 0;

    (this.debts || []).forEach(d => {
      const amount = parseFloat(d.amount) || 0;
      const paid = parseFloat(d.paidAmount) || 0;
      const remaining = Math.max(0, amount - paid);

      if (d.status === 'completed' || remaining <= 0) {
        completedCount++;
      } else {
        activeCount++;
        if (d.type === 'payable') {
          totalPayable += remaining;
        } else {
          totalReceivable += remaining;
        }
      }
    });

    const totalPayableEl = document.getElementById('debts-total-payable');
    const totalReceivableEl = document.getElementById('debts-total-receivable');
    const activeCountEl = document.getElementById('debts-active-count');
    const completedCountEl = document.getElementById('debts-completed-count');

    if (totalPayableEl) totalPayableEl.textContent = this.formatCurrency(totalPayable);
    if (totalReceivableEl) totalReceivableEl.textContent = this.formatCurrency(totalReceivable);
    if (activeCountEl) activeCountEl.textContent = activeCount;
    if (completedCountEl) completedCountEl.textContent = completedCount;

    if (!this.debts || this.debts.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-hand-holding-dollar"></i>
          <p>No tienes deudas ni compromisos registrados</p>
          <p class="text-muted">Registra lo que debes o lo que te deben para mantener tu control financiero intacto.</p>
          <button class="btn btn-primary add-debt-btn" style="margin-top: 14px;">
            <i class="fas fa-plus-circle"></i> Agregar Mi Primera Deuda
          </button>
        </div>
      `;
      return;
    }

    const sortedDebts = this.sortNewestFirst([...this.debts]);

    container.innerHTML = sortedDebts.map(debt => {
      const amount = parseFloat(debt.amount) || 0;
      const paid = parseFloat(debt.paidAmount) || 0;
      const remaining = Math.max(0, amount - paid);
      const rawPct = amount > 0 ? (paid / amount) * 100 : 0;
      const percentage = Math.min(100, Math.round(rawPct));
      const isCompleted = debt.status === 'completed' || remaining <= 0;

      const isPayable = debt.type === 'payable';
      const typeLabel = isPayable ? 'Por Pagar (Debo)' : 'Por Cobrar (Me deben)';
      const typeBadgeClass = isPayable ? 'payable' : 'receivable';
      const iconClass = isPayable ? 'fa-hand-holding-hand' : 'fa-hand-holding-dollar';
      const typeIconBg = isPayable ? 'debt-type-payable' : 'debt-type-receivable';

      let statusPill = '';
      if (isCompleted) {
        statusPill = `<span class="debt-status-pill completed"><i class="fas fa-circle-check"></i> Saldada</span>`;
      } else {
        const todayStr = new Date().toISOString().split('T')[0];
        if (debt.dueDate && debt.dueDate < todayStr) {
          statusPill = `<span class="debt-status-pill overdue"><i class="fas fa-exclamation-triangle"></i> Vencida</span>`;
        } else {
          statusPill = `<span class="debt-status-pill ${typeBadgeClass}"><i class="fas fa-clock"></i> Pendiente</span>`;
        }
      }

      const formattedDueDate = debt.dueDate 
        ? new Date(debt.dueDate + 'T00:00:00').toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })
        : 'Sin fecha límite';

      return `
        <div class="debt-card ${isCompleted ? 'completed' : ''}">
          <div class="debt-card-header">
            <div class="debt-icon-wrap ${typeIconBg}">
              <i class="fas ${iconClass}"></i>
            </div>
            <div class="debt-title-wrap">
              <div class="debt-person-name">${debt.personOrEntity}</div>
              <div class="debt-type-subtitle">${typeLabel} ${debt.description ? `• ${debt.description}` : ''}</div>
            </div>
            ${statusPill}
          </div>

          <div class="debt-card-body">
            <div class="debt-amounts-row">
              <div class="debt-amount-col">
                <span class="debt-label">Monto Total</span>
                <span class="debt-val total">${this.formatCurrency(amount)}</span>
              </div>
              <div class="debt-amount-col">
                <span class="debt-label">Abonado</span>
                <span class="debt-val paid">${this.formatCurrency(paid)}</span>
              </div>
              <div class="debt-amount-col">
                <span class="debt-label">Restante</span>
                <span class="debt-val remaining ${isCompleted ? 'text-success' : (isPayable ? 'text-danger' : 'text-primary')}">
                  ${this.formatCurrency(remaining)}
                </span>
              </div>
            </div>

            <div class="debt-progress-bar">
              <div class="debt-progress-fill ${typeBadgeClass}" style="width: ${percentage}%;"></div>
            </div>

            <div class="debt-meta-row">
              <span><i class="far fa-calendar-alt"></i> Vence: <strong>${formattedDueDate}</strong></span>
              <span class="debt-percent">${percentage}% Cubierto</span>
            </div>
          </div>

          <div class="debt-card-actions">
            ${!isCompleted ? `
              <button class="btn-debt-pay ${isPayable ? 'btn-payable' : 'btn-receivable'}" onclick="finTrackApp.openPayDebtModal('${debt.id}')">
                <i class="fas ${isPayable ? 'fa-money-bill-transfer' : 'fa-hand-holding-dollar'}"></i>
                <span>${isPayable ? 'Pagar Deuda' : 'Cobrar / Abonar'}</span>
              </button>
            ` : `
              <button class="btn-debt-pay btn-completed" disabled>
                <i class="fas fa-check-circle"></i>
                <span>Completada</span>
              </button>
            `}
            <button class="btn-debt-history" onclick="finTrackApp.showDebtHistory('${debt.id}')" title="Ver Historial de Movimientos">
              <i class="fas fa-clock-rotate-left"></i>
              <span>Historial</span>
            </button>
            <button class="action-btn edit-btn" title="Editar" onclick="finTrackApp.editDebt('${debt.id}')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="action-btn delete-btn" title="Eliminar" onclick="finTrackApp.confirmDelete('${debt.id}', 'debt')">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  addDebt() {
    if (!this.user) {
      Swal.fire({ title: 'Atención', text: 'Debes iniciar sesión primero', icon: 'warning' });
      return;
    }

    const person = document.getElementById('debt-name').value.trim();
    const type = document.getElementById('debt-type').value;
    const amount = parseFloat(document.getElementById('debt-total').value);
    const initialPaidInput = document.getElementById('debt-initial-paid');
    const initialPaid = initialPaidInput ? (parseFloat(initialPaidInput.value) || 0) : 0;
    const dueDate = document.getElementById('debt-due-date').value;
    const description = document.getElementById('debt-desc').value.trim();

    if (!person || !amount || amount <= 0) {
      Swal.fire({ title: 'Atención', text: 'Ingresa el nombre del compromiso y un monto válido', icon: 'warning' });
      return;
    }

    const status = initialPaid >= amount ? 'completed' : 'active';
    const newRef = db.ref(`debts/${this.user.uid}`).push();
    const debtData = {
      id: newRef.key,
      personOrEntity: person,
      type: type,
      amount: amount,
      paidAmount: initialPaid,
      dueDate: dueDate || '',
      description: description || '',
      status: status,
      createdAt: new Date().toISOString()
    };

    newRef.set(debtData).then(() => {
      this.closeModal('debt-modal');
      document.getElementById('debt-form').reset();
      Swal.fire({
        title: '¡Registro Exitoso!',
        text: type === 'payable' ? `Deuda con "${person}" agregada correctamente.` : `Compromiso por cobrar de "${person}" registrado.`,
        icon: 'success',
        timer: 1800,
        showConfirmButton: false
      });
    }).catch(err => {
      Swal.fire({ title: 'Error', text: err.message, icon: 'error' });
    });
  }

  editDebt(id) {
    const debt = (this.debts || []).find(d => d.id == id);
    if (!debt) return;

    this.currentEditType = 'debt';
    this.currentEditId = id;

    document.getElementById('debt-id').value = debt.id;
    document.getElementById('debt-name').value = debt.personOrEntity || '';
    document.getElementById('debt-type').value = debt.type || 'payable';
    document.getElementById('debt-total').value = debt.amount || '';
    const initPaidEl = document.getElementById('debt-initial-paid');
    if (initPaidEl) initPaidEl.value = debt.paidAmount || 0;
    document.getElementById('debt-due-date').value = debt.dueDate || '';
    document.getElementById('debt-desc').value = debt.description || '';

    document.getElementById('debt-modal-title').innerHTML = '<i class="fas fa-edit"></i> Editar Deuda / Compromiso';
    this.openModal('debt-modal');
  }

  updateDebt() {
    if (!this.user || !this.currentEditId) return;

    const id = document.getElementById('debt-id').value;
    const person = document.getElementById('debt-name').value.trim();
    const type = document.getElementById('debt-type').value;
    const amount = parseFloat(document.getElementById('debt-total').value);
    const initPaidEl = document.getElementById('debt-initial-paid');
    const paidAmount = initPaidEl ? (parseFloat(initPaidEl.value) || 0) : 0;
    const dueDate = document.getElementById('debt-due-date').value;
    const description = document.getElementById('debt-desc').value.trim();

    if (!person || !amount || amount <= 0) {
      Swal.fire({ title: 'Atención', text: 'Ingresa los campos requeridos correctamente', icon: 'warning' });
      return;
    }

    const status = paidAmount >= amount ? 'completed' : 'active';

    db.ref(`debts/${this.user.uid}/${id}`).update({
      personOrEntity: person,
      type,
      amount,
      paidAmount,
      dueDate: dueDate || '',
      description: description || '',
      status,
      updatedAt: new Date().toISOString()
    }).then(() => {
      this.closeModal('debt-modal');
      document.getElementById('debt-form').reset();
      Swal.fire({
        title: '¡Actualizado!',
        text: 'La deuda ha sido actualizada con éxito.',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
    }).catch(err => {
      Swal.fire({ title: 'Error', text: err.message, icon: 'error' });
    });
  }

  confirmDeleteDebt(id) {
    const debt = (this.debts || []).find(d => d.id == id);
    if (!debt) return;

    Swal.fire({
      title: `¿Eliminar "${debt.personOrEntity}"?`,
      text: 'Se borrará este registro de deuda y su historial de pagos.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#ef4444'
    }).then(res => {
      if (res.isConfirmed && this.user) {
        db.ref(`debts/${this.user.uid}/${id}`).remove();
        db.ref(`debts_history/${this.user.uid}/${id}`).remove();
        Swal.fire({ title: 'Eliminado', text: 'Registro de deuda eliminado', icon: 'success', timer: 1500, showConfirmButton: false });
      }
    });
  }

  openPayDebtModal(debtId) {
    const debt = (this.debts || []).find(d => d.id == debtId);
    if (!debt) return;

    const remaining = Math.max(0, (parseFloat(debt.amount) || 0) - (parseFloat(debt.paidAmount) || 0));

    document.getElementById('debt-pay-id').value = debtId;
    document.getElementById('debt-pay-amount').value = remaining > 0 ? remaining : '';
    document.getElementById('debt-pay-date').value = new Date().toISOString().split('T')[0];
    const payDescEl = document.getElementById('debt-pay-desc');
    if (payDescEl) payDescEl.value = '';

    const isPayable = debt.type === 'payable';
    const titleEl = document.getElementById('debt-pay-title');
    const labelAccountEl = document.getElementById('debt-pay-account-label');

    if (titleEl) {
      titleEl.innerHTML = isPayable
        ? `<i class="fas fa-hand-holding-dollar" style="color: #ef4444;"></i> Registrar Pago a: ${debt.personOrEntity}`
        : `<i class="fas fa-hand-holding-hand" style="color: #22c55e;"></i> Registrar Cobro de: ${debt.personOrEntity}`;
    }

    if (labelAccountEl) {
      labelAccountEl.textContent = isPayable ? 'Pagar desde el Fondo / Cuenta' : 'Ingresar al Fondo / Cuenta';
    }

    // Poblar selector de fondos
    const accountSelect = document.getElementById('debt-pay-account');
    if (accountSelect) {
      if (!this.accounts || this.accounts.length === 0) {
        accountSelect.innerHTML = '<option value="">No hay fondos registrados</option>';
      } else {
        accountSelect.innerHTML = this.accounts.map(acc => {
          const bal = this.getAccountBalance ? this.getAccountBalance(acc.id) : 0;
          return `<option value="${acc.id}">${acc.name} (${this.formatCurrency(bal)})</option>`;
        }).join('');
      }
    }

    this.openModal('debt-pay-modal');
  }

  executeDebtPayment() {
    if (!this.user) return;

    const debtId = document.getElementById('debt-pay-id').value;
    const debt = (this.debts || []).find(d => d.id == debtId);
    if (!debt) return;

    const payAmount = parseFloat(document.getElementById('debt-pay-amount').value);
    const accountId = document.getElementById('debt-pay-account').value;
    const payDate = document.getElementById('debt-pay-date').value;
    const payDescEl = document.getElementById('debt-pay-desc');
    const payNote = payDescEl ? payDescEl.value.trim() : '';

    if (!payAmount || payAmount <= 0) {
      Swal.fire({ title: 'Error', text: 'Ingresa un monto válido para el pago o cobro', icon: 'error' });
      return;
    }

    if (!accountId) {
      Swal.fire({ title: 'Error', text: 'Selecciona un fondo o cuenta activa para realizar la transacción', icon: 'error' });
      return;
    }

    const currentPaid = parseFloat(debt.paidAmount) || 0;
    const newPaidAmount = currentPaid + payAmount;
    const isCompleted = newPaidAmount >= parseFloat(debt.amount);
    const isPayable = debt.type === 'payable';

    const account = (this.accounts || []).find(a => a.id == accountId);
    const accountName = account ? account.name : 'Fondo seleccionado';

    // 1. Crear transacción global en transactions/$uid
    const txRef = db.ref(`transactions/${this.user.uid}`).push();
    const txData = {
      id: txRef.key,
      type: isPayable ? 'expense' : 'income',
      amount: payAmount,
      category: 'other',
      accountId: accountId,
      description: isPayable
        ? `Pago de deuda: ${debt.personOrEntity}${payNote ? ` (${payNote})` : ''}`
        : `Cobro de deuda: ${debt.personOrEntity}${payNote ? ` (${payNote})` : ''}`,
      date: payDate || new Date().toISOString().split('T')[0],
      timestamp: new Date().toISOString()
    };

    // 2. Registrar en historial de deudas debts_history/$uid/$debtId
    const historyRef = db.ref(`debts_history/${this.user.uid}/${debtId}`).push();
    const historyData = {
      id: historyRef.key,
      amount: payAmount,
      accountId: accountId,
      accountName: accountName,
      date: payDate || new Date().toISOString().split('T')[0],
      note: payNote || '',
      type: isPayable ? 'payment' : 'collection',
      timestamp: new Date().toISOString()
    };

    txRef.set(txData)
      .then(() => historyRef.set(historyData))
      .then(() => {
        return db.ref(`debts/${this.user.uid}/${debtId}`).update({
          paidAmount: newPaidAmount,
          status: isCompleted ? 'completed' : 'active',
          updatedAt: new Date().toISOString()
        });
      })
      .then(() => {
        this.closeModal('debt-pay-modal');
        document.getElementById('debt-pay-form').reset();
        Swal.fire({
          title: isCompleted ? '🎉 ¡Deuda Saldada!' : '¡Abono Registrado!',
          text: isPayable
            ? `Se han descontado ${this.formatCurrency(payAmount)} de "${accountName}".`
            : `Se han sumado ${this.formatCurrency(payAmount)} a "${accountName}".`,
          icon: 'success',
          timer: 2200,
          showConfirmButton: false
        });
      })
      .catch(err => {
        Swal.fire({ title: 'Error', text: err.message, icon: 'error' });
      });
  }

  showDebtHistory(debtId) {
    if (!this.user) return;
    const debt = (this.debts || []).find(d => d.id == debtId);
    if (!debt) return;

    const titleEl = document.getElementById('debt-history-title');
    if (titleEl) titleEl.textContent = `Historial: ${debt.personOrEntity}`;

    const listContainer = document.getElementById('debt-history-list');
    if (listContainer) {
      listContainer.innerHTML = '<p class="text-center" style="padding: 20px;">Cargando historial de movimientos...</p>';
    }

    this.openModal('debt-history-modal');

    db.ref(`debts_history/${this.user.uid}/${debtId}`).once('value', (snapshot) => {
      const data = snapshot.val();
      if (!data) {
        listContainer.innerHTML = `
          <div class="empty-state">
            <i class="fas fa-history"></i>
            <p>No hay abonos ni pagos registrados en este compromiso</p>
          </div>
        `;
        return;
      }

      const historyList = this.sortNewestFirst(Object.keys(data).map(k => ({ ...data[k], id: k })));

      listContainer.innerHTML = historyList.map(item => {
        const isPay = item.type === 'payment';
        const typeText = isPay ? 'Pago / Abono Realizado' : 'Cobro / Abono Recibido';
        const amountClass = isPay ? 'amount-expense' : 'amount-income';
        const iconBg = isPay ? 'bg-red' : 'bg-green';

        return `
          <div class="transaction-item">
            <div class="transaction-info">
              <div class="transaction-icon ${iconBg}">
                <i class="fas ${isPay ? 'fa-arrow-up' : 'fa-arrow-down'}"></i>
              </div>
              <div class="transaction-details">
                <span class="transaction-type">${typeText}</span>
                <span class="transaction-desc">Fondo: <strong>${item.accountName || 'Fondo'}</strong> ${item.note ? `• ${item.note}` : ''}</span>
              </div>
            </div>
              <div class="transaction-meta">
              <span class="transaction-amount ${amountClass}">${isPay ? '-' : '+'}${this.formatCurrency(item.amount)}</span>
              <div class="transaction-date">${new Date(item.date).toLocaleDateString('es-ES')}</div>
            </div>
          </div>
        `;
      }).join('');
    });
  }

  /* ==========================================
     MÉTODOS DE PRÉSTAMOS PERSONALES (Loans)
     ========================================== */
  escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  getLocalTodayStr() {
    const now = new Date();
    return this.formatYMD(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }

  parseYMD(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    return { year: parts[0], month: parts[1], day: parts[2] };
  }

  formatYMD(year, month, day) {
    const mm = String(month).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  }

  daysInMonth(year, month) {
    return new Date(year, month, 0).getDate();
  }

  addOneMonthYMD(dateStr, preferredBillingDay) {
    const parsed = this.parseYMD(dateStr);
    if (!parsed) return this.getLocalTodayStr();
    let nextMonth = parsed.month + 1;
    let nextYear = parsed.year;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    const targetDay = preferredBillingDay || parsed.day;
    const clampedDay = Math.min(targetDay, this.daysInMonth(nextYear, nextMonth));
    return this.formatYMD(nextYear, nextMonth, clampedDay);
  }

  computeDefaultNextBillingDate(startDateStr, billingDay, isLegacy, unpaidMonths) {
    const todayStr = this.getLocalTodayStr();
    const day = Math.max(1, Math.min(31, parseInt(billingDay, 10) || 1));

    if (isLegacy && unpaidMonths > 0) {
      const nowParsed = this.parseYMD(todayStr);
      const clampedCurrent = Math.min(day, this.daysInMonth(nowParsed.year, nowParsed.month));
      const candidateThisMonth = this.formatYMD(nowParsed.year, nowParsed.month, clampedCurrent);
      if (candidateThisMonth > todayStr) {
        return candidateThisMonth;
      }
      return this.addOneMonthYMD(candidateThisMonth, day);
    }

    const baseStr = startDateStr || todayStr;
    return this.addOneMonthYMD(baseStr, day);
  }

  formatLoanDate(dateStr) {
    if (!dateStr) return 'Sin fecha';
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  bindLoansEvents() {
    document.addEventListener('click', (e) => {
      const addLoanBtn = e.target.closest('.add-loan-btn');
      if (addLoanBtn) {
        this.openNewLoanModal();
      }
    });

    const loanForm = document.getElementById('loan-form');
    if (loanForm) {
      loanForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (this.currentEditId && this.currentEditType === 'loan') {
          this.updateLoan();
        } else {
          this.addLoan();
        }
      });
    }

    const loanPayForm = document.getElementById('loan-pay-form');
    if (loanPayForm) {
      loanPayForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.executeLoanPayment();
      });
    }

    const loanHistEditForm = document.getElementById('loan-history-edit-form');
    if (loanHistEditForm) {
      loanHistEditForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.saveEditedLoanHistoryItem();
      });
    }

    const modeEl = document.getElementById('loan-interest-mode');
    if (modeEl) {
      modeEl.addEventListener('change', () => {
        this.toggleLoanInterestInputs();
        this.updateLoanInterestPreview();
        this.updateLoanLegacyPreview();
      });
    }

    ['loan-principal', 'loan-interest-per-million', 'loan-interest-rate', 'loan-interest-fixed'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', () => {
          this.updateLoanInterestPreview();
          this.updateLoanLegacyPreview();
        });
      }
    });

    const startDateEl = document.getElementById('loan-start-date');
    if (startDateEl) {
      startDateEl.addEventListener('change', () => {
        const parsed = this.parseYMD(startDateEl.value);
        const billingDayEl = document.getElementById('loan-billing-day');
        if (parsed && billingDayEl) {
          billingDayEl.value = parsed.day;
        }
        this.syncLoanNextBillingDateInput();
      });
    }

    const billingDayEl = document.getElementById('loan-billing-day');
    if (billingDayEl) {
      billingDayEl.addEventListener('input', () => {
        this.syncLoanNextBillingDateInput();
      });
    }

    const isLegacyEl = document.getElementById('loan-is-legacy');
    if (isLegacyEl) {
      isLegacyEl.addEventListener('change', () => {
        this.toggleLoanLegacyFields();
        this.updateLoanLegacyPreview();
        if (!this.currentEditId) {
          this.syncLoanNextBillingDateInput();
        }
      });
    }

    const unpaidMonthsEl = document.getElementById('loan-unpaid-months');
    if (unpaidMonthsEl) {
      unpaidMonthsEl.addEventListener('input', () => {
        this.updateLoanLegacyPreview();
        if (!this.currentEditId) {
          this.syncLoanNextBillingDateInput();
        }
      });
    }

    const payTypeEl = document.getElementById('loan-pay-type');
    if (payTypeEl) {
      payTypeEl.addEventListener('change', () => {
        this.updateLoanPayTypeUI();
      });
    }

    const filterPills = document.getElementById('loans-filter-pills');
    if (filterPills) {
      filterPills.addEventListener('click', (e) => {
        const pill = e.target.closest('.loan-filter-pill');
        if (!pill) return;
        filterPills.querySelectorAll('.loan-filter-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this.loanFilter = pill.getAttribute('data-filter') || 'all';
        this.updateLoansSection();
      });
    }

    const searchInput = document.getElementById('loan-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        this.updateLoansSection();
      });
    }
  }

  toggleLoanInterestInputs() {
    const mode = document.getElementById('loan-interest-mode')?.value || 'per_million';
    const perMillionGroup = document.getElementById('loan-per-million-group');
    const rateGroup = document.getElementById('loan-rate-group');
    const fixedGroup = document.getElementById('loan-fixed-group');
    const recalcGroup = document.getElementById('loan-recalc-group');
    if (perMillionGroup) perMillionGroup.style.display = mode === 'per_million' ? 'block' : 'none';
    if (rateGroup) rateGroup.style.display = mode === 'percentage' ? 'block' : 'none';
    if (fixedGroup) fixedGroup.style.display = mode === 'fixed' ? 'block' : 'none';
    if (recalcGroup) recalcGroup.style.display = mode === 'fixed' ? 'none' : 'block';
  }

  toggleLoanLegacyFields() {
    const isLegacy = document.getElementById('loan-is-legacy')?.checked;
    const legacyFields = document.getElementById('loan-legacy-fields');
    const originGroup = document.getElementById('loan-account-origin-group');
    const originSelect = document.getElementById('loan-account-origin');

    if (legacyFields) legacyFields.style.display = isLegacy ? 'block' : 'none';
    if (originGroup && !this.currentEditId) {
      originGroup.style.display = isLegacy ? 'none' : 'block';
      if (isLegacy && originSelect) originSelect.value = '';
    }
  }

  computeLoanMonthlyInterest(principal, mode, rate, fixedVal, perMillionVal) {
    const p = Math.max(0, parseFloat(principal) || 0);
    if (mode === 'per_million') {
      const perM = Math.max(0, parseFloat(perMillionVal) || 0);
      return Math.round(((p / 1000000) * perM) * 100) / 100;
    }
    if (mode === 'fixed') {
      return Math.max(0, parseFloat(fixedVal) || 0);
    }
    const r = Math.max(0, parseFloat(rate) || 0);
    return Math.round(((p * r) / 100) * 100) / 100;
  }

  getFormMonthlyInterest() {
    const principal = document.getElementById('loan-principal')?.value;
    const mode = document.getElementById('loan-interest-mode')?.value || 'per_million';
    const rate = document.getElementById('loan-interest-rate')?.value;
    const fixedVal = document.getElementById('loan-interest-fixed')?.value;
    const perMillionVal = document.getElementById('loan-interest-per-million')?.value;
    return this.computeLoanMonthlyInterest(principal, mode, rate, fixedVal, perMillionVal);
  }

  updateLoanInterestPreview() {
    const previewEl = document.getElementById('loan-interest-preview-text');
    if (!previewEl) return;

    const principal = parseFloat(document.getElementById('loan-principal')?.value) || 0;
    const mode = document.getElementById('loan-interest-mode')?.value || 'per_million';
    const rate = parseFloat(document.getElementById('loan-interest-rate')?.value) || 0;
    const perMillionVal = parseFloat(document.getElementById('loan-interest-per-million')?.value) || 0;
    const monthly = this.getFormMonthlyInterest();

    if (mode === 'per_million') {
      const millions = Math.round((principal / 1000000) * 100) / 100;
      previewEl.textContent = `Interés mensual: ${this.formatCurrency(monthly)} / mes (${millions} millón(es) × ${this.formatCurrency(perMillionVal)} por millón)`;
    } else if (mode === 'percentage') {
      previewEl.textContent = `Interés mensual: ${this.formatCurrency(monthly)} / mes (${rate}% sobre ${this.formatCurrency(principal)})`;
    } else {
      const equivPct = principal > 0 ? ((monthly / principal) * 100).toFixed(2) : '0';
      previewEl.textContent = `Interés mensual fijo: ${this.formatCurrency(monthly)} / mes (${equivPct}% aprox. del capital)`;
    }
  }

  updateLoanLegacyPreview() {
    const previewEl = document.getElementById('loan-legacy-preview-text');
    if (!previewEl) return;
    const unpaidMonths = Math.max(0, parseFloat(document.getElementById('loan-unpaid-months')?.value) || 0);
    const monthly = this.getFormMonthlyInterest();
    const totalPending = Math.round(unpaidMonths * monthly * 100) / 100;
    previewEl.textContent = `${unpaidMonths} mes(es) × ${this.formatCurrency(monthly)} = ${this.formatCurrency(totalPending)} de intereses iniciales pendientes.`;
  }

  syncLoanNextBillingDateInput() {
    const startDate = document.getElementById('loan-start-date')?.value || this.getLocalTodayStr();
    const billingDay = document.getElementById('loan-billing-day')?.value || 1;
    const isLegacy = !!document.getElementById('loan-is-legacy')?.checked;
    const unpaidMonths = parseFloat(document.getElementById('loan-unpaid-months')?.value) || 0;
    const nextBillingEl = document.getElementById('loan-next-billing-date');
    if (nextBillingEl) {
      nextBillingEl.value = this.computeDefaultNextBillingDate(startDate, billingDay, isLegacy, unpaidMonths);
    }
  }

  populateLoanAccountSelect(selectId, emptyLabel) {
    const selectEl = document.getElementById(selectId);
    if (!selectEl) return;
    let html = `<option value="">${emptyLabel}</option>`;
    (this.accounts || []).forEach(acc => {
      const bal = this.getAccountBalance ? this.getAccountBalance(acc.id) : 0;
      html += `<option value="${acc.id}">${this.escapeHtml(acc.name)} (${this.formatCurrency(bal)})</option>`;
    });
    selectEl.innerHTML = html;
  }

  openNewLoanModal() {
    this.currentEditType = null;
    this.currentEditId = null;
    const form = document.getElementById('loan-form');
    if (form) form.reset();

    const todayStr = this.getLocalTodayStr();
    const todayParsed = this.parseYMD(todayStr);

    document.getElementById('loan-modal-title').innerHTML = '<i class="fas fa-file-invoice-dollar"></i> Nuevo Préstamo Personal';
    document.getElementById('loan-id').value = '';
    document.getElementById('loan-interest-mode').value = 'per_million';
    document.getElementById('loan-interest-per-million').value = '';
    const recalcEl = document.getElementById('loan-recalc-on-remaining');
    if (recalcEl) recalcEl.checked = false;
    document.getElementById('loan-start-date').value = todayStr;
    document.getElementById('loan-billing-day').value = todayParsed ? todayParsed.day : 1;
    document.getElementById('loan-is-legacy').checked = false;
    document.getElementById('loan-unpaid-months').value = 0;
    document.getElementById('loan-unpaid-months').dataset.origUnpaidMonths = '';
    document.getElementById('loan-principal-paid').value = 0;
    document.getElementById('loan-interest-paid').value = 0;
    document.getElementById('loan-interest-paid').dataset.origInterestPaid = '';

    const originGroup = document.getElementById('loan-account-origin-group');
    if (originGroup) originGroup.style.display = 'block';
    this.populateLoanAccountSelect('loan-account-origin', 'No descontar de ningún fondo (solo registro)');

    this.toggleLoanInterestInputs();
    this.toggleLoanLegacyFields();
    this.syncLoanNextBillingDateInput();
    this.updateLoanInterestPreview();
    this.updateLoanLegacyPreview();

    this.openModal('loan-modal');
  }

  computeLoanMetrics(loan) {
    const principal = Math.max(0, parseFloat(loan.principalAmount) || 0);
    const principalPaid = Math.max(0, parseFloat(loan.principalPaid) || 0);
    const principalRemaining = Math.max(0, Math.round((principal - principalPaid) * 100) / 100);

    const baseMonthlyInterest = Math.max(0, parseFloat(loan.monthlyInterestAmount) || 0);
    let monthlyInterest = baseMonthlyInterest;
    if (loan.recalcOnRemaining && principalRemaining > 0 && loan.interestMode !== 'fixed') {
      monthlyInterest = this.computeLoanMonthlyInterest(
        principalRemaining,
        loan.interestMode,
        loan.interestRate,
        baseMonthlyInterest,
        loan.perMillionRate
      );
    }

    const accruedInterest = Math.max(0, parseFloat(loan.accruedInterest) || 0);
    const interestPaid = Math.max(0, parseFloat(loan.interestPaid) || 0);
    const interestRemaining = Math.max(0, Math.round((accruedInterest - interestPaid) * 100) / 100);

    const totalRemaining = Math.round((principalRemaining + interestRemaining) * 100) / 100;
    const accruedMonths = parseInt(loan.accruedMonths, 10) || 0;
    const unpaidMonthsApprox = monthlyInterest > 0
      ? Math.round((interestRemaining / monthlyInterest) * 10) / 10
      : 0;
    const isCompleted = loan.status === 'completed' || (principalRemaining <= 0 && interestRemaining <= 0);

    return {
      principal,
      principalPaid,
      principalRemaining,
      monthlyInterest,
      accruedInterest,
      interestPaid,
      interestRemaining,
      totalRemaining,
      accruedMonths,
      unpaidMonthsApprox,
      isCompleted
    };
  }

  processLoanInterestAccruals() {
    if (!this.user || !this.loans || this.loans.length === 0 || this._isProcessingLoanAccruals) return;

    const todayStr = this.getLocalTodayStr();
    const uid = this.user.uid;
    const updates = [];

    this.loans.forEach(loan => {
      const m = this.computeLoanMetrics(loan);
      if (m.isCompleted || m.principalRemaining <= 0 || m.monthlyInterest <= 0 || !loan.nextBillingDate) {
        return;
      }

      if (loan.nextBillingDate <= todayStr) {
        let nextDate = loan.nextBillingDate;
        let accruedMonths = m.accruedMonths;
        let accruedInterest = m.accruedInterest;
        const billingDay = parseInt(loan.billingDay, 10) || (this.parseYMD(loan.startDate)?.day || 1);
        const historyEntries = [];
        let safety = 0;

        while (nextDate && nextDate <= todayStr && safety < 120) {
          safety++;
          accruedMonths += 1;
          accruedInterest = Math.round((accruedInterest + m.monthlyInterest) * 100) / 100;
          historyEntries.push({
            amount: m.monthlyInterest,
            date: nextDate,
            type: 'interest_accrued',
            note: `Interés mensual acumulado automático (Mes #${accruedMonths})`,
            timestamp: new Date().toISOString()
          });
          nextDate = this.addOneMonthYMD(nextDate, billingDay);
        }

        if (safety > 0) {
          updates.push({
            loanId: loan.id,
            patch: {
              accruedMonths,
              accruedInterest,
              nextBillingDate: nextDate,
              status: 'active',
              updatedAt: new Date().toISOString()
            },
            historyEntries
          });
        }
      }
    });

    if (updates.length === 0) return;

    this._isProcessingLoanAccruals = true;
    const promises = updates.map(u => {
      const histPromises = u.historyEntries.map(entry => {
        const ref = db.ref(`loans_history/${uid}/${u.loanId}`).push();
        return ref.set({ ...entry, id: ref.key });
      });
      return Promise.all([
        db.ref(`loans/${uid}/${u.loanId}`).update(u.patch),
        ...histPromises
      ]);
    });

    Promise.all(promises)
      .catch(err => console.error('Error acumulando intereses de préstamos:', err))
      .finally(() => {
        this._isProcessingLoanAccruals = false;
      });
  }

  updateLoansSection() {
    const container = document.getElementById('loans-list');
    if (!container) return;

    let totalPrincipalPending = 0;
    let totalInterestPending = 0;
    let totalInterestPaid = 0;
    let activeCount = 0;
    let completedCount = 0;

    (this.loans || []).forEach(loan => {
      const m = this.computeLoanMetrics(loan);
      totalInterestPaid += m.interestPaid;
      if (m.isCompleted) {
        completedCount++;
      } else {
        activeCount++;
        totalPrincipalPending += m.principalRemaining;
        totalInterestPending += m.interestRemaining;
      }
    });

    const totalPrincipalEl = document.getElementById('loans-total-principal');
    const totalInterestPendingEl = document.getElementById('loans-total-interest-pending');
    const totalInterestPaidEl = document.getElementById('loans-total-interest-paid');
    const activeCountEl = document.getElementById('loans-active-count');
    const completedSubEl = document.getElementById('loans-completed-subtext');

    if (totalPrincipalEl) totalPrincipalEl.textContent = this.formatCurrency(totalPrincipalPending);
    if (totalInterestPendingEl) totalInterestPendingEl.textContent = this.formatCurrency(totalInterestPending);
    if (totalInterestPaidEl) totalInterestPaidEl.textContent = this.formatCurrency(totalInterestPaid);
    if (activeCountEl) activeCountEl.textContent = activeCount;
    if (completedSubEl) completedSubEl.innerHTML = `<i class="fas fa-circle-check"></i> ${completedCount} saldado(s)`;

    if (!this.loans || this.loans.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-file-invoice-dollar"></i>
          <p>No tienes préstamos personales registrados</p>
          <p class="text-muted">Registra un préstamo nuevo o uno previo sin digitalizar con sus meses de intereses pendientes.</p>
          <button class="btn btn-primary add-loan-btn" style="margin-top: 14px;">
            <i class="fas fa-plus-circle"></i> Registrar Primer Préstamo
          </button>
        </div>
      `;
      return;
    }

    const searchQuery = (document.getElementById('loan-search-input')?.value || '').trim().toLowerCase();
    const filter = this.loanFilter || 'all';

    let filtered = this.sortNewestFirst([...this.loans]).filter(loan => {
      const m = this.computeLoanMetrics(loan);
      if (searchQuery && !(loan.borrowerName || '').toLowerCase().includes(searchQuery)) {
        return false;
      }
      if (filter === 'active') return !m.isCompleted;
      if (filter === 'overdue') return !m.isCompleted && m.interestRemaining > 0;
      if (filter === 'completed') return m.isCompleted;
      return true;
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-filter"></i>
          <p>No hay préstamos que coincidan con el filtro seleccionado</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(loan => {
      const m = this.computeLoanMetrics(loan);
      const principalPct = m.principal > 0 ? Math.min(100, Math.round((m.principalPaid / m.principal) * 100)) : 0;
      const hasOverdueInterest = !m.isCompleted && m.interestRemaining > 0;

      let rateDesc = '';
      if (loan.interestMode === 'per_million') {
        rateDesc = `${this.formatCurrency(loan.perMillionRate || 0)}/millón → ${this.formatCurrency(m.monthlyInterest)}/mes`;
      } else if (loan.interestMode === 'fixed') {
        rateDesc = `${this.formatCurrency(m.monthlyInterest)}/mes (Fijo)`;
      } else {
        rateDesc = `${loan.interestRate || 0}%/mes (${this.formatCurrency(m.monthlyInterest)})`;
      }

      let statusPill = '';
      if (m.isCompleted) {
        statusPill = `<span class="loan-status-pill completed"><i class="fas fa-circle-check"></i> Saldado</span>`;
      } else if (hasOverdueInterest) {
        const mesesTxt = m.unpaidMonthsApprox === 1 ? '1 mes pendiente' : `${m.unpaidMonthsApprox} meses pend.`;
        statusPill = `<span class="loan-status-pill overdue"><i class="fas fa-exclamation-circle"></i> ${mesesTxt}</span>`;
      } else {
        statusPill = `<span class="loan-status-pill active"><i class="fas fa-check"></i> Al día</span>`;
      }

      return `
        <div class="loan-card ${m.isCompleted ? 'completed' : (hasOverdueInterest ? 'has-overdue' : '')}">
          <div class="loan-card-header">
            <div class="loan-icon-wrap">
              <i class="fas ${m.isCompleted ? 'fa-circle-check' : 'fa-user-tie'}"></i>
            </div>
            <div class="loan-title-wrap">
              <div class="loan-borrower-name">${this.escapeHtml(loan.borrowerName)}</div>
              <div class="loan-rate-subtitle">Interés: ${rateDesc}</div>
            </div>
            ${statusPill}
          </div>

          <div class="loan-blocks-wrap">
            <!-- Bloque 1: Capital del Préstamo (Aparte) -->
            <div class="loan-sub-block">
              <div class="loan-sub-block-title">
                <span><i class="fas fa-coins"></i> Capital del Préstamo</span>
                <span class="loan-sub-badge">${principalPct}% pagado</span>
              </div>
              <div class="loan-amounts-row">
                <div class="loan-amount-col">
                  <span class="loan-label">Prestado</span>
                  <span class="loan-val">${this.formatCurrency(m.principal)}</span>
                </div>
                <div class="loan-amount-col">
                  <span class="loan-label">Abonado</span>
                  <span class="loan-val paid">${this.formatCurrency(m.principalPaid)}</span>
                </div>
                <div class="loan-amount-col">
                  <span class="loan-label">Pendiente</span>
                  <span class="loan-val pending-principal">${this.formatCurrency(m.principalRemaining)}</span>
                </div>
              </div>
              <div class="loan-progress-bar">
                <div class="loan-progress-fill" style="width: ${principalPct}%;"></div>
              </div>
            </div>

            <!-- Bloque 2: Intereses Mensuales Acumulables -->
            <div class="loan-sub-block interest-block">
              <div class="loan-sub-block-title">
                <span><i class="fas fa-percent"></i> Intereses (${m.accruedMonths} mes${m.accruedMonths === 1 ? '' : 'es'} acum.)</span>
                <span class="loan-sub-badge ${m.interestRemaining > 0 ? 'mora' : 'ok'}">
                  ${m.interestRemaining > 0 ? 'Por cobrar' : 'Al día'}
                </span>
              </div>
              <div class="loan-amounts-row">
                <div class="loan-amount-col">
                  <span class="loan-label">Acumulados</span>
                  <span class="loan-val">${this.formatCurrency(m.accruedInterest)}</span>
                </div>
                <div class="loan-amount-col">
                  <span class="loan-label">Pagados</span>
                  <span class="loan-val paid">${this.formatCurrency(m.interestPaid)}</span>
                </div>
                <div class="loan-amount-col">
                  <span class="loan-label">Pendientes</span>
                  <span class="loan-val pending-interest">${this.formatCurrency(m.interestRemaining)}</span>
                </div>
              </div>
            </div>

            <!-- Total General por Cobrar -->
            <div class="loan-total-highlight">
              <span class="loan-total-highlight-label">Total General por Cobrar (Capital + Interés)</span>
              <span class="loan-total-highlight-val">${this.formatCurrency(m.totalRemaining)}</span>
            </div>
          </div>

          ${loan.notes ? `<div class="loan-notes-line"><i class="fas fa-note-sticky"></i> ${this.escapeHtml(loan.notes)}</div>` : ''}

          <div class="loan-meta-row">
            <span><i class="far fa-calendar"></i> Inicio: <strong>${this.formatLoanDate(loan.startDate)}</strong></span>
            <span><i class="far fa-clock"></i> ${m.isCompleted ? 'Préstamo finalizado' : `Próx. cobro: <strong>${this.formatLoanDate(loan.nextBillingDate)}</strong>`}</span>
          </div>

          <div class="loan-card-actions">
            ${!m.isCompleted ? `
              <button class="btn-loan-pay" onclick="finTrackApp.openPayLoanModal('${loan.id}')">
                <i class="fas fa-hand-holding-dollar"></i>
                <span>Registrar Pago</span>
              </button>
              ${m.principalRemaining > 0 ? `
                <button class="btn-loan-accrue" onclick="finTrackApp.accrueOneMonthManual('${loan.id}')" title="Sumar manualmente 1 mes de interés">
                  <i class="fas fa-calendar-plus"></i> +1 Mes
                </button>
              ` : ''}
            ` : `
              <button class="btn-loan-pay btn-completed" disabled>
                <i class="fas fa-check-circle"></i>
                <span>Saldado</span>
              </button>
            `}
            <button class="btn-loan-history" onclick="finTrackApp.showLoanHistory('${loan.id}')" title="Ver Historial">
              <i class="fas fa-clock-rotate-left"></i>
            </button>
            <button class="action-btn edit-btn" title="Editar Préstamo" onclick="finTrackApp.editLoan('${loan.id}')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="action-btn delete-btn" title="Eliminar Préstamo" onclick="finTrackApp.confirmDelete('${loan.id}', 'loan')">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  addLoan() {
    if (!this.user) {
      Swal.fire({ title: 'Atención', text: 'Debes iniciar sesión primero', icon: 'warning' });
      return;
    }

    const borrowerName = document.getElementById('loan-borrower').value.trim();
    const principalAmount = parseFloat(document.getElementById('loan-principal').value);
    const interestMode = document.getElementById('loan-interest-mode').value;
    const perMillionRate = interestMode === 'per_million' ? (parseFloat(document.getElementById('loan-interest-per-million').value) || 0) : 0;
    const interestRate = interestMode === 'percentage' ? (parseFloat(document.getElementById('loan-interest-rate').value) || 0) : 0;
    const fixedVal = interestMode === 'fixed' ? (parseFloat(document.getElementById('loan-interest-fixed').value) || 0) : 0;
    const recalcOnRemaining = interestMode !== 'fixed' && !!document.getElementById('loan-recalc-on-remaining')?.checked;
    const monthlyInterestAmount = this.computeLoanMonthlyInterest(principalAmount, interestMode, interestRate, fixedVal, perMillionRate);

    const startDate = document.getElementById('loan-start-date').value || this.getLocalTodayStr();
    const billingDay = Math.max(1, Math.min(31, parseInt(document.getElementById('loan-billing-day').value, 10) || 1));
    const isLegacy = !!document.getElementById('loan-is-legacy').checked;
    const unpaidMonths = isLegacy ? Math.max(0, parseFloat(document.getElementById('loan-unpaid-months').value) || 0) : 0;
    const principalPaid = isLegacy ? Math.max(0, parseFloat(document.getElementById('loan-principal-paid').value) || 0) : 0;
    const interestPaid = isLegacy ? Math.max(0, parseFloat(document.getElementById('loan-interest-paid').value) || 0) : 0;
    const nextBillingDate = document.getElementById('loan-next-billing-date').value ||
      this.computeDefaultNextBillingDate(startDate, billingDay, isLegacy, unpaidMonths);
    const accountOriginId = !isLegacy ? (document.getElementById('loan-account-origin')?.value || '') : '';
    const notes = document.getElementById('loan-notes').value.trim();

    if (!borrowerName || !principalAmount || principalAmount <= 0) {
      Swal.fire({ title: 'Atención', text: 'Ingresa el nombre del deudor y un monto de préstamo válido.', icon: 'warning' });
      return;
    }

    if (monthlyInterestAmount <= 0) {
      Swal.fire({ title: 'Atención', text: 'Ingresa un porcentaje o valor de interés mensual mayor a 0.', icon: 'warning' });
      return;
    }

    const accruedInterest = Math.round((interestPaid + (unpaidMonths * monthlyInterestAmount)) * 100) / 100;
    const paidMonthsApprox = monthlyInterestAmount > 0 ? Math.round(interestPaid / monthlyInterestAmount) : 0;
    const accruedMonths = Math.round(unpaidMonths + paidMonthsApprox);
    const principalRemaining = Math.max(0, principalAmount - principalPaid);
    const interestRemaining = Math.max(0, accruedInterest - interestPaid);
    const status = (principalRemaining <= 0 && interestRemaining <= 0) ? 'completed' : 'active';

    const newRef = db.ref(`loans/${this.user.uid}`).push();
    const loanData = {
      id: newRef.key,
      borrowerName,
      principalAmount,
      principalPaid,
      interestMode,
      perMillionRate,
      interestRate,
      recalcOnRemaining,
      monthlyInterestAmount,
      startDate,
      billingDay,
      nextBillingDate,
      accruedMonths,
      accruedInterest,
      interestPaid,
      isLegacy,
      notes,
      status,
      createdAt: new Date().toISOString()
    };

    const tasks = [newRef.set(loanData)];

    const histRef = db.ref(`loans_history/${this.user.uid}/${newRef.key}`).push();
    tasks.push(histRef.set({
      id: histRef.key,
      amount: principalAmount,
      date: startDate,
      type: isLegacy ? 'legacy_import' : 'loan_created',
      note: isLegacy
        ? `Préstamo previo digitalizado con ${unpaidMonths} mes(es) de interés pendiente (${this.formatCurrency(unpaidMonths * monthlyInterestAmount)})`
        : `Préstamo personal entregado a ${borrowerName}`,
      timestamp: new Date().toISOString()
    }));

    if (accountOriginId) {
      const txRef = db.ref(`transactions/${this.user.uid}`).push();
      tasks.push(txRef.set({
        id: txRef.key,
        type: 'expense',
        amount: principalAmount,
        category: 'other',
        accountId: accountOriginId,
        description: `Préstamo personal entregado a: ${borrowerName}`,
        date: startDate,
        timestamp: new Date().toISOString()
      }));
    }

    Promise.all(tasks).then(() => {
      this.closeModal('loan-modal');
      Swal.fire({
        title: '¡Préstamo Registrado!',
        text: `Préstamo a ${borrowerName} por ${this.formatCurrency(principalAmount)} guardado correctamente.`,
        icon: 'success',
        timer: 2000,
        showConfirmButton: false
      });
    }).catch(err => {
      Swal.fire({ title: 'Error', text: err.message, icon: 'error' });
    });
  }

  editLoan(id) {
    const loan = (this.loans || []).find(l => l.id == id);
    if (!loan) return;

    const m = this.computeLoanMetrics(loan);
    this.currentEditType = 'loan';
    this.currentEditId = id;

    document.getElementById('loan-modal-title').innerHTML = '<i class="fas fa-edit"></i> Editar Préstamo Personal';
    document.getElementById('loan-id').value = loan.id;
    document.getElementById('loan-borrower').value = loan.borrowerName || '';
    document.getElementById('loan-principal').value = loan.principalAmount || '';
    document.getElementById('loan-interest-mode').value = loan.interestMode || 'percentage';
    document.getElementById('loan-interest-per-million').value = loan.perMillionRate || '';
    document.getElementById('loan-interest-rate').value = loan.interestRate || '';
    document.getElementById('loan-interest-fixed').value = loan.interestMode === 'fixed' ? (loan.monthlyInterestAmount || '') : '';
    const recalcEl = document.getElementById('loan-recalc-on-remaining');
    if (recalcEl) recalcEl.checked = !!loan.recalcOnRemaining;
    document.getElementById('loan-start-date').value = loan.startDate || this.getLocalTodayStr();
    document.getElementById('loan-billing-day').value = loan.billingDay || 1;
    document.getElementById('loan-next-billing-date').value = loan.nextBillingDate || '';
    document.getElementById('loan-notes').value = loan.notes || '';

    const hasPriorOrAccrued = m.accruedMonths > 0 || m.principalPaid > 0 || m.interestPaid > 0 || !!loan.isLegacy;
    document.getElementById('loan-is-legacy').checked = hasPriorOrAccrued;

    const unpaidExact = m.monthlyInterest > 0
      ? Math.round((m.interestRemaining / m.monthlyInterest) * 100) / 100
      : 0;
    const unpaidInput = document.getElementById('loan-unpaid-months');
    unpaidInput.value = unpaidExact;
    unpaidInput.dataset.origUnpaidMonths = String(unpaidExact);

    document.getElementById('loan-principal-paid').value = m.principalPaid;
    const intPaidInput = document.getElementById('loan-interest-paid');
    intPaidInput.value = m.interestPaid;
    intPaidInput.dataset.origInterestPaid = String(m.interestPaid);

    const originGroup = document.getElementById('loan-account-origin-group');
    if (originGroup) originGroup.style.display = 'none';

    this.toggleLoanInterestInputs();
    this.toggleLoanLegacyFields();
    this.updateLoanInterestPreview();
    this.updateLoanLegacyPreview();

    this.openModal('loan-modal');
  }

  updateLoan() {
    if (!this.user || !this.currentEditId) return;

    const id = document.getElementById('loan-id').value;
    const existing = (this.loans || []).find(l => l.id == id);
    if (!existing) return;

    const borrowerName = document.getElementById('loan-borrower').value.trim();
    const principalAmount = parseFloat(document.getElementById('loan-principal').value);
    const interestMode = document.getElementById('loan-interest-mode').value;
    const perMillionRate = interestMode === 'per_million' ? (parseFloat(document.getElementById('loan-interest-per-million').value) || 0) : 0;
    const interestRate = interestMode === 'percentage' ? (parseFloat(document.getElementById('loan-interest-rate').value) || 0) : 0;
    const fixedVal = interestMode === 'fixed' ? (parseFloat(document.getElementById('loan-interest-fixed').value) || 0) : 0;
    const recalcOnRemaining = interestMode !== 'fixed' && !!document.getElementById('loan-recalc-on-remaining')?.checked;
    const monthlyInterestAmount = this.computeLoanMonthlyInterest(principalAmount, interestMode, interestRate, fixedVal, perMillionRate);

    const startDate = document.getElementById('loan-start-date').value || existing.startDate;
    const billingDay = Math.max(1, Math.min(31, parseInt(document.getElementById('loan-billing-day').value, 10) || 1));
    const nextBillingDate = document.getElementById('loan-next-billing-date').value || existing.nextBillingDate;
    const notes = document.getElementById('loan-notes').value.trim();

    if (!borrowerName || !principalAmount || principalAmount <= 0 || monthlyInterestAmount <= 0) {
      Swal.fire({ title: 'Atención', text: 'Verifica el nombre, el capital y el interés mensual.', icon: 'warning' });
      return;
    }

    const isLegacy = !!document.getElementById('loan-is-legacy').checked;
    const unpaidInput = document.getElementById('loan-unpaid-months');
    const intPaidInput = document.getElementById('loan-interest-paid');
    const principalPaid = Math.max(0, parseFloat(document.getElementById('loan-principal-paid').value) || 0);
    const interestPaid = Math.max(0, parseFloat(intPaidInput.value) || 0);
    const unpaidMonths = isLegacy ? Math.max(0, parseFloat(unpaidInput.value) || 0) : 0;

    let accruedInterest = parseFloat(existing.accruedInterest) || 0;
    let accruedMonths = parseInt(existing.accruedMonths, 10) || 0;

    const unpaidChanged = String(unpaidInput.value) !== (unpaidInput.dataset.origUnpaidMonths || '');
    const intPaidChanged = String(intPaidInput.value) !== (intPaidInput.dataset.origInterestPaid || '');
    const monthlyChanged = monthlyInterestAmount !== (parseFloat(existing.monthlyInterestAmount) || 0);

    if (unpaidChanged || intPaidChanged || monthlyChanged || !isLegacy) {
      accruedInterest = Math.round((interestPaid + (unpaidMonths * monthlyInterestAmount)) * 100) / 100;
      const paidMonthsApprox = monthlyInterestAmount > 0 ? Math.round(interestPaid / monthlyInterestAmount) : 0;
      accruedMonths = Math.round(unpaidMonths + paidMonthsApprox);
    }

    const principalRemaining = Math.max(0, principalAmount - principalPaid);
    const interestRemaining = Math.max(0, accruedInterest - interestPaid);
    const status = (principalRemaining <= 0 && interestRemaining <= 0) ? 'completed' : 'active';

    db.ref(`loans/${this.user.uid}/${id}`).update({
      borrowerName,
      principalAmount,
      principalPaid,
      interestMode,
      perMillionRate,
      interestRate,
      recalcOnRemaining,
      monthlyInterestAmount,
      startDate,
      billingDay,
      nextBillingDate,
      accruedMonths,
      accruedInterest,
      interestPaid,
      isLegacy,
      notes,
      status,
      updatedAt: new Date().toISOString()
    }).then(() => {
      this.closeModal('loan-modal');
      Swal.fire({
        title: '¡Préstamo Actualizado!',
        text: 'Los cambios se han guardado correctamente.',
        icon: 'success',
        timer: 1600,
        showConfirmButton: false
      });
    }).catch(err => {
      Swal.fire({ title: 'Error', text: err.message, icon: 'error' });
    });
  }

  confirmDeleteLoan(id) {
    const loan = (this.loans || []).find(l => l.id == id);
    if (!loan) return;

    Swal.fire({
      title: `¿Eliminar préstamo de "${loan.borrowerName}"?`,
      text: 'Se eliminará este préstamo y todo su historial de pagos e intereses.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#ef4444'
    }).then(res => {
      if (res.isConfirmed && this.user) {
        db.ref(`loans/${this.user.uid}/${id}`).remove();
        db.ref(`loans_history/${this.user.uid}/${id}`).remove();
        Swal.fire({ title: 'Eliminado', text: 'Préstamo eliminado correctamente', icon: 'success', timer: 1500, showConfirmButton: false });
      }
    });
  }

  accrueOneMonthManual(loanId) {
    if (!this.user) return;
    const loan = (this.loans || []).find(l => l.id == loanId);
    if (!loan) return;

    const m = this.computeLoanMetrics(loan);
    Swal.fire({
      title: '¿Acumular 1 mes de interés?',
      text: `Se sumarán ${this.formatCurrency(m.monthlyInterest)} a los intereses por cobrar de ${loan.borrowerName}.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, sumar 1 mes',
      cancelButtonText: 'Cancelar'
    }).then(res => {
      if (!res.isConfirmed) return;

      const newMonths = m.accruedMonths + 1;
      const newAccrued = Math.round((m.accruedInterest + m.monthlyInterest) * 100) / 100;
      const billingDay = parseInt(loan.billingDay, 10) || 1;
      const nextDate = loan.nextBillingDate
        ? this.addOneMonthYMD(loan.nextBillingDate, billingDay)
        : this.addOneMonthYMD(this.getLocalTodayStr(), billingDay);

      const histRef = db.ref(`loans_history/${this.user.uid}/${loanId}`).push();
      Promise.all([
        db.ref(`loans/${this.user.uid}/${loanId}`).update({
          accruedMonths: newMonths,
          accruedInterest: newAccrued,
          nextBillingDate: nextDate,
          status: 'active',
          updatedAt: new Date().toISOString()
        }),
        histRef.set({
          id: histRef.key,
          amount: m.monthlyInterest,
          date: this.getLocalTodayStr(),
          type: 'interest_accrued',
          note: `Interés mensual acumulado manualmente (Mes #${newMonths})`,
          timestamp: new Date().toISOString()
        })
      ]).then(() => {
        Swal.fire({
          title: 'Interés Acumulado',
          text: `Se agregó ${this.formatCurrency(m.monthlyInterest)} a los intereses pendientes.`,
          icon: 'success',
          timer: 1600,
          showConfirmButton: false
        });
      }).catch(err => {
        Swal.fire({ title: 'Error', text: err.message, icon: 'error' });
      });
    });
  }

  openPayLoanModal(loanId) {
    const loan = (this.loans || []).find(l => l.id == loanId);
    if (!loan) return;

    const m = this.computeLoanMetrics(loan);
    document.getElementById('loan-pay-id').value = loanId;
    document.getElementById('loan-pay-date').value = this.getLocalTodayStr();
    const noteEl = document.getElementById('loan-pay-note');
    if (noteEl) noteEl.value = '';

    const titleEl = document.getElementById('loan-pay-title');
    if (titleEl) {
      titleEl.innerHTML = `<i class="fas fa-hand-holding-dollar" style="color: #10b981;"></i> Pago de: ${this.escapeHtml(loan.borrowerName)}`;
    }

    const summaryEl = document.getElementById('loan-pay-summary');
    if (summaryEl) {
      summaryEl.innerHTML = `
        <div class="loan-pay-summary-item">
          <span>Capital Pendiente</span>
          <strong>${this.formatCurrency(m.principalRemaining)}</strong>
        </div>
        <div class="loan-pay-summary-item">
          <span>Intereses Pendientes</span>
          <strong style="color: #dc2626;">${this.formatCurrency(m.interestRemaining)}</strong>
        </div>
        <div class="loan-pay-summary-item">
          <span>Total Liquidación</span>
          <strong style="color: #4361ee;">${this.formatCurrency(m.totalRemaining)}</strong>
        </div>
      `;
    }

    const payTypeEl = document.getElementById('loan-pay-type');
    if (payTypeEl) {
      payTypeEl.value = m.interestRemaining > 0 ? 'interest' : 'principal';
    }

    this.populateLoanAccountSelect('loan-pay-account', 'No vincular a fondo (solo control en Préstamos)');
    this.updateLoanPayTypeUI();
    this.openModal('loan-pay-modal');
  }

  updateLoanPayTypeUI() {
    const loanId = document.getElementById('loan-pay-id')?.value;
    const loan = (this.loans || []).find(l => l.id == loanId);
    if (!loan) return;

    const m = this.computeLoanMetrics(loan);
    const payType = document.getElementById('loan-pay-type')?.value || 'interest';
    const amountInput = document.getElementById('loan-pay-amount');
    const quickWrap = document.getElementById('loan-pay-quick-btns');

    let buttonsHtml = '';
    if (payType === 'interest') {
      const oneMonth = m.monthlyInterest;
      if (amountInput) {
        amountInput.readOnly = false;
        amountInput.value = m.interestRemaining > 0 ? Math.min(oneMonth, m.interestRemaining) : oneMonth;
      }
      buttonsHtml = `
        <button type="button" class="loan-quick-fill-btn" onclick="document.getElementById('loan-pay-amount').value=${oneMonth}">
          1 Mes (${this.formatCurrency(oneMonth)})
        </button>
        ${m.interestRemaining > 0 ? `
          <button type="button" class="loan-quick-fill-btn" onclick="document.getElementById('loan-pay-amount').value=${m.interestRemaining}">
            Todos los intereses (${this.formatCurrency(m.interestRemaining)})
          </button>
        ` : ''}
      `;
    } else if (payType === 'principal') {
      if (amountInput) {
        amountInput.readOnly = false;
        amountInput.value = m.principalRemaining > 0 ? m.principalRemaining : '';
      }
      if (m.principalRemaining > 0) {
        buttonsHtml = `
          <button type="button" class="loan-quick-fill-btn" onclick="document.getElementById('loan-pay-amount').value=${m.principalRemaining}">
            Todo el capital (${this.formatCurrency(m.principalRemaining)})
          </button>
        `;
      }
    } else {
      if (amountInput) {
        amountInput.value = m.totalRemaining;
        amountInput.readOnly = true;
      }
      buttonsHtml = `
        <button type="button" class="loan-quick-fill-btn" onclick="document.getElementById('loan-pay-amount').value=${m.totalRemaining}">
          Liquidación total (${this.formatCurrency(m.totalRemaining)})
        </button>
      `;
    }

    if (quickWrap) quickWrap.innerHTML = buttonsHtml;
  }

  executeLoanPayment() {
    if (!this.user) return;

    const loanId = document.getElementById('loan-pay-id').value;
    const loan = (this.loans || []).find(l => l.id == loanId);
    if (!loan) return;

    const m = this.computeLoanMetrics(loan);
    const payType = document.getElementById('loan-pay-type').value;
    const payAmount = parseFloat(document.getElementById('loan-pay-amount').value);
    const accountId = document.getElementById('loan-pay-account').value;
    const payDate = document.getElementById('loan-pay-date').value || this.getLocalTodayStr();
    const payNote = (document.getElementById('loan-pay-note')?.value || '').trim();

    if (!payAmount || payAmount <= 0) {
      Swal.fire({ title: 'Error', text: 'Ingresa un monto válido mayor a 0.', icon: 'error' });
      return;
    }

    if (payType === 'principal' && payAmount > m.principalRemaining) {
      Swal.fire({
        title: 'Monto excede el capital pendiente',
        text: `El capital pendiente es de ${this.formatCurrency(m.principalRemaining)}. Si deseas pagar capital e intereses juntos, usa "Pago Total".`,
        icon: 'warning'
      });
      return;
    }

    if (payType === 'interest' && payAmount > m.interestRemaining) {
      if (m.interestRemaining <= 0) {
        Swal.fire({
          title: 'Sin intereses pendientes',
          text: 'Este préstamo está al día en intereses. Usa "+1 Mes" si deseas cobrar un nuevo mes adelantado o selecciona "Abono al Capital".',
          icon: 'info'
        });
        return;
      }
      Swal.fire({
        title: 'Monto excede los intereses pendientes',
        text: `Los intereses acumulados pendientes son ${this.formatCurrency(m.interestRemaining)}. ¿Deseas registrar únicamente ${this.formatCurrency(m.interestRemaining)} en intereses y abonar el excedente (${this.formatCurrency(payAmount - m.interestRemaining)}) al capital?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sí, aplicar excedente a capital',
        cancelButtonText: 'Ajustar monto'
      }).then(res => {
        if (res.isConfirmed) {
          const excess = Math.round((payAmount - m.interestRemaining) * 100) / 100;
          if (excess > m.principalRemaining) {
            Swal.fire({ title: 'Excede el total', text: 'El monto supera incluso el total del préstamo.', icon: 'error' });
            return;
          }
          this.commitLoanPayment(loan, m, 'split', payAmount, m.interestRemaining, excess, accountId, payDate, payNote);
        }
      });
      return;
    }

    let addInterestPaid = 0;
    let addPrincipalPaid = 0;
    if (payType === 'interest') {
      addInterestPaid = payAmount;
    } else if (payType === 'principal') {
      addPrincipalPaid = payAmount;
    } else {
      addInterestPaid = m.interestRemaining;
      addPrincipalPaid = m.principalRemaining;
    }

    this.commitLoanPayment(loan, m, payType, payAmount, addInterestPaid, addPrincipalPaid, accountId, payDate, payNote);
  }

  commitLoanPayment(loan, m, payType, totalPaid, addInterestPaid, addPrincipalPaid, accountId, payDate, payNote) {
    const uid = this.user.uid;
    const newInterestPaid = Math.round((m.interestPaid + addInterestPaid) * 100) / 100;
    const newPrincipalPaid = Math.round((m.principalPaid + addPrincipalPaid) * 100) / 100;
    const newPrincipalRemaining = Math.max(0, m.principal - newPrincipalPaid);
    const newInterestRemaining = Math.max(0, m.accruedInterest - newInterestPaid);
    const isCompleted = newPrincipalRemaining <= 0 && newInterestRemaining <= 0;

    const account = accountId ? (this.accounts || []).find(a => a.id == accountId) : null;
    const accountName = account ? account.name : 'Sin fondo vinculado';

    const typeLabels = {
      interest: 'Pago de Intereses',
      principal: 'Abono a Capital',
      full: 'Liquidación Total del Préstamo',
      split: 'Pago de Intereses + Abono a Capital'
    };

    const tasks = [];
    const historyRef = db.ref(`loans_history/${uid}/${loan.id}`).push();
    let linkedTxId = '';

    if (accountId) {
      const txRef = db.ref(`transactions/${uid}`).push();
      linkedTxId = txRef.key;
      tasks.push(txRef.set({
        id: txRef.key,
        type: 'income',
        amount: totalPaid,
        category: 'other',
        accountId: accountId,
        loanId: loan.id,
        loanHistoryId: historyRef.key,
        description: `${typeLabels[payType] || 'Pago préstamo'} - ${loan.borrowerName}${payNote ? ` (${payNote})` : ''}`,
        date: payDate,
        timestamp: new Date().toISOString()
      }));
    }

    tasks.push(historyRef.set({
      id: historyRef.key,
      amount: totalPaid,
      interestPart: addInterestPaid,
      principalPart: addPrincipalPaid,
      accountId: accountId || '',
      accountName: accountName,
      transactionId: linkedTxId,
      date: payDate,
      note: payNote || '',
      type: payType === 'interest' ? 'interest_payment' : (payType === 'principal' ? 'principal_payment' : 'full_payment'),
      timestamp: new Date().toISOString()
    }));

    tasks.push(db.ref(`loans/${uid}/${loan.id}`).update({
      interestPaid: newInterestPaid,
      principalPaid: newPrincipalPaid,
      status: isCompleted ? 'completed' : 'active',
      updatedAt: new Date().toISOString()
    }));

    Promise.all(tasks).then(() => {
      this.closeModal('loan-pay-modal');
      Swal.fire({
        title: isCompleted ? '🎉 ¡Préstamo Saldado Totalmente!' : '¡Pago Registrado!',
        text: `Se registró un pago de ${this.formatCurrency(totalPaid)} de ${loan.borrowerName}.`,
        icon: 'success',
        timer: 2200,
        showConfirmButton: false
      });
    }).catch(err => {
      Swal.fire({ title: 'Error', text: err.message, icon: 'error' });
    });
  }

  getLoanHistoryTypeMeta(type) {
    if (type === 'interest_payment') {
      return { typeText: 'Pago de Intereses', iconClass: 'fa-percent', iconBg: 'bg-green', amountClass: 'amount-income', prefix: '+' };
    }
    if (type === 'principal_payment') {
      return { typeText: 'Abono a Capital', iconClass: 'fa-coins', iconBg: 'bg-green', amountClass: 'amount-income', prefix: '+' };
    }
    if (type === 'full_payment') {
      return { typeText: 'Liquidación / Pago Mixto', iconClass: 'fa-check-double', iconBg: 'bg-green', amountClass: 'amount-income', prefix: '+' };
    }
    if (type === 'interest_accrued') {
      return { typeText: 'Interés Mensual Acumulado', iconClass: 'fa-calendar-plus', iconBg: 'bg-red', amountClass: 'amount-expense', prefix: '' };
    }
    if (type === 'loan_created' || type === 'legacy_import') {
      return {
        typeText: type === 'legacy_import' ? 'Préstamo Previo Digitalizado' : 'Préstamo Entregado',
        iconClass: 'fa-file-invoice-dollar',
        iconBg: 'bg-purple',
        amountClass: '',
        prefix: ''
      };
    }
    return { typeText: 'Movimiento', iconClass: 'fa-receipt', iconBg: 'bg-blue', amountClass: 'amount-income', prefix: '+' };
  }

  getLoanPaymentParts(item) {
    const amt = parseFloat(item.amount) || 0;
    const hasSplit = item.interestPart !== undefined || item.principalPart !== undefined;
    if (hasSplit) {
      return {
        interestPart: parseFloat(item.interestPart) || 0,
        principalPart: parseFloat(item.principalPart) || 0
      };
    }
    if (item.type === 'interest_payment') return { interestPart: amt, principalPart: 0 };
    if (item.type === 'principal_payment') return { interestPart: 0, principalPart: amt };
    return { interestPart: 0, principalPart: amt };
  }

  showLoanHistory(loanId) {
    if (!this.user) return;
    const loan = (this.loans || []).find(l => l.id == loanId);
    if (!loan) return;

    this._currentHistoryLoanId = loanId;
    this._currentLoanHistoryMap = {};

    const titleEl = document.getElementById('loan-history-title');
    if (titleEl) titleEl.textContent = `Historial: ${loan.borrowerName}`;

    const listContainer = document.getElementById('loan-history-list');
    if (listContainer) {
      listContainer.innerHTML = '<p class="text-center" style="padding: 20px;">Cargando historial del préstamo...</p>';
    }

    this.openModal('loan-history-modal');

    db.ref(`loans_history/${this.user.uid}/${loanId}`).once('value', (snapshot) => {
      const data = snapshot.val();
      if (!data) {
        listContainer.innerHTML = `
          <div class="empty-state">
            <i class="fas fa-history"></i>
            <p>No hay movimientos registrados para este préstamo</p>
          </div>
        `;
        return;
      }

      const historyList = this.sortNewestFirst(Object.keys(data).map(k => ({ ...data[k], id: k })));
      historyList.forEach(item => {
        this._currentLoanHistoryMap[item.id] = item;
      });

      listContainer.innerHTML = historyList.map(item => {
        const meta = this.getLoanHistoryTypeMeta(item.type);
        const accountInfo = item.accountName ? `Fondo: <strong>${this.escapeHtml(item.accountName)}</strong>` : '';
        const noteInfo = item.note ? `${accountInfo ? ' • ' : ''}${this.escapeHtml(item.note)}` : '';

        return `
          <div class="transaction-item loan-history-item">
            <div class="transaction-info">
              <div class="transaction-icon ${meta.iconBg}">
                <i class="fas ${meta.iconClass}"></i>
              </div>
              <div class="transaction-details">
                <span class="transaction-type">${meta.typeText}</span>
                <span class="transaction-desc">${accountInfo}${noteInfo}</span>
              </div>
            </div>
            <div class="loan-history-right">
              <div class="transaction-meta">
                <span class="transaction-amount ${meta.amountClass}">${meta.prefix}${this.formatCurrency(item.amount)}</span>
                <div class="transaction-date">${this.formatLoanDate(item.date)}</div>
              </div>
              <div class="loan-history-actions">
                <button type="button" class="action-btn edit-btn" title="Editar movimiento" onclick="finTrackApp.openEditLoanHistoryModal('${loanId}', '${item.id}')">
                  <i class="fas fa-edit"></i>
                </button>
                <button type="button" class="action-btn delete-btn" title="Eliminar movimiento" onclick="finTrackApp.confirmDeleteLoanHistoryItem('${loanId}', '${item.id}')">
                  <i class="fas fa-trash"></i>
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    });
  }

  openEditLoanHistoryModal(loanId, itemId) {
    const item = this._currentLoanHistoryMap ? this._currentLoanHistoryMap[itemId] : null;
    if (!item) return;

    const meta = this.getLoanHistoryTypeMeta(item.type);
    document.getElementById('loan-hist-edit-loan-id').value = loanId;
    document.getElementById('loan-hist-edit-id').value = itemId;
    document.getElementById('loan-hist-edit-type-label').textContent = meta.typeText;
    document.getElementById('loan-hist-edit-date').value = item.date || this.getLocalTodayStr();
    document.getElementById('loan-hist-edit-note').value = item.note || '';

    const amountGroup = document.getElementById('loan-hist-edit-amount-group');
    const amountInput = document.getElementById('loan-hist-edit-amount');
    const splitGroup = document.getElementById('loan-hist-edit-split-group');
    const intPartInput = document.getElementById('loan-hist-edit-interest-part');
    const prinPartInput = document.getElementById('loan-hist-edit-principal-part');

    const isInitialLog = item.type === 'loan_created' || item.type === 'legacy_import';
    const parts = this.getLoanPaymentParts(item);
    const isSplitPayment = item.type === 'full_payment' && parts.interestPart > 0 && parts.principalPart > 0;

    if (isInitialLog) {
      amountGroup.style.display = 'none';
      amountInput.required = false;
      splitGroup.style.display = 'none';
    } else if (isSplitPayment) {
      amountGroup.style.display = 'none';
      amountInput.required = false;
      splitGroup.style.display = 'grid';
      intPartInput.value = parts.interestPart;
      prinPartInput.value = parts.principalPart;
    } else {
      amountGroup.style.display = 'block';
      amountInput.required = true;
      amountInput.value = item.amount || 0;
      splitGroup.style.display = 'none';
    }

    this.openModal('loan-history-edit-modal');
  }

  saveEditedLoanHistoryItem() {
    if (!this.user) return;

    const loanId = document.getElementById('loan-hist-edit-loan-id').value;
    const itemId = document.getElementById('loan-hist-edit-id').value;
    const loan = (this.loans || []).find(l => l.id == loanId);
    const item = this._currentLoanHistoryMap ? this._currentLoanHistoryMap[itemId] : null;
    if (!loan || !item) return;

    const uid = this.user.uid;
    const m = this.computeLoanMetrics(loan);
    const newDate = document.getElementById('loan-hist-edit-date').value || item.date;
    const newNote = (document.getElementById('loan-hist-edit-note').value || '').trim();

    const isInitialLog = item.type === 'loan_created' || item.type === 'legacy_import';
    const isAccrued = item.type === 'interest_accrued';
    const isPayment = item.type === 'interest_payment' || item.type === 'principal_payment' || item.type === 'full_payment';

    const tasks = [];

    if (isInitialLog) {
      tasks.push(db.ref(`loans_history/${uid}/${loanId}/${itemId}`).update({
        date: newDate,
        note: newNote
      }));
    } else if (isAccrued) {
      const newAmount = parseFloat(document.getElementById('loan-hist-edit-amount').value);
      if (!newAmount || newAmount <= 0) {
        Swal.fire({ title: 'Error', text: 'Ingresa un monto válido mayor a 0.', icon: 'error' });
        return;
      }
      const oldAmount = parseFloat(item.amount) || 0;
      const newAccruedInterest = Math.max(0, Math.round((m.accruedInterest - oldAmount + newAmount) * 100) / 100);
      const newInterestRemaining = Math.max(0, newAccruedInterest - m.interestPaid);
      const isCompleted = m.principalRemaining <= 0 && newInterestRemaining <= 0;

      tasks.push(db.ref(`loans/${uid}/${loanId}`).update({
        accruedInterest: newAccruedInterest,
        status: isCompleted ? 'completed' : 'active',
        updatedAt: new Date().toISOString()
      }));
      tasks.push(db.ref(`loans_history/${uid}/${loanId}/${itemId}`).update({
        amount: newAmount,
        date: newDate,
        note: newNote
      }));
    } else if (isPayment) {
      const oldParts = this.getLoanPaymentParts(item);
      const isSplit = item.type === 'full_payment' && oldParts.interestPart > 0 && oldParts.principalPart > 0;

      let newInterestPart = 0;
      let newPrincipalPart = 0;
      let newTotal = 0;

      if (isSplit) {
        newInterestPart = Math.max(0, parseFloat(document.getElementById('loan-hist-edit-interest-part').value) || 0);
        newPrincipalPart = Math.max(0, parseFloat(document.getElementById('loan-hist-edit-principal-part').value) || 0);
        newTotal = Math.round((newInterestPart + newPrincipalPart) * 100) / 100;
      } else {
        const newAmount = parseFloat(document.getElementById('loan-hist-edit-amount').value);
        if (!newAmount || newAmount <= 0) {
          Swal.fire({ title: 'Error', text: 'Ingresa un monto válido mayor a 0.', icon: 'error' });
          return;
        }
        newTotal = newAmount;
        if (item.type === 'interest_payment' || (item.type === 'full_payment' && oldParts.interestPart > 0 && oldParts.principalPart === 0)) {
          newInterestPart = newAmount;
        } else {
          newPrincipalPart = newAmount;
        }
      }

      if (newTotal <= 0) {
        Swal.fire({ title: 'Error', text: 'El monto total debe ser mayor a 0.', icon: 'error' });
        return;
      }

      const newInterestPaid = Math.max(0, Math.round((m.interestPaid - oldParts.interestPart + newInterestPart) * 100) / 100);
      const newPrincipalPaid = Math.max(0, Math.round((m.principalPaid - oldParts.principalPart + newPrincipalPart) * 100) / 100);

      if (newPrincipalPaid > m.principal) {
        Swal.fire({
          title: 'Excede el capital',
          text: `El abono total al capital no puede superar el valor prestado (${this.formatCurrency(m.principal)}).`,
          icon: 'warning'
        });
        return;
      }

      const newPrincipalRemaining = Math.max(0, m.principal - newPrincipalPaid);
      const newInterestRemaining = Math.max(0, m.accruedInterest - newInterestPaid);
      const isCompleted = newPrincipalRemaining <= 0 && newInterestRemaining <= 0;

      tasks.push(db.ref(`loans/${uid}/${loanId}`).update({
        interestPaid: newInterestPaid,
        principalPaid: newPrincipalPaid,
        status: isCompleted ? 'completed' : 'active',
        updatedAt: new Date().toISOString()
      }));
      tasks.push(db.ref(`loans_history/${uid}/${loanId}/${itemId}`).update({
        amount: newTotal,
        interestPart: newInterestPart,
        principalPart: newPrincipalPart,
        date: newDate,
        note: newNote
      }));

      if (item.transactionId) {
        const meta = this.getLoanHistoryTypeMeta(item.type);
        tasks.push(db.ref(`transactions/${uid}/${item.transactionId}`).update({
          amount: newTotal,
          date: newDate,
          description: `${meta.typeText} - ${loan.borrowerName}${newNote ? ` (${newNote})` : ''}`
        }));
      }
    }

    Promise.all(tasks).then(() => {
      this.closeModal('loan-history-edit-modal');
      this.showLoanHistory(loanId);
      Swal.fire({
        title: 'Movimiento Actualizado',
        text: 'El historial y el saldo del préstamo se actualizaron correctamente.',
        icon: 'success',
        timer: 1600,
        showConfirmButton: false
      });
    }).catch(err => {
      Swal.fire({ title: 'Error', text: err.message, icon: 'error' });
    });
  }

  confirmDeleteLoanHistoryItem(loanId, itemId) {
    if (!this.user) return;
    const loan = (this.loans || []).find(l => l.id == loanId);
    const item = this._currentLoanHistoryMap ? this._currentLoanHistoryMap[itemId] : null;
    if (!loan || !item) return;

    const meta = this.getLoanHistoryTypeMeta(item.type);
    const isInitialLog = item.type === 'loan_created' || item.type === 'legacy_import';
    const warnMsg = isInitialLog
      ? 'Solo se eliminará este registro del historial (el préstamo seguirá existiendo).'
      : `Se revertirá este movimiento de ${this.formatCurrency(item.amount)} y se ajustará el saldo del préstamo${item.transactionId ? ' y de tu fondo vinculado' : ''}.`;

    Swal.fire({
      title: `¿Eliminar "${meta.typeText}"?`,
      text: warnMsg,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#ef4444'
    }).then(res => {
      if (!res.isConfirmed) return;

      const uid = this.user.uid;
      const m = this.computeLoanMetrics(loan);
      const tasks = [db.ref(`loans_history/${uid}/${loanId}/${itemId}`).remove()];

      if (item.type === 'interest_accrued') {
        const amt = parseFloat(item.amount) || 0;
        const newAccruedInterest = Math.max(0, Math.round((m.accruedInterest - amt) * 100) / 100);
        const newAccruedMonths = Math.max(0, m.accruedMonths - 1);
        const newInterestRemaining = Math.max(0, newAccruedInterest - m.interestPaid);
        const isCompleted = m.principalRemaining <= 0 && newInterestRemaining <= 0;

        tasks.push(db.ref(`loans/${uid}/${loanId}`).update({
          accruedInterest: newAccruedInterest,
          accruedMonths: newAccruedMonths,
          status: isCompleted ? 'completed' : 'active',
          updatedAt: new Date().toISOString()
        }));
      } else if (item.type === 'interest_payment' || item.type === 'principal_payment' || item.type === 'full_payment') {
        const parts = this.getLoanPaymentParts(item);
        const newInterestPaid = Math.max(0, Math.round((m.interestPaid - parts.interestPart) * 100) / 100);
        const newPrincipalPaid = Math.max(0, Math.round((m.principalPaid - parts.principalPart) * 100) / 100);
        const newPrincipalRemaining = Math.max(0, m.principal - newPrincipalPaid);
        const newInterestRemaining = Math.max(0, m.accruedInterest - newInterestPaid);
        const isCompleted = newPrincipalRemaining <= 0 && newInterestRemaining <= 0;

        tasks.push(db.ref(`loans/${uid}/${loanId}`).update({
          interestPaid: newInterestPaid,
          principalPaid: newPrincipalPaid,
          status: isCompleted ? 'completed' : 'active',
          updatedAt: new Date().toISOString()
        }));

        if (item.transactionId) {
          tasks.push(db.ref(`transactions/${uid}/${item.transactionId}`).remove());
        }
      }

      Promise.all(tasks).then(() => {
        this.showLoanHistory(loanId);
        Swal.fire({
          title: 'Movimiento Eliminado',
          text: 'El historial y los saldos del préstamo fueron ajustados.',
          icon: 'success',
          timer: 1600,
          showConfirmButton: false
        });
      }).catch(err => {
        Swal.fire({ title: 'Error', text: err.message, icon: 'error' });
      });
    });
  }

  updateReportsSection() {
    // Calculate report data
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthlyIncome = this.transactions
      .filter(t => t.type === 'income' && t.date.startsWith(currentMonth))
      .reduce((sum, t) => sum + t.amount, 0);

    const monthlyExpenses = this.transactions
      .filter(t => t.type === 'expense' && t.date.startsWith(currentMonth))
      .reduce((sum, t) => sum + t.amount, 0);

    const savings = monthlyIncome - monthlyExpenses;
    const savingRate = monthlyIncome > 0 ? ((savings / monthlyIncome) * 100).toFixed(1) : 0;

    // Update summary stats
    document.getElementById('report-income').textContent = this.formatCurrency(monthlyIncome);
    document.getElementById('report-expenses').textContent = this.formatCurrency(monthlyExpenses);
    document.getElementById('report-savings').textContent = this.formatCurrency(savings);
    document.getElementById('report-saving-rate').textContent = `${savingRate}%`;

    // Update charts
    this.updateReportCharts();
  }

  updateSettingsSection() {
    // Populate settings form with current values
    document.getElementById('currency-select').value = this.settings.currency;
    document.getElementById('language-select').value = this.settings.language;
  }



  initializeCharts() {
    const expenseCtx = document.getElementById('expenseChart').getContext('2d');
    const categoryCtx = document.getElementById('categoryChart').getContext('2d');

    this.expenseChart = new Chart(expenseCtx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'Saldo Acumulado',
          data: [],
          borderColor: '#4361ee',
          backgroundColor: 'rgba(67, 97, 238, 0.12)',
          borderWidth: 3,
          pointRadius: 3,
          pointHoverRadius: 6,
          pointBackgroundColor: '#4361ee',
          tension: 0.4,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: 'Tendencia de Saldo Acumulado',
            font: { family: "'Inter', sans-serif", size: 14, weight: 'bold' }
          },
          tooltip: {
            callbacks: {
              label: (context) => ` Saldo: ${this.formatCurrency(context.raw)}`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: false,
            ticks: {
              callback: (value) => this.formatCurrency(value)
            }
          }
        }
      }
    });

    this.categoryChart = new Chart(categoryCtx, {
      type: 'doughnut',
      data: {
        labels: [],
        datasets: [{
          data: [],
          backgroundColor: [
            '#f97316', '#3b82f6', '#ec4899', '#a855f7',
            '#eab308', '#10b981', '#06b6d4', '#6366f1',
            '#14b8a6', '#8b5cf6', '#f43f5e', '#64748b'
          ],
          borderWidth: 2,
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: 'Distribución de Gastos',
            font: { family: "'Inter', sans-serif", size: 14, weight: 'bold' }
          },
          tooltip: {
            callbacks: {
              label: (context) => ` ${context.label}: ${this.formatCurrency(context.raw)}`
            }
          }
        },
        cutout: '65%'
      }
    });

    // Initialize report charts
    this.initializeReportCharts();

    this.updateCharts();
    this.updateChartColors(document.body.classList.contains('dark-mode'));
  }

  initializeReportCharts() {
    const incomeExpenseCtx = document.getElementById('incomeExpenseChart');
    const expenseCategoryCtx = document.getElementById('expenseCategoryChart');

    if (!incomeExpenseCtx || !expenseCategoryCtx) return;

    this.incomeExpenseChart = new Chart(incomeExpenseCtx.getContext('2d'), {
      type: 'bar',
      data: {
        labels: ['Ingresos', 'Gastos', 'Ahorro Neto'],
        datasets: [{
          label: 'Monto del Periodo',
          data: [0, 0, 0],
          backgroundColor: ['#22c55e', '#f72585', '#4361ee'],
          borderRadius: 8,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label: (context) => ` ${context.dataset.label || ''}: ${this.formatCurrency(context.raw)}`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (value) => this.formatCurrency(value)
            }
          }
        }
      }
    });

    this.expenseCategoryChart = new Chart(expenseCategoryCtx.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: [],
        datasets: [{
          data: [],
          backgroundColor: [
            '#f97316', '#3b82f6', '#ec4899', '#a855f7',
            '#eab308', '#10b981', '#06b6d4', '#6366f1',
            '#14b8a6', '#8b5cf6', '#f43f5e', '#64748b'
          ],
          borderWidth: 2,
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: {
              boxWidth: 12,
              padding: 14,
              font: {
                family: "'Inter', sans-serif",
                size: 12
              }
            }
          },
          tooltip: {
            callbacks: {
              label: (context) => ` ${context.label}: ${this.formatCurrency(context.raw)}`
            }
          }
        },
        cutout: '65%'
      }
    });
  }

  updateCharts() {
    if (!this.expenseChart || !this.categoryChart) return;

    // Preparar datos para gráfico de saldo
    const sortedTransactions = [...this.transactions].sort((a, b) => new Date(a.date) - new Date(b.date));
    let runningBalance = 0;
    const balanceData = [];
    const dates = [];

    sortedTransactions.forEach(transaction => {
      if (transaction.type === 'income') {
        runningBalance += transaction.amount;
      } else {
        runningBalance -= transaction.amount;
      }
      balanceData.push(runningBalance);
      dates.push(new Date(transaction.date).toLocaleDateString('es-ES'));
    });

    // Actualizar gráfico de saldo
    this.expenseChart.data.labels = dates;
    this.expenseChart.data.datasets[0].data = balanceData;
    this.expenseChart.update();

    // Preparar datos para gráfico de categoría
    const expenseByCategory = {};
    this.transactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        expenseByCategory[t.category] = (expenseByCategory[t.category] || 0) + t.amount;
      });

    const categories = Object.keys(expenseByCategory);
    const amounts = Object.values(expenseByCategory);

    // Actualizar gráfico de categoría
    this.categoryChart.data.labels = categories.map(cat => this.formatCategory(cat));
    this.categoryChart.data.datasets[0].data = amounts;
    this.categoryChart.update();
  }

  updateReportCharts() {
    if (!this.incomeExpenseChart || !this.expenseCategoryChart) return;

    const periodSelect = document.getElementById('report-period');
    const typeSelect = document.getElementById('report-type');

    const selectedPeriod = periodSelect ? periodSelect.value : 'month';
    const selectedType = typeSelect ? typeSelect.value : 'summary';

    const now = new Date();
    let filteredTransactions = [...this.transactions];

    if (selectedPeriod === 'week') {
      const oneWeekAgo = new Date(now);
      oneWeekAgo.setDate(now.getDate() - 7);
      filteredTransactions = filteredTransactions.filter(t => new Date(t.date) >= oneWeekAgo);
    } else if (selectedPeriod === 'month') {
      const currentMonthStr = now.toISOString().slice(0, 7);
      filteredTransactions = filteredTransactions.filter(t => t.date.startsWith(currentMonthStr));
    } else if (selectedPeriod === 'quarter') {
      const ninetyDaysAgo = new Date(now);
      ninetyDaysAgo.setDate(now.getDate() - 90);
      filteredTransactions = filteredTransactions.filter(t => new Date(t.date) >= ninetyDaysAgo);
    } else if (selectedPeriod === 'year') {
      const currentYearStr = now.getFullYear().toString();
      filteredTransactions = filteredTransactions.filter(t => t.date.startsWith(currentYearStr));
    }

    const periodIncome = filteredTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const periodExpenses = filteredTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const netSavings = periodIncome - periodExpenses;
    const savingRate = periodIncome > 0 ? (netSavings / periodIncome) * 100 : 0;

    // Update Report Summary KPIs
    const incomeEl = document.getElementById('report-income');
    const expensesEl = document.getElementById('report-expenses');
    const savingsEl = document.getElementById('report-savings');
    const savingRateEl = document.getElementById('report-saving-rate');
    const savingsSubtextEl = document.getElementById('report-savings-subtext');
    const healthBadgeEl = document.getElementById('report-health-badge');

    if (incomeEl) incomeEl.textContent = this.formatCurrency(periodIncome);
    if (expensesEl) expensesEl.textContent = this.formatCurrency(periodExpenses);
    if (savingsEl) savingsEl.textContent = this.formatCurrency(netSavings);
    if (savingRateEl) savingRateEl.textContent = `${Math.max(0, Math.round(savingRate))}%`;

    if (savingsSubtextEl) {
      savingsSubtextEl.innerHTML = netSavings >= 0
        ? `<i class="fas fa-piggy-bank" style="color: #22c55e;"></i> Excedente disponible`
        : `<i class="fas fa-triangle-exclamation" style="color: #e11d48;"></i> Déficit del periodo`;
    }

    if (healthBadgeEl) {
      if (savingRate >= 30) {
        healthBadgeEl.innerHTML = `<i class="fas fa-circle-check" style="color: #22c55e;"></i> Excelente ahorro`;
      } else if (savingRate >= 15) {
        healthBadgeEl.innerHTML = `<i class="fas fa-circle-check" style="color: #3b82f6;"></i> Buen margen`;
      } else if (savingRate > 0) {
        healthBadgeEl.innerHTML = `<i class="fas fa-triangle-exclamation" style="color: #f97316;"></i> Ahorro ajustado`;
      } else {
        healthBadgeEl.innerHTML = `<i class="fas fa-circle-xmark" style="color: #e11d48;"></i> Sin margen de ahorro`;
      }
    }

    // Update Income vs Expense chart
    if (selectedType === 'expenses') {
      this.incomeExpenseChart.data.labels = ['Gastos'];
      this.incomeExpenseChart.data.datasets[0].data = [periodExpenses];
      this.incomeExpenseChart.data.datasets[0].backgroundColor = ['#f72585'];
    } else if (selectedType === 'income') {
      this.incomeExpenseChart.data.labels = ['Ingresos'];
      this.incomeExpenseChart.data.datasets[0].data = [periodIncome];
      this.incomeExpenseChart.data.datasets[0].backgroundColor = ['#22c55e'];
    } else {
      this.incomeExpenseChart.data.labels = ['Ingresos', 'Gastos', 'Ahorro Neto'];
      this.incomeExpenseChart.data.datasets[0].data = [periodIncome, periodExpenses, Math.max(0, netSavings)];
      this.incomeExpenseChart.data.datasets[0].backgroundColor = ['#22c55e', '#f72585', '#4361ee'];
    }
    this.incomeExpenseChart.update();

    // Data for expense category chart
    const expenseByCategory = {};
    filteredTransactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        expenseByCategory[t.category] = (expenseByCategory[t.category] || 0) + t.amount;
      });

    const sortedCategories = Object.keys(expenseByCategory).sort((a, b) => expenseByCategory[b] - expenseByCategory[a]);
    const categoriesFormatted = sortedCategories.map(cat => this.formatCategory(cat));
    const amounts = sortedCategories.map(cat => expenseByCategory[cat]);

    this.expenseCategoryChart.data.labels = categoriesFormatted;
    this.expenseCategoryChart.data.datasets[0].data = amounts;
    this.expenseCategoryChart.update();

    // Update Top Category Breakdown List
    const breakdownContainer = document.getElementById('report-top-categories-list');
    if (!breakdownContainer) return;

    if (sortedCategories.length === 0) {
      breakdownContainer.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-chart-pie"></i>
          <p>No se registraron gastos en el periodo seleccionado</p>
        </div>
      `;
      return;
    }

    const topCategories = sortedCategories.slice(0, 6);
    breakdownContainer.innerHTML = topCategories.map(category => {
      const amount = expenseByCategory[category];
      const percentage = periodExpenses > 0 ? Math.round((amount / periodExpenses) * 100) : 0;
      const iconInfo = this.getCategoryIconInfo(category);

      return `
        <div class="breakdown-item">
          <div class="breakdown-item-info">
            <div class="breakdown-item-icon ${iconInfo.iconClass}">
              <i class="fas ${iconInfo.icon}"></i>
            </div>
            <div class="breakdown-item-details">
              <div class="breakdown-item-title-row">
                <span class="breakdown-item-name">${this.formatCategory(category)}</span>
                <span class="breakdown-item-amount">${this.formatCurrency(amount)}</span>
              </div>
              <div class="breakdown-item-progress-track">
                <div class="breakdown-item-progress-fill ${iconInfo.iconClass}" style="width: ${percentage}%;"></div>
              </div>
            </div>
          </div>
          <span class="breakdown-item-percent">${percentage}%</span>
        </div>
      `;
    }).join('');

    // Update Accounts Distribution List in Reports
    const accountsDistributionContainer = document.getElementById('report-accounts-distribution-list');
    if (accountsDistributionContainer) {
      if (this.accounts.length === 0) {
        accountsDistributionContainer.innerHTML = `
          <div class="empty-state">
            <i class="fas fa-wallet"></i>
            <p>No hay fondos registrados para mostrar distribución</p>
          </div>
        `;
      } else {
        const totalCapital = this.accounts.reduce((sum, acc) => sum + Math.max(0, this.getAccountBalance(acc.id)), 0);
        const accountTypeIcons = {
          'digital': 'fa-mobile-screen-button',
          'bank': 'fa-building-columns',
          'cash': 'fa-money-bill-wave',
          'card': 'fa-credit-card',
          'other': 'fa-wallet'
        };

        accountsDistributionContainer.innerHTML = this.accounts.map(acc => {
          const bal = this.getAccountBalance(acc.id);
          const posBal = Math.max(0, bal);
          const percentage = totalCapital > 0 ? Math.round((posBal / totalCapital) * 100) : 0;
          const icon = accountTypeIcons[acc.type] || 'fa-wallet';
          const bgStyle = acc.color || '#3b82f6';

          return `
            <div class="breakdown-item">
              <div class="breakdown-item-info">
                <div class="breakdown-item-icon" style="background-color: ${bgStyle}; color: white; display: flex; align-items: center; justify-content: center; width: 42px; height: 42px; border-radius: 12px;">
                  <i class="fas ${icon}"></i>
                </div>
                <div class="breakdown-item-details">
                  <div class="breakdown-item-title-row">
                    <span class="breakdown-item-name">${acc.name}</span>
                    <span class="breakdown-item-amount" style="color: ${bal < 0 ? '#ef4444' : 'var(--dark-color)'}">${this.formatCurrency(bal)}</span>
                  </div>
                  <div class="breakdown-item-progress-track">
                    <div class="breakdown-item-progress-fill" style="width: ${percentage}%; background-color: ${bgStyle};"></div>
                  </div>
                </div>
              </div>
              <span class="breakdown-item-percent">${percentage}%</span>
            </div>
          `;
        }).join('');
      }
    }
  }

  formatCategory(category) {
    const categoryNames = {
      'salary': 'Salario',
      'freelance': 'Freelance',
      'investment': 'Inversión',
      'gift': 'Regalo',
      'food': 'Comida y Bebida',
      'transportation': 'Transporte',
      'shopping': 'Compras',
      'entertainment': 'Entretenimiento',
      'utilities': 'Servicios Básicos',
      'healthcare': 'Salud',
      'education': 'Educación',
      'travel': 'Viajes',
      'other': 'Otro'
    };
    return categoryNames[category] || category.charAt(0).toUpperCase() + category.slice(1);
  }

  formatCurrency(amount) {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: this.settings.currency
    }).format(amount);
  }

  showAllTransactions() {
    // En una aplicación real, esto navegaría a una página completa de transacciones
    // Por ahora, mostraremos un modal con todas las transacciones
    let content = '<div class="transactions-full-list">';

    const allTransactions = this.sortNewestFirst(this.transactions);

    if (allTransactions.length === 0) {
      content += '<p class="text-center">No se encontraron transacciones</p>';
    } else {
      content += allTransactions.map(transaction => {
        const typeClass = transaction.type === 'income' ? 'amount-income' : 'amount-expense';
        const typeText = transaction.type === 'income' ? 'Ingreso' : 'Gasto';

        return `
          <div class="transaction-item">
            <div class="transaction-info">
              <div class="transaction-type">${typeText}</div>
              <div class="transaction-category">${this.formatCategory(transaction.category)}</div>
              <div class="transaction-desc">${transaction.description}</div>
            </div>
            <div class="transaction-meta">
              <span class="transaction-amount ${typeClass}">${this.formatCurrency(transaction.amount)}</span>
              <div class="transaction-date">${new Date(transaction.date).toLocaleDateString('es-ES')}</div>
            </div>
            <div class="transaction-actions">
              <button class="action-btn view-btn" title="Ver Detalles" onclick="finTrackApp.showTransactionDetails('${transaction.id}', '${transaction.type}')">
                <i class="fas fa-eye"></i>
              </button>
              <button class="action-btn edit-btn" title="Editar" onclick="finTrackApp.editTransaction('${transaction.id}', '${transaction.type}')">
                <i class="fas fa-edit"></i>
              </button>
              <button class="action-btn delete-btn" title="Eliminar" onclick="finTrackApp.confirmDelete('${transaction.id}', '${transaction.type}')">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </div>
        `;
      }).join('');
    }

    content += '</div>';

    Swal.fire({
      title: 'Todas las Transacciones',
      html: content,
      width: '80%',
      height: '80%',
      showCloseButton: true,
      showConfirmButton: false,
      customClass: {
        popup: 'full-transactions-popup'
      }
    });
  }
}

// Inicializar la aplicación cuando se cargue el DOM
document.addEventListener('DOMContentLoaded', () => {
  window.finTrackApp = new FinTrackApp();
});