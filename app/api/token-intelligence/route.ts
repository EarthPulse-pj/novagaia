import { BusyError, clientKey, scannerService } from "@/lib/token-intelligence/service";
import { decode58 } from "@/lib/token-intelligence/solana";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  if (process.env.TOKEN_SCANNER_ENABLED === "false") {
    return Response.json({ error: "Public scanner temporarily paused by the operator." }, { status: 503, headers });
  }
  const params = new URL(request.url).searchParams;
  const address = params.get("address")?.trim() ?? "";
  if (request.url.length > 512 || (params.get("chain") ?? "solana") !== "solana") {
    return Response.json({ error: "Only Solana mainnet mint addresses are supported." }, { status: 400, headers });
  }
  try { decode58(address); } catch {
    return Response.json({ error: "Enter a valid Solana mint address: base58 encoding, exactly 32 decoded bytes." }, { status: 400, headers });
  }
  try {
    const report = await scannerService.scan(address,clientKey(request.headers));
    return Response.json({ report }, { headers });
  } catch (error) {
    return Response.json({ error: error instanceof BusyError ? error.message : "Scanner temporarily unavailable. Please try again later." },
      { status: error instanceof BusyError ? 429 : 503, headers: { ...headers, "Retry-After": "60" } });
  }
}

export function HEAD() {
  return new Response(null, { headers: { "Cache-Control": "no-store" } });
}
