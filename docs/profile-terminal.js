(() => {
  "use strict";

  const root = document.querySelector("[data-live-terminal]");
  if (!root) return;

  const output = root.querySelector("[data-terminal-output]");
  const prompt = root.querySelector("[data-terminal-prompt]");
  const command = root.querySelector("[data-terminal-command]");
  const clock = root.querySelector("[data-terminal-clock]");
  if (!output || !prompt || !command) return;

  const sequence = [
    { prompt: "$", text: "whoami --scope=professional", kind: "command" },
    { prompt: ">", text: "Ahmed El Garhy // Founder @ GARHY TECH", kind: "result" },
    { prompt: "$", text: "security.posture --mode=defensive", kind: "command" },
    { prompt: ">", text: "least privilege :: defense in depth :: verification", kind: "result" },
    { prompt: "$", text: "map trust-boundaries --target=owned-systems", kind: "command" },
    { prompt: ">", text: "identity / APIs / cloud / deployment / observability", kind: "result" },
    { prompt: "$", text: "while (systems.live) { observe(); test(); improve(); }", kind: "command" }
  ];

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const localTime = () => {
    if (clock) clock.textContent = new Intl.DateTimeFormat(undefined, {
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
    }).format(new Date());
  };
  localTime();
  window.setInterval(localTime, 1000);

  if (reducedMotion) {
    for (const item of sequence) {
      const line = document.createElement("div");
      line.className = "console-line" + (item.kind === "result" ? " is-result" : "");
      const linePrompt = document.createElement("span");
      linePrompt.className = "console-prompt";
      linePrompt.textContent = item.prompt;
      const lineText = document.createElement("span");
      lineText.className = "console-text";
      lineText.textContent = item.text;
      line.append(linePrompt, lineText);
      output.append(line);
    }
    prompt.textContent = ">";
    command.textContent = "visual feed paused — reduced motion preference";
    return;
  }

  let lineIndex = 0;
  let characterIndex = 0;
  let active = true;
  let timer = 0;

  const pause = (duration) => new Promise((resolve) => {
    timer = window.setTimeout(resolve, duration);
  });

  const run = async () => {
    while (active) {
      if (document.hidden) {
        await pause(500);
        continue;
      }

      const item = sequence[lineIndex];
      prompt.textContent = item.prompt;
      command.textContent = "";

      while (characterIndex < item.text.length && active) {
        command.textContent += item.text.charAt(characterIndex);
        characterIndex += 1;
        await pause(item.kind === "result" ? 19 : 27);
        if (document.hidden) await pause(500);
      }

      if (!active) break;
      const line = document.createElement("div");
      line.className = "console-line" + (item.kind === "result" ? " is-result" : "");
      const linePrompt = document.createElement("span");
      linePrompt.className = "console-prompt";
      linePrompt.textContent = item.prompt;
      const lineText = document.createElement("span");
      lineText.className = "console-text";
      lineText.textContent = item.text;
      line.append(linePrompt, lineText);
      output.append(line);

      if (output.children.length > 6) output.firstElementChild.remove();
      command.textContent = "";
      characterIndex = 0;
      lineIndex = (lineIndex + 1) % sequence.length;
      await pause(item.kind === "result" ? 700 : 420);
    }
  };

  run().catch(() => {
    active = false;
    prompt.textContent = ">";
    command.textContent = "visual feed paused";
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && timer) window.clearTimeout(timer);
  }, { passive: true });
})();
