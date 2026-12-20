import { type Save, setDifficulty } from "@/game/calls";
import { choices, levels } from "@/game/difficulty";

export function Difficulty({
  s,
  update,
  newGame = false,
}: {
  s: Save;
  update: (s: Save) => void;
  newGame?: boolean;
}) {
  const selected = s.nextDifficulty ?? s.difficulty;
  const mode = levels[selected];
  return (
    <div className="difficulty">
      <h2>{newGame ? "New game difficulty" : "Difficulty"}</h2>
      <div role="group" aria-label="Difficulty">
        {choices.map((name) => (
          <button
            key={name}
            aria-pressed={selected === name}
            onClick={() => update(setDifficulty(s, name))}
          >
            {name}
            <small>{levels[name].label}</small>
          </button>
        ))}
      </div>
      <small>
        {newGame && (
          <>
            Starting loan · ${mode.debt.toLocaleString("en-US")}
            <br />
          </>
        )}
        {mode.extra + 1} residential · {mode.extra + 3} commercial repairs
        <br />
        {mode.clockRate}× clock · {mode.pullSeconds} s pipe pull
        <br />
        {mode.payPercent === 100
          ? "Standard pay"
          : Math.abs(mode.payPercent - 100) +
            "% " +
            (mode.payPercent > 100 ? "higher" : "lower") +
            " pay"}
        {" · "}
        {mode.sickness}× sick days
        <br />
        {mode.breakdown
          ? mode.breakdown + "% daily breakdown risk per vehicle"
          : "Scheduled service only"}
      </small>
      {s.nextDifficulty && (
        <small>Starts tomorrow. Today stays on {s.difficulty}.</small>
      )}
    </div>
  );
}
