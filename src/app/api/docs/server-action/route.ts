import { NextResponse } from "next/server";

/** «Try it out» on a /_actions/… entry of the CRM backend spec lands here: server actions have no URL. */
function explain() {
  return NextResponse.json(
    { error: "Τα server actions δεν καλούνται με URL – το /_actions/… είναι μόνο ετικέτα. Δοκιμάστε από την οθόνη της εφαρμογής." },
    { status: 400 },
  );
}
export const GET = explain;
export const POST = explain;
