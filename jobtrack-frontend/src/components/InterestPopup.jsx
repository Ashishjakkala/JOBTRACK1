import { useEffect, useRef, useState } from "react";
import {
  Search,
  MapPin,
  Sparkles,
  Loader2,
  ChevronDown,
} from "lucide-react";

const POPULAR_INDIAN_CITIES = [
  "Ahmedabad",
  "Bengaluru",
  "Bangalore",
  "Bhopal",
  "Bhubaneswar",
  "Chandigarh",
  "Chennai",
  "Coimbatore",
  "Delhi",
  "Faridabad",
  "Ghaziabad",
  "Gurugram",
  "Gurgaon",
  "Guwahati",
  "Hyderabad",
  "Indore",
  "Jaipur",
  "Jammu",
  "Kanpur",
  "Kochi",
  "Kolkata",
  "Lucknow",
  "Ludhiana",
  "Madurai",
  "Meerut",
  "Mumbai",
  "Mysuru",
  "Nagpur",
  "Nashik",
  "Noida",
  "Patna",
  "Pune",
  "Rajkot",
  "Ranchi",
  "Surat",
  "Thane",
  "Thiruvananthapuram",
  "Udaipur",
  "Vadodara",
  "Varanasi",
  "Vijayawada",
  "Visakhapatnam",
];

function InterestPopup({
  interests = [],
  selectedInterests = [],
  location = "",
  workType = "full-time",
  saving = false,
  onToggleInterest,
  onLocationChange,
  onWorkTypeChange,
  onSave,
  onSkip,
}) {
  const [locationInput, setLocationInput] = useState(location);
  const [suggestions, setSuggestions] = useState([]);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");

  const debounceRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    setLocationInput(location || "");
  }, [location]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, []);

  const searchCities = (value) => {
    const query = value.trim();

    setLocationError("");

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (abortRef.current) {
      abortRef.current.abort();
    }

    if (query.length < 2) {
      setSuggestions([]);
      setLocationLoading(false);
      return;
    }

    // Fast local suggestions for common Indian cities.
    // Prefix matching is intentional: "hyder" -> "Hyderabad".
    const normalizedQuery = query.toLowerCase();

    const localMatches = POPULAR_INDIAN_CITIES
      .filter((city) =>
        city.toLowerCase().startsWith(normalizedQuery)
      )
      .slice(0, 5)
      .map((city, index) => ({
        id: `local-${city}-${index}`,
        city,
        state: "",
        country: "India",
        label: `${city}, India`,
      }));

    if (localMatches.length > 0) {
      setSuggestions(localMatches);
    }

    debounceRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;

      setLocationLoading(true);

      try {
        // Adding India to the query improves Nominatim relevance.
        const queryText = `${query}, India`;

        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?` +
            new URLSearchParams({
              q: queryText,
              format: "jsonv2",
              addressdetails: "1",
              limit: "12",
              countrycodes: "in",
              "accept-language": "en",
            }),
          {
            method: "GET",
            signal: controller.signal,
            headers: {
              Accept: "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error("Location search failed.");
        }

        const data = await response.json();

        const normalizedResults = data
          .map((item) => {
            const address = item.address || {};

            const city =
              address.city ||
              address.town ||
              address.municipality ||
              address.county ||
              address.village ||
              "";

            const state =
              address.state ||
              address.state_district ||
              "";

            const country =
              address.country ||
              "India";

            return {
              id: item.place_id,
              city,
              state,
              country,
              label: [
                city,
                state,
                country,
              ]
                .filter(Boolean)
                .join(", "),
              displayName: item.display_name || "",
            };
          })
          .filter((item) => item.city && item.label);

        // Score results so the city name that starts with the typed
        // characters always appears before loose matches.
        const scored = normalizedResults
          .map((item) => {
            const cityName = item.city.toLowerCase();
            const labelName = item.label.toLowerCase();

            let score = 0;

            if (cityName === normalizedQuery) {
              score += 1000;
            } else if (
              cityName.startsWith(normalizedQuery)
            ) {
              score += 800;
            } else if (
              cityName.includes(normalizedQuery)
            ) {
              score += 500;
            }

            if (labelName.startsWith(normalizedQuery)) {
              score += 100;
            }

            return {
              ...item,
              score,
            };
          })
          .filter((item) => item.score > 0);

        scored.sort((a, b) => b.score - a.score);

        const seen = new Set();

        const remoteMatches = scored
          .filter((item) => {
            const key = item.label.toLowerCase();

            if (seen.has(key)) {
              return false;
            }

            seen.add(key);
            return true;
          })
          .slice(0, 6);

        // Merge local prefix matches first, then remote matches.
        const merged = [
          ...localMatches,
          ...remoteMatches,
        ];

        const finalSeen = new Set();

        const finalSuggestions = merged
          .filter((item) => {
            const key = item.label.toLowerCase();

            if (finalSeen.has(key)) {
              return false;
            }

            finalSeen.add(key);
            return true;
          })
          .slice(0, 6);

        setSuggestions(finalSuggestions);
      } catch (error) {
        if (error?.name !== "AbortError") {
          console.error(
            "City search error:",
            error
          );

          // Keep useful local matches even if the network request fails.
          if (localMatches.length === 0) {
            setSuggestions([]);
            setLocationError(
              "Could not load city suggestions."
            );
          }
        }
      } finally {
        setLocationLoading(false);
      }
    }, 250);
  };

  const handleLocationChange = (event) => {
    const value = event.target.value;

    setLocationInput(value);

    // Keep parent's state in sync with what the user types.
    onLocationChange?.(value);

    searchCities(value);
  };

  const handleCitySelect = (city) => {
    const value = city.label;

    setLocationInput(value);
    setSuggestions([]);
    setLocationError("");

    onLocationChange?.(value);
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="interest-popup-title"
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="p-6 sm:p-8">

          {/* HEADER */}
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <Sparkles size={21} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600">
                Personalize JobTrack
              </p>

              <h2
                id="interest-popup-title"
                className="mt-2 text-2xl font-semibold tracking-tight text-slate-900"
              >
                What are your interests?
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Select the areas you are interested in. We'll use your
                answers to find jobs that better match your goals.
              </p>
            </div>
          </div>

          {/* INTERESTS */}
          <div className="mt-7">
            <div className="mb-3 flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                Choose up to 5 interests
              </label>

              <span className="text-xs font-semibold text-slate-400">
                {selectedInterests.length}/5
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {interests.map((interest) => {
                const selected =
                  selectedInterests.includes(interest);

                return (
                  <button
                    key={interest}
                    type="button"
                    disabled={
                      saving ||
                      (!selected &&
                        selectedInterests.length >= 5)
                    }
                    onClick={() =>
                      onToggleInterest?.(interest)
                    }
                    className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-all ${
                      selected
                        ? "border-emerald-400 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50/50"
                    } disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    {selected ? "✓ " : ""}
                    {interest}
                  </button>
                );
              })}
            </div>
          </div>

          {/* LOCATION + WORK TYPE */}
          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">

            {/* LOCATION */}
            <div className="relative">
              <label className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                Preferred location
              </label>

              <div className="relative">
                <MapPin
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  value={locationInput}
                  disabled={saving}
                  autoComplete="off"
                  onChange={handleLocationChange}
                  placeholder="Start typing a city, e.g. Hyder"
                  className="h-11 w-full rounded-xl border border-slate-200 pl-10 pr-10 text-sm text-slate-900 outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-400/10 disabled:bg-slate-50"
                />

                {locationLoading && (
                  <Loader2
                    size={15}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-emerald-500"
                  />
                )}
              </div>

              {/* CITY SUGGESTIONS */}
              {suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-[10000] mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                  {suggestions.map((city) => (
                    <button
                      key={city.id}
                      type="button"
                      onMouseDown={(event) => {
                        event.preventDefault();
                        handleCitySelect(city);
                      }}
                      className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-emerald-50"
                    >
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                        <MapPin size={15} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-slate-800">
                          {city.city}
                        </p>

                        <p className="truncate text-[11px] text-slate-400">
                          {[
                            city.state,
                            city.country,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {locationError && (
                <p className="mt-1.5 text-[10px] text-rose-500">
                  {locationError}
                </p>
              )}

              <p className="mt-1.5 text-[10px] text-slate-400">
                Type at least 2 letters. Matching cities will appear first.
              </p>
            </div>

            {/* WORK TYPE */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                Work preference
              </label>

              <div className="relative">
                <select
                  value={workType}
                  disabled={saving}
                  onChange={(event) =>
                    onWorkTypeChange?.(
                      event.target.value
                    )
                  }
                  className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 pr-10 text-sm text-slate-900 outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-400/10 disabled:bg-slate-50"
                >
                  <option value="full-time">
                    Full-time
                  </option>

                  <option value="part-time">
                    Part-time
                  </option>

                  <option value="remote">
                    Remote
                  </option>

                  <option value="hybrid">
                    Hybrid
                  </option>

                  <option value="contract">
                    Contract
                  </option>
                </select>

                <ChevronDown
                  size={16}
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>
          </div>

          {/* SUMMARY */}
          {selectedInterests.length > 0 && (
            <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                Your job search will use
              </p>

              <div className="mt-2 flex flex-wrap gap-2">
                {selectedInterests.map((interest) => (
                  <span
                    key={interest}
                    className="rounded-lg border border-emerald-100 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-emerald-700"
                  >
                    {interest}
                  </span>
                ))}

                {locationInput.trim() && (
                  <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-slate-600">
                    📍 {locationInput}
                  </span>
                )}

                <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold capitalize text-slate-600">
                  {workType}
                </span>
              </div>
            </div>
          )}

          {/* ACTIONS */}
          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              disabled={saving}
              onClick={onSkip}
              className="h-11 rounded-xl px-4 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Skip for now
            </button>

            <button
              type="button"
              disabled={
                saving ||
                selectedInterests.length === 0
              }
              onClick={onSave}
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 text-xs font-bold text-white transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2
                    size={15}
                    className="animate-spin"
                  />
                  Finding jobs...
                </>
              ) : (
                <>
                  <Search size={15} />
                  Show my jobs
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default InterestPopup;