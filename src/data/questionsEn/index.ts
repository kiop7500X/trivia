import type { TriviaQuestion } from '../../types';
import { GEOMETRY_DASH_EN } from './geometrydash.en';
import { MINECRAFT_EN } from './minecraft.en';
import { SUPER_BEAR_EN } from './superbear.en';
import { FORTNITE_EN } from './fortnite.en';
import { ROCKET_LEAGUE_EN } from './rocketleague.en';
import { TERRARIA_EN } from './terraria.en';
import { STARDEW_VALLEY_EN } from './stardewvalley.en';
import { GRANNY_EN } from './granny.en';
import { ROBLOX_EN } from './roblox.en';
import { CLASH_OF_CLANS_EN } from './clashofclans.en';
import { AMONG_US_EN } from './amongus.en';
import { SHADOW_FIGHT_2_EN } from './shadowfight2.en';
import { FNAF_EN } from './fnaf.en';
import { PIXEL_GUN_3D_EN } from './pixelgun3d.en';
import { FC_EN } from './fc.en';
import { GTA_EN } from './gta.en';
import { PES_EN } from './pes.en';
import { UNCHARTED_EN } from './uncharted.en';
import { RESIDENT_EVIL_EN } from './residentevil.en';
import { YUGIOH_DUEL_LINKS_EN } from './yugiohduellinks.en';

export const QUESTIONS_EN_MAP: Record<string, TriviaQuestion[]> = {
  'geometry-dash': GEOMETRY_DASH_EN,
  minecraft: MINECRAFT_EN,
  'super-bear': SUPER_BEAR_EN,
  fortnite: FORTNITE_EN,
  'rocket-league': ROCKET_LEAGUE_EN,
  terraria: TERRARIA_EN,
  'stardew-valley': STARDEW_VALLEY_EN,
  granny: GRANNY_EN,
  roblox: ROBLOX_EN,
  'clash-of-clans': CLASH_OF_CLANS_EN,
  'among-us': AMONG_US_EN,
  'shadow-fight-2': SHADOW_FIGHT_2_EN,
  fnaf: FNAF_EN,
  'pixel-gun-3d': PIXEL_GUN_3D_EN,
  fc: FC_EN,
  gta: GTA_EN,
  pes: PES_EN,
  uncharted: UNCHARTED_EN,
  'resident-evil': RESIDENT_EVIL_EN,
  'yugioh-duel-links': YUGIOH_DUEL_LINKS_EN,
};
