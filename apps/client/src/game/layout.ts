import { FIELD, VIEW_ZOOM } from '@gokkubbe/shared';

/** Oyun yalnızca yatay (16:9) ekranda; harita ekranda yukarı akar. */
export const field = FIELD;

/** Ekranda görünen genişlik (dünya birimi): sürüklemede 1 pikselin kaç birim olduğu buna göre */
export const VISIBLE_WIDTH = 48 * VIEW_ZOOM;
