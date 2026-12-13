import { ACTIONS_HEADERS } from "@/lib/actions";

// Tells Blink clients (wallets and Blink-aware apps) that OwnIt share links are Solana Actions.
export function GET() {
  return Response.json(
    {
      rules: [
        { pathPattern: "/s", apiPath: "/api/actions/portfolio" },
        { pathPattern: "/api/actions/**", apiPath: "/api/actions/**" },
      ],
    },
    { headers: ACTIONS_HEADERS },
  );
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: ACTIONS_HEADERS });
}
