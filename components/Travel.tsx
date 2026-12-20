import { supplyCost, type Save } from "@/game/calls";

type Trip = "Garage trip" | "Supply House";

export function TravelIcons({
  s,
  open,
  hud = false,
}: {
  s: Save;
  open: (trip: Trip) => void;
  hud?: boolean;
}) {
  const { price, minutes } = supplyCost(s);
  const knock = hud && !s.greeted && !s.done;
  const fare = `$${price} · ${minutes} min`;
  function icon(trip: Trip) {
    const base = trip === "Garage trip";
    const name = base
      ? s.shop.tier
        ? "Visit warehouse"
        : "Visit garage"
      : trip;
    return (
      <button
        className={
          "travelIcon" + (hud ? " store wood" + (base ? " garageRun" : "") : "")
        }
        disabled={knock}
        aria-label={knock ? name + " · Knock at the front door first" : name}
        title={name + " · " + (knock ? "Knock at the front door first" : fare)}
        onClick={() => open(trip)}
      >
        <span
          aria-hidden="true"
          style={{
            backgroundPosition: base
              ? s.shop.tier
                ? "100% center"
                : "0 center"
              : "50% center",
          }}
        />
      </button>
    );
  }
  const buttons = (
    <>
      {icon("Garage trip")}
      {icon("Supply House")}
    </>
  );
  return hud ? (
    buttons
  ) : (
    <div className="travelOptions">
      {buttons}
      <small>{fare}</small>
    </div>
  );
}
