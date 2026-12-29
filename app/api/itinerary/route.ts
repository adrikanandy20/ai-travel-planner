import { NextResponse } from "next/server";

type TripRequest = {
  destination?: unknown;
  days?: unknown;
  budget?: unknown;
  travellers?: unknown;
  style?: unknown;
  interests?: unknown;
};

const morningIdeas = [
  "Start with a relaxed breakfast and visit a popular local landmark.",
  "Explore a famous neighbourhood and take photos at scenic spots.",
  "Visit a museum, fort, temple, or heritage area in the morning.",
  "Take a nature walk or visit a garden, lake, or viewpoint.",
  "Try a local market and buy small souvenirs.",
];

const afternoonIdeas = [
  "Have lunch nearby, then explore shops and local streets.",
  "Visit another well-known attraction and keep some rest time.",
  "Try a local activity that matches your interests.",
  "Spend time at a cafe and explore the nearby area slowly.",
  "Visit a cultural spot and learn about the place.",
];

const eveningIdeas = [
  "Watch the sunset, then enjoy dinner at a local restaurant.",
  "Take an evening walk in a lively area.",
  "Try street food and explore the night market if available.",
  "Relax at your stay or visit a nearby viewpoint.",
  "End the day with a calm dinner and plan the next morning.",
];

const foodIdeas = [
  "Try a famous local breakfast and a regional thali for lunch.",
  "Try street food from a clean, busy stall.",
  "Try a local sweet and a popular dinner dish.",
  "Try cafe food in the afternoon and regional food at night.",
  "Ask locals for their favourite family restaurant.",
];

const tips = [
  "Start early to avoid crowds and heat.",
  "Keep water, sunscreen, and a power bank with you.",
  "Check opening hours before you go.",
  "Keep some cash for small shops and local transport.",
  "Do not pack too many places into one day.",
];

export async function POST(request: Request) {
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

  const dailyBudget = budget / days;

  const itineraryDays = Array.from({ length: days }, (_, index) => {
    const estimatedCost = Math.max(
      500,
      Math.round((dailyBudget * (0.8 + (index % 3) * 0.1)) / 100) * 100
    );

    return {
      day: index + 1,
      title: `Day ${index + 1} in ${destination}`,
      morning: morningIdeas[index % morningIdeas.length],
      afternoon: afternoonIdeas[index % afternoonIdeas.length],
      evening: eveningIdeas[index % eveningIdeas.length],
      food: foodIdeas[index % foodIdeas.length],
      tip: tips[index % tips.length],
      estimatedCost,
    };
  });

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
    note: "This is a sample itinerary. Costs are estimates, not live booking prices. Please verify places, opening hours, and prices before you go.",
  });
}