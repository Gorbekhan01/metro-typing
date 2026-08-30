// src/lib/metroLib.js

export const metroLines = [
	{
		id: 1,
		name: 'خط ۱ (تجریش - کهریزک)',
		color: '#e31e24',
		stations: [
			{
				name: 'تجریش',
				x: 962,
				y: 379,
				nameFa: 'تجریش',
				nameEn: 'Tajrish'
			},
			{
				name: 'قیطریه',
				x: 964,
				y: 400,
				nameFa: 'قیطریه',
				nameEn: 'Gheytariyeh'
			},
			{
				name: 'شهید صدر',
				x: 965,
				y: 414,
				nameFa: 'شهید صدر',
				nameEn: 'Shahid Sadr'
			},
			{
				name: 'قلهک',
				x: 968,
				y: 437,
				nameFa: 'قلهک',
				nameEn: 'Qolhak'
			},
			{
				name: 'دکتر شریعتی',
				x: 975,
				y: 455,
				nameFa: 'دکتر شریعتی',
				nameEn: 'Doctor Shariati'
			},
			{
				name: 'میرداماد',
				x: 963,
				y: 460,
				nameFa: 'میرداماد',
				nameEn: 'Mirdamad'
			},
			{
				name: 'شهید حقانی',
				x: 954,
				y: 467,
				nameFa: 'شهید حقانی',
				nameEn: 'Shahid Haghani'
			},
			{
				name: 'شهید همت',
				x: 953,
				y: 482,
				nameFa: 'شهید همت',
				nameEn: 'Shahid Hemmat'
			},
			{
				name: 'مصلی امام خمینی',
				x: 955,
				y: 495,
				nameFa: 'مصلی امام خمینی',
				nameEn: 'Mosalla-ye Imam Khomeini'
			},
			{
				name: 'شهید بهشتی',
				x: 955,
				y: 512,
				nameFa: 'شهید بهشتی',
				nameEn: 'Shahid Beheshti'
			},
			{
				name: 'شهید مفتح',
				x: 956,
				y: 524,
				nameFa: 'شهید مفتح',
				nameEn: 'Shahid Mofattah'
			},
			{
				name: 'شهدای هفتم تیر',
				x: 954,
				y: 541,
				nameFa: 'شهدای هفتم تیر',
				nameEn: 'Shohada-ye Haftom-e Tir'
			},
			{
				name: 'آیت‌الله طالقانی',
				x: 953,
				y: 555,
				nameFa: 'آیت‌الله طالقانی',
				nameEn: 'Ayatollah Taleghani'
			},
			{
				name: 'دروازه دولت',
				x: 953,
				y: 565,
				nameFa: 'دروازه دولت',
				nameEn: 'Darvazeh Dolat'
			},
			{
				name: 'سعدی',
				x: 952,
				y: 581,
				nameFa: 'سعدی',
				nameEn: "Sa'adi"
			},
			{
				name: 'امام خمینی',
				x: 946,
				y: 595,
				nameFa: 'امام خمینی',
				nameEn: 'Imam Khomeini'
			},
			{
				name: 'پانزده خرداد',
				x: 943,
				y: 608,
				nameFa: 'پانزده خرداد',
				nameEn: 'Panzdah-e Khordad'
			},
			{
				name: 'خیام',
				x: 942,
				y: 617,
				nameFa: 'خیام',
				nameEn: 'Khayyam'
			},
			{
				name: 'میدان محمدیه',
				x: 941,
				y: 626,
				nameFa: 'میدان محمدیه',
				nameEn: 'Meydan-e Mohammadiyeh'
			},
			{
				name: 'شوش',
				x: 939,
				y: 646,
				nameFa: 'شوش',
				nameEn: 'Shoush'
			},
			{
				name: 'پایانه جنوبی',
				x: 942,
				y: 658,
				nameFa: 'پایانه جنوبی',
				nameEn: 'Payaneh Jonoub(Jonoub Terminal)'
			},
			{
				name: 'شهید بخارایی',
				x: 940,
				y: 676,
				nameFa: 'شهید بخارایی',
				nameEn: 'Shahid Bokharaei'
			},
			{
				name: 'علی‌آباد',
				x: 942,
				y: 696,
				nameFa: 'علی‌آباد',
				nameEn: 'Aliabad'
			},
			{
				name: 'جوانمرد قصاب',
				x: 946,
				y: 732,
				nameFa: 'جوانمرد قصاب',
				nameEn: 'Javanmard-e Ghassab'
			},
			{
				name: 'شهر ری',
				x: 949,
				y: 759,
				nameFa: 'شهر ری',
				nameEn: 'Shahr-e Rey'
			},
			{
				name: 'پالایشگاه',
				x: 921,
				y: 823,
				nameFa: 'پالایشگاه',
				nameEn: 'Palayeshgah'
			},
			{
				name: 'شاهد - باقرشهر',
				x: 901,
				y: 846,
				nameFa: 'شاهد - باقرشهر',
				nameEn: 'Shahed - BagherShahr'
			},
			{
				name: 'نمایشگاه شهر آفتاب',
				x: 861,
				y: 859,
				nameFa: 'نمایشگاه شهر آفتاب',
				nameEn: 'Namayeshgah-e Shahr-e Aftab'
			},
			{
				name: 'واوان',
				x: 801,
				y: 905,
				nameFa: 'واوان',
				nameEn: 'Vavan'
			},
			{
				name: 'فرودگاه امام خمینی',
				x: 625,
				y: 1100,
				nameFa: 'فرودگاه امام خمینی',
				nameEn: 'Emam Khomeini Airport'
			},
			{
				name: 'شهر پرند',
				x: 411,
				y: 995,
				nameFa: 'شهر پرند',
				nameEn: 'Shahr-e Parand'
			},
			{
				name: 'حرم مطهر امام خمینی',
				x: 890,
				y: 849,
				nameFa: 'حرم مطهر امام خمینی',
				nameEn: 'Holy Shrine of Imam Khomeini'
			},
			{
				name: 'کهریزک',
				x: 885,
				y: 892,
				nameFa: 'کهریزک',
				nameEn: 'Kahrizak'
			}
		],
		nameFa: 'خط ۱ (تجریش - کهریزک)',
		nameEn: 'Line 1 (Tajrish - Kahrizak)'
	},
	{
		id: 2,
		name: 'خط ۲ (فرهنگسرا - صادقیه)',
		color: '#005eb8',
		stations: [
			{
				name: 'فرهنگسرا',
				x: 1100,
				y: 514,
				nameFa: 'فرهنگسرا',
				nameEn: 'Farhangsara'
			},
			{
				name: 'تهرانپارس',
				x: 1081,
				y: 512,
				nameFa: 'تهرانپارس',
				nameEn: 'Tehranpars'
			},
			{
				name: 'شهید باقری',
				x: 1063,
				y: 509,
				nameFa: 'شهید باقری',
				nameEn: 'Shahid Bagheri'
			},
			{
				name: 'دانشگاه علم و صنعت',
				x: 1049,
				y: 506,
				nameFa: 'دانشگاه علم و صنعت',
				nameEn: "Daneshgah-e Elm-o San'at"
			},
			{
				name: 'سرسبز',
				x: 1037,
				y: 505,
				nameFa: 'سرسبز',
				nameEn: 'Sarsabz'
			},
			{
				name: 'جانبازان',
				x: 1024,
				y: 508,
				nameFa: 'جانبازان',
				nameEn: 'Janbazan'
			},
			{
				name: 'فدک',
				x: 1014,
				y: 520,
				nameFa: 'فدک',
				nameEn: 'Fadak'
			},
			{
				name: 'سبلان',
				x: 1000,
				y: 536,
				nameFa: 'سبلان',
				nameEn: 'Sabalan'
			},
			{
				name: 'شهید مدنی',
				x: 987,
				y: 552,
				nameFa: 'شهید مدنی',
				nameEn: 'Shahid Madani'
			},
			{
				name: 'امام حسین',
				x: 977,
				y: 565,
				nameFa: 'امام حسین',
				nameEn: 'Imam Hossein'
			},
			{
				name: 'دروازه شمیران',
				x: 968,
				y: 570,
				nameFa: 'دروازه شمیران',
				nameEn: 'Darvazeh Shemiran'
			},
			{
				name: 'بهارستان',
				x: 962,
				y: 583,
				nameFa: 'بهارستان',
				nameEn: 'Baharistan'
			},
			{
				name: 'ملت',
				x: 954,
				y: 589,
				nameFa: 'ملت',
				nameEn: 'Mellat'
			},
			{
				name: 'امام خمینی',
				x: 946,
				y: 595,
				nameFa: 'امام خمینی',
				nameEn: 'Imam Khomeini'
			},
			{
				name: 'حسن آباد',
				x: 934,
				y: 593,
				nameFa: 'حسن آباد',
				nameEn: 'Hasan Abad'
			},
			{
				name: 'دانشگاه امام علی',
				x: 921,
				y: 592,
				nameFa: 'دانشگاه امام علی',
				nameEn: 'Daneshgah-e Imam Ali'
			},
			{
				name: 'میدان حر',
				x: 908,
				y: 585,
				nameFa: 'میدان حر',
				nameEn: 'Meydan-e Horr'
			},
			{
				name: 'شهید نواب صفوی',
				x: 897,
				y: 579,
				nameFa: 'شهید نواب صفوی',
				nameEn: 'Shahid Navab-e Safavi'
			},
			{
				name: 'شادمان',
				x: 878,
				y: 567,
				nameFa: 'شادمان',
				nameEn: 'Shademan'
			},
			{
				name: 'دانشگاه شریف',
				x: 866,
				y: 558,
				nameFa: 'دانشگاه شریف',
				nameEn: 'Daneshgah-e Sharif'
			},
			{
				name: 'طرشت',
				x: 854,
				y: 539,
				nameFa: 'طرشت',
				nameEn: 'Tarasht'
			},
			{
				name: 'تهران (صادقیه)',
				x: 839,
				y: 537,
				nameFa: 'تهران (صادقیه)',
				nameEn: 'Tehran (Sadeghieh)'
			}
		],
		nameFa: 'خط ۲ (فرهنگسرا - صادقیه)',
		nameEn: 'Line 2 (Farhangsara - Sadeghieh)'
	},
	{
		id: 3,
		name: 'خط ۳ (قائم - آزادگان)',
		color: '#68c63f',
		stations: [
			{
				name: 'قائم',
				x: 1068,
				y: 390,
				nameFa: 'قائم',
				nameEn: "Qa'em"
			},
			{
				name: 'شهید محلاتی',
				x: 1053,
				y: 391,
				nameFa: 'شهید محلاتی',
				nameEn: 'Shahid Mahallati'
			},
			{
				name: 'اقدسیه',
				x: 1023,
				y: 387,
				nameFa: 'اقدسیه',
				nameEn: 'Aghdasiyeh'
			},
			{
				name: 'نوبنیاد',
				x: 1017,
				y: 404,
				nameFa: 'نوبنیاد',
				nameEn: 'Nobonyad'
			},
			{
				name: 'حسین‌آباد',
				x: 1017,
				y: 426,
				nameFa: 'حسین‌آباد',
				nameEn: 'Hosseinabad'
			},
			{
				name: 'میدان هروی',
				x: 1011,
				y: 438,
				nameFa: 'میدان هروی',
				nameEn: 'Meydan-e Heravi'
			},
			{
				name: 'شهید زین‌الدین',
				x: 1001,
				y: 459,
				nameFa: 'شهید زین‌الدین',
				nameEn: 'Shahid Zeinoddin'
			},
			{
				name: 'خواجه عبدالله انصاری',
				x: 999,
				y: 490,
				nameFa: 'خواجه عبدالله انصاری',
				nameEn: 'Khajeh Abdollah-e Ansari'
			},
			{
				name: 'شهید صیاد شیرازی',
				x: 993,
				y: 505,
				nameFa: 'شهید صیاد شیرازی',
				nameEn: 'Shahid Sayyad Shirazi'
			},
			{
				name: 'شهید قدوسی',
				x: 976,
				y: 512,
				nameFa: 'شهید قدوسی',
				nameEn: 'Shahid Ghodousi'
			},
			{
				name: 'سهروردی',
				x: 967,
				y: 512,
				nameFa: 'سهروردی',
				nameEn: 'Sohrevardi'
			},
			{
				name: 'شهید بهشتی',
				x: 955,
				y: 512,
				nameFa: 'شهید بهشتی',
				nameEn: 'Shahid Beheshti'
			},
			{
				name: 'میرزا شیرازی',
				x: 943,
				y: 518,
				nameFa: 'میرزا شیرازی',
				nameEn: 'Mirza-ye Shirazi'
			},
			{
				name: 'میدان جهاد',
				x: 932,
				y: 531,
				nameFa: 'میدان جهاد',
				nameEn: 'Meydan-e Jahad'
			},
			{
				name: 'میدان حضرت ولیعصر',
				x: 932,
				y: 547,
				nameFa: 'میدان حضرت ولیعصر',
				nameEn: 'Meydan-e Hazrat Vali Asr'
			},
			{
				name: 'تئاتر شهر',
				x: 928,
				y: 566,
				nameFa: 'تئاتر شهر',
				nameEn: 'Teatr-e Shahr'
			},
			{
				name: 'منیریه',
				x: 924,
				y: 603,
				nameFa: 'منیریه',
				nameEn: 'Moniriyeh'
			},
			{
				name: 'مهدیه',
				x: 921,
				y: 628,
				nameFa: 'مهدیه',
				nameEn: 'Mahdiyeh'
			},
			{
				name: 'راه آهن',
				x: 920,
				y: 643,
				nameFa: 'راه آهن',
				nameEn: 'Rahahan'
			},
			{
				name: 'جوادیه',
				x: 908,
				y: 643,
				nameFa: 'جوادیه',
				nameEn: 'Javadiyeh'
			},
			{
				name: 'زمزم',
				x: 890,
				y: 654,
				nameFa: 'زمزم',
				nameEn: 'Zamzam'
			},
			{
				name: 'شهرک شریعتی',
				x: 885,
				y: 669,
				nameFa: 'شهرک شریعتی',
				nameEn: 'Shahrak-e Shariaty'
			},
			{
				name: 'عبدل آباد',
				x: 874,
				y: 681,
				nameFa: 'عبدل آباد',
				nameEn: 'Abdol Abad'
			},
			{
				name: 'نعمت آباد',
				x: 858,
				y: 688,
				nameFa: 'نعمت آباد',
				nameEn: 'Nemat Abad'
			},
			{
				name: 'آزادگان',
				x: 844,
				y: 700,
				nameFa: 'آزادگان',
				nameEn: 'Azadegan'
			}
		],
		nameFa: 'خط ۳ (قائم - آزادگان)',
		nameEn: 'Line 3 (Ghaem - Azadegan)'
	},
	{
		id: 4,
		name: 'خط ۴ (شهید کلاهدوز - ارم سبز)',
		color: '#fbb03b',
		stations: [
			{
				name: 'شهید کلاهدوز',
				x: 1043,
				y: 572,
				nameFa: 'شهید کلاهدوز',
				nameEn: 'Shahid Kolahdooz'
			},
			{
				name: 'نیروهوایی',
				x: 1029,
				y: 581,
				nameFa: 'نیروهوایی',
				nameEn: 'Nirou Havaei'
			},
			{
				name: 'نبرد',
				x: 1016,
				y: 584,
				nameFa: 'نبرد',
				nameEn: 'Nabard'
			},
			{
				name: 'پیروزی',
				x: 1004,
				y: 585,
				nameFa: 'پیروزی',
				nameEn: 'Piroozi'
			},
			{
				name: 'ابن سینا',
				x: 990,
				y: 586,
				nameFa: 'ابن سینا',
				nameEn: 'Ebn-e Sina'
			},
			{
				name: 'میدان شهدا',
				x: 980,
				y: 586,
				nameFa: 'میدان شهدا',
				nameEn: 'Meydan-e Shohada'
			},
			{
				name: 'دروازه شمیران',
				x: 968,
				y: 570,
				nameFa: 'دروازه شمیران',
				nameEn: 'Darvazeh Shemiran'
			},
			{
				name: 'دروازه دولت',
				x: 953,
				y: 565,
				nameFa: 'دروازه دولت',
				nameEn: 'Darvazeh Dolat'
			},
			{
				name: 'فردوسی',
				x: 944,
				y: 566,
				nameFa: 'فردوسی',
				nameEn: 'Ferdowsi'
			},
			{
				name: 'تئاتر شهر',
				x: 928,
				y: 566,
				nameFa: 'تئاتر شهر',
				nameEn: 'Teatr-e Shahr'
			},
			{
				name: 'میدان انقلاب اسلامی',
				x: 910,
				y: 566,
				nameFa: 'میدان انقلاب اسلامی',
				nameEn: 'Meydan-e Enghelab-e Eslami'
			},
			{
				name: 'توحید',
				x: 896,
				y: 567,
				nameFa: 'توحید',
				nameEn: 'Towhid'
			},
			{
				name: 'شادمان',
				x: 878,
				y: 567,
				nameFa: 'شادمان',
				nameEn: 'Shademan'
			},
			{
				name: 'دکتر حبیب‌الله',
				x: 869,
				y: 567,
				nameFa: 'دکتر حبیب‌الله',
				nameEn: 'Doctor Habibollah'
			},
			{
				name: 'استاد معین',
				x: 855,
				y: 568,
				nameFa: 'استاد معین',
				nameEn: "Ostad Mo'in"
			},
			{
				name: 'میدان آزادی',
				x: 841,
				y: 566,
				nameFa: 'میدان آزادی',
				nameEn: 'Meydan-e Azadi'
			},
			{
				name: 'بیمه',
				x: 826,
				y: 569,
				nameFa: 'بیمه',
				nameEn: 'Bimeh'
			},
			{
				name: 'پایانه ۱ و ۲ فرودگاه مهرآباد',
				x: 830,
				y: 576,
				nameFa: 'پایانه ۱ و ۲ فرودگاه مهرآباد',
				nameEn: 'Mehrabad Airport Terminal 1&2'
			},
			{
				name: 'پایانه ۴ و ۶ فرودگاه مهرآباد',
				x: 839,
				y: 589,
				nameFa: 'پایانه ۴ و ۶ فرودگاه مهرآباد',
				nameEn: 'Mehrabad Airport Terminal 4&6'
			},
			{
				name: 'شهرک اکباتان',
				x: 810,
				y: 559,
				nameFa: 'شهرک اکباتان',
				nameEn: 'Shahrak-e Ekbatan'
			},
			{
				name: 'علامه جعفری',
				x: 810,
				y: 513,
				nameFa: 'علامه جعفری',
				nameEn: 'Allameh Jafari'
			},
			{
				name: 'چهارباغ',
				x: 806,
				y: 477,
				nameFa: 'چهارباغ',
				nameEn: 'Chaharbagh'
			},
			{
				name: 'ارم سبز',
				x: 803,
				y: 536,
				nameFa: 'ارم سبز',
				nameEn: 'Eram-e Sabz'
			}
		],
		nameFa: 'خط ۴ (شهید کلاهدوز - ارم سبز)',
		nameEn: 'Line 4 (Shahid Kolahdooz - Eram-e Sabz)'
	},
	{
		id: 5,
		name: 'خط ۵ (صادقیه - گلشهر)',
		color: '#7ac943',
		stations: [
			{
				name: 'تهران (صادقیه)',
				x: 839,
				y: 537,
				nameFa: 'تهران (صادقیه)',
				nameEn: 'Tehran (Sadeghieh)'
			},
			{
				name: 'ارم سبز',
				x: 803,
				y: 536,
				nameFa: 'ارم سبز',
				nameEn: 'Eram-e Sabz'
			},
			{
				name: 'ورزشگاه آزادی',
				x: 782,
				y: 537,
				nameFa: 'ورزشگاه آزادی',
				nameEn: 'Varzeshgah-e Azadi'
			},
			{
				name: 'چیتگر',
				x: 733,
				y: 538,
				nameFa: 'چیتگر',
				nameEn: 'Chitgar'
			},
			{
				name: 'ایران‌خودرو',
				x: 677,
				y: 522,
				nameFa: 'ایران‌خودرو',
				nameEn: 'Iran Khodro'
			},
			{
				name: 'وردآورد',
				x: 621,
				y: 488,
				nameFa: 'وردآورد',
				nameEn: 'Vardavard'
			},
			{
				name: 'گرم‌دره',
				x: 538,
				y: 476,
				nameFa: 'گرم‌دره',
				nameEn: 'Garmdareh'
			},
			{
				name: 'اتمسفر',
				x: 495,
				y: 448,
				nameFa: 'اتمسفر',
				nameEn: 'Atmosphere'
			},
			{
				name: 'کرج',
				x: 442,
				y: 411,
				nameFa: 'کرج',
				nameEn: 'Karaj'
			},
			{
				name: 'محمدشهر',
				x: 396,
				y: 384,
				nameFa: 'محمدشهر',
				nameEn: 'Mohammadshahr'
			},
			{
				name: 'گلشهر',
				x: 358,
				y: 342,
				nameFa: 'گلشهر',
				nameEn: 'Golshahr'
			},
			{
				name: 'شهید سپهبد قاسم سلیمانی',
				x: 100,
				y: 100,
				nameFa: 'شهید سپهبد قاسم سلیمانی',
				nameEn: 'Shahid Sepahbod Qasem Soleimani'
			}
		],
		nameFa: 'خط ۵ (صادقیه - گلشهر)',
		nameEn: 'Line 5 (Sadeghieh - Golshahr)'
	},
	{
		id: 6,
		name: 'خط ۶ (شهید ستاری - دولت‌آباد)',
		color: '#9465bd',
		stations: [
			{
				name: 'کوهسار',
				x: 776,
				y: 440,
				nameFa: 'کوهسار',
				nameEn: 'Kouhsar'
			},
			{
				name: 'شهدای کن',
				x: 781,
				y: 454,
				nameFa: 'شهدای کن',
				nameEn: 'Shohada-ye Kan'
			},
			{
				name: 'شهران',
				x: 787,
				y: 471,
				nameFa: 'شهران',
				nameEn: 'Shahran'
			},
			{
				name: 'شهر زیبا',
				x: 795,
				y: 486,
				nameFa: 'شهر زیبا',
				nameEn: 'Shahr-e Ziba'
			},
			{
				name: 'آیت‌الله کاشانی',
				x: 804,
				y: 494,
				nameFa: 'آیت‌الله کاشانی',
				nameEn: 'Ayatollah Kashani'
			},
			{
				name: 'شهید ستاری',
				x: 825,
				y: 502,
				nameFa: 'شهید ستاری',
				nameEn: 'Shahid Sattari'
			},
			{
				name: 'شهید اشرفی اصفهانی',
				x: 840,
				y: 503,
				nameFa: 'شهید اشرفی اصفهانی',
				nameEn: 'Shahid Ashrafi Esfahani'
			},
			{
				name: 'یادگار امام',
				x: 857,
				y: 505,
				nameFa: 'یادگار امام',
				nameEn: 'Yadegar-e Imam'
			},
			{
				name: 'مرزداران',
				x: 873,
				y: 506,
				nameFa: 'مرزداران',
				nameEn: 'Marzdaran'
			},
			{
				name: 'شهرک آزمایش',
				x: 887,
				y: 511,
				nameFa: 'شهرک آزمایش',
				nameEn: 'Shahrak-e Azmayesh'
			},
			{
				name: 'دانشگاه تربیت مدرس',
				x: 899,
				y: 525,
				nameFa: 'دانشگاه تربیت مدرس',
				nameEn: 'Daneshgah-e Tarbiat Modarres'
			},
			{
				name: 'کارگر',
				x: 909,
				y: 542,
				nameFa: 'کارگر',
				nameEn: 'Karagar'
			},
			{
				name: 'بوستان لاله',
				x: 911,
				y: 554,
				nameFa: 'بوستان لاله',
				nameEn: 'Bustan-e Laleh'
			},
			{
				name: 'میدان حضرت ولیعصر',
				x: 932,
				y: 547,
				nameFa: 'میدان حضرت ولیعصر',
				nameEn: 'Meydan-e Hazrat Vali Asr'
			},
			{
				name: 'مریم مقدس (س)',
				x: 940,
				y: 541,
				nameFa: 'مریم مقدس (س)',
				nameEn: 'Maryam-e Moghaddas'
			},
			{
				name: 'شهدای هفتم تیر',
				x: 954,
				y: 541,
				nameFa: 'شهدای هفتم تیر',
				nameEn: 'Shohada-ye Haftom-e Tir'
			},
			{
				name: 'بهار شیراز (بیمارستان خانواده)',
				x: 961,
				y: 546,
				nameFa: 'بهار شیراز (بیمارستان خانواده)',
				nameEn: 'Bahar Shiraz (Khanevadeh Hospital)'
			},
			{
				name: 'سرباز',
				x: 974,
				y: 552,
				nameFa: 'سرباز',
				nameEn: 'Sarbaz'
			},
			{
				name: 'امام حسین',
				x: 977,
				y: 565,
				nameFa: 'امام حسین',
				nameEn: 'Imam Hossein'
			},
			{
				name: 'میدان شهدا',
				x: 980,
				y: 586,
				nameFa: 'میدان شهدا',
				nameEn: 'Meydan-e Shohada'
			},
			{
				name: 'امیرکبیر',
				x: 979,
				y: 600,
				nameFa: 'امیرکبیر',
				nameEn: 'Amirkabir'
			},
			{
				name: 'شهدای هفده شهریور',
				x: 977,
				y: 626,
				nameFa: 'شهدای هفده شهریور',
				nameEn: 'Shohada-ye Hefdah-e Shahrivar'
			},
			{
				name: 'میدان خراسان',
				x: 977,
				y: 634,
				nameFa: 'میدان خراسان',
				nameEn: 'Meydan-e Khorasan'
			},
			{
				name: 'شهید رضایی',
				x: 976,
				y: 655,
				nameFa: 'شهید رضایی',
				nameEn: 'Shahid Rezaei'
			},
			{
				name: 'بعثت',
				x: 976,
				y: 669,
				nameFa: 'بعثت',
				nameEn: "Be'sat"
			},
			{
				name: 'کیان شهر',
				x: 981,
				y: 690,
				nameFa: 'کیان شهر',
				nameEn: 'Kiyan Shahr'
			},
			{
				name: 'شهدای دولت‌آباد',
				x: 1000,
				y: 715,
				nameFa: 'شهدای دولت‌آباد',
				nameEn: 'Shohada-ye Dowlat Abad'
			},
			{
				name: 'چشمه علی',
				x: 988,
				y: 732,
				nameFa: 'چشمه علی',
				nameEn: 'Cheshmeh Ali'
			},
			{
				name: 'ابن بابویه',
				x: 978,
				y: 743,
				nameFa: 'ابن بابویه',
				nameEn: 'Ebn-e Babviyeh'
			},
			{
				name: 'میدان حضرت عبدالعظیم',
				x: 971,
				y: 761,
				nameFa: 'میدان حضرت عبدالعظیم',
				nameEn: 'Meydan-e Hazrat-e Abdol Azim'
			},
			{
				name: 'حرم حضرت عبدالعظیم',
				x: 969,
				y: 765,
				nameFa: 'حرم حضرت عبدالعظیم',
				nameEn: 'Haram-e Hazrat-e Abdol Azim'
			}
		],
		nameFa: 'خط ۶ (شهید ستاری - دولت‌آباد)',
		nameEn: 'Line 6 (Shahid Sattari - Dowlatabad)'
	},
	{
		id: 7,
		name: 'خط ۷ (میدان کتاب - ورزشگاه تختی)',
		color: '#f37021',
		stations: [
			{
				name: 'میدان کتاب',
				x: 868,
				y: 429,
				nameFa: 'میدان کتاب',
				nameEn: 'Meydan-e Ketab'
			},
			{
				name: 'شهید دادمان',
				x: 881,
				y: 447,
				nameFa: 'شهید دادمان',
				nameEn: 'Shahid Dadman'
			},
			{
				name: 'میدان صنعت',
				x: 883,
				y: 470,
				nameFa: 'میدان صنعت',
				nameEn: "Meydan-e San'at"
			},
			{
				name: 'برج میلاد',
				x: 896,
				y: 482,
				nameFa: 'برج میلاد',
				nameEn: 'Milad Tower'
			},
			{
				name: 'بوستان گفتگو',
				x: 901,
				y: 510,
				nameFa: 'بوستان گفتگو',
				nameEn: 'Boostan-e Goftegou'
			},
			{
				name: 'دانشگاه تربیت مدرس',
				x: 899,
				y: 525,
				nameFa: 'دانشگاه تربیت مدرس',
				nameEn: 'Daneshgah-e Tarbiat Modarres'
			},
			{
				name: 'مدافعان سلامت',
				x: 895,
				y: 556,
				nameFa: 'مدافعان سلامت',
				nameEn: 'Modafean-e Salamat'
			},
			{
				name: 'توحید',
				x: 896,
				y: 567,
				nameFa: 'توحید',
				nameEn: 'Towhid'
			},
			{
				name: 'شهید نواب صفوی',
				x: 897,
				y: 579,
				nameFa: 'شهید نواب صفوی',
				nameEn: 'Shahid Navab-e Safavi'
			},
			{
				name: 'رودکی',
				x: 897,
				y: 591,
				nameFa: 'رودکی',
				nameEn: 'Roudaki'
			},
			{
				name: 'کمیل',
				x: 898,
				y: 604,
				nameFa: 'کمیل',
				nameEn: 'Komeyl'
			},
			{
				name: 'بریانک',
				x: 899,
				y: 617,
				nameFa: 'بریانک',
				nameEn: 'Beryanak'
			},
			{
				name: 'هلال احمر',
				x: 907,
				y: 627,
				nameFa: 'هلال احمر',
				nameEn: 'Helal Ahmar'
			},
			{
				name: 'مهدیه',
				x: 921,
				y: 628,
				nameFa: 'مهدیه',
				nameEn: 'Mahdiyeh'
			},
			{
				name: 'میدان محمدیه',
				x: 941,
				y: 626,
				nameFa: 'میدان محمدیه',
				nameEn: 'Meydan-e Mohammadiyeh'
			},
			{
				name: 'مولوی',
				x: 941,
				y: 626,
				nameFa: 'مولوی',
				nameEn: 'Mowlavi'
			},
			{
				name: 'میدان قیام',
				x: 967,
				y: 623,
				nameFa: 'میدان قیام',
				nameEn: 'Meydan-e Giyam'
			},
			{
				name: 'شهدای هفده شهریور',
				x: 977,
				y: 626,
				nameFa: 'شهدای هفده شهریور',
				nameEn: 'Shohada-ye Hefdah-e Shahrivar'
			},
			{
				name: 'چهل تن دولاب',
				x: 998,
				y: 627,
				nameFa: 'چهل تن دولاب',
				nameEn: 'Chehel Tan-e Doulab'
			},
			{
				name: 'آهنگ',
				x: 1011,
				y: 624,
				nameFa: 'آهنگ',
				nameEn: 'Ahang'
			},
			{
				name: 'بسیج',
				x: 1032,
				y: 629,
				nameFa: 'بسیج',
				nameEn: 'Basij'
			},
			{
				name: 'ورزشگاه تختی',
				x: 1053,
				y: 621,
				nameFa: 'ورزشگاه تختی',
				nameEn: 'Varzeshgah-e Takhti'
			}
		],
		nameFa: 'خط ۷ (میدان کتاب - ورزشگاه تختی)',
		nameEn: 'Line 7 (Meydan-e Ketab - Takhti Stadium)'
	}
];

/**
 * @param {string} stationName
 * @param {number} currentLineId
 * @param {string} [lang]
 * @returns {any[]}
 */
export function getInterchangeLines(stationName, currentLineId, lang = 'fa') {
	/** @type {any[]} */
	const matches = [];
	metroLines.forEach((l) => {
		if (l.id !== currentLineId) {
			if (
				l.stations.some((s) => {
					const sName = lang === 'en' ? s.nameEn : s.nameFa;
					return sName.trim().toLowerCase() === stationName.trim().toLowerCase();
				})
			) {
				matches.push(l);
			}
		}
	});
	return matches;
}
