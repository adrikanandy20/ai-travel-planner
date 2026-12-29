"use client";

import { useState } from "react";

type Trip = {
  destination: string;
  days: number;
  budget: number;
  travellers: number;
  style: string;
  interests: string;
};

export default function Home() {
  const [destination, setDestination] = useState("");
  const [days, setDays] = useState("");
  const [budget, setBudget] = useState("");
  const [travellers, setTravellers] = useState("");
  const [style, setStyle] = useState("Balanced");
  const [interests, setInterests] = useState("");
  const [error, setError] = useState("");
  const [trip, setTrip] = useState<Trip | null>(null);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const daysNumber = Number(days);
    const budgetNumber = Number(budget);
    const travellersNumber = Number(travellers);

    if (!destination.trim()) {
      setError("Please enter a destination.");
      setTrip(null);
      return;
    }

    if (!Number.isInteger(daysNumber) || daysNumber < 1 || daysNumber > 30) {
      setError("Days must be a whole number between 1 and 30.");
      setTrip(null);
      return;
    }

    if (!budgetNumber || budgetNumber <= 0) {
      setError("Budget must be more than ₹0.");
      setTrip(null);
      return;
    }

    if (
      !Number.isInteger(travellersNumber) ||
      travellersNumber < 1 ||
      travellersNumber > 20
    ) {
      setError("Travellers must be a whole number between 1 and 20.");
      setTrip(null);
      return;
    }

    setError("");
    setTrip({
      destination: destination.trim(),
      days: daysNumber,
      budget: budgetNumber,
      travellers: travellersNumber,
      style,
      interests: interests.trim(),
    });
  }

  const inputClass =
    "w-full rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-900";

  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-10 text-zinc-900">
      <section className="mx-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-bold">AI Travel Planner</h1>
        <p className="mt-2 text-zinc-600">
          Tell us about your trip. We will plan it day by day.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="destination" className="mb-1 block font-medium">
              Destination
            </label>
            <input
              id="destination"
              className={inputClass}
              placeholder="Example: Goa"
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="days" className="mb-1 block font-medium">
                Days
              </label>
              <input
                id="days"
                className={inputClass}
                type="number"
                placeholder="3"
                value={days}
                onChange={(event) => setDays(event.target.value)}
              />
            </div>

            <div>
              <label htmlFor="budget" className="mb-1 block font-medium">
                Budget (₹)
              </label>
              <input
                id="budget"
                className={inputClass}
                type="number"
                placeholder="20000"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
              />
            </div>

            <div>
              <label htmlFor="travellers" className="mb-1 block font-medium">
                Travellers
              </label>
              <input
                id="travellers"
                className={inputClass}
                type="number"
                placeholder="2"
                value={travellers}
                onChange={(event) => setTravellers(event.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="style" className="mb-1 block font-medium">
              Travel style
            </label>
            <select
              id="style"
              className={inputClass}
              value={style}
              onChange={(event) => setStyle(event.target.value)}
            >
              <option>Balanced</option>
              <option>Budget</option>
              <option>Relaxed</option>
              <option>Adventure</option>
              <option>Family</option>
              <option>Luxury</option>
            </select>
          </div>

          <div>
            <label htmlFor="interests" className="mb-1 block font-medium">
              Interests
            </label>
            <input
              id="interests"
              className={inputClass}
              placeholder="Example: beaches, food, history"
              value={interests}
              onChange={(event) => setInterests(event.target.value)}
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full rounded-lg bg-zinc-900 px-4 py-3 font-medium text-white"
          >
            Plan my trip
          </button>
        </form>

        {trip && (
          <section className="mt-6 rounded-xl bg-zinc-100 p-4">
            <h2 className="text-xl font-semibold">Your trip</h2>
            <p className="mt-2">Destination: {trip.destination}</p>
            <p>Days: {trip.days}</p>
            <p>Budget: ₹{trip.budget.toLocaleString("en-IN")}</p>
            <p>Travellers: {trip.travellers}</p>
            <p>Travel style: {trip.style}</p>
            {trip.interests && <p>Interests: {trip.interests}</p>}
            <p className="mt-3 text-sm text-zinc-600">
              AI planning will be added in a later step.
            </p>
          </section>
        )}
      </section>
    </main>
  );
}