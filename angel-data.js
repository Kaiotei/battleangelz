// ========================================
// BATTLEANGELZ — SERIES 1: GENESIS — DATA MODULE
// Complete character, attack, support, overlay & blessing definitions
// ========================================

// ── TYPE CHART (Weakness / Resistance) ──
const TYPE_CHART = {
    radiant:   { weakTo: 'shadow',    resistsFrom: 'psychic'  },
    shadow:    { weakTo: 'radiant',   resistsFrom: 'psychic'  },
    psychic:   { weakTo: 'shadow',    resistsFrom: 'fighting' },
    grass:     { weakTo: 'fire',      resistsFrom: 'water'    },
    metal:     { weakTo: 'fire',      resistsFrom: 'grass'    },
    fairy:     { weakTo: 'metal',     resistsFrom: 'shadow'   },
    water:     { weakTo: 'lightning', resistsFrom: 'fire'     },
    fire:      { weakTo: 'water',     resistsFrom: 'grass'    },
    lightning: { weakTo: 'fighting',  resistsFrom: 'metal'    },
    fighting:  { weakTo: 'psychic',   resistsFrom: 'lightning'},
    flying:    { weakTo: 'lightning', resistsFrom: 'fighting' }
};

const WEAKNESS_BONUS  = 30;   // extra damage when attacker's type beats defender
const RESISTANCE_REDUCTION = 20; // less damage when defender resists attacker

// ── OVERLAYS ──
const OVERLAYS = {
    normal: { label: 'Normal',  apBonus: 0   },
    shiny:  { label: 'Shiny',   apBonus: 50  },
    holo:   { label: 'Holo',    apBonus: 100 }
};

// Weighted rarity distribution for 1333 NFTs:
// Normal ~50%, Shiny ~35%, Holo ~15%
const OVERLAY_WEIGHTS = [
    { overlay: 'normal', weight: 50 },
    { overlay: 'shiny',  weight: 35 },
    { overlay: 'holo',   weight: 15 }
];

// ── BLESSINGS (~35% of 1333 = ~467 cards get a blessing) ──
const BLESSINGS = {
    seraphs_radiance: {
        id: 'seraphs_radiance',
        name: "Seraph's Radiance",
        description: '+50 extra AP regen every turn (total +150).',
        apRegenBonus: 50
    },
    cherubs_grace: {
        id: 'cherubs_grace',
        name: "Cherub's Grace",
        description: 'When this Angel attacks, heal 40 from it or any other Angel.',
        healOnAttack: 40
    },
    thrones_fortitude: {
        id: 'thrones_fortitude',
        name: "Throne's Fortitude",
        description: '+40 HP and -20 damage from all attacks.',
        hpBonus: 40,
        damageReduction: 20
    },
    dominions_fury: {
        id: 'dominions_fury',
        name: "Dominion's Fury",
        description: 'All attacks deal +25 damage.',
        damageBonus: 25
    },
    virtues_summons: {
        id: 'virtues_summons',
        name: "Virtue's Summons",
        description: 'First time this Angel becomes Active each game, search deck for any Angel and add to lineup.',
        summonOnFirstActive: true
    },
    powers_shadow: {
        id: 'powers_shadow',
        name: "Power's Shadow",
        description: "After attacking, opponent's Active Angel loses 60 AP (once per turn).",
        apDrainOnAttack: 60
    },
    archangels_ascension: {
        id: 'archangels_ascension',
        name: "Archangel's Ascension",
        description: 'Max AP becomes 400. Once per game, instantly restore this Angel to full AP.',
        maxApOverride: 400,
        fullRestoreOnce: true
    }
};

const BLESSING_KEYS = Object.keys(BLESSINGS);
const BLESSING_CHANCE = 0.35; // 35% of minted cards have a blessing

// ── SUPPORT CARDS ──
const SUPPORT_CARDS = {
    draw_surge: {
        id: 'draw_surge',
        name: 'Draw Surge',
        description: 'Restore +80 AP to all your Angels.',
        effect: 'restore_ap_all',
        value: 80
    },
    switch_pulse: {
        id: 'switch_pulse',
        name: 'Switch Pulse',
        description: 'Promote any Angel to Active (extra promote).',
        effect: 'extra_promote'
    },
    burst_nova: {
        id: 'burst_nova',
        name: 'Burst Nova',
        description: "Active Angel's next attack this turn deals +40 damage.",
        effect: 'attack_boost',
        value: 40
    },
    shield_veil: {
        id: 'shield_veil',
        name: 'Shield Veil',
        description: 'Prevent all damage to your Active Angel this turn.',
        effect: 'shield'
    },
    drain_pulse: {
        id: 'drain_pulse',
        name: 'Drain Pulse',
        description: "Opponent's Active Angel loses 80 AP.",
        effect: 'drain_ap',
        value: 80
    },
    heal_wave: {
        id: 'heal_wave',
        name: 'Heal Wave',
        description: 'Heal 60 damage from each of your Angels.',
        effect: 'heal_all',
        value: 60
    }
};

const SUPPORT_CARD_KEYS = Object.keys(SUPPORT_CARDS);

// ── ATTACKS (Attack1 = primary slot, Attack2 = secondary slot) ──
const ANGEL_ATTACKS = {
    // #1 Aurora
    radiant_slash:    { name: 'Radiant Slash',    apCost: 200, damage: 90,  type: 'radiant',   description: 'If defending Angel is Shadow, heal 30 from this Angel.', special: 'heal_if_shadow' },
    beacon_pulse:     { name: 'Beacon Pulse',     apCost: 260, damage: 60,  type: 'radiant',   description: '60 damage to any other Angel in opponent lineup. This Angel gains +20 HP until end of turn.', special: 'snipe_lineup', sniperDmg: 60 },
    // #2 Umbrax
    void_strike:      { name: 'Void Strike',      apCost: 200, damage: 110, type: 'shadow',    description: 'If promoted this turn, ignore Weakness/Resistance.', special: 'ignore_type_if_promoted' },
    eclipse_cloak:    { name: 'Eclipse Cloak',     apCost: 120, damage: 0,   type: 'shadow',    description: 'This Angel takes no damage during opponent\'s next turn.', special: 'invincible_next_turn' },
    // #3 Gothara
    raven_curse:      { name: 'Raven Curse',       apCost: 200, damage: 80,  type: 'psychic',   description: 'Place 2 curse counters (20 damage between turns).', special: 'curse', curseCounters: 2 },
    thorn_drain:      { name: 'Thorn Drain',       apCost: 120, damage: 50,  type: 'psychic',   description: 'Heal 50 from this Angel.', special: 'lifesteal', healAmount: 50 },
    // #4 Palmora
    blossom_volley:   { name: 'Blossom Volley',    apCost: 200, damage: 100, type: 'grass',     description: 'Defending Angel cannot be promoted next turn.', special: 'lock_promote' },
    solar_flare_arrow:{ name: 'Solar Flare Arrow', apCost: 260, damage: 130, type: 'grass',     description: 'Flip coin: heads = Burned.', special: 'coin_burn' },
    // #5 Cybrix
    byte_surge:       { name: 'Byte Surge',        apCost: 200, damage: 90,  type: 'metal',     description: 'Defending Angel\'s attacks do 20 less next turn.', special: 'weaken', weakenAmount: 20 },
    overclock_burst:  { name: 'Overclock Burst',   apCost: 260, damage: 70,  type: 'metal',     description: '70× damage (× living Angels, max 4). Set AP to 0.', special: 'overclock', maxMultiplier: 4 },
    // #6 Elysera
    graceful_riposte: { name: 'Graceful Riposte',  apCost: 200, damage: 100, type: 'fairy',     description: 'If damaged last turn, prevent all effects of that attack.', special: 'riposte' },
    silk_cyclone:     { name: 'Silk Cyclone',       apCost: 260, damage: 70,  type: 'fairy',     description: '70 damage to each Angel in opponent lineup.', special: 'aoe_opponent', aoeDmg: 70 },
    // #7 Cheruna
    sparkle_hearts:   { name: 'Sparkle Hearts',    apCost: 200, damage: 0,   type: 'fairy',     description: 'Heal 70 from each of your Angels (once per turn).', special: 'heal_all_friendly', healAmount: 70 },
    love_explosion:   { name: 'Love Explosion',    apCost: 120, damage: 60,  type: 'fairy',     description: 'Opponent\'s Active Angel is Confused.', special: 'confuse' },
    // #8 Harlequinn
    joker_barrage:    { name: 'Joker Barrage',     apCost: 200, damage: 50,  type: 'psychic',   description: 'Flip 4 coins. 50 damage per heads.', special: 'multi_coin', coins: 4, perHeadsDmg: 50 },
    mirror_mirage:    { name: 'Mirror Mirage',     apCost: 120, damage: 0,   type: 'psychic',   description: 'During opponent\'s next turn, if they attack this Angel, damage redirects to another Angel in your lineup.', special: 'mirror' },
    // #9 Sylvara
    pixie_swarm:      { name: 'Pixie Swarm',       apCost: 200, damage: 70,  type: 'grass',     description: 'Heal 30 from each other Angel in your lineup.', special: 'heal_others', healAmount: 30 },
    root_bind:        { name: 'Root Bind',         apCost: 260, damage: 100, type: 'grass',     description: 'Defending Angel cannot be promoted next turn.', special: 'lock_promote' },
    // #10 Gearon
    steam_blast:      { name: 'Steam Blast',       apCost: 200, damage: 110, type: 'metal',     description: 'Opponent must promote one Angel in their lineup.', special: 'force_promote' },
    repair_swarm:     { name: 'Repair Swarm',      apCost: 120, damage: 0,   type: 'metal',     description: 'Heal 80 HP and restore 150 AP to this or any other Angel.', special: 'repair', healAmount: 80, apRestore: 150 },
    // #11 Aquara
    siren_lull:       { name: 'Siren Lull',        apCost: 120, damage: 50,  type: 'water',     description: 'Defending Angel is Asleep.', special: 'sleep' },
    tidal_crush:      { name: 'Tidal Crush',       apCost: 260, damage: 130, type: 'water',     description: 'Discard top 2 Support cards (if any remain).', special: 'discard_supports', discardCount: 2 },
    // #12 Saharyn
    mirage_shot:      { name: 'Mirage Shot',       apCost: 200, damage: 100, type: 'fighting',  description: 'Ignore Resistance.', special: 'ignore_resistance' },
    sand_veil:        { name: 'Sand Veil',         apCost: 120, damage: 60,  type: 'fighting',  description: '60 damage to any Angel in opponent lineup. This Angel evades next attack.', special: 'snipe_and_evade', sniperDmg: 60 },
    // #13 Neonix
    glyph_tag:        { name: 'Glyph Tag',         apCost: 200, damage: 90,  type: 'lightning',  description: 'Place 1 damage counter on each Angel in opponent lineup.', special: 'spread_counters' },
    rooftop_combo:    { name: 'Rooftop Combo',     apCost: 260, damage: 120, type: 'lightning',  description: '120 damage (if this Angel attacked last turn).', special: 'combo_bonus', comboDmg: 120 },
    // #14 Titanor
    hammer_quake:     { name: 'Hammer Quake',      apCost: 260, damage: 140, type: 'fighting',  description: 'Does 20 less for each damage counter on this Angel.', special: 'weakened_by_damage' },
    fortress_shield:  { name: 'Fortress Shield',   apCost: 200, damage: 0,   type: 'fighting',  description: 'Prevent all damage to this Angel next turn.', special: 'invincible_next_turn' },
    // #15 Glacira
    blizzard_wind:    { name: 'Blizzard Wind',     apCost: 200, damage: 70,  type: 'water',     description: '70 damage to each Angel in opponent lineup (no Weakness/Resistance on non-Active).', special: 'aoe_opponent_no_type', aoeDmg: 70 },
    ice_prison:       { name: 'Ice Prison',        apCost: 260, damage: 110, type: 'water',     description: 'Defending Angel cannot attack next turn.', special: 'silence' },
    // #16 Ignara
    inferno_rush:     { name: 'Inferno Rush',      apCost: 200, damage: 130, type: 'fire',      description: 'This Angel takes 30 damage.', special: 'self_damage', selfDmg: 30 },
    flame_nova:       { name: 'Flame Nova',        apCost: 260, damage: 140, type: 'fire',      description: '140 to Active + 30 to each other Angel in both lineups.', special: 'nova', splashDmg: 30 },
    // #17 Stormyn
    chain_bolt:       { name: 'Chain Bolt',        apCost: 200, damage: 90,  type: 'lightning',  description: '+ 30 to any other Angel in opponent lineup.', special: 'chain', chainDmg: 30 },
    thunderclap:      { name: 'Thunderclap',       apCost: 260, damage: 120, type: 'lightning',  description: 'Flip coin: heads = Paralyzed.', special: 'coin_paralyze' },
    // #18 Nyxara
    void_clones:      { name: 'Void Clones',       apCost: 200, damage: 80,  type: 'shadow',    description: 'Flip 3 coins. 80 damage per heads.', special: 'multi_coin', coins: 3, perHeadsDmg: 80 },
    rift_stab:        { name: 'Rift Stab',         apCost: 260, damage: 140, type: 'shadow',    description: 'Promote any Angel in your lineup after attacking.', special: 'post_attack_promote' },
    // #19 Petalyn
    petal_storm:      { name: 'Petal Storm',       apCost: 200, damage: 100, type: 'grass',     description: '100 damage.', special: null },
    thorn_bloom:      { name: 'Thorn Bloom',       apCost: 120, damage: 70,  type: 'grass',     description: '70 damage and heal 30 from this Angel.', special: 'lifesteal', healAmount: 30 },
    // #20 Astralor
    meteor_shower:    { name: 'Meteor Shower',     apCost: 260, damage: 130, type: 'psychic',   description: '130 damage.', special: null },
    star_bind:        { name: 'Star Bind',         apCost: 200, damage: 90,  type: 'psychic',   description: 'Defending Angel cannot be promoted next turn.', special: 'lock_promote' },
    // #21 Luneth
    crescent_arc:     { name: 'Crescent Arc',      apCost: 200, damage: 110, type: 'psychic',   description: '110 damage.', special: null },
    moon_veil:        { name: 'Moon Veil',         apCost: 120, damage: 0,   type: 'psychic',   description: 'This Angel takes 30 less damage next turn.', special: 'damage_shield', shieldAmount: 30 },
    // #22 Equinora
    dusk_dawn_blade:  { name: 'Dusk-Dawn Blade',   apCost: 200, damage: 120, type: 'radiant',   description: '+40 if defending Angel is Shadow.', special: 'bonus_vs_shadow', bonusDmg: 40 },
    balance_pulse:    { name: 'Balance Pulse',     apCost: 120, damage: 70,  type: 'radiant',   description: '70 damage and heal 40 from this Angel.', special: 'lifesteal', healAmount: 40 },
    // #23 Oakara
    treant_call:      { name: 'Treant Call',       apCost: 200, damage: 100, type: 'grass',     description: '100 damage. (Future: Add any Angel from deck to lineup.)', special: null },
    root_entomb:      { name: 'Root Entomb',       apCost: 260, damage: 120, type: 'grass',     description: 'Defending Angel is Paralyzed.', special: 'paralyze' },
    // #24 Quantara
    chance_shift:     { name: 'Chance Shift',      apCost: 200, damage: 90,  type: 'metal',     description: 'Flip coin: heads = 180 instead.', special: 'coin_double', headsDmg: 180 },
    glitch_legion:    { name: 'Glitch Legion',     apCost: 260, damage: 60,  type: 'metal',     description: '60 damage × copies of this Angel in lineup (max 3).', special: 'copy_multiply', maxCopies: 3 },
    // #25 Maskara
    confetti_blast:   { name: 'Confetti Blast',    apCost: 200, damage: 80,  type: 'psychic',   description: 'Opponent flips 2 coins: tails = discard 1 Support.', special: 'coin_discard', coins: 2 },
    puppet_strings:   { name: 'Puppet Strings',    apCost: 120, damage: 0,   type: 'psychic',   description: 'Opponent must promote one Angel in their lineup.', special: 'force_promote' },
    // #26 Sugaris
    candy_cloud:      { name: 'Candy Cloud',       apCost: 200, damage: 0,   type: 'fairy',     description: 'Heal 70 from each of your Angels.', special: 'heal_all_friendly', healAmount: 70 },
    pom_pom_burst:    { name: 'Pom-Pom Burst',    apCost: 120, damage: 60,  type: 'fairy',     description: 'Defending Angel is Confused.', special: 'confuse' },
    // #27 Brassor
    boiler_charge:    { name: 'Boiler Charge',     apCost: 260, damage: 150, type: 'metal',     description: 'This Angel takes 30 damage.', special: 'self_damage', selfDmg: 30 },
    rivet_volley:     { name: 'Rivet Volley',      apCost: 200, damage: 100, type: 'metal',     description: '100 damage to any Angel in opponent lineup.', special: 'snipe_any' },
    // #28 Tritara
    tidal_spear:      { name: 'Tidal Spear',       apCost: 200, damage: 120, type: 'water',     description: '120 damage.', special: null },
    maelstrom_pull:   { name: 'Maelstrom Pull',    apCost: 260, damage: 80,  type: 'water',     description: '80 damage to each Angel in both lineups.', special: 'global_aoe', aoeDmg: 80 },
    // #29 Dunesara
    phantom_arrow:    { name: 'Phantom Arrow',     apCost: 200, damage: 110, type: 'fighting',  description: 'Ignore effects that prevent damage.', special: 'pierce' },
    mirage_lure:      { name: 'Mirage Lure',       apCost: 120, damage: 70,  type: 'fighting',  description: 'Flip coin: heads = opponent promotes one Angel.', special: 'coin_force_promote' },
    // #30 Voltara
    firewall_strike:  { name: 'Firewall Strike',   apCost: 200, damage: 130, type: 'metal',     description: 'This Angel takes 30 less damage next turn.', special: 'damage_shield', shieldAmount: 30 },
    data_blessing:    { name: 'Data Blessing',     apCost: 120, damage: 0,   type: 'metal',     description: 'Restore 150 AP to this Angel.', special: 'self_ap_restore', apRestore: 150 },
    // #31 Zephyra
    gale_blade:       { name: 'Gale Blade',        apCost: 200, damage: 100, type: 'flying',    description: '100 damage.', special: null },
    whisper_dash:     { name: 'Whisper Dash',      apCost: 200, damage: 80,  type: 'flying',    description: '80 damage. Promote any Angel in your lineup after attacking.', special: 'post_attack_promote' },
    // #32 Harmonis
    sonic_crescendo:  { name: 'Sonic Crescendo',   apCost: 260, damage: 140, type: 'psychic',   description: '140 damage.', special: null },
    melody_chain:     { name: 'Melody Chain',      apCost: 200, damage: 90,  type: 'psychic',   description: '90 damage + 30 more for each other Angel that used Melody Chain this game.', special: 'melody_stack', bonusPerStack: 30 },
    // #33 Ferox
    pride_summon:     { name: 'Pride Summon',      apCost: 200, damage: 110, type: 'grass',     description: 'Place 2 damage counters on any Angel in opponent lineup.', special: 'snipe_counters', counterCount: 2 },
    eagle_assault:    { name: 'Eagle Assault',     apCost: 260, damage: 130, type: 'grass',     description: 'If opponent has Angels left in lineup, this Angel may attack again.', special: 'double_attack' }
};

// ── THE 33 ANGELS (base characters) ──
const ANGEL_DATABASE = [
    { id: 1,  name: 'Aurora',    title: 'Light Paladin',              type: 'radiant',   hp: 160, attack1: 'radiant_slash',    attack2: 'beacon_pulse',     description: 'A radiant warrior wielding blades of pure light.' },
    { id: 2,  name: 'Umbrax',    title: 'Dark Ninja',                 type: 'shadow',    hp: 110, attack1: 'void_strike',      attack2: 'eclipse_cloak',    description: 'A shadow assassin who strikes from the void.' },
    { id: 3,  name: 'Gothara',   title: 'Gothic Mage',                type: 'psychic',   hp: 100, attack1: 'raven_curse',      attack2: 'thorn_drain',      description: 'A cursed spellcaster whose dark magic drains life.' },
    { id: 4,  name: 'Palmeria',   title: 'Tropical Archer',            type: 'grass',     hp: 120, attack1: 'blossom_volley',   attack2: 'solar_flare_arrow',description: 'A bloom sniper whose arrows root enemies.' },
    { id: 5,  name: 'Cybrix',    title: 'Cybernetic Ranged',          type: 'metal',     hp: 110, attack1: 'byte_surge',       attack2: 'overclock_burst',  description: 'A digital hacker who overclocks reality.' },
    { id: 6,  name: 'Elysera',   title: 'Elegant Dancer',             type: 'fairy',     hp: 115, attack1: 'graceful_riposte', attack2: 'silk_cyclone',     description: 'An agile dancer whose movements conceal lethal strikes.' },
    { id: 7,  name: 'Cheruna',   title: 'Kawaii Healer',              type: 'fairy',     hp: 120, attack1: 'sparkle_hearts',   attack2: 'love_explosion',   description: 'A cuteness mage whose sparkle magic heals allies.' },
    { id: 8,  name: 'Harlequinn',title: 'Carnival Trickster',         type: 'psychic',   hp: 105, attack1: 'joker_barrage',    attack2: 'mirror_mirage',    description: 'A trickster whose illusions redirect fate.' },
    { id: 9,  name: 'Sylvara',   title: 'Forest Fairy Summoner',      type: 'grass',     hp: 125, attack1: 'pixie_swarm',      attack2: 'root_bind',        description: 'A forest fairy who commands nature\'s healing roots.' },
    { id: 10, name: 'Gearon',    title: 'Steampunk Engineer',         type: 'metal',     hp: 155, attack1: 'steam_blast',      attack2: 'repair_swarm',     description: 'A steampunk paladin who repairs allies and blasts foes.' },
    { id: 11, name: 'Aquara',    title: 'Aquatic Siren Mage',         type: 'water',     hp: 115, attack1: 'siren_lull',       attack2: 'tidal_crush',      description: 'A siren mage who puts foes to sleep before the wave.' },
    { id: 12, name: 'Saharyn',   title: 'Desert Ranger',              type: 'fighting',  hp: 120, attack1: 'mirage_shot',      attack2: 'sand_veil',        description: 'A desert ranger who fires phantom shots.' },
    { id: 13, name: 'Neonix',    title: 'Urban Ninja',                type: 'lightning',  hp: 105, attack1: 'glyph_tag',        attack2: 'rooftop_combo',    description: 'An urban ninja who tags targets with electric glyphs.' },
    { id: 14, name: 'Titanor',   title: 'Mythic Tank Paladin',        type: 'fighting',  hp: 180, attack1: 'hammer_quake',     attack2: 'fortress_shield',  description: 'A tank paladin whose shield is impenetrable.' },
    { id: 15, name: 'Glacira',   title: 'Ice Mage',                   type: 'water',     hp: 105, attack1: 'blizzard_wind',    attack2: 'ice_prison',       description: 'An ice mage whose blizzards engulf entire fields.' },
    { id: 16, name: 'Ignara',    title: 'Fire Berserker',             type: 'fire',      hp: 130, attack1: 'inferno_rush',     attack2: 'flame_nova',       description: 'A berserker whose rage burns everything—including herself.' },
    { id: 17, name: 'Stormyn',   title: 'Thunder Ranged Mage',        type: 'lightning',  hp: 115, attack1: 'chain_bolt',       attack2: 'thunderclap',      description: 'A thunder mage whose chain lightning arcs through teams.' },
    { id: 18, name: 'Nyxara',    title: 'Shadow Ninja',               type: 'shadow',    hp: 110, attack1: 'void_clones',      attack2: 'rift_stab',        description: 'A shadow ninja who creates clones and vanishes.' },
    { id: 19, name: 'Petalyn',   title: 'Floral Agile',               type: 'grass',     hp: 115, attack1: 'petal_storm',      attack2: 'thorn_bloom',      description: 'An elegant rogue whose petals heal and thorns wound.' },
    { id: 20, name: 'Astralor',  title: 'Celestial Ranged Mage',      type: 'psychic',   hp: 120, attack1: 'meteor_shower',    attack2: 'star_bind',        description: 'A celestial mage who calls down meteors.' },
    { id: 21, name: 'Luneth',    title: 'Lunar Elegant Mage',         type: 'psychic',   hp: 110, attack1: 'crescent_arc',     attack2: 'moon_veil',        description: 'A lunar mage whose veils provide offense and defense.' },
    { id: 22, name: 'Equinora',  title: 'Hybrid Light/Dark Paladin',  type: 'radiant',   hp: 150, attack1: 'dusk_dawn_blade',  attack2: 'balance_pulse',    description: 'A hybrid paladin wielding dawn and dusk.' },
    { id: 23, name: 'Oakara',    title: 'Druid Forest Summoner',      type: 'grass',     hp: 140, attack1: 'treant_call',      attack2: 'root_entomb',      description: 'A druid who calls treants and entombs foes.' },
    { id: 24, name: 'Quantara',  title: 'Quantum Cyber Mage',         type: 'metal',     hp: 105, attack1: 'chance_shift',     attack2: 'glitch_legion',    description: 'A quantum mage who shifts probability.' },
    { id: 25, name: 'Maskara',   title: 'Dark Carnival Trickster',    type: 'psychic',   hp: 100, attack1: 'confetti_blast',   attack2: 'puppet_strings',   description: 'A trickster who controls opponents like puppets.' },
    { id: 26, name: 'Sugaris',   title: 'Kawaii Tropical Healer',     type: 'fairy',     hp: 125, attack1: 'candy_cloud',      attack2: 'pom_pom_burst',    description: 'A kawaii healer whose candy clouds mend wounds.' },
    { id: 27, name: 'Brassor',   title: 'Steampunk Paladin',          type: 'metal',     hp: 165, attack1: 'boiler_charge',    attack2: 'rivet_volley',     description: 'A steampunk paladin who charges with boiling fury.' },
    { id: 28, name: 'Tritaraen', title: 'Aquatic Warrior Tank',       type: 'water',     hp: 155, attack1: 'tidal_spear',      attack2: 'maelstrom_pull',   description: 'A tank whose maelstroms pull everything into the depths.' },
    { id: 29, name: 'Amanitas',  title: 'Desert Ranged Archer',       type: 'fighting',  hp: 120, attack1: 'phantom_arrow',    attack2: 'mirage_lure',      description: 'A desert archer whose phantom arrows pierce defenses.' },
    { id: 30, name: 'Volzare',   title: 'Cyber Paladin',              type: 'metal',     hp: 160, attack1: 'firewall_strike',  attack2: 'data_blessing',    description: 'A cyber paladin whose firewall protects and restores.' },
    { id: 31, name: 'Zephy',     title: 'Elegant Wind Ninja',         type: 'flying',    hp: 115, attack1: 'gale_blade',       attack2: 'whisper_dash',     description: 'A wind ninja who dashes through enemies like a whisper.' },
    { id: 32, name: 'Harmonis',  title: 'Melody Carnival Mage',       type: 'psychic',   hp: 110, attack1: 'sonic_crescendo',  attack2: 'melody_chain',     description: 'A mage whose melodies build to devastating crescendos.' },
    { id: 33, name: 'Ferox',     title: 'Forest Wildheart Summoner',  type: 'grass',     hp: 135, attack1: 'pride_summon',     attack2: 'eagle_assault',    description: 'A wildheart summoner who leads nature\'s pride.' }
];

// ── GENERATIVE NFT CARD FACTORY ──
// Deterministic PRNG (seeded) for reproducible 1333 NFT generation
function seededRandom(seed) {
    let s = seed;
    return function () {
        s = (s * 16807 + 0) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

function pickWeighted(weights, rng) {
    const total = weights.reduce((sum, w) => sum + w.weight, 0);
    let roll = rng() * total;
    for (const entry of weights) {
        roll -= entry.weight;
        if (roll <= 0) return entry.overlay;
    }
    return weights[weights.length - 1].overlay;
}

/**
 * Generate all 1333 NFT cards for Battleangelz Series 1: Genesis.
 * Each card is deterministic based on its mint number (1-1333).
 * Returns an array of card objects ready for gameplay.
 */
function generateGenesisCollection(totalCards = 1333) {
    const cards = [];
    const rng = seededRandom(33333); // fixed seed for reproducibility

    for (let mintNum = 1; mintNum <= totalCards; mintNum++) {
        // Assign base angel (cycle through 33, then random)
        const baseIndex = (mintNum - 1) % 33;
        const base = ANGEL_DATABASE[baseIndex];

        // Determine overlay
        const overlay = pickWeighted(OVERLAY_WEIGHTS, rng);
        const overlayData = OVERLAYS[overlay];

        // Determine blessing (35% chance)
        let blessing = null;
        if (rng() < BLESSING_CHANCE) {
            const blessingIndex = Math.floor(rng() * BLESSING_KEYS.length);
            blessing = BLESSINGS[BLESSING_KEYS[blessingIndex]];
        }

        // Calculate stats
        const baseMaxAp = 300;
        let maxAp = baseMaxAp + overlayData.apBonus;
        let maxHp = base.hp;

        // Archangel's Ascension overrides max AP to 400
        if (blessing && blessing.maxApOverride) {
            maxAp = Math.max(maxAp, blessing.maxApOverride);
        }
        // Throne's Fortitude adds +40 HP
        if (blessing && blessing.hpBonus) {
            maxHp += blessing.hpBonus;
        }

        cards.push({
            mintNumber: mintNum,
            baseId: base.id,
            name: base.name,
            title: base.title,
            type: base.type,
            description: base.description,
            hp: maxHp,
            maxHp: maxHp,
            ap: maxAp,
            maxAp: maxAp,
            attack1: base.attack1,
            attack2: base.attack2,
            overlay: overlay,
            overlayLabel: overlayData.label,
            blessing: blessing ? blessing.id : null,
            blessingName: blessing ? blessing.name : null,
            blessingDesc: blessing ? blessing.description : null,
            // Runtime state (set during game)
            statusEffects: [],
            damageCounters: 0,
            isExhausted: false,
            promotedThisTurn: false,
            attackedLastTurn: false,
            invincible: false,
            damageShield: 0,
            weakened: 0,
            lockedPromote: false,
            silenced: false,
            confused: false,
            asleep: false,
            paralyzed: false,
            burned: false,
            curseCounters: 0,
            melodyChainCount: 0,
            ascensionUsed: false,
            virtueUsed: false,
            burningDesireActive: false,
            mirrorActive: false,
            evading: false
        });
    }

    return cards;
}

/**
 * Build a random 6-Support hand from the pool.
 */
function generateSupportHand() {
    const hand = [];
    const keys = [...SUPPORT_CARD_KEYS];
    for (let i = 0; i < 6; i++) {
        const idx = Math.floor(Math.random() * keys.length);
        hand.push({ ...SUPPORT_CARDS[keys[idx]], used: false });
    }
    return hand;
}

/**
 * Build a random 6-Angel lineup from owned NFTs (or the full pool for AI / default).
 */
function buildLineup(ownedCards, count = 6) {
    const shuffled = [...ownedCards].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, count);
    // Deep-clone and reset runtime state
    return selected.map(card => resetCardState({ ...card }));
}

function resetCardState(card) {
    card.hp = card.maxHp;
    card.ap = card.maxAp;
    card.statusEffects = [];
    card.damageCounters = 0;
    card.isExhausted = false;
    card.promotedThisTurn = false;
    card.attackedLastTurn = false;
    card.invincible = false;
    card.damageShield = 0;
    card.weakened = 0;
    card.lockedPromote = false;
    card.silenced = false;
    card.confused = false;
    card.asleep = false;
    card.paralyzed = false;
    card.burned = false;
    card.curseCounters = 0;
    card.melodyChainCount = 0;
    card.ascensionUsed = false;
    card.virtueUsed = false;
    card.burningDesireActive = false;
    card.mirrorActive = false;
    card.evading = false;
    return card;
}

// Pre-generate the full Battleangelz Series 1 collection (available globally)
const GENESIS_COLLECTION = generateGenesisCollection(1333);

// Export for use by game engine
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        TYPE_CHART, WEAKNESS_BONUS, RESISTANCE_REDUCTION,
        OVERLAYS, OVERLAY_WEIGHTS,
        BLESSINGS, BLESSING_KEYS, BLESSING_CHANCE,
        SUPPORT_CARDS, SUPPORT_CARD_KEYS,
        ANGEL_ATTACKS, ANGEL_DATABASE,
        GENESIS_COLLECTION,
        generateGenesisCollection, generateSupportHand, buildLineup, resetCardState,
        seededRandom, pickWeighted
    };
}
