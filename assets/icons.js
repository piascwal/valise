/* ============================================================
   Valise — jeu d'icônes dessiné pour l'application
   ============================================================
   Grille de 24, trait arrondi de 1,6. Chaque icône est une liste
   de tracés ; un tracé préfixé par « ~ » est un aplat de couleur
   (variable CSS --tint) posé sous le trait.
   ============================================================ */
(function () {
  const c = (x, y, r) => 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0z';
  const box = (x, y, w, h, r) => 'M' + (x + r) + ' ' + y + 'h' + (w - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + r + 'v' + (h - 2 * r)
    + 'a' + r + ' ' + r + ' 0 0 1 ' + -r + ' ' + r + 'h' + -(w - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + -r + ' ' + -r + 'v' + -(h - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + -r + 'z';
  const both = (d) => ['~' + d, d];

  const TEE = 'M8.6 4 3.5 6.6 5 11.2l2.4-.7V20h9.2v-9.5l2.4.7 1.5-4.6L15.4 4a3.5 3.5 0 0 1-6.8 0z';
  const SNEAKER = 'M3 8.2v8.3A1.5 1.5 0 0 0 4.5 18h15a1.5 1.5 0 0 0 1.5-1.5c0-2-1.6-2.8-3.6-3.2-2.2-.5-3.6-2-4.6-4.3L11.6 7 8.3 9.4C6.2 9.7 4.4 9.2 3 8.2z';
  const BOTTLE = 'M9 9.5h6a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-7.5a2 2 0 0 1 2-2z';
  const BOOT = 'M7 3h7v8.2c0 1.3.8 2 2.2 2.5l2.3.8A3 3 0 0 1 20.5 17.3V19H6v-6.5L7 9z';
  const DROP = 'M12 3.5c3.4 4 5.5 6.9 5.5 10a5.5 5.5 0 0 1-11 0c0-3.1 2.1-6 5.5-10z';
  const HOUSE = 'M4 11 12 4l8 7v8.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z';
  const CAR = 'M3 16.5v-3.2a2 2 0 0 1 1.6-2l1.9-4.2A2 2 0 0 1 8.3 6h7.4a2 2 0 0 1 1.8 1.1l1.9 4.2a2 2 0 0 1 1.6 2v3.2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z';

  const ICONS = {
    /* --- Marque et interface --- */
    valise: [...both(box(4, 7, 16, 12.5, 2.5)), 'M9 7V5.2A1.7 1.7 0 0 1 10.7 3.5h2.6A1.7 1.7 0 0 1 15 5.2V7', 'M8.5 7v12.5M15.5 7v12.5', 'M7 19.5v1.5M17 19.5v1.5'],
    search: [c(10.5, 10.5, 6), 'm15 15 5.5 5.5'],
    plus: ['M12 5v14M5 12h14'],
    minus: ['M5 12h14'],
    close: ['m6 6 12 12M18 6 6 18'],
    check: ['m5 12.5 4.5 4.5L19 7.5'],
    back: ['M19 12H5M11 6l-6 6 6 6'],
    next: ['M5 12h14M13 6l6 6-6 6'],
    chevron: ['m6 9.5 6 6 6-6'],
    more: [c(5.5, 12, .9), c(12, 12, .9), c(18.5, 12, .9)],
    menu: ['M4 8h16M4 16h10'],
    trash: ['M4.5 7h15M9.5 7V4.5h5V7', ...both('M6.5 7h11l-.8 12a1.5 1.5 0 0 1-1.5 1.4H8.8A1.5 1.5 0 0 1 7.3 19z'), 'M10.3 11v5.5M13.7 11v5.5'],
    skip: [c(12, 12, 8), 'M6.5 17.5l11-11'],
    undo: ['M8.5 5 4.5 9l4 4', 'M4.5 9h9.5a5.5 5.5 0 0 1 0 11H9'],
    sliders: ['M4 8h8M17 8h3M4 16h3M12 16h8', ...both(c(14.5, 8, 2.3)), ...both(c(9.5, 16, 2.3))],
    rows: [box(4, 5, 4, 4, 1), box(4, 15, 4, 4, 1), 'M12 7h8M12 17h8'],
    tiles: [box(4, 4, 6.5, 6.5, 1.5), box(13.5, 4, 6.5, 6.5, 1.5), box(4, 13.5, 6.5, 6.5, 1.5), box(13.5, 13.5, 6.5, 6.5, 1.5)],
    cards: ['M8 4.5h9a3 3 0 0 1 3 3v9', ...both(box(4, 8, 12, 12, 2.2))],
    bookmark: both('M7 4h10a1 1 0 0 1 1 1v15l-6-4.2L6 20V5a1 1 0 0 1 1-1z'),
    pin: ['~M9 4h6l-.7 6 3.2 3.5h-11L9.7 10z', 'M9 4h6l-.7 6 3.2 3.5h-11L9.7 10zM12 13.5V20.5'],
    target: [c(12, 12, 8), '~' + c(12, 12, 3.5), c(12, 12, 3.5)],
    share: ['M12 15V4M8 7.5 12 3.5l4 4', 'M7 11H5.5v9h13v-9H17'],
    download: ['M12 4v11M8 11.5l4 4 4-4', 'M5 20h14'],
    print: ['M7 9V4h10v5', ...both(box(3.5, 9, 17, 8, 2)), '~M7 14h10v6.5H7z', 'M7 14h10v6.5H7z'],
    copy: [...both(box(8.5, 8.5, 11, 11.5, 2)), 'M15.5 8.5V6a2 2 0 0 0-2-2H6.5a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2'],
    link: ['M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1', 'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'],
    file: [...both('M6.5 3.5h7l4.5 4.5v12.5h-11.5z'), 'M13.5 3.5V8H18', 'M9.5 12.5h5M9.5 16h5'],
    table: [...both(box(4, 5, 16, 14, 2)), 'M4 10h16M4 14.5h16M10 10v9'],
    refresh: ['M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9', 'M19.5 4.5V9H15'],

    /* --- Moments --- */
    calendar: [...both(box(4, 5.5, 16, 14.5, 2.2)), 'M4 10h16M8.5 3.5v4M15.5 3.5v4', 'm9.5 15 1.8 1.8 3.4-3.6'],
    moon: both('M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z'),
    sunrise: ['~M6.5 17a5.5 5.5 0 0 1 11 0z', 'M6.5 17a5.5 5.5 0 0 1 11 0', 'M3 17h18M7 20.5h10M12 8V5M5.6 10.6 3.9 8.9M18.4 10.6l1.7-1.7'],

    /* --- Voyageurs --- */
    adult: ['~M5 20.5a7 7 0 0 1 14 0z', c(12, 8, 4), 'M5 20.5a7 7 0 0 1 14 0z'],
    child: ['~M7 20.5a5 5 0 0 1 10 0z', c(12, 11, 3.7), 'M7 20.5a5 5 0 0 1 10 0z', 'M8.6 9.3C9 6.5 10.5 5 13.5 4.5'],
    baby: [...both(c(12, 12.5, 7.5)), 'M12 5c-.3-1.5.8-2.3 1.8-1.7M9.2 11.8v.1M14.8 11.8v.1M9.5 15.2a3.7 3.7 0 0 0 5 0'],

    /* --- Types de voyage, transports, activités --- */
    wave: ['~M3 13c2 0 2.5-1.5 4.5-1.5S10 13 12 13s2.5-1.5 4.5-1.5S19 13 21 13v7H3z', 'M3 13c2 0 2.5-1.5 4.5-1.5S10 13 12 13s2.5-1.5 4.5-1.5S19 13 21 13M3 18c2 0 2.5-1.5 4.5-1.5S10 18 12 18s2.5-1.5 4.5-1.5S19 18 21 18', c(16, 6.5, 2.3)],
    mountain: ['~M2.5 19.5 9.5 6l4 7 2-3 6 9.5z', 'M2.5 19.5 9.5 6l4 7 2-3 6 9.5z', 'm7 10.8 2.5 1.7 2.4-1.8'],
    city: [...both('M4 20.5V9.5h6v11z'), 'M10 20.5V4h9v16.5M2.5 20.5h19M13 8h.1M16 8h.1M13 12h.1M16 12h.1M13 16h.1M16 16h.1M7 13h.1M7 16.5h.1'],
    field: ['~M3 14c5-2.5 11-2.5 18 0v6H3z', 'M3 14c5-2.5 11-2.5 18 0M6 20l3-7.5M18 20l-3-7.5M12 20v-7.8', 'M17 9.3V7', '~' + c(17, 5.2, 2.3), c(17, 5.2, 2.3)],
    road: ['~M9 4h6l5 16H4z', 'M9 4 4 20M15 4l5 16M12 5v2.5M12 11v2.5M12 17v3'],
    car: [...both(CAR), 'M5 11.5h14M6.5 17.5V19M17.5 17.5V19M6.8 14.3h1.2M16 14.3h1.2'],
    plane: both('M10.5 9.5V5a1.5 1.5 0 0 1 3 0v4.5l7 4.5v2l-7-2v4l2 1.5V21L12 20l-3.5 1v-1.5l2-1.5v-4l-7 2v-2z'),
    train: [...both(box(5.5, 3.5, 13, 14, 3)), 'M5.5 11h13M12 3.5V11M9 14.3h.1M15 14.3h.1M8.5 17.5 6.5 21M15.5 17.5l2 3.5'],
    boat: ['~M3.5 14h17l-2.5 5H6z', 'M3.5 14h17l-2.5 5H6zM12 14V3.5l6 7.5h-6M12 6 7 11h5'],
    bus: [...both(box(4, 4.5, 16, 13, 2.5)), 'M4 11.5h16M9.3 4.5v7M14.7 4.5v7M7.3 14.5h.1M16.7 14.5h.1M7 17.5v2M17 17.5v2'],
    swim: [c(17, 8.5, 2), 'm5 13 5.5-3L8 6.5l4.5-2M10.5 10l4 3', 'M3 17.5c2 0 2.5-1.5 4.5-1.5s2.5 1.5 4.5 1.5 2.5-1.5 4.5-1.5 2.5 1.5 4.5 1.5'],
    bike: [...both(c(6, 16, 3.7)), ...both(c(18, 16, 3.7)), 'M6 16l3.5-7h6L18 16M9.5 9l3 7H6M12.5 16l3-7M14.5 6h2.5M8 7h3'],
    run: [c(14.5, 5, 1.8), 'M5.5 10.5 9 8l4 1.5-2.5 5 3.5 2.5V21M10.5 14.5 9 17.5H5M13 9.5l2 3h3.5'],
    glass: ['~M7.5 9h9L12 13.5z', 'M5.5 4.5h13L12 13.5zM12 13.5V20M8.5 20h7M8 8h8'],
    tent: ['~M12 5 21 19.5H3z', 'M12 5 21 19.5H3zM12 5 11 3.2M12 5l1-1.8M12 12l3.5 7.5h-7z'],
    fish: [...both('M3.5 12C6 8 9.5 6.5 12.5 6.5s5 2 6 3.5l2.5-2v8l-2.5-2c-1 1.5-3 3.5-6 3.5S6 16 3.5 12z'), 'M8 11.3v.1M12 9.5c1 1.5 1 3.5 0 5'],

    /* --- Pièces de la maison et thèmes --- */
    hanger: ['M12 9V7.9a2.2 2.2 0 1 0-2.2-2.2', ...both('M12 9l8.5 6.2a1.3 1.3 0 0 1-.8 2.3H4.3a1.3 1.3 0 0 1-.8-2.3z')],
    door: [...both('M6.5 20.5V4.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16'), 'M4 20.5h16M14 12.5v.1'],
    bath: ['~M3.5 12.5h17V15a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4z', 'M3 12.5h18M4 12.5V15a4 4 0 0 0 4 4h8a4 4 0 0 0 4-4v-2.5M7 19l-1 2M17 19l1 2M6.5 12.5V6A2.5 2.5 0 0 1 11 4.5M9.5 7 12.5 4.5'],
    sofa: ['~M5.5 12V8a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v4z', 'M5.5 11V8a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v3', 'M3 13a2 2 0 0 1 4 0v1.5h10V13a2 2 0 0 1 4 0v4.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM5.5 18.5v2M18.5 18.5v2'],
    pot: ['~M5 10.5h14V17a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z', 'M4 10.5h16M5 10.5V17a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-6.5M5 13.5H3M19 13.5h2M9 7.5c-1-1.3 1-2 0-3.5M14 7.5c-1-1.3 1-2 0-3.5'],
    garage: ['~M6.5 11h11v9.5h-11z', 'M3.5 20.5V9.5L12 4l8.5 5.5v11M6.5 20.5V11h11v9.5M6.5 14h11M6.5 17.2h11M2.5 20.5h19'],
    house: [...both(HOUSE), 'M10 20.5v-6h4v6'],
    star: both('m12 4 2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8L7 19l1.1-5.5L4 9.7 9.6 9z'),
    paw: ['~M12 12.5c2.5 0 4.5 2.5 4.5 4.7 0 1.9-1.5 2.6-2.7 2.3-1.2-.3-2.4-.3-3.6 0-1.2.3-2.7-.4-2.7-2.3 0-2.2 2-4.7 4.5-4.7z', 'M12 12.5c2.5 0 4.5 2.5 4.5 4.7 0 1.9-1.5 2.6-2.7 2.3-1.2-.3-2.4-.3-3.6 0-1.2.3-2.7-.4-2.7-2.3 0-2.2 2-4.7 4.5-4.7z', c(5.5, 11, 1.5), c(9.5, 6.8, 1.6), c(14.5, 6.8, 1.6), c(18.5, 11, 1.5)],

    /* --- Papiers --- */
    passport: [...both(box(5, 3, 14, 18, 2)), c(12, 10, 3.3), 'M8.7 10h6.6M12 6.7c-1.5 2-1.5 4.6 0 6.6 1.5-2 1.5-4.6 0-6.6M9 17h6'],
    idcard: [...both(box(3, 5.5, 18, 13, 2)), c(8.5, 11, 2), 'M5.7 15.7a3 3 0 0 1 5.6 0M14 10h4M14 13.5h4'],
    card: [...both(box(3, 5.5, 18, 13, 2)), 'M3 10h18M6.5 15h4'],
    cash: [...both(box(3, 7, 18, 10, 1.5)), c(12, 12, 2.3), 'M6 10v4M18 10v4'],
    ticket: [...both('M3.5 7h17v3.3a1.8 1.8 0 0 0 0 3.5V17h-17v-3.2a1.8 1.8 0 0 0 0-3.5z'), 'M14.5 7v2M14.5 11v2M14.5 15v2'],
    shield: [...both('M12 3.5 19 6v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z'), 'm9 12 2.2 2.2L15.3 10'],
    book: [...both('M5 5.5A2 2 0 0 1 7 3.5h12v14H7a2 2 0 0 0-2 2z'), 'M5 19.5a1.5 1.5 0 0 0 1.5 1.5H19v-3.5M9 7.5h6'],
    pen: [...both('M4.5 19.5 6 14.5 16 4.5l3.5 3.5-10 10z'), 'M13.5 7l3.5 3.5'],

    /* --- Vêtements et chaussures --- */
    tshirt: both(TEE),
    briefs: [...both('M3.5 6.5h17V10c-3.5.3-5.5 3-5.8 7.5H9.3C9 13 7 10.3 3.5 10z'), 'M3.5 9h17'],
    socks: [...both('M9 3.5h6v9l-4.6 6.3a3.2 3.2 0 0 1-5.2-3.7L9 10z'), 'M9 6.5h6M18.5 6v7.5L14 19.6a3.2 3.2 0 0 1-2.5 1.3'],
    trousers: [...both('M7 3.5h10l1.5 17h-4.7L12 9.5l-1.8 11H5.5z'), 'M6.8 6.5h10.4'],
    shorts: [...both('M5.5 5.5h13l2 12.5h-6.7L12 12l-1.8 6H3.5z'), 'M5.2 8.5h13.6'],
    dress: [...both('M8.5 3.5 9 7l3 1.5L15 7l.5-3.5L16.5 9l-1.7 3 4.2 8.5H5L9.2 12 7.5 9z'), 'M9.2 12h5.6'],
    sweater: [...both('M8.5 4 5 6 3 18h3.5L7.5 12v8h9v-8l1 6H21L19 6l-3.5-2a3.5 3.5 0 0 1-7 0z'), 'M7.5 17h9'],
    coat: [...both('M8.5 3.5 5 5.5 3 17h3.5l.7-4v7.5h9.6V13l.7 4H21L19 5.5l-3.5-2L12 7z'), 'M12 7v13.5M14 11.5h.1M14 15h.1'],
    pyjama: [...both(TEE), 'M13.7 14.8a2.7 2.7 0 1 1-2.6-3.9 2.2 2.2 0 0 0 2.6 3.9z'],
    belt: [...both('M3 9.5h18v5H3z'), box(7, 7.5, 7, 9, 1.5), 'M10.5 12h5M18 12h.1'],
    beanie: ['~M5 15a7 7 0 0 1 14 0z', 'M5 15a7 7 0 0 1 14 0', box(4, 15, 16, 4.5, 1.5), c(12, 6, 1.8), 'M8.5 15v4.5M12 15v4.5M15.5 15v4.5'],
    cap: [...both('M4 14.5a7.5 7.5 0 0 1 15 0'), 'M4 14.5c5-1.5 11-1.5 15.5.5 1.5.7 1.8 1.5 1.5 2.5-4-2-12-2.5-17-.5zM11.5 7V5.8'],
    sunglasses: [...both('M3 10h7.5v2.5a3.7 3.7 0 0 1-7.5 0z'), ...both('M13.5 10H21v2.5a3.7 3.7 0 0 1-7.5 0z'), 'M10.5 11a2 2 0 0 1 3 0M3 10l1.5-3M21 10l-1.5-3'],
    sneaker: [...both(SNEAKER), 'M3 15h17.8M12.3 10.3l-1.8 1.1M13.7 12.3l-1.7 1.2'],
    sandal: [...both('M8 3.5c3 0 4.5 2 4 5.5-.3 2.5.8 4 1 7 .2 3-1.5 4.5-4 4.5s-4-1.7-4-4.5.8-4.5.3-7C4.8 5.7 5.5 3.5 8 3.5z'), 'M8.7 6.5 5.5 12M8.7 6.5l3.6 5M17 6c2 .5 2.5 2.5 2 5-.4 2 .5 3.5.5 5.5 0 2-1 3.2-2.8 3.5'],
    boot: [...both(BOOT), 'M6 16.5h14.3M10.5 6.5H14M10.5 9.5H14'],
    shoe: [...both('M3 9.5c1.5 1 3.3 1 5 0l2-1.5c1.5 3 4 4.5 7.5 5 2.2.4 3.5 1.3 3.5 3.5H3z'), 'M3 16.5V18h4v-1.5'],

    /* --- Salle de bain et santé --- */
    toothbrush: ['~M4 5.5h7V9H4z', 'M4 9h16a1.2 1.2 0 0 1 0 2.5H4zM4.5 9V5.5M7 9V5.5M9.5 9V5.5', 'M8 17.5h9M6 15.5h.1M20 15v.1'],
    tube: [...both('M7 3.5h10l-1.5 13h-7z'), 'M9 16.5h6V20H9zM7.3 6.5h9.4'],
    bottle: [...both(BOTTLE), 'M10 9.5V7h4v2.5M12 7V4.5h4M9.5 14.5h5'],
    spray: [...both(BOTTLE), 'M9.5 9.5V6h4v3.5M9.5 6V4.5h4M17 4.5h.1M19.5 3.5h.1M19.5 6h.1'],
    comb: [...both('M4 6.5h16v4.5H4z'), 'M5 11v6.5M8 11v6.5M11 11v6.5M14 11v6.5M17 11v6.5M19.5 11v6.5'],
    razor: [...both(box(5, 4, 14, 5, 1.5)), 'M7.5 6.5h9M12 9v3.5M10.7 12.5h2.6V20a1.3 1.3 0 0 1-2.6 0z'],
    lipstick: [...both('M9.5 10.5V6l5-2.5v7z'), 'M8.5 10.5h7V14h-7z', box(7.5, 14, 9, 6.5, 1)],
    towel: [...both('M7 5.5h12V18H7z'), 'M7 18V7a2 2 0 0 0-4 0v11h4M7 14.5h12M9 18v2.5M12 18v2.5M15 18v2.5M18 18v2.5'],
    scissors: [c(6.5, 17, 2.5), c(17.5, 17, 2.5), 'M8 15 17 4M16 15 7 4'],
    tissue: [...both('M4 11h16v8.5H4z'), 'M9 11c0-3 1-4.5 1-7 1.5 1.5 3.5 0 5 1.5-.5 2-.5 3.5 0 5.5'],
    drop: [...both(DROP), 'M9.3 14a2.7 2.7 0 0 0 2.7 2.7'],
    glasses: [...both(c(6.8, 13.5, 3.6)), ...both(c(17.2, 13.5, 3.6)), 'M10.4 13a2 2 0 0 1 3.2 0M3.3 12.5 5 6.5M20.7 12.5 19 6.5'],
    dryer: [...both('M4 8.5A4.5 4.5 0 0 1 8.5 4L20 6v5L8.5 13A4.5 4.5 0 0 1 4 8.5z'), 'M8 13l1 7h3.5l-.8-7.5M8.5 8.5h.1'],
    zipbag: [...both(box(4, 5, 16, 15, 2)), 'M4 8.5h16M9 17v-4.5h2V17zM13.5 17v-3h2v3zM14 5.5v3'],
    pill: [...both('M12.5 5.5a4.2 4.2 0 0 1 6 6l-7 7a4.2 4.2 0 0 1-6-6z'), 'm9 9 6 6'],
    bandage: [...both('M14 4.5a3.5 3.5 0 0 1 5.5 5.5L10 19.5A3.5 3.5 0 0 1 4.5 14z'), 'm9.3 9.3 5.4 5.4M12 10.3v.1M12 13.7v.1M10.3 12h.1M13.7 12h.1'],
    thermometer: [...both('M10 4.8a2 2 0 0 1 4 0v8.5a4 4 0 1 1-4 0z'), 'M12 8v8M16.5 6h2M16.5 9h2'],
    mosquito: ['~' + c(12, 12, 2.2), c(12, 12, 2.2), 'M12 14.2V20M10.3 10.5C7 5 3.5 6 4 8s3.5 3 6 3.2M13.7 10.5C17 5 20.5 6 20 8s-3.5 3-6 3.2M10.5 13.5 7 17M13.5 13.5 17 17M12 9.8V7'],
    sunscreen: [...both('M5 9h8v10a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 5 19z'), 'M7 9V6h4v3', c(17.5, 7, 2), 'M17.5 3v.5M17.5 10.5v.5M21 7h.5M20 4.5l.3-.3M20 9.5l.3.3M7.5 13.5h3'],
    earplug: [...both('M8 12c-2.5 0-4-1.5-4-4s1.5-4 4-4c3 0 5 2.5 8 2.5V9.5C13 9.5 11 12 8 12z'), 'M16 6h2.5v4H16M18.5 8c3 1 2 6-1 7s-5 3-4 5.5'],

    /* --- Électronique --- */
    phone: [...both(box(6.5, 2.5, 11, 19, 2.5)), 'M10.5 5h3M11 18.5h2'],
    plug: [...both('M7 9h10v3a5 5 0 0 1-10 0z'), 'M9.5 9V4.5M14.5 9V4.5M12 17v1.5a2.5 2.5 0 0 0 2.5 2.5H17'],
    battery: [...both(box(3, 7.5, 16, 9, 2)), 'M21 10.5v3M11.8 9.5 9.5 12.3h3l-2.3 2.7'],
    headphones: ['M4 15v-2.5a8 8 0 0 1 16 0V15', ...both(box(3.5, 13.5, 4, 6.5, 1.5)), ...both(box(16.5, 13.5, 4, 6.5, 1.5))],
    adapter: [...both(box(4, 4, 16, 16, 4)), 'M9.3 9.5v3M14.7 9.5v3M12 15.5v.5'],
    powerstrip: [...both(box(2.5, 8, 19, 8, 2.5)), c(7.5, 12, 1.7), c(12.5, 12, 1.7), 'M17 11v2'],
    camera: [...both('M4.5 7.5h3L9 5h6l1.5 2.5h3A1.5 1.5 0 0 1 21 9v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18V9a1.5 1.5 0 0 1 1.5-1.5z'), c(12, 13, 3.5)],
    laptop: [...both('M5 5.5h14v10H5z'), 'M2.5 15.5h19L20 19H4z'],
    tablet: [...both(box(5, 3, 14, 18, 2)), 'M8.5 7.5h7M8.5 10.5h7M8.5 13.5h4M11.5 18h1'],
    sim: [...both('M6 3.5h8l4 4v13H6z'), box(9, 11, 6, 6, 1), 'M12 11v6'],
    map: [...both('M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2z'), 'M9 4.5v13M15 6.5v13'],
    music: ['M8.5 17.5V6l10.5-2v11.5', ...both(c(6.2, 17.5, 2.3)), ...both(c(16.7, 15.5, 2.3))],

    /* --- Bébé et enfants --- */
    diaper: [...both('M3 6.5h18V11c-4 .5-6 3.5-6.5 7h-5C9 14.5 7 11.5 3 11z'), 'M3 9h4M17 9h4'],
    babybottle: [...both(box(7.5, 9.5, 9, 11.5, 2.5)), 'M7.5 9.5 8.5 7h7l1 2.5M10 7c0-2.5 1-2 1-3.5h2C13 5 14 4.5 14 7M7.5 13.5H11M7.5 16.5H11'],
    teddy: ['~' + c(12, 13, 6.5), c(12, 13, 6.5), c(6.7, 7, 2.3), c(17.3, 7, 2.3), 'M9.7 11.8v.1M14.3 11.8v.1M10.5 15.5a2 2 0 0 0 3 0M12 14.3v.5'],
    stroller: [...both('M4 11.5A7.5 7.5 0 0 1 11.5 4v7.5H19a6 6 0 0 1-6 5.5H9.5A5.5 5.5 0 0 1 4 11.5z'), 'M19 11.5V9a2 2 0 0 1 2-2', c(8, 19.5, 1.5), c(15, 19.5, 1.5)],
    carseat: [...both('M7 3.5h4.5A2.5 2.5 0 0 1 14 6v7h3a2.5 2.5 0 0 1 0 5H9.5A2.5 2.5 0 0 1 7 15.5z'), 'M8 18v2.5h10V18M7 9l7 4'],
    crib: ['~M4 9h16v8H4z', 'M4 5.5v15M20 5.5v15M4 9h16M4 17h16M8 9v8M12 9v8M16 9v8'],
    bib: [...both('M7.5 3.5C5 6 4.5 9 4.5 13a7.5 7.5 0 0 0 15 0c0-4-.5-7-3-9.5.5 4-1.5 6-4.5 6s-5-2-4.5-6z'), 'M10 15.5h4'],
    body: both('M8.5 4 4 6.5 5.5 11l2-.7v4.2c1.5 1 2.5 3 2.7 5h3.6c.2-2 1.2-4 2.7-5v-4.2l2 .7L20 6.5 15.5 4a3.5 3.5 0 0 1-7 0z'),
    blocks: [...both(box(3.5, 12.5, 8, 8, 1.2)), box(12.5, 12.5, 8, 8, 1.2), ...both('M12 3.5 16.5 11h-9z')],
    snack: [...both('M12 7.5c-2-2-7.5-1.5-7.5 4.5 0 5 3 8.5 5 8.5 1 0 1.5-.5 2.5-.5s1.5.5 2.5.5c2 0 5-3.5 5-8.5 0-6-5.5-6.5-7.5-4.5z'), 'M12 7.5c0-2.5 1-3.5 3-4'],
    nightlight: [...both('M7.5 11a4.5 4.5 0 1 1 7 3.7V17h-5v-2.3A4.5 4.5 0 0 1 7.5 11z'), 'M9.5 20h5M12 3.5v.5M4.5 11H5M19 11h.5M6 5.5l.4.4M18 5.5l-.4.4'],

    /* --- Plage, montagne, neige, camping --- */
    swimsuit: [...both('M8 3.5V8c0 2-1 2.5-1 5 2.5 1 3.5 3.5 4 7h2c.5-3.5 1.5-6 4-7 0-2.5-1-3-1-5V3.5C15.5 7 14 8.5 12 8.5S8.5 7 8 3.5z'), 'M7.7 11h8.6'],
    parasol: [...both('M3 12a9 9 0 0 1 18 0z'), 'M12 3v18M8 12c0-4 1.5-7.5 4-9M16 12c0-4-1.5-7.5-4-9'],
    bucket: [...both('M6 10h12l-1.5 10h-9z'), 'M5 10h14M6.5 10a5.5 5.5 0 0 1 11 0'],
    snorkel: [...both('M3 7h12.5v4a3 3 0 0 1-5.2 2h-2A3 3 0 0 1 3 11z'), 'M15.5 9H17M20 3.5V15a4.5 4.5 0 0 1-4.5 4.5H12M8 17.5h3v3.5H8z'],
    backpack: [...both('M6 11a6 6 0 0 1 12 0v8a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19z'), 'M9.5 5.5V4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.5M9 20.5V15h6v5.5M9.5 10.5h5M6 13H4v5h2M18 13h2v5h-2'],
    flask: [...both(box(7.5, 7.5, 9, 13.5, 2.5)), 'M9.5 7.5V4.5h5v3M7.5 12h9M14.5 5.5H17'],
    poles: ['M7 3.5 5 20.5M17 3.5l2 17M5.7 3.5h2.6M15.7 3.5h2.6M3.5 17.5h3.8M16.7 17.5h3.8'],
    torch: [...both('M4 9h8.5v6H4z'), 'M12.5 9 16 6.5v11L12.5 15M19 12h2.5M18.8 8l1.7-1M18.8 16l1.7 1M7.5 12h.1'],
    binoculars: [...both('M4 19.5V13L6.5 5.5H10v14z'), ...both('M20 19.5V13l-2.5-7.5H14v14z'), 'M10 10h4M4 15.5h6M14 15.5h6'],
    skis: ['M8 3.5v14a3 3 0 0 1-3 3M12 3.5v14a3 3 0 0 1-3 3', '~M6.5 9H13v4H6.5z', 'M6.5 9H13v4H6.5zM18 3.5v17M16.5 18h3M17 3.5h2'],
    helmet: [...both('M4 15a8 8 0 0 1 16 0v1.5H4z'), 'M12 7v5M8.5 8.5 9.5 12M15.5 8.5l-1 3.5M7 16.5l2 4h6l2-4'],
    goggles: [...both('M5.5 7.5h13A2.5 2.5 0 0 1 21 10v3a3.5 3.5 0 0 1-3.5 3.5c-2.5 0-3.5-2-5.5-2s-3 2-5.5 2A3.5 3.5 0 0 1 3 13v-3a2.5 2.5 0 0 1 2.5-2.5z'), 'm7 12 2.5-2'],
    gloves: [...both('M8 20.5V14l-3.2-3a1.5 1.5 0 0 1 2.2-2L8 9.8V6a1.3 1.3 0 0 1 2.6 0 1.3 1.3 0 0 1 2.7-.8A1.3 1.3 0 0 1 16 6a1.3 1.3 0 0 1 2 1v6.5a4 4 0 0 1-1 2.5v4.5z'), 'M8 17.5h9M10.6 6v4.5M13.3 5.5v5M16 6.5v4'],
    sledge: ['~M4 9h14v3H4z', 'M4 9h14v3H4zM7 12v5M15 12v5M3 17h15a3.5 3.5 0 0 0 3-5'],
    chain: [box(3, 9, 8, 6, 3), ...both(box(13, 9, 8, 6, 3)), 'M8.5 12h7'],
    sleepbag: [...both('M8 3.5h8a2 2 0 0 1 2 2V18a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 6 18V5.5a2 2 0 0 1 2-2z'), 'M6 10h12M12 10v7', box(9, 5.5, 6, 2.5, 1)],
    pillow: [...both('M5 6.5c4 1.2 10 1.2 14 0 2 2 1 4 1 5.5s1 3.5-1 5.5c-4-1.2-10-1.2-14 0-2-2-1-4-1-5.5s-1-3.5 1-5.5z')],
    stove: ['~M6 14h12v6H6z', 'M6 14h12v6H6zM4.5 14h15M12 11.5c-2 0-3-1.2-3-2.7C9 6.5 11.5 6 11.5 3.5c2 1 3.5 3 3.5 5.2 0 1.6-1 2.8-3 2.8zM9.5 17h.1M14.5 17h.1'],
    lantern: [...both('M8 9h8v8.5H8z'), 'M7 9h10M7 17.5h10V20H7zM9.5 9V7h5v2M8.5 7a3.5 3.5 0 0 1 7 0M12 11.5V15'],
    chair: ['~M6 11h12v2.5H6z', 'M6 11h12v2.5H6zM7 11V4h10v7M7 13.5 5.5 20.5M17 13.5l1.5 7M7 7.5h10'],
    cooler: [...both('M4 11h16v8.5H4z'), 'M3 8h18v3H3zM8 8l1-3.5h6L16 8M12 13.5v3.5M10.5 14.4l3 1.7M13.5 14.4l-3 1.7'],

    /* --- Route, cuisine, loisirs --- */
    triangle: [...both('M12 4 21 19.5H3z'), 'M12 9.5v4.5M12 16.8v.1'],
    wrench: both('M19.5 8.5a4.5 4.5 0 0 1-6 4.2l-6 6.3a2.1 2.1 0 0 1-3-3l6.3-6a4.5 4.5 0 0 1 5.7-5.7L14 7l.5 2.5L17 10z'),
    cup: [...both('M5 8.5h11V16a3.5 3.5 0 0 1-3.5 3.5h-4A3.5 3.5 0 0 1 5 16z'), 'M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 5.5V4M12 5.5V4'],
    cutlery: ['M7 3.5v17M4.5 3.5V8a2.5 2.5 0 0 0 5 0V3.5', ...both('M17 13.5h-2.5c0-4.5.5-8 2.5-10z'), 'M17 3.5v17'],
    sandwich: ['~M3.5 13h17v3h-17z', 'M4 10.5C4 7 7.5 5 12 5s8 2 8 5.5zM3.5 13c1.5 0 1.5 1.2 3 1.2s1.5-1.2 3-1.2 1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2 1-.9 2-1.2M4.5 17h15v1a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18z'],
    knife: [...both('M4 16.5 15.5 4.5c2.5 2 2 5.5-.5 8l-3 3z'), 'm12 15.5-4.5 4.5L4 16.5'],
    salt: [...both('M7.5 9.5h9l1 11h-11z'), 'M8 9.5V7a4 4 0 0 1 8 0v2.5M10.5 6.5h.1M13.5 6.5h.1M12 13.5v3'],
    corkscrew: [...both(box(5, 4, 14, 3.5, 1.7)), 'M12 7.5V11c3 .3 3 2 0 2.3-3 .3-3 2 0 2.3 3 .3 3 2 0 2.3V21'],
    roll: [...both('M8 4.5h8v15H8z'), 'M8 4.5c0-1 8-1 8 0M8 19.5c0 1 8 1 8 0M10.5 4.5h3M16 8h3.5v9H16M16 12.5h3.5'],
    dice: [...both(box(4, 4, 16, 16, 3.5)), 'M8.5 8.5h.1M15.5 8.5h.1M12 12h.1M8.5 15.5h.1M15.5 15.5h.1'],
    tote: [...both('M5 9h14l1 11.5H4z'), 'M8.5 12V7a3.5 3.5 0 0 1 7 0v5'],
    umbrella: [...both('M3.5 12.5a8.5 8.5 0 0 1 17 0c-1.5-1.3-3-1.3-4.3 0-1.2-1.3-3-1.3-4.2 0-1.2-1.3-3-1.3-4.2 0-1.3-1.3-2.8-1.3-4.3 0z'), 'M12 4V2.8M12 12.5v6a2 2 0 0 1-4 0'],
    padlock: [...both(box(5.5, 10.5, 13, 10, 2)), 'M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3M12 14.5v2'],
    tag: [...both('M4 12.5V5.5A1.5 1.5 0 0 1 5.5 4h7L20 11.5a1.5 1.5 0 0 1 0 2.1L13.6 20a1.5 1.5 0 0 1-2.1 0z'), c(8.5, 8.5, 1.3)],
    scale: [...both(box(4, 5, 16, 15, 2.5)), 'M8 11.5a4 4 0 0 1 8 0zM12 11.5l1.3-2'],
    cubes: [...both(box(4, 4, 16, 7, 1.5)), box(4, 13, 9, 7, 1.5), ...both(box(15, 13, 5, 7, 1.5)), 'M7 6.5h10M6.5 15.5H11'],
    sleepmask: [...both('M4.5 8.5h15A1.5 1.5 0 0 1 21 10v2a4 4 0 0 1-4 4c-2.5 0-3-2-5-2s-2.5 2-5 2a4 4 0 0 1-4-4v-2a1.5 1.5 0 0 1 1.5-1.5z'), 'M6.5 11.5a2 2 0 0 0 3 0M14.5 11.5a2 2 0 0 0 3 0'],
    neckpillow: both('M7 20c-2.5-1.5-4-4.5-4-8a9 8.5 0 0 1 18 0c0 3.5-1.5 6.5-4 8-1.5 1-3.5-.5-3-2.5.3-1.5 1.5-2.5 1.5-5a3.5 3.5 0 0 0-7 0c0 2.5 1.2 3.5 1.5 5 .5 2-1.5 3.5-3 2.5z'),

    /* --- Animaux et maison --- */
    bowl: [...both('M5.5 11h13l2 8h-17z'), 'M5 11h14M8.5 8.5c0-2 1.5-3 3.5-3s3.5 1 3.5 3M10 15h4'],
    leash: ['~' + c(15.5, 15.5, 4.5), c(15.5, 15.5, 4.5), 'M12 12.5 5 5.5M5 5.5c-1.5 2-1 4 .5 5M15.5 20v1.5'],
    bin: [...both('M5.5 8h13l-1 11.5a1.5 1.5 0 0 1-1.5 1.3H8a1.5 1.5 0 0 1-1.5-1.3z'), 'M4 8h16M7 8l1-3.5h8L17 8'],
    fridge: [...both(box(6, 3, 12, 18, 2)), 'M6 9.5h12M9 5.5v1.5M9 12.5v3'],
    plant: ['~M7 14h10l-1.5 6.5h-7z', 'M7 14h10l-1.5 6.5h-7zM12 14V8M12 9.5C8.5 9.5 6.5 7.5 6.5 4 10 4 12 6 12 9.5zM12 11c0-3 1.5-5 5.5-5 0 3.5-2 5-5.5 5z'],
    shutters: [...both('M4 4.5h5v15H4z'), ...both('M15 4.5h5v15h-5z'), 'M9 4.5h6v15H9M4 8.2h5M4 12h5M4 15.8h5M15 8.2h5M15 12h5M15 15.8h5'],
    tap: [...both('M4 10h9a5 5 0 0 1 5 5v1h-4v-.5A1.5 1.5 0 0 0 12.5 14H4z'), 'M9 10V6.5M6 6.5h6M16 18.5v.8M16 21.3v.1'],
    dial: [...both(c(12, 12, 8)), 'M12 12l3-4M7 12h.1M8.5 8.5h.1M12 7h.1M17 12h.1M9 17h6'],
    key: [...both(c(8, 8, 4)), 'm11 11 8.5 8.5M16 16l2.5-2.5M13.5 13.5l2-2'],
    mail: [...both(box(3, 5.5, 18, 13, 2)), 'm3.5 7 8.5 6.5L20.5 7']
  };

  /* Icône de chaque article du catalogue ; à défaut, celle de sa catégorie. */
  const BY_ITEM = {
    idcard: 'cni permis permis-intl carte-vitale ceam', passport: 'passeport passeport-animal visa', shield: 'assurance-voyage couverture-survie',
    ticket: 'billets forfait billets-festival', file: 'resa-hebergement ordonnances', car: 'carte-grise support-tel-voiture', card: 'cb cb-secours carte-fidelite cash-festival',
    cash: 'especes devises', copy: 'copies', phone: 'contacts-urgence telephone', book: 'livret-famille carnet-sante vaccins livre livres-enfant guide',
    tshirt: 'tshirt tenue-sport lycra', briefs: 'sous-vetements', socks: 'chaussettes chaussettes-ski', trousers: 'pantalon jean', shorts: 'short', dress: 'robe tenue-chic',
    sweater: 'pull polaire thermique', coat: 'veste-legere manteau impermeable combinaison', pyjama: 'pyjama pyjama-bebe', belt: 'ceinture', beanie: 'echarpe',
    cap: 'casquette', sunglasses: 'lunettes-soleil', tote: 'sac-linge-sale sac-course', sneaker: 'baskets', sandal: 'tongs sandales chaussons-eau',
    boot: 'chaussures-rando apres-ski guetres', shoe: 'chaussures-ville chaussons', toothbrush: 'brosse-dents', tube: 'dentifrice liniment', bottle: 'gel-douche shampoing creme-visage baignoire-bebe goupillon',
    spray: 'deodorant gel-hydro', comb: 'brosse-cheveux', razor: 'rasoir', lipstick: 'maquillage stick-levres', towel: 'serviette serviette-microfibre serviette-plage pareo paréo tapis-langer',
    scissors: 'coupe-ongles', tissue: 'mouchoirs lingettes lingettes-bebe', drop: 'protections serum-phy', zipbag: 'trousse-liquides sac-vomi sac-etanche', glasses: 'lentilles', dryer: 'seche-cheveux',
    pill: 'antidouleur anti-diarrheique mal-transports doliprane-bebe antiparasitaire', bandage: 'pansements', mosquito: 'anti-moustique apres-piqure moustiquaire-poussette', sunscreen: 'creme-solaire apres-soleil', thermometer: 'thermometre',
    earplug: 'bouchons-oreilles', plug: 'chargeur-tel charge-appareils rallonge', battery: 'batterie-externe cable-demarrage', headphones: 'ecouteurs', adapter: 'adaptateur', powerstrip: 'multiprise',
    camera: 'appareil-photo gopro', laptop: 'ordinateur', tablet: 'liseuse', map: 'cartes-offline carte-rando itineraire-partage', sim: 'esim',
    diaper: 'couches', babybottle: 'biberons lait chauffe-biberon tire-lait', snack: 'petits-pots gouter', bib: 'bavoirs', body: 'body', sleepbag: 'gigoteuse sac-couchage drap-sac matelas', teddy: 'doudou', crib: 'lit-parapluie',
    stroller: 'poussette', baby: 'porte-bebe', carseat: 'siege-auto siege-auto-enfant', pillow: 'coussin-allaitement oreiller panier-animal',
    blocks: 'jouets', dice: 'jeux-voiture jeux-cartes', flask: 'gourde-enfant gourde gourde-adulte', nightlight: 'veilleuse', helmet: 'casque-enfant casque-ski', swimsuit: 'maillot brassards',
    parasol: 'parasol pare-soleil', bucket: 'jeux-plage', snorkel: 'masque-tuba', fish: 'materiel-peche', backpack: 'sac-dos sac-jour', poles: 'batons', torch: 'frontale', knife: 'sifflet opinel', binoculars: 'jumelles',
    skis: 'skis', goggles: 'masque-ski', gloves: 'gants-ski chauffe-mains', chain: 'chaines', sledge: 'luge', tent: 'tente', stove: 'rechaud', lantern: 'lampe-camp', chair: 'table-chaises', cooler: 'glaciere',
    bin: 'sacs-poubelle poubelles-maison sacs-dejections', padlock: 'cadenas cadenas-valise', triangle: 'gilet-triangle', wrench: 'revision', tag: 'etiquettes vignette', music: 'playlist', neckpillow: 'coussin-nuque',
    sandwich: 'pique-nique barres', cutlery: 'couverts', cup: 'cafe', salt: 'epices', roll: 'essuie-tout', corkscrew: 'tire-bouchon', pen: 'carnet', umbrella: 'parapluie', scale: 'balance', cubes: 'cube-rangement', sleepmask: 'cache-oeil',
    bowl: 'gamelles croquettes', leash: 'laisse', fridge: 'frigo', plant: 'plantes', shutters: 'volets', tap: 'gaz-eau', dial: 'chauffage ethylotest', key: 'cles-voisin', mail: 'courrier'
  };
  const ITEM_ICON = {};
  Object.keys(BY_ITEM).forEach((icon) => BY_ITEM[icon].split(' ').forEach((id) => { if (id) ITEM_ICON[id] = icon; }));

  function svg(name, cls) {
    const paths = ICONS[name] || ICONS.star;
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
      + paths.map((d) => (d[0] === '~' ? '<path class="t" d="' + d.slice(1) + '"/>' : '<path d="' + d + '"/>')).join('') + '</svg>';
  }

  window.VALISE_ICONS = { svg, ITEM_ICON, names: Object.keys(ICONS) };
})();
