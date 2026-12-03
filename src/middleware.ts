import { NextResponse, type NextRequest } from "next/server";

// O quiz de descoberta de área é obrigatório antes de acessar os quizzes.
// Admins (professores) com sessão ativa não precisam passar por ele.
const CAREER_COOKIE = "ceti-career";
const ADMIN_COOKIE = "ceti_admin_session";

export function middleware(request: NextRequest) {
  const { cookies, nextUrl } = request;
  if (cookies.get(CAREER_COOKIE)?.value || cookies.get(ADMIN_COOKIE)?.value) {
    return NextResponse.next();
  }

  const url = nextUrl.clone();
  url.pathname = "/";
  url.search = "";
  url.searchParams.set("next", nextUrl.pathname + nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/quizzes", "/play/:path*", "/join"],
};
