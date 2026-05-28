/**
 * Auto-categorize Indian bank transaction descriptions by keyword matching.
 * Returns the best category name, or 'Other' if no match.
 */

const RULES: Array<{ category: string; keywords: string[] }> = [
  // Income signals — checked first
  { category: 'Income',         keywords: ['SALARY', 'STIPEND', 'NEFT CR', 'IMPS CR', 'UPI CR', 'CREDIT', 'REFUND', 'CASHBACK', 'REIMBURS', 'INTEREST CREDIT', 'INT CR', 'DIVIDEND'] },

  // Food & Dining
  { category: 'Food & Dining',  keywords: ['SWIGGY', 'ZOMATO', 'BLINKIT', 'ZEPTO', 'DUNZO', 'INSTAMART', 'BIGBASKET', 'GROFERS', 'DOMINOS', 'PIZZA', 'MCDONALDS', 'KFC', 'BURGER', 'STARBUCKS', 'CAFE', 'RESTAURANT', 'HOTEL', 'EATCLUB', 'FASSOS', 'CHAAYOS', 'CHAI', 'CANTEEN', 'MESS'] },

  // Transport
  { category: 'Transport',      keywords: ['METRO', 'DMRC', 'BMTC', 'KSRTC', 'MSRTC', 'DTC', 'RRTS', 'IRCTC', 'RAILWAY', 'RAPIDO', 'UBER', 'OLA', 'MERU', 'IXIGO', 'REDBUS', 'NAMMA', 'RIDESHARE', 'PETROL', 'FUEL', 'PARKING', 'FASTAG', 'TOLL'] },

  // Subscriptions
  { category: 'Subscriptions',  keywords: ['NETFLIX', 'HOTSTAR', 'DISNEY', 'SPOTIFY', 'YOUTUBE', 'PRIME VIDEO', 'AMAZON PRIME', 'APPLE', 'CLAUDE', 'OPENAI', 'CHATGPT', 'ADOBE', 'NOTION', 'FIGMA', 'GITHUB', 'DROPBOX', 'GOOGLE ONE', 'MICROSOFT', 'OFFICE 365', 'CANVA'] },

  // Shopping
  { category: 'Shopping',       keywords: ['AMAZON', 'FLIPKART', 'MYNTRA', 'NYKAA', 'MEESHO', 'AJIO', 'SNAPDEAL', 'CROMA', 'RELIANCE DIGITAL', 'VIJAY SALES', 'DECATHLON', 'PUMA', 'ADIDAS', 'NIKE', 'SHOPPERS STOP'] },

  // Academics
  { category: 'Academics',      keywords: ['UDEMY', 'COURSERA', 'NPTEL', 'EDTECH', 'BYJU', 'UNACADEMY', 'COLLEGE', 'UNIVERSITY', 'EXAM', 'FEE', 'TUITION', 'BOOKS', 'LIBRARY', 'STATIONERY', 'XEROX', 'PRINT'] },

  // Health & Fitness
  { category: 'Health & Fitness', keywords: ['PHARMACY', 'MEDPLUS', 'APOLLO', 'NETMEDS', 'PRACTO', '1MG', 'HOSPITAL', 'CLINIC', 'DOCTOR', 'GYM', 'FITNESS', 'YOGA', 'CULT', 'HEALTHIANS'] },

  // Utilities
  { category: 'Utilities',      keywords: ['ELECTRICITY', 'BESCOM', 'MSEB', 'TATA POWER', 'ADANI ELEC', 'WATER', 'GAS', 'MAHANAGAR GAS', 'IGL', 'AIRTEL', 'JIO', 'VODAFONE', 'BSNL', 'VI ', 'INTERNET', 'BROADBAND', 'ACT FIBERNET', 'HATHWAY', 'TIKONA'] },

  // Rent / Housing
  { category: 'Rent / Housing', keywords: ['RENT', 'HOSTEL', 'PG ', 'MAINTENANCE', 'SOCIETY', 'HOUSING', 'ACCOMMODATION'] },

  // Entertainment
  { category: 'Entertainment',  keywords: ['BOOKMYSHOW', 'PVR', 'INOX', 'TICKETNEW', 'ZOMATOLIVE', 'INSIDER', 'PAYTM INSIDER', 'STEAM', 'PLAYSTATION', 'XBOX', 'LUDO', 'GAMING'] },

  // Savings / Investment
  { category: 'Savings',        keywords: ['MUTUAL FUND', 'SIP', 'ZERODHA', 'GROWW', 'KUVERA', 'PAYTM MONEY', 'COIN', 'SMALLCASE', 'ETMONEY', 'FIXED DEPOSIT', 'FD BOOKING', 'RD ', 'PPF', 'NPS'] },

  // ATM / Cash
  { category: 'Other',          keywords: ['ATM', 'CASH WITHDRAWAL', 'POS ', 'SELF TRANSFER'] },
];

export function autoCategorize(description: string): string {
  const upper = description.toUpperCase();
  for (const rule of RULES) {
    for (const kw of rule.keywords) {
      if (upper.includes(kw)) return rule.category;
    }
  }
  return 'Other';
}

/** Guess if a transaction is income from the description + positive credit */
export function isIncomeDesc(description: string): boolean {
  const upper = description.toUpperCase();
  const incomeKeywords = RULES[0].keywords;
  return incomeKeywords.some(kw => upper.includes(kw));
}
