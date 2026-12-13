export type LanguageMode = 'fa' | 'en';

export interface MetroStation {
	name: string;
	nameFa: string;
	nameEn: string;
	x: number;
	y: number;
}

export interface MetroLine {
	id: number;
	name: string;
	nameFa: string;
	nameEn: string;
	color: string;
	stations: MetroStation[];
}

export interface TypingRecord {
	date: string;
	lineName: string;
	lang: string;
	wpm: number;
	rawWpm?: number;
	accuracy: number;
	time: number;
}
