import heroArcanaAltar from '../assets/images/hero_arcana_altar_1796487674515.jpg';
import tarotCardBack from '../assets/images/tarot_card_back_1796487674772.jpg';
import solarWheelEmblem from '../assets/images/solar_wheel_emblem_1796487674488.jpg';
import shopTarotDeck from '../assets/images/shop_tarot_deck_1796487675022.jpg';
import shopAltarCloth from '../assets/images/shop_altar_cloth_1796487674778.jpg';

import rwsFool from '../assets/images/rws_fool_1796490138646.jpg';
import rwsMagician from '../assets/images/rws_magician_1796490139826.jpg';
import rwsHighPriestess from '../assets/images/rws_high_priestess_1796490656816.jpg';
import rwsEmpress from '../assets/images/rws_empress_1796490657361.jpg';
import rwsEmperor from '../assets/images/rws_emperor_1796490995233.jpg';
import rwsHierophant from '../assets/images/rws_hierophant_1796490995473.jpg';
import rwsLovers from '../assets/images/rws_lovers_1796490997055.jpg';
import rwsChariot from '../assets/images/rws_chariot_1796490995379.jpg';
import rwsStrength from '../assets/images/rws_strength_1796490996022.jpg';
import rwsHermit from '../assets/images/rws_hermit_1796490997723.jpg';
import rwsWheel from '../assets/images/rws_wheel_1796490141270.jpg';
import rwsJustice from '../assets/images/rws_justice_1796491392584.jpg';
import rwsHangedMan from '../assets/images/rws_hanged_man_1796491392726.jpg';
import rwsDeath from '../assets/images/rws_death_1796490139772.jpg';
import rwsTemperance from '../assets/images/rws_temperance_1796491392553.jpg';
import rwsDevil from '../assets/images/rws_devil_1796491394987.jpg';
import rwsTower from '../assets/images/rws_tower_1796490657823.jpg';
import rwsStar from '../assets/images/rws_star_1796490659210.jpg';
import rwsMoon from '../assets/images/rws_moon_1796490660769.jpg';
import rwsSun from '../assets/images/rws_sun_1796490141065.jpg';
import rwsJudgement from '../assets/images/rws_judgement_1796490659663.jpg';
import rwsWorld from '../assets/images/rws_world_1796490140006.jpg';

export const MEDIA_ASSETS = {
  heroArcanaAltar,
  tarotCardBack,
  solarWheelEmblem,
  shopTarotDeck,
  shopAltarCloth,
};

export const CARD_ART_MAP: Record<string, string> = {
  'major-0': rwsFool,
  'major-1': rwsMagician,
  'major-2': rwsHighPriestess,
  'major-3': rwsEmpress,
  'major-4': rwsEmperor,
  'major-5': rwsHierophant,
  'major-6': rwsLovers,
  'major-7': rwsChariot,
  'major-8': rwsStrength,
  'major-9': rwsHermit,
  'major-10': rwsWheel,
  'major-11': rwsJustice,
  'major-12': rwsHangedMan,
  'major-13': rwsDeath,
  'major-14': rwsTemperance,
  'major-15': rwsDevil,
  'major-16': rwsTower,
  'major-17': rwsStar,
  'major-18': rwsMoon,
  'major-19': rwsSun,
  'major-20': rwsJudgement,
  'major-21': rwsWorld,
};

/** Per-card crop scale so outer card margins never show inside the frame */
export const CARD_ART_SCALE: Record<string, string> = {
  'major-3': 'scale-[1.26]',
  'major-5': 'scale-[1.28]',
  'major-11': 'scale-[1.32]',
  'major-17': 'scale-[1.26]',
};
