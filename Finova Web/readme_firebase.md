# 🔥 Reglas de Seguridad de Firebase Realtime Database para Zenly

Aquí tienes la configuración completa y actualizada de las **Reglas de Seguridad para Firebase Realtime Database**, incluyendo los nuevos nodos de **Ahorros (`savings`)** y su **Historial (`savings_history`)**.

## 📋 Reglas Completas JSON

Copia y pega este bloque en tu **Consola de Firebase** -> **Realtime Database** -> pestaña **Reglas (Rules)**:

```json
{
  "rules": {
    "users": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": "auth != null && auth.uid == $uid"
      }
    },
    "accounts": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": "auth != null && auth.uid == $uid"
      }
    },
    "transactions": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": "auth != null && auth.uid == $uid"
      }
    },
    "budgets": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": "auth != null && auth.uid == $uid"
      }
    },
    "savings": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": "auth != null && auth.uid == $uid"
      }
    },
    "savings_history": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": "auth != null && auth.uid == $uid"
      }
    },
    "debts": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": "auth != null && auth.uid == $uid"
      }
    },
    "debts_history": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": "auth != null && auth.uid == $uid"
      }
    },
    "loans": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": "auth != null && auth.uid == $uid"
      }
    },
    "loans_history": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": "auth != null && auth.uid == $uid"
      }
    },
    "reminders": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": "auth != null && auth.uid == $uid"
      }
    }
  }
}
```

---

### 🛡️ ¿Qué hacen estas reglas?
- Cada usuario autenticado sólo tiene permisos de lectura (`.read`) y escritura (`.write`) sobre **sus propios datos** (`$uid`).
- Protege los perfiles de usuario, cuentas, transacciones de ingresos/gastos, presupuestos, metas de ahorro, el historial de movimientos de ahorros y los recordatorios.
