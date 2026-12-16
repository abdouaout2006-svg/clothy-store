export type Lang = "ar" | "fr" | "en" | "es" | "ru" | "ko" | "zh";

export const LANGUAGES: { code: Lang; label: string; short: string; dir: "rtl" | "ltr" }[] = [
  { code: "ar", label: "العربية", short: "AR", dir: "rtl" },
  { code: "fr", label: "Français", short: "FR", dir: "ltr" },
  { code: "en", label: "English", short: "EN", dir: "ltr" },
  { code: "es", label: "Español", short: "ES", dir: "ltr" },
  { code: "ru", label: "Русский", short: "RU", dir: "ltr" },
  { code: "ko", label: "한국어", short: "KO", dir: "ltr" },
  { code: "zh", label: "中文", short: "ZH", dir: "ltr" }
];

export const TRANSLATIONS: Record<
  Lang,
  {
    marquee: string;
    heroTitle: string;
    heroSubtitle: string;
    heroCta: string;
    all: string;
    pieces: string;
    emptyCat: string;
    noImage: string;
    featured: string;
    soldOutMsg: string;
    chooseSize: string;
    qty: string;
    fullName: string;
    phone: string;
    commune: string;
    homeDelivery: string;
    deskDelivery: string;
    confirmOrder: string;
    submitting: string;
    orderSuccess: string;
    orderCode: string;
    totalCod: string;
    backToStore: string;
    errSize: string;
    errFields: string;
    trust1Title: string;
    trust1Sub: string;
    trust2Title: string;
    trust2Sub: string;
    trust3Title: string;
    trust3Sub: string;
    footerSub: string;
    currency: string;
  }
> = {
  ar: {
    marquee: "أهلاً بك في CLOTHY STORE  •  حيث تلتقي الأناقة بالفخامة  •  تصاميم حصرية  •  جودة استثنائية",
    heroTitle: "فخامة التفاصيل في كل قطعة",
    heroSubtitle: "قطع مختارة بعناية لتمنحك حضوراً استثنائياً وأناقة لا تُنسى.",
    heroCta: "اكتشف المجموعة",
    all: "الكل",
    pieces: "قطعة",
    emptyCat: "لا توجد قطع في هذا القسم حالياً",
    noImage: "لا توجد صورة",
    featured: "قطعة مميزة",
    soldOutMsg: "نفدت الكمية بالكامل — SOLD OUT",
    chooseSize: "اختر المقاس",
    qty: "الكمية",
    fullName: "الاسم واللقب",
    phone: "رقم الهاتف (05 / 06 / 07)",
    commune: "البلدية / العنوان",
    homeDelivery: "توصيل للمنزل",
    deskDelivery: "مكتب التوصيل (Stop Desk)",
    confirmOrder: "تأكيد الطلب",
    submitting: "جاري تأكيد الطلب...",
    orderSuccess: "تم تأكيد طلبك بنجاح!",
    orderCode: "رقم الطلب",
    totalCod: "المجموع عند الاستلام",
    backToStore: "العودة للمتجر",
    errSize: "يرجى اختيار مقاس متوفر",
    errFields: "يرجى ملء جميع البيانات المطلوبة",
    trust1Title: "توصيل سريع لـ 58 ولاية",
    trust1Sub: "للمنزل أو لمكتب التوصيل",
    trust2Title: "الدفع عند الاستلام",
    trust2Sub: "اطلب بكل ثقة وأمان",
    trust3Title: "جودة وتغليف فاخر",
    trust3Sub: "مراجعة دقيقة لكل قطعة",
    footerSub: "الجزائر — التوصيل لجميع الولايات",
    currency: "دج"
  },
  fr: {
    marquee: "BIENVENUE CHEZ CLOTHY STORE  •  L'ÉLÉGANCE À L'ÉTAT PUR  •  CRÉATIONS EXCLUSIVES  •  QUALITÉ D'EXCEPTION",
    heroTitle: "Le Luxe dans Chaque Détail",
    heroSubtitle: "Des pièces soigneusement sélectionnées pour une allure unique et raffinée.",
    heroCta: "Découvrir la Collection",
    all: "Tout",
    pieces: "pièces",
    emptyCat: "Aucune pièce disponible dans cette catégorie",
    noImage: "Pas d'image",
    featured: "PIÈCE PHARE",
    soldOutMsg: "Rupture de stock — SOLD OUT",
    chooseSize: "Choisir la taille",
    qty: "Quantité",
    fullName: "Nom et Prénom",
    phone: "Téléphone (05 / 06 / 07)",
    commune: "Commune / Adresse",
    homeDelivery: "Livraison à domicile",
    deskDelivery: "Point relais (Stop Desk)",
    confirmOrder: "Confirmer la commande",
    submitting: "Confirmation en cours...",
    orderSuccess: "Commande confirmée avec succès !",
    orderCode: "Code de commande",
    totalCod: "Total à la livraison",
    backToStore: "Retour à la boutique",
    errSize: "Veuillez choisir une taille disponible",
    errFields: "Veuillez remplir tous les champs requis",
    trust1Title: "Livraison 58 Wilayas",
    trust1Sub: "À domicile ou en Stop Desk",
    trust2Title: "Paiement à la livraison",
    trust2Sub: "Commandez en toute confiance",
    trust3Title: "Qualité & Emballage Luxe",
    trust3Sub: "Contrôle minutieux de chaque pièce",
    footerSub: "Algérie — Livraison nationale",
    currency: "DA"
  },
  en: {
    marquee: "WELCOME TO CLOTHY STORE  •  WHERE ELEGANCE MEETS LUXURY  •  EXCLUSIVE DESIGNS  •  CRAFTED FOR YOU",
    heroTitle: "Luxury in Every Detail",
    heroSubtitle: "Curated statement pieces crafted for timeless presence and everyday refinement.",
    heroCta: "Explore Collection",
    all: "All",
    pieces: "pieces",
    emptyCat: "No pieces in this category yet",
    noImage: "No image",
    featured: "FEATURED",
    soldOutMsg: "Sold Out — Unavailable",
    chooseSize: "Select Size",
    qty: "Quantity",
    fullName: "Full Name",
    phone: "Phone Number",
    commune: "City / Address",
    homeDelivery: "Home Delivery",
    deskDelivery: "Pickup Desk (Stop Desk)",
    confirmOrder: "Place Order",
    submitting: "Confirming order...",
    orderSuccess: "Order confirmed successfully!",
    orderCode: "Order Code",
    totalCod: "Cash on Delivery Total",
    backToStore: "Back to Store",
    errSize: "Please select an available size",
    errFields: "Please fill in all required fields",
    trust1Title: "58 Wilayas Delivery",
    trust1Sub: "To your door or pickup desk",
    trust2Title: "Cash on Delivery",
    trust2Sub: "Order with complete peace of mind",
    trust3Title: "Luxury Packaging",
    trust3Sub: "Inspected before dispatch",
    footerSub: "Algeria — Nationwide Delivery",
    currency: "DZD"
  },
  es: {
    marquee: "BIENVENIDO A CLOTHY STORE  •  DONDE LA ELEGANCIA SE UNE AL LUJO  •  DISEÑOS EXCLUSIVOS",
    heroTitle: "Lujo en Cada Detalle",
    heroSubtitle: "Prendas seleccionadas con precisión para un estilo inolvidable y sofisticado.",
    heroCta: "Explorar Colección",
    all: "Todo",
    pieces: "piezas",
    emptyCat: "No hay piezas en esta categoría aún",
    noImage: "Sin imagen",
    featured: "DESTACADO",
    soldOutMsg: "Agotado — SOLD OUT",
    chooseSize: "Elige tu talla",
    qty: "Cantidad",
    fullName: "Nombre completo",
    phone: "Teléfono",
    commune: "Ciudad / Dirección",
    homeDelivery: "Entrega a domicilio",
    deskDelivery: "Punto de recogida",
    confirmOrder: "Confirmar Pedido",
    submitting: "Confirmando...",
    orderSuccess: "¡Pedido confirmado con éxito!",
    orderCode: "Código",
    totalCod: "Total contra reembolso",
    backToStore: "Volver a la tienda",
    errSize: "Por favor selecciona una talla disponible",
    errFields: "Por favor completa todos los campos",
    trust1Title: "Envío a 58 Wilayas",
    trust1Sub: "A domicilio o punto de recogida",
    trust2Title: "Pago contra reembolso",
    trust2Sub: "Compra con total confianza",
    trust3Title: "Calidad Premium",
    trust3Sub: "Revisión cuidadosa de cada prenda",
    footerSub: "Argelia — Envío nacional",
    currency: "DZD"
  },
  ru: {
    marquee: "ДОБРО ПОЖАЛОВАТЬ В CLOTHY STORE  •  ЭЛЕГАНТНОСТЬ И РОСКОШЬ  •  ЭКСКЛЮЗИВНЫЙ ДИЗАЙН",
    heroTitle: "Роскошь в каждой детали",
    heroSubtitle: "Исключительные модели для безупречного образа и уверенности в себе.",
    heroCta: "Смотреть коллекцию",
    all: "Все",
    pieces: "мод.",
    emptyCat: "В этой категории пока нет товаров",
    noImage: "Нет фото",
    featured: "ИЗБРАННОЕ",
    soldOutMsg: "Нет в наличии — SOLD OUT",
    chooseSize: "Выберите размер",
    qty: "Количество",
    fullName: "Имя и фамилия",
    phone: "Номер телефона",
    commune: "Город / Адрес",
    homeDelivery: "Доставка на дом",
    deskDelivery: "Пункт выдачи",
    confirmOrder: "Оформить заказ",
    submitting: "Оформление...",
    orderSuccess: "Заказ успешно оформлен!",
    orderCode: "Номер заказа",
    totalCod: "Оплата при получении",
    backToStore: "Вернуться в магазин",
    errSize: "Выберите доступный размер",
    errFields: "Заполните все обязательные поля",
    trust1Title: "Доставка в 58 вилайетов",
    trust1Sub: "До двери или в пункт выдачи",
    trust2Title: "Оплата при получении",
    trust2Sub: "Безопасный заказ без предоплаты",
    trust3Title: "Премиальное качество",
    trust3Sub: "Тщательная проверка перед отправкой",
    footerSub: "Алжир — Доставка по всей стране",
    currency: "DZD"
  },
  ko: {
    marquee: "CLOTHY STORE에 오신 것을 환영합니다  •  우아함과 럭셔리의 만남  •  익스클루시브 디자인",
    heroTitle: "모든 디테일에 담긴 럭셔리",
    heroSubtitle: "시대를 초월한 존재감과 세련미를 위해 엄선된 컬렉션.",
    heroCta: "컬렉션 보기",
    all: "전체",
    pieces: "개",
    emptyCat: "이 카테고리에 상품이 없습니다",
    noImage: "이미지 없음",
    featured: "추천 상품",
    soldOutMsg: "품절 — SOLD OUT",
    chooseSize: "사이즈 선택",
    qty: "수량",
    fullName: "성함",
    phone: "전화번호",
    commune: "도시 / 주소",
    homeDelivery: "자택 배송",
    deskDelivery: "픽업 지점 (Stop Desk)",
    confirmOrder: "주문 확정",
    submitting: "주문 처리 중...",
    orderSuccess: "주문이 성공적으로 완료되었습니다!",
    orderCode: "주문 번호",
    totalCod: "착불 결제 금액",
    backToStore: "스토어로 돌아가기",
    errSize: "구매 가능한 사이즈를 선택해주세요",
    errFields: "필수 정보를 모두 입력해주세요",
    trust1Title: "58개 지역 배송",
    trust1Sub: "문 앞 또는 픽업 지점 배송",
    trust2Title: "수령 시 결제",
    trust2Sub: "안심하고 주문하세요",
    trust3Title: "럭셔리 패키징",
    trust3Sub: "발송 전 꼼꼼한 검수",
    footerSub: "알제리 전국 배송",
    currency: "DZD"
  },
  zh: {
    marquee: "欢迎来到 CLOTHY STORE  •  优雅与奢华的融合  •  独家设计  •  非凡品质",
    heroTitle: "细节之处尽显奢华",
    heroSubtitle: "精心甄选的潮流单品，为您打造非凡气场与隽永格调。",
    heroCta: "探索系列",
    all: "全部",
    pieces: "件",
    emptyCat: "该分类暂无商品",
    noImage: "暂无图片",
    featured: "精选单品",
    soldOutMsg: "已售罄 — SOLD OUT",
    chooseSize: "选择尺码",
    qty: "数量",
    fullName: "姓名",
    phone: "联系电话",
    commune: "城市 / 地址",
    homeDelivery: "送货上门",
    deskDelivery: "自提点 (Stop Desk)",
    confirmOrder: "确认订单",
    submitting: "正在提交...",
    orderSuccess: "订单提交成功！",
    orderCode: "订单编号",
    totalCod: "货到付款总额",
    backToStore: "返回商店",
    errSize: "请选择有货的尺码",
    errFields: "请填写所有必填信息",
    trust1Title: "覆盖58省配送",
    trust1Sub: "送货上门或自提点取货",
    trust2Title: "货到付款",
    trust2Sub: "放心下单，收货后付款",
    trust3Title: "奢华包装与品控",
    trust3Sub: "发货前严格质检",
    footerSub: "阿尔及利亚全境配送",
    currency: "DZD"
  }
};
