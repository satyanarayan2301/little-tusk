# Run Little Tusk on your Android phone

There are two ways. **Option A** installs a real app on your phone that works on its own, without your PC. **Option B** is quicker for trying code changes live.

## 1. Turn on USB debugging (one time)

1. On the phone, open **Settings → About phone**.
2. Tap **Build number** 7 times until it says "You are now a developer". On Xiaomi/Redmi/POCO this is **MIUI/HyperOS version**; on Samsung it's under **Software information**.
3. Go back to **Settings → System → Developer options** (Samsung: **Settings → Developer options**).
4. Turn on **USB debugging**. On Xiaomi, also turn on **Install via USB** and **USB debugging (Security settings)**.
5. Connect the phone to the PC with a USB **data** cable. Some cables only charge.
6. On the phone, pick **File transfer** if it asks, then tap **Allow** on "Allow USB debugging?" (tick "Always allow from this computer").

Check that the PC sees the phone:

```powershell
adb devices
```

You should see one line ending in `device`. If it says `unauthorized`, unlock the phone and tap **Allow**. If nothing shows up, see Troubleshooting below.

## Option A: install the Little Tusk app (APK)

The latest build is on your Desktop: `LittleTusk.apk` (for 64-bit ARM phones, which is nearly every phone from the last 7+ years).

```powershell
adb install -r $env:USERPROFILE\Desktop\LittleTusk.apk
```

Then open **Little Tusk** from the phone's app drawer. It runs fully on the phone, and end-of-walk notifications work. Allow notifications when it asks.

**Rebuild after code changes** (builds and installs in one step; the first build takes about 15 minutes, later ones are faster):

```powershell
powershell -File C:\Users\Admin\Desktop\pomodoro\mobile\scripts\build-apk.ps1 -Install
```

The script builds from a short copy in `C:\lt`, because Windows file-path limits break the native build in deep folders. It needs Windows long-path support (turned on) and CMake 3.31.6 in the Android SDK (installed). Your progress on the phone is kept.

> This test build is signed with Android's debug key, which is fine for your own phones. A Play Store build needs a proper upload key (through EAS Build); that comes later.

## Option B: Expo Go (live reload while developing)

1. Install **Expo Go** from the Play Store on your phone.
2. On the PC, run these one after the other:

```powershell
cd C:\Users\Admin\Desktop\pomodoro\mobile
```
```powershell
npx expo start
```

3. Scan the QR code with Expo Go. The phone and PC must be on the **same Wi-Fi**. With USB connected, you can instead press **a** in the terminal to open it on the phone.

Code changes appear on the phone instantly. End-of-walk notifications don't work in Expo Go; use Option A to test those.

## Troubleshooting

| Problem | Fix |
|---|---|
| `adb devices` shows nothing | Try another cable or USB port; choose **File transfer** on the phone; turn USB debugging off and on again |
| Google Pixel not detected | Device Manager → the phone (yellow warning) → Update driver → Browse → `C:\Users\Admin\AppData\Local\Android\Sdk\extras\google\usb_driver` |
| Samsung not detected | Install **Samsung USB Driver for Mobile Phones** from Samsung's developer site |
| Xiaomi: "Install via USB" won't turn on | Needs a Mi account signed in and a SIM card in the phone |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | An older copy was signed differently: `adb uninstall com.littletusk.app`, then install again |
| `INSTALL_FAILED_USER_RESTRICTED` (Xiaomi) | Turn on **Install via USB** in Developer options and tap **Install** on the phone's prompt |
