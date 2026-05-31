import { describe, it, expect } from 'vitest';
import { keywordCategorize, looksLikeIncome } from '@/lib/autocategorize';

describe('keywordCategorize', () => {
  it('categorizes Swiggy order as Food & Dining', () => {
    expect(keywordCategorize('SWIGGY INSTAMART ORDER #1234')).toBe('Food & Dining');
  });

  it('categorizes Uber ride as Transport', () => {
    expect(keywordCategorize('UBER TRIP TO AIRPORT')).toBe('Transport');
  });

  it('categorizes Netflix as Subscriptions', () => {
    expect(keywordCategorize('NETFLIX SUBSCRIPTION MAR25')).toBe('Subscriptions');
  });

  it('categorizes Amazon purchase as Shopping', () => {
    expect(keywordCategorize('AMAZON INVOICE #IN-1234')).toBe('Shopping');
  });

  it('categorizes Zomato order as Food & Dining', () => {
    expect(keywordCategorize('ZOMATO ORDER #5678')).toBe('Food & Dining');
  });

  it('categorizes Metro recharge as Transport', () => {
    expect(keywordCategorize('DMRC METRO RECHARGE')).toBe('Transport');
  });

  it('categorizes Spotify as Subscriptions', () => {
    expect(keywordCategorize('SPOTIFY PREMIUM')).toBe('Subscriptions');
  });

  it('categorizes Gym payment as Health & Fitness', () => {
    expect(keywordCategorize('CULT FITNESS GYM RENEWAL')).toBe('Health & Fitness');
  });

  it('categorizes electricity bill as Utilities', () => {
    expect(keywordCategorize('BESCOM ELECTRICITY BILL')).toBe('Utilities');
  });

  it('returns "Other" for unknown description', () => {
    expect(keywordCategorize('RANDOM STORE PURCHASE XYZ')).toBe('Other');
  });

  it('handles empty string', () => {
    expect(keywordCategorize('')).toBe('Other');
  });

  it('is case insensitive', () => {
    expect(keywordCategorize('swiggy order')).toBe('Food & Dining');
    expect(keywordCategorize('Swiggy Order')).toBe('Food & Dining');
  });

  it('matches partial keywords within longer text', () => {
    expect(keywordCategorize('PAYMENT TO ZOMATO MEDIA PRIVATE LIMITED')).toBe('Food & Dining');
  });
});

describe('looksLikeIncome', () => {
  it('detects salary credit', () => {
    expect(looksLikeIncome('SALARY CREDIT FOR MAR25')).toBe(true);
  });

  it('detects NEFT credit', () => {
    expect(looksLikeIncome('NEFT CR FROM ABC CORP')).toBe(true);
  });

  it('detects UPI credit', () => {
    expect(looksLikeIncome('UPI CR-REF1234567890')).toBe(true);
  });

  it('detects refund', () => {
    expect(looksLikeIncome('REFUND FOR ORDER #1234')).toBe(true);
  });

  it('detects cashback', () => {
    expect(looksLikeIncome('CASHBACK REWARD EARNED')).toBe(true);
  });

  it('returns false for expense description', () => {
    expect(looksLikeIncome('SWIGGY ORDER #1234')).toBe(false);
  });

  it('returns false for empty string', () => {
    expect(looksLikeIncome('')).toBe(false);
  });

  it('is case insensitive', () => {
    expect(looksLikeIncome('salary credited')).toBe(true);
  });
});
