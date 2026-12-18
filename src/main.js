import { CARD_TYPES, CHARACTERS, createGame, takeBotTurn, takeTurn } from "./game.js";

const $ = (selector) => document.querySelector(selector);
const setup = $("#setup");
const gameSection = $("#game");
const characterSelect = $("#character-select");
const description = $("#character-description");
const cosmeticSelect = $("#cosmetic-select");
const PROFILE_KEY = "hero-arena-profile";
const COSMETICS = [
  { id: "default", name: "الشفق البنفسجي", wins: 0 },
  { id: "neon", name: "نبض النيون — 3 انتصارات", wins: 3 },
  { id: "crimson", name: "وهج اللهب — 10 انتصارات", wins: 10 }
];
let game = null;
let botTimer = null;

function readProfile() {
  const empty = { matches: 0, wins: 0, cosmetic: "default" };
  const stored = localStorage.getItem(PROFILE_KEY);
  if (!stored) return empty;
  try {
    const profile = JSON.parse(stored);
    if (!Number.isInteger(profile.matches) || !Number.isInteger(profile.wins)) {
      throw new Error("ملف التقدم المحفوظ غير صالح.");
    }
    return { ...empty, ...profile };
  } catch (error) {
    console.error("تعذر قراءة تقدم اللعب المحفوظ:", error);
    return empty;
  }
}

const profile = readProfile();

function saveProfile() {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

function applyCosmetic() {
  const selected = COSMETICS.find((item) => item.id === profile.cosmetic && item.wins <= profile.wins);
  if (!selected) profile.cosmetic = "default";
  document.body.dataset.theme = profile.cosmetic;
}

function renderProfile() {
  $("#profile-record").textContent = `المباريات: ${profile.matches} · الانتصارات: ${profile.wins}`;
  const title = profile.wins >= 10 ? "أسطورة الساحة" : profile.wins >= 3 ? "منافس" : "متدرّب";
  $("#profile-title").textContent = `لقب: ${title}`;
  cosmeticSelect.replaceChildren(...COSMETICS.map((cosmetic) => {
    const option = document.createElement("option");
    option.value = cosmetic.id;
    option.textContent = cosmetic.wins <= profile.wins
      ? cosmetic.name
      : `${cosmetic.name} — مقفل`;
    option.disabled = cosmetic.wins > profile.wins;
    return option;
  }));
  cosmeticSelect.value = profile.cosmetic;
  applyCosmetic();
}

cosmeticSelect.addEventListener("change", () => {
  profile.cosmetic = cosmeticSelect.value;
  saveProfile();
  applyCosmetic();
});

for (const character of CHARACTERS) {
  const option = document.createElement("option");
  option.value = character.id;
  option.textContent = character.name;
  characterSelect.append(option);
}

function updateDescription() {
  const character = CHARACTERS.find((item) => item.id === characterSelect.value);
  description.textContent = character?.description ?? "";
}
characterSelect.addEventListener("change", updateDescription);
updateDescription();
renderProfile();

function startGame() {
  clearTimeout(botTimer);
  const chosen = characterSelect.value;
  const others = CHARACTERS.filter((character) => character.id !== chosen);
  const bots = [];
  while (bots.length < 5) {
    const index = Math.floor(Math.random() * others.length);
    bots.push(others.splice(index, 1)[0].id);
  }
  game = createGame([chosen, ...bots], Math.floor(Math.random() * 2 ** 32));
  setup.classList.add("hidden");
  gameSection.classList.remove("hidden");
  render();
}

function render() {
  if (!game) return;
  if (game.over && !game.recorded) {
    game.recorded = true;
    profile.matches++;
    if (game.winner?.index === 0) profile.wins++;
    if (!COSMETICS.some((item) => item.id === profile.cosmetic && item.wins <= profile.wins)) {
      profile.cosmetic = "default";
    }
    saveProfile();
    renderProfile();
  }
  $("#round").textContent = game.round;
  $("#weather").textContent = game.stormTurns > 0 ? `عاصفة (${game.stormTurns})` : "هادئ";
  const current = game.players[game.currentIndex];
  $("#turn-label").textContent = game.over ? "انتهت المباراة" : current?.name ?? "—";
  const isHumanTurn = !game.over && current?.index === 0;
  $("#status").textContent = game.over
    ? `انتهت المباراة — الفائز: ${game.winner?.name ?? "لا أحد"}`
    : isHumanTurn ? "اختر بطاقة أو استخدم قدرة شخصيتك مرة واحدة." : "الخصوم يفكرون...";

  $("#players").replaceChildren(...game.players.map((player) => {
    const card = document.createElement("article");
    card.className = `player${!player.alive ? " dead" : ""}${player.index === game.currentIndex && !game.over ? " current" : ""}`;
    const name = document.createElement("h3");
    name.textContent = player.name;
    const character = document.createElement("div");
    character.className = "power";
    character.textContent = CHARACTERS.find((item) => item.id === player.id).name;
    const stats = document.createElement("div");
    stats.className = "stats";
    stats.textContent = `❤️ ${player.hp}   🛡️ ${player.shield}   🃏 ${player.hand.length}`;
    const ability = document.createElement("p");
    ability.className = "muted";
    ability.textContent = player.abilityUsed ? "القدرة استُخدمت" : "القدرة متاحة";
    card.append(name, character, stats, ability);
    return card;
  }));

  const targetSelect = $("#target-select");
  const currentPlayer = game.players[0];
  const targets = game.players.filter((player) => player.alive && player.index !== 0);
  targetSelect.replaceChildren(...targets.map((player) => {
    const option = document.createElement("option");
    option.value = player.index;
    option.textContent = `${player.name} — ${player.hp} صحة`;
    option.disabled = currentPlayer.pactWith === player.index && currentPlayer.pactTurns > 0;
    return option;
  }));
  targetSelect.disabled = !isHumanTurn || targets.length === 0;

  const abilityButton = $("#ability-button");
  abilityButton.disabled = !isHumanTurn || currentPlayer.abilityUsed;
  abilityButton.textContent = `استخدم القدرة: ${CHARACTERS.find((item) => item.id === currentPlayer.id).name}`;
  const hasLegalTarget = targets.some((player) =>
    currentPlayer.pactWith !== player.index || currentPlayer.pactTurns <= 0
  );
  $("#pass-button").disabled = !isHumanTurn || (currentPlayer.hand.length > 0 && hasLegalTarget);

  const hand = $("#hand");
  hand.replaceChildren(...(currentPlayer?.hand ?? []).map((card, index) => {
    const button = document.createElement("button");
    button.className = "card";
    const selectedTarget = Number(targetSelect.value);
    const targetIsPactPartner = currentPlayer.pactWith === selectedTarget && currentPlayer.pactTurns > 0;
    button.disabled = !isHumanTurn || (card.type === "strike" && targetIsPactPartner);
    button.innerHTML = `<span>${CARD_TYPES[card.type].symbol} ${CARD_TYPES[card.type].name}</span><span class="value">${card.value}</span>`;
    button.addEventListener("click", () => act("card", index));
    return button;
  }));

  $("#log").replaceChildren(...game.log.map((entry) => {
    const item = document.createElement("li");
    item.textContent = entry;
    return item;
  }));
  if (game.over && game.winner?.index === 0) {
    const winner = document.createElement("li");
    winner.className = "winner";
    winner.textContent = "فزت بالمواجهة!";
    $("#log").prepend(winner);
  }
  if (!game.over && current?.index !== 0) scheduleBot();
}

function act(action, cardIndex = null) {
  try {
    const target = Number($("#target-select").value);
    takeTurn(game, action, Number.isNaN(target) ? null : target, cardIndex);
    render();
  } catch (error) {
    $("#status").textContent = error.message;
  }
}

function scheduleBot() {
  if (botTimer) return;
  botTimer = setTimeout(() => {
    botTimer = null;
    if (!game || game.over || game.players[game.currentIndex]?.index === 0) return;
    try {
      takeBotTurn(game);
    } catch (error) {
      game.log.unshift(`تعذر إكمال دور الخصم: ${error.message}`);
      game.over = true;
    }
    render();
  }, 650);
}

$("#start-button").addEventListener("click", startGame);
$("#new-game").addEventListener("click", startGame);
$("#ability-button").addEventListener("click", () => act("ability"));
$("#pass-button").addEventListener("click", () => act("pass"));
