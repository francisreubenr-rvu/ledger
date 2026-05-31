import { getHoldingsWithNav } from '@/lib/queries';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const holdings = await getHoldingsWithNav();
    return NextResponse.json(holdings);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch holdings' },
      { status: 500 },
    );
  }
}
