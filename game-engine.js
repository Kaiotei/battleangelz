// ========================================
// BATTLEANGELZ — SERIES 1: GENESIS — GAME ENGINE
// Fast-paced 6v6 Angel lineup TCG
// ========================================

const API_BASE = (window.location.origin && window.location.origin !== 'null') ? window.location.origin : '';

// ── ANGEL ART PATHS ──
// Map angel names (lowercase) to their art image files.
// Angels without art will show a gradient fallback.
const ANGEL_ART = {
    'aurora':     'assets/angels/aurora.png',
    'umbrax':     'assets/angels/umbrax.png',
    'gothara':    'assets/angels/gothara.png',
    'palmeria':   'assets/angels/palmeria.png',
    'cybrix':     'assets/angels/cybrix.png',
    'elysera':    'assets/angels/elysera.png',
    'cheruna':    'assets/angels/cheruna.png',
    'harlequinn': 'assets/angels/harlequinn.png',
    'sylvara':    'assets/angels/sylvara.png',
    'gearon':     'assets/angels/gearon.png',
    'aquara':     'assets/angels/aquara.png',
    'saharyn':    'assets/angels/saharyn.png',
    'neonix':     'assets/angels/neonix.png',
    'titanor':    'assets/angels/titanor.png',
    'glacira':    'assets/angels/glacira.png',
    'ignara':     'assets/angels/ignara.png',
    'stormyn':    'assets/angels/stormyn.png',
    'nyxara':     'assets/angels/nyxara.png',
    'petalyn':    'assets/angels/petalyn.png',
    'astralor':   'assets/angels/astralor.png',
    'luneth':     'assets/angels/luneth.png',
    'equinora':   'assets/angels/equinora.png',
    'oakara':     'assets/angels/oakara.png',
    'quantara':   'assets/angels/quantara.png',
    'maskara':    'assets/angels/maskara.png',
    'sugaris':    'assets/angels/sugaris.png',
    'brassor':    'assets/angels/brassor.png',
    'tritaraen':  'assets/angels/tritaraen.png',
    'amanitas':   'assets/angels/amanitas.png',
    'volzare':    'assets/angels/volzare.png',
    'zephy':      'assets/angels/zephy.png',
    'harmonis':   'assets/angels/harmonis.png',
    'ferox':      'assets/angels/ferox.png'
};

function getAngelArtPath(angelName) {
    const key = angelName.toLowerCase();
    return ANGEL_ART[key] || null;
}

// ── GAME CONSTANTS ──
const ANGELS_PER_LINEUP = 6;
const SUPPORTS_PER_HAND = 6;
const VANQUISHES_TO_WIN = 4;
const BASE_AP_REGEN = 100;
const MAX_COPIES_PER_ANGEL = 2;

// ── AUTH & WALLET STATE ──
let currentUser = null;
let currentUsername = '';
let connectedWallet = null;
let userNFTs = [];
let userNFTDeck = [];
let useNFTDeck = false;
// Collection address — will be set once minted. Server-side env var takes priority.
const BATTLEANGELZ_COLLECTION_ADDRESS = null;

// ── MULTIPLAYER STATE ──
let socket = null;
let isMultiplayer = false;
let opponentUsername = '';
let gameCode = '';
let isHost = false;

// ── STORAGE HELPERS ──
function storeValue(key, value) {
    try { sessionStorage.setItem(key, value); } catch (e) { /* ignore */ }
    try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
}
function retrieveValue(key) {
    try { const v = sessionStorage.getItem(key); if (v !== null) return v; } catch (e) { /* ignore */ }
    try { return localStorage.getItem(key); } catch (e) { /* ignore */ }
    return null;
}
function clearValue(key) {
    try { sessionStorage.removeItem(key); } catch (e) { /* ignore */ }
    try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
}

// ── GAME STATE ──
const gameState = {
    // Lineup arrays (index 0 = Active Angel, rest = lineup left-to-right)
    playerLineup: [],
    opponentLineup: [],
    // Support hands
    playerSupports: [],
    opponentSupports: [],
    // Scores (vanquishes)
    playerVanquishes: 0,
    opponentVanquishes: 0,
    // Turn tracking
    turnPhase: 'setup', // setup | playerTurn | opponentTurn | gameOver
    turnNumber: 0,
    currentPlayer: null, // 'player' | 'opponent'
    hasPromoted: false,
    hasPlayedSupport: false,
    hasAttacked: false,
    attackBoost: 0, // from Burst Nova support
    shieldActive: false, // from Shield Veil support
    // Melody Chain global counter
    melodyChainGlobal: { player: 0, opponent: 0 },
    // AI timeout
    aiTurnTimeout: null
};

// ── LOG SYSTEM ──
const LOG_TYPING_SPEED = 10;
const logQueue = [];
let isTypingLog = false;

function logBattle(message, type = 'normal') {
    const logContent = document.getElementById('logContent');
    if (!logContent) return;

    const p = document.createElement('p');
    p.className = `log-${type}`;
    
    const typeColors = {
        damage: '#d888a8',
        heal: '#7eb8ff',
        effect: '#b88cff',
        support: '#a0c0e8',
        vanquish: '#f0a0d0',
        system: '#8888aa',
        normal: '#d8daf0'
    };
    p.style.color = typeColors[type] || '#ffffff';
    p.textContent = message;
    logContent.appendChild(p);
    logContent.scrollTop = logContent.scrollHeight;
}

// ── COIN FLIP ──
function flipCoin() {
    return Math.random() < 0.5 ? 'heads' : 'tails';
}

function flipCoins(count) {
    const results = [];
    for (let i = 0; i < count; i++) results.push(flipCoin());
    return results;
}

// ── TYPE ADVANTAGE ──
function calculateTypeDamage(baseDamage, attackerType, defenderType, ignoreResistance = false, ignoreAll = false) {
    if (ignoreAll) return baseDamage;
    
    let damage = baseDamage;
    const chart = TYPE_CHART[attackerType];
    if (!chart) return damage;

    // Weakness: defender is weak to attacker type
    const defenderChart = TYPE_CHART[defenderType];
    if (defenderChart && defenderChart.weakTo === attackerType) {
        damage += WEAKNESS_BONUS;
    }
    // Resistance: defender resists attacker type
    if (!ignoreResistance && defenderChart && defenderChart.resistsFrom === attackerType) {
        damage -= RESISTANCE_REDUCTION;
    }

    return Math.max(0, damage);
}

// ── BATTLE ANIMATIONS ──
function getAnimationType(angelType) {
    if (angelType === 'fire') return 'fire';
    if (angelType === 'water' || angelType === 'psychic') return 'ice';
    if (angelType === 'lightning') return 'lightning';
    return 'normal';
}

function playAttackAnimation(attackerType, isPlayer) {
    const gameContainer = document.querySelector('.game-container');
    const attackerCard = isPlayer ?
        document.getElementById('playerActive') :
        document.getElementById('oppActive');
    const defenderCard = isPlayer ?
        document.getElementById('oppActive') :
        document.getElementById('playerActive');

    if (!attackerCard || !gameContainer) return;

    const animType = getAnimationType(attackerType);

    if (animType === 'fire') {
        attackerCard.classList.add('fire-attack');
        createFireParticles();
        if (defenderCard) {
            launchElementalProjectile('fire', attackerCard, defenderCard);
            triggerImpactFlash(defenderCard, 'fire');
        }
        setTimeout(() => attackerCard.classList.remove('fire-attack'), 1000);

    } else if (animType === 'ice') {
        attackerCard.classList.add('ice-attack');
        createIceParticles();
        if (defenderCard) {
            launchElementalProjectile('ice', attackerCard, defenderCard);
            triggerImpactFlash(defenderCard, 'ice');
        }
        setTimeout(() => attackerCard.classList.remove('ice-attack'), 1000);

    } else if (animType === 'lightning') {
        attackerCard.classList.add('lightning-attack');
        if (defenderCard) {
            launchElementalProjectile('lightning', attackerCard, defenderCard);
            triggerImpactFlash(defenderCard, 'normal');
        }
        setTimeout(() => attackerCard.classList.remove('lightning-attack'), 800);

    } else {
        // Normal / all other types: screen shake + flash
        gameContainer.classList.add('screen-shake');
        if (defenderCard) {
            triggerImpactFlash(defenderCard, 'normal');
        }
        setTimeout(() => gameContainer.classList.remove('screen-shake'), 500);
    }
}

function createFireParticles() {
    const container = document.createElement('div');
    container.className = 'fire-particles';
    document.body.appendChild(container);

    for (let i = 0; i < 12; i++) {
        const particle = document.createElement('div');
        particle.className = 'fire-particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDelay = (Math.random() * 0.5) + 's';
        container.appendChild(particle);
    }

    setTimeout(() => container.remove(), 1500);
}

function createIceParticles() {
    const container = document.createElement('div');
    container.className = 'ice-particles';
    document.body.appendChild(container);

    for (let i = 0; i < 15; i++) {
        const particle = document.createElement('div');
        particle.className = 'ice-particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDelay = (Math.random() * 0.5) + 's';
        container.appendChild(particle);
    }

    setTimeout(() => container.remove(), 2000);
}

function launchElementalProjectile(type, sourceEl, targetEl) {
    if (!sourceEl || !targetEl) return;

    const sourceRect = sourceEl.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();

    const startX = sourceRect.left + (sourceRect.width / 2);
    const startY = sourceRect.top + (sourceRect.height / 2);
    const endX = targetRect.left + (targetRect.width / 2);
    const endY = targetRect.top + (targetRect.height / 2);

    const projectile = document.createElement('div');
    projectile.className = type === 'fire' ? 'fire-projectile' :
                           type === 'ice' ? 'ice-projectile' : 'lightning-projectile';
    projectile.style.left = `${startX}px`;
    projectile.style.top = `${startY}px`;
    projectile.style.marginLeft = '-20px';
    projectile.style.marginTop = '-20px';
    document.body.appendChild(projectile);

    const deltaX = endX - startX;
    const deltaY = endY - startY;

    const keyframes = [
        { transform: 'translate(0, 0) scale(0.7)', opacity: 1 },
        { transform: `translate(${deltaX * 0.6}px, ${deltaY * 0.6}px) scale(1.1)`, opacity: 0.9 },
        { transform: `translate(${deltaX}px, ${deltaY}px) scale(0.8)`, opacity: 0 }
    ];
    const timing = { duration: 700, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' };

    if (projectile.animate) {
        const anim = projectile.animate(keyframes, timing);
        anim.onfinish = () => projectile.remove();
    } else {
        projectile.style.transform = `translate(${deltaX}px, ${deltaY}px) scale(0.8)`;
        projectile.style.opacity = '0';
        setTimeout(() => projectile.remove(), timing.duration);
    }
}

function triggerImpactFlash(targetEl, type) {
    if (!targetEl) return;

    const baseClass = 'hit-flash';
    const typeClass = type === 'fire' ? 'hit-flash-fire' :
                      type === 'ice' ? 'hit-flash-ice' : 'hit-flash-normal';

    targetEl.classList.remove(baseClass, 'hit-flash-fire', 'hit-flash-ice', 'hit-flash-normal');
    void targetEl.offsetWidth; // force reflow
    targetEl.classList.add(baseClass, typeClass);

    setTimeout(() => targetEl.classList.remove(baseClass, typeClass), 500);
}

function playHealAnimation(cardEl) {
    if (!cardEl) return;

    // Glow on card
    cardEl.classList.add('heal-glow');
    setTimeout(() => cardEl.classList.remove('heal-glow'), 800);

    // Sparkle particles
    const rect = cardEl.getBoundingClientRect();
    const container = document.createElement('div');
    container.className = 'heal-sparkles';
    container.style.left = (rect.left + rect.width / 2) + 'px';
    container.style.top = (rect.top + rect.height / 2) + 'px';
    document.body.appendChild(container);

    for (let i = 0; i < 10; i++) {
        const sparkle = document.createElement('div');
        sparkle.className = 'heal-sparkle';
        sparkle.style.left = Math.random() * 100 + '%';
        sparkle.style.top = (40 + Math.random() * 60) + '%';
        sparkle.style.animationDelay = (Math.random() * 0.4) + 's';
        container.appendChild(sparkle);
    }

    setTimeout(() => container.remove(), 1600);
}

function playVanquishAnimation(cardEl) {
    if (!cardEl) return;

    cardEl.classList.add('vanquish-flash');
    setTimeout(() => cardEl.classList.remove('vanquish-flash'), 600);

    // Screen shake on vanquish
    const gameContainer = document.querySelector('.game-container');
    if (gameContainer) {
        gameContainer.classList.add('screen-shake');
        setTimeout(() => gameContainer.classList.remove('screen-shake'), 500);
    }
}

// Resolve a card object to its on-screen DOM element
function getCardElement(card, owner) {
    if (!card) return null;
    const lineup = getLineup(owner);
    const idx = lineup.indexOf(card);
    if (idx === 0) {
        return document.getElementById(owner === 'player' ? 'playerActive' : 'oppActive');
    }
    // Lineup cards — look for small cards in the lineup zone
    const prefix = owner === 'player' ? 'playerLineup' : 'oppLineup';
    return document.getElementById(`${prefix}${idx}`);
}

// ── DAMAGE / HEAL HELPERS ──
function applyDamage(card, amount, ignorePrevention = false) {
    if (!card || card.hp <= 0) return 0;

    // Check invincibility
    if (!ignorePrevention && card.invincible) {
        logBattle(`${card.name} is invincible — no damage taken!`, 'effect');
        return 0;
    }
    // Check evade
    if (!ignorePrevention && card.evading) {
        logBattle(`${card.name} evades the attack!`, 'effect');
        card.evading = false;
        return 0;
    }

    // Damage shield
    let finalDmg = amount;
    if (!ignorePrevention && card.damageShield > 0) {
        finalDmg = Math.max(0, finalDmg - card.damageShield);
    }

    // Throne's Fortitude blessing — -20 damage from all attacks
    if (card.blessing === 'thrones_fortitude') {
        finalDmg = Math.max(0, finalDmg - BLESSINGS.thrones_fortitude.damageReduction);
    }

    // Weakened (from Shield Veil support on opponent field)
    if (gameState.shieldActive && card === getActiveAngel('player')) {
        // Shield was on the opposing active
    }

    card.hp = Math.max(0, card.hp - finalDmg);
    card.damageCounters += finalDmg;
    return finalDmg;
}

function healCard(card, amount) {
    if (!card || card.hp <= 0) return 0;
    const before = card.hp;
    card.hp = Math.min(card.maxHp, card.hp + amount);
    const healed = card.hp - before;
    // Play heal sparkle animation if HP was actually restored
    if (healed > 0) {
        const owner = gameState.playerLineup.includes(card) ? 'player' : 'opponent';
        const el = getCardElement(card, owner);
        playHealAnimation(el);
    }
    return healed;
}

function drainAP(card, amount) {
    if (!card) return;
    card.ap = Math.max(0, card.ap - amount);
}

function restoreAP(card, amount) {
    if (!card) return;
    card.ap = Math.min(card.maxAp, card.ap + amount);
}

// ── LINEUP HELPERS ──
function getActiveAngel(owner) {
    const lineup = owner === 'player' ? gameState.playerLineup : gameState.opponentLineup;
    return lineup.length > 0 ? lineup[0] : null;
}

function getLineup(owner) {
    return owner === 'player' ? gameState.playerLineup : gameState.opponentLineup;
}

function getSupports(owner) {
    return owner === 'player' ? gameState.playerSupports : gameState.opponentSupports;
}

function getLivingAngels(owner) {
    return getLineup(owner).filter(a => a && a.hp > 0);
}

function removeVanquished(owner) {
    const lineup = getLineup(owner);
    const vanquished = [];
    for (let i = lineup.length - 1; i >= 0; i--) {
        if (lineup[i] && lineup[i].hp <= 0) {
            vanquished.push(lineup[i]);
            lineup.splice(i, 1);
        }
    }
    return vanquished;
}

function promoteAngel(owner, index) {
    const lineup = getLineup(owner);
    if (index <= 0 || index >= lineup.length) return false;
    if (lineup[index].lockedPromote) {
        logBattle(`${lineup[index].name} is locked and cannot be promoted!`, 'effect');
        return false;
    }
    const angel = lineup.splice(index, 1)[0];
    angel.promotedThisTurn = true;
    lineup.unshift(angel);
    logBattle(`${angel.name} promoted to Active position!`, 'system');
    
    // Virtue's Summons — first time becoming active
    if (angel.blessing === 'virtues_summons' && !angel.virtueUsed) {
        angel.virtueUsed = true;
        logBattle(`${angel.name}'s Virtue's Summons activates! (Future: add Angel to lineup)`, 'effect');
    }
    
    return true;
}

// ── AP REGEN (Start of Turn) ──
function applyAPRegen(owner) {
    const lineup = getLivingAngels(owner);
    for (const angel of lineup) {
        let regen = BASE_AP_REGEN;
        // Seraph's Radiance blessing
        if (angel.blessing === 'seraphs_radiance') {
            regen += BLESSINGS.seraphs_radiance.apRegenBonus;
        }
        restoreAP(angel, regen);
    }
}

// ── STATUS EFFECTS (Between Turns) ──
function processStatusEffects(owner) {
    const lineup = getLivingAngels(owner);
    for (const angel of lineup) {
        // Burn damage
        if (angel.burned) {
            const burnDmg = 20;
            applyDamage(angel, burnDmg, true);
            logBattle(`${angel.name} takes ${burnDmg} burn damage!`, 'damage');
        }
        // Curse counters
        if (angel.curseCounters > 0) {
            const curseDmg = angel.curseCounters * 10;
            applyDamage(angel, curseDmg, true);
            angel.curseCounters = Math.max(0, angel.curseCounters - 1);
            logBattle(`${angel.name} takes ${curseDmg} curse damage! (${angel.curseCounters} counters remain)`, 'damage');
        }
        // Clear one-turn effects
        angel.promotedThisTurn = false;
        angel.weakened = Math.max(0, angel.weakened - 1); // decay
        angel.damageShield = 0;
        angel.invincible = false;
        angel.evading = false;
        angel.mirrorActive = false;
    }
}

// ── CHECK VANQUISHES ──
function checkVanquishes(owner) {
    // Find vanquished cards and play animation BEFORE removing from lineup
    const lineup = getLineup(owner);
    const vanquishedAngels = lineup.filter(a => a && a.hp <= 0);
    
    // Trigger vanquish flash on DOM elements while they still exist
    for (const angel of vanquishedAngels) {
        const el = getCardElement(angel, owner);
        playVanquishAnimation(el);
    }

    const vanquished = removeVanquished(owner);
    const scorer = owner === 'player' ? 'opponent' : 'player';
    
    for (const angel of vanquished) {
        if (scorer === 'player') {
            gameState.playerVanquishes++;
        } else {
            gameState.opponentVanquishes++;
        }
        logBattle(`${angel.name} has been VANQUISHED!`, 'vanquish');
    }

    updateScoreDisplay();

    // Check win conditions
    if (gameState.playerVanquishes >= VANQUISHES_TO_WIN || gameState.opponentLineup.length === 0) {
        endGame('player');
        return true;
    }
    if (gameState.opponentVanquishes >= VANQUISHES_TO_WIN || gameState.playerLineup.length === 0) {
        endGame('opponent');
        return true;
    }
    return false;
}

// ── ATTACK EXECUTION ──
function executeAttack(attacker, defender, attackKey, attackerOwner) {
    const attack = ANGEL_ATTACKS[attackKey];
    if (!attack) {
        logBattle('Unknown attack!', 'system');
        return false;
    }

    // Check AP
    if (attacker.ap < attack.apCost) {
        logBattle(`${attacker.name} is Exhausted — not enough AP for ${attack.name}!`, 'system');
        return false;
    }

    // Check silenced
    if (attacker.silenced) {
        logBattle(`${attacker.name} is silenced and cannot attack!`, 'effect');
        attacker.silenced = false;
        return false;
    }

    // Check asleep
    if (attacker.asleep) {
        const wakeUp = flipCoin() === 'heads';
        if (wakeUp) {
            attacker.asleep = false;
            logBattle(`${attacker.name} woke up!`, 'effect');
        } else {
            logBattle(`${attacker.name} is asleep and can't attack!`, 'effect');
            return false;
        }
    }

    // Check paralyzed
    if (attacker.paralyzed) {
        const canMove = flipCoin() === 'heads';
        if (!canMove) {
            logBattle(`${attacker.name} is paralyzed and can't move!`, 'effect');
            return false;
        }
        attacker.paralyzed = false;
        logBattle(`${attacker.name} fought through paralysis!`, 'effect');
    }

    // Check confused — 50% chance to hit itself
    if (attacker.confused) {
        const hitsSelf = flipCoin() === 'tails';
        if (hitsSelf) {
            const selfDmg = Math.floor(attack.damage * 0.5);
            applyDamage(attacker, selfDmg, true);
            logBattle(`${attacker.name} is confused and hits itself for ${selfDmg}!`, 'damage');
            attacker.ap -= attack.apCost;
            attacker.confused = false;
            return true;
        }
        attacker.confused = false;
    }

    // Spend AP
    attacker.ap -= attack.apCost;

    // Calculate base damage
    let baseDmg = attack.damage;

    // Attack boost from Support (Burst Nova)
    if (gameState.attackBoost > 0) {
        baseDmg += gameState.attackBoost;
        logBattle(`Burst Nova adds +${gameState.attackBoost} damage!`, 'support');
        gameState.attackBoost = 0;
    }

    // Dominion's Fury blessing
    if (attacker.blessing === 'dominions_fury') {
        baseDmg += BLESSINGS.dominions_fury.damageBonus;
    }

    // Weakened debuff (from byte_surge etc.)
    if (attacker.weakened > 0) {
        baseDmg = Math.max(0, baseDmg - 20);
        attacker.weakened--;
    }

    // Handle special attack effects
    const defenderOwner = attackerOwner === 'player' ? 'opponent' : 'player';
    const ignoreResistance = (attack.special === 'ignore_resistance') ||
                              (attack.special === 'ignore_type_if_promoted' && attacker.promotedThisTurn);
    const ignoreAll = (attack.special === 'ignore_type_if_promoted' && attacker.promotedThisTurn);

    // Mirror redirect check
    if (defender.mirrorActive) {
        const otherAngels = getLineup(defenderOwner).filter((a, i) => i > 0 && a.hp > 0);
        if (otherAngels.length > 0) {
            const redirectTarget = otherAngels[Math.floor(Math.random() * otherAngels.length)];
            logBattle(`Mirror Mirage redirects the attack to ${redirectTarget.name}!`, 'effect');
            defender.mirrorActive = false;
            defender = redirectTarget;
        }
    }

    // Type advantage damage
    let finalDmg = baseDmg;
    if (baseDmg > 0) {
        finalDmg = calculateTypeDamage(baseDmg, attacker.type, defender.type, ignoreResistance, ignoreAll);
    }

    // Shield Veil check
    if (gameState.shieldActive && defender === getActiveAngel(attackerOwner === 'player' ? 'player' : 'opponent')) {
        // Shield is on the defending owner's active; but shieldActive is set by the defender's owner
    }

    logBattle(`${attacker.name} uses ${attack.name}!`, 'normal');

    // Play attack animation
    playAttackAnimation(attacker.type, attackerOwner === 'player');

    // Apply main damage
    if (finalDmg > 0 && attack.special !== 'heal_all_friendly') {
        const dealt = applyDamage(defender, finalDmg, attack.special === 'pierce');
        if (dealt > 0) logBattle(`${defender.name} takes ${dealt} damage!`, 'damage');
    }

    // ── SPECIAL EFFECTS ──
    switch (attack.special) {
        case 'heal_if_shadow':
            if (defender.type === 'shadow') {
                const healed = healCard(attacker, 30);
                if (healed > 0) logBattle(`${attacker.name} heals ${healed} HP (vs Shadow)!`, 'heal');
            }
            break;

        case 'snipe_lineup': {
            const targets = getLineup(defenderOwner).filter((a, i) => i > 0 && a.hp > 0);
            if (targets.length > 0) {
                const target = targets[Math.floor(Math.random() * targets.length)];
                const snipeDmg = applyDamage(target, attack.sniperDmg || 60);
                logBattle(`${attack.name} also hits ${target.name} for ${snipeDmg}!`, 'damage');
            }
            healCard(attacker, 20);
            break;
        }

        case 'invincible_next_turn':
            attacker.invincible = true;
            logBattle(`${attacker.name} becomes invincible until next turn!`, 'effect');
            break;

        case 'curse':
            defender.curseCounters += (attack.curseCounters || 2);
            logBattle(`${defender.name} gains ${attack.curseCounters || 2} curse counters!`, 'effect');
            break;

        case 'lifesteal': {
            const healed = healCard(attacker, attack.healAmount || 50);
            if (healed > 0) logBattle(`${attacker.name} heals ${healed} HP!`, 'heal');
            break;
        }

        case 'lock_promote':
            defender.lockedPromote = true;
            logBattle(`${defender.name} cannot be promoted next turn!`, 'effect');
            break;

        case 'coin_burn': {
            const coin = flipCoin();
            logBattle(`Coin flip: ${coin}!`, 'system');
            if (coin === 'heads') {
                defender.burned = true;
                logBattle(`${defender.name} is now Burned!`, 'effect');
            }
            break;
        }

        case 'weaken':
            defender.weakened = (attack.weakenAmount || 20) > 0 ? 2 : 0; // lasts ~2 attacks 
            logBattle(`${defender.name}'s attacks do 20 less damage next turn!`, 'effect');
            break;

        case 'overclock': {
            const livingCount = Math.min(getLivingAngels(attackerOwner).length, attack.maxMultiplier || 4);
            const totalDmg = attack.damage * livingCount;
            // We already applied base damage; apply remainder
            const remainder = totalDmg - finalDmg;
            if (remainder > 0) {
                applyDamage(defender, remainder);
                logBattle(`Overclock Burst hits for ${totalDmg} total (×${livingCount})!`, 'damage');
            }
            attacker.ap = 0;
            logBattle(`${attacker.name}'s AP drops to 0!`, 'effect');
            break;
        }

        case 'riposte':
            if (attacker.attackedLastTurn) {
                logBattle(`Graceful Riposte prevents last turn's attack effects!`, 'effect');
            }
            break;

        case 'aoe_opponent': {
            const targets = getLineup(defenderOwner).filter((a, i) => i > 0 && a.hp > 0);
            for (const target of targets) {
                const dmg = applyDamage(target, attack.aoeDmg || 70);
                if (dmg > 0) logBattle(`${target.name} takes ${dmg} AoE damage!`, 'damage');
            }
            break;
        }

        case 'heal_all_friendly': {
            const allies = getLivingAngels(attackerOwner);
            for (const ally of allies) {
                const healed = healCard(ally, attack.healAmount || 70);
                if (healed > 0) logBattle(`${ally.name} heals ${healed} HP!`, 'heal');
            }
            break;
        }

        case 'confuse':
            defender.confused = true;
            logBattle(`${defender.name} is now Confused!`, 'effect');
            break;

        case 'multi_coin': {
            const coins = flipCoins(attack.coins || 4);
            const heads = coins.filter(c => c === 'heads').length;
            logBattle(`Coin flips: ${coins.join(', ')} (${heads} heads)!`, 'system');
            const coinDmg = heads * (attack.perHeadsDmg || 50);
            // Replace the base damage we already applied with coin damage
            if (coinDmg > finalDmg) {
                const extraDmg = coinDmg - finalDmg;
                applyDamage(defender, extraDmg);
            }
            logBattle(`Total coin damage: ${coinDmg}!`, 'damage');
            break;
        }

        case 'mirror':
            attacker.mirrorActive = true;
            logBattle(`${attacker.name} activates Mirror Mirage!`, 'effect');
            break;

        case 'heal_others': {
            const allies = getLineup(attackerOwner).filter((a, i) => i > 0 && a.hp > 0);
            for (const ally of allies) {
                const healed = healCard(ally, attack.healAmount || 30);
                if (healed > 0) logBattle(`${ally.name} heals ${healed}!`, 'heal');
            }
            break;
        }

        case 'force_promote': {
            const oppLineup = getLineup(defenderOwner);
            if (oppLineup.length > 1) {
                const randomIdx = 1 + Math.floor(Math.random() * (oppLineup.length - 1));
                promoteAngel(defenderOwner, randomIdx);
                logBattle(`Opponent is forced to promote!`, 'effect');
            }
            break;
        }

        case 'repair': {
            // For simplicity, heal and restore AP to self
            const healed = healCard(attacker, attack.healAmount || 80);
            restoreAP(attacker, attack.apRestore || 150);
            logBattle(`${attacker.name} repairs: +${healed} HP, +${attack.apRestore || 150} AP!`, 'heal');
            break;
        }

        case 'sleep':
            defender.asleep = true;
            logBattle(`${defender.name} falls Asleep!`, 'effect');
            break;

        case 'discard_supports': {
            const supports = getSupports(attackerOwner);
            let discarded = 0;
            for (let i = 0; i < (attack.discardCount || 2) && i < supports.length; i++) {
                if (!supports[i].used) {
                    supports[i].used = true;
                    discarded++;
                }
            }
            if (discarded > 0) logBattle(`${discarded} Support card(s) discarded!`, 'support');
            break;
        }

        case 'ignore_resistance':
            // Already handled in damage calc
            break;

        case 'snipe_and_evade': {
            const targets = getLineup(defenderOwner).filter(a => a.hp > 0);
            if (targets.length > 0) {
                const target = targets[Math.floor(Math.random() * targets.length)];
                const snipeDmg = applyDamage(target, attack.sniperDmg || 60);
                logBattle(`Sand Veil snipes ${target.name} for ${snipeDmg}!`, 'damage');
            }
            attacker.evading = true;
            logBattle(`${attacker.name} now evading next attack!`, 'effect');
            break;
        }

        case 'spread_counters': {
            const targets = getLineup(defenderOwner).filter(a => a.hp > 0);
            for (const target of targets) {
                applyDamage(target, 10, true);
            }
            logBattle(`Glyph Tag places damage counters on all opponent Angels!`, 'effect');
            break;
        }

        case 'combo_bonus':
            if (!attacker.attackedLastTurn) {
                logBattle(`Rooftop Combo: No combo — ${attacker.name} didn't attack last turn!`, 'system');
                // Reduced damage already in base, this is the bonus condition
            }
            break;

        case 'weakened_by_damage': {
            const reduction = Math.floor(attacker.damageCounters / 10) * 20;
            if (reduction > 0) {
                logBattle(`Hammer Quake weakened by ${reduction} due to damage!`, 'effect');
            }
            break;
        }

        case 'aoe_opponent_no_type': {
            const targets = getLineup(defenderOwner).filter((a, i) => i > 0 && a.hp > 0);
            for (const target of targets) {
                applyDamage(target, attack.aoeDmg || 70);
                logBattle(`Blizzard hits ${target.name} for ${attack.aoeDmg || 70}!`, 'damage');
            }
            break;
        }

        case 'silence':
            defender.silenced = true;
            logBattle(`${defender.name} is silenced — cannot attack next turn!`, 'effect');
            break;

        case 'self_damage':
            applyDamage(attacker, attack.selfDmg || 30, true);
            logBattle(`${attacker.name} takes ${attack.selfDmg || 30} recoil damage!`, 'damage');
            break;

        case 'nova': {
            // 30 to each other Angel in both lineups
            const allLineups = [
                ...getLineup(attackerOwner).slice(1),
                ...getLineup(defenderOwner).slice(1)
            ].filter(a => a && a.hp > 0);
            for (const target of allLineups) {
                applyDamage(target, attack.splashDmg || 30, true);
            }
            logBattle(`Flame Nova burns all non-active Angels for ${attack.splashDmg || 30}!`, 'damage');
            break;
        }

        case 'chain': {
            const targets = getLineup(defenderOwner).filter((a, i) => i > 0 && a.hp > 0);
            if (targets.length > 0) {
                const target = targets[Math.floor(Math.random() * targets.length)];
                applyDamage(target, attack.chainDmg || 30);
                logBattle(`Chain Bolt arcs to ${target.name} for ${attack.chainDmg || 30}!`, 'damage');
            }
            break;
        }

        case 'coin_paralyze': {
            const coin = flipCoin();
            logBattle(`Coin flip: ${coin}!`, 'system');
            if (coin === 'heads') {
                defender.paralyzed = true;
                logBattle(`${defender.name} is Paralyzed!`, 'effect');
            }
            break;
        }

        case 'post_attack_promote':
            // Will be handled after attack in UI flow (player chooses)
            logBattle(`${attacker.name} can promote any Angel after this attack!`, 'effect');
            break;

        case 'bonus_vs_shadow':
            if (defender.type === 'shadow') {
                applyDamage(defender, attack.bonusDmg || 40);
                logBattle(`Dusk-Dawn Blade deals +${attack.bonusDmg || 40} bonus vs Shadow!`, 'damage');
            }
            break;

        case 'paralyze':
            defender.paralyzed = true;
            logBattle(`${defender.name} is Paralyzed!`, 'effect');
            break;

        case 'coin_double': {
            const coin = flipCoin();
            logBattle(`Coin flip: ${coin}!`, 'system');
            if (coin === 'heads') {
                const extra = (attack.headsDmg || 180) - finalDmg;
                if (extra > 0) {
                    applyDamage(defender, extra);
                    logBattle(`Chance Shift hits for ${attack.headsDmg || 180} total!`, 'damage');
                }
            }
            break;
        }

        case 'copy_multiply': {
            const copies = getLineup(attackerOwner).filter(a => a.baseId === attacker.baseId && a.hp > 0).length;
            const mult = Math.min(copies, attack.maxCopies || 3);
            const totalDmg = attack.damage * mult;
            const diff = totalDmg - finalDmg;
            if (diff > 0) {
                applyDamage(defender, diff);
            }
            logBattle(`Glitch Legion: ${mult} copies = ${totalDmg} total damage!`, 'damage');
            break;
        }

        case 'coin_discard': {
            const coins = flipCoins(attack.coins || 2);
            const tails = coins.filter(c => c === 'tails').length;
            logBattle(`Coin flips: ${coins.join(', ')} (${tails} tails)!`, 'system');
            const oppSupports = getSupports(defenderOwner);
            let discarded = 0;
            for (let i = 0; i < tails; i++) {
                const available = oppSupports.findIndex(s => !s.used);
                if (available >= 0) {
                    oppSupports[available].used = true;
                    discarded++;
                }
            }
            if (discarded > 0) logBattle(`Opponent loses ${discarded} Support card(s)!`, 'support');
            break;
        }

        case 'snipe_any': {
            const targets = getLineup(defenderOwner).filter(a => a.hp > 0);
            if (targets.length > 0) {
                const target = targets[Math.floor(Math.random() * targets.length)];
                const dmg = applyDamage(target, attack.damage);
                logBattle(`Rivet Volley snipes ${target.name} for ${dmg}!`, 'damage');
            }
            break;
        }

        case 'global_aoe': {
            const all = [
                ...getLineup(attackerOwner).filter((a, i) => i > 0 && a.hp > 0),
                ...getLineup(defenderOwner).filter((a, i) => i > 0 && a.hp > 0)
            ];
            for (const target of all) {
                applyDamage(target, attack.aoeDmg || 80, true);
            }
            logBattle(`Maelstrom pulls all Angels for ${attack.aoeDmg || 80} damage!`, 'damage');
            break;
        }

        case 'pierce':
            // Already handled — ignorePrevention = true in damage call
            break;

        case 'coin_force_promote': {
            const coin = flipCoin();
            logBattle(`Coin flip: ${coin}!`, 'system');
            if (coin === 'heads') {
                const oppLineup = getLineup(defenderOwner);
                if (oppLineup.length > 1) {
                    const randomIdx = 1 + Math.floor(Math.random() * (oppLineup.length - 1));
                    promoteAngel(defenderOwner, randomIdx);
                }
            }
            break;
        }

        case 'damage_shield':
            attacker.damageShield = attack.shieldAmount || 30;
            logBattle(`${attacker.name} gains a ${attack.shieldAmount || 30} damage shield!`, 'effect');
            break;

        case 'self_ap_restore':
            restoreAP(attacker, attack.apRestore || 150);
            logBattle(`${attacker.name} restores ${attack.apRestore || 150} AP!`, 'heal');
            break;

        case 'melody_stack': {
            const ownerKey = attackerOwner;
            gameState.melodyChainGlobal[ownerKey]++;
            const stacks = gameState.melodyChainGlobal[ownerKey] - 1; // first use = 0 bonus
            const bonus = stacks * (attack.bonusPerStack || 30);
            if (bonus > 0) {
                applyDamage(defender, bonus);
                logBattle(`Melody Chain bonus: +${bonus} (${stacks} previous uses)!`, 'damage');
            }
            break;
        }

        case 'snipe_counters': {
            const targets = getLineup(defenderOwner).filter((a, i) => i > 0 && a.hp > 0);
            if (targets.length > 0) {
                const target = targets[Math.floor(Math.random() * targets.length)];
                applyDamage(target, (attack.counterCount || 2) * 10, true);
                logBattle(`Pride Summon places counters on ${target.name}!`, 'effect');
            }
            break;
        }

        case 'double_attack': {
            const remaining = getLivingAngels(defenderOwner);
            if (remaining.length > 0) {
                logBattle(`Eagle Assault allows a second attack!`, 'effect');
                // Flag for UI to allow another attack this turn
                gameState.hasAttacked = false;
            }
            break;
        }

        default:
            break;
    }

    // ── POST-ATTACK BLESSING EFFECTS ──
    // Cherub's Grace — heal 40 on attack
    if (attacker.blessing === 'cherubs_grace') {
        const healed = healCard(attacker, BLESSINGS.cherubs_grace.healOnAttack);
        if (healed > 0) logBattle(`Cherub's Grace heals ${attacker.name} for ${healed}!`, 'heal');
    }

    // Power's Shadow — drain 60 AP from opponent's active
    if (attacker.blessing === 'powers_shadow') {
        const oppActive = getActiveAngel(defenderOwner);
        if (oppActive) {
            drainAP(oppActive, BLESSINGS.powers_shadow.apDrainOnAttack);
            logBattle(`Power's Shadow drains ${BLESSINGS.powers_shadow.apDrainOnAttack} AP from ${oppActive.name}!`, 'effect');
        }
    }

    attacker.attackedLastTurn = true;

    // Check vanquishes after attack
    checkVanquishes(defenderOwner);
    checkVanquishes(attackerOwner); // self-damage can KO

    return true;
}

// ── SUPPORT CARD EXECUTION ──
function playSupport(owner, supportIndex) {
    const supports = getSupports(owner);
    if (supportIndex < 0 || supportIndex >= supports.length) return false;
    
    const support = supports[supportIndex];
    if (support.used) {
        logBattle('That Support has already been used!', 'system');
        return false;
    }

    support.used = true;
    logBattle(`${support.name} played!`, 'support');

    const defenderOwner = owner === 'player' ? 'opponent' : 'player';

    switch (support.effect) {
        case 'restore_ap_all': {
            const allies = getLivingAngels(owner);
            for (const ally of allies) {
                restoreAP(ally, support.value || 80);
            }
            logBattle(`All Angels restored +${support.value || 80} AP!`, 'heal');
            break;
        }
        case 'extra_promote':
            // UI will handle letting the player pick
            logBattle(`Switch Pulse active — select an Angel to promote!`, 'support');
            break;
        case 'attack_boost':
            gameState.attackBoost += (support.value || 40);
            logBattle(`Next attack this turn deals +${support.value || 40} damage!`, 'support');
            break;
        case 'shield':
            gameState.shieldActive = true;
            const active = getActiveAngel(owner);
            if (active) active.invincible = true;
            logBattle(`Shield Veil protects your Active Angel this turn!`, 'support');
            break;
        case 'drain_ap': {
            const oppActive = getActiveAngel(defenderOwner);
            if (oppActive) {
                drainAP(oppActive, support.value || 80);
                logBattle(`${oppActive.name} loses ${support.value || 80} AP!`, 'effect');
            }
            break;
        }
        case 'heal_all': {
            const allies = getLivingAngels(owner);
            for (const ally of allies) {
                healCard(ally, support.value || 60);
            }
            logBattle(`All Angels healed for ${support.value || 60} HP!`, 'heal');
            break;
        }
    }

    return true;
}

// ── TURN MANAGEMENT ──
function startTurn(owner) {
    gameState.currentPlayer = owner;
    gameState.turnNumber++;
    gameState.hasPromoted = false;
    gameState.hasPlayedSupport = false;
    gameState.hasAttacked = false;
    gameState.attackBoost = 0;
    gameState.shieldActive = false;

    // 1. Start Phase — AP regen + status effects
    logBattle(`── Turn ${gameState.turnNumber}: ${owner === 'player' ? 'YOUR' : "OPPONENT'S"} Turn ──`, 'system');
    applyAPRegen(owner);
    processStatusEffects(owner);

    // Check for vanquishes from status effects
    if (checkVanquishes(owner)) return;
    if (checkVanquishes(owner === 'player' ? 'opponent' : 'player')) return;

    gameState.turnPhase = owner === 'player' ? 'playerTurn' : 'opponentTurn';

    updateUI();

    if (owner === 'opponent' && !isMultiplayer) {
        // AI turn
        gameState.aiTurnTimeout = setTimeout(() => aiTurn(), 1200);
    }
}

function endTurn() {
    const current = gameState.currentPlayer;
    
    // Clear one-turn flags
    const lineup = getLineup(current);
    for (const angel of lineup) {
        angel.lockedPromote = false;
    }

    gameState.turnPhase = 'transition';
    updateUI();

    const next = current === 'player' ? 'opponent' : 'player';
    setTimeout(() => startTurn(next), 600);
}

// ── AI LOGIC ──
function aiTurn() {
    if (gameState.turnPhase !== 'opponentTurn') return;

    const active = getActiveAngel('opponent');
    if (!active || active.hp <= 0) {
        endTurn();
        return;
    }

    // AI: Play a support card if beneficial
    const supports = getSupports('opponent').filter(s => !s.used);
    if (supports.length > 0 && Math.random() < 0.5) {
        const idx = gameState.opponentSupports.findIndex(s => !s.used);
        if (idx >= 0) {
            playSupport('opponent', idx);
            gameState.hasPlayedSupport = true;
        }
    }

    // AI: Consider promoting
    const lineup = gameState.opponentLineup;
    if (lineup.length > 1 && !gameState.hasPromoted) {
        // Promote if current active is low HP or exhausted
        if (active.hp < active.maxHp * 0.3 || active.ap < 120) {
            const bestIdx = findBestPromoteIndex('opponent');
            if (bestIdx > 0) {
                promoteAngel('opponent', bestIdx);
                gameState.hasPromoted = true;
            }
        }
    }

    // AI: Attack
    const currentActive = getActiveAngel('opponent');
    if (currentActive && currentActive.hp > 0) {
        const attack1 = ANGEL_ATTACKS[currentActive.attack1];
        const attack2 = ANGEL_ATTACKS[currentActive.attack2];
        const playerActive = getActiveAngel('player');

        if (playerActive && playerActive.hp > 0) {
            // Pick the best attack the AI can afford
            let chosenAttack = null;
            if (attack1 && currentActive.ap >= attack1.apCost && attack2 && currentActive.ap >= attack2.apCost) {
                // Pick higher damage
                chosenAttack = (attack1.damage >= attack2.damage) ? currentActive.attack1 : currentActive.attack2;
            } else if (attack1 && currentActive.ap >= attack1.apCost) {
                chosenAttack = currentActive.attack1;
            } else if (attack2 && currentActive.ap >= attack2.apCost) {
                chosenAttack = currentActive.attack2;
            }

            if (chosenAttack) {
                executeAttack(currentActive, playerActive, chosenAttack, 'opponent');
                gameState.hasAttacked = true;
            } else {
                logBattle(`${currentActive.name} is Exhausted — cannot afford any attack!`, 'system');
            }
        }
    }

    updateUI();
    
    setTimeout(() => {
        if (gameState.turnPhase !== 'gameOver') {
            endTurn();
        }
    }, 1000);
}

function findBestPromoteIndex(owner) {
    const lineup = getLineup(owner);
    let bestIdx = -1;
    let bestScore = -1;
    for (let i = 1; i < lineup.length; i++) {
        const angel = lineup[i];
        if (!angel || angel.hp <= 0 || angel.lockedPromote) continue;
        const score = angel.hp + angel.ap;
        if (score > bestScore) {
            bestScore = score;
            bestIdx = i;
        }
    }
    return bestIdx;
}

// ── GAME SETUP ──
function initGame() {
    logBattle('══════════════════════════════════', 'system');
    logBattle('  BATTLEANGELZ · SERIES 1: GENESIS', 'system');
    logBattle('══════════════════════════════════', 'system');
    logBattle('Click DEPLOY LINEUP to begin!', 'system');

    gameState.turnPhase = 'setup';
    gameState.playerVanquishes = 0;
    gameState.opponentVanquishes = 0;
    gameState.turnNumber = 0;
    gameState.melodyChainGlobal = { player: 0, opponent: 0 };
    
    updateUI();
}

function deployLineups() {
    // Build player lineup from NFTs or default pool
    let playerPool;
    if (useNFTDeck && userNFTDeck.length >= ANGELS_PER_LINEUP) {
        playerPool = userNFTDeck;
    } else {
        playerPool = GENESIS_COLLECTION;
    }
    gameState.playerLineup = buildLineup(playerPool, ANGELS_PER_LINEUP);
    gameState.playerSupports = generateSupportHand();

    // Build opponent lineup (AI uses random pool)
    gameState.opponentLineup = buildLineup(GENESIS_COLLECTION, ANGELS_PER_LINEUP);
    gameState.opponentSupports = generateSupportHand();

    logBattle('Lineups deployed! All 6 Angels revealed.', 'system');
    logBattle(`Your Active Angel: ${gameState.playerLineup[0].name} (${gameState.playerLineup[0].overlayLabel})`, 'system');
    logBattle(`Opponent Active: ${gameState.opponentLineup[0].name} (${gameState.opponentLineup[0].overlayLabel})`, 'system');

    // Log blessings
    for (const angel of gameState.playerLineup) {
        if (angel.blessingName) {
            logBattle(`  ${angel.name} has blessing: ${angel.blessingName}`, 'effect');
        }
    }

    updateUI();

    // Random first player
    const firstPlayer = Math.random() < 0.5 ? 'player' : 'opponent';
    logBattle(`${firstPlayer === 'player' ? 'YOU' : 'OPPONENT'} goes first!`, 'system');

    setTimeout(() => startTurn(firstPlayer), 1000);
}

// ── GAME OVER ──
function endGame(winner) {
    gameState.turnPhase = 'gameOver';
    if (gameState.aiTurnTimeout) clearTimeout(gameState.aiTurnTimeout);

    const isPlayerWin = winner === 'player';
    logBattle(`════════════════════════════`, 'system');
    logBattle(isPlayerWin ? '★ VICTORY! ★' : '✖ DEFEAT ✖', isPlayerWin ? 'heal' : 'damage');
    logBattle(`Final Score: You ${gameState.playerVanquishes} — ${gameState.opponentVanquishes} Opponent`, 'system');

    // Update stats
    if (currentUser) {
        updateUserStats(currentUser.id, isPlayerWin ? 'win' : 'loss');
    }

    // Show game over overlay
    const overlay = document.getElementById('gameOverOverlay');
    const title = document.getElementById('gameOverTitle');
    const msg = document.getElementById('gameOverMessage');
    if (overlay) overlay.style.display = 'flex';
    if (title) title.textContent = isPlayerWin ? 'VICTORY!' : 'DEFEAT';
    if (msg) msg.textContent = isPlayerWin
        ? `You vanquished ${gameState.playerVanquishes} Angels!`
        : `Opponent vanquished ${gameState.opponentVanquishes} Angels.`;

    updateUI();
}

// ── SCORE DISPLAY ──
function updateScoreDisplay() {
    const playerScoreEl = document.getElementById('playerScore');
    const oppScoreEl = document.getElementById('opponentScore');
    if (playerScoreEl) playerScoreEl.textContent = `${gameState.playerVanquishes} / ${VANQUISHES_TO_WIN}`;
    if (oppScoreEl) oppScoreEl.textContent = `${gameState.opponentVanquishes} / ${VANQUISHES_TO_WIN}`;
}

// ── UI RENDERING ──
function updateUI() {
    renderLineup('player');
    renderLineup('opponent');
    renderSupports();
    updateScoreDisplay();
    updateActionButtons();
    updateCardInfoPanel(getActiveAngel('player'));
    updateEffectsDisplay();
}

function getTypeColor(type) {
    const colors = {
        radiant: '#e8d5a0', shadow: '#b070c0', psychic: '#e090b0',
        grass: '#88a0d0', metal: '#90a0b8', fairy: '#e0b0c8',
        water: '#7eb8ff', fire: '#d888a8', lightning: '#c8c0e0',
        fighting: '#b8a0c0', flying: '#a0c0e8'
    };
    return colors[type] || '#d8daf0';
}

function getOverlayClass(overlay) {
    const classes = { normal: '', shiny: 'card-shiny', holo: 'card-holo' };
    return classes[overlay] || '';
}

function renderAngelCard(angel, elementId, isOpponent = false) {
    const el = document.getElementById(elementId);
    if (!el) return;

    if (!angel || angel.hp <= 0) {
        el.className = 'card empty';
        el.innerHTML = '<p class="card-label">EMPTY</p>';
        return;
    }

    const overlayClass = getOverlayClass(angel.overlay);
    const typeColor = getTypeColor(angel.type);
    const hpPercent = Math.round((angel.hp / angel.maxHp) * 100);
    const apPercent = Math.round((angel.ap / angel.maxAp) * 100);
    const hpColor = hpPercent > 50 ? '#7eb8ff' : hpPercent > 25 ? '#b88cff' : '#d888a8';
    const blessingBadge = angel.blessingName ? `<span class="blessing-badge" title="${angel.blessingDesc}">✦ ${angel.blessingName}</span>` : '';
    const statusIcons = getStatusIcons(angel);

    // Art image or gradient fallback
    const artPath = getAngelArtPath(angel.name);
    const artLayer = artPath
        ? `<div class="card-art"><img src="${artPath}" alt="${angel.name}" loading="lazy"></div>`
        : `<div class="card-art-fallback">${angel.name.charAt(0)}</div>`;

    el.className = `card ${overlayClass} type-${angel.type}`;
    el.innerHTML = `
        ${artLayer}
        <div class="card-gradient-top"></div>
        <div class="card-gradient-bottom"></div>
        <div class="card-content">
            <div>
                <div class="card-header">
                    <span class="card-name">${angel.name}</span>
                    <span class="card-overlay">${angel.overlayLabel}</span>
                </div>
                <div class="card-type" style="color: ${typeColor}">${angel.type.toUpperCase()}</div>
            </div>
            <div class="card-bottom">
                <div class="card-bars">
                    <div class="bar hp-bar">
                        <div class="bar-fill" style="width: ${hpPercent}%; background: ${hpColor}"></div>
                        <span class="bar-text">HP ${angel.hp}/${angel.maxHp}</span>
                    </div>
                    <div class="bar ap-bar">
                        <div class="bar-fill" style="width: ${apPercent}%; background: #b88cff"></div>
                        <span class="bar-text">AP ${angel.ap}/${angel.maxAp}</span>
                    </div>
                </div>
                ${blessingBadge}
                ${statusIcons ? `<div class="status-icons">${statusIcons}</div>` : ''}
            </div>
        </div>
    `;

    // Click handler — active player card opens preview; otherwise updates info panel
    if (elementId === 'playerActive' && angel) {
        el.onclick = () => openCardPreview(angel);
    } else {
        el.onclick = () => updateCardInfoPanel(angel);
    }
}

function getStatusIcons(angel) {
    const icons = [];
    if (angel.burned) icons.push('🔥');
    if (angel.paralyzed) icons.push('⚡');
    if (angel.asleep) icons.push('💤');
    if (angel.confused) icons.push('💫');
    if (angel.silenced) icons.push('🔇');
    if (angel.invincible) icons.push('🛡️');
    if (angel.curseCounters > 0) icons.push(`☠️×${angel.curseCounters}`);
    if (angel.evading) icons.push('💨');
    return icons.join(' ');
}

function renderLineup(owner) {
    const lineup = getLineup(owner);
    const prefix = owner === 'player' ? 'player' : 'opp';

    // Active Angel (index 0)
    renderAngelCard(lineup[0] || null, `${prefix}Active`, owner === 'opponent');

    // Lineup slots (indices 1-5)
    for (let i = 1; i <= 5; i++) {
        const angel = lineup[i] || null;
        const slotId = `${prefix}Lineup${i}`;
        const el = document.getElementById(slotId);
        if (!el) continue;

        if (!angel || angel.hp <= 0) {
            el.className = 'card small empty';
            el.innerHTML = `<p>L${i}</p>`;
            el.onclick = null;
        } else {
            const typeColor = getTypeColor(angel.type);
            const hpPercent = Math.round((angel.hp / angel.maxHp) * 100);
            const hpColor = hpPercent > 50 ? '#7eb8ff' : hpPercent > 25 ? '#b88cff' : '#d888a8';
            const overlayClass = getOverlayClass(angel.overlay);

            el.className = `card small ${overlayClass} type-${angel.type} ${owner === 'player' ? 'selectable' : ''}`;

            // Art for small lineup cards
            const artPath = getAngelArtPath(angel.name);
            const smallArt = artPath
                ? `<div class="card-art"><img src="${artPath}" alt="${angel.name}" loading="lazy"></div><div class="card-gradient-bottom" style="height:100%"></div>`
                : '';

            el.innerHTML = `
                ${smallArt}
                <div style="position:relative;z-index:2;padding:3px;">
                    <p class="small-name">${angel.name}</p>
                    <div class="small-bar">
                        <div class="bar-fill" style="width: ${hpPercent}%; background: ${hpColor}"></div>
                    </div>
                    <p class="small-hp">${angel.hp}/${angel.maxHp}</p>
                </div>
            `;

            if (owner === 'player') {
                const idx = i;
                el.onclick = () => {
                    updateCardInfoPanel(angel);
                    // If in promote mode, promote this angel
                    if (gameState.turnPhase === 'playerTurn' && !gameState.hasPromoted && !gameState.hasAttacked) {
                        handlePromote(idx);
                    }
                };
            } else {
                el.onclick = () => updateCardInfoPanel(angel);
            }
        }
    }
}

// ── CARD PREVIEW MODAL ──
function openCardPreview(angel) {
    if (!angel || angel.hp <= 0) return;

    const overlay = document.getElementById('cardPreviewOverlay');
    const inner = document.getElementById('cardPreviewInner');
    const scene = document.getElementById('cardPreviewScene');
    if (!overlay || !inner) return;

    updateCardInfoPanel(angel);

    const typeColor = getTypeColor(angel.type);
    const hpPercent = Math.round((angel.hp / angel.maxHp) * 100);
    const apPercent = Math.round((angel.ap / angel.maxAp) * 100);
    const hpColor = hpPercent > 50 ? '#7eb8ff' : hpPercent > 25 ? '#b88cff' : '#d888a8';
    const statusIcons = getStatusIcons(angel);

    const atk1 = ANGEL_ATTACKS[angel.attack1];
    const atk2 = ANGEL_ATTACKS[angel.attack2];

    // Determine overlay class
    const isHolo = angel.overlay === 'holo';
    const isShiny = angel.overlay === 'shiny';
    let overlayExtraClass = '';
    if (isHolo) overlayExtraClass = 'preview-holo';
    else if (isShiny) overlayExtraClass = 'preview-shiny';

    inner.className = `card-preview-inner ${overlayExtraClass}`;

    // Build holo overlays if holographic
    const holoLayers = isHolo ? `
        <div class="holo-rainbow"></div>
        <div class="holo-light"></div>
        <div class="holo-sparkles"></div>
    ` : '';

    // Art image or gradient fallback
    const artPath = getAngelArtPath(angel.name);
    const artLayer = artPath
        ? `<div class="preview-art"><img src="${artPath}" alt="${angel.name}"></div>`
        : `<div class="preview-art-fallback">${angel.name.charAt(0)}</div>`;

    inner.innerHTML = `
        ${artLayer}
        <div class="preview-gradient-top"></div>
        <div class="preview-gradient-bottom"></div>
        ${holoLayers}
        <div class="preview-content">
            <div>
                <div class="preview-header">
                    <span class="preview-name">${angel.name}</span>
                    <span class="preview-overlay-badge">${angel.overlayLabel}</span>
                </div>
                <div class="preview-title">${angel.title || ''}</div>
                <div class="preview-type" style="color: ${typeColor}">${angel.type.toUpperCase()}</div>
            </div>
            <div class="preview-bottom">
                <div class="preview-description">${angel.description || ''}</div>
                <div class="preview-bars">
                    <div class="preview-bar hp-bar">
                        <div class="bar-fill" style="width: ${hpPercent}%; background: ${hpColor}"></div>
                        <span class="bar-text">HP ${angel.hp} / ${angel.maxHp}</span>
                    </div>
                    <div class="preview-bar ap-bar">
                        <div class="bar-fill" style="width: ${apPercent}%; background: #b88cff"></div>
                        <span class="bar-text">AP ${angel.ap} / ${angel.maxAp}</span>
                    </div>
                </div>
                <div class="preview-moves">
                    ${atk1 ? `
                        <div class="preview-move">
                            <div class="preview-move-header">
                                <span class="preview-move-name">${atk1.name}</span>
                                <span class="preview-move-cost">${atk1.apCost} AP</span>
                            </div>
                            <div class="preview-move-dmg">${atk1.damage > 0 ? atk1.damage + ' DMG' : 'Effect'}</div>
                            <div class="preview-move-desc">${atk1.description}</div>
                        </div>
                    ` : ''}
                    ${atk2 ? `
                        <div class="preview-move">
                            <div class="preview-move-header">
                                <span class="preview-move-name">${atk2.name}</span>
                                <span class="preview-move-cost">${atk2.apCost} AP</span>
                            </div>
                            <div class="preview-move-dmg">${atk2.damage > 0 ? atk2.damage + ' DMG' : 'Effect'}</div>
                            <div class="preview-move-desc">${atk2.description}</div>
                        </div>
                    ` : ''}
                </div>
                ${angel.blessingName ? `<div class="preview-blessing">✦ ${angel.blessingName}</div>` : ''}
                ${statusIcons ? `<div class="preview-status-row">${statusIcons}</div>` : ''}
            </div>
        </div>
    `;

    // Show overlay
    overlay.classList.add('active');

    // ── Tilt / holographic effect ──
    let previewTiltHandler = null;
    let previewTouchHandler = null;

    function applyTilt(clientX, clientY) {
        const rect = scene.getBoundingClientRect();
        const x = (clientX - rect.left) / rect.width;   // 0 → 1
        const y = (clientY - rect.top) / rect.height;    // 0 → 1
        const rotateY = (x - 0.5) * 25;  // -12.5 to 12.5 deg
        const rotateX = (0.5 - y) * 25;

        inner.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

        if (isHolo) {
            // Shift rainbow gradient position with cursor
            const holoX = x * 100;
            const holoY = y * 100;
            const angle = Math.atan2(y - 0.5, x - 0.5) * (180 / Math.PI) + 135;
            inner.style.setProperty('--holo-x', holoX + '%');
            inner.style.setProperty('--holo-y', holoY + '%');
            inner.style.setProperty('--holo-angle', angle + 'deg');
            inner.style.setProperty('--light-x', holoX + '%');
            inner.style.setProperty('--light-y', holoY + '%');
        }
    }

    function resetTilt() {
        inner.style.transform = 'rotateX(0deg) rotateY(0deg)';
        if (isHolo) {
            inner.style.setProperty('--holo-x', '50%');
            inner.style.setProperty('--holo-y', '50%');
            inner.style.setProperty('--holo-angle', '135deg');
            inner.style.setProperty('--light-x', '50%');
            inner.style.setProperty('--light-y', '50%');
        }
    }

    previewTiltHandler = (e) => applyTilt(e.clientX, e.clientY);
    previewTouchHandler = (e) => {
        if (e.touches.length > 0) {
            e.preventDefault();
            applyTilt(e.touches[0].clientX, e.touches[0].clientY);
        }
    };

    scene.addEventListener('mousemove', previewTiltHandler);
    scene.addEventListener('mouseleave', resetTilt);
    scene.addEventListener('touchmove', previewTouchHandler, { passive: false });
    scene.addEventListener('touchend', resetTilt);

    // Close on clicking outside the card
    function closePreview(e) {
        if (e.target === overlay || e.target.classList.contains('preview-close-hint')) {
            overlay.classList.remove('active');
            inner.style.transform = '';
            scene.removeEventListener('mousemove', previewTiltHandler);
            scene.removeEventListener('mouseleave', resetTilt);
            scene.removeEventListener('touchmove', previewTouchHandler);
            scene.removeEventListener('touchend', resetTilt);
            overlay.removeEventListener('click', closePreview);
        }
    }
    overlay.addEventListener('click', closePreview);
}

function renderSupports() {
    const supports = gameState.playerSupports;
    for (let i = 0; i < SUPPORTS_PER_HAND; i++) {
        const el = document.getElementById(`support${i + 1}`);
        if (!el) continue;

        const support = supports[i];
        if (!support || support.used) {
            el.className = 'support-card used';
            el.innerHTML = '<p>Used</p>';
            el.onclick = null;
        } else {
            el.className = 'support-card';
            el.innerHTML = `
                <p class="support-name">${support.name}</p>
                <p class="support-desc">${support.description}</p>
            `;
            const idx = i;
            el.onclick = () => handlePlaySupport(idx);
        }
    }
}

function updateActionButtons() {
    const deployBtn = document.getElementById('deployBtn');
    const promoteBtn = document.getElementById('promoteBtn');
    const attack1Btn = document.getElementById('attack1Btn');
    const attack2Btn = document.getElementById('attack2Btn');
    const endTurnBtn = document.getElementById('endTurnBtn');
    const ascensionBtn = document.getElementById('ascensionBtn');

    const isPlayerTurn = gameState.turnPhase === 'playerTurn';
    const active = getActiveAngel('player');

    if (deployBtn) deployBtn.disabled = gameState.turnPhase !== 'setup';
    if (promoteBtn) promoteBtn.disabled = !isPlayerTurn || gameState.hasPromoted || gameState.hasAttacked;
    
    if (attack1Btn) {
        const atk1 = active ? ANGEL_ATTACKS[active.attack1] : null;
        attack1Btn.disabled = !isPlayerTurn || gameState.hasAttacked || !active || !atk1 || active.ap < atk1.apCost;
        attack1Btn.textContent = atk1 ? `${atk1.name} (${atk1.apCost} AP)` : 'ATTACK 1';
    }
    if (attack2Btn) {
        const atk2 = active ? ANGEL_ATTACKS[active.attack2] : null;
        attack2Btn.disabled = !isPlayerTurn || gameState.hasAttacked || !active || !atk2 || active.ap < atk2.apCost;
        attack2Btn.textContent = atk2 ? `${atk2.name} (${atk2.apCost} AP)` : 'ATTACK 2';
    }
    if (endTurnBtn) endTurnBtn.disabled = !isPlayerTurn;

    // Archangel's Ascension button
    if (ascensionBtn) {
        const canAscend = isPlayerTurn && active && active.blessing === 'archangels_ascension' && !active.ascensionUsed;
        ascensionBtn.style.display = canAscend ? 'block' : 'none';
        ascensionBtn.disabled = !canAscend;
    }
}

function updateCardInfoPanel(card) {
    const nameEl = document.getElementById('infoName');
    const typeEl = document.getElementById('infoType');
    const hpEl = document.getElementById('infoHP');
    const apEl = document.getElementById('infoAP');
    const overlayEl = document.getElementById('infoOverlay');
    const blessingEl = document.getElementById('infoBlessing');
    const atk1NameEl = document.getElementById('infoAtk1Name');
    const atk1CostEl = document.getElementById('infoAtk1Cost');
    const atk1DmgEl = document.getElementById('infoAtk1Dmg');
    const atk1DescEl = document.getElementById('infoAtk1Desc');
    const atk2NameEl = document.getElementById('infoAtk2Name');
    const atk2CostEl = document.getElementById('infoAtk2Cost');
    const atk2DmgEl = document.getElementById('infoAtk2Dmg');
    const atk2DescEl = document.getElementById('infoAtk2Desc');

    if (!card) {
        if (nameEl) nameEl.textContent = '-';
        if (typeEl) typeEl.textContent = '-';
        if (hpEl) hpEl.textContent = '-';
        if (apEl) apEl.textContent = '-';
        if (overlayEl) overlayEl.textContent = '-';
        if (blessingEl) blessingEl.textContent = 'None';
        if (atk1NameEl) atk1NameEl.textContent = '-';
        if (atk1CostEl) atk1CostEl.textContent = '-';
        if (atk1DmgEl) atk1DmgEl.textContent = '-';
        if (atk1DescEl) atk1DescEl.textContent = 'Select a card to view.';
        if (atk2NameEl) atk2NameEl.textContent = '-';
        if (atk2CostEl) atk2CostEl.textContent = '-';
        if (atk2DmgEl) atk2DmgEl.textContent = '-';
        if (atk2DescEl) atk2DescEl.textContent = '';
        return;
    }

    if (nameEl) nameEl.textContent = card.name;
    if (typeEl) { typeEl.textContent = card.type.toUpperCase(); typeEl.style.color = getTypeColor(card.type); }
    if (hpEl) hpEl.textContent = `${card.hp}/${card.maxHp}`;
    if (apEl) apEl.textContent = `${card.ap}/${card.maxAp}`;
    if (overlayEl) overlayEl.textContent = card.overlayLabel || 'Normal';
    if (blessingEl) blessingEl.textContent = card.blessingName || 'None';

    const atk1 = ANGEL_ATTACKS[card.attack1];
    const atk2 = ANGEL_ATTACKS[card.attack2];

    if (atk1) {
        if (atk1NameEl) atk1NameEl.textContent = atk1.name;
        if (atk1CostEl) atk1CostEl.textContent = atk1.apCost;
        if (atk1DmgEl) atk1DmgEl.textContent = atk1.damage;
        if (atk1DescEl) atk1DescEl.textContent = atk1.description;
    }
    if (atk2) {
        if (atk2NameEl) atk2NameEl.textContent = atk2.name;
        if (atk2CostEl) atk2CostEl.textContent = atk2.apCost;
        if (atk2DmgEl) atk2DmgEl.textContent = atk2.damage;
        if (atk2DescEl) atk2DescEl.textContent = atk2.description;
    }
}

function updateEffectsDisplay() {
    const el = document.getElementById('playerEffects');
    if (!el) return;

    const active = getActiveAngel('player');
    if (!active) {
        el.innerHTML = '<p class="no-effects">No active angel</p>';
        return;
    }

    const effects = [];
    if (active.burned) effects.push('🔥 Burned');
    if (active.paralyzed) effects.push('⚡ Paralyzed');
    if (active.asleep) effects.push('💤 Asleep');
    if (active.confused) effects.push('💫 Confused');
    if (active.silenced) effects.push('🔇 Silenced');
    if (active.invincible) effects.push('🛡️ Invincible');
    if (active.evading) effects.push('💨 Evading');
    if (active.curseCounters > 0) effects.push(`☠️ Cursed (${active.curseCounters})`);
    if (active.damageShield > 0) effects.push(`🔰 Shield (-${active.damageShield})`);
    if (active.blessingName) effects.push(`✦ ${active.blessingName}`);

    if (effects.length === 0) {
        el.innerHTML = '<p class="no-effects">None</p>';
    } else {
        el.innerHTML = effects.map(e => `<p class="effect-item">${e}</p>`).join('');
    }
}

// ── PLAYER ACTION HANDLERS ──
function handlePromote(lineupIndex) {
    if (gameState.turnPhase !== 'playerTurn' || gameState.hasPromoted || gameState.hasAttacked) return;
    
    if (promoteAngel('player', lineupIndex)) {
        gameState.hasPromoted = true;
        updateUI();
    }
}

function handleAttack(attackSlot) {
    if (gameState.turnPhase !== 'playerTurn' || gameState.hasAttacked) return;

    const active = getActiveAngel('player');
    const oppActive = getActiveAngel('opponent');
    if (!active || !oppActive) return;

    const attackKey = attackSlot === 1 ? active.attack1 : active.attack2;
    const success = executeAttack(active, oppActive, attackKey, 'player');
    
    if (success) {
        gameState.hasAttacked = true;
        updateUI();
    }
}

function handlePlaySupport(supportIndex) {
    if (gameState.turnPhase !== 'playerTurn' || gameState.hasPlayedSupport) return;

    if (playSupport('player', supportIndex)) {
        gameState.hasPlayedSupport = true;
        updateUI();
    }
}

function handleEndTurn() {
    if (gameState.turnPhase !== 'playerTurn') return;
    endTurn();
}

function handleAscension() {
    const active = getActiveAngel('player');
    if (!active || active.blessing !== 'archangels_ascension' || active.ascensionUsed) return;
    
    active.ascensionUsed = true;
    active.ap = active.maxAp;
    logBattle(`${active.name} uses Archangel's Ascension — full AP restored!`, 'effect');
    updateUI();
}

// ── AUTH FUNCTIONS ──
async function loginUser(username, password) {
    try {
        const response = await fetch(`${API_BASE}/api/auth/signin`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await response.json();
        if (data.success) {
            currentUser = data.user;
            currentUsername = username.trim();
            storeValue('currentUser', JSON.stringify(data.user));
            storeValue('username', currentUsername);
            return { success: true };
        }
        return { success: false, error: data.error };
    } catch (error) {
        return { success: false, error: 'Sign-in needs the Battle Angelz game server. Guest play against the AI works without it.' };
    }
}

async function signupUser(username, password) {
    try {
        const response = await fetch(`${API_BASE}/api/auth/signup`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await response.json();
        if (data.success) {
            currentUser = data.user;
            currentUsername = username.trim();
            storeValue('currentUser', JSON.stringify(data.user));
            storeValue('username', currentUsername);
            return { success: true };
        }
        return { success: false, error: data.error };
    } catch (error) {
        return { success: false, error: 'Sign-in needs the Battle Angelz game server. Guest play against the AI works without it.' };
    }
}

function logoutUser() {
    currentUser = null;
    currentUsername = '';
    connectedWallet = null;
    userNFTs = [];
    clearValue('currentUser');
    clearValue('username');
    clearValue('walletAddress');
}

async function updateUserStats(userId, result) {
    try {
        await fetch(`${API_BASE}/api/stats/update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, result })
        });
    } catch (error) {
        console.error('Error updating stats:', error);
    }
}

// ── WALLET (unchanged from original) ──
async function connectPhantomWallet() {
    try {
        const { solana } = window;
        if (!solana || !solana.isPhantom) {
            alert('Phantom wallet not installed! Get it at https://phantom.app/');
            return { success: false };
        }
        const response = await solana.connect();
        connectedWallet = response.publicKey.toString();
        storeValue('walletAddress', connectedWallet);
        storeValue('walletType', 'phantom');
        await fetchUserNFTs(connectedWallet);
        return { success: true, walletAddress: connectedWallet };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

async function fetchUserNFTs(walletAddress) {
    try {
        const response = await fetch(`${API_BASE}/api/nft/check`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ walletAddress, collectionAddress: BATTLEANGELZ_COLLECTION_ADDRESS })
        });
        const data = await response.json();
        if (data.success) {
            userNFTs = data.nfts || [];
            // Map NFTs to game cards from the Battleangelz collection
            userNFTDeck = userNFTs
                .map(nft => {
                    const mintNum = nft.number || nft.mintNumber;
                    if (mintNum && mintNum >= 1 && mintNum <= 1333) {
                        return { ...GENESIS_COLLECTION[mintNum - 1] };
                    }
                    return null;
                })
                .filter(Boolean);
            
            if (userNFTDeck.length >= ANGELS_PER_LINEUP) {
                useNFTDeck = true;
                logBattle(`Found ${userNFTDeck.length} Battleangelz in your wallet!`, 'system');
            }
        }
    } catch (error) {
        console.error('Error fetching NFTs:', error);
    }
}

// ── MULTIPLAYER (Socket.IO) ──
function initMultiplayer() {
    if (socket) return;
    if (typeof io !== 'function' || !API_BASE) {
        logBattle('Multiplayer needs the Battle Angelz game server. Guest play against the AI works without it.', 'system');
        return;
    }
    socket = io(API_BASE);
    socket.on('connect_error', () => {
        logBattle('Multiplayer needs the Battle Angelz game server. Guest play against the AI works without it.', 'system');
        socket.disconnect();
    });

    socket.on('connect', () => {
        logBattle('Connected to server.', 'system');
    });

    socket.on('gameStart', (data) => {
        isMultiplayer = true;
        opponentUsername = data.opponent;
        logBattle(`Multiplayer game started vs ${opponentUsername}!`, 'system');
        deployLineups();
    });

    socket.on('opponentAction', (action) => {
        handleOpponentAction(action);
    });

    socket.on('disconnect', () => {
        logBattle('Disconnected from server.', 'system');
    });
}

function handleOpponentAction(action) {
    switch (action.type) {
        case 'promote':
            promoteAngel('opponent', action.index);
            break;
        case 'attack':
            const oppActive = getActiveAngel('opponent');
            const playerActive = getActiveAngel('player');
            if (oppActive && playerActive) {
                executeAttack(oppActive, playerActive, action.attackKey, 'opponent');
            }
            break;
        case 'support':
            playSupport('opponent', action.index);
            break;
        case 'endTurn':
            startTurn('player');
            break;
    }
    updateUI();
}

// ── INITIALIZATION ──
document.addEventListener('DOMContentLoaded', () => {
    // Restore auth state
    const storedUser = retrieveValue('currentUser');
    const storedUsername = retrieveValue('username');
    if (storedUser && storedUsername) {
        try {
            currentUser = JSON.parse(storedUser);
            currentUsername = storedUsername;
        } catch (e) { /* ignore */ }
    }

    // Bind buttons
    const deployBtn = document.getElementById('deployBtn');
    const attack1Btn = document.getElementById('attack1Btn');
    const attack2Btn = document.getElementById('attack2Btn');
    const endTurnBtn = document.getElementById('endTurnBtn');
    const ascensionBtn = document.getElementById('ascensionBtn');

    if (deployBtn) deployBtn.addEventListener('click', deployLineups);
    if (attack1Btn) attack1Btn.addEventListener('click', () => handleAttack(1));
    if (attack2Btn) attack2Btn.addEventListener('click', () => handleAttack(2));
    if (endTurnBtn) endTurnBtn.addEventListener('click', handleEndTurn);
    if (ascensionBtn) ascensionBtn.addEventListener('click', handleAscension);

    // Mode from URL
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode');
    if (mode === 'multiplayer') {
        initMultiplayer();
    }

    initGame();
});
