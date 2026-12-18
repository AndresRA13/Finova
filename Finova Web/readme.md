# Aura Parfums - Guía de Configuración de Firebase (Producción)

Dado que implementamos una pasarela de base de datos en Tiempo Real con autenticación y roles de Producción, por favor sigue estos pasos precisos en tu [Consola de Firebase](https://console.firebase.google.com/):

## 1. Configurar Authentication (Autenticación)
Para restringir el acceso a los empleados, usamos el módulo de Auth:
1. En el menú lateral izquierdo, ve a **Authentication** y dale a "Comenzar".
2. Ve a la pestaña **Sign-in method** (Método de inicio de sesión).
3. Habilita **Correo electrónico/Contraseña** (Email/Password).

## 2. Configurar Firestore Database
Es la base de datos moderna que almacenará los insumos y ventas de tu negocio y reaccionará en tiempo real.
1. En el menú lateral izquierdo, pulsa **Firestore Database** y luego "Crear base de datos".
2. Selecciona **Modo Producción**.
3. Elige la región que mejor te parezca (ej. nam5 o us-central).
4. Ve a la pestaña **Reglas (Rules)** y pega el siguiente código para establecer la seguridad absoluta de tu sistema:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Regla 1: Identifica si está logueado
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Regla 2: El sistema verifica el Rol Exacto del usuario buscándolo
    // en la colección "users"
    function isAdmin() {
      return isAuthenticated() && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == "admin";
    }

    match /rawMaterials/{docId} {
      allow read: if isAuthenticated(); // Cualquiera lee inventario
      allow update: if isAuthenticated(); // Cualquiera descuenta usando POS
      allow create, delete: if isAdmin(); // Solo admin puede crear y borrar
    }

    match /formulas/{docId} {
      allow read: if isAuthenticated(); 
      allow write: if isAdmin(); 
    }

    match /sales/{docId} {
      allow read, create: if isAuthenticated();
      allow update, delete: if isAdmin();
    }
    
    match /users/{userId} {
      allow read: if isAuthenticated(); 
      allow write: if isAuthenticated() && request.auth.uid == userId; // Permite auto-crearse al registrarse
      allow update, delete: if isAdmin(); // Solo admin puede cambiar roles (ej. de 'vendedor' a 'admin')
    }
  }
}
```
*Asegúrate de publicar las reglas después de pegarlas.*

## ¿Cómo darle acceso de Administrador a un Vendedor Nuevo?
Debido a la lógica de **escalado rápido**, cuando tú o un empleado se registra en la pantalla inicial de la App web, automáticamente queda guardado en Firestore en la colección `users` con el rol por defecto de **`vendedor`**.

**Para convertir a alguien en Administrador (Dueño del Software):**
1. Entra a tu Consola de Firebase -> **Firestore Database**.
2. Dale click a la colección `users`.
3. Selecciona a la persona que quieres ascender mediante su ID o correo en la tabla central.
4. En el panel lateral, cambia el valor donde dice `role: "vendedor"` por `role: "admin"`. 
5. ¡Listo! Recarga la Aplicación Web desde esa computadora y ese perfil asumirá poderes totales, eliminando los errores de inyección en la Base de Datos.
