# رولچی — اپلیکیشن موبایل (Expo / React Native)

اپلیکیشن اندروید و iOS با React Native (Expo) که به همان API بک‌اند (NestJS) وصل میشود.

## اجرا

```bash
cd mobile
npm install
npm start
```

سپس با اپلیکیشن Expo Go (اندروید/iOS) QR را اسکن کن یا:

```bash
npm run android
npm run ios
```

## تنظیم آدرس API

در فایل `.env` (یا متغیر محیطی) آدرس بک‌اند را تنظیم کن:

```
EXPO_PUBLIC_API_URL=http://localhost:3000
```

نکته: در شبیهساز اندروید از `http://10.0.2.2:3000` استفاده کن.

## ساختار

- `src/api/client.ts` — لایه API و توکن (AsyncStorage)
- `src/context/AuthContext.tsx` — ورود با کد تایید (`/auth/send-code`, `/auth/verify-code`)
- `src/context/CartContext.tsx` — سبد خرید محلی
- `src/screens/*` — ورود، محصولات (اینفینیتاسکرول)، جزئیات محصول، سبد خرید

## MVP

این نسخه حداقلی است: ورود با OTP، لیست محصولات با اسکرول بینهایت، جزئیات، و سبد خرید. تسویه/سفارشها و پروفایل در مرحله بعد اضافه میشوند.# web-mobile-app
