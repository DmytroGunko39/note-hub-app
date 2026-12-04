import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { api } from '../../api';
import { isAxiosError } from 'axios';
import { logErrorResponse } from '../../_utils/utils';
import { setAuthCookies } from '../../_utils/authCookies';

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get('refreshToken')?.value;
    const next = request.nextUrl.searchParams.get('next') || '/';

    if (!refreshToken) {
      return NextResponse.redirect(new URL('/sign-in', request.url));
    }

    const apiRes = await api.get('auth/session', {
      headers: {
        Cookie: cookieStore.toString(),
      },
    });

    const setCookie = apiRes.headers['set-cookie'];

    // Update refreshToken cookie if backend sends a new one
    setAuthCookies(cookieStore, setCookie);

    // Redirect to next page (client will get accessToken from session endpoint)
    return NextResponse.redirect(new URL(next, request.url));
  } catch (error) {
    if (isAxiosError(error)) {
      logErrorResponse(error.response?.data);
      return NextResponse.redirect(new URL('/sign-in', request.url));
    }
    logErrorResponse({ message: (error as Error).message });
    return NextResponse.redirect(new URL('/sign-in', request.url));
  }
}
