"use client";

import { FormEvent, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

type Trip = {
  destination: string;
  days: number;
  budget: number;
  travellers: number;
  style: string;
  interests: string;
};

type SavedTrip = Trip & {
  id: string;
  created_at: string;
};

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authMessage, setAuthMessage] = useState("");

  const [destination, setDestination] = useState("");
  const [days, setDays] = useState("");
  const [budget, setBudget] = useState("");
  const [travellers, setTravellers] = useState("");
  const [style, setStyle] = useState("Balanced");
  const [interests, setInterests] = useState("");
  const [error, setError] = useState("");
  const [trip, setTrip] = useState<Trip | null>(null);
  const [savedTrips, setSavedTrips] = useState<SavedTrip[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      
      return;
    }

    let ignore = false;

    async function loadTrips() {
      const { data, error: loadError } = await supabase
        .from("trips")
        .select("*")
        .order("created_at", { ascending: false });

      if (ignore) return;

      if (loadError) {
        setError(loadError.message);
      } else {
        setSavedTrips((data ?? []) as SavedTrip[]);
      }
    }

    loadTrips();

    return () => {
      ignore = true;
    };
  }, [user]);

  async function handleAuth(event: FormEvent) {
    event.preventDefault();
    setAuthMessage("");

    if (authMode === "signup") {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (signUpError) {
        setAuthMessage(signUpError.message);
      } else if (!data.session) {
        setAuthMessage(
          "Account created. Please check your email and click the confirmation link, then log in."
        );
      } else {
        setAuthMessage("Account created. You are logged in.");
      }
    } else {
      const { error: signInError } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });

      if (signInError) {
        setAuthMessage(signInError.message);
      } else {
        setAuthMessage("Welcome back. You are logged in.");
      }
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setTrip(null);
    setAuthMessage("You are logged out.");
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const daysNumber = Number(days);
    const budgetNumber = Number(budget);
    const travellersNumber = Number(travellers);

    if (!destination.trim()) {
      setError("Please enter a destination.");
      return;
    }

    if (!Number.isInteger(daysNumber) || daysNumber < 1 || daysNumber > 30) {
      setError("Days must be a whole number between 1 and 30.");
      return;
    }

    if (!budgetNumber || budgetNumber <= 0) {
      setError("Budget must be more than ₹0.");
      return;
    }

    if (
      !Number.isInteger(travellersNumber) ||
      travellersNumber < 1 ||
      travellersNumber > 20
    ) {
      setError("Travellers must be a whole number between 1 and 20.");
      return;
    }

    if (!user) {
      setError("Please log in first so we can save your trip.");
      return;
    }

    const newTrip: Trip = {
      destination: destination.trim(),
      days: daysNumber,
      budget: budgetNumber,
      travellers: travellersNumber,
      style,
      interests: interests.trim(),
    };

    setSaving(true);
    setError("");

    const { data, error: insertError } = await supabase
      .from("trips")
      .insert(newTrip)
      .select()
      .single();

    setSaving(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    setTrip(newTrip);
    setSavedTrips((previous) => [data as SavedTrip, ...previous]);
  }

  function reopenTrip(savedTrip: SavedTrip) {
    setDestination(savedTrip.destination);
    setDays(String(savedTrip.days));
    setBudget(String(savedTrip.budget));
    setTravellers(String(savedTrip.travellers));
    setStyle(savedTrip.style);
    setInterests(savedTrip.interests ?? "");
    setTrip(savedTrip);
    setError("");
  }

  async function deleteTrip(id: string) {
    const { error: deleteError } = await supabase
      .from("trips")
      .delete()
      .eq("id", id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setSavedTrips((previous) =>
      previous.filter((savedTrip) => savedTrip.id !== id)
    );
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

        {user ? (
          <div className="mt-6 flex items-center justify-between rounded-xl bg-zinc-100 p-4">
            <p className="text-sm">
              Logged in as <strong>{user.email}</strong>
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium"
            >
              Log out
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleAuth}
            className="mt-6 space-y-4 rounded-xl bg-zinc-100 p-4"
          >
            <h2 className="text-xl font-semibold">
              {authMode === "signin" ? "Log in" : "Create account"}
            </h2>

            <div>
              <label htmlFor="email" className="mb-1 block font-medium">
                Email
              </label>
              <input
                id="email"
                className={inputClass}
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1 block font-medium">
                Password
              </label>
              <input
                id="password"
                className={inputClass}
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-zinc-900 px-4 py-3 font-medium text-white"
            >
              {authMode === "signin" ? "Log in" : "Sign up"}
            </button>

            <button
              type="button"
              onClick={() =>
                setAuthMode(authMode === "signin" ? "signup" : "signin")
              }
              className="w-full text-sm font-medium underline"
            >
              {authMode === "signin"
                ? "New here? Create an account"
                : "Already have an account? Log in"}
            </button>
          </form>
        )}

        {authMessage && (
          <p className="mt-4 rounded-lg bg-blue-50 px-3 py-2 text-blue-800">
            {authMessage}
          </p>
        )}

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
            disabled={saving}
            className="w-full rounded-lg bg-zinc-900 px-4 py-3 font-medium text-white disabled:opacity-60"
          >
            {saving ? "Saving..." : "Plan and save my trip"}
          </button>
        </form>

        {trip && (
          <section className="mt-6 rounded-xl bg-zinc-100 p-4">
            <h2 className="text-xl font-semibold">Your trip</h2>
            <p className="mt-2">Destination: {trip.destination}</p>
            <p>Days: {trip.days}</p>
            <p>
              Budget: ₹{Number(trip.budget).toLocaleString("en-IN")}
            </p>
            <p>Travellers: {trip.travellers}</p>
            <p>Travel style: {trip.style}</p>
            {trip.interests && <p>Interests: {trip.interests}</p>}
            <p className="mt-3 text-sm text-zinc-600">
              Saved. AI planning will be added in a later step.
            </p>
          </section>
        )}

        {user && (
          <section className="mt-8">
            <h2 className="text-xl font-semibold">Saved trips</h2>

            {savedTrips.length === 0 ? (
              <p className="mt-2 text-zinc-600">
                No saved trips yet. Save your first trip above.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {savedTrips.map((savedTrip) => (
                  <article
                    key={savedTrip.id}
                    className="rounded-xl border border-zinc-200 p-4"
                  >
                    <h3 className="font-semibold">
                      {savedTrip.destination}
                    </h3>
                    <p className="mt-1 text-sm text-zinc-600">
                      {savedTrip.days} days · ₹
                      {Number(savedTrip.budget).toLocaleString("en-IN")} ·{" "}
                      {savedTrip.travellers} travellers · {savedTrip.style}
                    </p>
                    {savedTrip.interests && (
                      <p className="mt-1 text-sm text-zinc-600">
                        {savedTrip.interests}
                      </p>
                    )}

                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => reopenTrip(savedTrip)}
                        className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium"
                      >
                        Reopen
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTrip(savedTrip.id)}
                        className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </section>
    </main>
  );
}