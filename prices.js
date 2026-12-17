// Default prices, shown on the page with their source whenever the user hasn't changed them.
// Both are national online prices from target.com, read with no store selected. Neither is Littleton-specific. Tax is not included.
const PRICES = {
  tictac: {
    product: 'Tic Tac Freshmint, 1.7 oz single pack',
    store: 'Target',
    price: 2.99,
    count: 100,
    url: 'https://www.target.com/p/tic-tac-single-freshmint-100ct-1-7oz/-/A-92071059',
    retrieved: '2026-12-17',
    note: 'National online price, before tax, not Littleton-specific.',
    countNote: 'Count as listed; 1.7 oz at 0.49 g each is about 98.',
  },
  bag: {
    product: 'Glad ForceFlex Drawstring Fragrance Free Trash Bags, 13 gal, 100 ct',
    gallons: 13, // the page says so when another size is simulated
    store: 'Target',
    price: 19.79,
    count: 100,
    url: 'https://www.target.com/p/glad-forceflex-drawstring-fragrance-free-trash-bags-13-gallon-100ct/-/A-89977321',
    retrieved: '2026-12-17',
    note: 'National online price, before tax, not Littleton-specific.',
    countNote: 'Count as listed.',
  },
};

if (typeof module !== 'undefined') module.exports = { PRICES };
