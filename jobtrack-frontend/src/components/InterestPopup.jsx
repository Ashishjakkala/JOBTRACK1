import React, { useMemo, useState } from "react";
import {
  Sparkles,
  MapPin,
  Plus,
  X,
  ChevronDown,
  Search,
} from "lucide-react";

/*
  Location recommendations are intentionally frontend suggestions.
  The user can still type any city/location manually.
*/
const LOCATION_SUGGESTIONS = [
  "Bangalore, India", "Hyderabad, India", "Pune, India",
  "Chennai, India", "Delhi NCR, India", "Mumbai, India",
  "Kolkata, India", "Gurugram, India", "Noida, India",
  "Ahmedabad, India", "Jaipur, India", "Kochi, India",
  "Coimbatore, India", "Indore, India", "Mysore, India",
  "Visakhapatnam, India", "Thiruvananthapuram, India",
  "Chandigarh, India", "Bhubaneswar, India", "Nagpur, India",
  "New York, USA", "San Francisco, USA", "Seattle, USA",
  "Austin, USA", "Boston, USA", "Toronto, Canada",
  "London, UK", "Berlin, Germany", "Singapore", "Dubai, UAE",
];

const LOCATION_GROUPS = {
  technical: [
    "Bangalore, India",
    "Hyderabad, India",
    "Pune, India",
    "Chennai, India",
    "Delhi NCR, India",
    "Mumbai, India",
  ],
  data: [
    "Bangalore, India",
    "Hyderabad, India",
    "Pune, India",
    "Chennai, India",
    "Delhi NCR, India",
    "Mumbai, India",
  ],
  design: [
    "Bangalore, India",
    "Mumbai, India",
    "Delhi NCR, India",
    "Pune, India",
    "Hyderabad, India",
    "Chennai, India",
  ],
  default: [
    "Bangalore, India",
    "Hyderabad, India",
    "Pune, India",
    "Chennai, India",
    "Delhi NCR, India",
    "Mumbai, India",
  ],
};

function InterestPopup({
  interests = [],
  selectedInterests = [],
  locations = [""],
  workType = "full-time",
  saving = false,
  onToggleInterest,
  onLocationChange,
  onAddLocation,
  onRemoveLocation,
  onWorkTypeChange,
  onSave,
  onSkip,
}) {
  const safeLocations =
    Array.isArray(locations) && locations.length
      ? locations.slice(0, 3)
      : [""];

  const [activeLocation, setActiveLocation] = useState(0);
  const [locationFocused, setLocationFocused] = useState(false);

  const recommendedLocations = useMemo(() => {
    const lower = selectedInterests.map((item) =>
      String(item).toLowerCase()
    );

    const isData = lower.some((item) =>
      [
        "data analyst",
        "data science",
        "ai / machine learning",
        "cyber security",
      ].includes(item)
    );

    const isDesign = lower.some((item) =>
      ["ui / ux", "frontend"].includes(item)
    );

    const isTechnical = lower.some((item) =>
      [
        "python",
        "django",
        "react",
        "javascript",
        "backend",
        "full stack",
        "cloud / aws",
        "devops",
      ].includes(item)
    );

    if (isData) return LOCATION_GROUPS.data;
    if (isDesign) return LOCATION_GROUPS.design;
    if (isTechnical) return LOCATION_GROUPS.technical;

    return LOCATION_GROUPS.default;
  }, [selectedInterests]);

  const usedLocations = safeLocations
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  const activeLocationValue = safeLocations[activeLocation] || "";
  const typedLocation = activeLocationValue.trim().toLowerCase();

  const locationSuggestions = LOCATION_SUGGESTIONS
    .filter((city) => {
      const lowerCity = city.toLowerCase();

      if (usedLocations.includes(lowerCity)) return false;

      if (!typedLocation) {
        return recommendedLocations
          .map((item) => item.toLowerCase())
          .includes(lowerCity);
      }

      return lowerCity.includes(typedLocation);
    })
    .sort((a, b) => {
      if (!typedLocation) return 0;
      const aStart = a.toLowerCase().startsWith(typedLocation);
      const bStart = b.toLowerCase().startsWith(typedLocation);
      if (aStart && !bStart) return -1;
      if (!aStart && bStart) return 1;
      return 0;
    })
    .slice(0, 6);

  const selectSuggestedLocation = (city) => {
    onLocationChange(activeLocation, city);
    setLocationFocused(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-[840px] max-h-[92vh] overflow-y-auto rounded-[28px] bg-white shadow-[0_30px_100px_rgba(15,23,42,0.28)]">
        <div className="px-7 sm:px-10 pt-7 sm:pt-9 pb-8">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 shrink-0 rounded-2xl bg-emerald-50 flex items-center justify-center">
              <Sparkles size={25} className="text-emerald-500" />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.18em] font-bold text-emerald-600">
                Personalize JobTrack
              </p>

              <h2 className="mt-2 text-[30px] sm:text-[34px] font-semibold tracking-[-0.035em] text-slate-900">
                What are your interests?
              </h2>

              <p className="mt-2 max-w-2xl text-[14px] leading-6 text-slate-500">
                Select the areas you are interested in. We'll use your
                answers to find jobs that better match your goals.
              </p>
            </div>
          </div>

          {/* Interests */}
          <div className="mt-8">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.16em] font-bold text-slate-500">
                Choose up to 5 interests
              </p>

              <span className="text-[11px] font-semibold text-slate-400">
                {selectedInterests.length}/5
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2.5">
              {interests.map((interest) => {
                const selected =
                  selectedInterests.includes(interest);

                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => onToggleInterest(interest)}
                    className={`
                      h-11 px-4 rounded-xl border text-[13px] font-medium
                      transition-all
                      ${
                        selected
                          ? "border-emerald-400 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:bg-emerald-50/50"
                      }
                    `}
                  >
                    {selected ? "✓ " : ""}
                    {interest}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Locations */}
          <div className="mt-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] font-bold text-slate-500">
                  Preferred locations
                </p>

                <p className="mt-1 text-[11px] text-slate-400">
                  Choose 1, 2, or 3 locations. We'll search all of them.
                </p>
              </div>

              {safeLocations.length < 3 && (
                <button
                  type="button"
                  onClick={() => {
                    onAddLocation();
                    setActiveLocation(safeLocations.length);
                  }}
                  className="shrink-0 h-9 px-3 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-[10px] font-bold flex items-center gap-1.5 hover:bg-emerald-100 transition-colors"
                >
                  <Plus size={14} />
                  Add location
                </button>
              )}
            </div>

            <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
              {safeLocations.map((value, index) => (
                <div key={index} className="relative">
                  <MapPin
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 z-10"
                  />

                  <input
                    type="text"
                    value={value}
                    onFocus={() => {
                      setActiveLocation(index);
                      setLocationFocused(true);
                    }}
                    onChange={(e) => {
                      setActiveLocation(index);
                      setLocationFocused(true);
                      onLocationChange(index, e.target.value);
                    }}
                    onBlur={() =>
                      window.setTimeout(
                        () => setLocationFocused(false),
                        150
                      )
                    }
                    placeholder={
                      index === 0
                        ? "Search city or location..."
                        : `Search location ${index + 1}...`
                    }
                    autoComplete="off"
                    className={`
                      w-full h-12 rounded-xl border bg-white pl-10 pr-10
                      text-[13px] text-slate-800 outline-none
                      placeholder:text-slate-400
                      ${
                        activeLocation === index
                          ? "border-emerald-400 ring-4 ring-emerald-400/10"
                          : "border-slate-200"
                      }
                    `}
                  />

                  {safeLocations.length > 1 && (
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        onRemoveLocation(index);
                        setActiveLocation(
                          Math.max(
                            0,
                            Math.min(index, safeLocations.length - 2)
                          )
                        );
                      }}
                      title="Remove location"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-rose-500 z-10"
                    >
                      <X size={15} />
                    </button>
                  )}

                  {activeLocation === index &&
                    locationFocused &&
                    locationSuggestions.length > 0 && (
                      <div className="absolute left-0 right-0 top-[54px] z-[120] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_16px_35px_rgba(15,23,42,0.14)]">
                        {locationSuggestions.map((city) => (
                          <button
                            key={city}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              selectSuggestedLocation(city);
                            }}
                            className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-emerald-50 transition-colors"
                          >
                            <span className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                              <MapPin size={14} className="text-emerald-500" />
                            </span>
                            <span>
                              <span className="block text-[12px] font-semibold text-slate-700">
                                {city.split(",")[0]}
                              </span>
                              <span className="block text-[10px] text-slate-400">
                                {city.includes(",")
                                  ? city.slice(city.indexOf(",") + 1).trim()
                                  : city}
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              ))}
            </div>

            <p className="mt-2 text-[10px] text-slate-400">
              Start typing a city and select a matching location from the suggestions.
            </p>
          </div>

          {/* Work preference */}
          <div className="mt-7">
            <p className="text-[11px] uppercase tracking-[0.16em] font-bold text-slate-500">
              Work preference
            </p>

            <div className="relative mt-3">
              <select
                value={workType}
                onChange={(e) => onWorkTypeChange(e.target.value)}
                className="w-full h-12 appearance-none rounded-xl border border-slate-200 bg-white px-4 pr-10 text-[13px] text-slate-800 outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-400/10"
              >
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
                <option value="remote">Remote</option>
              </select>

              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>
          </div>

          {/* Summary */}
          <div className="mt-7 rounded-2xl border border-emerald-100 bg-emerald-50/60 px-5 py-4">
            <p className="text-[10px] uppercase tracking-[0.16em] font-bold text-emerald-700">
              Your job search will use
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {selectedInterests.map((interest) => (
                <span
                  key={interest}
                  className="px-2.5 py-1.5 rounded-lg border border-emerald-100 bg-white text-[10px] font-semibold text-emerald-700"
                >
                  {interest}
                </span>
              ))}

              {safeLocations
                .filter((item) => item.trim())
                .map((item, index) => (
                  <span
                    key={`${item}-${index}`}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[10px] font-semibold text-slate-600"
                  >
                    📍 {item.trim()}
                  </span>
                ))}

              <span className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[10px] font-semibold text-slate-600">
                {workType.replace("-", " ").replace(/\b\w/g, (c) =>
                  c.toUpperCase()
                )}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-7 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onSkip}
              disabled={saving}
              className="h-11 px-2 text-[13px] font-medium text-slate-500 hover:text-slate-800 disabled:opacity-40"
            >
              Skip for now
            </button>

            <button
              type="button"
              onClick={onSave}
              disabled={
                saving ||
                selectedInterests.length === 0 ||
                !safeLocations.some((item) => item.trim())
              }
              className="h-11 px-6 rounded-xl bg-emerald-500 text-white text-[12px] font-bold flex items-center gap-2 hover:bg-emerald-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Search size={15} />
              {saving ? "Finding jobs..." : "Show my jobs"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default InterestPopup;
