function summary(game, mode, facilities) {
  const modeName = { solo: "Solo", local: "Pass and play", online: "Private room" }[mode] || mode;
  const result = game.phase !== "over" ? "In progress" :
    game.winner == null ? "Draw" : game.players[game.winner].name + " wins";
  return [
    "Commissioner’s Race · Community Alpha 3",
    [game.commission ? "Grand Commission" : modeName, "Turn " + game.turn, result].join(" · "),
    ...game.players.map(p => [
      p.name + " — " + Math.max(0, p.hp) + "/" + p.maxHP + " HP", "Ward " + p.ward,
      p.mana + "/" + p.capacity + " mana", p.affinities.join(", ") || "No attunement",
      p.board.length + " Units", p.hand.length + " in hand", p.deck.length + " in deck",
      p.discard.length + " discarded", ...p.config.modules.map(id => facilities[id].name)
    ].join(" · "))
  ];
}

function turnLabel(event) {
  return event.turn ? "Turn " + event.turn + (event.activeName ? " · " + event.activeName : "") : "Setup";
}

export function matchReport(game, mode, facilities) {
  const lines = summary(game, mode, facilities);
  let previous;
  for (const event of [...game.log].reverse()) {
    if (previous !== event.turn) {
      lines.push("", turnLabel(event));
      previous = event.turn;
    }
    lines.push(event.text);
  }
  return lines.join("\n");
}

export function mountLog(dialog, readGame, readMode, facilities) {
  const button = dialog.querySelector("#copy-match");
  const status = dialog.querySelector("[role=status]");
  const field = dialog.querySelector("textarea");
  const list = dialog.querySelector("ol");
  function reset() {
    field.value = "";
    field.parentElement.hidden = true;
    status.textContent = "";
  }
  dialog.addEventListener("close", reset);
  button.addEventListener("click", async () => {
    const game = readGame();
    if (!game) return;
    reset();
    const report = matchReport(game, readMode(), facilities);
    try {
      await navigator.clipboard.writeText(report);
      status.textContent = "Match details copied.";
    } catch {
      field.parentElement.hidden = false;
      field.value = report;
      field.focus();
      field.select();
      status.textContent = "Use Copy on the selected text.";
    }
  });
  return function update() {
    const game = readGame();
    if (!game) return;
    dialog.querySelector(".match-summary").textContent = summary(game, readMode(), facilities).slice(1).join("\n");
    const rows = game.log.map((event, index) => {
      const row = document.createElement("li");
      const badge = document.createElement("span");
      badge.textContent = game.log[index-1]?.turn === event.turn ? "" : turnLabel(event);
      if (badge.textContent) badge.style.display = "block";
      if (badge.textContent) row.append(badge);
      row.append(event.text);
      return row;
    });
    list.replaceChildren(...rows);
    if (!dialog.open) list.scrollTop = 0;
  };
}
