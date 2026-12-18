export const CHARACTERS = [
  ["manipulator", "المناوِر", "يجبر خصمًا على دفع بطاقة أو يتلقى ضررًا."],
  ["gambler", "المقامر", "رهان عالي المخاطر؛ قد يضرب بقوة أو يخسر صحة."],
  ["collector", "الجامع", "يبني التركيز مع اللعب ثم يطلق ضربة مركزة."],
  ["assassin", "الفتّاك", "يضرب بقوة أكبر خصمًا منخفض الصحة."],
  ["guardian", "الحارس", "يمنح درعًا للاعب آخر لحماية انتقائية."],
  ["trickster", "المخادع", "يبدّل بطاقة عشوائية مع خصم."],
  ["strategist", "الاستراتيجي", "يتنبأ بفعل خصم ويكافأ إذا هاجم."],
  ["opportunist", "الانتهازي", "يعاقب خصمًا ضعيفًا أو يجمع درعًا."],
  ["survivor", "الناجي", "تزداد حمايته عندما تنخفض صحته."],
  ["controller", "متحكم الأدوار", "يعكس اتجاه ترتيب الأدوار."],
  ["copycat", "المقلّد", "ينسخ آخر قدرة توقيع مستخدمة بفعالية مخففة."],
  ["sacrificer", "المضحّي", "يخسر صحة ليطلق ضربة قوية."],
  ["hoarder", "المكدّس", "يسحب بطاقات كثيرة ويحتفظ بخياراته."],
  ["diplomat", "الدبلوماسي", "يعقد هدنة مؤقتة ويمنح الطرفين درعًا."],
  ["archivist", "أمين السجل", "يستعيد آخر بطاقة من المهملات."],
  ["duelist", "المبارز", "يحدد خصمًا ويكافأ على مواجهته."],
  ["ambusher", "المترصّد", "يضع كمينًا يزيد ضرر ضربته التالية."],
  ["saboteur", "المخرّب", "يفكك درع خصم ويلحق به ضررًا."],
  ["architect", "مهندس الميدان", "يفعّل عاصفة تزيد ضرر الهجمات مؤقتًا للجميع."],
  ["bounty", "صائد المتصدر", "يطارد صاحب الصحة الأعلى بضربة دقيقة."],
  ["mirror", "عاكس الضربة", "يجهز ردًا يعكس جزءًا من ضربة قادمة."],
  ["broker", "السمسار", "يسرق بطاقة من خصم ويعطيه بطاقة من يده."],
  ["sprinter", "عدّاء الإيقاع", "يسحب بطاقات ويجهز ضربة إضافية."],
  ["fortifier", "المتحصّن", "يبني درعًا قويًا مقابل هجمات أضعف."],
  ["chaos", "قائد الفوضى", "يخاطر بنتيجة عشوائية قد تساعده أو تكلفه صحة."],
  ["oracle", "العرّاف", "يتنبأ بإقصاء خصم؛ يصيب فيكسب بطاقات."],
  ["tempo", "سارق الإيقاع", "ينتزع بطاقة من خصم ويكسب موردًا إضافيًا."],
  ["scavenger", "النبّاش", "يستعيد حتى بطاقتين من المهملات."]
].map(([id, name, description]) => ({ id, name, description }));

export const CARD_TYPES = {
  strike: { name: "هجوم", symbol: "⚔️" },
  guard: { name: "درع", symbol: "🛡️" },
  trick: { name: "حيلة", symbol: "🌀" }
};

const MAX_HAND = 8;
const MAX_SHIELD = 5;
const HOSTILE_ABILITIES = new Set([
  "manipulator", "gambler", "assassin", "trickster", "strategist",
  "opportunist", "sacrificer", "duelist", "ambusher", "saboteur",
  "chaos", "tempo", "copycat", "bounty"
]);

function random(game) {
  game.rng = (game.rng * 1664525 + 1013904223) >>> 0;
  return game.rng / 4294967296;
}

function shuffled(game, items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random(game) * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function makeDeck() {
  const deck = [];
  for (let i = 0; i < 12; i++) {
    deck.push({ type: "strike", value: 1 + (i % 3) });
    deck.push({ type: "guard", value: 1 + ((i + 1) % 3) });
    deck.push({ type: "trick", value: 1 + ((i + 2) % 3) });
  }
  return deck;
}

function draw(game, player, amount = 1) {
  let drawn = 0;
  for (let i = 0; i < amount && player.hand.length < MAX_HAND; i++) {
    if (!game.deck.length && game.discard.length) {
      game.deck = shuffled(game, game.discard.splice(0));
    }
    if (!game.deck.length) break;
    player.hand.push(game.deck.pop());
    drawn++;
  }
  return drawn;
}

function log(game, message) {
  game.log.unshift(message);
  game.log.length = Math.min(game.log.length, 40);
}

function living(game) {
  return game.players.filter((player) => player.alive);
}

export function chooseTarget(game, actorIndex, preferredIndex) {
  const candidates = living(game).filter((player) => player.index !== actorIndex);
  if (!candidates.length) return null;
  const preferred = candidates.find((player) => player.index === preferredIndex);
  if (preferred) return preferred;
  return candidates.sort((a, b) => a.hp - b.hp || a.index - b.index)[0];
}

function damage(game, source, target, amount) {
  if (!target?.alive || amount <= 0) return 0;
  let remaining = amount;
  const absorbed = Math.min(target.shield, remaining);
  target.shield -= absorbed;
  remaining -= absorbed;
  if (target.mirror > 0 && remaining > 0) {
    target.mirror--;
    const reflected = Math.min(1, remaining);
    remaining -= reflected;
    if (source?.alive && source.index !== target.index) {
      source.hp = Math.max(0, source.hp - reflected);
      if (source.hp === 0) source.alive = false;
      log(game, `${target.name} عكس ${reflected} ضرر إلى ${source.name}.`);
    }
  }
  target.hp = Math.max(0, target.hp - remaining);
  log(game, `${target.name} تلقّى ${amount} ضررًا (${absorbed} امتصه الدرع).`);
  if (target.hp === 0) {
    target.alive = false;
    log(game, `خرج ${target.name} من المعركة!`);
    if (Number.isInteger(target.oracleMarkedBy)) {
      const oracle = game.players[target.oracleMarkedBy];
      if (oracle?.alive) {
        draw(game, oracle, 2);
        log(game, `${oracle.name} أصاب توقعه وحصل على بطاقتين.`);
      }
      target.oracleMarkedBy = null;
    }
  }
  return amount;
}

function dealStrike(game, actor, target, base, extra = 0) {
  let amount = base + extra + (game.stormTurns > 0 ? 1 : 0);
  if (actor.id === "assassin" && target.hp <= 2) amount++;
  if (actor.id === "hoarder" && actor.hand.length >= 8) amount++;
  if (actor.id === "fortifier") amount = Math.max(1, amount - 1);
  if (actor.id === "fortifier" && actor.fortifiedStrikes > 0) {
    amount = Math.max(1, amount - 1);
    actor.fortifiedStrikes--;
  }
  if (actor.id === "sprinter" && actor.tempo) {
    amount++;
    actor.tempo = false;
  }
  if (actor.id === "ambusher" && actor.ambushTarget === target.index) {
    amount += 2;
    actor.ambushTarget = null;
  }
  if (actor.id === "duelist" && actor.duelTarget === target.index) {
    amount++;
    actor.duelTarget = null;
  }
  if (target.predictedBy === actor.index) {
    amount++;
    target.predictedBy = null;
  }
  damage(game, actor, target, amount);
}

function pactBlocks(actor, target) {
  return actor.pactWith === target.index && actor.pactTurns > 0;
}

function playCard(game, actor, cardIndex, targetIndex) {
  const target = chooseTarget(game, actor.index, targetIndex);
  const [card] = actor.hand.splice(cardIndex, 1);
  if (!card) throw new Error("البطاقة المحددة لم تعد في اليد.");

  if (card.type === "strike") {
    if (!target) throw new Error("لا يوجد خصم صالح للهجوم.");
    if (pactBlocks(actor, target)) {
      actor.hand.push(card);
      throw new Error("الهدنة تمنع استهداف هذا اللاعب الآن.");
    }
    dealStrike(game, actor, target, card.value);
    log(game, `${actor.name} لعب بطاقة هجوم بقوة ${card.value} على ${target.name}.`);
  } else if (card.type === "guard") {
    const bonus = 0;
    const lowHealthBonus = actor.id === "survivor" && actor.hp <= 3 ? 1 : 0;
    actor.shield = Math.min(MAX_SHIELD, actor.shield + card.value + bonus + lowHealthBonus);
    log(game, `${actor.name} لعب درعًا واكتسب حماية.`);
  } else {
    if (actor.id === "trickster" && target?.hand.length && actor.hand.length) {
      const ownIndex = Math.floor(random(game) * actor.hand.length);
      const theirsIndex = Math.floor(random(game) * target.hand.length);
      const ownCard = actor.hand[ownIndex];
      actor.hand[ownIndex] = target.hand[theirsIndex];
      target.hand[theirsIndex] = ownCard;
      log(game, `${actor.name} بدّل بطاقة مع ${target.name}.`);
    } else if (target?.hand.length) {
      const stolen = target.hand.splice(Math.floor(random(game) * target.hand.length), 1)[0];
      if (actor.hand.length < MAX_HAND) actor.hand.push(stolen);
      else game.discard.push(stolen);
      log(game, `${actor.name} انتزع بطاقة من ${target.name}.`);
    } else {
      draw(game, actor, 1);
      log(game, `${actor.name} لعب حيلة وسحب بطاقة.`);
    }
  }
  game.discard.push(card);
  if (actor.id === "collector") actor.focus++;
}

function copyAbility(game, actor, target, copiedId) {
  if (!copiedId || copiedId === "copycat") {
    draw(game, actor, 1);
    return "لم توجد قدرة قابلة للنسخ؛ سحب المقلّد بطاقة.";
  }
  const before = actor.hp;
  const message = useAbilityEffect(game, actor, target, copiedId, true);
  actor.hp = Math.min(8, actor.hp + Math.max(0, before - actor.hp));
  return `نسخ المقلّد أثرًا مخففًا: ${message}`;
}

function useAbilityEffect(game, actor, target, id, copied = false) {
  switch (id) {
    case "manipulator":
      if (target.hand.length) game.discard.push(target.hand.pop());
      else damage(game, actor, target, 1);
      return `أجبر ${target.name} على دفع بطاقة أو تلقّي ضرر.`;
    case "gambler":
      if (random(game) < 0.65) damage(game, actor, target, copied ? 2 : 4);
      else {
        actor.hp = Math.max(1, actor.hp - 1);
        actor.mistakes++;
        if (Number.isInteger(actor.watchedBy)) {
          const watcher = game.players[actor.watchedBy];
          if (watcher?.alive) {
            draw(game, watcher, 1);
            watcher.shield = Math.min(MAX_SHIELD, watcher.shield + 1);
            log(game, `${watcher.name} استغل إخفاق الرهان.`);
          }
          actor.watchedBy = null;
        }
        log(game, `${actor.name} خسر الرهان ونقطة صحة.`);
      }
      return "خاض رهانًا عالي المخاطر.";
    case "collector":
      if (actor.focus >= 2) {
        actor.focus = 0;
        damage(game, actor, target, copied ? 2 : 3);
      } else {
        actor.focus++;
        draw(game, actor, 1);
      }
      return "جمع تركيزًا أو أطلقه في هجوم.";
    case "assassin":
      damage(game, actor, target, copied ? 1 : 2);
      return `شن هجومًا مركزًا على ${target.name}.`;
    case "guardian":
      target.shield = Math.min(MAX_SHIELD, target.shield + 1);
      return `منح ${target.name} درعًا.`;
    case "trickster":
      if (target.hand.length && actor.hand.length < MAX_HAND) {
        actor.hand.push(target.hand.splice(Math.floor(random(game) * target.hand.length), 1)[0]);
      } else draw(game, actor, 1);
      return `بدّل المخادع خططه ضد ${target.name}.`;
    case "strategist":
      target.predictedBy = actor.index;
      return `تنبأ الاستراتيجي بفعل ${target.name}؛ هجومه القادم سيتلقى ضررًا إضافيًا.`;
    case "opportunist":
      if (target.mistakes > 0) {
        target.mistakes--;
        damage(game, actor, target, 2);
        draw(game, actor, 1);
        return `استغل إخفاق ${target.name} لصالحه.`;
      }
      target.watchedBy = actor.index;
      return `راقب ${target.name} مترقبًا خطأه التالي.`;
    case "survivor":
      actor.shield = Math.min(MAX_SHIELD, actor.shield + (actor.hp <= 4 ? 1 : 0));
      return "فعّل دفاع الناجي.";
    case "controller":
      game.direction *= -1;
      draw(game, actor, 1);
      return "عكس اتجاه الأدوار.";
    case "copycat":
      return copyAbility(game, actor, target, game.lastAbility);
    case "sacrificer":
      if (actor.hand.length) game.discard.push(actor.hand.pop());
      else actor.hp = Math.max(1, actor.hp - 1);
      damage(game, actor, target, copied ? 2 : 4);
      return "ضحّى ببطاقة لإطلاق هجوم قوي.";
    case "hoarder":
      draw(game, actor, copied ? 1 : 2);
      return "سحب بطاقات ووسّع خياراته.";
    case "diplomat":
      actor.pactWith = target.index;
      target.pactWith = actor.index;
      actor.pactTurns = target.pactTurns = 2;
      return `عقد هدنة مؤقتة بين ${actor.name} و${target.name}.`;
    case "archivist": {
      const recovered = game.discard.pop();
      if (recovered && actor.hand.length < MAX_HAND) actor.hand.push(recovered);
      else if (recovered) game.discard.push(recovered);
      return recovered ? "استعاد آخر بطاقة مهملة." : "لم يجد بطاقة لاستعادتها.";
    }
    case "duelist":
      actor.duelTarget = target.index;
      return `تحدى ${target.name}؛ تزداد قوة هجومه التالي عليه.`;
    case "ambusher":
      actor.ambushTarget = target.index;
      return `نصب كمينًا لـ${target.name}.`;
    case "saboteur":
      target.shield = 0;
      damage(game, actor, target, 1);
      return `فكك درع ${target.name} وألحق به ضررًا.`;
    case "architect":
      game.stormTurns = 2;
      return "أطلق عاصفة تزيد ضرر الهجمات مؤقتًا للجميع.";
    case "bounty": {
      const leader = living(game)
        .filter((player) => player.index !== actor.index && !pactBlocks(actor, player))
        .sort((a, b) => b.hp - a.hp)[0] || target;
      damage(game, actor, leader, copied ? 1 : 1);
      return `طارد المتصدر ${leader.name}.`;
    }
    case "mirror":
      actor.mirror = 1;
      return "جهّز عكسًا لجزء من الضربة القادمة.";
    case "broker":
      if (target.hand.length && actor.hand.length) {
        const targetIndex = target.hand.reduce((best, card, index, cards) =>
          card.value > cards[best].value ? index : best, 0);
        const actorIndex = actor.hand.reduce((best, card, index, cards) =>
          card.value < cards[best].value ? index : best, 0);
        const card = target.hand.splice(targetIndex, 1)[0];
        target.hand.push(actor.hand.splice(actorIndex, 1)[0]);
        actor.hand.push(card);
      } else draw(game, actor, 1);
      return `أجرى مبادلة مع ${target.name}.`;
    case "sprinter":
      draw(game, actor, 2);
      actor.tempo = true;
      return "سحب بطاقتين وجهز ضربة إيقاع.";
    case "fortifier":
      actor.shield = Math.min(MAX_SHIELD, actor.shield + 1);
      actor.fortifiedStrikes = 3;
      return "بنى تحصينًا قويًا؛ هجماته أقل ضررًا.";
    case "chaos": {
      const roll = Math.floor(random(game) * 3);
      if (roll === 0) damage(game, actor, target, copied ? 1 : 2);
      else if (roll === 1) actor.shield = Math.min(MAX_SHIELD, actor.shield + 1);
      else {
        actor.hp = Math.max(1, actor.hp - 1);
        draw(game, actor, 1);
      }
      return "أطلق أثرًا فوضويًا عشوائيًا.";
    }
    case "oracle":
      target.oracleMarkedBy = actor.index;
      return `تنبأ العرّاف بمصير ${target.name}.`;
    case "tempo":
      if (target.hand.length) actor.hand.push(target.hand.pop());
      draw(game, actor, 1);
      return `سرق الإيقاع بطاقة من ${target.name} وسحب أخرى.`;
    case "scavenger": {
      let recovered = 0;
      while (recovered < 2 && game.discard.length && actor.hand.length < MAX_HAND) {
        actor.hand.push(game.discard.pop());
        recovered++;
      }
      return `استعاد النبّاش ${recovered} بطاقة من المهملات.`;
    }
    default:
      return "لم تُنفذ قدرة معروفة.";
  }
}

function finishTurn(game, actor) {
  if (actor.alive) draw(game, actor, 1);
  if (actor.alive && game.round >= 18) {
    actor.hp = Math.max(0, actor.hp - 1);
    log(game, `${actor.name} خسر نقطة صحة بسبب إنهاك المعركة.`);
    if (actor.hp === 0) actor.alive = false;
  }
  if (actor.pactTurns > 0) {
    actor.pactTurns--;
    if (!actor.pactTurns) actor.pactWith = null;
  }
  const alive = living(game);
  if (alive.length <= 1) {
    game.winner = alive[0] || null;
    game.over = true;
    return;
  }
  let next = actor.index;
  do {
    next = (next + game.direction + game.players.length) % game.players.length;
  } while (!game.players[next].alive);
  if ((game.direction === 1 && next <= actor.index) || (game.direction === -1 && next >= actor.index)) {
    game.round++;
    if (game.stormTurns > 0) game.stormTurns--;
  }
  game.currentIndex = next;
}

export function createGame(characterIds, seed = Date.now()) {
  if (characterIds.length !== 6) throw new Error("تتطلب المباراة ستة لاعبين بالضبط.");
  const game = {
    rng: seed >>> 0,
    players: characterIds.map((id, index) => {
      const character = CHARACTERS.find((item) => item.id === id);
      if (!character) throw new Error(`شخصية غير معروفة: ${id}`);
      return {
        ...character,
        index,
        name: index === 0 ? "أنت" : `لاعب ${index + 1}`,
        hp: 8,
        shield: 0,
        hand: [],
        alive: true,
        abilityUsed: false,
        focus: 0,
        mirror: 0,
        fortifiedStrikes: 0,
        tempo: false,
        abilityImpact: 0,
        mistakes: 0,
        watchedBy: null,
        pactWith: null,
        pactTurns: 0
      };
    }),
    deck: [],
    discard: [],
    log: [],
    currentIndex: 0,
    direction: 1,
    round: 1,
    stormTurns: 0,
    lastAbility: null,
    winner: null,
    over: false
  };
  game.deck = shuffled(game, makeDeck());
  for (const player of game.players) draw(game, player, 4);
  log(game, "بدأت المواجهة؛ آخر لاعب صامد يفوز.");
  return game;
}

export function takeTurn(game, action, targetIndex = null, cardIndex = null) {
  if (game.over) throw new Error("انتهت المباراة.");
  const actor = game.players[game.currentIndex];
  if (!actor?.alive) throw new Error("ليس لهذا اللاعب دور صالح.");
  const target = chooseTarget(game, actor.index, targetIndex);
  if (!target) {
    game.over = true;
    game.winner = actor;
    return game;
  }
  if (action === "ability") {
    if (actor.abilityUsed) throw new Error("استخدمت هذه الشخصية قدرتها بالفعل.");
    if (HOSTILE_ABILITIES.has(actor.id) && pactBlocks(actor, target)) {
      throw new Error("الهدنة تمنع استهداف هذا اللاعب الآن.");
    }
    actor.abilityUsed = true;
    const previousAbility = game.lastAbility;
    const actorBefore = { hp: actor.hp, hand: actor.hand.length, shield: actor.shield,     focus: actor.focus,
    mirror: actor.mirror,
    fortifiedStrikes: actor.fortifiedStrikes,
    pactTurns: actor.pactTurns };
    const targetBefore = {
      hp: target.hp,
      hand: target.hand.length,
      shield: target.shield,
      predictedBy: target.predictedBy,
      oracleMarkedBy: target.oracleMarkedBy,
      watchedBy: target.watchedBy,
      mistakes: target.mistakes
    };
    const actorMarksBefore = {
      duelTarget: actor.duelTarget,
      ambushTarget: actor.ambushTarget,
      direction: game.direction,
      stormTurns: game.stormTurns
    };
    game.lastAbility = actor.id;
    const message = actor.id === "copycat"
      ? copyAbility(game, actor, target, previousAbility)
      : useAbilityEffect(game, actor, target, actor.id);
    log(game, `${actor.name} — ${message}`);
    actor.abilityImpact += Math.max(0, targetBefore.hp - target.hp)
      + Math.max(0, targetBefore.hand - target.hand.length)
      + Math.max(0, targetBefore.shield - target.shield)
      + Math.max(0, actor.hp - actorBefore.hp)
      + Math.max(0, actor.hand.length - actorBefore.hand)
      + Math.max(0, actor.shield - actorBefore.shield)
      + Math.max(0, actor.focus - actorBefore.focus)
      + Math.abs(target.shield - targetBefore.shield)
      + Number(actor.mirror > actorBefore.mirror)
      + Number(actor.fortifiedStrikes > actorBefore.fortifiedStrikes)
      + Number(actor.pactTurns > actorBefore.pactTurns)
      + Number(target.predictedBy === actor.index && targetBefore.predictedBy !== actor.index)
      + Number(target.oracleMarkedBy === actor.index && targetBefore.oracleMarkedBy !== actor.index)
      + Number(target.watchedBy === actor.index && targetBefore.watchedBy !== actor.index)
      + Math.max(0, targetBefore.mistakes - target.mistakes)
      + Number(actor.duelTarget !== actorMarksBefore.duelTarget)
      + Number(actor.ambushTarget !== actorMarksBefore.ambushTarget)
      + Number(game.direction !== actorMarksBefore.direction)
      + Number(game.stormTurns > actorMarksBefore.stormTurns);
  } else if (action === "pass") {
    const hasLegalTarget = living(game).some((player) =>
      player.index !== actor.index && !pactBlocks(actor, player)
    );
    if (actor.hand.length && hasLegalTarget) {
      throw new Error("لا يمكنك تجاوز الدور ما دامت لديك بطاقات وهدف قانوني.");
    }
    log(game, `${actor.name} تجاوز الدور لعدم امتلاكه بطاقة أو هدفًا قانونيًا.`);
  } else if (action === "card") {
    if (!Number.isInteger(cardIndex) || cardIndex < 0 || cardIndex >= actor.hand.length) {
      throw new Error("اختر بطاقة صالحة من يدك.");
    }
    playCard(game, actor, cardIndex, targetIndex);
  } else {
    throw new Error("فعل غير معروف.");
  }
  finishTurn(game, actor);
  return game;
}

export function takeBotTurn(game, skill = "average") {
  const actor = game.players[game.currentIndex];
  if (!actor || !actor.alive || game.over) return game;
  const targets = living(game).filter((player) =>
    player.index !== actor.index && !pactBlocks(actor, player)
  );
  const target = skill === "beginner"
    ? targets[Math.floor(random(game) * targets.length)]
    : targets.sort((a, b) => (a.hp + a.shield * 0.5) - (b.hp + b.shield * 0.5) || a.index - b.index)[0];
  let useAbility = actor.hp <= 4 || random(game) < 0.25;
  if (actor.id === "gambler") useAbility = actor.hp >= 4 && random(game) < 0.25;
  if (actor.id === "sacrificer") useAbility = actor.hp > 2 && random(game) < 0.25;
  if (actor.id === "guardian" || actor.id === "fortifier" || actor.id === "mirror") {
    useAbility = actor.shield < 2 && random(game) < 0.4;
  }
  if (actor.id === "hoarder") useAbility = actor.hand.length < 5 && random(game) < 0.4;
  if (actor.id === "survivor") useAbility = actor.hp <= 5 && !actor.abilityUsed;
  if (actor.id === "opportunist") {
    useAbility = Boolean(target && (target.mistakes > 0 || (target.id === "gambler" && target.watchedBy == null)));
  }
  if (skill === "beginner") useAbility = actor.hp <= 3 || random(game) < 0.12;
  if (skill === "advanced") {
    useAbility = actor.hp <= 5 || random(game) < 0.45;
    if (actor.id === "gambler") useAbility = actor.hp >= 5 && random(game) < 0.45;
    if (actor.id === "sacrificer") useAbility = actor.hp > 3 && random(game) < 0.4;
    if (["guardian", "fortifier", "mirror"].includes(actor.id)) useAbility = actor.shield < 2;
    if (actor.id === "hoarder") useAbility = actor.hand.length < 6;
  }
  if (!actor.abilityUsed && useAbility
    && (target || !HOSTILE_ABILITIES.has(actor.id))) {
    return takeTurn(game, "ability", target?.index ?? chooseTarget(game, actor.index)?.index);
  }
  const guard = actor.hand.findIndex((card) => card.type === "guard");
  const strike = actor.hand.findIndex((card) => card.type === "strike");
  if (!actor.hand.length) return takeTurn(game, "pass");
  if (skill === "beginner" && actor.hand.length && random(game) < 0.5) {
    const cardIndex = Math.floor(random(game) * actor.hand.length);
    if (actor.hand[cardIndex].type !== "strike" || target) {
      return takeTurn(game, "card", actor.hand[cardIndex].type === "strike" ? target.index : null, cardIndex);
    }
  }
  if (actor.hp <= 4 && actor.shield < 2 && guard >= 0) return takeTurn(game, "card", null, guard);
  if (strike >= 0 && target) {
    const bestStrike = skill === "advanced"
      ? actor.hand.reduce((best, card, index) =>
        card.type === "strike" && card.value > actor.hand[best].value ? index : best, strike)
      : strike;
    return takeTurn(game, "card", target.index, bestStrike);
  }
  const safeCard = actor.hand.findIndex((card) => card.type !== "strike");
  if (safeCard >= 0) return takeTurn(game, "card", null, safeCard);
  return takeTurn(game, "pass");
}

export function simulateMatch(characterIds, seed = 1, maxTurns = 600, skills = []) {
  const game = createGame(characterIds, seed);
  let turns = 0;
  while (!game.over && turns < maxTurns) {
    takeBotTurn(game, skills[game.currentIndex] ?? "average");
    turns++;
  }
  return {
    winnerId: game.winner?.id ?? null,
    rounds: game.round,
    turns,
    over: game.over,
    players: game.players.map(({ id, index, abilityUsed, abilityImpact }) => ({
      id,
      index,
      skill: skills[index] ?? "average",
      abilityUsed,
      abilityImpact
    }))
  };
}
