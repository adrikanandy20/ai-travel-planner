import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type TripRequest = {
  destination?: unknown;
  days?: unknown;
  budget?: unknown;
  travellers?: unknown;
  style?: unknown;
  interests?: unknown;
};

type ItineraryDay = {
  day: number;
  title: string;
  morning: string;
  afternoon: string;
  evening: string;
  food: string;
  tip: string;
  estimatedCost: number;
};

const requestTimesByUser = new Map<string, number[]>();
const MAX_REQUESTS_PER_HOUR = 20;

function isRateLimited(userId: string) {
  const now = Date.now();
  const oneHourAgo = now - 60 * 60 * 1000;
  const recentRequests = (requestTimesByUser.get(userId) ?? []).filter(
    (time) => time > oneHourAgo
  );

  if (recentRequests.length >= MAX_REQUESTS_PER_HOUR) {
    requestTimesByUser.set(userId, recentRequests);
    return true;
  }

  recentRequests.push(now);
  requestTimesByUser.set(userId, recentRequests);
  return false;
}

function cleanText(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim()
    ? value.trim()
    : fallback;
}

function parseItineraryDays(
  value: unknown,
  expectedDays: number,
  destination: string
): ItineraryDay[] | null {
  if (!Array.isArray(value) || value.length !== expectedDays) {
    return null;
  }

  const days: ItineraryDay[] = [];

  for (let index = 0; index < value.length; index += 1) {
    const item = value[index] as Record<string, unknown>;
    const estimatedCost = Number(item.estimatedCost);

    if (!item || typeof item !== "object") return null;
    if (!Number.isFinite(estimatedCost) || estimatedCost < 0) return null;

    days.push({
      day: index + 1,
      title: cleanText(
        item.title,
        `Day ${index + 1} in ${destination}`
      ),
      morning: cleanText(item.morning, "Explore the local area."),
      afternoon: cleanText(item.afternoon, "Continue exploring nearby."),
      evening: cleanText(item.evening, "Relax and enjoy dinner."),
      food: cleanText(item.food, "Try a popular local dish."),
      tip: cleanText(item.tip, "Verify opening hours before you go."),
      estimatedCost: Math.round(estimatedCost),
    });
  }

  return days;
}

export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const geminiApiKey = process.env.GEMINI_API_KEY;
  const geminiModel =
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  if (!supabaseUrl || !supabaseKey || !geminiApiKey) {
    return NextResponse.json(
      { error: "AI planning is not configured yet." },
      { status: 500 }
    );
  }

  const authorization = request.headers.get("authorization");
  const accessToken = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";

  if (!accessToken) {
    return NextResponse.json(
      { error: "Please log in first so we can plan your trip." },
      { status: 401 }
    );
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser(accessToken);

  if (userError || !user) {
    return NextResponse.json(
      { error: "Your login has expired. Please log in again." },
      { status: 401 }
    );
  }

  if (isRateLimited(user.id)) {
    return NextResponse.json(
      {
        error:
          "You have planned many trips in the last hour. Please wait a little and try again.",
      },
      { status: 429 }
    );
  }

  let body: TripRequest;

  try {
    body = (await request.json()) as TripRequest;
  } catch {
    return NextResponse.json(
      { error: "Please send valid trip details." },
      { status: 400 }
    );
  }

  const destination =
    typeof body.destination === "string" ? body.destination.trim() : "";
  const days = Number(body.days);
  const budget = Number(body.budget);
  const travellers = Number(body.travellers);
  const style =
    typeof body.style === "string" && body.style.trim()
      ? body.style.trim()
      : "Balanced";
  const interests =
    typeof body.interests === "string" ? body.interests.trim() : "";

  if (!destination) {
    return NextResponse.json(
      { error: "Please enter a destination." },
      { status: 400 }
    );
  }

  if (!Number.isInteger(days) || days < 1 || days > 30) {
    return NextResponse.json(
      { error: "Days must be a whole number between 1 and 30." },
      { status: 400 }
    );
  }

  if (!budget || budget <= 0) {
    return NextResponse.json(
      { error: "Budget must be more than ₹0." },
      { status: 400 }
    );
  }

  if (
    !Number.isInteger(travellers) ||
    travellers < 1 ||
    travellers > 20
  ) {
    return NextResponse.json(
      { error: "Travellers must be a whole number between 1 and 20." },
      { status: 400 }
    );
  }

  const prompt = `
Create a realistic day-wise travel itinerary for India.

Trip details:
- Destination: ${destination}
- Days: ${days}
- Total budget: ₹${budget}
- Travellers: ${travellers}
- Travel style: ${style}
- Interests: ${interests || "General sightseeing"}

Rules:
- Return exactly ${days} days.
- Each day must have a title, morning, afternoon, evening, food, tip, and estimatedCost.
- estimatedCost is the estimated total cost in rupees for all travellers for that day.
- Include local transport, food, activities, and a reasonable share of stay cost in estimatedCost.
- Try to keep the total estimate close to or below ₹${budget}.
- If the budget is impossible, still give the cheapest realistic plan and do not pretend it fits.
- Costs are estimates only. Never claim they are live booking prices.
- Do not invent exact train, flight, or hotel booking prices.
- Suggest real, well-known places when possible.
- Keep each activity description short and practical.
- Avoid repeating the same activity every day.
`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiApiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            responseMimeType: "application/json",
            responseJsonSchema: {
              type: "object",
              properties: {
                itineraryDays: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      morning: { type: "string" },
                      afternoon: { type: "string" },
                      evening: { type: "string" },
                      food: { type: "string" },
                      tip: { type: "string" },
                      estimatedCost: { type: "number" },
                    },
                    required: [
                      "title",
                      "morning",
                      "afternoon",
                      "evening",
                      "food",
                      "tip",
                      "estimatedCost",
                    ],
                  },
                },
              },
              required: ["itineraryDays"],
            },
          },
        }),
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return NextResponse.json(
          {
            error:
              "AI is busy or the free daily limit is reached. Please try again later.",
          },
          { status: 429 }
        );
      }

      return NextResponse.json(
        {
          error:
            "AI could not create the itinerary. Please try again.",
        },
        { status: 502 }
      );
    }

    const geminiData = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const text =
      geminiData.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? "")
        .join("") ?? "";

    let parsed: { itineraryDays?: unknown };

    try {
      parsed = JSON.parse(text) as { itineraryDays?: unknown };
    } catch {
      return NextResponse.json(
        {
          error:
            "AI returned an unclear plan. Please try again.",
        },
        { status: 502 }
      );
    }

    const itineraryDays = parseItineraryDays(
      parsed.itineraryDays,
      days,
      destination
    );

    if (!itineraryDays) {
      return NextResponse.json(
        {
          error:
            "AI returned an incomplete plan. Please try again.",
        },
        { status: 502 }
      );
    }

    const totalEstimatedCost = itineraryDays.reduce(
      (total, day) => total + day.estimatedCost,
      0
    );

    return NextResponse.json({
      destination,
      days,
      budget,
      travellers,
      style,
      interests,
      totalEstimatedCost,
      itineraryDays,
      note: "This itinerary is AI-generated. Costs are estimates, not live booking prices. Please verify places, opening hours, transport, and prices before you go.",
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "AI took too long or could not be reached. Please try again.",
      },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeout);
  }
}