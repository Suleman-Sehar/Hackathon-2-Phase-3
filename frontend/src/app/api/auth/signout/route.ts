import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const authCookie = cookieStore.get('auth-token');

    if (!authCookie) {
      return NextResponse.json(
        { message: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Forward the request to the backend
    const backendResponse = await fetch(`${BACKEND_URL}/api/auth/signout`, {
      method: 'POST',
      headers: {
        'Cookie': `auth-token=${authCookie.value}`,
        'Content-Type': 'application/json',
      },
    });

    if (backendResponse.ok) {
      const response = NextResponse.json(
        { message: 'Signed out successfully' },
        { status: 200 }
      );
      response.cookies.delete('auth-token');
      return response;
    } else {
      const errorData = await backendResponse.json();
      return NextResponse.json(
        { message: errorData.detail || 'Signout failed' },
        { status: backendResponse.status }
      );
    }
  } catch {
    return NextResponse.json(
      { message: 'An error occurred during signout' },
      { status: 500 }
    );
  }
}