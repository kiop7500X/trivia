import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  Gift,
  KeyRound,
  Layers,
  MapPin,
  PackageOpen,
  RefreshCw,
  Shield,
  Skull,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GameCardView } from './cardwar/CardArt';
import {
  ALL_CARDS,
  buildAutoBestDeck,
  CARD_BY_ID,
  type CardDef,
  type CardWarSave,
  cwSound,
  loadCardWarSave,
  PACK_DEFS,
  type PackDef,
  RARITY_META,
  rollPackCards,
  saveCardWarState,
  shuffleCards,
  STREET_OPPONENTS,
  type StreetOpponent,
} from './cardwar/cardWarData';
import type { Language } from '../types';

interface CardWarViewProps {
  lang: Language;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackHome: () => void;
}

type ScreenTab = 'street' | 'packs' | 'deck' | 'duel';

interface FieldMonster {
  uid: string;
  card: CardDef;
  position: 'atk' | 'def';
  atkBonus: number;
  defBonus: number;
  canAttack: boolean;
  switchedPosThisTurn: boolean;
}

interface FloatingBanner {
  id: number;
  text: string;
  tone: 'dmg' | 'heal' | 'info' | 'tribute';
}

interface DuelState {
  opponent: StreetOpponent;
  turn: 'player' | 'enemy';
  turnNumber: number;
  playerLp: number;
  playerMaxLp: number;
  enemyLp: number;
  enemyMaxLp: number;
  playerDeck: CardDef[];
  enemyDeck: CardDef[];
  playerHand: Array<{ uid: string; card: CardDef }>;
  enemyHand: Array<{ uid: string; card: CardDef }>;
  playerField: Array<FieldMonster | null>;
  enemyField: Array<FieldMonster | null>;
  playerGrave: CardDef[];
  enemyGrave: CardDef[];
  summonedThisTurn: boolean;
  log: string;
  winner: 'player' | 'enemy' | null;
  keysEarned: number;
}

function makeUid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function startDuelState(opponent: StreetOpponent, playerDeckIds: string[], isAr: boolean): DuelState {
  const pDeck = shuffleCards(
    playerDeckIds.map((id) => CARD_BY_ID[id]).filter(Boolean)
  );
  const eDeck = shuffleCards(
    opponent.deckIds.map((id) => CARD_BY_ID[id]).filter(Boolean)
  );
  const pHand = pDeck.splice(0, 5).map((card) => ({ uid: makeUid('ph'), card }));
  const eHand = eDeck.splice(0, 5).map((card) => ({ uid: makeUid('eh'), card }));
  return {
    opponent,
    turn: 'player',
    turnNumber: 1,
    playerLp: 4000,
    playerMaxLp: 4000,
    enemyLp: opponent.lp,
    enemyMaxLp: opponent.lp,
    playerDeck: pDeck,
    enemyDeck: eDeck,
    playerHand: pHand,
    enemyHand: eHand,
    playerField: [null, null, null],
    enemyField: [null, null, null],
    playerGrave: [],
    enemyGrave: [],
    summonedThisTurn: false,
    log: isAr
      ? `بدأت المواجهة ضد ${opponent.nameAr}! استدعِ وحشاً الآن`
      : `Duel started vs ${opponent.nameEn}! Summon a monster!`,
    winner: null,
    keysEarned: 0,
  };
}

export function CardWarView({
  lang,
  soundEnabled,
  onToggleSound,
  onBackHome,
}: CardWarViewProps) {
  const isAr = lang === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [save, setSave] = useState<CardWarSave>(() => loadCardWarSave());
  const [tab, setTab] = useState<ScreenTab>('street');
  const [previewOpp, setPreviewOpp] = useState<StreetOpponent | null>(null);
  const [duel, setDuel] = useState<DuelState | null>(null);

  // Duel interaction state
  const [selectedHandUid, setSelectedHandUid] = useState<string | null>(null);
  const [tributePickedSlots, setTributePickedSlots] = useState<number[]>([]);
  const [selectedAttackerSlot, setSelectedAttackerSlot] = useState<number | null>(null);
  const [graveModal, setGraveModal] = useState<'player' | 'enemy' | null>(null);
  const [enemyBusy, setEnemyBusy] = useState<boolean>(false);
  const [banners, setBanners] = useState<FloatingBanner[]>([]);
  const bannerIdRef = useRef(0);

  // Pack opening state
  const [openingPack, setOpeningPack] = useState<{
    pack: PackDef;
    cards: Array<{ card: CardDef; revealed: boolean; isNew: boolean }>;
  } | null>(null);

  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;

  // Persist save
  useEffect(() => {
    saveCardWarState(save);
  }, [save]);

  const pushBanner = useCallback((text: string, tone: FloatingBanner['tone']) => {
    const id = ++bannerIdRef.current;
    setBanners((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setBanners((prev) => prev.filter((b) => b.id !== id));
    }, 1700);
  }, []);

  const ownedUniqueCount = useMemo(
    () => Object.values(save.ownedCounts).filter((n) => n > 0).length,
    [save.ownedCounts]
  );

  // ── Start a duel vs a street NPC ──
  const launchDuel = useCallback(
    (opp: StreetOpponent) => {
      setPreviewOpp(null);
      setSelectedHandUid(null);
      setTributePickedSlots([]);
      setSelectedAttackerSlot(null);
      setGraveModal(null);
      setEnemyBusy(false);
      setDuel(startDuelState(opp, save.deckIds, isAr));
      setTab('duel');
      if (soundRef.current) cwSound.summon(true);
    },
    [isAr, save.deckIds]
  );

  // Finalize duel & award keys
  const applyDuelOutcome = useCallback(
    (d: DuelState): DuelState => {
      if (d.winner) return d;
      if (d.enemyLp <= 0) {
        const earned = d.opponent.rewardKeys;
        setSave((prev) => ({
          ...prev,
          keys: prev.keys + earned,
          wins: prev.wins + 1,
          defeatedIds: prev.defeatedIds.includes(d.opponent.id)
            ? prev.defeatedIds
            : [...prev.defeatedIds, d.opponent.id],
        }));
        if (soundRef.current) cwSound.win();
        return {
          ...d,
          enemyLp: 0,
          winner: 'player',
          keysEarned: earned,
          log: isAr ? `فوز ساحق! ربحت ${earned} مفتاح!` : `Victory! Earned ${earned} key(s)!`,
        };
      }
      if (d.playerLp <= 0) {
        const consolation = d.opponent.difficulty >= 2 ? 1 : 0;
        setSave((prev) => ({
          ...prev,
          keys: prev.keys + consolation,
          losses: prev.losses + 1,
        }));
        if (soundRef.current) cwSound.destroy();
        return {
          ...d,
          playerLp: 0,
          winner: 'enemy',
          keysEarned: consolation,
          log: isAr
            ? consolation > 0
              ? 'خسرت… لكن ربحت +1 مفتاح تشجيع!'
              : 'خسرت! افتح بكجات وحاول مجدداً'
            : consolation > 0
              ? 'Defeated… +1 consolation key!'
              : 'Defeated! Open packs and try again!',
        };
      }
      return d;
    },
    [isAr]
  );

  // ── Spell activation helper ──
  const activatePlayerSpell = useCallback(
    (handUid: string, card: CardDef) => {
      setDuel((prev) => {
        if (!prev || prev.turn !== 'player' || prev.winner) return prev;
        const nextHand = prev.playerHand.filter((h) => h.uid !== handUid);
        const nextPlayerField = prev.playerField.map((m) => (m ? { ...m } : null));
        const nextEnemyField = prev.enemyField.map((m) => (m ? { ...m } : null));
        const nextEnemyGrave = [...prev.enemyGrave];
        const nextPlayerDeck = [...prev.playerDeck];
        let nextPlayerLp = prev.playerLp;
        let msg = '';

        if (card.spellEffect === 'buff_atk') {
          let bestIdx = -1;
          let bestAtk = -1;
          nextPlayerField.forEach((m, i) => {
            if (m && m.card.atk + m.atkBonus > bestAtk) {
              bestAtk = m.card.atk + m.atkBonus;
              bestIdx = i;
            }
          });
          if (bestIdx === -1) {
            pushBanner(isAr ? 'استدعِ وحشاً أولاً!' : 'Summon a monster first!', 'info');
            return prev;
          }
          nextPlayerField[bestIdx]!.atkBonus += 600;
          msg = isAr
            ? `سيف القوة! +600 هجوم لـ ${nextPlayerField[bestIdx]!.card.nameAr}`
            : `Power Blade! +600 ATK!`;
          pushBanner('+600 ATK', 'heal');
        } else if (card.spellEffect === 'buff_def') {
          const hasAny = nextPlayerField.some(Boolean);
          if (!hasAny) {
            pushBanner(isAr ? 'استدعِ وحشاً أولاً!' : 'Summon a monster first!', 'info');
            return prev;
          }
          nextPlayerField.forEach((m) => {
            if (m) m.defBonus += 700;
          });
          msg = isAr ? 'درع الحماية! +700 دفاع لجميع وحوشك' : 'Iron Shield! +700 DEF to all!';
          pushBanner('+700 DEF', 'heal');
        } else if (card.spellEffect === 'heal_lp') {
          nextPlayerLp = Math.min(prev.playerMaxLp + 2000, prev.playerLp + 1000);
          msg = isAr ? 'جرعة الشفاء! +1000 نقطة حياة' : 'Life Potion! +1000 LP!';
          pushBanner('+1000 LP', 'heal');
        } else if (card.spellEffect === 'destroy_weakest') {
          let weakIdx = -1;
          let weakAtk = Infinity;
          nextEnemyField.forEach((m, i) => {
            if (m && m.card.atk + m.atkBonus < weakAtk) {
              weakAtk = m.card.atk + m.atkBonus;
              weakIdx = i;
            }
          });
          if (weakIdx === -1) {
            pushBanner(isAr ? 'لا يوجد وحوش للخصم!' : 'No enemy monsters!', 'info');
            return prev;
          }
          const gone = nextEnemyField[weakIdx]!;
          nextEnemyField[weakIdx] = null;
          nextEnemyGrave.push(gone.card);
          msg = isAr
            ? `صاعقة التدمير دمّرت ${gone.card.nameAr}!`
            : `Lightning destroyed ${gone.card.nameEn}!`;
          pushBanner(isAr ? 'تدمير!' : 'DESTROYED!', 'dmg');
        } else if (card.spellEffect === 'draw_two') {
          const drawn = nextPlayerDeck.splice(0, 2).map((c) => ({ uid: makeUid('ph'), card: c }));
          nextHand.push(...drawn);
          msg = isAr ? `سحبت ${drawn.length} بطاقات إضافية!` : `Drew ${drawn.length} cards!`;
          pushBanner(isAr ? '+2 بطاقات' : '+2 CARDS', 'info');
        }

        if (soundRef.current) cwSound.spell();
        setSelectedHandUid(null);
        return {
          ...prev,
          playerLp: nextPlayerLp,
          playerHand: nextHand,
          playerDeck: nextPlayerDeck,
          playerField: nextPlayerField,
          enemyField: nextEnemyField,
          enemyGrave: nextEnemyGrave,
          playerGrave: [...prev.playerGrave, card],
          log: msg,
        };
      });
    },
    [isAr, pushBanner]
  );

  // ── Summon helper (with optional tributes sent to Graveyard) ──
  const performPlayerSummon = useCallback(
    (handUid: string, card: CardDef, tributeSlots: number[]) => {
      setDuel((prev) => {
        if (!prev || prev.turn !== 'player' || prev.winner || prev.summonedThisTurn) return prev;
        const nextField = [...prev.playerField];
        const nextGrave = [...prev.playerGrave];

        // Move sacrificed monsters to Graveyard!
        for (const s of tributeSlots) {
          const m = nextField[s];
          if (m) {
            nextGrave.push(m.card);
            nextField[s] = null;
          }
        }

        const openSlot = nextField.findIndex((s) => s === null);
        if (openSlot === -1) {
          pushBanner(isAr ? 'اللوح ممتلئ! ضحِّ بوحش أولاً' : 'Field full!', 'info');
          return prev;
        }

        nextField[openSlot] = {
          uid: makeUid('pm'),
          card,
          position: 'atk',
          atkBonus: 0,
          defBonus: 0,
          canAttack: prev.turnNumber > 1, // First turn cannot attack (classic Yu-Gi-Oh! feel)
          switchedPosThisTurn: false,
        };

        if (soundRef.current) cwSound.summon(card.tributes > 0);
        if (tributeSlots.length > 0) {
          pushBanner(isAr ? 'تضحية للمقبرة!' : 'TRIBUTE SUMMON!', 'tribute');
        }
        setSelectedHandUid(null);
        setTributePickedSlots([]);

        return {
          ...prev,
          playerHand: prev.playerHand.filter((h) => h.uid !== handUid),
          playerField: nextField,
          playerGrave: nextGrave,
          summonedThisTurn: true,
          log:
            tributeSlots.length > 0
              ? isAr
                ? `تمّت التضحية بـ ${tributeSlots.length} وحش واستدعاء ${card.nameAr}!`
                : `Sacrificed ${tributeSlots.length} to summon ${card.nameEn}!`
              : isAr
                ? `استدعيت ${card.nameAr} (${card.atk} هجوم)`
                : `Summoned ${card.nameEn} (${card.atk} ATK)`,
        };
      });
    },
    [isAr, pushBanner]
  );

  // ── Handle clicking a card in player hand ──
  const handleHandCardClick = useCallback(
    (handUid: string, card: CardDef) => {
      if (!duel || duel.turn !== 'player' || duel.winner || enemyBusy) return;
      setSelectedAttackerSlot(null);

      if (card.kind === 'spell') {
        activatePlayerSpell(handUid, card);
        return;
      }

      if (duel.summonedThisTurn) {
        pushBanner(isAr ? 'يمكنك استدعاء وحش واحد فقط في الدور' : '1 summon per turn!', 'info');
        return;
      }

      const aliveCount = duel.playerField.filter(Boolean).length;
      if (card.tributes === 0) {
        if (aliveCount >= 3) {
          pushBanner(isAr ? 'الملعب ممتلئ (3 وحوش)' : 'Board is full (3 slots)', 'info');
          return;
        }
        performPlayerSummon(handUid, card, []);
        return;
      }

      // Needs Tribute sacrifice!
      if (aliveCount < card.tributes) {
        pushBanner(
          isAr
            ? `تحتاج ${card.tributes} وحش في الملعب للتضحية!`
            : `Need ${card.tributes} monster(s) to tribute!`,
          'tribute'
        );
        return;
      }

      if (selectedHandUid === handUid) {
        setSelectedHandUid(null);
        setTributePickedSlots([]);
      } else {
        setSelectedHandUid(handUid);
        setTributePickedSlots([]);
        pushBanner(
          isAr
            ? `اختر ${card.tributes} وحش للتضحية وإرساله للمقبرة!`
            : `Pick ${card.tributes} monster(s) to sacrifice!`,
          'tribute'
        );
      }
    },
    [activatePlayerSpell, duel, enemyBusy, isAr, performPlayerSummon, pushBanner, selectedHandUid]
  );

  // ── Handle clicking a player monster on the board ──
  const handlePlayerFieldClick = useCallback(
    (slotIdx: number) => {
      if (!duel || duel.turn !== 'player' || duel.winner || enemyBusy) return;
      const mon = duel.playerField[slotIdx];
      if (!mon) return;

      // In Tribute selection mode?
      if (selectedHandUid) {
        const handItem = duel.playerHand.find((h) => h.uid === selectedHandUid);
        if (handItem && handItem.card.tributes > 0) {
          const exists = tributePickedSlots.includes(slotIdx);
          const next = exists
            ? tributePickedSlots.filter((s) => s !== slotIdx)
            : [...tributePickedSlots, slotIdx];
          if (next.length >= handItem.card.tributes) {
            performPlayerSummon(handItem.uid, handItem.card, next.slice(0, handItem.card.tributes));
          } else {
            setTributePickedSlots(next);
          }
          return;
        }
      }

      // Otherwise select attacker
      if (mon.position === 'atk' && mon.canAttack) {
        setSelectedAttackerSlot((prev) => (prev === slotIdx ? null : slotIdx));
      } else {
        pushBanner(
          mon.position === 'def'
            ? isAr
              ? 'الوحش في وضع الدفاع!'
              : 'Monster is in DEF!'
            : isAr
              ? 'هذا الوحش هاجم بالفعل أو استُدعي بالدور الأول'
              : 'Cannot attack right now',
          'info'
        );
      }
    },
    [duel, enemyBusy, isAr, performPlayerSummon, pushBanner, selectedHandUid, tributePickedSlots]
  );

  const togglePlayerPosition = useCallback(
    (slotIdx: number) => {
      setDuel((prev) => {
        if (!prev || prev.turn !== 'player' || prev.winner) return prev;
        const m = prev.playerField[slotIdx];
        if (!m || m.switchedPosThisTurn) return prev;
        const nextField = [...prev.playerField];
        nextField[slotIdx] = {
          ...m,
          position: m.position === 'atk' ? 'def' : 'atk',
          switchedPosThisTurn: true,
        };
        if (selectedAttackerSlot === slotIdx) setSelectedAttackerSlot(null);
        return { ...prev, playerField: nextField };
      });
    },
    [selectedAttackerSlot]
  );

  // ── Player attack enemy monster (strong destroys weak!) ──
  const handleAttackEnemy = useCallback(
    (enemySlotIdx: number) => {
      if (selectedAttackerSlot === null) return;
      setDuel((prev) => {
        if (!prev || prev.turn !== 'player' || prev.winner) return prev;
        const atkMon = prev.playerField[selectedAttackerSlot];
        const defMon = prev.enemyField[enemySlotIdx];
        if (!atkMon || !defMon || !atkMon.canAttack || atkMon.position !== 'atk') return prev;

        const nextPField = [...prev.playerField];
        const nextEField = [...prev.enemyField];
        const nextPGrave = [...prev.playerGrave];
        const nextEGrave = [...prev.enemyGrave];
        let nextPLp = prev.playerLp;
        let nextELp = prev.enemyLp;
        let msg = '';

        const aAtk = atkMon.card.atk + atkMon.atkBonus;
        const eStat =
          defMon.position === 'atk'
            ? defMon.card.atk + defMon.atkBonus
            : defMon.card.def + defMon.defBonus;

        if (soundRef.current) cwSound.attack();
        nextPField[selectedAttackerSlot] = { ...atkMon, canAttack: false };

        if (defMon.position === 'atk') {
          if (aAtk > eStat) {
            const diff = aAtk - eStat;
            nextELp -= diff;
            nextEField[enemySlotIdx] = null;
            nextEGrave.push(defMon.card);
            if (soundRef.current) cwSound.destroy();
            pushBanner(`-${diff} LP`, 'dmg');
            msg = isAr
              ? `${atkMon.card.nameAr} دمّر ${defMon.card.nameAr}! (-${diff} LP)`
              : `${atkMon.card.nameEn} destroyed ${defMon.card.nameEn}! (-${diff})`;
          } else if (aAtk < eStat) {
            const diff = eStat - aAtk;
            nextPLp -= diff;
            nextPField[selectedAttackerSlot] = null;
            nextPGrave.push(atkMon.card);
            if (soundRef.current) cwSound.destroy();
            pushBanner(`-${diff} LP`, 'dmg');
            msg = isAr
              ? `${defMon.card.nameAr} أقوى! تدمّر وحشك (-${diff} LP)`
              : `Blocked! Your monster destroyed (-${diff})`;
          } else {
            nextPField[selectedAttackerSlot] = null;
            nextEField[enemySlotIdx] = null;
            nextPGrave.push(atkMon.card);
            nextEGrave.push(defMon.card);
            if (soundRef.current) cwSound.destroy();
            pushBanner(isAr ? 'تعادل وتدمير مزدوج!' : 'DOUBLE KO!', 'info');
            msg = isAr ? 'تساوت القوة فتدمّر الوحشان!' : 'Tie! Both monsters destroyed!';
          }
        } else {
          if (aAtk > eStat) {
            nextEField[enemySlotIdx] = null;
            nextEGrave.push(defMon.card);
            if (soundRef.current) cwSound.destroy();
            pushBanner(isAr ? 'كسر الدفاع!' : 'SHIELD BROKEN!', 'info');
            msg = isAr
              ? `${atkMon.card.nameAr} دمّر دفاع ${defMon.card.nameAr}!`
              : `${atkMon.card.nameEn} shattered ${defMon.card.nameEn}'s defense!`;
          } else if (aAtk < eStat) {
            const diff = eStat - aAtk;
            nextPLp -= diff;
            pushBanner(`-${diff} LP`, 'dmg');
            msg = isAr
              ? `الدفاع أقوى! تلقيت ${diff} ضرر ارتداد`
              : `Defense held! You took ${diff} recoil`;
          } else {
            msg = isAr ? 'الدفاع صمد دون تدمير!' : 'Defense held steady!';
          }
        }

        setSelectedAttackerSlot(null);
        return applyDuelOutcome({
          ...prev,
          playerLp: nextPLp,
          enemyLp: nextELp,
          playerField: nextPField,
          enemyField: nextEField,
          playerGrave: nextPGrave,
          enemyGrave: nextEGrave,
          log: msg,
        });
      });
    },
    [applyDuelOutcome, isAr, pushBanner, selectedAttackerSlot]
  );

  // ── Direct Attack when opponent has 0 monsters ──
  const handleDirectAttack = useCallback(() => {
    if (selectedAttackerSlot === null) return;
    setDuel((prev) => {
      if (!prev || prev.turn !== 'player' || prev.winner) return prev;
      if (prev.enemyField.some(Boolean)) return prev;
      const atkMon = prev.playerField[selectedAttackerSlot];
      if (!atkMon || !atkMon.canAttack || atkMon.position !== 'atk') return prev;
      const dmg = atkMon.card.atk + atkMon.atkBonus;
      const nextPField = [...prev.playerField];
      nextPField[selectedAttackerSlot] = { ...atkMon, canAttack: false };
      if (soundRef.current) cwSound.attack();
      pushBanner(`-${dmg} LP!`, 'dmg');
      setSelectedAttackerSlot(null);
      return applyDuelOutcome({
        ...prev,
        enemyLp: prev.enemyLp - dmg,
        playerField: nextPField,
        log: isAr
          ? `هجوم مباشر من ${atkMon.card.nameAr}! -${dmg} نقطة حياة`
          : `Direct hit from ${atkMon.card.nameEn}! -${dmg} LP`,
      });
    });
  }, [applyDuelOutcome, isAr, pushBanner, selectedAttackerSlot]);

  // ── Enemy AI Turn ──
  const runEnemyTurn = useCallback(() => {
    setSelectedHandUid(null);
    setTributePickedSlots([]);
    setSelectedAttackerSlot(null);
    setEnemyBusy(true);

    // Step 1: Switch to enemy turn & draw
    setDuel((prev) => {
      if (!prev || prev.winner) return prev;
      const nextDeck = [...prev.enemyDeck];
      const nextHand = [...prev.enemyHand];
      if (nextDeck.length > 0 && nextHand.length < 7) {
        const drawn = nextDeck.shift()!;
        nextHand.push({ uid: makeUid('eh'), card: drawn });
      }
      return {
        ...prev,
        turn: 'enemy',
        enemyDeck: nextDeck,
        enemyHand: nextHand,
        enemyField: prev.enemyField.map((m) =>
          m ? { ...m, canAttack: true, switchedPosThisTurn: false } : null
        ),
        log: isAr ? `دور ${prev.opponent.nameAr}...` : `${prev.opponent.nameEn}'s turn...`,
      };
    });

    // Step 2: Enemy casts spells & summons (including smart Tribute summons!)
    window.setTimeout(() => {
      setDuel((prev) => {
        if (!prev || prev.winner) return prev;
        let nextHand = [...prev.enemyHand];
        const nextEField = prev.enemyField.map((m) => (m ? { ...m } : null));
        const nextPField = prev.playerField.map((m) => (m ? { ...m } : null));
        const nextEGrave = [...prev.enemyGrave];
        const nextPGrave = [...prev.playerGrave];
        let nextELp = prev.enemyLp;
        const nextEDeck = [...prev.enemyDeck];
        let msg = isAr ? `${prev.opponent.nameAr} يستعد للهجوم...` : `${prev.opponent.nameEn} prepares...`;

        // Try one spell if useful
        const spellIdx = nextHand.findIndex((h) => h.card.kind === 'spell');
        if (spellIdx !== -1) {
          const sp = nextHand[spellIdx].card;
          let used = false;
          if (sp.spellEffect === 'destroy_weakest' && nextPField.some(Boolean)) {
            let wi = -1;
            let wa = Infinity;
            nextPField.forEach((m, i) => {
              if (m && m.card.atk + m.atkBonus < wa) {
                wa = m.card.atk + m.atkBonus;
                wi = i;
              }
            });
            if (wi !== -1) {
              nextPGrave.push(nextPField[wi]!.card);
              nextPField[wi] = null;
              used = true;
              msg = isAr ? `الخصم فعّل ${sp.nameAr}!` : `Enemy cast ${sp.nameEn}!`;
            }
          } else if (sp.spellEffect === 'buff_atk' && nextEField.some(Boolean)) {
            const bi = nextEField.findIndex(Boolean);
            if (bi !== -1) {
              nextEField[bi]!.atkBonus += 600;
              used = true;
              msg = isAr ? `الخصم قوّى وحشه بـ ${sp.nameAr}!` : `Enemy used ${sp.nameEn}!`;
            }
          } else if (sp.spellEffect === 'heal_lp' && nextELp < prev.enemyMaxLp - 500) {
            nextELp += 1000;
            used = true;
            msg = isAr ? `الخصم استعاد +1000 نقطة حياة!` : `Enemy healed +1000 LP!`;
          } else if (sp.spellEffect === 'draw_two' && nextEDeck.length >= 1) {
            const drawn = nextEDeck.splice(0, 2).map((c) => ({ uid: makeUid('eh'), card: c }));
            nextHand.push(...drawn);
            used = true;
          }
          if (used) {
            nextEGrave.push(sp);
            nextHand = nextHand.filter((_, i) => i !== spellIdx);
            if (soundRef.current) cwSound.spell();
          }
        }

        // Smart summon: prefer tribute boss if field has weaker monsters to sacrifice
        const aliveSlots = nextEField
          .map((m, idx) => (m ? { idx, atk: m.card.atk + m.atkBonus } : null))
          .filter((x): x is { idx: number; atk: number } => Boolean(x))
          .sort((a, b) => a.atk - b.atk);

        const tribCandidates = nextHand
          .filter((h) => h.card.kind === 'monster' && h.card.tributes > 0 && h.card.tributes <= aliveSlots.length)
          .sort((a, b) => b.card.atk - a.card.atk);

        const normalCandidates = nextHand
          .filter((h) => h.card.kind === 'monster' && h.card.tributes === 0)
          .sort((a, b) => b.card.atk - a.card.atk);

        let summoned = false;
        if (tribCandidates.length > 0) {
          const boss = tribCandidates[0];
          const sac = aliveSlots.slice(0, boss.card.tributes);
          const highestSac = sac[sac.length - 1]?.atk ?? 0;
          if (boss.card.atk > highestSac + 250) {
            for (const s of sac) {
              nextEGrave.push(nextEField[s.idx]!.card);
              nextEField[s.idx] = null;
            }
            const open = nextEField.findIndex((x) => x === null);
            nextEField[open] = {
              uid: makeUid('em'),
              card: boss.card,
              position: 'atk',
              atkBonus: 0,
              defBonus: 0,
              canAttack: true,
              switchedPosThisTurn: false,
            };
            nextHand = nextHand.filter((h) => h.uid !== boss.uid);
            msg = isAr
              ? `الخصم ضحّى واستدعى ${boss.card.nameAr}!`
              : `Enemy tribute-summoned ${boss.card.nameEn}!`;
            if (soundRef.current) cwSound.summon(true);
            summoned = true;
          }
        }
        if (!summoned && normalCandidates.length > 0) {
          const open = nextEField.findIndex((x) => x === null);
          if (open !== -1) {
            const pick = normalCandidates[0];
            const bestPAtk = Math.max(0, ...nextPField.map((m) => (m ? m.card.atk + m.atkBonus : 0)));
            const pos: 'atk' | 'def' =
              pick.card.def > pick.card.atk + 250 && bestPAtk > pick.card.atk ? 'def' : 'atk';
            nextEField[open] = {
              uid: makeUid('em'),
              card: pick.card,
              position: pos,
              atkBonus: 0,
              defBonus: 0,
              canAttack: pos === 'atk',
              switchedPosThisTurn: false,
            };
            nextHand = nextHand.filter((h) => h.uid !== pick.uid);
            msg = isAr
              ? `الخصم استدعى ${pick.card.nameAr}`
              : `Enemy summoned ${pick.card.nameEn}`;
            if (soundRef.current) cwSound.summon(false);
          }
        }

        return {
          ...prev,
          enemyLp: nextELp,
          enemyHand: nextHand,
          enemyDeck: nextEDeck,
          enemyField: nextEField,
          playerField: nextPField,
          enemyGrave: nextEGrave,
          playerGrave: nextPGrave,
          log: msg,
        };
      });
    }, 650);

    // Step 3: Enemy attacks with each ATK monster
    window.setTimeout(() => {
      setDuel((prev) => {
        if (!prev || prev.winner) return prev;
        const nextEField = prev.enemyField.map((m) => (m ? { ...m } : null));
        const nextPField = prev.playerField.map((m) => (m ? { ...m } : null));
        const nextEGrave = [...prev.enemyGrave];
        const nextPGrave = [...prev.playerGrave];
        let nextPLp = prev.playerLp;
        let nextELp = prev.enemyLp;
        let lastMsg = prev.log;

        for (let i = 0; i < 3; i++) {
          const em = nextEField[i];
          if (!em || em.position !== 'atk' || !em.canAttack) continue;
          const eAtk = em.card.atk + em.atkBonus;

          const pAlive = nextPField
            .map((m, idx) => (m ? { idx, stat: m.position === 'atk' ? m.card.atk + m.atkBonus : m.card.def + m.defBonus, pos: m.position } : null))
            .filter((x): x is { idx: number; stat: number; pos: 'atk' | 'def' } => Boolean(x));

          if (pAlive.length === 0) {
            // Direct attack!
            nextPLp -= eAtk;
            em.canAttack = false;
            lastMsg = isAr
              ? `${em.card.nameAr} هاجمك مباشرة! -${eAtk} LP`
              : `${em.card.nameEn} hit you directly! -${eAtk}`;
            pushBanner(`-${eAtk} LP`, 'dmg');
            if (soundRef.current) cwSound.attack();
          } else {
            // Pick weakest beatable target
            const beatable = pAlive.filter((p) => eAtk > p.stat).sort((a, b) => b.stat - a.stat);
            if (beatable.length > 0) {
              const target = beatable[0];
              const pm = nextPField[target.idx]!;
              nextPField[target.idx] = null;
              nextPGrave.push(pm.card);
              em.canAttack = false;
              if (target.pos === 'atk') {
                const diff = eAtk - target.stat;
                nextPLp -= diff;
                lastMsg = isAr
                  ? `${em.card.nameAr} دمّر ${pm.card.nameAr}! (-${diff} LP)`
                  : `Enemy destroyed ${pm.card.nameEn}! (-${diff})`;
                pushBanner(`-${diff} LP`, 'dmg');
              } else {
                lastMsg = isAr
                  ? `${em.card.nameAr} دمّر دفاع ${pm.card.nameAr}!`
                  : `Enemy broke ${pm.card.nameEn}'s defense!`;
              }
              if (soundRef.current) cwSound.destroy();
            }
          }
          if (nextPLp <= 0) break;
        }

        // Start player's next turn
        const nextPDeck = [...prev.playerDeck];
        const nextPHand = [...prev.playerHand];
        if (nextPLp > 0 && nextPDeck.length > 0 && nextPHand.length < 7) {
          nextPHand.push({ uid: makeUid('ph'), card: nextPDeck.shift()! });
        }

        setEnemyBusy(false);
        return applyDuelOutcome({
          ...prev,
          turn: 'player',
          turnNumber: prev.turnNumber + 1,
          summonedThisTurn: false,
          playerLp: nextPLp,
          enemyLp: nextELp,
          playerDeck: nextPDeck,
          playerHand: nextPHand,
          playerField: nextPField.map((m) =>
            m ? { ...m, canAttack: true, switchedPosThisTurn: false } : null
          ),
          enemyField: nextEField,
          playerGrave: nextPGrave,
          enemyGrave: nextEGrave,
          log: nextPLp > 0 ? lastMsg : prev.log,
        });
      });
    }, 1350);
  }, [applyDuelOutcome, isAr, pushBanner]);

  // ── Pack Opening ──
  const handleOpenPack = useCallback(
    (pack: PackDef) => {
      if (save.keys < pack.keyCost) return;
      const pulled = rollPackCards(pack);
      const prevOwned = { ...save.ownedCounts };
      const cardsWithFlag = pulled.map((card) => {
        const isNew = (prevOwned[card.id] || 0) === 0;
        prevOwned[card.id] = (prevOwned[card.id] || 0) + 1;
        return { card, revealed: false, isNew };
      });
      setSave((prev) => ({
        ...prev,
        keys: prev.keys - pack.keyCost,
        ownedCounts: prevOwned,
      }));
      setOpeningPack({ pack, cards: cardsWithFlag });
      if (soundRef.current) cwSound.summon(true);
    },
    [save.keys, save.ownedCounts]
  );

  const revealPackCard = useCallback((idx: number) => {
    setOpeningPack((prev) => {
      if (!prev || prev.cards[idx]?.revealed) return prev;
      const c = prev.cards[idx].card;
      if (soundRef.current) cwSound.packReveal(c.rarity);
      return {
        ...prev,
        cards: prev.cards.map((item, i) => (i === idx ? { ...item, revealed: true } : item)),
      };
    });
  }, []);

  const revealAllPackCards = useCallback(() => {
    setOpeningPack((prev) => {
      if (!prev) return prev;
      const best = prev.cards.some((x) => x.card.rarity === 'mythic')
        ? 'mythic'
        : prev.cards.some((x) => x.card.rarity === 'legendary')
          ? 'legendary'
          : 'epic';
      if (soundRef.current) cwSound.packReveal(best);
      return { ...prev, cards: prev.cards.map((item) => ({ ...item, revealed: true })) };
    });
  }, []);

  // ── Deck Builder ──
  const toggleCardInDeck = useCallback((cardId: string, action: 'add' | 'remove') => {
    setSave((prev) => {
      const owned = prev.ownedCounts[cardId] || 0;
      const inDeck = prev.deckIds.filter((id) => id === cardId).length;
      if (action === 'add') {
        if (prev.deckIds.length >= 20 || inDeck >= Math.min(owned, 3)) return prev;
        return { ...prev, deckIds: [...prev.deckIds, cardId] };
      }
      if (prev.deckIds.length <= 12 || inDeck === 0) return prev;
      const idx = prev.deckIds.indexOf(cardId);
      const copy = [...prev.deckIds];
      copy.splice(idx, 1);
      return { ...prev, deckIds: copy };
    });
  }, []);

  const activeTributeCard =
    duel && selectedHandUid
      ? duel.playerHand.find((h) => h.uid === selectedHandUid)?.card ?? null
      : null;

  return (
    <div
      className="flex min-h-screen flex-col bg-slate-950 text-white"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/95 px-3 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBackHome}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
            >
              <BackIcon className="h-4 w-4" />
            </button>
            <div>
              <h1 className="flex items-center gap-1.5 text-base font-black text-amber-300 sm:text-lg">
                <Swords className="h-5 w-5" />
                <span>{isAr ? 'حرب البطاقات' : 'Card War'}</span>
              </h1>
              <p className="text-[11px] text-slate-400">
                {isAr
                  ? `المفاتيح: ${save.keys} · الانتصارات: ${save.wins} · الزعماء المهزومون: ${save.defeatedIds.length}/${STREET_OPPONENTS.length}`
                  : `Keys: ${save.keys} · Wins: ${save.wins} · Defeated: ${save.defeatedIds.length}/${STREET_OPPONENTS.length}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-1.5 rounded-xl bg-amber-400/20 px-3 py-1.5 text-xs font-black text-amber-300 ring-1 ring-amber-400/40">
              <KeyRound className="h-4 w-4" />
              <span className="font-mono">{save.keys}</span>
            </div>

            {tab !== 'duel' && (
              <>
                {(
                  [
                    { id: 'street' as ScreenTab, Icon: MapPin, ar: 'الشارع', en: 'Street' },
                    { id: 'packs' as ScreenTab, Icon: Gift, ar: 'البكجات', en: 'Packs' },
                    { id: 'deck' as ScreenTab, Icon: Layers, ar: 'تشكيلتي', en: 'Deck' },
                  ] as const
                ).map(({ id, Icon, ar, en }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      tab === id
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{isAr ? ar : en}</span>
                  </button>
                ))}
              </>
            )}

            <button
              type="button"
              onClick={onToggleSound}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-slate-200 hover:bg-white/20"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-rose-400" />}
            </button>
          </div>
        </div>
      </header>

      {/* ── 1) STREET OVERWORLD MAP ── */}
      {tab === 'street' && (
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-white sm:text-2xl">
                {isAr ? 'خريطة الشارع والمواجهات' : 'Street Duelist Map'}
              </h2>
              <p className="text-xs text-slate-400 sm:text-sm">
                {isAr
                  ? 'اضغط على أي شخص في الشارع لمواجهته وكسب مفاتيح فتح البكجات!'
                  : 'Click any duelist on the street to challenge them and win pack keys!'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab('packs')}
              className="flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2 text-xs font-black text-slate-950 shadow-lg hover:brightness-110 sm:text-sm"
            >
              <PackageOpen className="h-4 w-4" />
              <span>{isAr ? `افتح بكجات (${save.keys} مفتاح)` : `Open Packs (${save.keys} Keys)`}</span>
            </button>
          </div>

          {/* Illustrated Interactive Street Map */}
          <div className="relative h-[480px] w-full overflow-hidden rounded-3xl border-2 border-amber-400/30 bg-gradient-to-b from-indigo-950 via-slate-900 to-emerald-950 shadow-2xl sm:h-[540px]">
            {/* Stylized Street Roads SVG */}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full opacity-55">
              {/* District Zones */}
              <ellipse cx="26" cy="70" rx="22" ry="18" fill="#14532d" opacity="0.55" />
              <ellipse cx="62" cy="68" rx="24" ry="19" fill="#1e3a8a" opacity="0.5" />
              <ellipse cx="38" cy="36" rx="26" ry="16" fill="#312e81" opacity="0.55" />
              <ellipse cx="58" cy="18" rx="28" ry="14" fill="#881337" opacity="0.48" />
              {/* Connecting Avenue Path */}
              <path
                d="M16 72 L34 60 L52 74 L68 56 L50 34 L25 36 L50 34 L74 30 L50 14"
                fill="none"
                stroke="#475569"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M16 72 L34 60 L52 74 L68 56 L50 34 L25 36 L50 34 L74 30 L50 14"
                fill="none"
                stroke="#facc15"
                strokeWidth="0.65"
                strokeDasharray="2.5 2.5"
              />
            </svg>

            {/* District Labels */}
            <span className="pointer-events-none absolute bottom-3 start-4 rounded-lg bg-black/55 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
              {isAr ? 'الشارع القديم (سهل)' : 'Old Street (Easy)'}
            </span>
            <span className="pointer-events-none absolute bottom-3 end-4 rounded-lg bg-black/55 px-2.5 py-1 text-[11px] font-bold text-sky-300">
              {isAr ? 'سوق الألعاب (متوسط)' : 'Arcade Market (Medium)'}
            </span>
            <span className="pointer-events-none absolute start-4 top-28 rounded-lg bg-black/55 px-2.5 py-1 text-[11px] font-bold text-purple-300">
              {isAr ? 'جسر النهر (قوي)' : 'River Bridge (Hard)'}
            </span>
            <span className="pointer-events-none absolute end-4 top-4 rounded-lg bg-black/55 px-2.5 py-1 text-[11px] font-bold text-rose-300">
              {isAr ? 'ساحة الأبطال (الزعيم)' : 'Champion Plaza (Boss)'}
            </span>

            {/* Clickable Street NPCs */}
            {STREET_OPPONENTS.map((opp) => {
              const defeated = save.defeatedIds.includes(opp.id);
              return (
                <button
                  key={opp.id}
                  type="button"
                  onClick={() => setPreviewOpp(opp)}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-transform duration-150 hover:z-20 hover:scale-110"
                  style={{ left: `${opp.mapX}%`, top: `${opp.mapY}%` }}
                >
                  <div className="relative flex flex-col items-center">
                    <div
                      className="flex h-13 w-13 items-center justify-center rounded-full border-3 shadow-xl sm:h-15 sm:w-15"
                      style={{
                        backgroundColor: opp.avatarHex,
                        borderColor: defeated ? '#4ade80' : '#ffffff',
                      }}
                    >
                      <Swords className="h-6 w-6 text-slate-950" />
                    </div>
                    {defeated && (
                      <CheckCircle2 className="absolute -end-1 -top-1 h-5 w-5 rounded-full bg-slate-950 text-emerald-400" />
                    )}
                    <div className="mt-1 rounded-lg bg-slate-950/90 px-2 py-0.5 text-center shadow-lg ring-1 ring-white/20">
                      <p className="whitespace-nowrap text-[10px] font-black text-white sm:text-[11px]">
                        {isAr ? opp.nameAr : opp.nameEn}
                      </p>
                      <div className="flex items-center justify-center gap-0.5 text-[9px] text-amber-300">
                        <KeyRound className="h-2.5 w-2.5" />
                        <span className="font-mono">{opp.rewardKeys}</span>
                        <span className="mx-0.5 text-white/30">·</span>
                        {Array.from({ length: opp.difficulty }).map((_, i) => (
                          <Star key={i} className="h-2 w-2 fill-amber-300 text-amber-300" />
                        ))}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </main>
      )}

      {/* ── Opponent VS Intro Modal ── */}
      {previewOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-3xl border-2 border-amber-400/50 bg-slate-900 p-5 text-white shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-white shadow-lg"
                  style={{ backgroundColor: previewOpp.avatarHex }}
                >
                  <Swords className="h-7 w-7 text-slate-950" />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-amber-300">
                    {isAr ? previewOpp.districtAr : previewOpp.districtEn} · {isAr ? previewOpp.titleAr : previewOpp.titleEn}
                  </span>
                  <h3 className="text-lg font-black">
                    {isAr ? previewOpp.nameAr : previewOpp.nameEn}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpp(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/10 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 rounded-2xl bg-black/40 p-3 text-sm italic text-slate-200">
              “{isAr ? previewOpp.quoteAr : previewOpp.quoteEn}”
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2 text-center text-xs font-bold">
              <div className="rounded-xl bg-rose-500/15 py-2 text-rose-300">
                <p className="text-[10px] opacity-80">{isAr ? 'نقاط الحياة' : 'Enemy LP'}</p>
                <p className="font-mono text-base">{previewOpp.lp}</p>
              </div>
              <div className="rounded-xl bg-amber-400/15 py-2 text-amber-300">
                <p className="text-[10px] opacity-80">{isAr ? 'جائزة الفوز' : 'Reward'}</p>
                <p className="flex items-center justify-center gap-1 font-mono text-base">
                  <KeyRound className="h-4 w-4" />+{previewOpp.rewardKeys}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => launchDuel(previewOpp)}
              className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-sm font-black text-slate-950 shadow-lg hover:brightness-110"
            >
              <Flame className="h-4 w-4" />
              <span>{isAr ? 'بارزه الآن!' : 'Challenge Now!'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ── 2) PACK OPENING SCREEN ── */}
      {tab === 'packs' && (
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-black text-amber-300 sm:text-2xl">
                {isAr ? 'متجر البكجات والمفاتيح' : 'Key Packs Vault'}
              </h2>
              <p className="text-xs text-slate-400 sm:text-sm">
                {isAr
                  ? `لديك ${save.keys} مفتاح · جمعت ${ownedUniqueCount}/${ALL_CARDS.length} بطاقة مختلفة`
                  : `You have ${save.keys} keys · Collected ${ownedUniqueCount}/${ALL_CARDS.length} unique cards`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab('street')}
              className="cursor-pointer rounded-xl bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20"
            >
              {isAr ? 'العودة للشارع' : 'Back to Street'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {PACK_DEFS.map((p) => {
              const canAfford = save.keys >= p.keyCost;
              return (
                <div
                  key={p.id}
                  className={`flex flex-col justify-between rounded-3xl border-2 bg-gradient-to-b p-5 shadow-2xl ${p.accent}`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <PackageOpen className="h-10 w-10 text-white drop-shadow" />
                      <span className="flex items-center gap-1 rounded-full bg-black/45 px-3 py-1 font-mono text-sm font-black text-amber-300">
                        <KeyRound className="h-4 w-4" />
                        {p.keyCost}
                      </span>
                    </div>
                    <h3 className="mt-4 text-xl font-black text-white">
                      {isAr ? p.nameAr : p.nameEn}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-white/85">
                      {isAr ? p.descAr : p.descEn}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => handleOpenPack(p)}
                    className="mt-6 w-full cursor-pointer rounded-2xl bg-white py-2.5 text-sm font-black text-slate-950 shadow transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {canAfford
                      ? isAr
                        ? 'افتح البكج الآن!'
                        : 'Open Pack!'
                      : isAr
                        ? 'مفاتيح غير كافية'
                        : 'Need more keys'}
                  </button>
                </div>
              );
            })}
          </div>
        </main>
      )}

      {/* Pack Reveal Overlay */}
      {openingPack && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/95 p-4">
          <h3 className="text-xl font-black text-amber-300 sm:text-2xl">
            {isAr ? openingPack.pack.nameAr : openingPack.pack.nameEn}
          </h3>
          <p className="mt-1 text-xs text-slate-300">
            {isAr ? 'اضغط على كل بطاقة لكشفها!' : 'Click each card to reveal!'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            {openingPack.cards.map((item, idx) => (
              <div key={idx} className="relative">
                {item.revealed ? (
                  <div className="relative animate-fade-up">
                    <GameCardView card={item.card} lang={lang} />
                    {item.isNew && (
                      <span className="absolute -top-2 end-2 rounded-full bg-emerald-400 px-2 py-0.5 text-[10px] font-black text-slate-950 shadow">
                        {isAr ? 'جديدة!' : 'NEW'}
                      </span>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => revealPackCard(idx)}
                    className="flex h-48 w-34 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-amber-300 bg-gradient-to-b from-amber-600 to-indigo-950 shadow-xl transition hover:scale-105 sm:h-52 sm:w-36"
                  >
                    <Sparkles className="h-9 w-9 text-amber-200" />
                    <span className="text-xs font-black text-white">
                      {isAr ? 'اكشف!' : 'Reveal!'}
                    </span>
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="mt-7 flex items-center gap-3">
            {openingPack.cards.some((c) => !c.revealed) && (
              <button
                type="button"
                onClick={revealAllPackCards}
                className="cursor-pointer rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-300"
              >
                {isAr ? 'اكشف الكل' : 'Reveal All'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpeningPack(null)}
              className="cursor-pointer rounded-xl bg-white/15 px-5 py-2.5 text-sm font-bold text-white hover:bg-white/25"
            >
              {isAr ? 'تم' : 'Done'}
            </button>
          </div>
        </div>
      )}

      {/* ── 3) DECK BUILDER ── */}
      {tab === 'deck' && (
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-black text-white sm:text-2xl">
                {isAr ? `تشكيلتي (${save.deckIds.length}/20)` : `My Deck (${save.deckIds.length}/20)`}
              </h2>
              <p className="text-xs text-slate-400">
                {isAr ? 'اضغط لإضافة أو إزالة البطاقات من تشكيلتك (الحد الأدنى 12 بطاقة)' : 'Click to add/remove cards (min 12, max 20)'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const auto = buildAutoBestDeck(save.ownedCounts);
                  setSave((prev) => ({ ...prev, deckIds: auto }));
                  if (soundRef.current) cwSound.spell();
                }}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400"
              >
                <Sparkles className="h-4 w-4" />
                <span>{isAr ? 'أقوى تشكيلة تلقائياً' : 'Auto Best Deck'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 justify-items-center gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {ALL_CARDS.filter((c) => (save.ownedCounts[c.id] || 0) > 0)
              .sort((a, b) => b.atk - a.atk)
              .map((card) => {
                const owned = save.ownedCounts[card.id] || 0;
                const used = save.deckIds.filter((id) => id === card.id).length;
                return (
                  <div key={card.id} className="flex flex-col items-center gap-1.5">
                    <GameCardView card={card} lang={lang} />
                    <div className="flex w-full items-center justify-between rounded-xl bg-white/10 px-2 py-1 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => toggleCardInDeck(card.id, 'remove')}
                        className="h-6 w-6 cursor-pointer rounded bg-rose-500/30 font-black text-rose-200 hover:bg-rose-500/50"
                      >
                        -
                      </button>
                      <span className="font-mono text-amber-300">
                        {used}/{Math.min(owned, 3)}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleCardInDeck(card.id, 'add')}
                        className="h-6 w-6 cursor-pointer rounded bg-emerald-500/30 font-black text-emerald-200 hover:bg-emerald-500/50"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {isAr ? `مملوك: ${owned}` : `Owned: ${owned}`}
                    </span>
                  </div>
                );
              })}
          </div>
        </main>
      )}

      {/* ── 4) DUEL ARENA ── */}
      {tab === 'duel' && duel && (
        <main className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col justify-between gap-2 px-2 py-2 sm:px-4 sm:py-3">
          {/* Floating combat popups */}
          <div className="pointer-events-none fixed left-1/2 top-24 z-40 flex -translate-x-1/2 flex-col items-center gap-1.5">
            {banners.map((b) => (
              <div
                key={b.id}
                className={`rounded-full px-4 py-1 text-sm font-black shadow-xl ${
                  b.tone === 'dmg'
                    ? 'bg-rose-600 text-white'
                    : b.tone === 'heal'
                      ? 'bg-emerald-500 text-slate-950'
                      : b.tone === 'tribute'
                        ? 'bg-orange-500 text-slate-950'
                        : 'bg-sky-500 text-slate-950'
                }`}
              >
                {b.text}
              </div>
            ))}
          </div>

          {/* Enemy Status Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-500/30 bg-slate-900/90 px-3 py-2">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/50"
                style={{ backgroundColor: duel.opponent.avatarHex }}
              >
                <Swords className="h-5 w-5 text-slate-950" />
              </div>
              <div>
                <p className="text-xs font-black text-white">
                  {isAr ? duel.opponent.nameAr : duel.opponent.nameEn}
                </p>
                <div className="mt-0.5 flex items-center gap-2">
                  <div className="h-2.5 w-28 overflow-hidden rounded-full bg-black/60 sm:w-40">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-300"
                      style={{ width: `${Math.max(0, Math.min(100, (duel.enemyLp / duel.enemyMaxLp) * 100))}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs font-black text-rose-300">{duel.enemyLp} LP</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setGraveModal('enemy')}
                className="flex cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-slate-200 hover:bg-white/20"
              >
                <Skull className="h-3.5 w-3.5 text-rose-300" />
                <span>{duel.enemyGrave.length}</span>
              </button>
              <span className="rounded-lg bg-white/10 px-2 py-1 font-mono text-slate-200">
                {isAr ? `أوراق: ${duel.enemyHand.length}` : `Hand: ${duel.enemyHand.length}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setDuel(null);
                  setTab('street');
                }}
                className="cursor-pointer rounded-lg bg-rose-500/25 px-2.5 py-1 text-rose-200 hover:bg-rose-500/40"
              >
                {isAr ? 'انسحاب' : 'Exit'}
              </button>
            </div>
          </div>

          {/* Center 2x3 Battle Field */}
          <div className="flex flex-col items-center gap-2.5 rounded-3xl border border-amber-400/20 bg-gradient-to-b from-slate-900/95 via-indigo-950/75 to-slate-900/95 p-3 shadow-inner">
            {/* Enemy Monster Row */}
            <div className="flex items-center justify-center gap-2 sm:gap-4">
              {duel.enemyField.map((m, idx) => (
                <div
                  key={idx}
                  className="flex h-34 w-24 items-center justify-center rounded-xl border-2 border-dashed border-rose-500/35 bg-black/30 sm:h-38 sm:w-28"
                >
                  {m ? (
                    <GameCardView
                      card={m.card}
                      lang={lang}
                      compact
                      atkBonus={m.atkBonus}
                      defBonus={m.defBonus}
                      position={m.position}
                      onClick={selectedAttackerSlot !== null ? () => handleAttackEnemy(idx) : undefined}
                      selected={selectedAttackerSlot !== null}
                    />
                  ) : (
                    <span className="text-[10px] font-bold text-rose-300/40">
                      {isAr ? 'خانة الخصم' : 'Enemy'}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Center Log & Direct Attack Button */}
            <div className="flex w-full flex-wrap items-center justify-center gap-2 rounded-xl bg-black/45 px-3 py-1.5 text-center text-xs font-bold text-amber-200">
              <span>{duel.log}</span>
              {activeTributeCard && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedHandUid(null);
                    setTributePickedSlots([]);
                  }}
                  className="cursor-pointer rounded-lg bg-orange-500 px-2.5 py-0.5 text-[11px] font-black text-slate-950"
                >
                  {isAr
                    ? `اختر ${activeTributeCard.tributes - tributePickedSlots.length} تضحية (إلغاء)`
                    : `Pick ${activeTributeCard.tributes - tributePickedSlots.length} Tribute (Cancel)`}
                </button>
              )}
              {selectedAttackerSlot !== null && !duel.enemyField.some(Boolean) && (
                <button
                  type="button"
                  onClick={handleDirectAttack}
                  className="animate-pulse cursor-pointer rounded-lg bg-rose-500 px-3 py-1 text-xs font-black text-white shadow"
                >
                  {isAr ? '⚔ هجوم مباشر!' : '⚔ Direct Attack!'}
                </button>
              )}
            </div>

            {/* Player Monster Row */}
            <div className="flex items-center justify-center gap-2 sm:gap-4">
              {duel.playerField.map((m, idx) => (
                <div key={idx} className="flex flex-col items-center gap-1">
                  <div className="flex h-34 w-24 items-center justify-center rounded-xl border-2 border-dashed border-emerald-500/35 bg-black/30 sm:h-38 sm:w-28">
                    {m ? (
                      <GameCardView
                        card={m.card}
                        lang={lang}
                        compact
                        atkBonus={m.atkBonus}
                        defBonus={m.defBonus}
                        position={m.position}
                        readyToAttack={duel.turn === 'player' && m.position === 'atk' && m.canAttack && !activeTributeCard}
                        selected={selectedAttackerSlot === idx || tributePickedSlots.includes(idx)}
                        tributeHighlight={Boolean(activeTributeCard)}
                        onClick={() => handlePlayerFieldClick(idx)}
                      />
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-300/40">
                        {isAr ? 'خانتك' : 'Slot'}
                      </span>
                    )}
                  </div>
                  {m && duel.turn === 'player' && !activeTributeCard && (
                    <button
                      type="button"
                      disabled={m.switchedPosThisTurn}
                      onClick={() => togglePlayerPosition(idx)}
                      className="flex cursor-pointer items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[9px] font-bold text-slate-200 hover:bg-white/20 disabled:opacity-35"
                    >
                      {m.position === 'atk' ? <Shield className="h-2.5 w-2.5" /> : <Swords className="h-2.5 w-2.5" />}
                      <span>{m.position === 'atk' ? (isAr ? 'وضع دفاع' : 'To DEF') : (isAr ? 'وضع هجوم' : 'To ATK')}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Player Status + End Turn */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/30 bg-slate-900/90 px-3 py-2">
            <div className="flex items-center gap-2.5">
              <div className="h-2.5 w-28 overflow-hidden rounded-full bg-black/60 sm:w-44">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-lime-300 transition-all duration-300"
                  style={{ width: `${Math.max(0, Math.min(100, (duel.playerLp / duel.playerMaxLp) * 100))}%` }}
                />
              </div>
              <span className="font-mono text-xs font-black text-emerald-300">{duel.playerLp} LP</span>
              <span className="hidden text-[11px] text-slate-400 sm:inline">
                {isAr ? `الدور ${duel.turnNumber}` : `Turn ${duel.turnNumber}`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setGraveModal('player')}
                className="flex cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/20"
              >
                <Skull className="h-3.5 w-3.5 text-amber-300" />
                <span>{isAr ? `المقبرة (${duel.playerGrave.length})` : `Grave (${duel.playerGrave.length})`}</span>
              </button>
              <span className="rounded-lg bg-white/10 px-2 py-1.5 font-mono text-xs text-slate-200">
                {isAr ? `المجموعة: ${duel.playerDeck.length}` : `Deck: ${duel.playerDeck.length}`}
              </span>
              <button
                type="button"
                disabled={duel.turn !== 'player' || enemyBusy || Boolean(duel.winner)}
                onClick={runEnemyTurn}
                className="cursor-pointer rounded-xl bg-amber-400 px-4 py-1.5 text-xs font-black text-slate-950 shadow hover:bg-amber-300 disabled:opacity-40"
              >
                {enemyBusy ? (isAr ? 'دور الخصم...' : 'Enemy...') : isAr ? 'إنهاء الدور' : 'End Turn'}
              </button>
            </div>
          </div>

          {/* Player Hand */}
          <div className="flex items-end justify-center gap-2 overflow-x-auto pb-2 pt-1">
            {duel.playerHand.map((item) => (
              <div key={item.uid} className="shrink-0">
                <GameCardView
                  card={item.card}
                  lang={lang}
                  compact
                  selected={selectedHandUid === item.uid}
                  onClick={() => handleHandCardClick(item.uid, item.card)}
                  disabled={duel.turn !== 'player' || enemyBusy}
                />
              </div>
            ))}
          </div>

          {/* Graveyard Modal */}
          {graveModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
              <div className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/20 bg-slate-900 p-5 shadow-2xl">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-base font-black text-amber-300">
                    <Skull className="h-5 w-5" />
                    <span>
                      {graveModal === 'player'
                        ? isAr
                          ? 'مقبرتك (الوحوش المضحّى بها والمدمرة)'
                          : 'Your Graveyard'
                        : isAr
                          ? 'مقبرة الخصم'
                          : 'Enemy Graveyard'}
                    </span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setGraveModal(null)}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {(graveModal === 'player' ? duel.playerGrave : duel.enemyGrave).length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-400">
                    {isAr ? 'المقبرة فارغة حالياً' : 'Graveyard is empty'}
                  </p>
                ) : (
                  <div className="flex flex-wrap justify-center gap-2">
                    {(graveModal === 'player' ? duel.playerGrave : duel.enemyGrave).map((c, i) => (
                      <GameCardView key={i} card={c} lang={lang} compact />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Post-Duel Victory / Defeat Overlay */}
          {duel.winner && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
              <div className="w-full max-w-sm rounded-3xl border-2 border-amber-400 bg-slate-900 p-6 text-center shadow-2xl">
                <Trophy
                  className={`mx-auto h-14 w-14 ${
                    duel.winner === 'player' ? 'text-amber-300' : 'text-rose-400'
                  }`}
                />
                <h2 className="mt-3 text-2xl font-black text-white">
                  {duel.winner === 'player'
                    ? isAr
                      ? 'فوز أسطوري!'
                      : 'Victory!'
                    : isAr
                      ? 'خسارة… حاول مجدداً'
                      : 'Defeat!'}
                </h2>
                {duel.keysEarned > 0 && (
                  <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-400/20 px-4 py-1.5 text-sm font-black text-amber-300 ring-1 ring-amber-400/50">
                    <KeyRound className="h-4 w-4" />
                    <span>
                      {isAr ? `ربحت +${duel.keysEarned} مفتاح!` : `Earned +${duel.keysEarned} Key(s)!`}
                    </span>
                  </div>
                )}

                <div className="mt-6 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDuel(null);
                      setTab('packs');
                    }}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-sm font-black text-slate-950 hover:brightness-110"
                  >
                    <PackageOpen className="h-4 w-4" />
                    <span>{isAr ? 'افتح بكج بالمفاتيح!' : 'Open Packs!'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => launchDuel(duel.opponent)}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white/12 py-2.5 text-sm font-bold text-white hover:bg-white/20"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>{isAr ? 'إعادة المواجهة' : 'Rematch'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDuel(null);
                      setTab('street');
                    }}
                    className="cursor-pointer rounded-2xl py-2 text-xs font-bold text-slate-300 hover:text-white"
                  >
                    {isAr ? 'العودة للشارع' : 'Back to Street'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      )}
    </div>
  );
}
