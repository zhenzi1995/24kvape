import type { UiLanguage } from '@/i18n/types';
import de from './de.json';
import fr from './fr.json';
import es from './es.json';
import pt from './pt.json';
import it from './it.json';
import pl from './pl.json';
import cs from './cs.json';
import hu from './hu.json';
import ro from './ro.json';
import bg from './bg.json';
import sl from './sl.json';
import sk from './sk.json';
import hr from './hr.json';

/**
 * 欧语等 locale 文案；语言是否出现在切换器由 markets.enabled + catalog 决定。
 * 目录里预留的语言包先挂好，开市场时不用再改此文件。
 */
export const EU_LOCALE_MESSAGES: Partial<Record<UiLanguage, Record<string, string>>> = {
  de,
  fr,
  es,
  pt,
  it,
  pl,
  cs,
  hu,
  ro,
  bg,
  sl,
  sk,
  hr,
};
