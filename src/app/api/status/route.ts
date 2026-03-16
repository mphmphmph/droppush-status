import { NextResponse } from "next/server";

interface ServiceCheck {
  name: string;
  url: string;
  category: "core" | "dependency";
}

interface ServiceResult {
  name: string;
  status: "operational" | "degraded" | "down";
  responseTime: number | null;
  category: "core" | "dependency";
  checkedAt: string;
}

const SERVICES: ServiceCheck[] = [
  { name: "DropPush API", url: "https://dp-api-production-4baa.up.railway.app/health", category: "core" },
  { name: "Buyers Site", url: "https://www.droppush.app", category: "core" },
  { name: "Sellers Site", url: "https://sellers.droppush.app", category: "core" },
  { name: "Railway", url: "https://railway.app", category: "dependency" },
  { name: "Clerk Auth", url: "https://api.clerk.com", category: "dependency" },
  { name: "Stripe", url: "https://api.stripe.com", category: "dependency" },
];

async function checkService(service: ServiceCheck): Promise<ServiceResult> {
  const start = Date.now();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const response = await fetch(service.url, {
      method: "HEAD",
      signal: controller.signal,
      redirect: "follow",
    });
    clearTimeout(timeout);
    const responseTime = Date.now() - start;
    const isUp = response.status < 500;
    return {
      name: service.name,
      status: isUp ? (responseTime > 5000 ? "degraded" : "operational") : "down",
      responseTime,
      category: service.category,
      checkedAt: new Date().toISOString(),
    };
  } catch {
    return {
      name: service.name,
      status: "down",
      responseTime: null,
      category: service.category,
      checkedAt: new Date().toISOString(),
    };
  }
}

export async function GET() {
  const results = await Promise.all(SERVICES.map(checkService));
  const allOperational = results.every((r) => r.status === "operational");
  const anyDown = results.some((r) => r.status === "down");
  let overall: "operational" | "degraded" | "down" = "operational";
  if (anyDown) overall = "down";
  else if (!allOperational) overall = "degraded";
  return NextResponse.json({
    overall,
    services: results,
    checkedAt: new Date().toISOString(),
  }, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
