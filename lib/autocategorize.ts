/**
 * Deterministic keyword categorizer — the ultimate fallback when no AI key is
 * configured or both providers fail. Matches Indian merchant/UPI narrations.
 */
const RULES: Array<{ category: string; keywords: string[] }> = [
  { category: 'Income',         keywords: ['SALARY', 'STIPEND', 'NEFT CR', 'IMPS CR', 'UPI CR', 'REFUND', 'CASHBACK', 'REIMBURS', 'INTEREST CREDIT', 'INT CR', 'DIVIDEND'] },
  { category: 'Food & Dining',  keywords: ['SWIGGY', 'ZOMATO', 'BLINKIT', 'ZEPTO', 'DUNZO', 'INSTAMART', 'BIGBASKET', 'DOMINOS', 'PIZZA', 'MCDONALDS', 'KFC', 'BURGER', 'STARBUCKS', 'CAFE', 'RESTAURANT', 'HOTEL', 'EATCLUB', 'CHAAYOS', 'CHAI', 'CANTEEN', 'MESS', 'MANDI', 'BIRYANI', 'DARSHINI', 'JUSTVEND', 'ALLDAY', 'HYPER MARKET'] },
  { category: 'Transport',      keywords: ['METRO', 'DMRC', 'BMTC', 'BMRCL', 'KSRTC', 'MSRTC', 'DTC', 'RRTS', 'IRCTC', 'RAILWAY', 'RAPIDO', 'UBER', 'OLA', 'IXIGO', 'REDBUS', 'NAMMA', 'PETROL', 'FUEL', 'PARKING', 'FASTAG', 'TOLL'] },
  { category: 'Subscriptions',  keywords: ['NETFLIX', 'HOTSTAR', 'DISNEY', 'SPOTIFY', 'YOUTUBE', 'PRIME VIDEO', 'AMAZON PRIME', 'CLAUDE', 'OPENAI', 'CHATGPT', 'ADOBE', 'NOTION', 'FIGMA', 'GITHUB', 'GOOGLE ONE', 'MICROSOFT', 'CANVA', 'APPLE MEDIA', 'GOOGLE PLAY'] },
  { category: 'Shopping',       keywords: ['AMAZON', 'FLIPKART', 'MYNTRA', 'NYKAA', 'MEESHO', 'AJIO', 'SNAPDEAL', 'CROMA', 'RELIANCE DIGITAL', 'DECATHLON', 'PUMA', 'ADIDAS', 'NIKE', 'SHOPPERS STOP', 'APPLE', 'DIVERSE', 'PINE LABS'] },
  { category: 'Academics',      keywords: ['UDEMY', 'COURSERA', 'NPTEL', 'BYJU', 'UNACADEMY', 'COLLEGE', 'UNIVERSITY', 'EXAM', 'TUITION', 'BOOKS', 'LIBRARY', 'STATIONERY', 'XEROX', 'PRINT'] },
  { category: 'Health & Fitness', keywords: ['PHARMACY', 'MEDPLUS', 'APOLLO', 'NETMEDS', 'PRACTO', '1MG', 'HOSPITAL', 'CLINIC', 'DOCTOR', 'GYM', 'FITNESS', 'YOGA', 'CULT', 'MEDICAL', 'PLAYO'] },
  { category: 'Utilities',      keywords: ['ELECTRICITY', 'BESCOM', 'TATA POWER', 'WATER', 'GAS', 'MAHANAGAR', 'AIRTEL', 'JIO', 'VODAFONE', 'BSNL', 'INTERNET', 'BROADBAND', 'ACT FIBERNET', 'RECHARGE'] },
  { category: 'Rent / Housing', keywords: ['RENT', 'HOSTEL', 'PG ', 'MAINTENANCE', 'SOCIETY', 'HOUSING', 'ACCOMMODATION'] },
  { category: 'Entertainment',  keywords: ['BOOKMYSHOW', 'PVR', 'INOX', 'INSIDER', 'STEAM', 'PLAYSTATION', 'XBOX', 'GAMING', 'DIVERTIMENTO'] },
  { category: 'Savings',        keywords: ['MUTUAL FUND', 'SIP', 'ZERODHA', 'GROWW', 'KUVERA', 'SMALLCASE', 'ETMONEY', 'FIXED DEPOSIT', 'FD BOOKING', 'PPF', 'NPS'] },
];

const INCOME_KEYWORDS = RULES[0].keywords;

export function keywordCategorize(description: string): string {
  const u = description.toUpperCase();
  for (const rule of RULES) {
    if (rule.category === 'Income') continue;
    if (rule.keywords.some((k) => u.includes(k))) return rule.category;
  }
  return 'Other';
}

export function looksLikeIncome(description: string): boolean {
  const u = description.toUpperCase();
  return INCOME_KEYWORDS.some((k) => u.includes(k));
}
