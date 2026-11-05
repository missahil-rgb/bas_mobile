# Bizzomation BAS Mobile 📱

React Native & Expo application for the Bizzomation Business Automation System, connecting seamlessly with `bas_backend`.

---

## 🎨 Theme & Branding
Matches the unified Bizzomation Finwell design system from `bas_frontend`:
- **Primary Brand Orange**: `#F97316` / `#EA580C`
- **Dark Navy**: `#0f172a`
- **Background**: `#f8fafc`
- **Slate Text & Accents**: `#64748b`
- **3D Card Showcase & Flip Card UX** matching `bas_frontend/src/pages/auth/LoginPage.tsx`

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Backend API (Optional)
By default:
- **Web**: connects to `http://localhost:8000/api`
- **Android Emulator**: connects to `http://10.0.2.2:8000/api`
- **Physical Device**: You can set your local Wi-Fi IP using `.env`:
  ```bash
  EXPO_PUBLIC_API_URL=http://<YOUR_LOCAL_IP>:8000/api
  ```
  *(Or use the in-app "API" button on the login screen to quickly switch URLs).*

### 3. Run the App
- **Web**:
  ```bash
  npm run web
  ```
- **Android**:
  ```bash
  npm run android
  ```
- **iOS**:
  ```bash
  npm run ios
  ```

---

## 🔒 Authentication Flow
1. **Visual Welcome Screen**: Floating cards showcase with animated entrance and statistics.
2. **3D Flip Transition**: Smooth transition to the login credentials form.
3. **Turnstile Captcha**: Native WebView & Web Turnstile integration for bot protection.
4. **JWT & Portal Routing**: Automatically routes users based on assigned portal (`admin`, `staff`, `client`).
5. **Secure Storage**: Persistent session handling via `@react-native-async-storage/async-storage`.
