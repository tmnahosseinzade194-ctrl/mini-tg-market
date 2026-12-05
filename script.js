// ===== ابزارهای کوچک =====
const $ = id => document.getElementById(id);

// دفترچه‌ی ذخیره‌سازی: خواندن و نوشتن امن توی localStorage
const store = {
  get(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v ?? fallback;
    } catch (e) {
      return fallback;
    }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  },
};

// متن کاربر رو قبل از گذاشتن توی innerHTML امن می‌کنه
function esc(s) {
  return String(s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// رقم‌های فارسی و عربی را انگلیسی می‌کند
function enDigits(s) {
  return s
    .replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
}

// ===== تلگرام =====
const tg = window.Telegram && window.Telegram.WebApp;

// کاربر را از دو راه می‌خوانیم: اسکریپت رسمی، یا مستقیم از آدرس صفحه
function readTelegramUser() {
  const sdkUser = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
  if (sdkUser) return sdkUser;
  try {
    const params = new URLSearchParams(location.hash.slice(1));
    const data = params.get("tgWebAppData");
    if (data) {
      const user = new URLSearchParams(data).get("user");
      if (user) return JSON.parse(user);
    }
  } catch (e) {}
  return null;
}
const tgUser = readTelegramUser();

// پارامتری که لینک دعوت همراه خودش می‌آورد (مثلا ref_21I3V9)
function readStartParam() {
  const sdk = tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param;
  if (sdk) return sdk;
  try {
    return new URLSearchParams(location.hash.slice(1)).get("tgWebAppStartParam") || "";
  } catch (e) {
    return "";
  }
}

// خط عیب‌یابی: وقتی کاربر شناخته نشد، دلیلش را نشان می‌دهد
const hasLaunchData = !!((tg && tg.initData) || location.hash.includes("tgWebAppData"));
const diag = `SDK ${tg ? "✓" : "✗"} · data ${hasLaunchData ? "✓" : "✗"}`;

// ===== اطلاعات فروشگاه (خودت عوض کن) =====
const BOT_LINK = "https://t.me/BaamzyMiniMarketbot/Mini_market";
const SHOP_CARD = { bank: "نام بانک", number: "0000000000000000", holder: "نام صاحب کارت" };

// ===== کد معرف =====
// کد هر نفر از روی آیدی تلگرامش ساخته می‌شود (مبنای ۳۶ = عدد و حرف)
const myRefCode = tgUser ? Number(tgUser.id).toString(36).toUpperCase() : "DEMO";
const refLink = BOT_LINK + "?startapp=ref_" + myRefCode;
const referral = { people: 0, orders: 0, rewards: 0 };   // بعدا از سرور می‌آید

// اگه با لینک دعوت کسی آمده، کدش را (فقط اولین بار) یادداشت می‌کنیم
const startParam = readStartParam();
if (/^ref_[A-Za-z0-9]{3,12}$/.test(startParam) && !store.get("referredBy", "")) {
  const code = startParam.slice(4).toUpperCase();
  if (code !== myRefCode) store.set("referredBy", code);
}

// ===== تنظیمات =====
const defaultSettings = {
  name: "", theme: "mist", mascot: "🐳", deco: true,
  lang: "fa", mode: "auto", currency: "USDT",
};
const settings = { ...defaultSettings, ...store.get("settings", {}) };
if (settings.theme === "night") {
  settings.theme = "mist";
  settings.mode = "dark";
}
if (!settings.name && tgUser) settings.name = tgUser.first_name;

// پیش‌نویس: تغییرات اینجا جمع می‌شوند تا کاربر «ثبت تغییرات» را بزند
let draft = { ...settings };

const themes = [
  { id: "mist", color: "#9b6bff" },
  { id: "pink", color: "#ff7fb0" },
  { id: "mint", color: "#36b38f" },
];
const mascots = ["🐳", "🧸", "⭐", "🐱", "🦄"];

// ===== ارزها =====
// rate: قیمت هر واحد به تومان. نرخ نمونه؛ بعدا از سرور/API می‌گیریم
const currencies = [
  { id: "USDT", rate: 100000, decimals: 2 },
  { id: "TON",  rate: 300000, decimals: 3 },
  { id: "TRX",  rate: 15000,  decimals: 1 },
];

function cryptoText(tomans, id) {
  const c = currencies.find(x => x.id === id) || currencies[0];
  return (tomans / c.rate).toFixed(c.decimals) + " " + c.id;
}

// ===== استارز با تعداد دلخواه =====
const STAR_MIN = 50;
const STAR_MAX = 10000;

// قیمت هر استارز: هرچه تعداد بیشتر، ارزان‌تر (با پکیج‌ها هماهنگ)
function starUnitPrice(n) {
  if (n >= 500) return 1760;
  if (n >= 250) return 1800;
  if (n >= 100) return 1850;
  return 1900;
}
const starPrice = n => n * starUnitPrice(n);

// ===== ترجمه‌ها =====
const dict = {
  fa: {
    title: "بازار استارز و گیفت",
    tagline: "همه‌چیز برای اکانت تلگرامت، یک‌جا",
    home_hint: "چی لازم داری؟ یکی از دسته‌ها رو انتخاب کن.",
    from: "از", back: "→ بازگشت",
    hello: "سلام",
    guest: "مهمان",
    id_label: "آیدی تلگرام",
    no_id: "خارج از تلگرام (حالت تست)",
    nav_market: "مارکت", nav_profile: "پروفایل",
    cat_stars: "استارز", cat_gift: "گیفت", cat_premium: "پریمیوم",
    cat_vpn: "فیلترشکن", cat_number: "شماره مجازی",
    hint_stars: "پکیج استارز مستقیم به اکانت گیرنده اضافه می‌شود.",
    hint_gift: "گیفت مستقیم به چت گیرنده ارسال می‌شود.",
    hint_premium: "اشتراک پریمیوم تلگرام برای اکانت دلخواه.",
    hint_vpn: "اکانت فیلترشکن با تحویل سریع.",
    hint_number: "شماره مجازی برای دریافت کد تایید.",
    custom_title: "تعداد دلخواه",
    custom_ph: "مثلا 120",
    custom_note: "حداقل {min} و حداکثر {max} استارز. هرچه تعداد بیشتر، قیمت هر استارز کمتر.",
    err_stars_range: "تعداد باید بین {min} و {max} باشد.",
    added: "به سبد اضافه شد ✅",
    add: "افزودن", cart_empty: "سبد خالی است", items: "مورد", sum: "جمع",
    clear: "خالی کردن سبد", next: "ادامه",
    checkout: "تکمیل سفارش", recipient: "یوزرنیم تلگرام گیرنده",
    total: "جمع کل", submit: "ثبت سفارش", close: "بستن",
    pay_method: "روش پرداخت", pay_c2c: "کارت‌به‌کارت", pay_crypto: "ارز دیجیتال",
    crypto_equiv: "معادل ارزی",
    c2c_to: "مبلغ را به این کارت واریز کن",
    pay_amount: "مبلغ قابل پرداخت",
    receipt: "عکس رسید پرداخت",
    tracking: "شماره پیگیری (اگر رسید نداری یا برای اطمینان)",
    receipt_note: "رسید باید مبلغ، تاریخ و شماره پیگیری را نشان بدهد. عکس قبل از ارسال کوچک می‌شود.",
    err_receipt_bad: "فایل باید عکس باشد و کمتر از ۱۰ مگابایت.",
    err_pay_proof: "عکس رسید را بفرست یا شماره پیگیری را وارد کن.",
    ref_code_label: "کد معرف (اختیاری)", ref_code_ph: "مثلا 21I3V9",
    err_ref_bad: "کد معرف نامعتبر است.",
    err_ref_self: "نمی‌توانی از کد خودت استفاده کنی.",
    err_user: "یوزرنیم باید ۵ تا ۳۲ حرف انگلیسی، عدد یا _ باشد.",
    cart_first: "اول چیزی به سبد اضافه کن.",
    order_done: "سفارشت ثبت شد ✅",
    consent_title: "قبل از شروع",
    consent_text: "برای ثبت و پیگیری سفارش‌ها، آیدی تلگرام، نام، جزئیات سفارش و بازدیدهایت از مارکت ذخیره می‌شود و فقط برای مدیریت فروشگاه استفاده می‌شود. اطلاعات کامل کارت یا رمز هرگز از تو دریافت نمی‌شود. با زدن «می‌پذیرم» با این موارد موافقت می‌کنی.",
    consent_accept: "می‌پذیرم", consent_later: "فعلاً نه",
    currency: "تومان", sep: "، ",
    history: "تاریخچه تراکنش‌ها", history_sub: "مشاهده‌ی سفارش‌های قبلی",
    history_empty: "هنوز سفارشی ثبت نکرده‌ای.",
    status_pending: "در انتظار پرداخت", status_review: "در انتظار تایید رسید",
    cards: "مدیریت کارت‌ها", cards_sub: "افزودن و حذف کارت‌های ذخیره‌شده",
    cards_empty: "هنوز کارتی ذخیره نشده.",
    card_bank: "نام بانک", card_last4: "۴ رقم آخر", card_add: "افزودن کارت",
    card_err: "نام بانک را بنویس و دقیقاً ۴ رقم آخر کارت را وارد کن.",
    card_note: "برای امنیت فقط نام بانک و ۴ رقم آخر ذخیره می‌شود. شماره‌ی کامل کارت، CVV2 و رمز دوم هرگز نباید توی مینی‌اپ ذخیره شود. پرداخت واقعی روی صفحه‌ی امن درگاه بانکی انجام می‌شود.",
    delete: "حذف",
    crypto: "پرداخت ارزی", crypto_sub: "پرداخت با ارز دیجیتال",
    crypto_pick: "ارز دلخواه برای پرداخت",
    crypto_note: "نرخ‌ها نمونه هستند و بعداً از سرور گرفته می‌شوند. پرداخت ارزی روی صفحه‌ی امن درگاه یا کیف پول انجام می‌شود و هیچ اطلاعات کیف پولی داخل مینی‌اپ ذخیره نمی‌شود.",
    invite: "معرفی به دوستان", invite_sub: "کد و لینک اختصاصی خودت",
    ref_code: "کد معرف تو", ref_link: "لینک دعوت",
    copy: "کپی", copied: "کپی شد ✅", copy_fail: "کپی نشد",
    people: "افراد", orders_count: "تراکنش‌ها", rewards: "جوایز",
    appearance: "ظاهر و زبان", appearance_sub: "زبان، حالت روشن و تاریک، رنگ و ماسکوت",
    language: "زبان", mode: "حالت نمایش",
    mode_light: "روشن", mode_dark: "تاریک", mode_auto: "خودکار",
    theme: "رنگ تم", mascot: "ماسکوت", your_name: "اسمت چیه؟", name_ph: "مثلا تمنا",
    deco: "نمایش المان‌های بامزه‌ی پس‌زمینه",
    theme_mist: "مه‌آلود", theme_pink: "صورتی", theme_mint: "نعنایی",
    save: "ثبت تغییرات", saved: "تغییرات ثبت شد ✅", unsaved: "تغییرات هنوز ثبت نشده.",
  },
  en: {
    title: "Stars & Gifts Market",
    tagline: "Everything for your Telegram account, in one place",
    home_hint: "What do you need? Pick a category.",
    from: "From", back: "← Back",
    hello: "Hi",
    guest: "Guest",
    id_label: "Telegram ID",
    no_id: "Outside Telegram (test mode)",
    nav_market: "Market", nav_profile: "Profile",
    cat_stars: "Stars", cat_gift: "Gifts", cat_premium: "Premium",
    cat_vpn: "VPN", cat_number: "Virtual numbers",
    hint_stars: "Star packs are added straight to the recipient's account.",
    hint_gift: "Gifts are sent directly to the recipient's chat.",
    hint_premium: "Telegram Premium subscription for any account.",
    hint_vpn: "VPN accounts with fast delivery.",
    hint_number: "Virtual numbers for receiving verification codes.",
    custom_title: "Custom amount",
    custom_ph: "e.g. 120",
    custom_note: "Minimum {min}, maximum {max} Stars. The more you buy, the cheaper each Star.",
    err_stars_range: "Amount must be between {min} and {max}.",
    added: "Added to cart ✅",
    add: "Add", cart_empty: "Your cart is empty", items: "items", sum: "Total",
    clear: "Clear cart", next: "Continue",
    checkout: "Checkout", recipient: "Recipient's Telegram username",
    total: "Total", submit: "Place order", close: "Close",
    pay_method: "Payment method", pay_c2c: "Card-to-card", pay_crypto: "Crypto",
    crypto_equiv: "Crypto equivalent",
    c2c_to: "Transfer the amount to this card",
    pay_amount: "Amount to pay",
    receipt: "Payment receipt photo",
    tracking: "Tracking number (if you have no receipt, or to be safe)",
    receipt_note: "The receipt must show the amount, date and tracking number. The photo is shrunk before sending.",
    err_receipt_bad: "The file must be an image under 10 MB.",
    err_pay_proof: "Attach the receipt photo or enter the tracking number.",
    ref_code_label: "Referral code (optional)", ref_code_ph: "e.g. 21I3V9",
    err_ref_bad: "Invalid referral code.",
    err_ref_self: "You can't use your own code.",
    err_user: "Username must be 5-32 English letters, digits or _.",
    cart_first: "Add something to your cart first.",
    order_done: "Order placed ✅",
    consent_title: "Before you start",
    consent_text: "To record and follow up your orders, your Telegram ID, name, order details and market visits are stored and used only to run the shop. We never ask for your full card details or PIN. By tapping “I agree” you accept this.",
    consent_accept: "I agree", consent_later: "Not now",
    currency: "Toman", sep: ", ",
    history: "Transaction history", history_sub: "View your previous orders",
    history_empty: "You haven't placed any orders yet.",
    status_pending: "Awaiting payment", status_review: "Receipt under review",
    cards: "Manage cards", cards_sub: "Add and remove saved cards",
    cards_empty: "No saved cards yet.",
    card_bank: "Bank name", card_last4: "Last 4 digits", card_add: "Add card",
    card_err: "Enter the bank name and exactly the last 4 digits of the card.",
    card_note: "For safety only the bank name and last 4 digits are saved. Never store the full card number, CVV2 or PIN in a mini app. Real payments happen on the bank gateway's secure page.",
    delete: "Delete",
    crypto: "Crypto payment", crypto_sub: "Pay with digital currency",
    crypto_pick: "Preferred payment currency",
    crypto_note: "Rates are samples and will be fetched from a server later. Crypto payments happen on a secure gateway or wallet page, and no wallet information is stored in the mini app.",
    invite: "Invite friends", invite_sub: "Your personal code and link",
    ref_code: "Your referral code", ref_link: "Invite link",
    copy: "Copy", copied: "Copied ✅", copy_fail: "Copy failed",
    people: "People", orders_count: "Orders", rewards: "Rewards",
    appearance: "Appearance & language", appearance_sub: "Language, light and dark mode, color, mascot",
    language: "Language", mode: "Display mode",
    mode_light: "Light", mode_dark: "Dark", mode_auto: "Auto",
    theme: "Color theme", mascot: "Mascot", your_name: "Your name", name_ph: "e.g. Tamana",
    deco: "Show cute background decorations",
    theme_mist: "Misty", theme_pink: "Pink", theme_mint: "Mint",
    save: "Save changes", saved: "Changes saved ✅", unsaved: "You have unsaved changes.",
  },
};

const t = key => dict[settings.lang][key] ?? key;
const locale = () => (settings.lang === "fa" ? "fa-IR" : "en-GB");
const num = n => Number(n).toLocaleString(settings.lang === "fa" ? "fa-IR" : "en-US");
const formatPrice = n => num(n) + " " + t("currency");

// ===== محصولات (نام و توضیح دو زبانه) =====
const L = (fa, en) => ({ fa, en });
const pick = obj => obj[settings.lang];

const categories = [
  { id: "stars",   emoji: "⭐" },
  { id: "gift",    emoji: "🧸" },
  { id: "premium", emoji: "💎" },
  { id: "vpn",     emoji: "🐳" },
  { id: "number",  emoji: "📱" },
];

const products = [
  { id: "s50",  cat: "stars", ico: "⭐", name: L("۵۰ استارز", "50 Stars"),   desc: L("شروع سبک", "Starter"),         price: 95000 },
  { id: "s100", cat: "stars", ico: "⭐", name: L("۱۰۰ استارز", "100 Stars"), desc: L("پرفروش", "Best seller"),       price: 185000 },
  { id: "s250", cat: "stars", ico: "🌟", name: L("۲۵۰ استارز", "250 Stars"), desc: L("صرفه بیشتر", "Better value"),  price: 450000 },
  { id: "s500", cat: "stars", ico: "💫", name: L("۵۰۰ استارز", "500 Stars"), desc: L("بیشترین صرفه", "Best value"),  price: 880000 },

  { id: "g1", cat: "gift", ico: "🧸", name: L("گیفت خرس", "Bear gift"),     desc: L("۱۵ استارز", "15 Stars"), price: 150000 },
  { id: "g2", cat: "gift", ico: "🌹", name: L("گیفت رز", "Rose gift"),      desc: L("۲۵ استارز", "25 Stars"), price: 245000 },
  { id: "g3", cat: "gift", ico: "🎂", name: L("گیفت کیک", "Cake gift"),     desc: L("۵۰ استارز", "50 Stars"), price: 480000 },
  { id: "g4", cat: "gift", ico: "🚀", name: L("گیفت موشک", "Rocket gift"),  desc: L("۵۰ استارز", "50 Stars"), price: 480000 },

  { id: "p3",  cat: "premium", ico: "💎", name: L("پریمیوم ۳ ماهه", "Premium 3 months"),   desc: L("فعال‌سازی روی همان اکانت", "Activated on the same account"), price: 890000 },
  { id: "p6",  cat: "premium", ico: "💎", name: L("پریمیوم ۶ ماهه", "Premium 6 months"),   desc: L("محبوب‌ترین", "Most popular"),  price: 1550000 },
  { id: "p12", cat: "premium", ico: "👑", name: L("پریمیوم ۱۲ ماهه", "Premium 12 months"), desc: L("یک سال کامل", "A full year"), price: 2800000 },

  // فیلترشکن نامحدود (قیمت‌ها نمونه‌اند)
  { id: "vu1", cat: "vpn", ico: "♾️", name: L("فیلترشکن نامحدود ۱ ماهه", "Unlimited VPN 1 month"),  desc: L("حجم نامحدود", "Unlimited data"), price: 220000 },
  { id: "vu3", cat: "vpn", ico: "♾️", name: L("فیلترشکن نامحدود ۳ ماهه", "Unlimited VPN 3 months"), desc: L("حجم نامحدود", "Unlimited data"), price: 580000 },
  { id: "vu6", cat: "vpn", ico: "♾️", name: L("فیلترشکن نامحدود ۶ ماهه", "Unlimited VPN 6 months"), desc: L("حجم نامحدود، بیشترین صرفه", "Unlimited data, best value"), price: 1050000 },
  { id: "v1", cat: "vpn", ico: "🐳", name: L("فیلترشکن ۱ ماهه", "VPN 1 month"),  desc: L("تک‌کاربره", "Single user"),   price: 120000 },
  { id: "v3", cat: "vpn", ico: "🐳", name: L("فیلترشکن ۳ ماهه", "VPN 3 months"), desc: L("تک‌کاربره", "Single user"),   price: 320000 },
  { id: "v6", cat: "vpn", ico: "🐋", name: L("فیلترشکن ۶ ماهه", "VPN 6 months"), desc: L("صرفه بیشتر", "Better value"), price: 600000 },

  { id: "n1", cat: "number", ico: "📱", name: L("شماره مجازی آمریکا", "Virtual number: USA"),    desc: L("یک‌بار مصرف", "One-time"), price: 90000 },
  { id: "n2", cat: "number", ico: "📱", name: L("شماره مجازی انگلیس", "Virtual number: UK"),     desc: L("یک‌بار مصرف", "One-time"), price: 85000 },
  { id: "n3", cat: "number", ico: "📱", name: L("شماره مجازی روسیه", "Virtual number: Russia"), desc: L("یک‌بار مصرف", "One-time"), price: 70000 },
];

// محصول را از روی شناسه پیدا می‌کند. شناسه‌ی «cs:120» یعنی ۱۲۰ استارز دلخواه
// که محصولش از روی عدد ساخته می‌شود، نه از لیست بالا
function getProduct(id) {
  if (id.startsWith("cs:")) {
    const n = Number(id.slice(3));
    return {
      id, cat: "stars", ico: "⭐",
      name: L(`${n.toLocaleString("fa-IR")} استارز (دلخواه)`, `${n.toLocaleString("en-US")} Stars (custom)`),
      desc: L("تعداد دلخواه", "Custom amount"),
      price: starPrice(n),
    };
  }
  return products.find(p => p.id === id);
}

// ===== وضعیت برنامه =====
const cart = {};                          // مثلا { s50: 2, "cs:120": 1 }
let currentCat = null;                    // null یعنی صفحه‌ی اول (کارت دسته‌ها)
let currentView = "market";
let payMethod = "c2c";                    // c2c یا crypto
let receipt = null;                       // { blob, name, size }
let receiptUrl = null;
const orders = store.get("orders", []);
const cards = store.get("cards", []);

// رضایت‌نامه: اگه نسخه‌ی متن عوض شد، دوباره می‌پرسیم
const TERMS_VERSION = 1;
let consent = store.get("consent", null);
let pendingAfterConsent = null;
const hasConsent = () => !!consent && consent.v === TERMS_VERSION;

// ===== المان‌های صفحه =====
const hint = $("hint");
const list = $("list");
const cartInfo = $("cart-info");
const checkout = $("checkout");
const summary = $("summary");
const usernameInput = $("username");
const refInput = $("ref-input");
const trackingInput = $("tracking");
const errorBox = $("error");
const historyList = $("history-list");
const cardsList = $("cards-list");
const cardBank = $("card-bank");
const cardLast4 = $("card-last4");
const cardError = $("card-error");
const nameField = $("name-field");
const decoToggle = $("deco-toggle");
const customInput = $("custom-amount");

// ===== ترجمه‌ی صفحه و ظاهر (با تنظیمات ثبت‌شده) =====
function translatePage() {
  document.documentElement.lang = settings.lang;
  document.documentElement.dir = settings.lang === "fa" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => {
    el.placeholder = t(el.dataset.i18nPh);
  });
}

function applyMode() {
  let mode = settings.mode;
  if (mode === "auto") {
    mode = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.dataset.mode = mode;
}

function applyLook() {
  document.documentElement.dataset.theme = settings.theme;
  $("mascot").textContent = settings.mascot;
  $("avatar").textContent = settings.mascot;
  $("greeting").textContent = settings.name
    ? `${t("hello")} ${settings.name} 👋`
    : t("tagline");
  $("profile-name").textContent = settings.name || t("guest");
  $("profile-id").textContent = tgUser
    ? `${t("id_label")}: ${tgUser.id}`
    : `${t("no_id")} (${diag})`;
  document.body.classList.toggle("no-deco", !settings.deco);
}

// ===== مارکت: صفحه‌ی اول =====
function renderHome() {
  $("cats").innerHTML = categories.map(c => {
    const prices = products.filter(p => p.cat === c.id).map(p => p.price);
    return `
      <button class="cat-card" data-cat="${c.id}">
        <span class="big">${c.emoji}</span>
        <b>${t("cat_" + c.id)}</b>
        <small>${t("hint_" + c.id)}</small>
        <span class="from">${t("from")} ${formatPrice(Math.min(...prices))}</span>
      </button>`;
  }).join("");
}

// ===== مارکت: لیست محصولات یک دسته =====
function render() {
  if (!currentCat) return;
  const c = categories.find(x => x.id === currentCat);
  $("cat-title").textContent = c.emoji + " " + t("cat_" + c.id);
  hint.textContent = t("hint_" + c.id);

  // کادر تعداد دلخواه فقط برای استارز
  $("custom-box").classList.toggle("hidden", c.id !== "stars");
  $("custom-note").textContent = t("custom_note")
    .replace("{min}", num(STAR_MIN)).replace("{max}", num(STAR_MAX));

  list.innerHTML = products.filter(p => p.cat === c.id).map(p => {
    const qty = cart[p.id] || 0;
    return `
      <div class="item">
        <div class="ico">${p.ico}</div>
        <div class="info">
          <b>${pick(p.name)}</b>
          <small>${pick(p.desc)}</small>
          <div class="price">${formatPrice(p.price)}</div>
        </div>
        <button class="add" data-id="${p.id}">
          ${t("add")}${qty ? " (" + num(qty) + ")" : ""}
        </button>
      </div>`;
  }).join("");
}

function openCategory(id) {
  currentCat = id;
  $("home").classList.add("hidden");
  $("category").classList.remove("hidden");
  render();
  syncBackButton();
  window.scrollTo(0, 0);
}

function goHome() {
  currentCat = null;
  $("category").classList.add("hidden");
  $("home").classList.remove("hidden");
  syncBackButton();
  window.scrollTo(0, 0);
}

// دکمه‌ی «بازگشت» خود تلگرام (بالای صفحه)
function syncBackButton() {
  if (!tg || !tg.BackButton) return;
  try {
    if (currentView === "profile" || currentCat) tg.BackButton.show();
    else tg.BackButton.hide();
  } catch (e) {}
}

function onBack() {
  if (currentView === "profile") showView("market");
  else if (currentCat) goHome();
}

// ===== استارز دلخواه =====
function readCustomAmount() {
  const v = enDigits(customInput.value.trim());
  return /^\d{1,5}$/.test(v) ? Number(v) : NaN;
}
const validStars = n => n >= STAR_MIN && n <= STAR_MAX;

function updateCustomPrice() {
  const n = readCustomAmount();
  $("custom-error").textContent = "";
  $("custom-price").textContent = validStars(n)
    ? `${num(n)} ⭐ = ${formatPrice(starPrice(n))}`
    : "";
}

function addCustomStars() {
  const n = readCustomAmount();
  if (!validStars(n)) {
    $("custom-error").textContent = t("err_stars_range")
      .replace("{min}", num(STAR_MIN)).replace("{max}", num(STAR_MAX));
    return;
  }
  const id = "cs:" + n;
  cart[id] = (cart[id] || 0) + 1;
  customInput.value = "";
  $("custom-price").textContent = t("added");
  updateBar();
}

// ===== سبد =====
function cartTotals() {
  let count = 0;
  let total = 0;
  for (const id in cart) {
    const p = getProduct(id);
    count += cart[id];
    total += cart[id] * p.price;
  }
  return { count, total };
}

// نوار سبد فقط توی مارکت و فقط وقتی سبد خالی نیست دیده می‌شود
function syncCartBar() {
  $("cart-bar").classList.toggle("hidden", currentView !== "market" || cartTotals().count === 0);
}

function updateBar() {
  const { count, total } = cartTotals();
  cartInfo.textContent = count
    ? `${num(count)} ${t("items")} · ${t("sum")}: ${formatPrice(total)}`
    : t("cart_empty");
  syncCartBar();
}

// ===== رضایت‌نامه =====
function showConsent(then) {
  pendingAfterConsent = then || null;
  $("consent").classList.remove("hidden");
}

// ===== رسید پرداخت =====
// عکس را کوچک می‌کنیم تا ارسالش سریع‌تر باشد
function compressImage(file, maxSide = 1200, quality = 0.7) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob(b => (b ? resolve(b) : reject(new Error("toBlob"))), "image/jpeg", quality);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("bad image"));
    };
    img.src = url;
  });
}

function resetReceipt() {
  receipt = null;
  if (receiptUrl) {
    URL.revokeObjectURL(receiptUrl);
    receiptUrl = null;
  }
  $("receipt-file").value = "";
  $("receipt-preview").classList.add("hidden");
  $("receipt-preview").removeAttribute("src");
  trackingInput.value = "";
}

// ===== سفارش =====
function renderPayMethods() {
  const { total } = cartTotals();

  $("pay-methods").innerHTML = choiceHTML([
    { id: "c2c",    label: "🏦 " + t("pay_c2c") },
    { id: "crypto", label: "🪙 " + t("pay_crypto") },
  ], payMethod, "pm");

  const line = $("crypto-line");
  if (payMethod === "crypto") {
    line.classList.remove("hidden");
    line.innerHTML = `
      <span>${t("crypto_equiv")}</span>
      <b dir="ltr">${cryptoText(total, settings.currency)}</b>`;
  } else {
    line.classList.add("hidden");
  }

  $("c2c-box").classList.toggle("hidden", payMethod !== "c2c");
  $("c2c-amount").textContent = formatPrice(total);
}

function openCheckout() {
  const { count, total } = cartTotals();
  if (count === 0) {
    alert(t("cart_first"));
    return;
  }
  if (!hasConsent()) {
    showConsent(openCheckout);
    return;
  }

  let html = "";
  for (const id in cart) {
    const p = getProduct(id);
    html += `
      <div class="row">
        <span>${pick(p.name)} × ${num(cart[id])}</span>
        <span>${formatPrice(p.price * cart[id])}</span>
      </div>`;
  }
  html += `<div class="row total"><b>${t("total")}</b><b>${formatPrice(total)}</b></div>`;
  summary.innerHTML = html;

  $("shop-bank").textContent = SHOP_CARD.bank;
  $("shop-number").textContent = SHOP_CARD.number.replace(/(\d{4})(?=\d)/g, "$1 ");
  $("shop-holder").textContent = SHOP_CARD.holder;

  refInput.value = store.get("referredBy", "");
  errorBox.textContent = "";
  payMethod = "c2c";
  renderPayMethods();
  checkout.classList.remove("hidden");
}

function closeCheckout() {
  checkout.classList.add("hidden");
  resetReceipt();
}

function submitOrder() {
  if (!hasConsent()) {
    showConsent();
    return;
  }

  const username = usernameInput.value.trim().replace("@", "");
  if (!/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(username)) {
    errorBox.textContent = t("err_user");
    return;
  }

  const code = refInput.value.trim().toUpperCase();
  if (code) {
    if (!/^[A-Z0-9]{3,12}$/.test(code)) {
      errorBox.textContent = t("err_ref_bad");
      return;
    }
    if (code === myRefCode) {
      errorBox.textContent = t("err_ref_self");
      return;
    }
  }

  const tracking = enDigits(trackingInput.value.trim());
  if (payMethod === "c2c" && !receipt && tracking.length < 4) {
    errorBox.textContent = t("err_pay_proof");
    return;
  }

  const order = {
    id: Date.now(),
    date: new Date().toISOString(),
    to: username,
    total: cartTotals().total,
    method: payMethod,
    currency: payMethod === "crypto" ? settings.currency : "IRT",
    items: Object.keys(cart).map(id => ({ id, qty: cart[id] })),
    ref: code || null,
    tracking: payMethod === "c2c" ? tracking : "",
    receipt: receipt ? { name: receipt.name, size: receipt.size } : null,
  };
  orders.unshift(order);
  store.set("orders", orders);
  console.log("order:", order);       // عکس رسید اینجا نیست؛ با سرور می‌فرستیمش

  alert(t("order_done"));
  for (const id in cart) delete cart[id];
  usernameInput.value = "";
  closeCheckout();
  renderAll();
  goHome();
}

// ===== پروفایل: تاریخچه =====
function renderHistory() {
  if (orders.length === 0) {
    historyList.innerHTML = `<p class="empty">${t("history_empty")}</p>`;
    return;
  }
  historyList.innerHTML = orders.map(o => {
    const lines = o.items.map(i => {
      const p = getProduct(i.id);
      return `${p ? pick(p.name) : esc(i.id)} × ${num(i.qty)}`;
    }).join(t("sep"));
    const how = o.method === "crypto" ? "🪙 " + esc(o.currency) : "🏦";
    const status = o.method === "c2c" ? t("status_review") : t("status_pending");
    const date = new Date(o.date).toLocaleString(locale(), { dateStyle: "medium", timeStyle: "short" });
    return `
      <div class="order">
        <div class="order-top">
          <b>${formatPrice(o.total)}</b>
          <span class="badge">${status}</span>
        </div>
        <div class="order-lines">${lines}</div>
        <small>@${esc(o.to)} · ${how}${o.receipt ? " · 📎" : ""} · ${date}</small>
      </div>`;
  }).join("");
}

// ===== پروفایل: کارت‌ها =====
function renderCards() {
  if (cards.length === 0) {
    cardsList.innerHTML = `<p class="empty">${t("cards_empty")}</p>`;
    return;
  }
  cardsList.innerHTML = cards.map((c, i) => `
    <div class="card-row">
      <span>💳 ${esc(c.bank)}</span>
      <span dir="ltr">•••• ${esc(c.last4)}</span>
      <button class="mini" data-del="${i}" aria-label="${t("delete")}">🗑️</button>
    </div>`).join("");
}

// ===== پروفایل: نرخ ارزها =====
function renderRates() {
  $("rates-list").innerHTML = currencies.map(c =>
    `<div class="rate"><bdi dir="ltr">1 ${c.id}</bdi> ≈ ${formatPrice(c.rate)}</div>`
  ).join("");
}

// ===== پروفایل: معرفی دوستان =====
function renderInvite() {
  $("ref-code").textContent = myRefCode;
  $("ref-link").textContent = refLink;
  $("stat-people").textContent = num(referral.people);
  $("stat-orders").textContent = num(referral.orders);
  $("stat-rewards").textContent = num(referral.rewards);
}

// ===== پروفایل: انتخاب‌ها (از روی پیش‌نویس) =====
function choiceHTML(options, current, attr) {
  return options.map(o =>
    `<button class="choice ${o.id === current ? "selected" : ""}" data-${attr}="${o.id}">${o.label}</button>`
  ).join("");
}

function renderChoices() {
  $("lang-choices").innerHTML = choiceHTML(
    [{ id: "fa", label: "فارسی" }, { id: "en", label: "English" }],
    draft.lang, "l");

  $("mode-choices").innerHTML = choiceHTML([
    { id: "light", label: "☀️ " + t("mode_light") },
    { id: "dark",  label: "🌙 " + t("mode_dark") },
    { id: "auto",  label: "🌓 " + t("mode_auto") },
  ], draft.mode, "mo");

  $("theme-choices").innerHTML = choiceHTML(
    themes.map(th => ({
      id: th.id,
      label: `<span class="dot" style="background:${th.color}"></span>${t("theme_" + th.id)}`,
    })),
    draft.theme, "t");

  $("mascot-choices").innerHTML = choiceHTML(
    mascots.map(m => ({ id: m, label: m })),
    draft.mascot, "m");

  $("currency-choices").innerHTML = choiceHTML(
    currencies.map(c => ({ id: c.id, label: c.id })),
    draft.currency, "c");

  decoToggle.checked = draft.deco;
}

// ===== ثبت تغییرات =====
function isDirty() {
  return JSON.stringify(draft) !== JSON.stringify(settings);
}

function updateSaveState() {
  $("save-settings").disabled = !isDirty();
  $("save-msg").textContent = isDirty() ? t("unsaved") : "";
}

function resetDraft() {
  draft = { ...settings };
  nameField.value = draft.name;
  renderChoices();
  updateSaveState();
}

// ===== صفحه‌ها =====
function showView(view) {
  currentView = view;
  $("view-market").classList.toggle("hidden", view !== "market");
  $("view-profile").classList.toggle("hidden", view !== "profile");
  syncCartBar();
  document.querySelectorAll("#bottom-nav button").forEach(b => {
    b.classList.toggle("active", b.dataset.view === view);
  });
  if (view === "profile") resetDraft();
  syncBackButton();
  window.scrollTo(0, 0);
}

// همه‌چیز را از نو می‌کشد؛ بعد از هر تغییر مهم صدایش می‌زنیم
function renderAll() {
  translatePage();
  applyMode();
  applyLook();
  renderHome();
  render();
  updateBar();
  renderHistory();
  renderCards();
  renderRates();
  renderInvite();
  resetDraft();
}

// ===== رویدادها =====
$("bottom-nav").addEventListener("click", function (e) {
  const b = e.target.closest("[data-view]");
  if (!b) return;
  if (b.dataset.view === "market" && currentView === "market") goHome();
  showView(b.dataset.view);
});

$("cats").addEventListener("click", function (e) {
  const b = e.target.closest("[data-cat]");
  if (b) openCategory(b.dataset.cat);
});

$("back").addEventListener("click", goHome);

list.addEventListener("click", function (e) {
  const b = e.target.closest("[data-id]");
  if (!b) return;
  cart[b.dataset.id] = (cart[b.dataset.id] || 0) + 1;
  render();
  updateBar();
});

customInput.addEventListener("input", updateCustomPrice);
$("custom-add").addEventListener("click", addCustomStars);

$("clear").addEventListener("click", function () {
  for (const id in cart) delete cart[id];
  render();
  updateBar();
});

$("open-checkout").addEventListener("click", openCheckout);
$("close").addEventListener("click", closeCheckout);
$("pay").addEventListener("click", submitOrder);

$("pay-methods").addEventListener("click", function (e) {
  const b = e.target.closest("[data-pm]");
  if (!b) return;
  payMethod = b.dataset.pm;
  errorBox.textContent = "";
  renderPayMethods();
});

// انتخاب عکس رسید
$("receipt-file").addEventListener("change", async function () {
  const file = this.files[0];
  if (!file) return;
  errorBox.textContent = "";
  if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
    errorBox.textContent = t("err_receipt_bad");
    this.value = "";
    return;
  }
  try {
    const blob = await compressImage(file);
    if (receiptUrl) URL.revokeObjectURL(receiptUrl);
    receipt = { blob, name: file.name, size: blob.size };
    receiptUrl = URL.createObjectURL(blob);
    $("receipt-preview").src = receiptUrl;
    $("receipt-preview").classList.remove("hidden");
  } catch (e) {
    errorBox.textContent = t("err_receipt_bad");
    this.value = "";
  }
});

// رضایت‌نامه
$("consent-accept").addEventListener("click", function () {
  consent = { v: TERMS_VERSION, at: new Date().toISOString() };
  store.set("consent", consent);
  $("consent").classList.add("hidden");
  const next = pendingAfterConsent;
  pendingAfterConsent = null;
  if (next) next();
});

$("consent-later").addEventListener("click", function () {
  pendingAfterConsent = null;
  $("consent").classList.add("hidden");
});

// انتخاب‌های پروفایل فقط پیش‌نویس را عوض می‌کنند
$("view-profile").addEventListener("click", function (e) {
  const b = e.target.closest("[data-l],[data-mo],[data-t],[data-m],[data-c]");
  if (!b) return;
  if (b.dataset.l)  draft.lang = b.dataset.l;
  if (b.dataset.mo) draft.mode = b.dataset.mo;
  if (b.dataset.t)  draft.theme = b.dataset.t;
  if (b.dataset.m)  draft.mascot = b.dataset.m;
  if (b.dataset.c)  draft.currency = b.dataset.c;
  renderChoices();
  updateSaveState();
});

nameField.addEventListener("input", function () {
  draft.name = nameField.value.trim();
  updateSaveState();
});

decoToggle.addEventListener("change", function () {
  draft.deco = decoToggle.checked;
  updateSaveState();
});

$("save-settings").addEventListener("click", function () {
  Object.assign(settings, draft);
  store.set("settings", settings);
  renderAll();
  $("save-msg").textContent = t("saved");
  setTimeout(updateSaveState, 2000);
});

// کارت‌های ذخیره‌شده‌ی کاربر
$("add-card").addEventListener("click", function () {
  const bank = cardBank.value.trim();
  const last4 = enDigits(cardLast4.value.trim());
  if (!bank || !/^\d{4}$/.test(last4)) {
    cardError.textContent = t("card_err");
    return;
  }
  cards.push({ bank, last4 });
  store.set("cards", cards);
  cardBank.value = "";
  cardLast4.value = "";
  cardError.textContent = "";
  renderCards();
});

cardsList.addEventListener("click", function (e) {
  const b = e.target.closest("[data-del]");
  if (!b) return;
  cards.splice(Number(b.dataset.del), 1);
  store.set("cards", cards);
  renderCards();
});

// دکمه‌های «کپی» (کد معرف، لینک دعوت، شماره کارت فروشگاه)
document.addEventListener("click", async function (e) {
  const b = e.target.closest("[data-copy]");
  if (!b) return;
  let text = $(b.dataset.copy).textContent;
  if (b.hasAttribute("data-digits")) text = text.replace(/\D/g, "");
  try {
    await navigator.clipboard.writeText(text);
    b.textContent = t("copied");
  } catch (err) {
    b.textContent = t("copy_fail");
  }
  setTimeout(() => { b.textContent = t("copy"); }, 1500);
});

window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyMode);

// ===== شروع =====
if (tg) {
  try {
    tg.ready();
    tg.expand();
    tg.BackButton.onClick(onBack);
  } catch (e) {}
}
renderAll();
showView("market");
if (!hasConsent()) showConsent();