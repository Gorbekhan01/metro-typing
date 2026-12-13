import type { LanguageMode, MetroLine } from './types';

export declare const metroLines: MetroLine[];

export declare function getInterchangeLines(
	stationName: string,
	currentLineId: number,
	lang?: LanguageMode
): MetroLine[];
